// What a push lets out: the signature of each commit, read by the `pre-push`
// hook in scratch repositories, by real pushes to a scratch remote.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { pushHookIn } from './push-testing.mjs'
import { read } from './testing.mjs'

test('the push hook lets signed commits out', t => {
  const { vouch, commit, grade, push } = pushHookIn(t)
  vouch()
  commit('feat: a first change')
  commit('feat: a second change')
  assert.equal(grade(), 'G')
  const result = push('main')
  assert.equal(result.status, 0, result.stderr)
})

// With `log.showSignature`, git prints what it thinks of a signature before
// anything a `git log` is asked for: the hook must read what it asked for.
test('the push hook reads through the signature lines git may print', t => {
  const { git, vouch, commit, unsigned, push } = pushHookIn(t)
  vouch()
  git('config', 'log.showSignature', 'true')
  commit('feat: a signed change')
  assert.match(git('log', '-1', '--format=%G?'), /^Good "git" signature .*\nG$/)
  const passed = push('main')
  assert.equal(passed.status, 0, passed.stderr)
  // And the grade of a commit is the same.
  const sha = unsigned('feat: a change left unsigned')
  const refused = push('main')
  assert.equal(refused.status, 1, refused.stderr)
  assert.ok(
    refused.stderr.includes(
      `\ncommit ${sha} feat: a change left unsigned\n  error: this commit is not signed.\n`,
    ),
    refused.stderr,
  )
  assert.equal(refused.stderr.match(/^commit /gm)?.length, 1, refused.stderr)
})

test('the push hook refuses a commit that is not signed, and names it', t => {
  const { git, vouch, commit, unsigned, grade, push } = pushHookIn(t)
  vouch()
  commit('feat: a signed change')
  const sha = unsigned('feat: a change left unsigned')
  assert.equal(grade(), 'N')
  const result = push('main')
  assert.equal(result.status, 1, result.stderr)
  assert.match(
    result.stderr,
    new RegExp(
      `^commit ${sha} feat: a change left unsigned\n  error: this commit is not signed\\.$`,
      'm',
    ),
  )
  assert.doesNotMatch(result.stderr, /a signed change/)
  // How to sign what is already committed, the last commit or an older one.
  assert.match(result.stderr, /git commit --amend --no-edit -S\b/)
  assert.match(result.stderr, /git rebase --force-rebase -S\b/)
  // Nothing has left.
  assert.equal(git('ls-remote', 'origin'), '')
})

// The other tests start the script. git starts a job of `lefthook.yml`, which
// has to hand the script the refs that git gives it: without them the script
// has nothing to refuse.
test('the push hook is started by the job that lefthook installs', t => {
  const { git, unsigned, push, install } = pushHookIn(t)
  const sha = unsigned('feat: a change left unsigned')
  install()
  const result = push('main')
  assert.equal(result.status, 1, result.stdout + result.stderr)
  assert.match(
    result.stdout + result.stderr,
    new RegExp(
      `^commit ${sha} feat: a change left unsigned\n  error: this commit is not signed\\.$`,
      'm',
    ),
  )
  assert.equal(git('ls-remote', 'origin'), '')
})

// Whose key it is, the host says: the hook must not lock out a signature that
// is good because nothing on this machine vouches for its key.
test('the push hook lets out a good signature from a key it does not know', async t => {
  // Without a file of allowed signers, git says of an SSH signature that there
  // is none.
  await t.test('an SSH key, and no file of allowed signers', t => {
    const { commit, grade, push } = pushHookIn(t)
    commit('feat: a change signed with an SSH key')
    assert.equal(grade(), 'N')
    const result = push('main')
    assert.equal(result.status, 0, result.stderr)
  })

  await t.test(
    'an SSH key that the file of allowed signers does not name',
    t => {
      const { git, commit, grade, push } = pushHookIn(t)
      git('config', 'gpg.ssh.allowedSignersFile', '/dev/null')
      commit('feat: a change signed with an SSH key')
      assert.equal(grade(), 'U')
      const result = push('main')
      assert.equal(result.status, 0, result.stderr)
    },
  )

  // The other format, which is the one of a key made with gpg.
  await t.test('a PGP key that has no trust on this machine', t => {
    const { standIn, commit, grade, push } = pushHookIn(t)
    standIn('GOODSIG')
    commit('feat: a change signed with a PGP key')
    assert.equal(grade(), 'U')
    const result = push('main')
    assert.equal(result.status, 0, result.stderr)
  })
})

// The way to sign again, which every refusal but one ends with.
const SIGN_AGAIN =
  /fix: sign it, with a key that is valid and that the host knows\b.*\n.*git commit --amend --no-edit -S\b.*\n.*git rebase --force-rebase -S\b/

test('the push hook refuses a signature that is not good, and says why', async t => {
  await t.test('a commit changed after it was signed', t => {
    const { vouch, commit, tamper, grade, push } = pushHookIn(t)
    vouch()
    commit('feat: a change')
    const sha = tamper()
    assert.equal(grade(), 'B')
    const result = push('main')
    assert.equal(result.status, 1, result.stderr)
    assert.match(
      result.stderr,
      new RegExp(
        `^commit ${sha} feat: a change, changed since\n  error: the signature of this commit is bad: it does not match the commit\\.$`,
        'm',
      ),
    )
    assert.match(result.stderr, SIGN_AGAIN)
  })

  for (const [status, letter, error] of [
    ['EXPSIG', 'X', 'the signature of this commit has expired.'],
    ['EXPKEYSIG', 'Y', 'the key that signed this commit has expired.'],
    ['REVKEYSIG', 'R', 'the key that signed this commit was revoked.'],
  ]) {
    await t.test(`a signature that git grades ${letter}`, t => {
      const { standIn, commit, grade, push } = pushHookIn(t)
      standIn(status)
      const sha = commit('feat: a change')
      assert.equal(grade(), letter)
      const result = push('main')
      assert.equal(result.status, 1, result.stderr)
      assert.ok(
        result.stderr.includes(
          `\ncommit ${sha} feat: a change\n  error: ${error}\n`,
        ),
        result.stderr,
      )
      assert.match(result.stderr, SIGN_AGAIN)
    })
  }

  // The commit is signed: signing it again is not what it needs.
  const CANNOT_CHECK =
    /^  error: the signature of this commit cannot be checked here\.\n +fix: give git the public key of its signer\b/m

  await t.test('a signature whose key is not on this machine', t => {
    const { standIn, commit, grade, push } = pushHookIn(t)
    standIn('ERRSIG')
    commit('feat: a change')
    assert.equal(grade(), 'E')
    const result = push('main')
    assert.equal(result.status, 1, result.stderr)
    assert.match(result.stderr, CANNOT_CHECK)
    assert.doesNotMatch(result.stderr, SIGN_AGAIN)
  })

  // git then says that there is no signature, of a commit that has one.
  await t.test('a signature that no program here can read', t => {
    const { git, standIn, commit, grade, push } = pushHookIn(t)
    standIn('GOODSIG')
    commit('feat: a change')
    git('config', 'gpg.program', '/nowhere/gpg')
    assert.equal(grade(), 'N')
    const result = push('main')
    assert.equal(result.status, 1, result.stderr)
    assert.match(result.stderr, CANNOT_CHECK)
    assert.doesNotMatch(result.stderr, /is not signed/)
  })
})
