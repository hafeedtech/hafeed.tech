// What the tests of the hooks share: a scratch folder and the git repositories
// made in it, cut off from the configuration of the person.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const sources = dirname(fileURLToPath(import.meta.url))
export const root = dirname(sources)

export const read = path => readFileSync(join(root, path), 'utf8')

export const HOOK = '.lefthook/pre-commit/agents.sh'
export const PUSH_HOOK = '.lefthook/pre-push/check-commits.sh'

// A folder of its own, gone after the test, and what the git repositories made
// in it are started with.
export const scratch = (t, prefix) => {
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
