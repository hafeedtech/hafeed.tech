// What the host is asked before it squashes a pull request: the title and the
// description become the commit of `main`, which no hook of this machine sees.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'

import { read, root, scratch } from './testing.mjs'

const SCRIPT = '.github/scripts/check-merge-message.sh'
const WORKFLOW = '.github/workflows/ci.yml'

// Stands in for `committed`: it wants a type, and one line only, since the
// rule on the length of a line is not one a description has to keep.
const COMMITTED = `#!/bin/sh
message=$(cat)
[ "$(printf '%s\\n' "$message" | wc -l)" -eq 1 ] || { echo 'error: the stand-in was given more than a subject' >&2; exit 1; }
printf '%s\\n' "$message" | grep -qE '^[a-z]+(\\([a-z-]+\\))?: ' || { echo 'error: the stand-in wants a type before the subject' >&2; exit 1; }
`

const check = (t, title, body = '') => {
  const { dir, env, start, write } = scratch(t, 'merge-message-')
  write('bin/committed', COMMITTED, 0o755)
  write('message', `${title}\n\n${body}\n`)
  env.PATH = `${join(dir, 'bin')}:${env.PATH}`
  return start(root, 'sh', SCRIPT, join(dir, 'message'))
}

test('a title and a description that make a commit are let through', t => {
  const result = check(
    t,
    'feat: gather the roles in one section',
    `The bottom bar had six entries.\n\n${'A long line of a description is not a line of a commit. '.repeat(4)}`,
  )
  assert.equal(result.status, 0, result.stderr)
})

test('a title that is not a Conventional Commit is refused', t => {
  const result = check(t, 'Gather the roles in one section')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /the stand-in wants a type before the subject/)
  assert.match(result.stderr, /the title of the pull request/)
})

test('a description that signs for someone else is refused', t => {
  const result = check(
    t,
    'feat: gather the roles in one section',
    'Why.\n\nCo-authored-by: Someone <1+someone@users.noreply.github.com>',
  )
  assert.equal(result.status, 1)
  assert.match(result.stderr, /must not carry a signature or co-signature/)
})

test('a description that credits a tool is refused', t => {
  const result = check(
    t,
    'feat: gather the roles in one section',
    'Written by an AI assistant.',
  )
  assert.equal(result.status, 1)
  assert.match(result.stderr, /must not mention the LLM or AI tool/)
})

// A description is Markdown, and the host keeps every line of it: a line that
// starts with `#` is a heading there, not a comment that git would drop.
test('a heading of the description is read like any line', t => {
  const result = check(
    t,
    'feat: gather the roles in one section',
    '## Generated with an AI assistant\n\nWhy.',
  )
  assert.equal(result.status, 1)
  assert.match(result.stderr, /must not mention the LLM or AI tool/)
})

test('what follows a scissors line is read too', t => {
  const result = check(
    t,
    'feat: gather the roles in one section',
    `Why.\n# ${'-'.repeat(24)} >8 ${'-'.repeat(24)}\nCo-authored-by: Someone <1+someone@users.noreply.github.com>`,
  )
  assert.equal(result.status, 1)
  assert.match(result.stderr, /must not carry a signature or co-signature/)
})

test('a title that breaks two rules shows both', t => {
  const result = check(t, 'Gather the roles, with Copilot')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /the stand-in wants a type/)
  assert.match(result.stderr, /must not mention the LLM or AI tool/)
})

// The workflow is what the rule of `main` waits for: it runs what the gate of
// a delivery ran here, on the host, where a change is squashed.
test('the host runs every check before it merges', () => {
  const workflow = read(WORKFLOW)
  for (const check of [
    'pnpm install --frozen-lockfile',
    'pnpm lint',
    'pnpm typecheck',
    'pnpm test',
    'pnpm agents:check',
    'pnpm build',
    'pnpm wrangler deploy --dry-run',
    'node_modules/.bin/oxfmt --check',
    `sh ${SCRIPT}`,
  ]) {
    assert.ok(workflow.includes(check), `the workflow runs: ${check}`)
  }
  // It runs again on what landed on `main`, where it can only warn: the
  // deliverer reads that run on the merged commit.
  assert.match(workflow, /^  push:\n    branches: \[main\]$/m)
  assert.match(
    workflow,
    /if: github\.event_name == 'push'\n[\s\S]*?git log -1 --format=%B > "\$RUNNER_TEMP\/message"\n +sh \.github\/scripts\/check-merge-message\.sh/,
  )
  // One job, named as the rule of `main` names its check.
  assert.match(workflow, /^jobs:\n  ci:\n/m)
  // The title can change after the checks ran: a change of it runs them again.
  assert.match(workflow, /types: \[opened, synchronize, reopened, edited\]/)
  // Every commit of the branch is signed with a key the host verifies.
  assert.match(
    workflow,
    /pulls\/\$PR\/commits.*\.commit\.verification\.verified \| not/,
  )
})

test('the workflow gives the code of a pull request nothing to take', () => {
  const workflow = read(WORKFLOW)
  // Not `pull_request_target`: that one runs with the rights of `main`.
  assert.doesNotMatch(workflow, /pull_request_target/)
  assert.match(workflow, /^permissions:\n  contents: read\n\n/m)
  assert.match(workflow, /persist-credentials: false/)
  // On the host, moon compares what it runs with `main`: the checkout that
  // an action makes by default has one commit and no `main`, and moon stops
  // there ("ambiguous argument 'main'"), before any task.
  assert.match(workflow, /^ +fetch-depth: 0$/m)
  // A title is text from outside: it reaches the script through the
  // environment, never written into a command.
  for (const line of workflow.split('\n')) {
    if (!/github\.event\.pull_request\.(title|body)/.test(line)) continue
    assert.match(line, /^ +PR_(TITLE|BODY): \$\{\{ [a-z_.]+ \}\}$/, line)
  }
  assert.doesNotMatch(workflow, /^ +run: .*\$\{\{/m)
  // An action is pinned to a commit: a tag can be moved.
  const uses = [...workflow.matchAll(/uses: (\S+)/g)].map(match => match[1])
  assert.ok(uses.length >= 3)
  for (const action of uses) {
    assert.match(action, /@[0-9a-f]{40}$/, `${action} is pinned to a commit`)
  }
})

test('the workflow installs the commit checker of the dev container', () => {
  const workflow = read(WORKFLOW)
  const container = read('.devcontainer/Dockerfile')
  const version = /COMMITTED_VERSION=(\S+)/.exec(container)?.[1]
  const sha = /COMMITTED_SHA256_X86_64=(\S+)/.exec(container)?.[1]
  assert.ok(version && sha)
  assert.ok(workflow.includes(`COMMITTED_VERSION: ${version}`))
  assert.ok(workflow.includes(`COMMITTED_SHA256: ${sha}`))
  assert.match(workflow, /sha256sum -c -/)
})
