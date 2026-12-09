#!/bin/sh
# Remove a merged managed worktree and its local branch after proving the PR merged.
# Usage: scripts/worktree-done.sh <type>/<slug> <pr-number>
set -eu
set -f

CALLER_DIR=$(pwd -P)
SCRIPT_DIR=$(cd "$(dirname "$0")" && pwd -P) || {
  printf 'error: cannot resolve script directory\n' >&2
  exit 1
}
. "$SCRIPT_DIR/worktree-common.sh"

[ $# -eq 2 ] || die "usage: worktree-done.sh <type>/<slug> <pr-number>"
PR=$2
case $PR in
  ''|0*|*[!0-9]*) die "invalid PR number: $PR" ;;
esac
parse_branch_spec "$1"
resolve_main_checkout

MANAGED_ROOT_DIR=$(canon_dir "$HOME/$MANAGED_ROOT_REL") || die "managed worktree root does not exist"
DEST="$MANAGED_ROOT_DIR/$WT_TYPE/$WT_SLUG"

case "$CALLER_DIR/" in
  "$DEST/"*) die "run this from outside the worktree being removed" ;;
esac
case "$SCRIPT_DIR/" in
  "$DEST/"*) die "this script lives inside the worktree being removed" ;;
esac

# Locate the registered worktree at the managed path (prefer exact path over branch name).
RECORDS=$(git -C "$MAIN_CHECKOUT" worktree list --porcelain) || die "cannot list worktrees"
WT_LINES=$(printf '%s\n' "$RECORDS" | awk '
  function flush() { if (p != "") print p "|" b "|" f; p = ""; b = ""; f = "" }
  /^worktree / { flush(); p = substr($0, 10); next }
  /^branch /   { b = substr($0, 8); next }
  /^detached/  { f = f " detached"; next }
  /^locked/    { f = f " locked"; next }
  /^prunable/  { f = f " prunable"; next }
  END { flush() }
')
ALL=$(printf '%s\n' "$WT_LINES" | while IFS='|' read -r rpath rbranch rflags; do
  rcanon=$(canon_dir "$rpath") || rcanon=$rpath
  printf '%s|%s|%s\n' "$rcanon" "$rbranch" "$rflags"
done)
MATCH=$(printf '%s\n' "$ALL" | awk -F'|' -v d="$DEST" '$1 == d { print; exit }')
FOREIGN=$(printf '%s\n' "$ALL" | awk -F'|' -v b="refs/heads/$WT_BRANCH" -v d="$DEST" '$2 == b && $1 != d { print $1; exit }')
[ -z "$FOREIGN" ] || die "branch $WT_BRANCH is checked out at a foreign path: $FOREIGN"
[ -n "$MATCH" ] || die "no registered worktree at managed path $DEST"
M_BRANCH=$(printf '%s\n' "$MATCH" | awk -F'|' '{ print $2 }')
M_FLAGS=$(printf '%s\n' "$MATCH" | awk -F'|' '{ print $3 }')
case $M_FLAGS in *detached*) die "worktree is detached" ;; esac
case $M_FLAGS in *locked*) die "worktree is locked" ;; esac
case $M_FLAGS in *prunable*) die "worktree is prunable (directory missing)" ;; esac
[ "$M_BRANCH" = "refs/heads/$WT_BRANCH" ] || die "worktree $DEST is not on branch $WT_BRANCH"

git -C "$MAIN_CHECKOUT" fetch --quiet --prune origin || die "fetch failed; nothing was changed"

case $WT_TYPE in
  hotfix) EXPECTED_BASE=main ;;
  *) EXPECTED_BASE=staging ;;
esac

PR_JSON=$(cd "$MAIN_CHECKOUT" && gh pr view "$PR" --repo "$GH_REPO" --json number,state,mergedAt,headRefName,headRefOid,headRepository,headRepositoryOwner,isCrossRepository,baseRefName,mergeCommit) \
  || die "gh pr view failed; refusing (network or auth)"
FIELDS=$(printf '%s' "$PR_JSON" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const p=JSON.parse(s);const f=v=>(v===undefined||v===null||v==="")?"-":String(v);const o=[p.number,p.state,p.mergedAt,p.headRefName,p.headRefOid,p.headRepositoryOwner&&p.headRepositoryOwner.login,p.headRepository&&p.headRepository.name,p.isCrossRepository,p.baseRefName,p.mergeCommit&&p.mergeCommit.oid];process.stdout.write(o.map(f).join(" ")+"\n")});') \
  || die "cannot parse PR #$PR metadata"
set -- $FIELDS
[ $# -eq 10 ] || die "unexpected PR #$PR metadata"
P_NUMBER=$1; P_STATE=$2; P_MERGED=$3; P_HEAD_REF=$4; P_HEAD_OID=$5
P_OWNER=$6; P_REPO=$7; P_CROSS=$8; P_BASE=$9; P_MERGE_OID=${10}

[ "$P_NUMBER" = "$PR" ] || die "PR number mismatch: $P_NUMBER"
[ "$P_STATE" = MERGED ] || die "PR #$PR is $P_STATE, not MERGED"
[ "$P_MERGED" != - ] || die "PR #$PR has no merge timestamp"
[ "$P_HEAD_REF" = "$WT_BRANCH" ] || die "PR head branch $P_HEAD_REF does not match $WT_BRANCH"
[ "$P_OWNER" = toolnyc ] && [ "$P_REPO" = rebuild_us ] && [ "$P_CROSS" = false ] || die "PR head repository is not $GH_REPO"
[ "$P_BASE" = "$EXPECTED_BASE" ] || die "PR base is $P_BASE, expected $EXPECTED_BASE"
is_sha "$P_HEAD_OID" || die "PR head SHA is missing or invalid"
is_sha "$P_MERGE_OID" || die "PR merge commit is missing or invalid"

# Squash and merge commits both land as the PR merge commit; it must be reachable from the fetched base.
git -C "$MAIN_CHECKOUT" merge-base --is-ancestor "$P_MERGE_OID" "refs/remotes/origin/$EXPECTED_BASE" \
  || die "merge commit $P_MERGE_OID is not reachable from origin/$EXPECTED_BASE"

LOCAL_HEAD=$(git -C "$DEST" rev-parse HEAD) || die "cannot read worktree HEAD"
BRANCH_HEAD=$(git -C "$MAIN_CHECKOUT" rev-parse --verify --quiet "refs/heads/$WT_BRANCH") || die "local branch $WT_BRANCH not found"
[ "$LOCAL_HEAD" = "$P_HEAD_OID" ] && [ "$BRANCH_HEAD" = "$P_HEAD_OID" ] \
  || die "local HEAD $LOCAL_HEAD differs from PR head $P_HEAD_OID (later or unpushed commits)"

is_env_link() {
  case $1 in
    apps/web/.env|apps/studio/.env) ;;
    *) return 1 ;;
  esac
  [ -L "$DEST/$1" ] && [ "$(readlink "$DEST/$1")" = "$MAIN_CHECKOUT/$1" ]
}

classify_status() {
  printf '%s\n' "$1" | while IFS= read -r line; do
    case $line in
      '') continue ;;
      '!! '*)
        p=${line#'!! '}
        p=${p%/}
        if is_generated_path "$p" || is_env_link "$p"; then
          continue
        fi
        printf 'ignored: %s\n' "$p" ;;
      *) printf 'change: %s\n' "$line" ;;
    esac
  done
}

STATUS=$(git -C "$DEST" status --porcelain --ignored) || die "git status failed"
USER_WORK=$(classify_status "$STATUS")
[ -z "$USER_WORK" ] || die "refusing: user work present in $DEST (nothing changed):
$USER_WORK"

git -C "$MAIN_CHECKOUT" worktree remove "$DEST" || die "git worktree remove refused (nothing was forced)"

[ "$(git -C "$MAIN_CHECKOUT" rev-parse --verify --quiet "refs/heads/$WT_BRANCH")" = "$P_HEAD_OID" ] \
  || die "branch $WT_BRANCH moved; not deleting it"
git -C "$MAIN_CHECKOUT" branch -D "$WT_BRANCH" >/dev/null || die "local branch deletion failed"

git -C "$MAIN_CHECKOUT" worktree prune
if ! git -C "$MAIN_CHECKOUT" fetch --quiet --prune origin; then
  printf 'warning: final fetch --prune failed\n' >&2
fi

if [ -e "$DEST" ] || [ -L "$DEST" ]; then WT_STATE=present; else WT_STATE=removed; fi
if git -C "$MAIN_CHECKOUT" show-ref --verify --quiet "refs/heads/$WT_BRANCH"; then BR_STATE=present; else BR_STATE=deleted; fi
if REMOTE_OUT=$(git -C "$MAIN_CHECKOUT" ls-remote --heads origin "refs/heads/$WT_BRANCH" 2>/dev/null); then
  REMOTE_SHA=$(printf '%s\n' "$REMOTE_OUT" | awk '{ print $1; exit }')
else
  REMOTE_SHA=unknown
fi
case $REMOTE_SHA in
  '') REMOTE_STATE=deleted ;;
  unknown) REMOTE_STATE='unknown (ls-remote failed)' ;;
  *) REMOTE_STATE="retained at $REMOTE_SHA (PR head $P_HEAD_OID); deleting it needs scoped approval" ;;
esac
printf 'worktree: %s\nlocal branch: %s\nremote branch: %s\n' "$WT_STATE" "$BR_STATE" "$REMOTE_STATE"
