#!/bin/sh
# Rejects a commit whose author or committer address is not a GitHub noreply
# address (<id>+<login>@users.noreply.github.com): a personal or work address
# must never end up in the history of this personal project.
# Usage: private-email.sh [<commit message file>]
# The author and committer checked are those of the commit being made, or the
# lines of $COMMIT_IDENTITY when it is set (see pre-push/check-commits.sh).

# One "Name <email>" per line.
identity=${COMMIT_IDENTITY-$(
  git var GIT_AUTHOR_IDENT
  git var GIT_COMMITTER_IDENT
)}

found=$(printf '%s\n' "$identity" | sed -n 's/^.*<\([^>]*\)>.*$/\1/p' |
  grep -viE '^[0-9]+\+[a-z0-9-]+@users\.noreply\.github\.com$' | sort -u)

if [ -n "$found" ]; then
  echo 'error: the author and committer email must be your GitHub noreply address:' >&2
  printf '%s\n' "$found" | sed 's/^/  /' >&2
  echo '  fix: git config user.email <id>+<login>@users.noreply.github.com' >&2
  exit 1
fi
