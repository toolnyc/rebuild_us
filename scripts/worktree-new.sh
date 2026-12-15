#!/bin/sh
# Create a managed feature worktree from fresh origin/staging (origin/main for hotfixes).
# Usage: scripts/worktree-new.sh <type>/<slug> [--hotfix]
set -eu

SCRIPT_DIR=$(cd "$(dirname "$0")" && pwd -P) || {
  printf 'error: cannot resolve script directory\n' >&2
  exit 1
}
. "$SCRIPT_DIR/worktree-common.sh"

[ $# -ge 1 ] || die "usage: worktree-new.sh <type>/<slug> [--hotfix]"
HOTFIX=0
if [ $# -eq 2 ]; then
  [ "$2" = --hotfix ] || die "unknown argument: $2"
  HOTFIX=1
elif [ $# -gt 2 ]; then
  die "too many arguments"
fi
parse_branch_spec "$1"

if [ "$WT_TYPE" = hotfix ]; then
  [ "$HOTFIX" -eq 1 ] || die "hotfix/* branches require --hotfix"
  BASE=main
else
  [ "$HOTFIX" -eq 0 ] || die "--hotfix is only valid for hotfix/* branches"
  BASE=staging
fi

resolve_main_checkout
verify_shared_env

DEST_PARENT="$HOME/$MANAGED_ROOT_REL/$WT_TYPE"
DEST="$DEST_PARENT/$WT_SLUG"
if [ -e "$DEST" ] || [ -L "$DEST" ]; then
  die "destination already exists: $DEST"
fi

git -C "$MAIN_CHECKOUT" fetch --quiet origin \
  '+refs/heads/main:refs/remotes/origin/main' \
  '+refs/heads/staging:refs/remotes/origin/staging' \
  || die "fetch of origin/main and origin/staging failed; nothing was created"
BASE_SHA=$(git -C "$MAIN_CHECKOUT" rev-parse --verify --quiet "refs/remotes/origin/$BASE^{commit}") \
  || die "origin/$BASE not found after fetch"

REMOTE_OUT=$(git -C "$MAIN_CHECKOUT" ls-remote --heads origin "refs/heads/$WT_BRANCH") \
  || die "cannot query origin for $WT_BRANCH; nothing was created"
[ -z "$REMOTE_OUT" ] || die "remote branch already exists: $WT_BRANCH"

if git -C "$MAIN_CHECKOUT" show-ref --verify --quiet "refs/heads/$WT_BRANCH"; then
  die "local branch already exists: $WT_BRANCH"
fi

mkdir -p "$DEST_PARENT"
git -C "$MAIN_CHECKOUT" worktree add --no-track -b "$WT_BRANCH" "$DEST" "$BASE_SHA" >&2 \
  || die "git worktree add failed"

for rel in $ENV_LINKS; do
  if [ -e "$DEST/$rel" ] || [ -L "$DEST/$rel" ]; then
    die "refusing to overwrite $rel in the new worktree; worktree retained at $DEST"
  fi
  ln -s "$MAIN_CHECKOUT/$rel" "$DEST/$rel"
done

if ! (cd "$DEST" && pnpm install --frozen-lockfile); then
  printf 'error: pnpm install --frozen-lockfile failed; worktree retained at %s\n' "$DEST" >&2
  printf 'resume: cd "%s" && pnpm install --frozen-lockfile\n' "$DEST" >&2
  exit 1
fi

printf 'created branch %s from origin/%s at %s (no upstream; first push: git push -u origin HEAD)\n' "$WT_BRANCH" "$BASE" "$BASE_SHA"
printf '%s\n' "$DEST"
