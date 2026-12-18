// What the delivery pipeline must keep true, whatever the tool that runs it,
// and the hooks it leans on: what a commit must hold, what a push lets out.
// Run by `pnpm agents:check`, after `rulesync generate --check` has said that
// the generated files follow their sources.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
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
import { after, test } from 'node:test'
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

// The host cannot sign for the person: a rebase made there puts unsigned
// commits on `main`, and a squash or a merge commit one that the host signed.
// So `main` is moved forward here, to the very commits of the branch, and
// pushed.
test('the deliverer merges by a fast-forward made here, never on the host', () => {
  const { body } = parse(agentSource('deliverer'))
  const steps = section(body, 'Steps')
  const merge = [
    '`git pull --ff-only`',
    '`git merge --ff-only <branch>`',
    '`git push origin main`',
  ].map(command => steps.indexOf(command))
  assert.ok(
    merge.every(index => index >= 0),
    'the merge is a fast-forward, pushed',
  )
  assert.deepEqual(
    merge,
    merge.toSorted((a, b) => a - b),
  )
  assert.doesNotMatch(steps, /gh pr merge/)
  // What the rule on signatures stops is the rebase of the host. A squash or a
  // merge commit would pass it, signed by the host: a setting forbids those.
  assert.match(
    steps,
    /when it rebases, it writes new commits that it cannot sign for the person, and the rule of `main` on signatures \(`required_signatures`\) refuses them\./,
  )
  assert.match(
    steps,
    /A squash or a merge commit made there would be signed by the host itself and pass that rule\b.*`allow_squash_merge`.*`allow_merge_commit`/,
  )
  // The rule of `main` on the host has the last word. Local `main` goes back
  // first, or it stays ahead and the next merge is not a fast-forward.
  assert.match(
    steps,
    /If the host refuses that push, put `main` back where it was \(`git reset --keep <where main was>`, never `--hard`\), then stop and report what it answered: never force it, and never fall back on a merge made there\./,
  )
  // A `main` that moved: the branch is rebased here, where commits are signed.
  // What is pushed again is checked again: the gate, then the signatures.
  assert.match(
    steps,
    /`git rebase origin\/main`.*signed again.*checks of the gate again, then step 3, then `git push --force-with-lease`/,
  )
  // A conflict is not the deliverer's to resolve: nobody reviewed the result.
  assert.match(
    steps,
    /If the rebase stops on a conflict, `git rebase --abort`, then stop and report\b.*\bnever resolve it yourself/,
  )
  // The host marks the pull request merged, and may leave its branch behind.
  assert.match(steps, /`gh pr view <number> --json state`.*`MERGED`/)
  assert.match(
    steps,
    /If it still answers `OPEN` after a minute, stop and report: do not close it, and do not merge it on the host\./,
  )
  assert.match(steps, /`git push origin --delete <branch>`/)

  const never = section(body, 'What never happens')
  assert.match(never, /^- A merge made by the host\b.*`gh pr merge`/m)
  // A branch may be pushed again by force, in one case only.
  assert.match(
    never,
    /^- A forced push to `main`\. A branch is pushed again with `--force-with-lease`, and only after the rebase of step 6\.$/m,
  )
  assert.match(
    never,
    /^- A push to `main` other than the fast-forward of a branch whose pull request is open and whose commits are all signed\.$/m,
  )
  // The host is the judge of a signature: the judge is not to be changed.
  assert.match(
    never,
    /^- A change to the rules or the settings of the host, or to the keys of the account\b/m,
  )
})

test('the deliverer checks every signature, and never commits unsigned', () => {
  const { body } = parse(agentSource('deliverer'))
  const steps = section(body, 'Steps')
  // Before anything is pushed, then on what `main` gained.
  const before = steps.indexOf("`git log --format='%h %G?' origin/main..HEAD`")
  const again = steps.search(
    /`git log --format='%h %G\?' <[^>`]+>\.\.origin\/main`/,
  )
  assert.ok(before >= 0, 'the signatures are checked before the push')
  assert.ok(before < steps.indexOf('**Push**'))
  assert.ok(again > steps.indexOf('`git push origin main`'))
  // `G` and nothing else: the hook lets `U` out, the deliverer does not.
  assert.match(
    steps,
    /each must end in `G`, a good signature\. Any other letter stops the delivery\./,
  )
  assert.match(steps, /every line ending in `G`;$/m)
  assert.match(steps, /If git cannot sign\b.*\bstop and report/)

  const never = section(body, 'What never happens')
  assert.match(
    never,
    /^- A commit that is not signed\b.*`--no-gpg-sign`.*`-c commit\.gpgsign=false`.*\bno key made for the occasion\b/m,
  )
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

test('the pipeline stops on a commit that cannot be signed or pushed', () => {
  assert.match(
    section(parse(pipelineSource).body, 'When you stop and ask'),
    /^- The deliverer reports\b.*\ba commit cannot be signed\b.*\bthe host refused the push to `main`/m,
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
const PUSH_HOOK = '.lefthook/pre-push/check-commits.sh'

// A folder of its own, gone after the test, and what the git repositories made
// in it are started with.
const scratch = (t, prefix) => {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  // A hook that runs this suite gives its own git (the index of the commit in
  // progress) to what it starts: the repository below must not inherit it.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !/^(GIT_|LEFTHOOK|NODE_TEST_CONTEXT$)/.test(key),
    ),
  )
  // Nor the configuration of the person or of the machine: a hooks path set
  // there is where lefthook would write the hooks of the repository below,
  // and a signing key set there is theirs.
  env.GIT_CONFIG_GLOBAL = '/dev/null'
  env.GIT_CONFIG_SYSTEM = '/dev/null'
  const start = (cwd, command, ...args) =>
    spawnSync(command, args, { cwd, env, encoding: 'utf8' })
  // A git command that has to pass, and what it printed.
  const gitIn =
    cwd =>
    (...args) => {
      const result = start(cwd, 'git', ...args)
      assert.equal(result.status, 0, `git ${args.join(' ')}: ${result.stderr}`)
      return result.stdout.trim()
    }
  const write = (path, text, mode = 0o644) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text, { mode })
  }
  return { dir, env, start, gitIn, write }
}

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

  await t.test('a commit of the script, its job left untracked', t => {
    const { unstage, lefthook } = hookIn(t, { 'package.json': '{}\n' })
    unstage('.rulesync', 'lefthook.yml')
    const result = lefthook()
    assert.equal(result.status, 1, result.stdout + result.stderr)
    assert.match(result.stdout + result.stderr, /\?\? lefthook\.yml/)
  })
})

// Stands in for gpg where a state takes a key that expired, was revoked or is
// missing: it signs with the status named in $SIGNATURE_STATUS, and gives that
// status back when git asks it to verify. git reads the answer as it reads
// the one of gpg.
const STAND_IN = `#!/bin/sh
case " $* " in
  *' --verify '*)
    shift $(($# - 2))
    echo "[GNUPG:] $(sed -n 3p "$1") 0123456789ABCDEF Someone"
    ;;
  *)
    cat >/dev/null
    printf -- '-----BEGIN PGP SIGNATURE-----\\n\\n%s\\n' "$SIGNATURE_STATUS"
    echo '-----END PGP SIGNATURE-----'
    printf '\\n[GNUPG:] SIG_CREATED \\n' >&2
    ;;
esac
`

// What the repositories of the push tests share, made once: a system may take
// its time over the first start of a script that was just written. Here are
// the stand-ins, the hook as git finds it, and an SSH key made for the tests:
// the keys of the person are not read, and nothing is set outside the
// repository of a test.
const SIGNER = '1+someone@users.noreply.github.com'
const tools = mkdtempSync(join(tmpdir(), 'push-hook-tools-'))
after(() => rmSync(tools, { recursive: true, force: true }))
const tool = (path, text) => {
  mkdirSync(dirname(join(tools, path)), { recursive: true })
  writeFileSync(join(tools, path), text, { mode: 0o755 })
}
// The messages have their own checker, and its rules are not what is tested
// here: this one only asks for a type, so that there is a message it refuses.
const NOT_CONVENTIONAL = 'error: the stand-in wants a type before the subject'
tool(
  'bin/committed',
  `#!/bin/sh
head -n 1 | grep -qE '^[a-z]+: ' && exit 0
echo '${NOT_CONVENTIONAL}'
exit 1
`,
)
tool('bin/gpg-stand-in', STAND_IN)
tool('hooks/pre-push', `#!/bin/sh\nexec sh ${PUSH_HOOK}\n`)
assert.equal(
  spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', 'key'], {
    cwd: tools,
  }).status,
  0,
  'ssh-keygen makes the key of the tests',
)
// The file that tells git whose key it is.
writeFileSync(
  join(tools, 'allowed'),
  `${SIGNER} ${readFileSync(join(tools, 'key.pub'), 'utf8')}`,
)

// A repository with a remote of its own, where a push starts the hook as git
// starts it, and where a commit is signed with the key of the tests.
const pushHookIn = t => {
  const { dir, env, start, gitIn } = scratch(t, 'push-hook-')
  const work = join(dir, 'work')
  const git = gitIn(work)
  env.PATH = `${join(tools, 'bin')}:${env.PATH}`
  delete env.SSH_AUTH_SOCK
  gitIn(dir)('init', '--quiet', '--bare', 'remote.git')
  gitIn(dir)('init', '--quiet', '--initial-branch=main', 'work')
  git('remote', 'add', 'origin', join(dir, 'remote.git'))
  git('config', 'core.hooksPath', join(tools, 'hooks'))
  git('config', 'user.name', 'Someone')
  git('config', 'user.email', SIGNER)
  git('config', 'gpg.format', 'ssh')
  // The private key, read from its file: no agent is asked for it.
  git('config', 'user.signingkey', join(tools, 'key'))
  cpSync(join(root, '.lefthook'), join(work, '.lefthook'), { recursive: true })

  // With the file of allowed signers, git grades the signatures `G`.
  const vouch = () =>
    git('config', 'gpg.ssh.allowedSignersFile', join(tools, 'allowed'))
  // An empty commit, signed unless told otherwise. Returns its short id.
  const commit = (subject, ...options) => {
    git('commit', '--quiet', '--allow-empty', '-S', '-m', subject, ...options)
    return git('rev-parse', '--short', 'HEAD')
  }
  const unsigned = subject => commit(subject, '--no-gpg-sign')
  // From here on a commit is signed by the stand-in, with this status.
  const standIn = status => {
    git('config', 'gpg.format', 'openpgp')
    git('config', 'gpg.program', join(tools, 'bin/gpg-stand-in'))
    git('config', 'user.signingkey', '0123456789ABCDEF')
    env.SIGNATURE_STATUS = status
  }
  // The last commit, its message changed after it was signed.
  const tamper = () => {
    const made = spawnSync(
      'git',
      ['hash-object', '-t', 'commit', '-w', '--stdin'],
      {
        cwd: work,
        env,
        encoding: 'utf8',
        input: `${git('cat-file', 'commit', 'HEAD')}, changed since\n`,
      },
    )
    git('update-ref', 'HEAD', made.stdout.trim())
    return git('rev-parse', '--short', 'HEAD')
  }
  // What git says of a signature here, without the help of the hook.
  const grade = (rev = 'HEAD') => git('log', '-1', '--format=%G?', rev)
  const push = (...refs) => start(work, 'git', 'push', 'origin', ...refs)
  // What the remote had before the hook looked at signatures.
  const published = (...refs) =>
    git('push', '--quiet', '--no-verify', 'origin', ...refs)
  // From here on git starts the hooks that lefthook writes from the jobs of
  // the repository, not the script alone.
  const install = () => {
    const lefthook = join(root, 'node_modules/.bin/lefthook')
    cpSync(join(root, 'lefthook.yml'), join(work, 'lefthook.yml'))
    git('config', '--unset', 'core.hooksPath')
    env.LEFTHOOK_BIN = lefthook
    const result = start(work, lefthook, 'install')
    assert.equal(result.status, 0, result.stdout + result.stderr)
  }
  return {
    git,
    vouch,
    commit,
    unsigned,
    standIn,
    tamper,
    grade,
    push,
    published,
    install,
  }
}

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

test('the hook is started for the paths its script reads', () => {
  const job = /- name: agents\n([\s\S]*?)\n\n/.exec(read('lefthook.yml'))?.[1]
  assert.ok(job, 'lefthook.yml has a job named agents')
  const globs = [...job.matchAll(/^ +- '([^']+)'$/gm)].map(match =>
    (match[1] ?? '').replace(/\/\*\*$/, ''),
  )
  const paths = /^paths='([^']+)'$/m.exec(read(HOOK))?.[1]?.split(' ')
  assert.deepEqual(paths, globs)
})
