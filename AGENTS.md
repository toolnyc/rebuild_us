> **Where things live** - Client: NewWorld | Bucket: `clients/NewWorld/` | Dropbox: `_Clients/NewWorld/` | Registry: Notion "Repos" DB (IDs in `~/Code/toolhub/CoS/NOTION.md`)

# REBUILD.US

Re-development of [rebuild.us](https://rebuild.us) for newworld.inc. This is a rebrand and full information-architecture change from the current WordPress site to a new "national association for disaster survivors" positioning.

See `CONTEXT.md` for the domain language and `docs/adr/` for architectural decisions (start with `docs/adr/0001-stack.md`).

## Current phase: full site build

The splash site (Phase 1) is live at `www.rebuild.us`. The project is now building the **full site**, launching the **week of 2026-12-02**: new pages laid out per the V2 wireframes and styled with the existing design system. It stays fully static (ADR-0012).

Read `docs/full-site.md` before building any page. It holds the sitemap, the page list with proposed routes, the block order per page, the mapping from Figma layout blocks to existing components, and the open questions.

Design sources (Figma file `EmtlSAPCMoFBiEl5noWHWZ`, "Rebuild - V2"):

- Sitemap: <https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=8-1769>
- Components (layout blocks): <https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=8-1818>
- Wireframes (pages): <https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=8-2234>

The wireframes are grayscale and define layout and draft copy only. Visual styling comes from `docs/design-system.md`.

## Stack

- **Frontend:** Astro `output: 'static'` with the Vercel adapter, Tailwind CSS v4 with brand design tokens (`docs/design-system.md`)
- **CMS:** Sanity (Studio on Sanity hosting); document types in use — `siteSettings`, `splashPage`, `privacyPage`, `resourcesPage`, `resourceGuide`, `resourceVideo`, `sharePage` (unlisted PDF pages at `/share/<slug>`, ADR-0011). Five placeholder page singletons from the earlier IA also exist, hidden and unrendered: `aboutPage`, `newsPage`, `contactPage`, `caseStudiesPage`, `memberPortalPage`. Spanish is editor-managed via parallel `*Es` fields (ADR-0008)
- **Structure:** pnpm-workspace monorepo (`apps/web`, `apps/studio`)
- **Hosting:** Vercel; canonical origin is `https://www.rebuild.us` (ADR-0010). The environment rollout replaces independent production promotion with Actions checks → production candidate → matching Studio → web promotion. Staging/features retain Git Preview deployment. See `docs/environments.md` for rollout/approval status; production automation stays disabled until handover is verified.
- **Integrations:** Solidarity Tech (`act.rebuild.us`) — founding-member signup and get-involved form embeds, whose URLs are set in `siteSettings`, with UTM pass-through (ADR-0009); Fundraise Up — checkout modal opened after the signup form submits (capture-then-pay, ADR-0005)
- **Tooling:** TypeScript strict; Node 24.22.2, pnpm 10.15.1, locked TypeScript 6.0.3/Astro check 0.9.12. Prettier is not enforced; no ESLint. Active main/staging rulesets require a PR and up-to-date `checks` from GitHub Actions. Published main still has only the workflow bootstrap; this minimal tooling/pipeline branch remains unmerged and approval-gated.

See `docs/adr/0001-stack.md` and the other ADRs in `docs/adr/` for the decisions behind this. There is no backend, auth, or database.

## Workflows

### Checks before committing

```
pnpm install --frozen-lockfile
pnpm --filter web typecheck
pnpm --filter studio typecheck
pnpm --filter web test
pnpm --filter studio build
pnpm test:infra
```

The web build reads live Sanity content, so it needs `SANITY_PROJECT_ID` in `apps/web/.env`. `test/spanish-routes.test.mjs` asserts the built route pairs; extend it when adding routes.

Type checks use the exact installed/locked tools. This splash line has no V2
fixture/Studio test scripts yet; CI runs them when present after cutover.

Local web/Studio defaults and every Preview, including hotfixes, use staging.
Production reads are explicit:
`SANITY_DATASET=production SANITY_API_TOKEN= pnpm --filter web build`.
Missing/invalid datasets fail closed. Keep exactly production and staging.

Never develop/commit directly in main/staging checkouts. Start with
`scripts/worktree-new.sh feat/<slug>`; hotfix requires `hotfix/<slug> --hotfix`.
Feature→staging squash; release/hotfix→main and back-sync→staging merge commits.
Back-sync every main change. See `docs/agents/workflow.md` for safe helpers and
the checks-only/minimal-pipeline main bootstrap exceptions, without V2 app code.
Publishing, PRs/merges, uploads, external settings, retirement and content writes
need Pete's scoped approval. Never submit live forms/donations in staging.

### After any Sanity schema change

Production Studio is `https://rebuild-us.sanity.studio/`; staging Studio is
`https://rebuild-us-staging.sanity.studio/`. The validated dataset selects one
workspace and the exact host/app. Test schema changes locally against staging.
Verified staging automation deploys Studio on Studio/toolchain/workflow-changing
pushes; manual staging runs always deploy. Production Actions remains disabled
until its approved handover. After handover, every production run deploys Studio
at the checked SHA before promotion, including content rebuilds. Verify the
unique hosted build-info, not CLI exit alone. No production upload during staging review.

### Do not run the seed script against production

The legacy seed calls `createOrReplace` and overwrites content. It never runs
in CI; do not run it against production. Ask before any staging overwrite or
removal. Environment setup does not prepare V2 production documents or launch
V2; its separate approved cutover must pass live production checks/marker gate.

## Agent skills

### Issue tracker

Issues and PRDs live as GitHub issues, managed via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical triage roles mapped to identically-named GitHub labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
