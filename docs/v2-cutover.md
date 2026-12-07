# V2 content cutover

The worktree does not deploy Studio or write to Sanity. Keep the live legacy
documents and the Studio legacy desk group until the cutover is verified.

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
5. After verification, retire the old desk and schema entries and seed
   definitions. Delete legacy documents only after separate approval and
   verification. Never run the seed script against production.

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

These five legacy Spanish strings may still have values in production, although
nothing reads them and they are no longer in the V2 schema:

- `statsFoundingEs`
- `statsNetworkEs`
- `statsSurvivorsEs`
- `statsNetworkValueEs`
- `statsSurvivorsValueEs`

At cutover, after the full backup and explicit production-write approval, unset
these fields on the affected `siteSettings` documents (including drafts if
present). Verify only those fields were removed. Removing their schema fields
does not remove stored values. No production unset is part of this implementation.
