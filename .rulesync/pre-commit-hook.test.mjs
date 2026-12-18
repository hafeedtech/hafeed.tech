// What a commit that touches the agents or a hook must hold: the `pre-commit`
// job and its script, in scratch repositories.
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

import { HOOK, PUSH_HOOK, read, root, scratch } from './testing.mjs'

// A git repository of its own that holds the hook, with a check that always
// passes in place of the generator: what is tested is when the check is run.
// Every file is staged, and nothing is committed.
const hookIn = (t, files) => {
  const { dir, start: startIn, gitIn, write } = scratch(t, 'agents-hook-')
  const git = gitIn(dir)
  mkdirSync(join(dir, dirname(HOOK)), { recursive: true })
  cpSync(join(root, HOOK), join(dir, HOOK))
  cpSync(join(root, 'lefthook.yml'), join(dir, 'lefthook.yml'))
  write(
    'node_modules/.bin/rulesync',
    '#!/bin/sh\necho "the check ran"\n',
    0o755,
  )
  write('.gitignore', 'node_modules\n')
  write('.rulesync/pipeline.test.mjs', '')
  for (const [path, text] of Object.entries(files)) write(path, text)
  git('init', '--quiet')
  // The ignore file of the person is read even without their configuration.
  git('config', 'core.excludesFile', '/dev/null')
  git('add', '--all')
  const remove = path => rmSync(join(dir, path))
  const unstage = (...paths) => git('rm', '--cached', '--quiet', '-r', ...paths)
  const start = (...command) => startIn(dir, ...command)
  // The script alone, then the hook as a commit runs it.
  const run = () => start('sh', HOOK)
  const lefthook = () =>
    start(join(root, 'node_modules/.bin/lefthook'), 'run', 'pre-commit')
  return { write, remove, unstage, run, lefthook }
}

test('the hook checks a commit that holds both sides whole', t => {
  const { run } = hookIn(t, {
    '.rulesync/subagents/one.md': 'source\n',
    '.claude/agents/one.md': 'generated\n',
  })
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /the check ran/)
})

// The check reads the working tree, and a commit takes the index.
test('the hook refuses a file of the agents that is not staged', async t => {
  await t.test('a generated file changed after it was staged', t => {
    const { write, run } = hookIn(t, {
      '.rulesync/subagents/one.md': 'source\n',
      '.claude/agents/one.md': 'generated\n',
    })
    write('.claude/agents/one.md', 'generated again\n')
    const result = run()
    assert.equal(result.status, 1)
    assert.match(result.stderr, /\.claude\/agents\/one\.md/)
    // A plain `git stash` would take the staged commit away with the rest.
    assert.match(result.stderr, /git stash --keep-index --include-untracked\b/)
    assert.doesNotMatch(result.stdout, /the check ran/)
  })

  await t.test('a generated file that is not tracked', t => {
    const { write, run } = hookIn(t, {
      '.rulesync/subagents/one.md': 'source\n',
    })
    write('.agents/skills/deliver/SKILL.md', 'generated\n')
    const result = run()
    assert.equal(result.status, 1)
    assert.match(result.stderr, /\.agents\/skills\/deliver\/SKILL\.md/)
    assert.doesNotMatch(result.stdout, /the check ran/)
  })

  await t.test('a source deleted after it was staged', t => {
    const { remove, run } = hookIn(t, {
      '.rulesync/subagents/one.md': 'source\n',
      '.rulesync/subagents/two.md': 'source\n',
    })
    remove('.rulesync/subagents/two.md')
    const result = run()
    assert.equal(result.status, 1)
    assert.match(result.stderr, /\.rulesync\/subagents\/two\.md/)
    assert.doesNotMatch(result.stdout, /the check ran/)
  })
})

test('the hook leaves the rest of the working tree alone', t => {
  const { write, run } = hookIn(t, {
    '.rulesync/subagents/one.md': 'source\n',
    'apps/web/src/staged.ts': 'export {}\n',
  })
  write('apps/web/src/staged.ts', 'export const later = 1\n')
  write('apps/web/src/untracked.ts', 'export {}\n')
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /the check ran/)
})

test('a commit that touches the agents is checked, and no other', async t => {
  await t.test('a commit of other files, the agents left untracked', t => {
    const { unstage, lefthook } = hookIn(t, {
      'package.json': '{}\n',
      '.agents/skills/deliver/SKILL.md': 'generated\n',
    })
    unstage('.rulesync', '.agents', 'lefthook.yml', '.lefthook')
    const result = lefthook()
    assert.equal(result.status, 0, result.stdout + result.stderr)
  })

  await t.test('a commit of a source, a generated file left untracked', t => {
    const { unstage, lefthook } = hookIn(t, {
      '.rulesync/subagents/one.md': 'source\n',
      '.agents/skills/deliver/SKILL.md': 'generated\n',
    })
    unstage('.agents')
    const result = lefthook()
    assert.equal(result.status, 1, result.stdout + result.stderr)
    assert.match(
      result.stdout + result.stderr,
      /\.agents\/skills\/deliver\/SKILL\.md/,
    )
  })

  // The job is made of two files: a commit of one cannot leave the other out.
  await t.test('a commit of the job, its script left untracked', t => {
    const { unstage, lefthook } = hookIn(t, { 'package.json': '{}\n' })
    unstage('.rulesync', '.lefthook')
    const result = lefthook()
    assert.equal(result.status, 1, result.stdout + result.stderr)
    assert.match(
      result.stdout + result.stderr,
      /\?\? \.lefthook\/pre-commit\/agents\.sh/,
    )
  })

  // The tests of the other hooks are in this suite: a commit of one runs them.
  await t.test('a commit of the push hook alone', t => {
    const { unstage, lefthook } = hookIn(t, { [PUSH_HOOK]: '#!/bin/sh\n' })
    unstage('.rulesync', 'lefthook.yml', '.lefthook/pre-commit')
    const result = lefthook()
    assert.equal(result.status, 1, result.stdout + result.stderr)
    assert.match(result.stdout + result.stderr, /\?\? lefthook\.yml/)
  })

  // The workflow runs this suite on the host, and the suite reads it.
  await t.test('a commit of the workflow alone', t => {
    const { unstage, lefthook } = hookIn(t, {
      '.github/workflows/ci.yml': 'name: CI\n',
    })
    unstage('.rulesync', 'lefthook.yml', '.lefthook')
    const result = lefthook()
    assert.equal(result.status, 1, result.stdout + result.stderr)
    assert.match(result.stdout + result.stderr, /\?\? lefthook\.yml/)
  })

  await t.test('a commit of the script, its job left untracked', t => {
    const { unstage, lefthook } = hookIn(t, { 'package.json': '{}\n' })
    unstage('.rulesync', 'lefthook.yml')
    const result = lefthook()
    assert.equal(result.status, 1, result.stdout + result.stderr)
    assert.match(result.stdout + result.stderr, /\?\? lefthook\.yml/)
  })
})

test('the hook is started for the paths its script reads', () => {
  const job = /- name: agents\n([\s\S]*?)\n\n/.exec(read('lefthook.yml'))?.[1]
  assert.ok(job, 'lefthook.yml has a job named agents')
  const globs = [...job.matchAll(/^ +- '([^']+)'$/gm)].map(match =>
    (match[1] ?? '').replace(/\/\*\*$/, ''),
  )
  const paths = /^paths='([^']+)'$/m.exec(read(HOOK))?.[1]?.split(' ')
  assert.deepEqual(paths, globs)
})
