# Environments

Design: [ADR-0017](adr/0017-environments-and-branch-flow.md).
Rollout contract: [environment spec](environments-spec.md).
Agent commands: [workflow](agents/workflow.md).

## Rollout status, 2026-12-09

- Staging was initially published at approved cleanup SHA
  `efb84238f0c6100eb49003da075b72f98dcf8693`. The full implementation subsequently
  landed via [PR #11](https://github.com/toolnyc/rebuild_us/pull/11), squash SHA
  `daa1b3b0155af15113ceec477407252f847c69ec`.
- All Vercel Preview branches now use staging without a Sanity API token.
  The retired branch-specific dataset override was removed. Production values,
  domain protection, root directory, Node major, and Axiom configuration were retained.
- Shared main-checkout web/Studio `.env` dataset keys now select staging.
  Credentials, symlinks, and existing `.env.local` overrides were preserved.
- Staging Studio `ck7gqk9vvug43du0fixso9t1` now runs the final target-map build.
  Its [successful Actions run](https://github.com/toolnyc/rebuild_us/actions/runs/48345784357)
  and exact public build-info prove unattended deployment. Hosted editing shows
  the staging banner; both actual copy buttons produce staging-origin links.
  Production application remains `o63zudaedp7xa2joo1srkzya`, without an upload.
- The protected staging web deployment is READY at
  [its generated URL](https://rebuild-us-tuc4adnnb-toolnyc.vercel.app).
  Authenticated live browser checks passed for normal/Spanish/PDF/404 routes,
  noindex, robots, staging assets and responsive widths. Anonymous feature
  Previews still require Vercel login. The stable staging alias is not assigned.
- Workflow-only [PR #10](https://github.com/toolnyc/rebuild_us/pull/10) merged into
  main as `b5ffac07b1cf8536eb55daf5425033c390e43477`;
  [its push checks passed](https://github.com/toolnyc/rebuild_us/actions/runs/48350360500),
  with both deployment jobs skipped. The existing Git integration produced
  READY production deployment `dpl_HwGzP6EC9HorMRLPC7mzGBEeW7yL`; anonymous
  browser verification retained the splash, production assets and indexability.
- Repository variables and exact branch-restricted Environments are configured;
  `PRODUCTION_DEPLOY_ENABLED=false`. Active main/staging rulesets require PRs,
  fresh `checks` from GitHub Actions app 15368, zero approvals and no bypasses,
  force pushes or deletion. Main allows merge commits; staging allows merge and
  squash. Rebase is disabled. Auto-delete was enabled only after both deletion
  protections were verified. The back-sync review branch contains main ancestry;
  its PR must use a merge commit and remains unmerged pending separate approval.
- The minimal splash-only `chore/environments-main-bootstrap` remains local.
  Production credentials/bootstrap/handover, the stable staging alias/public
  exception, publish hooks/smoke tests and fork-PR evidence remain gated.
  No production Studio/content change, V2 cutover, branch retirement or worktree
  cleanup has been performed.
- All five untracked VQA documents in `rebuild-v2` differ from the cleanup
  versions and remain untouched, as does the original untracked spec.
  [Security PR #9](https://github.com/toolnyc/rebuild_us/pull/9) remains open.

Do not read the target matrix below as proof that rollout gates passed.
Acceptance evidence belongs in `docs/environments-acceptance.md`.

## Target matrix

| | Production | Staging | Development |
| --- | --- | --- | --- |
| Branch | main | staging | short-lived type/slug; hotfix from main |
| Web | Actions-controlled Production | Vercel Git Preview | Vercel Git Preview |
| URL | https://www.rebuild.us | https://rebuild-us-staging.vercel.app | actual returned Vercel Preview URL |
| Access | public, indexable | public only after noindex approval | Vercel Authentication, noindex |
| Dataset | production | staging | staging, including hotfixes |
| Studio | https://rebuild-us.sanity.studio | https://rebuild-us-staging.sanity.studio | local staging Studio |
| Publish trigger | Sanity → repository dispatch → Actions | Sanity → staging Vercel hook | none |

Canonicals stay `https://www.rebuild.us`, including Preview. Studio's copied
staging share links deliberately use the staging alias. Both datasets and
Sanity-hosted PDFs are public. Noindex headers/metadata/robots are not privacy.

## Variables and credentials

| Location | Names / settings |
| --- | --- |
| Repository variables | `SANITY_PROJECT_ID=nj0067fd`; `PRODUCTION_DEPLOY_ENABLED=false` initially, exactly `true` after approved handover |
| GitHub Environment production | restrict to main; `SANITY_STUDIO_DATASET=production`, `VERCEL_ORG_ID=team_48NKVoFat5YzWsNOu1tf4dlr`, `VERCEL_PROJECT_ID=prj_PwFAaSe4EmbkUg4gc2WlNmERhnh2`; secrets `SANITY_AUTH_TOKEN`, `VERCEL_TOKEN` |
| GitHub Environment staging | restrict to staging; `SANITY_STUDIO_DATASET=staging`; secret `SANITY_AUTH_TOKEN` |
| Vercel Production | project ID unchanged; dataset production; Axiom unchanged; remove API token only after tokenless candidate validation |
| Vercel Preview | project ID unchanged; dataset staging for every branch; no API token or branch-specific override |
| Local web `.env` | project ID, dataset staging; optional token for local draft access only |
| Local Studio `.env` | Studio project ID, Studio dataset staging; no deployment token in `SANITY_STUDIO_*` variables |

PR checks have public project variables and read-only repository permissions,
never deployment secrets. A missing fork variable fails clearly rather than
using `pull_request_target` or a secret-based workaround.
GitHub resolves workflow Environment `production` to the existing display name
`Production`; use that canonical name for case-sensitive child API/CLI paths.

## Named hook/token inventory

Never record secret values, hook URLs, downloaded environment files, or CMS
values in Git, issues, logs, screenshots, or artifacts.

| Name | Owner / rotation | Current rollout state |
| --- | --- | --- |
| Vercel `sanity-publish` (main) | Pete; retire after handover proof | existing, active production path |
| Vercel `sanity-publish-staging` | Pete; rotate hook and webhook together | pending |
| Sanity staging publish webhook | Pete; exact filter reviewed below | pending |
| Sanity `Actions rebuild on publish (production)` | Pete; repository dispatch credential | pending |
| Deploy Studio production credential | Pete; independent production rotation | pending; no dataset/host scope claimed |
| Sanity `rebuild-staging-studio-ci` | Pete; explicitly non-expiring; rotate 2027-03-09 | Deploy Studio (Token only), staging Environment secret verified and real deployment passed; no dataset/host scope claimed |
| Production Vercel credential | Pete; replace production Environment secret | pending |
| GitHub production dispatch credential | Pete creates/authorizes; repository-restricted fine-grained Contents: write | pending; expiry must be recorded by date before enabling |

Preflight Sanity tokens were Viewer/Editor credentials; they were not reused.
The separate staging Deploy Studio token is now proven. The independent
production Deploy Studio credential is still pending. Do not reuse a
content-write credential in CI.
The GitHub dispatch credential is not dispatch-only. Never extract the personal
GitHub CLI credential for a webhook. Before enabling a token, record its owner,
expiry (or explicit non-expiring policy), and next rotation date without its value.
Rotate by replacing the corresponding Environment secret or Sanity Authorization
header, prove a successful deployment, then revoke the old credential.

Preflight production webhook: dataset production, POST, create/update/delete
enabled, blank filter and projection, drafts/versions excluded, API v2021-03-25.
Review relevant published document types and additions/deletions/unpublishes
before configuring replacements; do not copy a production-only filter to staging.
Production payload is exactly `{ "event_type": "sanity-production-publish" }`,
without document content or `client_payload`. HTTP 204 means accepted, not deployed.

## Checks and production deployment

Run the pinned checks in `AGENTS.md`. V2 is detected from `test:v2`: a main
PR/deployment must run `check-markers.mjs production --redact`; missing or failing
gate is fatal. The gate includes retained legacy documents. Fixtures are offline
coverage, not production-content readiness.

The shared workflow resolves the current approved branch head when a retained
non-PR run starts, pins later checkouts to it, and serializes all production
push/manual/publish triggers in `production`. It never automatically cancels an
in-flight production run. Pending events may coalesce; there is no guaranteed
FIFO or one-deployment-per-publish promise.

Production: record live web/Studio and a stable published ID/revision manifest;
repeat fresh live checks; build and test the exact production prebuilt output;
upload without domains and wait READY; verify source; build/deploy matching
Studio with this run/attempt's build-info; verify hosted output; fence source and
content again; promote without rebuilding; verify all production domains and
unchanged staging alias. Manifest comparisons include additions and deletions
and reject changing paged scans. No fixture, staging, token, or environment-file
output may enter the deliverable.

Content-to-live delay includes the queue, checks, candidate build/upload, Studio
deployment/verification, and promotion. No fixed latency is promised. A failed
Actions run is a failed deployment even when the webhook returned 204.

## Manual rebuild, pause, and recovery

After rollout, manual runs rebuild/check **current** main or staging only:

```sh
gh workflow run ci.yml --repo toolnyc/rebuild_us --ref main
gh workflow run ci.yml --repo toolnyc/rebuild_us --ref staging
```

Both are outward-facing deployment actions and require approval. Unsupported
branches/tags fail before deployment jobs receive secrets.

To pause, set `PRODUCTION_DEPLOY_ENABLED=false`, disable the production Sanity
webhook/workflow scheduling as needed, and inspect/cancel or wait for existing
runs and Vercel promotions. The variable cannot stop a job past its gate.

| Failure | Response |
| --- | --- |
| Candidate/check/content fence fails before Studio | web and Studio unchanged; no promotion |
| Studio/schema upload or hosted verification fails | no promotion; inspect partial Sanity state |
| Studio advances, source/content moves or promotion fails | report advanced Studio; retain/inspect actual live web; retry current main/content |
| Promotion timeout | inspect pending promotion and aliases; timeout does not cancel it; no blind rollback/re-promotion |

This is not atomic across Sanity and Vercel. Additive schema changes must remain
compatible with the prior web. Incompatible migrations need a separate editor/
automation pause and approved compatibility/restoration plan.

Emergency web rollback: pause automation first, inspect pending promotion state,
obtain approval, roll back to the recorded known-good deployment, and verify all
production domains. This does not restore Studio or content. Keep automation paused.
For lasting recovery, use a checked main-based revert PR with the correct merge
mainline, review schema/content compatibility, merge with a merge commit, run the
coordinated pipeline, and back-sync. No history rewrite or arbitrary-ref/tag
Studio deployment workflow. Content restoration requires separate approval and
the [cutover runbook](v2-cutover.md), preserving intervening edits.

Resume only after code, Studio, aliases, marker gate, and trigger configuration
agree. Re-enable the variable/workflow/new webhook; old production hooks remain
revoked. Record recovered identifiers and remaining mismatches.
