#!/bin/sh
# Checks that the files generated for each coding tool follow their sources
# (.rulesync/), and that the pipeline is whole (.rulesync/*.test.mjs).
#
# The check reads the working tree, and a commit takes the index. So the
# commit is refused while the two differ under the paths of the agents: a file
# changed or deleted and not staged, or a file that is not tracked. Without
# that, a commit of a source alone passes, its generated files left behind.
# The job (lefthook.yml) and this script are among those paths: a commit that
# held one without the other would leave a hook that cannot run. So are the
# scripts of the other hooks: the same suite tests what a push lets out.

cd "$(git rev-parse --show-toplevel)" || exit 1

# The same paths as the `glob` of the job (lefthook.yml).
paths='.rulesync .claude/agents .claude/skills .codex .agents .mcp.json rulesync.jsonc lefthook.yml .lefthook .github'

# One line per file, two letters then its path: the second letter is a space
# when the index holds the file as it is in the working tree.
# shellcheck disable=SC2086
if left=$(git status --porcelain --untracked-files=all -- $paths | grep '^.[^ ]'); then
  echo 'error: these files of the agents are not in the commit as they are on disk:' >&2
  printf '%s\n' "$left" | sed 's/^/  /' >&2
  echo 'Stage them (git add), or put them aside, then commit again:' >&2
  echo '  git stash --keep-index --include-untracked' >&2
  exit 1
fi

node_modules/.bin/rulesync generate --check && node --test ".rulesync/*.test.mjs"
