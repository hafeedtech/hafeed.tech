#!/bin/sh
# Deletes the branches that have been merged into the default branch, here and
# on the remote: a merged branch is not kept. Runs after a pull (post-merge),
# which fetches and prunes first, and after a branch switch (post-checkout,
# with FETCH=0), which goes by the refs already known.
#
# In doubt a branch is kept: deleting one that was not merged loses work,
# keeping one that was costs a `git branch -D`.
#
# A branch that still has commits of its own is merged when merging it into
# the default branch would change nothing there (squash, rebase), unless it
# changes nothing at all (an empty commit, a commit and its revert).
#
# A branch whose tip is in the default branch is merged when that tip came in
# through a merge commit, or was committed on the branch itself (fast-forward).
# Otherwise it only points at the history of the default branch: a branch just
# created, one that is behind, `git push origin main:preview`.

remote=origin
git remote get-url "$remote" >/dev/null 2>&1 || exit 0

# Never wait for a password in the middle of a pull or a switch.
export GIT_TERMINAL_PROMPT=0

default_ref=$(git symbolic-ref -q "refs/remotes/$remote/HEAD") ||
  default_ref=refs/remotes/$remote/main
default=${default_ref#"refs/remotes/$remote/"}

# HEAD is detached during a rebase or a bisect: the branch being worked on
# would not be seen as checked out.
for state in rebase-merge rebase-apply BISECT_LOG; do
  [ -e "$(git rev-parse --git-path "$state")" ] && exit 0
done

[ "${FETCH:-1}" = 1 ] && git fetch --prune --quiet "$remote" 2>/dev/null
default_tree=$(git rev-parse -q --verify "$default_ref^{tree}") || exit 0
mainline=$(git rev-list --first-parent "$default_ref")

in_default() {
  git merge-base --is-ancestor "$1" "$default_ref"
}

# The tip was a tip of the default branch itself, not of a branch merged in.
on_mainline() {
  printf '%s\n' "$mainline" | grep -qx "$1"
}

# The commits of the branch are not in the default branch, but its work is:
# merging it would leave the default branch as it is.
has_landed() {
  base=$(git merge-base "$1" "$default_ref") || return 1
  [ "$(git rev-parse "$1^{tree}")" = "$(git rev-parse "$base^{tree}")" ] && return 1
  merged=$(git merge-tree --write-tree "$default_ref" "$1" 2>/dev/null) || return 1
  [ "$merged" = "$default_tree" ]
}

# The tip was made on this branch, here: it is not a branch that was only
# created, moved forward or reset onto the default branch.
committed_here() {
  git reflog show --format='%H %gs' "refs/heads/$1" 2>/dev/null |
    grep -Eq "^$2 (commit|cherry-pick|revert|rebase|am)[ :(]"
}

# The lease deletes the remote branch only if it has not moved since the last
# fetch. If the push fails, a fetch tells why: the branch is already gone (a
# merged pull request) or has moved, and there is nothing to say; or it is
# still there, and it could not be deleted. Offline, nothing is said either.
delete_on_remote() {
  if git push --quiet "$remote" --force-with-lease="refs/heads/$1:$2" \
    ":refs/heads/$1" </dev/null >/dev/null 2>&1; then
    echo "Deleted the merged branch $remote/$1."
  elif git fetch --prune --quiet "$remote" </dev/null 2>/dev/null &&
    [ "$(git rev-parse -q --verify "refs/remotes/$remote/$1")" = "$2" ]; then
    echo "Could not delete the merged branch $remote/$1." >&2
  fi
}

git for-each-ref refs/heads \
  --format='%(refname:short) %(objectname) %(if)%(upstream)%(then)%(upstream)%(else)-%(end) %(worktreepath)' |
  while read -r branch tip upstream worktree; do
    [ "$branch" = "$default" ] && continue
    # Checked out, here or in another worktree.
    [ -n "$worktree" ] && continue

    if in_default "$tip"; then
      on_mainline "$tip" && ! committed_here "$branch" "$tip" && continue
    else
      has_landed "$tip" || continue
    fi

    git branch -D "$branch" >/dev/null || continue
    echo "Deleted the merged branch $branch."

    # Its branch on the remote, if it is the same commit. If it is not, the
    # loop below judges it on its own.
    case $upstream in
      "$default_ref" | -) name=$branch ;;
      "refs/remotes/$remote/"*) name=${upstream#"refs/remotes/$remote/"} ;;
      *) continue ;;
    esac
    [ "$(git rev-parse -q --verify "refs/remotes/$remote/$name")" = "$tip" ] &&
      delete_on_remote "$name" "$tip"
  done

git for-each-ref --format='%(refname) %(objectname)' "refs/remotes/$remote" |
  while read -r ref tip; do
    name=${ref#"refs/remotes/$remote/"}
    [ "$name" = HEAD ] && continue
    [ "$name" = "$default" ] && continue
    # Its local branch was kept (checked out, or not merged): keep this one too.
    git show-ref --verify --quiet "refs/heads/$name" && continue
    # Deleted above, or pruned since the list was made.
    [ "$(git rev-parse -q --verify "$ref")" = "$tip" ] || continue

    if in_default "$tip"; then
      on_mainline "$tip" && continue
    else
      has_landed "$tip" || continue
    fi

    delete_on_remote "$name" "$tip"
  done

exit 0
