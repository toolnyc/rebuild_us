# Branch and worktree workflow

See [environments](../environments.md) and [ADR-0017](../adr/0017-environments-and-branch-flow.md).
Never develop/commit directly in main or staging checkouts. Publishing, PRs,
merges, uploads, external settings, retirement, and content writes require
Pete's scoped approval. No standing agent bypass.

## Start and publish

Run from a checkout with `pnpm install --frozen-lockfile` complete. The helper
uses Studio's installed `dotenv` to check shared dataset settings and overrides
before creating a branch. Missing dependencies stop creation.

```sh
scripts/worktree-new.sh feat/<slug>
# Work in the returned path; run AGENTS.md checks.
# After publishing approval:
git push -u origin HEAD
gh pr create --repo toolnyc/rebuild_us --base staging
```

Allowed types: feat, fix, chore, docs, hotfix, sync. One lowercase alphanumeric/
hyphen slug, with alphanumeric ends; no nested paths or extra flags. Managed
paths are `~/Code/clients/NewWorld/rebuild-wt/<type>/<slug>`. The helper fetches
both protected branch bases, refuses existing branches/paths, verifies shared
staging `.env` sources, creates a no-track worktree, symlinks both files, and runs
a frozen install. An install failure retains the partial worktree and reports
how to resume; it never deletes partial work. No upstream until approved push.

Include the linked issue when one exists, actual returned Vercel Preview URL,
checks, staging schema/content changes, QA instructions, and UI screenshots at
390px/768px/1440px. Do not guess branch-slug URLs. Stop for review.

## Merge and cleanup

After approval and fresh checks, feature PRs squash:

```sh
gh pr merge <pr-number> --repo toolnyc/rebuild_us --squash \
  --match-head-commit "$(git rev-parse HEAD)"
```

Confirm staging READY and the feature visible. Do not use `--delete-branch`;
gh can attempt to delete a checked-out local branch/worktree. Repository auto
deletion is enabled only after deletion protection exists on main and staging.

From outside the target worktree:

```sh
scripts/worktree-done.sh feat/<slug> <pr-number>
```

Cleanup requires the exact MERGED PR/repository/head/base/SHA, its merge commit
reachable from the fetched base, a matching local HEAD, and a managed unlocked
worktree. Squash is proven by PR metadata, not branch ancestry. Dirty tracked,
untracked, later commits, or ignored user work are refused. Only recognized
generated dependency/build directories and verified helper-owned `.env` symlinks
are ignored-file exceptions. `.env.local` and ignored notes are user work.

Only after all proof does non-forced worktree removal precede local branch
deletion (force branch deletion can be required by squash), metadata pruning,
and fetch/prune. A remaining/moved remote branch is reported, never deleted
without separate scoped approval. Network/PR lookup failure means refusal.
No forced worktree removal, broad clean/reset, or `rm -rf`.

## Release and hotfix

Only on Pete's release instruction:

```sh
gh pr create --repo toolnyc/rebuild_us --base main --head staging
# After approval and fresh production checks:
gh pr merge <release-pr-number> --repo toolnyc/rebuild_us --merge \
  --match-head-commit <approved-staging-sha>
```

Never delete staging. Verify the coordinated production run, then back-sync.
The first V2 release also needs the separately approved content cutover.

```sh
scripts/worktree-new.sh hotfix/<slug> --hotfix
```

Hotfixes branch from main but local/Preview data stays staging. Production reads
are explicit; PR checks use production. Merge into main with `--merge` and the
matched approved head, then back-sync. Do not change a hotfix Preview's dataset.

## Back-sync after every main change

If main already is an ancestor of staging, no sync is needed. Otherwise use a
staging-based temporary branch; never update main by importing unreleased V2:

```sh
scripts/worktree-new.sh sync/main-<short-main-sha>
# In the returned worktree:
git merge --no-ff origin/main
# Resolve conflicts, check, and obtain publishing approval.
git push -u origin HEAD
gh pr create --repo toolnyc/rebuild_us --base staging
# After approval and fresh checks:
gh pr merge <sync-pr-number> --repo toolnyc/rebuild_us --merge \
  --match-head-commit "$(git rev-parse HEAD)"
# From outside the worktree:
scripts/worktree-done.sh sync/main-<short-main-sha> <sync-pr-number>
```

Sync PRs use merge commits, not squash. GitHub staging rules allow both methods;
the commands enforce the source-dependent procedure. CI cannot know the future
merge-button selection.

## Bootstrap exceptions

The initial staging infrastructure PR is the sole unprotected staging exception
and still needs checks and approval. Keep the identical shared workflow in a
separate commit. A main-based checks-only PR takes that workflow without V2 code,
using exact pinned dlx fallbacks only while legacy typecheck scripts are absent.
After checks have actually run, activate strict `checks` rulesets.

A separate minimal main-based tooling/production-pipeline bootstrap PR is the
documented main-only exception. It must not import V2 pages or schemas. Pause
publishing/automation and obtain production handover approval before changing
promotion paths. Back-sync every main bootstrap merge. Remove transitional
fallbacks only when both lines have pinned/locked scripts.

Shared staging changes must remain additive. Reseeding, field removal, or
overwriting editor work requires separate approval, even on staging.
