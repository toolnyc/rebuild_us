# Spec 4: Studio and CMS

**Status: Awaiting human VQA** (implemented 2026-12-09).

Implementation is on `v2-studio-and-cms`, based on `origin/v2-cleanup`.

### Implementation verification

- Studio tests: 29 passed, including the pinned 88-field Settings schema,
  bilingual adjacency, expanded fieldsets, shared helper defaults, dataset
  guards, and post-write verification.
- Studio build and TypeScript 6 check passed. Web build/tests passed (56
  passed, 30 fixture-only skips); web type check passed with no diagnostics.
- Staging dry run listed all 10 orphaned fields. The approved write removed
  them from `siteSettings`, with no draft present, and saved removed values in
  an OS-temp JSON backup. A second write reported nothing to do.
- An independent before/after comparison confirmed every other staging field,
  including the Hurricane Isaias announcement, was unchanged. Production's
  complete Settings document was unchanged, including
  `_updatedAt: 2026-09-03T18:39:30Z`. An unapproved production write exited 1
  before creating a client.
- No production writes, re-seeding, or Studio deployment were performed.

### Human VQA remaining

Use this worktree, free the approved `http://localhost:3333` port, and run
`pnpm --filter studio dev:staging`; sign in to Sanity. The isolated browser
could open our Studio at an alternate origin, but Sanity blocked access because
only `http://localhost:3333` is approved. The default-port launch failed because
another process already owns it. No CORS settings were changed.

- Verify `Rebuild (staging)` and the persistent STAGING banner, plus seeded V2
  copy in Home. Verify production's default local Studio has `Rebuild` and no
  banner, without editing production content.
- Verify the eight Settings tabs and default Announcement tab, bilingual
  values shared between topical tabs and Español, expanded collapsible
  fieldsets, and the available All fields tab.
- Verify Settings has no Unknown fields notice. UI rendering and Spanish
  editing were not verified in an authenticated browser.

Decisions R1 to R3 and R17 in the [README](./README.md). Independent of the
other specs. No production writes and no `sanity deploy` in this spec.

## 1. Show the dataset in Studio (R1)

**Today.** `apps/studio/sanity.config.ts` has one workspace titled "Rebuild"
with `dataset: process.env.SANITY_STUDIO_DATASET ?? "production"`.
`apps/studio/.env` sets it to `production`. Nothing on screen names the
dataset, which is how production was mistaken for staging.

**Change**

- Workspace title includes the dataset when it is not production, for example
  `Rebuild (staging)`. Production stays "Rebuild".
- Add a persistent banner for non-production datasets through
  `studio.components.navbar`: render the default navbar plus a full-width strip
  reading "STAGING dataset: changes here never reach www.rebuild.us" (use the
  actual dataset name). Use `@sanity/ui`, already a dependency. Production
  shows no banner.
- Add `"dev:staging": "SANITY_STUDIO_DATASET=staging sanity dev"` to
  `apps/studio/package.json`. Do not edit `apps/studio/.env`.
- Docs: in `AGENTS.md` ("V2 staging") and `docs/v2-cutover.md` ("Staging
  workflow"), replace the long command with `pnpm --filter studio dev:staging`
  and state that the hosted Studio at `rebuild-us.sanity.studio` always shows
  production until cutover.

**Accept**

- `pnpm --filter studio dev:staging` shows the staging title and banner, and
  Home shows the seeded V2 copy.
- `pnpm --filter studio dev` shows "Rebuild" with no banner.
- `pnpm --filter studio build` and the Studio type check pass.

## 2. Organize Settings (R3)

**Today.** `apps/studio/schemaTypes/siteSettings.ts` has about 80 fields in two
groups from `contentGroups`: "Content" (default) and "Español".

**Change.** Field names, types, and stored values do not change. Only `groups`,
`fieldsets`, each field's `group` / `fieldset`, and field order change.

Groups, in this order, with Announcement as the default:

| Group | Fields |
| --- | --- |
| Announcement | `showAnnouncement`, `announcementText`, `announcementCtaLabel`, `announcementDestination` |
| Currently watching | `watchingLabel`, `currentlyWatching` |
| Navigation | `navMenu`, `navLabel`, `navGetHelp`, `navResources`, `navMembershipHub`, `navGetInvolved`, `navMembership`, `navVolunteer`, `navNewsroom`, `navRebuildUs`, `navDonate`, `englishLanguageLabel`, `spanishLanguageLabel` |
| Footer | `footerAssociation`, `footerRebuildUs`, `footerRebuildUsHome`, `footerGetInvolved`, `footerLegalDisclosure`, `footerCopyright`, `footerPrivacyEs` |
| Forms & donations | `getInvolvedFormSrc`, `defaultSignupHeading`, `defaultSignupSubcopy`, `signupFormLabel`, `donateCampaignId`, `rebuildUsCampaignId` |
| Social | `instagramUrl`, `facebookUrl`, `youtubeUrl`, `xUrl`, `followAlongEs` |
| UI labels | pagination (`paginationPrevious`, `paginationNext`, `paginationLabel`), share (`shareLabel`, `shareCopy`, `shareCopied`, `shareFailed`), carousel (`carouselPrevious`, `carouselNext`), `archiveLabel`, and the Spanish-only legacy labels `backHomeEs`, `videoPlayEs`, `downloadLabelEs`, `guidesEmptyEs`, `guidesDisasterTipsheetsEs`, `guidesSurvivorsEs`, `guidesFemaEs`, `guidesInsuranceEs` |
| Español | every `*Es` field |

Rules

- Every `*Es` field belongs to two groups: its topical group and `es`
  (`group: ["navigation", "es"]`). In the topical tab it sits directly after
  its English field.
- `textPair` and `headingPair` in `shared.ts` hard-code `group: "es"` on the
  Spanish twin and are used by every other schema. Do not change their default
  behaviour. Add an optional parameter (or a small local wrapper in
  `siteSettings.ts`) that adds the topical group to both fields.
- Inside "UI labels" and "Navigation", use collapsible `fieldsets`
  ("Pagination", "Share", "Carousel", "Guide sections", "Language switch") so
  the tabs stay scannable. Fieldsets default to expanded.
- The `watchingItem` object inside `currentlyWatching` keeps its own
  `contentGroups`.
- Every existing field appears in at least one tab. The implicit "All fields"
  tab remains available.
- Add short `description` text where a field's effect is not obvious:
  `announcementDestination` (accepts `/path`, `#anchor`, or `https://`),
  `getInvolvedFormSrc`, the two campaign IDs (which Donate card each drives).
- The stale comment "Nav Resources reuses the legacy navResourcesEs field"
  moves with the field.

**Tests**

- Add a `node --test` file under `apps/studio/scripts/test/` (the folder
  exists) or extend an existing one: load the schema, assert the set of
  `siteSettings` field names is identical to the set before this change (keep
  the list in the test), every field has at least one group, and every field
  whose name ends in `Es` includes `es`.
- If spec 3 has already added `navClose` / `navCloseEs`, include them in
  Navigation and in the expected list.

**Accept**

- Local staging Studio shows eight tabs in the order above; Announcement opens
  first.
- Editing a Spanish value in a topical tab shows the same value in Español.
- No "Unknown field" warnings are introduced, and no stored value changes
  (compare `*[_id == "siteSettings"][0]` before and after opening Studio).
- `pnpm --filter web test` still passes with no web change, proving the web
  build reads the same fields.

## 3. Unset orphaned fields on staging (R2, R17)

**Today.** Both datasets store these `siteSettings` fields that no schema
defines and no code reads: `statsFoundingEs`, `statsNetworkEs`,
`statsSurvivorsEs`, `statsNetworkValueEs`, `statsSurvivorsValueEs`,
`joinDestination`, `resourcesDestination`, `foundingMemberFormSrc`,
`fundraiseUpCampaignId`, `navJoinEs`.

**Change**

- Before writing the script, confirm nothing reads them:
  `rg` each name across `apps/` excluding `v2-migration-dry-run.mjs` and
  `seed.mjs`. If any live code reads one, stop and report.
- New script `apps/studio/scripts/unset-orphaned-settings.mjs`:
  - Dataset from `process.argv[2]`, then `SANITY_STUDIO_DATASET`. No default.
  - Refuses an unset dataset. Refuses `production` unless both
    `--allow-production` is passed and `CONFIRM_PRODUCTION_WRITE=siteSettings`
    is set; this path exists for cutover and is not exercised now.
  - Dry run by default: prints each target document ID (`siteSettings` and
    `drafts.siteSettings` if present), which of the 10 fields are set, and
    their current values. Writes only with `--write`.
  - With `--write`: saves the removed values to a timestamped JSON file under
    the OS temp directory and prints its path, then issues one transaction that
    unsets exactly those 10 paths. Never touches other fields.
  - After writing, re-fetches and exits nonzero if any of the 10 remain or if
    any other field differs from the pre-write snapshot (ignore `_rev` and
    `_updatedAt`).
  - Idempotent: a second run reports nothing to do and exits 0.
  - Reuse the env loading and client setup pattern from `seed-v2.mjs`. The
    field list lives in one exported constant.
- Add `"unset:orphaned": "node scripts/unset-orphaned-settings.mjs"` to
  `apps/studio/package.json`.
- Run on staging: dry run first, review the output, then `--write`.
- `docs/v2-cutover.md`, "Orphaned siteSettings values": state that staging was
  cleaned on the run date, and replace the manual instruction with the script
  command for production, still gated on the full backup and explicit
  production-write approval.
- The production founding announcement is not changed here. It is replaced at
  cutover (runbook input 13).

**Tests**

- Unit-test the pure parts under `apps/studio/scripts/test/`: the dataset
  guard (unset, production without both confirmations, staging) and the
  function that computes which fields to unset from a document. No network in
  tests.

**Accept**

- Dry run on staging lists the 10 fields; `--write` removes them; a re-run
  reports nothing to do.
- `*[_id == "siteSettings"][0]` on staging no longer contains any of the 10
  keys and every other key is unchanged, including the Hurricane Isaias
  announcement.
- Running against `production` without both confirmations exits nonzero and
  makes no request that writes.
- Production `siteSettings._updatedAt` is unchanged from
  `2026-09-03T18:39:30Z`.
- Local staging Studio shows no "Unknown fields" notice on Settings.
