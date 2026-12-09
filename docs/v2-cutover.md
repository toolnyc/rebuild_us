# V2 content cutover

The worktree does not deploy Studio or write to production. Keep the live legacy documents and the remaining Studio legacy desk entries
until the cutover is verified. V2 already removes the `splashPage` schema and
desk entry. The stored document stays available to the dry run and is not
deleted until separately approved.

1. Export the entire selected Sanity dataset with assets to a timestamped file
   outside Git. Confirm the archive contains the expected documents and assets
   and verify it can be restored into a separate dataset.
2. Run `node apps/studio/scripts/v2-migration-dry-run.mjs`. It only reads
   published Sanity documents and writes a private temporary snapshot, proposed
   Home and Privacy documents, and a report. It preserves original Privacy
   indices and checks all non-whitespace source blocks in both languages. It is
   not a dataset backup or a command to import the proposals.
3. Review the report and snapshot. Resolve each omission, check for existing
   targets and validate links, campaign IDs, references, images, and bilingual
   content, including the approved Privacy Contact Us section. Fill all
   remaining required fields and track unresolved content/design decisions in
   Notion. Do not publish partial replacements.
4. Deploy Studio, verify the replacement documents, and run the web checks on a
   preview with representative content. Confirm the routes, SEO, and forms
   before publishing the approved cutover.
5. After verification, retire any remaining legacy desk entries, schemas, and
   seed definitions. Delete legacy documents only after separate approval and
   verification. Never run the seed script against production.

## Staging workflow

Use public `staging` for V2 previews; static builds read published content without
a token. Create/import only with explicit approval. From `apps/studio`:

```sh
npx sanity dataset export production /tmp/rebuild-production.tar.gz
npx sanity dataset create staging --visibility public
npx sanity dataset import /tmp/rebuild-production.tar.gz staging
SANITY_STUDIO_DATASET=staging pnpm --filter studio seed:v2
```

Keep the export outside Git. If creating a second dataset is not permitted, stop
and report. Record production `count(*)` and newest `_updatedAt` before and after;
never seed production. Put `SANITY_DATASET=staging` in the V2 worktree’s ignored
`apps/web/.env.local`; do not change the shared `apps/web/.env` symlink. Set the
same Vercel variable for the `v2-standardization` branch in **Preview only**.
Run Studio locally with `pnpm --filter studio dev:staging`. The hosted Studio at
`rebuild-us.sanity.studio` always shows production until cutover.
Staging publishes do not trigger a deploy. Redeploy the Preview manually as
needed. Do not submit live forms or complete donations in a preview.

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

## Rollback

Before cutover, record the previous Vercel production deployment, Studio
revision, and all affected Sanity document IDs and revisions. If verification
fails after cutover, roll Vercel back to the previous deployment and pause
publish-triggered production deploys before reversing CMS changes. Restore
only affected documents from the reviewed snapshot, retaining intervening
editor changes separately; recover missing assets from the complete export.
Redeploy the previous Studio schema if needed. Verify the prior routes,
resources, privacy copy, and founding-member handoff before re-enabling
publish-triggered deploys. Review this procedure before any production write.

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
