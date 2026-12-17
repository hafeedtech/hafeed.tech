// What the delivery pipeline must keep true, whatever the tool that runs it.
// Run by `pnpm agents:check`, after `rulesync generate --check` has said that
// the generated files follow their sources.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const sources = dirname(fileURLToPath(import.meta.url))
const root = dirname(sources)

// In the order the pipeline calls them.
const AGENTS = [
  'tdd-implementer',
  'dependency-updater',
  'design-reviewer',
  'test-reviewer',
  'security-reviewer',
  'review-refuter',
  'deliverer',
]

const REVIEWERS = ['design-reviewer', 'test-reviewer', 'security-reviewer']

const PIPELINE = 'deliver'

const read = path => readFileSync(join(root, path), 'utf8')

// The front matter of a source file, as its `key: value` lines, and its body.
const parse = path => {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(read(path))
  assert.ok(match, `${path} starts with a front matter`)
  const [, head = '', body = ''] = match
  const fields = Object.fromEntries(
    head
      .split('\n')
      .filter(line => /^[A-Za-z-]+:/.test(line))
      .map(line => {
        const colon = line.indexOf(':')
        return [line.slice(0, colon), line.slice(colon + 1).trim()]
      }),
  )
  return { fields, body }
}

const agentSource = name => `.rulesync/subagents/${name}.md`
const pipelineSource = `.rulesync/skills/${PIPELINE}/SKILL.md`

// The part of a body under one of its `## ` titles.
const section = (body, title) => {
  const start = body.indexOf(`## ${title}\n`)
  assert.ok(start >= 0, `a section named: ${title}`)
  const end = body.indexOf('\n## ', start + 1)
  return body.slice(start, end < 0 ? undefined : end)
}

// rulesync.jsonc is JSON with comments on their own lines and trailing commas.
const readJsonc = path =>
  JSON.parse(
    read(path)
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/,(\s*[}\]])/g, '$1'),
  )

test('the pipeline has its agents, and no other', () => {
  const found = readdirSync(join(sources, 'subagents'))
    .filter(file => file.endsWith('.md'))
    .map(file => file.replace(/\.md$/, ''))
  assert.deepEqual(found.toSorted(), AGENTS.toSorted())
})

test('an agent is named after its file and says when to use it', () => {
  for (const name of AGENTS) {
    const { fields, body } = parse(agentSource(name))
    assert.equal(fields.name, name)
    assert.ok(
      (fields.description ?? '').length >= 60,
      `${name} has a description that says when to use it`,
    )
    assert.ok(body.trim().length > 400, `${name} has instructions`)
  }
})

// The same definition serves every tool: no model, no tool-specific block.
test('an agent is written for every tool', () => {
  for (const name of AGENTS) {
    const { fields } = parse(agentSource(name))
    assert.equal(
      fields.targets.replaceAll('"', "'"),
      "['*']",
      `${name} targets every tool`,
    )
    assert.deepEqual(
      Object.keys(fields).toSorted(),
      ['description', 'name', 'targets'],
      `${name} sets nothing a single tool reads`,
    )
  }
})

test('no agent names a vendor, a model or the tool that runs it', () => {
  const vendor =
    /claude|anthropic|codex|openai|chatgpt|\bgpt\b|copilot|gemini|cursor|sonnet|opus|haiku/i
  for (const path of [...AGENTS.map(agentSource), pipelineSource]) {
    const { fields, body } = parse(path)
    const line = [fields.description ?? '', ...body.split('\n')].find(text =>
      vendor.test(text),
    )
    assert.equal(line, undefined, `${path} names a tool: ${line}`)
  }
})

test('the pipeline sets nothing a single tool reads', () => {
  assert.deepEqual(Object.keys(parse(pipelineSource).fields).toSorted(), [
    'description',
    'name',
  ])
})

// A prompt is written into a TOML literal string, which ''' would close.
test('an agent prompt cannot close the string it is written into', () => {
  for (const name of AGENTS) {
    assert.ok(!parse(agentSource(name)).body.includes("'''"), name)
  }
})

test('every agent starts from the notes of the repository', () => {
  for (const name of AGENTS) {
    assert.match(parse(agentSource(name)).body, /`AGENTS\.md`/, name)
  }
})

test('the pipeline calls every agent, in order', () => {
  const { fields, body } = parse(pipelineSource)
  assert.equal(fields.name, PIPELINE)
  const firstMention = AGENTS.map(name => body.indexOf(`\`${name}\``))
  assert.ok(
    firstMention.every(index => index >= 0),
    `the pipeline names ${AGENTS.filter((_, index) => (firstMention[index] ?? -1) < 0).join(', ') || 'every agent'}`,
  )
  // The reviewers run side by side: their order among themselves is free.
  const stages = AGENTS.filter(name => !REVIEWERS.includes(name))
  const order = stages.map(name => body.indexOf(`\`${name}\``))
  assert.deepEqual(
    order,
    order.toSorted((a, b) => a - b),
  )
  const lastReviewer = Math.max(
    ...REVIEWERS.map(name => body.indexOf(`\`${name}\``)),
  )
  assert.ok(lastReviewer < body.indexOf('`review-refuter`'))
  assert.ok(
    body.indexOf('`dependency-updater`') <
      Math.min(...REVIEWERS.map(name => body.indexOf(`\`${name}\``))),
    'the dependency update is reviewed like the rest of the change',
  )
})

test('the pipeline names no agent that does not exist', () => {
  const { body } = parse(pipelineSource)
  const named = [
    ...body.matchAll(
      /`([a-z]+(?:-[a-z]+)*-(?:implementer|updater|reviewer|refuter)|deliverer)`/g,
    ),
  ].map(match => match[1])
  assert.deepEqual(
    named.filter(name => !AGENTS.includes(name)),
    [],
  )
})

// What the refuter needs to check a finding, and what the deliverer reads.
test('the reviewers report in the form the refuter reads', () => {
  for (const name of REVIEWERS) {
    const { body } = parse(agentSource(name))
    for (const part of [
      'failure scenario',
      'evidence',
      'blocking',
      'should-fix',
    ]) {
      assert.ok(body.includes(part), `${name} asks for: ${part}`)
    }
    assert.match(body, /do not edit|never edit/i, `${name} edits nothing`)
  }
  const refuter = parse(agentSource('review-refuter')).body
  for (const verdict of ['CONFIRMED', 'REFUTED', 'UNDECIDED']) {
    assert.ok(refuter.includes(verdict), `the refuter can say ${verdict}`)
  }
  const gate = section(
    parse(agentSource('deliverer')).body,
    'Before anything: is it ready?',
  )
  assert.match(gate, /^Stop and report\b.*if one of these does not hold:$/m)
  assert.match(
    gate,
    /^- Every finding the `review-refuter` marked CONFIRMED, `blocking` or `should-fix`, has been fixed, or the person has said/m,
  )
  assert.match(gate, /^- No `blocking` finding is left UNDECIDED\.$/m)
})

test('the deliverer sees each check pass itself before it delivers', () => {
  const gate = section(
    parse(agentSource('deliverer')).body,
    'Before anything: is it ready?',
  )
  const checks = gate.split('\n').find(line => /run by you, now/.test(line))
  assert.ok(checks, 'the deliverer runs the checks itself')
  for (const check of [
    '`pnpm lint`',
    '`pnpm typecheck`',
    '`pnpm test`',
    '`pnpm agents:check`',
    '`pnpm build`',
    '`pnpm wrangler deploy --dry-run`',
    // The format check that does not write: `pnpm format` would fix the files.
    '`node_modules/.bin/oxfmt --check`',
  ]) {
    assert.ok(checks.includes(check), `the deliverer runs ${check}`)
  }
})

test('the deliverer merges by rebase, and never pushes to main', () => {
  const { body } = parse(agentSource('deliverer'))
  assert.match(section(body, 'Steps'), /`gh pr merge --rebase`/)
  const never = section(body, 'What never happens')
  assert.match(never, /^- A push to `main`, or a forced push anywhere\.$/m)
})

test('the deliverer knows the two cases its steps did not cover', () => {
  const steps = section(parse(agentSource('deliverer')).body, 'Steps')
  // A `package.json` or a lockfile that the change and the update share.
  assert.match(steps, /do not split/)
  // A change to the notes, the hooks or the agents shows nothing on the site.
  assert.match(steps, /alters no served file/)
})

test('an agent that can break a check runs it', () => {
  const implementer = parse(agentSource('tdd-implementer')).body
  const updater = parse(agentSource('dependency-updater')).body
  for (const [name, body] of [
    ['tdd-implementer', implementer],
    ['dependency-updater', updater],
  ]) {
    assert.ok(body.includes('`pnpm agents:check`'), `${name} checks the agents`)
  }
  assert.match(
    implementer,
    /`\.rulesync\/`.*`pnpm agents`/,
    'the implementer regenerates after an edit of a source',
  )
  assert.ok(
    updater.includes('`node_modules/.bin/oxfmt --check`'),
    'the updater checks the format without writing',
  )
  assert.match(
    section(updater, 'Check'),
    /^Before any update\b.*\bstop\b/m,
    'the updater does not start from a change that is red',
  )
})

test('the updater knows which packages move together', () => {
  const rule = section(
    parse(agentSource('dependency-updater')).body,
    'What to update',
  )
    .split('\n')
    .find(line => line.includes('`@effect/tsgo`'))
  assert.ok(rule, 'a rule for `@effect/tsgo`')
  const [together = '', apart = ''] = rule.split('`@effect/tsgo`', 2)
  for (const name of [
    'effect',
    '@effect/platform-node',
    '@effect/ui-devtools',
    '@effect/vitest',
  ]) {
    assert.ok(together.includes(`\`${name}\``), `${name} is on the line`)
  }
  assert.match(apart, /^ is not on that line\b.*\bmoves with `oxlint`/)
})

test('the test reviewer checks a test in a copy, not in a worktree', () => {
  const { body } = parse(agentSource('test-reviewer'))
  assert.doesNotMatch(body, /worktree add|the worktree you made/)
  assert.match(body, /copy the working tree/)
  // The copy links to the install of the repository: pnpm, started there,
  // installs again through the links and points that install at the copy.
  assert.match(
    body,
    /In the copy, start every binary by its path\b.*\bnever through `pnpm`/,
  )
})

test('a note the change rewrites does not refute a finding on it', () => {
  assert.match(
    parse(agentSource('review-refuter')).body,
    /`AGENTS\.md`.*part of the change, never evidence for it/,
  )
})

test('a change the person did not write is read before it is run', () => {
  const { body } = parse(pipelineSource)
  assert.match(
    body,
    /did not write.*`security-reviewer`.*before anything of it is installed, built or run/,
  )
  // A checkout is already a run: it starts the hooks, with the files of the
  // branch. So the change is read from where a fetch leaves it.
  assert.match(
    body,
    /first reading\b.*\bfetched\b.*\bnot checked out, merged, applied or put in a worktree\b.*\ba checkout runs the hooks of the branch/,
  )
  assert.match(
    body,
    /hand it the range to read \(`git diff origin\/main\.\.\.<ref>`.*`git show <ref>:<path>`/,
  )
})

test('the pipeline stops on a site that lacks what it should show', () => {
  assert.match(
    section(parse(pipelineSource).body, 'When you stop and ask'),
    /^- The deliverer reports\b.*\bdoes not show a change it should show\.$/m,
  )
})

test('only the deliverer commits, and it never goes around a hook', () => {
  for (const name of AGENTS.filter(agent => agent !== 'deliverer')) {
    assert.match(
      parse(agentSource(name)).body,
      /do not commit/i,
      `${name} leaves the commits to the deliverer`,
    )
  }
  const deliverer = parse(agentSource('deliverer')).body
  assert.ok(deliverer.includes('--no-verify'))
  assert.ok(deliverer.includes('LEFTHOOK=0'))
  assert.match(deliverer, /never bypass|never go around/i)
})

test('every source has its generated file, for each tool', () => {
  for (const name of AGENTS) {
    assert.ok(existsSync(join(root, `.claude/agents/${name}.md`)), name)
    assert.ok(existsSync(join(root, `.codex/agents/${name}.toml`)), name)
  }
  assert.ok(existsSync(join(root, `.claude/skills/${PIPELINE}/SKILL.md`)))
  assert.ok(existsSync(join(root, `.agents/skills/${PIPELINE}/SKILL.md`)))
})

test('the generator keeps its tools, its features and the notes', () => {
  const config = readJsonc('rulesync.jsonc')
  assert.deepEqual(config.targets.toSorted(), ['claudecode', 'codexcli'])
  // Without `rules`: with it, rulesync deletes AGENTS.md, which is by hand.
  assert.deepEqual(config.features.toSorted(), ['mcp', 'skills', 'subagents'])
  assert.equal(config.delete, true)
  assert.ok(existsSync(join(root, 'AGENTS.md')), 'AGENTS.md is still there')
})

const HOOK = '.lefthook/pre-commit/agents.sh'

// A git repository of its own that holds the hook, with a check that always
// passes in place of the generator: what is tested is when the check is run.
// Every file is staged, and nothing is committed.
const hookIn = (t, files) => {
  const dir = mkdtempSync(join(tmpdir(), 'agents-hook-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  // A hook that runs this suite gives its own git (the index of the commit in
  // progress) to what it starts: the repository below must not inherit it.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !/^(GIT_|LEFTHOOK|NODE_TEST_CONTEXT$)/.test(key),
    ),
  )
  // Nor the configuration of the person or of the machine: a hooks path set
  // there is where lefthook would write the hooks of the repository below.
  env.GIT_CONFIG_GLOBAL = '/dev/null'
  env.GIT_CONFIG_SYSTEM = '/dev/null'
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8' })
    assert.equal(result.status, 0, `git ${args.join(' ')}: ${result.stderr}`)
  }
  const write = (path, text) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text)
  }
  mkdirSync(join(dir, dirname(HOOK)), { recursive: true })
  cpSync(join(root, HOOK), join(dir, HOOK))
  cpSync(join(root, 'lefthook.yml'), join(dir, 'lefthook.yml'))
  write('node_modules/.bin/rulesync', '#!/bin/sh\necho "the check ran"\n')
  chmodSync(join(dir, 'node_modules/.bin/rulesync'), 0o755)
  write('.gitignore', 'node_modules\n')
  write('.rulesync/pipeline.test.mjs', '')
  for (const [path, text] of Object.entries(files)) write(path, text)
  git('init', '--quiet')
  // The ignore file of the person is read even without their configuration.
  git('config', 'core.excludesFile', '/dev/null')
  git('add', '--all')
  const remove = path => rmSync(join(dir, path))
  const unstage = (...paths) => git('rm', '--cached', '--quiet', '-r', ...paths)
  const start = (command, ...args) =>
    spawnSync(command, args, { cwd: dir, env, encoding: 'utf8' })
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
