#!/bin/sh
# Rejects commit messages that carry a signature or co-signature:
# Co-authored-by / Signed-off-by trailers and "Generated with <AI tool>" lines.
# Usage: no-signature.sh <commit message file>

# Drop what git drops: everything below the `git commit -v` scissors line,
# then comment lines.
message=$(sed -e '/^# -\{24\} >8 -\{24\}$/,$d' -e '/^#/d' "$1")

pattern='^[[:space:]]*(co-authored-by|signed-off-by)[[:space:]]*:|generated (with|by) \[?(claude|codex|chatgpt|openai|gpt)'

if found=$(printf '%s\n' "$message" | grep -iE "$pattern"); then
  echo 'error: commit message must not carry a signature or co-signature:' >&2
  printf '%s\n' "$found" | sed 's/^/  /' >&2
  exit 1
fi
