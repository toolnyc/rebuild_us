# Environment rollout evidence

Preflight date: 2026-12-09. Implementation is **not complete** until the remaining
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
TypeScript-6 checks and both builds passed locally. Ubuntu PR/branch checks
subsequently passed as recorded below. The pre-existing localhost:3333 Studio process was not stopped or
changed; it may retain its previously loaded production environment.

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
share-link build and uniquely verified against Actions, as recorded below.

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

## Verified staged account rollout

### Refreshed minimal splash bootstrap checks

After merging current main locally, the actual `scripts/ci/checks.mjs` entry
point passed against source `470e9d54c3341cfd3aeff24dccf0606fb0b31376`
with tokenless published production data and local PR-style inputs. This was
not a hosted GitHub test-merge run or a provider candidate/upload.
Frozen install, installed web/Studio typechecks, production web tests, Studio
build and offline infrastructure tests all passed. Optional absent legacy
fixture/environment/Studio test commands were no-ops, not additional coverage.
Node 24.22.2 and pnpm 10.15.1 were verified; no dependency update was applied.

All 13 infrastructure JavaScript files passed `node --check`; all three POSIX
helpers passed `sh -n`. Fresh actionlint could not run because its temporary
1.7.7 binary is gone and no actionlint/Go executable is installed. The unchanged
workflow and shared runtime/helper files remain byte-identical to published
staging, whose real Ubuntu checks passed. The original untracked spec and this
branch's spec copy have identical Git blob hashes. `git diff --check` passed.
Only rollout documentation changed after this source check.

### Account evidence

- Repository variables and exact branch-only Environments are configured;
  production Actions stays disabled. Existing Environment `Production` matches
  workflow `production`; staging permits staging only. No tag policies or
  production secrets were added.
- Pete's independent staging Deploy Studio (Token only) credential is verified,
  explicitly non-expiring, next rotation 2027-03-09. It successfully deployed
  schemas/Studio; no dataset/host scope is claimed.
- Real Ubuntu PR checks passed for [main](https://github.com/toolnyc/rebuild_us/actions/runs/48320521428)
  and [staging](https://github.com/toolnyc/rebuild_us/actions/runs/48320522672).
  Deployment jobs skipped. Pinned v4 Actions emitted Node 20 warnings and passed
  under forced Node 24; pins were retained.
- [PR #11](https://github.com/toolnyc/rebuild_us/pull/11) squash-merged staging
  implementation; [PR #10](https://github.com/toolnyc/rebuild_us/pull/10) merged
  workflow-only main; [PR #12](https://github.com/toolnyc/rebuild_us/pull/12)
  back-synced main with a merge commit. Each had exact-head conversational
  approval. Main is an ancestor of current staging.
- [Main push CI](https://github.com/toolnyc/rebuild_us/actions/runs/48350360500)
  passed; deployments skipped. The legacy Git integration produced READY
  production `dpl_HwGzP6EC9HorMRLPC7mzGBEeW7yL` at main
  `b5ffac07b1cf8536eb55daf5425033c390e43477`. Anonymous browser checks retained
  the splash, production assets/form/canonical, indexability and no overflow.
- [Staging back-sync CI](https://github.com/toolnyc/rebuild_us/actions/runs/48356221174)
  passed checks and unattended Studio deployment; production skipped.
  Public build-info HTTP 200 exactly matched staging SHA
  `6ab22e418bc3cd626f5087e6ab93b30438543f8f`, dataset staging,
  host rebuild-us-staging, app ck7gqk9vvug43du0fixso9t1, run 48356221174,
  attempt 1. Hosted banner and real bilingual copy buttons were verified.
- Active rulesets 29120831 main / 29120832 staging require PRs, strict fresh
  `checks` from GitHub Actions app 15368, zero approvals, no bypasses,
  non-fast-forward or deletion. Main merge only; staging merge/squash.
  Rebase off; auto-delete enabled only after both deletion protections passed
  API inspection. No destructive protection probe was attempted.
- Stable staging hostname was approved, assigned to Preview staging and
  verified before its separately approved public exception. A discovered
  pre-existing automatic staging-alias exception was separately approved for
  removal. Only the stable hostname remains excepted; anonymous generated
  feature and automatic staging branch URLs still redirect to Vercel login.
- Anonymous stable-host normal/Spanish/PDF/404 GET/HEAD pass expected 200/404,
  exact noindex/nofollow header, one noindex meta, production canonicals where
  applicable and disallow robots. Images/stylesheets/fonts pass 200; font
  CORS/cache headers retained; PDF embedding passes 200. Responsive 390/768/1440
  checks passed. Existing standalone PDF favicon.ico 404 remains.
- Staging hook and Sanity webhook are enabled with the exact filter in
  environments.md, empty projection and drafts/versions excluded. Owner Pete,
  no automatic expiry, joint rotation 2027-03-09 explicitly approved.
  Both included Sanity webhook slots are used; no plan upgrade was performed.
- Initial hook verification had two operational failures: a timed-out clipboard
  action appears to have resumed and produced two staging builds, not one;
  then a provider identifier was printed before it was recognized as the hook
  capability. After disclosure and scoped approval, that URL was revoked,
  the hook replaced, and Sanity's target updated/verified. No capability is
  repeated here. A clean replacement verification produced exactly one READY
  build, `dpl_tLZ3r4Ym2shcmqxzYGic551GqekP`, and moved the stable alias.
- Separate content-write approval covered only a unique temporary staging share
  document, existing staging PDF selection, publish/update/unpublish and test
  draft cleanup. Every published event produced a READY alias change:

  | Event | Deployment | Observed bilingual routes |
  | --- | --- | --- |
  | Create/publish | `dpl_Gq7SvNEepYLukKceCVi338qyTKaU` | 200, exact original test titles |
  | Update/republish | `dpl_36uRDTWb5c8DSUgxSKKEmg8SxyPg` | 200, exact updated test titles |
  | Delete/unpublish | `dpl_AsVVCMWLtQYz4r4rv9MY6p8aWd9M` | both 404; original Home/share still 200 |

  All use the unchanged current staging SHA. Draft-only cleanup listed only
  the test draft; authenticated Studio returned to the original seven share
  documents with no test entry. No assets or existing documents were modified.
  Latest observed deployment sequence contains only those three content builds
  and their prior baseline, not a feature rebuild.
- Local screenshots remain untracked in the original checkout by Pete's choice,
  not committed/attached. Preserved VQA/spec/overrides and other user work were
  not retired or moved. No forms/donations or production document writes occurred.
- Both exact hosted Studio origins and localhost:3333 show credentialed CORS
  Allowed, with no change required. Existing Dashboard Content Agent warning
  remains; no upgrade/setup change was attempted.
- This unpublished minimal splash branch now includes current main ancestry
  via a normal merge. Relative to main, the only new page endpoint is
  environment-aware robots.txt; no V2 page or schema was added.
  Refreshed local validation is recorded above.

## Remaining rollout and acceptance gates

- Publish/review this minimal splash-only pinned-tooling/pipeline bootstrap,
  then merge only after the separate production pause/settings approval.
  No V2 pages/schemas on main.
- Independent production Deploy Studio and Vercel credentials; record owners/
  expiry/rotation without values.
  Pete must create/authorize the repository-restricted dispatch token.
- Observe fork PR public-variable behavior without a secret workaround.
- Approved production publishing pause, settled promotions, recorded Studio
  revision, auto-assign false, old webhook disabled, main Git deployment disabled.
- Approved [candidate-only rehearsal](environments.md#handover-rehearsal-before-enabling-production)
  on merged main with production automation disabled. Require the unpromoted
  READY identifier and unchanged alias evidence before Production token removal.
  Then separately approve the full production Studio/web manual run.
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
The approved workflow-only main merge triggered an existing production Git build.
