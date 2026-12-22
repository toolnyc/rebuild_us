# V2 content cutover

This is a **separate production-write/release approval**, not an environment
setup step. Production stays splash until this runbook is approved and executed.
See [environments](environments.md) for the coordinated pipeline and rollback.
Keep legacy documents and remaining legacy desk entries until verification.
V2 removes the `splashPage` schema/desk entry but retains the stored source for
the dry run. Deletion requires separate scoped approval.

## Approval and preparation

1. Confirm the environment rollout passed: strict checks on main/staging,
   staging alias/Studio, and the Actions-controlled splash production handover.
   Record the current production deployment, Studio revision, affected document
   IDs/revisions, and staging alias. Review schema/content compatibility with
   the prior live web and an explicit restoration plan.
2. Obtain approval for the exact content migration, backup/restore rehearsal,
   editor pause, and production automation pause. Disable the production
   Sanity webhook and set `PRODUCTION_DEPLOY_ENABLED=false`; inspect/wait for
   all in-flight Actions runs and Vercel promotions. The variable alone cannot
   stop an already admitted deployment. Keep the old production hook revoked
   after handover.
3. Export production with assets to a timestamped private archive outside Git.
   Verify document IDs/counts/revisions, assets, archive integrity, and a restore
   rehearsal in the approved existing staging destination, only after separately
   backing up/preserving staging editor work and approving any overwrite.
   Keep exactly the two persistent datasets. No create/import/restore operation
   is authorized by the environment implementation or these example read commands.
4. Run the explicit published-production dry run:

   ```sh
   SANITY_STUDIO_DATASET=production SANITY_API_TOKEN= \
     node apps/studio/scripts/v2-migration-dry-run.mjs
   ```

   It reads published documents and writes a private temporary snapshot,
   proposed Home/Privacy documents, and a report. It preserves original Privacy
   indices and all non-whitespace blocks in both languages. It is not a full
   dataset backup or an import command. Resolve omissions/existing targets and
   validate links, campaigns, references, images, bilingual text, and the
   approved Privacy Contact Us section. Track unresolved decisions in Notion.
5. **Prepare the approved required production documents/content before the
   release PR can pass.** V2 release checks build V2 against production and
   run the full marker gate. Staging fixture success cannot replace this.
   Production publish automation stays paused throughout preparation so it
   cannot rebuild splash from incompatible intermediate content. Preserve
   the prior splash's documents/settings and use compatible additive changes;
   do not deploy V2 Studio early merely to expose fields. The approved migration
   method, content/schema/web compatibility, and restoration are separate
   decisions. Do not publish incomplete replacements.
6. Run published production checks and
   `node apps/studio/scripts/check-markers.mjs production --redact`.
   Exit 0 is required, including retained legacy documents. Do not narrow
   the scan to bypass markers. Approval covers resolving those documents
   separately, not deleting them automatically.

## First V2 release

1. Create the approved `staging`→`main` release PR. Its fresh production checks
   and marker gate must pass at the approved staging SHA; never import unreleased
   staging into main via update-branch to satisfy strict checks.
2. After approval, merge with a merge commit and matched head SHA:

   ```sh
   gh pr create --repo toolnyc/rebuild_us --base main --head staging
   gh pr merge <release-pr-number> --repo toolnyc/rebuild_us --merge \
     --match-head-commit <approved-staging-sha>
   ```

3. With separate Studio/web deployment approval, enable and manually run the
   coordinated main pipeline while normal publish automation remains paused.
   Prove fresh final production artifact checks, candidate READY, exact
   matching Studio run/attempt build-info, source/content fences, promotion,
   all production aliases, and unchanged staging alias.
4. Open English/Spanish routes, normal/share/404 SEO, resource downloads,
   campaigns and embedded forms without submitting a form or completing a
   donation. Verify actual published production content and absence of fixtures/
   staging values. Report partial Studio/web state on failure.
5. Only after approval/verification resume editors and the new production
   webhook. Confirm dispatch acceptance followed by successful Actions/domain
   verification. Back-sync main into staging via a merge-commit sync PR.
6. Retire legacy desk entries/schemas/seed definitions only through reviewed
   follow-up. Delete legacy documents only after scoped approval, backup and
   intervening-edit preservation. Never seed production.

## Staging workflow

Both public datasets already exist. The staging branch starts at verified
cleanup SHA `efb84238f0c6100eb49003da075b72f98dcf8693`; its target URL is
`https://rebuild-us-staging.vercel.app`. Shared local defaults and every Vercel
Preview, including hotfixes, select staging. The staging Studio is
`https://rebuild-us-staging.sanity.studio`, with one workspace and a persistent
banner; production Studio remains separate. Use `pnpm --filter studio dev`
locally. Preserve existing ignored overrides.

After the publish-trigger rollout is verified, the staging Sanity webhook
rebuilds the stable alias through its staging Vercel hook. Until then, use an
approved manual redeploy. Staging remains protected until real noindex/asset
checks and public-exception approval. Feature Previews remain authenticated.
No seed/import/refresh is automatic; ask before overwriting editor work.
Do not submit live forms or complete donations.

## Marker gate and cutover inputs

From `apps/studio`, run `node scripts/check-markers.mjs staging`. A nonzero exit
is expected during review. Before launch, replace all marked copy in the final
candidate dataset and rerun against that dataset; exit 0 is required. The gate
includes confirmation notes, redacted bank details, placeholder EINs, description
placeholders, and bracketed capital placeholders. Also review unmarked targets
and editorial placeholders, including photos, press URLs, and Membership Hub URLs.

1. One Donor Policy & Disclosures page for both entities.
2. Rebuild Us tax status and deductibility: 501(c)(3), tax-deductible to the extent allowed by law.
3. Canonical Association name: Rebuild: The National Disaster Survivors Association.
4. Legal names, EINs, contact details, mailing addresses, and effective dates for policy placeholders.
5. Bank, wire, and brokerage details, entered in Sanity at cutover, never in Git.
6. Fundraise Up campaign IDs for both entities. Neither campaign ID was present in the imported settings.
7. Keep the Resources video library although the wireframe omits it. Supply playable video URLs and the Home film destination.
8. Get Help contains Resources and Membership Hub.
9. Terms date 2026 and the copyright line “© Organizing Resilience, 2026.”
10. Spanish translation of all new copy before launch.
11. Exact names and roles of Organizing Resilience and Assets Under Movement: check payee, brokerage account holder, and copyright holder.
12. Final Membership form embed. V2 staging uses the general signup form until the final URL is supplied.
13. Launch announcement text in English and Spanish. Staging falls back to English until the Spanish fields are supplied.
14. Create and verify `homePage` before V2 deploys. With no Home document, the Home template has only the fallback hero titled “Rebuild”; it never reads `splashPage`.
15. Supply the nine partner logos, three Membership Hub icons, and the approved testimonial portrait.
16. Supply final copy, links, and photos for Home hero slides 2 to 5. Staging uses marked placeholder headlines and subcopy with distinct temporary photos.
17. Revise the V2 privacy pages' "Cookies & Analytics" and "Your Choices" copy (`/privacy` and `/rebuild-us/privacy`, in English and Spanish) to remove references to analytics cookies and a cookie banner before V2 launch, since Plausible sets no cookies and the site has no banner (ADR-0018).

## Rollback

Pause production webhook/workflow scheduling and the deployment-enabled variable
first. Inspect in-flight promotion state; a timeout is not cancellation.
With approval, emergency web rollback uses the recorded known-good deployment
and verifies every production domain. It does not restore Studio or documents.
Keep automation paused to prevent a publish immediately replacing the rollback.

For lasting code/Studio rollback, use an approved main-based revert PR (correct
mainline parent for a release merge), fresh production checks, compatibility
review, a merge commit, and the coordinated pipeline. No arbitrary historical
Studio-ref/tag deployment or rewritten history. Back-sync the revert.

Content restoration requires separate approval and the rehearsed procedure:
restore only affected documents/assets from the complete archive/proposals,
retaining intervening editor work. Review content/schema/web compatibility
before restoring any field. Verify old routes/resources/privacy/founding
handoff without submitting live forms/donations. Resume only once code, Studio,
content, aliases, marker gate and trigger configuration agree. Old production
hooks stay revoked after handover.

## Orphaned siteSettings values

Staging was cleaned on 2026-12-09 with
`pnpm --filter studio unset:orphaned staging --write`, after reviewing the dry
run. All 10 fields were removed from `siteSettings`; no draft existed. A second
write run reported nothing to do. Every other field, including the Hurricane
Isaias announcement, was unchanged. Production was not written; its Settings
timestamp remained `2026-09-03T18:39:30Z`.

These legacy fields may still have values in production, although nothing reads
them and they are no longer in the V2 schema:

- `statsFoundingEs`
- `statsNetworkEs`
- `statsSurvivorsEs`
- `statsNetworkValueEs`
- `statsSurvivorsValueEs`
- `joinDestination`
- `resourcesDestination`
- `foundingMemberFormSrc`
- `fundraiseUpCampaignId`
- `navJoinEs`

At cutover, after the full backup and explicit production-write approval, review
the dry run, then unset these fields on the affected `siteSettings` documents
(including drafts if present):

```sh
CONFIRM_PRODUCTION_WRITE=siteSettings pnpm --filter studio unset:orphaned production --allow-production
CONFIRM_PRODUCTION_WRITE=siteSettings pnpm --filter studio unset:orphaned production --allow-production --write
```

The script saves the removed values outside Git before its single transaction
and verifies that only those fields were removed. That small backup does not
replace the full dataset export. Removing schema fields does not remove stored
values. No production unset is part of this implementation. The production
founding announcement stays unchanged until cutover input 13 is approved.
