// What the delivery pipeline must keep true, whatever the tool that runs it.
// The hooks it leans on are tested beside this file (`*-hook*.test.mjs`): node
// runs the files side by side. Run by `pnpm agents:check`, after
// `rulesync generate --check` has said that the generated files follow their
// sources.
import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import { read, root } from './testing.mjs'

const sources = join(root, '.rulesync')

// In the order the pipeline calls them.
const AGENTS = [
  'tdd-implementer',
  'dependency-updater',
  'reviewer',
  'deliverer',
]

// The site is a portfolio, and the pipeline is sized for it: a definition that
// grows past this many words is asking an agent for more than a delivery needs.
const WORDS_AT_MOST = {
  'tdd-implementer': 500,
  'dependency-updater': 600,
  reviewer: 700,
  deliverer: 1400,
}
const words = text => text.split(/\s+/).filter(Boolean).length

const PIPELINE = 'deliver'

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
  const order = AGENTS.map(name => body.indexOf(`\`${name}\``))
  assert.ok(
    order.every(index => index >= 0),
    `the pipeline names ${AGENTS.filter((_, index) => (order[index] ?? -1) < 0).join(', ') || 'every agent'}`,
  )
  // The dependency update comes before the review, to be reviewed with the rest.
  assert.deepEqual(
    order,
    order.toSorted((a, b) => a - b),
  )
})

// One reading, one round of fixes, and an update of the dependencies when one
// is due: three reviewers, a refuter and two rounds took an afternoon a change.
test('the pipeline is sized for the site', () => {
  const stages = section(parse(pipelineSource).body, 'The stages')
  assert.match(stages, /Start `reviewer`, once\b/)
  assert.match(
    stages,
    /\*\*Fix\*\*, once\b.*\breads the fix alone\b.*\bthere is no second round/,
  )
  // Words alone are checked by the checks of the deliverer.
  assert.match(stages, /Skip (?:it|this stage) for a change of words alone\b/)
  assert.match(
    stages,
    /\*\*Update the dependencies\*\*, when it is due:.*\bseven days\b.*`pnpm audit`/,
  )
  for (const [name, most] of Object.entries(WORDS_AT_MOST)) {
    const count = words(parse(agentSource(name)).body)
    assert.ok(count <= most, `${name} has ${count} words, ${most} at most`)
  }
  const pipeline = words(parse(pipelineSource).body)
  assert.ok(pipeline <= 800, `the pipeline has ${pipeline} words, 800 at most`)
})

// An agent tells what the next stage needs, not what it did all along.
test('a report is short', () => {
  for (const name of AGENTS) {
    assert.match(
      section(parse(agentSource(name)).body, 'Report'),
      /^Short\b/m,
      `${name} reports in a few lines`,
    )
  }
  const { body } = parse(pipelineSource)
  assert.match(section(body, 'How you conduct'), /one line per stage/)
  assert.match(section(body, 'Final report'), /a dozen lines at most/)
})

test('the pipeline names no agent that does not exist', () => {
  const { body } = parse(pipelineSource)
  const named = [
    ...body.matchAll(
      /`((?:[a-z]+-)*(?:implementer|updater|reviewer|refuter)|deliverer)`/g,
    ),
  ].map(match => match[1])
  assert.deepEqual(
    named.filter(name => !AGENTS.includes(name)),
    [],
  )
})

// Nobody reads the review a second time: the reviewer refutes its own findings
// before it reports them, and the deliverer reads what is left.
test('the reviewer reports what it could show, in the form the deliverer reads', () => {
  const { body } = parse(agentSource('reviewer'))
  for (const part of [
    'failure scenario',
    'evidence',
    'blocking',
    'should-fix',
  ]) {
    assert.ok(body.includes(part), `the reviewer asks for: ${part}`)
  }
  assert.match(body, /do not edit|never edit/i, 'the reviewer edits nothing')
  const proof = section(body, 'Before you report a finding')
  assert.match(proof, /Try to prove it wrong\b.*\breproduce it\b/)
  assert.match(proof, /Report only what survived\./)
  assert.match(proof, /`blocking`, marked `unproved`/)
  assert.match(section(body, 'Report'), /At most five findings\b/)
  const gate = section(
    parse(agentSource('deliverer')).body,
    'Before anything: is it ready?',
  )
  assert.match(gate, /^Stop and report\b.*if one of these does not hold:$/m)
  assert.match(
    gate,
    /^- Every `blocking` or `should-fix` finding of the `reviewer` has been fixed, or the person has said/m,
  )
  assert.match(gate, /^- No `blocking` finding is left `unproved`\.$/m)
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

// A version that failed its checks is written down with the reason, so that
// the updater does not pay for the same failure at every run.
test('the updater leaves alone what the notes hold', () => {
  assert.match(
    section(parse(agentSource('dependency-updater')).body, 'What to update'),
    /Do not try again a version that `AGENTS\.md` lists as held\b/,
  )
  assert.match(read('AGENTS.md'), /^ +- Held, not to be tried again\b/m)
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

test('the reviewer checks a test in a copy, not in a worktree', () => {
  const { body } = parse(agentSource('reviewer'))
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
    parse(agentSource('reviewer')).body,
    /`AGENTS\.md`.*part of the change, never evidence for it/,
  )
})

test('a change the person did not write is read before it is run', () => {
  const { body } = parse(pipelineSource)
  assert.match(
    body,
    /did not write.*`reviewer`.*before anything of it is installed, built or run/,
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
