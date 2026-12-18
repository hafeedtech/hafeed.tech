#!/bin/sh
# Checks the message of a commit that the host writes: a pull request is
# squashed into one commit of `main`, whose subject is the title of the pull
# request and whose body is its description. No hook of a machine sees that
# commit, so the workflow asks here what the commit-msg hook asks of the others.
# Usage: check-merge-message.sh <file: the title, an empty line, the description>

checks="$(dirname "$0")/../../.lefthook/commit-msg"
status=0

# The subject alone goes to committed: a description is not held to the
# length of a line of a commit.
if ! out=$(sed -n 1p "$1" | committed --commit-file - --color never 2>&1); then
  echo 'error: the title of the pull request is the subject of a commit, and must follow Conventional Commits:' >&2
  printf '%s\n' "$out" | sed 's/^/  /' >&2
  status=1
fi

# Those two drop what git drops from a message that was edited: the lines that
# start with `#`, and what follows a scissors line. The host drops nothing,
# and in a description `#` starts a heading: every line is read here.
text=$(mktemp)
trap 'rm -f "$text"' EXIT
sed 's/^#/ #/' "$1" >"$text"

sh "$checks/no-signature.sh" "$text" || status=1
# The author of that commit is the account that merges: only the text is read.
COMMIT_IDENTITY='' sh "$checks/no-llm.sh" "$text" || status=1

exit $status
