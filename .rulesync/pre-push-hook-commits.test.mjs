// What a push lets out: the message and the address of each commit, merge
// commits, what is walked, and tags, by real pushes to a scratch remote.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { SIGNER, tool, NOT_CONVENTIONAL, pushHookIn } from './push-testing.mjs'

// The commit-msg hook refuses these when the commit is made. A commit made
// without it (`--no-verify`, a machine without the hooks) meets them again
// here, each one on its own: a check that passes does not hide one that fails.
test('the push hook runs every check of a commit, whatever the others say', async t => {
  // The commit named, then what the check says of it.
  const refused = (result, sha, subject, error) => {
    assert.equal(result.status, 1, result.stderr)
    assert.ok(
      result.stderr.includes(`\ncommit ${sha} ${subject}\n  ${error}\n`),
      result.stderr,
    )
  }
  const SIGNED_FOR_ANOTHER =
    'error: commit message must not carry a signature or co-signature:'

  await t.test('a trailer that signs for someone else', t => {
    const { commit, push } = pushHookIn(t)
    const sha = commit(
      'feat: a change',
      '-m',
      'Co-authored-by: Someone Else <2+else@users.noreply.github.com>',
    )
    refused(push('main'), sha, 'feat: a change', SIGNED_FOR_ANOTHER)
  })

  await t.test('a tool credited in the message, or named as the author', t => {
    const { commit, push } = pushHookIn(t)
    const credited = commit(
      'feat: a change',
      '-m',
      'Written by an AI assistant.',
    )
    const named = commit(
      'feat: another change',
      `--author=An AI assistant <${SIGNER}>`,
    )
    const result = push('main')
    refused(
      result,
      credited,
      'feat: a change',
      'error: commit message must not mention the LLM or AI tool that helped write it:',
    )
    refused(
      result,
      named,
      'feat: another change',
      'error: the author and the committer of a commit must be a person, not an LLM or AI tool:',
    )
  })

  await t.test('a message that is not a Conventional Commit', t => {
    const { commit, push } = pushHookIn(t)
    const sha = commit('Changed a few things')
    refused(push('main'), sha, 'Changed a few things', NOT_CONVENTIONAL)
  })

  await t.test('an address that is not the noreply one', t => {
    const { commit, push } = pushHookIn(t)
    const sha = commit(
      'feat: a change',
      '--author=Someone <someone@example.com>',
    )
    refused(
      push('main'),
      sha,
      'feat: a change',
      'error: the author and committer email must be your GitHub noreply address:',
    )
  })

  // Named once, with everything that is wrong with it.
  await t.test('a commit that breaks two rules', t => {
    const { unsigned, push } = pushHookIn(t)
    const sha = unsigned('Changed a few things')
    const result = push('main')
    refused(result, sha, 'Changed a few things', NOT_CONVENTIONAL)
    assert.match(result.stderr, /^  error: this commit is not signed\.$/m)
    assert.equal(result.stderr.match(/^commit /gm)?.length, 1, result.stderr)
  })
})

// A merge commit keeps the message git wrote, which has no type: the checker
// of messages is not asked. Its signature is asked for like any other.
test('the push hook wants a merge commit signed, and leaves its message alone', t => {
  const { git, commit, push, published } = pushHookIn(t)
  commit('feat: a change')
  published('main')
  git('switch', '--quiet', '--create', 'side')
  commit('feat: a change on the side')
  git('switch', '--quiet', 'main')
  commit('feat: a change on main')
  git('merge', '--quiet', '--no-ff', '--no-edit', '--no-gpg-sign', 'side')
  const sha = git('rev-parse', '--short', 'HEAD')
  const refused = push('main')
  assert.equal(refused.status, 1, refused.stderr)
  assert.ok(
    refused.stderr.includes(
      `\ncommit ${sha} Merge branch 'side'\n  error: this commit is not signed.\n`,
    ),
    refused.stderr,
  )
  assert.doesNotMatch(refused.stderr, new RegExp(NOT_CONVENTIONAL))
  assert.equal(refused.stderr.match(/^commit /gm)?.length, 1, refused.stderr)

  git('commit', '--quiet', '--amend', '--no-edit', '-S')
  const passed = push('main')
  assert.equal(passed.status, 0, passed.stderr)
})

// A remote may hold commits from before signatures were checked (the host once
// left some unsigned when it merged them): they must not hold every later push.
test('the push hook checks what is pushed, not what the remote has', async t => {
  const remoteWithAnUnsignedCommit = t => {
    const repository = pushHookIn(t)
    repository.vouch()
    repository.unsigned('feat: a change the host left unsigned')
    repository.published('main')
    return repository
  }

  await t.test('a signed commit on top of it, on the same branch', t => {
    const { commit, push } = remoteWithAnUnsignedCommit(t)
    commit('feat: a signed change')
    const result = push('main')
    assert.equal(result.status, 0, result.stderr)
  })

  await t.test('a signed commit on a branch cut from it', t => {
    const { git, commit, push } = remoteWithAnUnsignedCommit(t)
    git('switch', '--quiet', '--create', 'feat/next')
    commit('feat: a signed change')
    const result = push('feat/next')
    assert.equal(result.status, 0, result.stderr)
  })

  // A pull request is squashed on the host: `main` gains a commit that the host
  // made and signed, with its own name as committer. A branch rebased onto it
  // and pushed again holds that commit, which is not the pusher's to answer for.
  await t.test('a branch rebased onto a commit the host made on main', t => {
    const { git, vouch, commit, unsigned, push, published } = pushHookIn(t)
    vouch()
    commit('feat: start')
    published('main')
    git('switch', '--quiet', '--create', 'feat/next')
    commit('feat: a signed change')
    assert.equal(push('feat/next').status, 0)
    git('switch', '--quiet', 'main')
    git(
      ...['-c', 'user.name=GitHub', '-c', 'user.email=noreply@github.com'],
      ...['commit', '--quiet', '--allow-empty', '--no-gpg-sign'],
      ...['--author', `Someone <${SIGNER}>`, '-m', 'feat: squashed there (#1)'],
    )
    published('main')
    git('switch', '--quiet', 'feat/next')
    git('-c', 'commit.gpgsign=true', 'rebase', '--quiet', 'main')
    const result = push('--force-with-lease', 'feat/next')
    assert.equal(result.status, 0, result.stderr)
    // What the pusher adds is still read.
    const sha = unsigned('feat: a new change left unsigned')
    const refused = push('feat/next')
    assert.equal(refused.status, 1, refused.stderr)
    assert.match(refused.stderr, new RegExp(`^commit ${sha} `, 'm'))
    assert.equal(refused.stderr.match(/^commit /gm)?.length, 1, refused.stderr)
  })

  // Only `main` is left out: what another branch of the remote holds, even
  // one whose name ends the same way, reached it without this check.
  await t.test('a commit that another branch of the remote already has', t => {
    const { git, vouch, commit, unsigned, push, published } = pushHookIn(t)
    vouch()
    commit('feat: start')
    published('main')
    git('switch', '--quiet', '--create', 'feat/next')
    commit('feat: a signed change')
    assert.equal(push('feat/next').status, 0)
    git('switch', '--quiet', '--create', 'fix/main')
    const sha = unsigned('feat: left unsigned on a branch')
    published('fix/main')
    git('switch', '--quiet', 'feat/next')
    git('merge', '--quiet', '--ff-only', 'fix/main')
    const result = push('feat/next')
    assert.equal(result.status, 1, result.stderr)
    assert.match(result.stderr, new RegExp(`^commit ${sha} `, 'm'))
  })

  await t.test('an unsigned commit under a signed one', t => {
    const { commit, unsigned, push } = remoteWithAnUnsignedCommit(t)
    const sha = unsigned('feat: a new change left unsigned')
    commit('feat: a signed change')
    const result = push('main')
    assert.equal(result.status, 1, result.stderr)
    assert.match(
      result.stderr,
      new RegExp(`^commit ${sha} feat: a new change left unsigned$`, 'm'),
    )
    assert.equal(result.stderr.match(/^commit /gm)?.length, 1, result.stderr)
  })
})

// A tag that has a message is an object of its own, with its own signature.
test('the push hook wants an annotated tag signed too', async t => {
  const published = t => {
    const repository = pushHookIn(t)
    repository.vouch()
    repository.commit('feat: a change')
    repository.published('main')
    return repository
  }

  await t.test('an annotated tag that is not signed', t => {
    const { git, push } = published(t)
    git('tag', '--no-sign', '-m', 'A release', 'v1')
    const result = push('v1')
    assert.equal(result.status, 1, result.stderr)
    assert.match(
      result.stderr,
      /^tag v1\n  error: this tag is not signed\.\n +fix: make it again with `git tag -s`/m,
    )
  })

  await t.test('an annotated tag signed with a PGP key', t => {
    const { git, standIn, push } = published(t)
    standIn('GOODSIG')
    git('tag', '-s', '-m', 'A release', 'v1')
    assert.match(
      git('cat-file', 'tag', 'v1'),
      /^-----BEGIN PGP SIGNATURE-----$/m,
    )
    const result = push('v1')
    assert.equal(result.status, 0, result.stderr)
  })

  await t.test('an annotated tag that is signed', t => {
    const { git, push } = published(t)
    git('tag', '-s', '-m', 'A release', 'v1')
    const result = push('v1')
    assert.equal(result.status, 0, result.stderr)
  })

  // Each check of a tag already has its own status: none hides another.
  await t.test('a signed tag whose message credits a tool', t => {
    const { git, push } = published(t)
    git('tag', '-s', '-m', 'Written by an AI assistant.', 'v1')
    const result = push('v1')
    assert.equal(result.status, 1, result.stderr)
    assert.match(
      result.stderr,
      /^tag v1\n  error: commit message must not mention the LLM or AI tool\b/m,
    )
  })

  // It is a name for a commit, and has nothing of its own to sign.
  await t.test('a tag without a message', t => {
    const { git, push } = published(t)
    git('tag', 'v1')
    const result = push('v1')
    assert.equal(result.status, 0, result.stderr)
  })

  await t.test('a tag on a commit that is not signed', t => {
    const { git, unsigned, push } = published(t)
    const sha = unsigned('feat: a change left unsigned')
    git('tag', 'v1')
    const result = push('v1')
    assert.equal(result.status, 1, result.stderr)
    assert.match(
      result.stderr,
      new RegExp(
        `^commit ${sha} .*\n  error: this commit is not signed\\.$`,
        'm',
      ),
    )
  })
})
