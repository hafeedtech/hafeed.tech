#!/bin/sh
# Checks what is about to be pushed the way the commit-msg hook checks a new
# commit, so that a commit made with `--no-verify`, or on a machine without
# the hooks, does not leave this one. Also checks tag messages and the names
# of the pushed refs ("claude/fix-typo"), and that every commit and every tag
# with a message is signed: the host refuses on `main` a commit that is not.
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

# With `log.showSignature`, git puts what it thinks of a signature before what
# a `git log` was asked for: every `git log` below says `--no-show-signature`.

# git checks an SSH signature against a file of allowed signers, and says of
# a signed commit that it has no signature when no such file is set. An empty
# one is enough to tell a good signature from a bad one.
signers=
git config --get gpg.ssh.allowedSignersFile >/dev/null ||
  signers='-c gpg.ssh.allowedSignersFile=/dev/null'

# Says what is wrong with the signature of a commit, if anything is. git
# grades it with a letter (`git log --format=%G?`). G and U pass: the signature
# is good, and U only adds that nothing on this machine vouches for its key (a
# key imported without its trust, an SSH key that no file of allowed signers
# names). Whose key it is, the host says: its rule on `main` is the judge.
# The rest is refused: no signature (N), a bad one (B), one that cannot be
# checked here (E), an expired one (X), an expired or a revoked key (Y, R).
signature() {
  # shellcheck disable=SC2086
  grade=$(git $signers log -1 --no-show-signature --format='%G?' "$1" 2>/dev/null)
  # git also answers N when it has no program to read the signature with.
  [ "$grade" = N ] && git cat-file commit "$1" | sed '/^$/q' | grep -q '^gpgsig' &&
    grade=E
  case $grade in
    G | U) return 0 ;;
    N) echo 'error: this commit is not signed.' ;;
    B) echo 'error: the signature of this commit is bad: it does not match the commit.' ;;
    X) echo 'error: the signature of this commit has expired.' ;;
    Y) echo 'error: the key that signed this commit has expired.' ;;
    R) echo 'error: the key that signed this commit was revoked.' ;;
    *)
      echo 'error: the signature of this commit cannot be checked here.'
      echo '  fix: give git the public key of its signer (gpg --import), or the program that reads this kind of signature.'
      return 1
      ;;
  esac
  echo '  fix: sign it, with a key that is valid and that the host knows (git config commit.gpgsign true, and user.signingkey):'
  echo '    git commit --amend --no-edit -S              the last commit'
  echo '    git rebase --force-rebase -S <commit>^       an older one, and those after it'
  return 1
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
    # A tag that has a message is signed like a commit. git has no grade for
    # its signature, so only its presence is checked (`git verify-tag` reads
    # it). A tag without a message is a name: it has nothing to sign.
    git cat-file tag "$local_sha" |
      grep -qE '^-----BEGIN (PGP SIGNATURE|PGP MESSAGE|SSH SIGNATURE|SIGNED MESSAGE)-----$' ||
      report "tag ${local_ref#refs/tags/}" 'error: this tag is not signed.
  fix: make it again with `git tag -s` (git config tag.gpgsign true signs every tag).'
  fi

  # New on the remote: every commit no remote has yet. Otherwise what the
  # remote ref lacks, if its tip is known here, without what `main` has there:
  # the host squashes a pull request into a commit of its own, which it signs
  # and which a branch rebased onto `main` carries. Its rule on `main` let it in.
  if [ "$remote_sha" != "$zero" ] && git cat-file -e "$remote_sha^{commit}" 2>/dev/null; then
    # Named one by one: in `--remotes='*/main'` the star crosses a slash, and
    # a branch named `fix/main` would be left out with them.
    # shellcheck disable=SC2046
    commits=$(git rev-list "$remote_sha..$local_sha" --not \
      $(git for-each-ref --format='%(refname)' 'refs/remotes/*/main'))
  else
    commits=$(git rev-list "$local_sha" --not --remotes)
  fi

  for sha in $commits; do
    git log -1 --no-show-signature --format=%B "$sha" >"$message"
    identity=$(git log -1 --no-show-signature --format='%an <%ae>%n%cn <%ce>' "$sha")
    # Every check runs, and each one counts: the status of the list would be
    # that of its last check alone, and a commit refused by another went out.
    out=$(
      failed=0
      {
        # Merge commits keep the message git wrote, as in the commit-msg hook.
        [ "$(git rev-list --no-walk --count --merges "$sha")" = 1 ] ||
          committed --commit-file - --color never <"$message" || failed=1
        sh "$checks/no-signature.sh" "$message" || failed=1
        COMMIT_IDENTITY=$identity sh "$checks/no-llm.sh" "$message" || failed=1
        COMMIT_IDENTITY=$identity sh "$checks/private-email.sh" || failed=1
        signature "$sha" || failed=1
      } 2>&1
      exit $failed
    ) || report "commit $(git log -1 --no-show-signature --format='%h %s' "$sha")" "$out"
  done
done

exit $status
