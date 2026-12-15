#!/bin/sh
# Shared helpers for worktree-new.sh and worktree-done.sh. Sourced, not executed.
# Callers set SCRIPT_DIR (absolute scripts directory) before sourcing this file.

MANAGED_ROOT_REL='Code/clients/NewWorld/rebuild-wt'
MAIN_CHECKOUT_REL='Code/clients/NewWorld/rebuild'
GH_REPO='toolnyc/rebuild_us'
ENV_LINKS='apps/web/.env apps/studio/.env'

die() {
  printf 'error: %s\n' "$*" >&2
  exit 1
}

canon_dir() {
  (cd "$1" 2>/dev/null && pwd -P)
}

is_sha() {
  case $1 in
    *[!0-9a-f]*) return 1 ;;
  esac
  [ "${#1}" -eq 40 ]
}

# Validates <type>/<slug> and sets WT_BRANCH, WT_TYPE, WT_SLUG.
parse_branch_spec() {
  WT_BRANCH=$1
  case $WT_BRANCH in
    ''|*[!a-z0-9/-]*) die "invalid branch spec '$WT_BRANCH': expected <type>/<slug> using lowercase letters, digits, and hyphens" ;;
    */*) ;;
    *) die "invalid branch spec '$WT_BRANCH': expected <type>/<slug>" ;;
  esac
  WT_TYPE=${WT_BRANCH%%/*}
  WT_SLUG=${WT_BRANCH#*/}
  case $WT_TYPE in
    feat|fix|chore|docs|hotfix|sync) ;;
    *) die "unknown type '$WT_TYPE' (allowed: feat, fix, chore, docs, hotfix, sync)" ;;
  esac
  case $WT_SLUG in
    ''|-*|*-|*[!a-z0-9-]*) die "invalid slug '$WT_SLUG': use lowercase letters, digits, and hyphens, starting and ending alphanumeric" ;;
  esac
  case $WT_BRANCH in
    main|staging) die "protected branch name: $WT_BRANCH" ;;
  esac
  git check-ref-format --branch "$WT_BRANCH" >/dev/null 2>&1 || die "invalid branch name: $WT_BRANCH"
}

# Sets MAIN_CHECKOUT to the shared main checkout that owns the common Git directory.
resolve_main_checkout() {
  common=$(cd "$SCRIPT_DIR" && git rev-parse --git-common-dir 2>/dev/null) || die "scripts are not inside the rebuild repository"
  case $common in
    /*) ;;
    *) common="$SCRIPT_DIR/$common" ;;
  esac
  common_abs=$(canon_dir "$common") || die "cannot resolve the Git common directory"
  [ "$(basename "$common_abs")" = .git ] || die "Git common directory is not a standard .git directory"
  MAIN_CHECKOUT=$(dirname "$common_abs")
  expected=$(canon_dir "$HOME/$MAIN_CHECKOUT_REL") || die "shared main checkout is missing: \$HOME/$MAIN_CHECKOUT_REL"
  [ "$MAIN_CHECKOUT" = "$expected" ] || die "scripts must belong to the shared main checkout $expected (found $MAIN_CHECKOUT)"
}

require_staging() {
  node -e '
    const [base, file, key, mode] = process.argv.slice(1);
    const {parse} = require("node:module").createRequire(base)("dotenv");
    const values = parse(require("node:fs").readFileSync(file));
    if (mode === "override" && !Object.hasOwn(values, key)) process.exit(0);
    if (values[key] !== "staging") process.exit(1);
  ' "$SCRIPT_DIR/../apps/studio/package.json" "$1" "$2" "${3:-required}" ||
    die "$2${3:+ override} in $1 must be staging (requires installed Studio dependencies)"
}

refuse_non_staging_override() {
  [ -f "$1" ] || return 0
  require_staging "$1" "$2" override
}

# Shared env sources in the main checkout must default to staging, including any .env.local override.
verify_shared_env() {
  for rel in $ENV_LINKS; do
    [ -f "$MAIN_CHECKOUT/$rel" ] || die "shared env source is missing: $MAIN_CHECKOUT/$rel"
  done
  require_staging "$MAIN_CHECKOUT/apps/web/.env" SANITY_DATASET
  require_staging "$MAIN_CHECKOUT/apps/studio/.env" SANITY_STUDIO_DATASET
  refuse_non_staging_override "$MAIN_CHECKOUT/apps/web/.env.local" SANITY_DATASET
  refuse_non_staging_override "$MAIN_CHECKOUT/apps/studio/.env.local" SANITY_STUDIO_DATASET
}

# Ignored paths that are recognized generated output (relative to the worktree root).
is_generated_path() {
  case $1 in
    node_modules|node_modules/*) return 0 ;;
    apps/web/node_modules|apps/web/node_modules/*) return 0 ;;
    apps/studio/node_modules|apps/studio/node_modules/*) return 0 ;;
    apps/web/dist|apps/web/dist/*) return 0 ;;
    apps/web/.astro|apps/web/.astro/*) return 0 ;;
    apps/web/.vercel|apps/web/.vercel/*) return 0 ;;
    apps/studio/dist|apps/studio/dist/*) return 0 ;;
    apps/studio/.sanity|apps/studio/.sanity/*) return 0 ;;
  esac
  return 1
}
