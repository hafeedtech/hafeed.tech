// What the tests of the `pre-push` hook share: a key made for the run, the
// stand-ins, and a scratch repository with a scratch remote. Each test file
// that reads this makes its own, and removes it when it ends.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after } from 'node:test'

import { PUSH_HOOK, read, root, scratch } from './testing.mjs'

// Stands in for gpg where a state takes a key that expired, was revoked or is
// missing: it signs with the status named in $SIGNATURE_STATUS, and gives that
// status back when git asks it to verify. git reads the answer as it reads
// the one of gpg.
export const STAND_IN = `#!/bin/sh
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
export const SIGNER = '1+someone@users.noreply.github.com'
export const tools = mkdtempSync(join(tmpdir(), 'push-hook-tools-'))
after(() => rmSync(tools, { recursive: true, force: true }))
export const tool = (path, text) => {
  mkdirSync(dirname(join(tools, path)), { recursive: true })
  writeFileSync(join(tools, path), text, { mode: 0o755 })
}
// The messages have their own checker, and its rules are not what is tested
// here: this one only asks for a type, so that there is a message it refuses.
export const NOT_CONVENTIONAL =
  'error: the stand-in wants a type before the subject'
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
export const pushHookIn = t => {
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
