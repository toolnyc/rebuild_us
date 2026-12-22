> **Where things live** - Client: NewWorld | Bucket: `clients/NewWorld/` | Dropbox: `_Clients/NewWorld/` | Registry: Notion "Repos" DB (IDs in `~/Code/toolhub/CoS/NOTION.md`)

# REBUILD.US

Re-development of [rebuild.us](https://rebuild.us) for newworld.inc. This is a rebrand and full information-architecture change from the current WordPress site to a new "national association for disaster survivors" positioning.

See `CONTEXT.md` for the domain language and `docs/adr/` for architectural decisions (start with `docs/adr/0001-stack.md`).

## Current phase: full site build

The splash site (Phase 1) is live at `www.rebuild.us`. The project is now building the **full site**, launching the **week of 2026-12-02**: new pages laid out per the V2 wireframes and styled with the existing design system. It stays fully static (ADR-0012).

Read `docs/full-site.md` before building any page. It holds the sitemap, the page list with proposed routes, the block order per page, the mapping from Figma layout blocks to existing components, and the open questions.

Visual styling and component defaults come from Figma [Styled Components](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=84-2143) and [Styled Wireframes](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=84-2624), documented in `docs/design-system.md` and `docs/full-site.md`. Earlier grayscale wireframes and sitemap slides are superseded for styling.

## Stack

- **Frontend:** Astro `output: 'static'` with the Vercel adapter, Tailwind CSS v4 with brand design tokens (`docs/design-system.md`), GSAP for entrance motion, and Lenis for smooth scrolling
- **CMS:** Sanity (Studio on Sanity hosting); document types in use — `siteSettings`, `homePage`, `resourcesPage`, `membershipHubPage`, `getInvolvedPage`, `newsroomPage`, `rebuildUsPage`, `donatePage`, `utilityPage`, `newsArticle`, `partner`, `resourceGuide`, `resourceVideo`, `sharePage` (unlisted PDF pages at `/share/<slug>`, ADR-0011). Five placeholder page singletons from the earlier IA also exist, hidden and unrendered: `aboutPage`, `newsPage`, `contactPage`, `caseStudiesPage`, `memberPortalPage`. Spanish is editor-managed via parallel `*Es` fields (ADR-0008)
- **Structure:** pnpm-workspace monorepo (`apps/web`, `apps/studio`)
- **Hosting:** Vercel; canonical origin is `https://www.rebuild.us` (ADR-0010). The environment rollout moves production to serialized Actions checks → production candidate → matching Studio → web promotion. Staging and feature branches retain Vercel Git Preview deployments. See `docs/environments.md` for rollout status; do not enable production automation before its handover gates.
- **Integrations:** Solidarity Tech (`act.rebuild.us`) — general signup and Get Involved form embeds, whose URLs are set in `siteSettings` or page form blocks, with UTM pass-through (ADR-0009); Fundraise Up — checkout modal opened after the signup form submits (capture-then-pay, ADR-0005); Plausible Analytics — direct site-specific script tag in `BaseLayout.astro`, production-only (`VERCEL_ENV === "production"`), tracking custom events `Signup`, `Donation Started`, `Donation Completed`, and `404`, with `/share/<slug>` and `/es/share/<slug>` untracked (ADR-0018)
- **Tooling:** TypeScript strict, Node 24.22.2, pnpm 10.15.1, locked TypeScript 6.0.3 and Astro check 0.9.12. Prettier is installed but not enforced; there is no ESLint. Active main/staging rulesets require a PR and up-to-date `checks` from GitHub Actions. Main still has only the workflow bootstrap; its minimal tooling/pipeline bootstrap remains gated.

See `docs/adr/0001-stack.md` and the other ADRs in `docs/adr/` for the decisions behind this. There is no backend, auth, or database.

## Workflows

### Checks before committing

```
pnpm install --frozen-lockfile
pnpm --filter web typecheck
pnpm --filter studio typecheck
pnpm --filter web test
pnpm --filter web test:v2
pnpm --filter studio test
pnpm --filter studio build
pnpm test:infra
pnpm --filter web test:environments  # when environment/indexability changes
```

The web build reads live Sanity content, so it needs `SANITY_PROJECT_ID` in `apps/web/.env`. `test/spanish-routes.test.mjs` asserts the built route pairs; extend it when adding routes.

### Environments and branch workflow

`main` is production; long-lived `staging` is the integration branch. Exactly
two public Sanity datasets exist: production and staging. Every local worktree,
Studio, hotfix, and Vercel Preview uses staging by default. Production reads
are explicit: `SANITY_DATASET=production SANITY_API_TOKEN= pnpm --filter web build`.
Invalid or missing datasets fail closed. Fixture builds are offline only.

Develop in a short-lived worktree, never directly in main/staging checkouts:
`scripts/worktree-new.sh feat/<slug>`; hotfixes require
`scripts/worktree-new.sh hotfix/<slug> --hotfix`. Feature PRs into staging squash;
release/hotfix PRs into main and back-sync PRs into staging use merge commits.
Back-sync after every main change. See `docs/agents/workflow.md`.

Publishing pushes/PRs, merges, uploads, external settings, worktree retirement,
and content writes need Pete's scoped approval. Never force checkout over user
work. A helper does not authorize publishing or cleanup.

Preview HTML is noindex. Only the approved stable staging host may become
public, after real header/robots/asset validation and approval. Feature Previews
remain authenticated. Noindex is not privacy: never store sensitive test data,
submit live forms, or complete donations in staging.

### After any Sanity schema change

Test schemas in local staging Studio. Verified staging automation deploys Studio
after successful Studio/toolchain/workflow-changing pushes; manual staging runs
always deploy it. Production Actions remains disabled until its approved handover.
After handover, production runs always deploy Studio from the checked SHA before
web promotion, including content rebuilds.

The shared target map selects one workspace and the exact host/application:
`rebuild-us.sanity.studio` (production), `rebuild-us-staging.sanity.studio`
(staging). Never run the old hardcoded production configuration with staging
data. Hosted verification must match the unique Actions build-info, not just
a zero CLI exit. Do not deploy production Studio during staging review.

### Do not run the seed script against production

`seed` and `seed:v2` call `createOrReplace`, overwrite editor work, and refuse
production/unset datasets. Neither seed nor guarded orphan cleanup runs in CI.
Ask before any staging reseed, removal, or overwrite. Production content
preparation and the first staging→main V2 release require the separately
approved `docs/v2-cutover.md`; environment work does not launch V2.

## Agent skills

### Issue tracker

Issues and PRDs live as GitHub issues, managed via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical triage roles mapped to identically-named GitHub labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
