#!/bin/sh
# Checks what is about to be pushed the way the commit-msg hook checks a new
# commit, so that a commit made with `--no-verify`, or on a machine without
# the hooks, does not leave this one. Also checks tag messages and the names
# of the pushed refs ("claude/fix-typo").
# git feeds pre-push one line per ref: <local ref> <local sha> <remote ref> <remote sha>

root=$(git rev-parse --show-toplevel)
checks="$root/.lefthook/commit-msg"
zero=$(git hash-object --stdin </dev/null | tr '0-9a-f' '0')
message=$(mktemp)
trap 'rm -f "$message"' EXIT
status=0

report() {
  printf '\n%s\n' "$1" >&2
  printf '%s\n' "$2" | sed 's/^/  /' >&2
  status=1
}

while read -r local_ref local_sha remote_ref remote_sha; do
  # Deleting a ref pushes nothing.
  [ "$local_sha" = "$zero" ] && continue

  if printf '%s\n' "$remote_ref" |
    grep -iqE '^refs/(heads|tags)/(.*/)?(claude|chatgpt|codex|copilot|cursor|gemini|aider|devin|openai|anthropic|ai|llm|bot)[/_-]'; then
    report "$remote_ref" 'error: a branch or tag must not be named after an LLM or AI tool.'
  fi

  if [ "$(git cat-file -t "$local_sha")" = tag ]; then
    git cat-file tag "$local_sha" | sed '1,/^$/d' >"$message"
    tagger=$(git cat-file tag "$local_sha" | sed -n '1,/^$/s/^tagger //p')
    out=$(COMMIT_IDENTITY=$tagger sh "$checks/no-llm.sh" "$message" 2>&1) ||
      report "tag ${local_ref#refs/tags/}" "$out"
    out=$(COMMIT_IDENTITY=$tagger sh "$checks/private-email.sh" 2>&1) ||
      report "tag ${local_ref#refs/tags/}" "$out"
  fi

  # New on the remote: every commit no remote has yet. Otherwise what the
  # remote ref lacks, if its tip is known here.
  if [ "$remote_sha" != "$zero" ] && git cat-file -e "$remote_sha^{commit}" 2>/dev/null; then
    commits=$(git rev-list "$remote_sha..$local_sha")
  else
    commits=$(git rev-list "$local_sha" --not --remotes)
  fi

  for sha in $commits; do
    git log -1 --format=%B "$sha" >"$message"
    out=$(
      {
        # Merge commits keep the message git wrote, as in the commit-msg hook.
        [ "$(git rev-list --no-walk --count --merges "$sha")" = 1 ] ||
          committed --commit-file - --color never <"$message"
        sh "$checks/no-signature.sh" "$message"
        COMMIT_IDENTITY=$(git log -1 --format='%an <%ae>%n%cn <%ce>' "$sha") \
          sh "$checks/no-llm.sh" "$message"
        COMMIT_IDENTITY=$(git log -1 --format='%an <%ae>%n%cn <%ce>' "$sha") \
          sh "$checks/private-email.sh"
      } 2>&1
    ) || report "commit $(git log -1 --format='%h %s' "$sha")" "$out"
  done
done

exit $status
