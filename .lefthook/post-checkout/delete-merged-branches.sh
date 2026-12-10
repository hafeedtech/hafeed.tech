#!/bin/sh
# After a branch switch, deletes the merged branches (see the post-merge
# script) without fetching first: it goes by the refs already known, and only
# talks to the remote when it has a branch to delete there.
# git passes <previous HEAD> <new HEAD> <flag>, the flag being 1 for a branch
# switch and 0 for a file checkout.

[ "$3" = 1 ] || exit 0

FETCH=0 exec sh "$(git rev-parse --show-toplevel)/.lefthook/post-merge/delete-merged-branches.sh"
