# Environments

Design: [ADR-0017](adr/0017-environments-and-branch-flow.md).
Rollout contract: [environment spec](environments-spec.md).
Agent commands: [workflow](agents/workflow.md).

## Rollout status

- Staging was initially published at approved cleanup SHA
  `efb84238f0c6100eb49003da075b72f98dcf8693`. The implementation landed through
  [PR #11](https://github.com/toolnyc/rebuild_us/pull/11); current staging is
  `6ab22e418bc3cd626f5087e6ab93b30438543f8f`, including the approved
  [main back-sync](https://github.com/toolnyc/rebuild_us/pull/12).
- All Vercel Preview branches now use staging without a Sanity API token.
  The retired branch-specific dataset override was removed. Production values,
  domain protection, root directory, Node major, and Axiom configuration were retained.
- Shared main-checkout web/Studio `.env` dataset keys now select staging.
  Credentials, symlinks, and existing `.env.local` overrides were preserved.
- Hosted staging Studio `ck7gqk9vvug43du0fixso9t1` runs the final target-map build;
  [Actions verification](https://github.com/toolnyc/rebuild_us/actions/runs/48356221174)
  matched its exact SHA/dataset/host/app/run/attempt. Its staging banner and
  actual bilingual copied share links were verified. Production application
  remains `o63zudaedp7xa2joo1srkzya`, without a production upload.
- [Stable staging](https://rebuild-us-staging.vercel.app) is bound to Preview
  branch staging and is the only public protection exception. Anonymous normal/
  Spanish/PDF/404 GET/HEAD, exact noindex/nofollow headers, robots, images and
  font CORS/cache headers passed. Generated feature URLs and the automatic
  staging branch alias still require Vercel login. Noindex is not privacy.
- Staging Vercel/Sanity hooks are enabled and proven through actual temporary
  published create/update/unpublish events. Each produced a READY deployment
  and moved the stable alias; bilingual test routes appeared, changed titles,
  then became 404. Only the approved new test document was written; its draft
  was deleted and the original seven share documents/asset retained.
  Final staging web: `dpl_AsVVCMWLtQYz4r4rv9MY6p8aWd9M`.
- Workflow-only [main PR #10](https://github.com/toolnyc/rebuild_us/pull/10)
  merged as `b5ffac07b1cf8536eb55daf5425033c390e43477`;
  [main push checks](https://github.com/toolnyc/rebuild_us/actions/runs/48350360500)
  passed with both deployment jobs skipped. Its existing Git integration made
  READY production `dpl_HwGzP6EC9HorMRLPC7mzGBEeW7yL`; the splash remains
  indexable, with production assets/canonicals and the existing form.
- Repository variables and exact branch-restricted Environments are configured.
  `PRODUCTION_DEPLOY_ENABLED=false`. Both active branch rulesets require PRs,
  fresh GitHub Actions `checks`, zero approvals and no bypass, force push or
  deletion. Main allows merge only; staging merge/squash. Rebase is disabled;
  auto-delete was enabled only after both deletion protections were verified.
- This minimal splash-only bootstrap remains local and unmerged, with current
  main ancestry. Its only added page endpoint is environment-aware robots.txt;
  there are no V2 application pages or schema changes. Production credentials,
  publishing pause, auto-assign false, old webhook pause and handover remain
  gated. No production Studio/content change, V2 cutover, branch retirement or
  worktree cleanup has been performed. Fork-PR behavior is still unproven.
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
| Access | public, indexable | public, noindex; approved exact-host exception | Vercel Authentication, noindex |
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
Workflow Environment `production` resolves to the existing display name
`Production`; use that canonical case for case-sensitive child API/CLI paths.

## Named hook/token inventory

Never record secret values, hook URLs, downloaded environment files, or CMS
values in Git, issues, logs, screenshots, or artifacts.

| Name | Owner / rotation | Current rollout state |
| --- | --- | --- |
| Vercel `sanity-publish` (main) | Pete; retire after handover proof | existing, active production path |
| Vercel `sanity-publish-staging` | Pete; no automatic expiry; rotate jointly 2027-03-09 | enabled, verified, replacement URL after incident described in acceptance evidence |
| Sanity `Rebuild staging on publish` | Pete; replace target with the Vercel hook on 2027-03-09 | enabled, staging only, content-event smoke passed |
| Sanity `Actions rebuild on publish (production)` | Pete; repository dispatch credential | pending |
| Deploy Studio production credential | Pete; independent production rotation | pending; no dataset/host scope claimed |
| Sanity `rebuild-staging-studio-ci` | Pete; explicitly non-expiring; rotate 2027-03-09 | Deploy Studio (Token only), verified staging Environment secret and real deploy; no dataset/host scope claimed |
| Production Vercel credential | Pete; replace production Environment secret | pending |
| GitHub production dispatch credential | Pete creates/authorizes; repository-restricted fine-grained Contents: write | pending; expiry must be recorded by date before enabling |

Preflight Viewer/Editor credentials were not reused. The independent staging
Deploy Studio token is proven; the production credential remains pending.
Do not reuse a content-write credential in CI.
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

Current staging webhook is POST, dataset staging, API v2025-02-19, enabled
create/update/delete, drafts/versions disabled, projection `{}`. Its exact filter:

```groq
coalesce(after()._type, before()._type) in ["siteSettings", "homePage", "resourcesPage", "membershipHubPage", "getInvolvedPage", "newsroomPage", "rebuildUsPage", "donatePage", "privacyPage", "utilityPage", "newsArticle", "partner", "resourceGuide", "resourceVideo", "sharePage"] && !(coalesce(after()._id, before()._id) in path("drafts.**")) && !(coalesce(after()._id, before()._id) in path("versions.**"))
```

Audit this list when adding a web-read document type. `before()` covers
unpublishes/deletes; an empty payload avoids sending content to Vercel.
Both included Sanity webhook slots are used. Production handover must reuse
the existing production webhook slot or obtain separate plan-change approval.
Read-only CORS audit shows localhost:3333 and both exact hosted Studio origins
with credentials Allowed; no CORS change was needed.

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

Staging pushes compare the checked tree with the SHA in hosted staging Studio's
build-info, not the parent of the latest push. Missing, mismatched or unreadable
build-info or an unavailable diff triggers a Studio deploy. A web-only change
can skip Studio only if that comparison shows no outstanding Studio inputs.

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

## Handover rehearsal (before enabling production)

After the approved merge, with publishing paused, the old webhook disabled,
automatic domain assignment off, no pending promotion and independent main
Git deployments confirmed stopped, record web, Studio and staging baselines.
Keep `PRODUCTION_DEPLOY_ENABLED=false`. Obtain explicit upload approval and
configure the Production Environment Vercel credential and project variables.
No Studio deployment credential is needed for this run.

```sh
gh workflow run ci.yml --repo toolnyc/rebuild_us --ref main -f candidate_only=true
```

This **uploads** a Production candidate with `--skip-domain`. It is not an
offline check. Only a manual main run with the switch explicitly false can use
this mode. It strips the legacy Sanity API token from the runner's temporary
Vercel file, never the provider settings. Normal releases still reject that token.
Require a successful run ending in `READY: ... unpromoted`, unchanged production
and staging aliases, stable source/content and no pending promotion. Verify the
recorded deployment ID and Studio baseline before requesting token removal.
The rehearsal never deploys Studio or promotes. On failure inspect provider
state and keep publishing paused. A subsequent approved full deployment
builds a fresh checked candidate; it does not promote the rehearsal.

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
