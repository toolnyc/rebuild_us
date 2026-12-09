# Spec: production, staging, and development environments

- Status: Implementation-ready design, confirmed with Pete on 2026-12-09. Account-level preflight and implementation validation are still required.
- Scope: Git branches and worktrees, GitHub rulesets and Actions, Vercel project `rebuild-us-web`, the two hosted Sanity Studios, publish triggers, environment variables, pinned tooling, and workflow documentation.
- Out of scope: executing the V2 content cutover, changing production content, production dataset writes, dataset creation/import/deletion, security-audit remediation, and scheduled staging refreshes.
- This review authorizes editing this spec only. Implementing it, deploying Studios, changing external settings, and retiring work require a separate implementation instruction and the approvals below.

## 1. Approved decisions

These supersede the earlier proposal where they differ.

| ID | Topic | Decision |
| --- | --- | --- |
| E1 | Production | `main` is the production branch. Actions checks and builds a production web candidate, deploys the production Studio, then promotes the candidate. Independent production Git deployments are disabled. |
| E2 | Staging | Long-lived `staging` branch at `rebuild-us-staging.vercel.app`, using Vercel Preview. |
| E3 | Access | Staging is public only after noindex validation. Feature previews retain Vercel Authentication. Noindex uses HTTP headers, HTML metadata, and robots.txt; it is not a privacy control. |
| E4 | Development | Short-lived branches, normally based on `origin/staging`, each in its own worktree and with a Vercel Preview. No long-lived `dev` branch. |
| E5 | Datasets | Exactly `production` and `staging`. Every local worktree, local Studio, and Vercel Preview, including hotfixes, defaults to staging. Production reads are explicit commands or production CI. |
| E6 | Studios | One workspace per hosted Studio: `rebuild-us` for production and `rebuild-us-staging` for staging. No dataset switcher. Dataset selection determines both host and app ID. |
| E7 | Staging base | Verified published `v2-cleanup` head `efb84238f0c6100eb49003da075b72f98dcf8693`, including VQA round 2. Recheck before branching; stop if the approved head moved. |
| E8 | Bootstrap | Land checks on `main` before the V2 cutover. Keep that workflow commit separable; follow with the minimal tooling and production-pipeline bootstrap, without V2 application code. |
| E9 | Merge policy | Feature PRs into staging squash. Release PRs into main and back-sync PRs into staging use merge commits. Back-sync after every main change, including releases, hotfixes, and bootstrap changes. |
| E10 | Fresh checks | Both protected branches require an up-to-date PR and the `checks` status from GitHub Actions. |
| E11 | Production publishes | Sanity production publishes send a direct GitHub repository dispatch into the same serialized production pipeline. The old production Vercel deploy hook is retired after verification. |
| E12 | Rollback | Emergency web rollback while production automation is paused, followed by a checked revert PR to restore code and Studio. No arbitrary historical-ref or tag deployment workflow. Content restoration needs separate approval. |
| E13 | Content gate | V2 PRs into main and all V2 production deployments, including content rebuilds, require the existing marker gate. Staging can contain markers. CI diagnostics must not print matching content values. |
| E14 | Tooling | Pin Actions to immutable revisions and CI tools to exact versions now, retaining TypeScript 6 and pnpm 10 rather than introducing a major upgrade. |

## 2. Evidence and current state

Read-only verification on 2026-12-09 established:

- `origin/main`: `d6ea1d5fcc7d5299770ec6c14a171c6a40e235f9`, the splash site.
- Local and published `v2-cleanup`: `efb84238f0c6100eb49003da075b72f98dcf8693`, tracking `origin/v2-cleanup`. No initial push of supposedly unpushed cleanup work is needed.
- `origin/v2-standardization`: `201faaca6d5002d3327c124c543adb52d1094396`. No published `staging` branch yet.
- GitHub `toolnyc/rebuild_us` has no rulesets, allows merge/squash/rebase, and has automatic branch deletion off.
- Vercel project ID: `prj_PwFAaSe4EmbkUg4gc2WlNmERhnh2`. Production branch `main`, root directory `apps/web`, Node `24.x`, `autoAssignCustomDomains: true`, protection `all_except_custom_domains`.
- Both inspected code lines hardcode the production Studio host/app ID in `sanity.cli.ts`. Changing only `SANITY_STUDIO_DATASET` is not a safe first staging deploy.
- The cleanup candidate adds Studio script tests and the persistent staging dataset banner. CI must run those tests, not just the Studio build.
- `check-markers.mjs` currently prints complete matching values. It needs a redacted CI mode.
- The installed Sanity CLI help includes `--yes`, `--no-build`, and `--schema-required`. Its deploy implementation gives app ID precedence over host; without an app ID it looks up/creates the exact configured host. Some target-resolution errors are logged and returned rather than thrown. Unattended authentication/registration has not been tested; a zero exit alone is not deployment proof.

Earlier inventory recorded production domains `www.rebuild.us`, `survivors.rebuild.us`, and `rebuild-us-web.vercel.app`; shared Production/Preview Sanity variables; production hook `sanity-publish`; two public Sanity datasets; one production webhook; Studio host `rebuild-us`; localhost Studio CORS; shared local `.env` symlinks; and [security PR #9](https://github.com/toolnyc/rebuild_us/pull/9). Reverify these account-level facts during preflight. Do not report them as newly verified here.

Existing worktrees include the main checkout, `rebuild-v2`, five cleanup/VQA worktrees, and two detached style-proof worktrees under `/private/tmp`. No worktree, untracked document, or branch is disposable merely because it appears in this inventory.

## 3. Target state and environment matrix

| | Production | Staging | Development |
| --- | --- | --- | --- |
| Branch | `main` | `staging` | `<type>/<slug>`; hotfixes branch from main |
| Web deployment | Actions-controlled Vercel Production | Vercel Git Preview | Vercel Git Preview |
| Web URL | `https://www.rebuild.us` | `https://rebuild-us-staging.vercel.app` | Actual Preview URL returned by Vercel, not a guessed branch-slug URL |
| Access | Public | Public, noindex | Vercel Authentication, noindex |
| Web dataset | `production` | `staging` | `staging` |
| Hosted Studio | `https://rebuild-us.sanity.studio` | `https://rebuild-us-staging.sanity.studio` | Local Studio using staging |
| Publish rebuild | Sanity → Actions → coordinated deployment | Sanity → Vercel staging hook | No automatic content rebuild |
| Merge into branch | Release/hotfix: merge commit | Feature: squash; back-sync: merge commit | Push after approval to publish a Preview |

The canonical site origin remains `https://www.rebuild.us` (ADR-0010). Preview noindex does not change production canonicals or translated-route behavior. Studio-generated staging share links are the deliberate origin exception.

| Location | Variables / credentials |
| --- | --- |
| GitHub repository variables | `SANITY_PROJECT_ID`; `PRODUCTION_DEPLOY_ENABLED` (initially `false`, exactly `true` to enable production deployment) |
| GitHub Environment `production` | Only branch `main`; vars `SANITY_STUDIO_DATASET=production`, `VERCEL_ORG_ID` from the existing project account, `VERCEL_PROJECT_ID=prj_PwFAaSe4EmbkUg4gc2WlNmERhnh2`; secrets `SANITY_AUTH_TOKEN`, `VERCEL_TOKEN` |
| GitHub Environment `staging` | Only branch `staging`; var `SANITY_STUDIO_DATASET=staging`; secret `SANITY_AUTH_TOKEN` |
| Vercel Production | `SANITY_PROJECT_ID` unchanged; `SANITY_DATASET=production`; existing Axiom configuration unchanged; no `SANITY_API_TOKEN` after tokenless validation |
| Vercel Preview, all branches | `SANITY_PROJECT_ID` unchanged; `SANITY_DATASET=staging`; no `SANITY_API_TOKEN`; remove the old branch-specific dataset override |
| Shared local web `.env` | `SANITY_PROJECT_ID`; `SANITY_DATASET=staging`; existing optional local `SANITY_API_TOKEN`, never copied into CI or Vercel |
| Shared local Studio `.env` | `SANITY_STUDIO_PROJECT_ID`; `SANITY_STUDIO_DATASET=staging` |
| Sanity production webhook | Repository-restricted GitHub dispatch token in its Authorization header; no document content in the payload |
| Sanity staging webhook | Secret staging deploy-hook URL, stored only in webhook configuration |

Two Sanity Deploy Studio credentials isolate staging and production credential rotation. Do not claim they are dataset- or host-scoped unless the actual Sanity role proves that. Target validation and GitHub Environment restrictions are also required. No CI job receives a Sanity content-write token.

The GitHub dispatch token is a fine-grained token restricted to `toolnyc/rebuild_us`, with **Contents: write**, the permission GitHub requires for repository dispatch. It is not a dispatch-only credential. Pete creates/authorizes it; record owner, expiry, and rotation procedure by name only. Never use or extract an existing personal CLI credential for the webhook.

## 4. Repository implementation

### 4.1 Dataset and Studio target safety

1. Validate dataset values as exactly `production` or `staging` in `apps/studio/sanity.cli.ts`, `apps/studio/sanity.config.ts`, `apps/web/src/lib/sanity.ts`, and the migration dry run. Reject missing, empty, unknown, and inherited-property names such as `toString`; do not use an unchecked cast plus `in` membership. Validate the project ID before network access too.
2. Use a shared Studio target definition so CLI deployment and editor link generation agree:

   | Dataset | Host | App ID | Share-link origin |
   | --- | --- | --- | --- |
   | production | `rebuild-us` | `o63zudaedp7xa2joo1srkzya` | `https://www.rebuild.us` |
   | staging | `rebuild-us-staging` | Newly registered staging app ID | `https://rebuild-us-staging.vercel.app` |

   The production app ID is retained, not replaced. The staging app ID must be resolved and committed before the target-map feature merges; it is a bootstrap output, not a placeholder allowed in shipping code.
3. Register the staging Studio **after** preparing a temporary staging-only `sanity.cli.ts` in the feature worktree: validate the project ID and require `SANITY_STUDIO_DATASET=staging`; set `api.dataset: 'staging'` and `studioHost: 'rebuild-us-staging'`; omit both `deployment.appId` and deprecated `app.id`. The inspected installed implementation then looks up/creates that exact host rather than selecting the default production app. After explicit upload approval:

   ```sh
   SANITY_STUDIO_DATASET=staging pnpm --filter studio exec sanity deploy --yes --schema-required
   ```

   Verify the resulting host/application and staging dataset, and record the printed app ID. Never run the old hardcoded production configuration with a staging dataset, or use newer unsupported `--create`/`--url` flags as a workaround. If account registration fails, stop without touching production.
4. After registration, set the returned staging app ID in the final configuration. Normal deployment must fail before uploading if either the selected app ID or host is absent/mismatched. Remove temporary registration configuration before merging. Validate both targets without uploading production Studio during this staging phase.
5. Preserve the staging banner and single workspace. `SlugWithCopyLinks.tsx` uses the selected dataset's share-link origin for both languages. Automated builds also write a non-secret `build-info.json` into the Studio build, recording checked SHA, dataset, expected host/app ID, and unique Actions run/attempt. Verify that exact file from the hosted Studio after deployment; neither a success exit nor a pre-existing build at the same SHA proves this run deployed.
6. Web fixture builds using `REBUILD_TEST_CONTENT` may initialize an inert fixture-only client without a dataset. That exception must never perform a live fetch or apply to Studio, migration, or deployment commands. Fresh deployment builds explicitly clear fixture variables.
7. Update both `.env.example` files to staging; describe the web token as optional, local-only draft access. Preserve the existing seed production refusal and guarded orphan-field cleanup; neither runs in CI.

### 4.2 Noindex

Add a web environment helper based on `process.env.VERCEL_ENV !== 'preview'`. Unset/local and `production` retain current indexability; every Preview is non-indexable. CI prebuilt production builds explicitly set `VERCEL_ENV=production`; do not rely on Vercel injecting it into prebuilt output.

- `BaseLayout.astro` and `SharePdfPage.astro` emit noindex for Preview. Preserve existing per-page noindex, including `canonicalUrl === false`, without duplicate/conflicting robots metadata.
- Replace `public/robots.txt` with a prerendered `src/pages/robots.txt.ts`. The indexable response is byte-equivalent to the existing file:

  ```text
  User-agent: *
  Allow: /

  Sitemap: https://www.rebuild.us/sitemap.xml
  ```

  Preview instead returns `User-agent: *` and `Disallow: /`, with no production sitemap advertisement. Preserve `text/plain` response semantics.
- Extend `apps/web/vercel.json` with `X-Robots-Tag: noindex, nofollow` on all paths for the exact staging host. Preserve the existing font headers. If a different host is later approved, update the target map, header condition, examples, and docs together.
- Test unset, production, and Preview builds, including English/Spanish normal routes, share routes, and 404 output. Verify headers on the actual deployment; local artifact tests cannot prove Vercel header behavior.
- Noindex is not protection against accessing staging content or Sanity-hosted PDFs. Both datasets are public. Never put sensitive test data in staging or submit live forms/donations there.

### 4.3 Pinned tooling

Versions resolved from the environment/package registry during this review:

| Tool | Pin |
| --- | --- |
| Local / Actions Node | `24.22.2` (Vercel remains managed `24.x`) |
| pnpm | `10.15.1`, the installed version |
| `@astrojs/check` | `0.9.12` |
| TypeScript | `6.0.3`, not the registry's TypeScript 7 latest |
| Vercel CLI | `68.9.0` |
| `actions/checkout` | `11d5960a326750d5838078e36cf38b85af677262` (v4) |
| `actions/setup-node` | `49933ea5288caeca8642d1e84afbd3f7d6820020` (v4) |
| `pnpm/action-setup` | `b906affcce14559ad1aafd4ab0e942779e9f58b1` (v4) |

These are available pins, not a claim that their combination has passed CI. Verify on Node 24/Ubuntu before enabling deployment; dependency changes need explicit reviewed replacements if compatibility fails.

- Root: `packageManager: pnpm@10.15.1`, `.nvmrc` with `24.22.2`, Node engine restricted to major 24, and exact Vercel CLI devDependency.
- Web: exact Astro check and TypeScript devDependencies; `typecheck` script.
- Studio: exact TypeScript devDependency; `typecheck` script.
- Update and commit the corresponding lockfile; CI installs with `--frozen-lockfile`.
- The initial workflow-only bootstrap may use exact `pnpm dlx` package versions while these scripts are absent. That transitional path pins direct tools but not their entire dependency graph. The final state uses installed, locked tools on both main and staging. Remove the fallback after both bootstrap lines have the scripts.
- Any additional Actions, such as artifact transfer, require immutable SHA pins too. Do not introduce floating `latest`, TypeScript 7, or a Sanity upgrade as a workaround.

### 4.4 Required checks

The required status is exactly `checks`, with no path filters that leave it pending. Run on every PR into main/staging and every push to those branches. PR jobs have repository variables and read-only permissions, never deployment secrets; do not use `pull_request_target` to run contributor code.

Dataset selection is based on the PR **base**, otherwise the allowed branch: main uses production, staging uses staging. Fixture runs are a separate offline check, not evidence of production-content readiness.

Run in order after a frozen install:

```sh
pnpm --filter web typecheck
pnpm --filter studio typecheck
pnpm --filter web test
pnpm --filter web run --if-present test:v2
pnpm --filter studio run --if-present test
pnpm --filter studio build
```

The optional test scripts do not exist on the legacy splash line; they do on the final V2 staging line and must actually run there. Type checks are mandatory; only their exact-version bootstrap fallback is temporary.

For V2 code, PRs into main also run:

```sh
node apps/studio/scripts/check-markers.mjs production --redact
```

Add and test `--redact` before this invocation is enabled. It prints document IDs/field paths and counts, never matching values. Preserve the marker patterns and full published-document scan. Tokenless CI scans published content, not drafts. Detect V2 from the presence of its `test:v2` script; if V2 is present but the marker script is missing or fails, fail `checks`. Do not silently skip the gate with `--if-present`. Legacy splash checks skip this V2-specific gate until cutover. Retained legacy documents with markers can block the V2 gate; resolving them remains approved cutover work, not an excuse to narrow the scan.

Workflow dispatch is accepted only on main or staging. Unsupported branches/tags fail clearly before a deployment job can receive secrets. Manual redeploys always rebuild/check the current approved branch, not an arbitrary historical checkout.

### 4.5 Workflow and concurrency contract

Keep `.github/workflows/ci.yml` identical across main and staging. Its events are:

```yaml
name: CI
on:
  pull_request:
    branches: [main, staging]
  push:
    branches: [main, staging]
  repository_dispatch:
    types: [sanity-production-publish]
  workflow_dispatch:
permissions:
  contents: read
concurrency:
  group: ${{ github.event_name == 'pull_request' && format('pr-{0}', github.event.pull_request.number) || github.ref_name == 'main' && 'production' || format('branch-{0}', github.ref_name) }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

This is the trigger/concurrency contract, not a complete runnable workflow. Implement the jobs below with the pins and commands above.

| Job | Runs when | Contract |
| --- | --- | --- |
| `checks` | All supported events | Execute section 4.4; expose checked source SHA. PRs check the test merge. Non-PR branch runs resolve the current branch head when execution starts, and pin subsequent checkouts to that SHA. |
| `deploy-staging-studio` | Successful staging push/manual run, never PR | Environment staging; use checked SHA and hardcoded staging dataset. Deploy after changes to `apps/studio`, the root lockfile/package/workspace/toolchain inputs, or Studio deployment workflow/config. Manual runs always deploy. |
| `deploy-production` | Successful main push, production repository dispatch, or main manual run; deployment enabled | Environment production; use checked SHA; build/check a fresh production artifact, deploy Studio, then promote. Every production run deploys the Studio from that same SHA, including content rebuilds. |

No deployment job runs on a PR. Gate production with `PRODUCTION_DEPLOY_ENABLED == 'true'`, initially false during bootstrap. Validate the Environment dataset against the hardcoded job target; a misconfigured variable must fail, not redirect deployment.

For staging change detection, an all-zero/missing push `before` SHA, inaccessible comparison commit, or failed diff is a conservative **deploy**, not an accidental skip. Do not inspect only `apps/studio` and miss dependency/toolchain changes.

Production checks and deployment share the fixed `production` concurrency group for all three triggers. Never cancel an in-flight production deployment automatically. GitHub retains only one pending run and does not promise FIFO ordering; pending events can coalesce. Resolve latest main when the retained run starts, build fresh published content, and check head/content again before promotion. Do not promise one deployment per publish.

### 4.6 Production deployment sequence

Implement one deployment job so there is no unlocked gap between Studio deployment and web promotion. The workflow permissions remain read-only; Vercel and Sanity deployment credentials live only in the production Environment.

1. Checkout the checked SHA, install pinned dependencies, set both dataset variables to production, clear `REBUILD_TEST_CONTENT` and `SANITY_API_TOKEN`, and set `VERCEL_ENV=production`.
2. Link to the existing Vercel project through `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`. `vercel pull --yes --environment=production` supplies existing build configuration/variables without creating or changing a project. Validate project/account identity. Never print downloaded `.env` contents or upload them as artifacts.
3. Record the current live production deployment and Studio revision before changing either. Capture a deterministic manifest/hash of the published production document IDs and revisions, including document additions/deletions. Keep content values out of logs.
4. Repeat required live-content checks on this fresh production checkout, including the marker gate for V2. Fixture tests may overwrite build output, so they must finish before creating the deliverable artifact.
5. Run `pnpm exec vercel build --prod`, then exercise the existing web tests against the resulting site output and inspect indexability/routes. Existing tests read `apps/web/dist`; in this disposable CI checkout, point that generated test directory at the final `.vercel/output/static` candidate if the paths differ, then run `node --test apps/web/test/*.test.mjs` without another build. Never accidentally test the earlier fixture `dist` or run `pnpm test` after producing the candidate, since it rebuilds. Explicitly verify published production content and the absence of fixture/staging values. Compare the content revision manifest after the gate/build; if it changed, stop and let a new publish/manual run build fresh content. The revision manifest helper must itself detect changes while paging rather than claim a stable snapshot from a moving scan.
6. Upload that exact checked output, without assigning production domains:

   ```sh
   pnpm exec vercel deploy --prebuilt --prod --skip-domain --yes \
     --meta githubDeployment=1 --meta githubCommitRef=main \
     --meta githubCommitSha="$CHECKED_SHA" --token="$VERCEL_TOKEN"
   ```

   Execute from the repository root linked in step 2, respecting the existing `apps/web` project root. Capture the returned candidate URL/ID privately for subsequent steps; wait until it is READY. Do not rebuild during promotion or promote a Preview artifact with staging values.
7. Verify main still matches the checked SHA. Build Studio with the production target, then deploy that built output:

   ```sh
   pnpm --filter studio build
   pnpm --filter studio exec sanity deploy --yes --no-build --schema-required
   ```

   `SANITY_AUTH_TOKEN` authenticates deployment. Validate the selected app's actual project/host against the target map before upload, and insert this run's build-info file before `--no-build`. After upload, verify the hosted build-info matches this exact SHA, dataset, target, and run/attempt; failure or timeout prevents web promotion. Record the deployed Studio revision. A schema-store failure is a deployment failure, not a warning allowed to reach promotion.
8. Recheck source head and content revision manifest immediately before promotion. If either moved, do not promote this stale candidate; retain the live web and report that Studio may already have advanced.
9. `pnpm exec vercel promote "$CANDIDATE_URL" --token="$VERCEL_TOKEN"`. Wait for promotion to finish and verify the public production domains point to this candidate, with expected routes, indexability, and production content. Verify the staging alias did not move.
10. Report checked SHA, web deployment ID, Studio revision, content manifest hash, and checks. Logs/artifacts contain identifiers and results, not tokens or CMS values. Deployment failure must be visible as a failed Actions run; webhook HTTP 204 means accepted, not deployed.

This coordination is **not an atomic transaction** across Sanity and Vercel. Routine schema changes must remain compatible with the previous live web while the new Studio is available. An incompatible migration or the first V2 cutover needs the separate approved runbook and editor/automation pause.

| Failure | Required outcome |
| --- | --- |
| Pre-Studio checks, gate, content fence, or candidate build/upload fail | Live web and Studio remain unchanged; no promotion. |
| Studio deployment fails | No web promotion. Sanity may have partially updated; record actual state and require operator review. |
| Studio succeeds, source/content moves or promotion fails | Previous web remains live unless promotion actually completed; report the advanced Studio. Retry current main/content or use the rollback procedure, never silently redeploy an older Studio. |
| Promotion times out | Inspect pending promotion and actual aliases; the CLI timeout does not cancel promotion. Do not claim rollback or start another promotion until state is known. |

## 5. Account configuration

### 5.1 GitHub

Create Environments and variables/secrets before enabling deploy jobs. The required `checks` job must run on each branch before activating that branch's ruleset. In particular, do not protect main with a missing status before its checks bootstrap can land.

- Repository: enable merge and squash, disable rebase.
- Main ruleset: require PR, `checks` from GitHub Actions, up-to-date branch, merge commits only, no force push/deletion.
- Staging ruleset: require PR, the same fresh `checks`, allow squash and merge commits, no force push/deletion, no linear-history rule.
- Required GitHub approvals: zero because Pete and agents use the same identity. Pete's conversational approval remains a workflow requirement, not an identity-enforced security boundary. No standing bypass is added for agents.
- Only after deletion protection is active on main and staging, enable `delete_branch_on_merge`. This must not delete staging on a release or main on a back-sync.
- GitHub cannot select a staging merge method by the PR's source branch. The prescribed commands select it; CI can validate allowed branch flow, but cannot know the future merge-button selection. Do not claim pre-merge enforcement of that distinction.

### 5.2 Vercel

1. Before creating staging, split dataset values: Production stays production; all Preview branches use staging. Keep project ID unchanged and remove the `v2-standardization` override.
2. Remove the token from Preview first and prove a tokenless build with published staging content. Remove it from Production only after a tokenless production candidate is checked without promotion. Do not unnecessarily expose token values while splitting shared variables.
3. Configure `rebuild-us-staging.vercel.app` for Preview branch staging. If unavailable, stop for Pete to approve a replacement; do not silently pick another name or create a second project.
4. Keep staging protected until its noindex build passes. Then add only that exact host to Deployment Protection Exceptions if needed, without disabling project-wide protection. Verify unauthenticated GET/HEAD and normal assets; feature Preview URLs must remain protected.
5. Add deploy hook `sanity-publish-staging` on staging. Verify a hook-triggered READY deployment updates the stable staging alias, not merely a generated URL.
6. Disable automatic production promotion (`autoAssignCustomDomains: false`) before switching production orchestration. This is defense in depth while the old hook/integration could still fire. Keep manual Actions promotion as the only normal production promotion path afterward.
7. Add `git.deploymentEnabled: { main: false }` to `apps/web/vercel.json` on both code lines as part of the minimal production bootstrap. Keep staging/features enabled and the Git repository connected. Verify main pushes create no independent Git deployment and explicit CLI prebuilt deployments still work. Do not set legacy `github.enabled: false`, which can disable staging hooks.
8. Retire the old production hook only after the replacement Actions webhook passes the handover checks. Never leave an active hook that can independently promote production after handover.

Preserve the existing production branch, production domain associations, root directory, Node major, and Axiom configuration. Secrets/hook URLs never go in Git, issues, PRs, this spec, or screenshots.

### 5.3 Sanity

- Create the staging webhook, dataset staging, POST to the staging Vercel hook. Audit the old trigger/filter: include relevant published create/update/delete events (including unpublish), exclude drafts and versions. Record the exact reviewed filter; do not blindly copy a production-only or incomplete filter.
- Configure production webhook name `Actions rebuild on publish (production)`:
  - URL: `https://api.github.com/repos/toolnyc/rebuild_us/dispatches`.
  - Dataset production; relevant published create/update/delete; drafts/versions excluded.
  - Method POST; `Accept: application/vnd.github+json`, supported GitHub API-version header, and Authorization bearer token stored only in Sanity.
  - GROQ projection/body shape: `{ "event_type": "sanity-production-publish" }`. No document fields or PII in `client_payload`.
  - Test for HTTP 204 and then successful Actions completion/domain verification. Never share/export a webhook configuration containing its Authorization header.
- Obtain the two Deploy Studio tokens and production Vercel credential through approved account tooling/manual setup. Tokens never receive `SANITY_STUDIO_` names that would expose them in the Studio bundle.
- Verify hosted Studio registration/CORS for both exact Studio origins and localhost Studio, retaining necessary credentialed editor access. Add only missing origins; do not broadly open credentialed CORS.
- No seed, orphan-field write, import, dataset change, or production document mutation is part of this implementation. To test production dispatch, use a manual dispatch with the same payload; an actual production publish requires Pete's separate approval.

## 6. Worktree helpers and agent workflow

### 6.1 Helper contracts

Plain POSIX `sh` scripts in `scripts/`, executable and independent of the caller's working directory. Locate the repository from the script/common Git directory; explicitly target it in Git/gh commands. Resolve prerequisites before creating or deleting anything.

`worktree-new.sh <type>/<slug> [--hotfix]`:

- Allowed types: `feat`, `fix`, `chore`, `docs`, `hotfix`, `sync`. Slug is one lowercase alphanumeric/hyphen component, starts/ends alphanumeric. Reject unknown flags, extra arguments, traversal, whitespace, nested paths, and protected branch names; also use `git check-ref-format --branch`.
- `--hotfix` is required for `hotfix/*` and invalid for other types. It changes the base to `origin/main`, **not the dataset**. All other types, including sync, use `origin/staging`.
- Fetch both origin/main and origin/staging, verify the explicit base, and use `git worktree add --no-track -b` at `~/Code/clients/NewWorld/rebuild-wt/<type>/<slug>`. Including the type avoids collisions between `feat/foo` and `fix/foo`. Quote all paths/arguments; never interpolate unchecked branch/path input into a command.
- Refuse existing local/remote branch names, an existing destination, or a missing/unusable shared environment source. Do not reuse a branch or overwrite a symlink/file.
- Symlink both shared `.env` files from the main checkout; verify their dataset defaults are staging without printing secrets. Do not create production `.env.local` overrides.
- Run the frozen install in the new worktree. On failure, report the retained worktree and how to resume; do not delete partial work automatically. The new branch has no upstream until its first approved `git push -u`.

`worktree-done.sh <type>/<slug> <pr-number>`:

- Explicit PR number removes ambiguous branch-name/reused-branch lookup. Query the exact repository and PR; require MERGED, matching head repository/branch, expected base (main for hotfix, staging otherwise), and exact local HEAD matching the recorded PR head SHA. The PR's merge commit must be reachable from the fetched destination branch. Do not substitute branch ancestry for squash-merge proof.
- Validate the worktree path against the managed root. Refuse main, staging, detached/foreign worktrees, locked worktrees, unknown branches, and execution from inside the worktree being removed.
- Refuse modified tracked files, untracked files, later/unpushed commits, or user-created ignored files. Recognized generated dependency/build directories and the verified helper-owned `.env` symlinks are the only ignored-file exceptions. An ignored `.env.local` or note is user work, not cleanup material.
- After checks, use non-forced `git worktree remove`, then delete only the verified local branch (force deletion may be needed after squash; never bypass the proof above). Prune metadata and fetch with prune.
- Automatic GitHub branch deletion handles remote feature branches. If a remote branch remains, do not delete it if its SHA moved; report it and require explicit scoped deletion approval. Report which worktree/local/remote refs actually disappeared, not an assumed cleanup result.
- Network/PR lookup failure is refusal. No `rm -rf`, broad git clean/reset, or forced worktree removal.

Test helpers in isolated temporary repositories with stubbed gh responses, covering refusal paths. An optional real smoke PR needs approval and a small harmless change; do not merge empty test PRs or delete actual user work to test cleanup.

### 6.2 Agent procedure

Never develop or commit directly in the main/staging checkouts. Publishing pushes/PRs and merges require Pete's authorization; helper creation does not authorize them.

1. Start: `scripts/worktree-new.sh feat/<slug>` (or fix/chore/docs). Work in its returned path. Run the checks in AGENTS.md; schema changes are tested in local staging Studio.
2. After permission to present: `git push -u origin HEAD`, then `gh pr create --base staging`. Include linked issue when one exists, actual Vercel Preview URL, checks, staging content/schema changes, QA instructions, and UI screenshots at 390px/768px/1440px. Stop for approval.
3. After approval and fresh checks, from the feature worktree:

   ```sh
   gh pr merge <pr-number> --squash --match-head-commit "$(git rev-parse HEAD)"
   ```

   Do not use `--delete-branch`: gh can try deleting the checked-out local branch/worktree. Repository settings delete the remote branch; the cleanup helper handles local work afterward. Confirm the staging deployment is READY and the change is visible.
4. Cleanup from outside that worktree: `scripts/worktree-done.sh feat/<slug> <pr-number>`.
5. Release only on Pete's instruction: `gh pr create --base main --head staging`, then approved `gh pr merge <release-pr-number> --merge --match-head-commit <approved-staging-sha>`. Never delete staging. Confirm the coordinated production run, then back-sync.
6. Hotfix: `scripts/worktree-new.sh hotfix/<slug> --hotfix`; local/Preview data stays staging. Use explicit production read commands when needed; PR into main checks production. Merge with `--merge` and matched head SHA, then back-sync. Never fix a hotfix Preview by silently changing its dataset.
7. Back-sync after **every** main change through a staging-based temporary branch, so strict checks do not require pulling unreleased staging code into main:

   ```sh
   scripts/worktree-new.sh sync/main-<short-main-sha>
   # In the returned worktree; the helper has fetched origin/main too.
   git merge --no-ff origin/main
   git push -u origin HEAD
   gh pr create --base staging
   # After review and fresh checks:
   gh pr merge <sync-pr-number> --merge --match-head-commit "$(git rev-parse HEAD)"
   ```

   Resolve conflicts in this temporary worktree. Clean it with the same proof-based helper. If main already is an ancestor of staging, report that no sync is needed. Do not squash a sync PR or use GitHub's update-branch action on main to import unreleased V2.
8. Shared staging data: use additive schema changes; ask before reseeding, field removal, or overwriting editor changes. Destructive content operations need separate approval even on staging.

## 7. Local environment and documentation

- `~/Code/clients/NewWorld/rebuild` stays on main; `rebuild-v2` becomes the staging checkout only after its user work is preserved. Managed feature worktrees use `rebuild-wt/<type>/<slug>`, not `/private/tmp`.
- Change only dataset keys in the shared untracked `.env` files to staging. Preserve symlink targets, credentials, and unrelated variables. Existing `.env.local` files can override `.env`; inventory and reconcile them with Pete rather than overwriting/removing them. Verify effective values, not just example files.
- Explicit published production read/build: `SANITY_DATASET=production SANITY_API_TOKEN= pnpm --filter web build`. Studio production builds/checks explicitly set `SANITY_STUDIO_DATASET=production`; no helper opens a production-editing Studio by default.
- Before switching rebuild-v2, compare its untracked `docs/v2-vqa-round-2/` with the committed cleanup copy file-by-file. Keep differences and the untracked spec. Remove duplicate material only after exact comparison and scoped approval; never force checkout over it.

| File | Required update |
| --- | --- |
| `AGENTS.md` | Environments/branch workflow, checks and pinned typecheck commands, automatic coordinated production deployment, staging Studio automation, explicit approval boundaries. Remove the claims that there is no CI and that a Git push independently deploys production. |
| `docs/environments.md` | Target table and variable matrix; named hook/token inventory without values; content-to-deployment delay; manual redeploy/pause/resume; partial failures; rollback; token expiry/rotation owner. |
| `docs/agents/workflow.md` | Helper contracts and section 6.2 commands, main bootstrap exceptions, merge-method distinction, approval policy. |
| `docs/adr/0017-environments-and-branch-flow.md` | E1–E14, including the revised choice of Actions-controlled production. Reject long-lived dev, third dataset, workspace switcher, squash-only sync, arbitrary-ref rollback, and independent production deploy hooks. Record staging Git deploys as intentionally retained. |
| `docs/v2-cutover.md` | Existing staging dataset/branch/URL; remove obsolete dataset-create/import instructions and retired-branch override. First release is staging→main. Require backup/restore proof, approved content migration, editor/automation pause, content gate, coordinated deployment and rollback. Do not execute that runbook here. |
| `docs/v2-vqa-round-2/README.md` | Mark v2-standardization retired only when retirement actually completes; ongoing work is on staging. |

The revised cutover runbook must explicitly explain the dependency: release PR checks build V2 against production, so approved required production documents/content must exist before that PR can pass. Production publish automation is paused during their preparation so it cannot rebuild the splash with incompatible intermediate content. Content/schema/web compatibility and restoration are approved separately. The environment work neither prepares those documents nor bypasses the gate.

## 8. Rollout and approval gates

These phases are not all production-neutral and are not all independently reversible. Infrastructure rollback and preservation requirements are explicit below. Record pre-change configuration and deployment identifiers without secrets.

### Phase 0: Read-only preflight

- Refresh Git/account inventory; verify approved cleanup SHA, no missing work, dataset visibility, project/account IDs, production Studio ID, domain associations, protection, current webhook filters, and token permissions.
- Check requested domain/Studio host availability. If either is unavailable or account permissions/plan prevent the design, stop for Pete; do not invent a substitute architecture.
- Confirm tool pins and the actual CLI target-registration procedure. Do not prove it by deploying production.
- Inventory temporary worktrees, detached SHAs, ignored overrides, and the existing security PR. Keep [PR #9](https://github.com/toolnyc/rebuild_us/pull/9) open until its retarget/replacement is separately reviewed; no automatic audit rerun or PR closure is in this scope.

### Phase 1: Protected staging and safe Studio bootstrap

1. Set Preview dataset/token configuration while retaining Production values and public-domain protection.
2. Create staging at the approved published cleanup SHA. No unnecessary push of cleanup is required.
3. Prepare the infrastructure feature worktree manually, preserving current untracked work; safely register staging Studio and commit its final target map before any staging deploy automation runs.
4. Add noindex, dataset guards, share-link origins, helpers, tooling, marker redaction/tests, and docs. Keep the shared workflow in its own commit; tooling/config changes remain separable from V2 application changes.
5. Configure GitHub variables/Environments/secrets with production deployment disabled. Merge the bootstrap feature only after explicit approval and checks; this is the one unprotected staging bootstrap exception.
6. Verify the protected staging build and hosted Studio target/banner. No production Studio deployment or content write occurs in this phase.

### Phase 2: Main checks bootstrap, then branch protection

1. From a separate main-based worktree, cherry-pick the workflow-only commit into a checks-only PR. Its exact-version fallback must run on splash code with production data; production deployment remains disabled.
2. After green checks and approval, merge that PR. Existing Vercel integration may make an unchanged splash build before handover; verify production output instead of claiming no production activity occurred.
3. Activate each branch's fresh-check ruleset only after its workflow ran successfully. Enable automatic branch deletion only after both deletion restrictions are active.
4. Back-sync main through a staging-based sync PR. Subsequent main-only bootstrap PRs are documented exceptions to the normal staging-release flow and still require fresh checks/approval.

### Phase 3: Public staging and publish rebuild

- Add/assign the stable staging domain, deploy hook, and Sanity staging webhook.
- Validate noindex on the real deployment, then explicitly approve/publicize only the staging-domain protection exception.
- Verify a permitted staging publish/unpublish triggers a READY deployment at that alias, and normal feature Previews remain authenticated. Use approved temporary staging content only; do not overwrite existing editor work for the test.
- Verify hosted staging Studio editor access and copied English/Spanish share links.

### Phase 4: Production orchestration handover, still splash

1. Prepare a main-based minimal bootstrap PR with pinned/locked tools and the production Git-deployment disable config, not V2 pages/schemas. Bring matching infrastructure changes to staging without replacing its V2 lockfile wholesale. Keep the final shared workflow identical.
2. Before merging it, pause production publishing with Pete, set auto-assign production domains false, disable the old production Sanity webhook, and let outstanding builds/promotions settle. Record the current live web and Studio revisions. Production deployment remains disabled in Actions.
3. Merge after approval/fresh checks. Confirm main no longer independently Git-deploys. Build/check an unpromoted tokenless splash production candidate; remove Production's unused Sanity token only after it passes.
4. With explicit production Studio/deployment approval, enable production Actions and run a main manual deployment. Prove candidate READY → correct production Studio deployment → promotion and unchanged splash content/routes/SEO/forms. Do not submit a real form or donation.
5. Configure/enable the new Sanity production dispatch webhook. Use a manual repository dispatch to prove the same path and concurrency without changing production content; test an actual production publish only with separate approval.
6. After success, revoke/delete the obsolete production hook and resume approved publishing. If anything fails, keep automation paused/live aliases on the known-good deployment; restore the recorded integration settings only through a reviewed rollback. Never leave two active production promotion paths.
7. Back-sync and remove transitional tooling fallbacks once both lines have pinned scripts. Test the helpers in fixtures and complete the acceptance matrix below before retirement.

### Phase 5: Retire safely

With Pete's scoped approval, verify remote cleanup/standardization heads are ancestors of current staging before deleting them. Every temporary worktree must be clean and its commits preserved in a retained reachable ref. Detached style-proof commits need an explicit retention decision/anchor if not already reachable. Do not remove dirty/unique work or force removal because a branch was called temporary.

Preserve untracked docs/overrides, then switch rebuild-v2 to staging and update shared local defaults. Report retained exceptions. Close/retarget security work only through its separately approved follow-up. Do not claim V2 launched: production remains splash until the separate cutover.

### Phase 6: Separate V2 cutover

Use the updated `docs/v2-cutover.md` after its content/backup/restore decisions and production-write approval. This is the first V2 release PR. No cutover or production document write is included in completing this spec.

## 9. Acceptance and regression matrix

Implementation is complete only when these checks pass and their evidence is recorded. Account-dependent gates are stop conditions, not unresolved design alternatives.

| Area | Required evidence |
| --- | --- |
| Legacy compatibility | Bootstrap PR on splash/main passes both type checks, live web tests, and Studio build with production data; absent V2/Studio test scripts are the only intended skips. No V2 application code or content lands during handover. |
| V2 coverage | Staging PR runs web fixture tests and the cleanup candidate's Studio tests, plus live staging build/type checks. V2 release candidate runs the production marker gate. |
| Dataset guards | Tests for unset/empty/unknown/prototype-key values; production/staging routing; invalid project ID; no network access on invalid inputs. Fixture web build works in a fresh process with dataset/token absent and makes no live fetch. |
| Studio targets | Tests prove host/app ID/link origin per dataset and refusal on mismatch/missing ID. Unattended staging deploy works with the Deploy Studio credential. Mocks cover a CLI return without deployment and stale/missing/mismatched hosted build-info; those prevent web promotion. Validate production target/partial failures before any approved production deployment. |
| Noindex | Unset/production preserve existing robots/canonicals and per-page noindex; Preview normal/share/Spanish/404 HTML is noindex; real staging host has header on representative paths, disallow robots, and public assets. Production has no staging header. |
| Git protection | Direct push/force/deletion blocked on protected branches; stale PR checks block merge; main permits only merge commits; staging permits feature squash and sync merge. Release does not delete staging; sync does not delete main. Use API inspection/mocks where a destructive live probe would be required. |
| CI isolation | PRs/tags/feature manual runs cannot receive deployment secrets or deploy. Fork PR behavior is observed: public project variables must be available or `checks` fails clearly without a secret-based workaround. |
| Staging trigger | Approved publish/update/unpublish triggers a READY build and moves the stable staging alias. Feature previews stay protected and do not auto-rebuild on content publish. |
| Production trigger | Main push, manual run, and repository dispatch use the same concurrency group and target. No independent Git/hook production deployment or promotion remains. HTTP 204 is followed by observed Actions result. |
| Deliverable artifact | Production tests exercise the artifact actually uploaded after fixture tests, with explicit production environment and fresh published content. No fixture/token/env-file leakage; pinned prebuilt candidate is promoted without rebuilding. |
| Content stability | Marker fixtures preserve all existing patterns/counts, redact values, and fail correctly. Mock content changes during paging/build/Studio deployment invalidate the manifest fence and prevent promotion; additions/deletions are included. |
| Partial failures | Inject candidate failure, Studio/schema failure, stale source/content, promotion failure/timeout, and overlapping publish/push events in mocked orchestration. Assert ordering, no early promotion, latest retained run behavior, and truthful partial-state reporting. Do not damage production to exercise failures. |
| Helpers | Creation from another directory, no tracking, type/slug collision avoidance, hotfix staging defaults, failed install preservation; cleanup after squash/merge; refusal on open/closed/unrelated PR, moved head, wrong base/repo, dirty/untracked/ignored work, locked/protected/detached path, network failure, and execution inside target. No destructive effect on refusals. |
| Local preservation | Shared datasets and effective overrides verified without secret output; duplicate docs compared; unique/dirty/detached work retained or explicitly anchored before retirement. |
| End-to-end | Open/use staging site and hosted Studio, verify dataset banner/copied bilingual share links and preview access. Do not submit live forms/donations. Observe production public output unchanged after approved splash handover. |
| Documentation | All environment/branch/redeploy/rollback instructions agree; no stale retired-branch overrides, workflow-only final-state claims, floating tools, hook secrets, or promises of arbitrary-tag Studio rollback. |

Run the repository-prescribed checks after final implementation changes, plus the new guard/orchestration/helper tests. Validate workflow syntax with actionlint and script syntax with `sh -n`; validate Vercel config and the real deployment headers separately. Report skipped live checks and blockers explicitly; local tests alone do not establish account readiness.

## 10. Pause, retry, and rollback

- **Manual retry/rebuild:** dispatch CI on current main (production) or staging (staging). Unsupported refs are rejected. A main dispatch rebuilds/checks current production content and redeploys the matching Studio before promotion.
- **Pause production:** set `PRODUCTION_DEPLOY_ENABLED=false`, disable the production Sanity webhook and workflow scheduling as needed, cancel/wait for existing production runs, and inspect pending Vercel promotions. The variable alone does not stop a job that already passed its gate. Do not roll aliases back until in-flight promotion state is known.
- **Emergency web rollback:** after that pause and approval, roll Vercel back to the recorded known-good production deployment. Verify all production domains. This does not undo Sanity content or Studio, and the pipeline must remain paused so a publish cannot immediately replace the rollback.
- **Lasting code/Studio rollback:** create an explicitly approved main-based revert PR, reverting the affected release merge with the correct mainline parent or the affected hotfix/infra commits. Run production checks, review schema/content compatibility, merge with a merge commit, and run the coordinated pipeline. Do not rewrite published history or point main backward. Back-sync the revert into staging.
- **Content rollback:** outside this implementation. Follow the reviewed cutover backup/restore procedure and preserve intervening editor changes; code/Studio rollback does not restore documents.
- **Resume:** only after verifying code, Studio, aliases, content gate, and trigger configuration agree. Re-enable the production variable/workflow/webhook; old production hooks remain revoked. Record the recovered state and any remaining mismatch.

## 11. Explicitly deferred

- Scheduled production-to-staging content refreshes and a third dataset.
- Local read/write token separation beyond documenting that the existing local token never enters deployment CI.
- Security PR remediation/closure, release tags, extra notification integrations, and an arbitrary-ref rollback UI.
- A PR template (the QA contract is documented now).
- Coordinating staging web promotion with Studio; staging intentionally retains Git deployment, so additive schema compatibility remains required there.

## 12. Provider references

- [Vercel Git deployment controls](https://vercel.com/docs/project-configuration/git-configuration)
- [Vercel deploy: prebuilt and skip-domain](https://vercel.com/docs/cli/deploy)
- [Vercel promotion and timeout behavior](https://vercel.com/docs/cli/promote)
- [Assign a domain to a Git branch](https://vercel.com/docs/domains/working-with-domains/assign-domain-to-a-git-branch)
- [Deployment Protection Exceptions](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/deployment-protection-exceptions)
- [Sanity webhook headers and projections](https://www.sanity.io/docs/compute-and-ai/webhooks)
- [Sanity deploy command](https://www.sanity.io/docs/cli-reference/deploy) (use installed CLI capabilities, not newer documentation as proof)
- [GitHub repository dispatch permissions](https://docs.github.com/en/rest/repos/repos#create-a-repository-dispatch-event)
- [GitHub rulesets and strict checks](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
