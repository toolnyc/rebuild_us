# Environment rollout evidence

Date: 2026-12-09. Implementation is **not complete** until the remaining
account/approval gates below pass. Local tests are not account readiness.

## Verified preflight and approved bootstrap

- Published main: `d6ea1d5fcc7d5299770ec6c14a171c6a40e235f9`.
- Approved cleanup head reverified:
  `efb84238f0c6100eb49003da075b72f98dcf8693`.
  Staging was created at that exact SHA after explicit publishing approval.
- Project `prj_PwFAaSe4EmbkUg4gc2WlNmERhnh2`, account
  `team_48NKVoFat5YzWsNOu1tf4dlr`; production branch main, root apps/web,
  Node 24.x, auto-assign true, protection all_except_custom_domains at preflight.
  Production domain associations: www.rebuild.us, survivors.rebuild.us,
  rebuild-us-web.vercel.app. Recorded production deployment:
  `dpl_v2dvKLGiBevCeWcG6dbtdYZxdENN`.
- GitHub merge/squash/rebase enabled, auto-delete false, no rulesets or repository
  variables at preflight. Existing Preview/Production Environments were unrestricted.
- Sanity production/staging exist and are public. Preflight CORS:
  http://localhost:3333. Existing tokens had Viewer/Editor roles, not Deploy Studio.
- Sanity's additional token-role list exposes `deploy-studio` (“Deploy Studio
  (Token only)”), described as Studio/GraphQL deployment access. No credential
  was created during that read-only role inspection; no dataset/host scope is claimed.
- Existing production webhook reviewed: create/update/delete, production only,
  POST, blank filter/projection, no drafts/versions, API v2021-03-25.
- Preview dataset split from Production; every Preview now staging, API token
  Production-only, obsolete branch-specific override removed. Project ID/Axiom/
  Production variables and protection retained.
- After scoped approval, only the shared main web/Studio dataset keys changed
  to staging. Symlinks/credentials/overrides were retained. All five untracked
  VQA documents differ from cleanup and were preserved; the original spec is
  untouched. No branch/worktree retirement or production content write occurred.
- Temporary registration config validated four cases (staging succeeds;
  production/empty dataset/wrong project refused), with no app ID present.
  Approved upload registered `rebuild-us-staging` application
  `ck7gqk9vvug43du0fixso9t1`; production ID remains `o63zudaedp7xa2joo1srkzya`.
- Hosted staging manifest returned HTTP 200, createdAt
  `2026-12-09T13:22:11.994Z`, one rebuild workspace, project nj0067fd, dataset
  staging. Browser title identified staging and showed the persistent
  “STAGING dataset: changes here never reach www.rebuild.us” banner.
  Sanity redirects the root through Dashboard; an initial 404 disappeared on
  fresh navigation. Static manifest access worked without that UI redirect.
- Temporary registration config was replaced with the actual target map.
  Sanity loads CLI config before dotenv and catches config exceptions; the final
  CLI explicitly loads local defaults and exits on invalid target to prevent
  swallowed-error fallback.

## Local validation so far

| Check | Observed result |
| --- | --- |
| Pinned Node/pnpm | Node 24.22.2, pnpm 10.15.1 |
| Frozen installs and Vercel CLI | Both implementation worktrees pass; installed Vercel 68.9.0 |
| Web typecheck | 0 errors, 0 warnings; 1 existing deprecated iframe scrolling hint |
| Studio typecheck | pass |
| Dataset/Studio target + marker regressions | 9 tests passed |
| Studio tests | 35 passed |
| Studio staging build after early-env fix | pass, no config-read error |
| Unset/local full fixture build/test | 149 passed, no skips |
| Production full fixture build/test | 149 passed, no skips |
| Preview full fixture build/test | 149 passed, no skips |
| Tokenless published staging web build/test | 100 passed, 46 fixture-only skips |
| Worktree helpers without a configured Git identity | 37 passed, isolated synthetic commit objects/stub gh/pnpm; no author configuration or identity overrides |
| Complete infrastructure suite | 60 passed on both implementation lines, no skips; target, workflow, artifact, paging, partial-failure and helper regressions |
| Workflow-only splash bootstrap | Exact workflow fallback passes against isolated commit 33a9a6e12eb7a2a0c25198cd1b0694bb40744ffa with published production data; both pinned dlx typechecks, web tests and Studio build |
| Minimal splash bootstrap | Frozen install, both installed typechecks, 35 published-production web tests and Studio build pass; no V2 pages or schemas added |
| Shared infrastructure | 17 scripts and ci.yml byte-identical between the feature and minimal splash bootstrap |
| Workflow syntax | actionlint 1.7.7 passes on the shared workflow |
| Changed JavaScript syntax | 19 node --check invocations pass; POSIX helpers also pass sh -n |
| Real splash artifact inspector | 11 routes and current published production hero validated on Astro output; not a Vercel CLI candidate or provider verification |
| Splash local/Production/Preview | Unset build preserves nine HTML routes and byte-equivalent robots; browser Production and tokenless-staging Preview checks pass at 390/768/1440px |
| Full published production marker scan --redact | exit 0; 0 matching strings |
| Local browser Preview | 390px English/Spanish Home: one noindex, production canonical, no overflow; 768px Spanish PDF: noindex, production canonical, PDF object; 1440px 404: noindex/no canonical; robots Disallow:/ |

Fixture runs explicitly clear dataset/project/token values and use an inert
client that throws on any live fetch. Their passing output is not proof of
V2 production readiness. The production marker pass does not imply required
V2 production documents already exist.

Pinned dependency install reports TypeScript-5 peer ranges in existing Sanity/
Astro transitive dependencies. No major workaround/upgrade was applied; both
TypeScript-6 checks and both builds passed locally. Ubuntu PR and branch checks
subsequently passed, as recorded below. The pre-existing localhost:3333 Studio
process was not stopped or changed; it may retain its previously loaded
production environment.

The main bootstrap initially failed because esbuild 0.27.0 resolved a missing
native optional dependency to an installed 0.25.12 binary. A forced install
inside the new bootstrap worktree restored the native packages and regenerated
its own lockfile. The minimized esbuild install check, pinned CLI version and
subsequent frozen install passed. No application dependency version was removed
or upgraded; existing peer variants were re-resolved for the requested tooling.

The separate workflow-only commits are
`d1ca8f699adcf747e37ec89ae1afd01db9d548f4` on the cleanup-based feature and
`33a9a6e12eb7a2a0c25198cd1b0694bb40744ffa` on the main-based checks branch.
Those local checks alone do not establish fork-variable or production-provider
behavior. Hosted staging was subsequently replaced by the final target-map/
share-link build and verified against a unique Actions run, as recorded below.

Final shared checks passed against implementation source
`c4dedc3c991ee6428ba958258278cdf11a17f6a3` (staging) and
`9e48376b1091dcac6f5396d335e0f254bcf78bc0` (splash). Both frozen installs,
installed typechecks, live web tests, Studio builds and infrastructure suites
passed. Staging also ran the V2, three-environment and Studio test commands.
Only the absent optional V2/environment/Studio scripts were skipped on splash.
The actual checks entry points emitted those exact SHAs, with staging Studio
deployment requested only for the staging manual-run simulation. No deployment
runner or provider write was executed. The final production marker scan again
returned zero matches.

Splash browser QA used the real local build and language switcher. Production
normal/share/404 routes retained their existing indexability and canonicals.
Preview English/Spanish Home, Spanish PDF and 404 each emitted one noindex;
PDF/image URLs used staging, production canonicals stayed unchanged, robots
disallowed all paths, and tested layouts had no horizontal overflow. The
standalone PDF's existing favicon.ico 404 and the deliberate missing-page 404
were observed. Task-owned QA servers and Chrome tabs were closed; existing
user servers were left alone.

## Verified account rollout after scoped approvals

- Repository variables are `SANITY_PROJECT_ID=nj0067fd` and
  `PRODUCTION_DEPLOY_ENABLED=false`. Existing Environment `Production`
  resolves workflow `production`; it permits branch main only. Staging permits
  branch staging only. Neither policy permits tags. Existing Preview was left alone.
- Pete privately created Sanity `rebuild-staging-studio-ci`, Deploy Studio
  (Token only), and staging's `SANITY_AUTH_TOKEN`. Role/secret metadata were
  verified without reading the value. Owner Pete, explicitly non-expiring,
  next rotation 2027-03-09 approved. No dataset/host scope is claimed.
- Real Ubuntu 24.04 PR checks passed:
  [main PR #10 run](https://github.com/toolnyc/rebuild_us/actions/runs/48320521428)
  and [staging PR #11 run](https://github.com/toolnyc/rebuild_us/actions/runs/48320522672).
  All deployment jobs skipped. Prescribed v4 Actions emitted Node 20
  deprecation warnings and ran successfully on forced Node 24; pins were retained.
- Approved squash merge of [PR #11](https://github.com/toolnyc/rebuild_us/pull/11)
  produced `daa1b3b0155af15113ceec477407252f847c69ec`.
  [Its staging push run](https://github.com/toolnyc/rebuild_us/actions/runs/48345784357)
  passed checks in 1m13s and real unattended Studio deployment/verification in
  54s; production skipped. Required schema deployment succeeded.
- Public hosted staging build-info returned HTTP 200 and exactly:

  ```json
  {"sha":"daa1b3b0155af15113ceec477407252f847c69ec","dataset":"staging","host":"rebuild-us-staging","appId":"ck7gqk9vvug43du0fixso9t1","runId":"48345784357","runAttempt":"1"}
  ```

  Dashboard/editor shows the persistent staging banner. Actual English and
  Spanish copy buttons put the expected `rebuild-us-staging.vercel.app` links
  on the clipboard, not production links. No fields were edited or published.
- Staging web `dpl_BUrEPYhBRrBQMw3SWprqHi83Q3Dq` is READY at
  [the actual generated Preview](https://rebuild-us-tuc4adnnb-toolnyc.vercel.app),
  with branch alias `rebuild-us-web-git-staging-toolnyc.vercel.app`.
  After Pete signed into agent Chrome, live QA passed at 390px English/Spanish
  Home, 768px Spanish PDF, and 1440px 404. One noindex meta each, production
  canonicals where applicable, staging image/PDF datasets and no overflow.
  HEAD normal/PDF 200 and missing route 404, each with `X-Robots-Tag: noindex`.
  Robots GET 200/text/plain exactly disallowed `/`; normal image HEAD 200.
  A clean anonymous feature Preview redirected to Vercel login.
- This does not prove the still-unconfigured stable staging hostname's exact
  noindex/nofollow header or public access. Local screenshots at 390/768/1440
  remain untracked in the original checkout by Pete's choice, not attached to a PR.
- Sanity Dashboard reports Content Agent unsupported by the pinned Studio;
  editing navigation and copy controls worked. No upgrade/setup change was made.
- Approved merge-commit [PR #10](https://github.com/toolnyc/rebuild_us/pull/10)
  produced `b5ffac07b1cf8536eb55daf5425033c390e43477`.
  [Main push run](https://github.com/toolnyc/rebuild_us/actions/runs/48350360500)
  passed checks in 58s; both deployment jobs skipped. The entire main change is
  one 237-line workflow file, with no application/schema change.
- Existing Vercel Git automation produced READY production
  `dpl_HwGzP6EC9HorMRLPC7mzGBEeW7yL` at that main SHA, replacing the preflight
  deployment. Anonymous production browser verification at 390px returned
  HEAD 200, no X-Robots-Tag or robots meta, original canonical/Allow robots,
  production assets, founding-member iframe and no overflow. Root apps/web,
  Node 24.x, main production branch, auto-assign true and protection were retained.
  This is approved legacy Git deployment activity, not proof of the new
  production candidate/Studio/promotion adapter.
- Active rulesets 29120831 (main) and 29120832 (staging) were created only after
  real checks on both branches. Effective API inspection proves PR required,
  `checks` from GitHub Actions app 15368, strict up-to-date policy, zero approvals,
  no bypass actors, non-fast-forward and deletion restrictions. Main allows
  merge only; staging merge/squash. No linear-history rule.
  Repository merge/squash remain enabled, rebase disabled, and auto-delete was
  enabled only after both deletion protections were verified. No destructive
  push/force/delete or stale-merge probe was attempted.
- The shipped worktree helper created `sync/main-b5ffac0` from current
  origin/staging and passed its frozen install. A non-fast-forward local merge
  incorporated current main ancestry without changing application files.
  Publication is for separate review; its merge and worktree retirement are
  not approved at this snapshot.

## Remaining rollout and acceptance gates

- Minimal splash-only pinned-tooling/pipeline bootstrap. No V2 pages/schemas on main.
- Independent production Deploy Studio and Vercel credentials, with owners/
  expiry/rotation recorded without values.
  Pete must create/authorize the repository-restricted dispatch token.
- Fork PR public-variable behavior, without a secret workaround.
- Green back-sync review PR and separately approved merge commit into staging.
- Stable staging alias assignment, noindex header/HTML/robots/assets on real
  deployment; only then public-exception approval. Feature Preview auth retained.
- Staging hook/webhook with reviewed published-event filter and separately
  approved staging publish/update/unpublish smoke tests, with READY alias movement.
- Approved production publishing pause, settled promotions, recorded Studio
  revision, auto-assign false, old webhook disabled, main Git deployment disabled.
- Tokenless unpromoted production splash candidate, removal of Production token
  only after it passes, and explicitly approved production Studio/web manual run.
- Exact final artifact tested/uploaded/promoted, content/source fences,
  hosted unique run/attempt build-info, READY/domain verification, unchanged
  staging alias, identifiers/results only in diagnostics.
- Replacement production dispatch webhook, HTTP 204 followed by successful
  Actions/domain verification and concurrency evidence; revoke old hook only
  after success. No production publish test without separate approval.
- Back-sync every main change; remove transitional dlx fallback only after both
  lines have pinned/locked scripts. No automatic security PR closure.
- Scoped retirement approval, ancestry/clean/reachability proof, explicit
  detached-commit retention decision; preserve unique VQA docs/overrides before
  any rebuild-v2 checkout switch. No cleanup was approved or executed.
- Final end-to-end production splash output unchanged after handover. The
  separate V2 content migration/release/cutover is not part of this implementation.

No real forms or donations were submitted. Production Studio was not uploaded,
production Actions was not enabled, and no production document was mutated.
The approved workflow-only main merge triggered the existing production Git build.
