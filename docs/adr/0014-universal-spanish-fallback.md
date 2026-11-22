# 0014 - Universal English fallback for untranslated Spanish content

- Status: Accepted
- Date: 2026-11-22
- Supersedes in part: [0008](./0008-spanish-as-editor-managed-sanity-fields.md) (the guide/video omission exception)

## Context

ADR-0008 introduced editor-managed parallel `*Es` fields with English fallback
for ordinary page copy, but made guides and videos an exception: Spanish
Resources omitted them until they had a Spanish title. This created multiple
localization rules and hid otherwise available resources from Spanish visitors.
The V2 content model also adds nested cards, rich text, images, and collections,
where a single nullish-only helper does not cover empty strings or arrays.

## Decision

Use one universal fallback rule for translated content fields: when the Spanish
value is missing, an empty or whitespace-only string, an empty array, or Portable
Text with no non-whitespace content, render the English value.

This applies to page copy, nested objects, collections, guides, videos, rich
text, image alt/caption fields, CTA labels, and files. In particular:

- Guides and videos remain in Spanish results even without `titleEs`; render the
  English title instead of filtering the item out.
- A guide with `fileEs` uses it; otherwise it uses the English `file`.
- Structural fields such as canonical slugs, references, stream keys, and layout
  configuration are shared, not translated.

Extend the i18n helpers to detect empty localized values rather than relying
only on nullish fallback. Keep editor-managed Spanish fields and the `/es/`
route pairs from ADR-0008; no translation pipeline is introduced.

## Consequences

- Spanish Resources can show English guide/video titles, deliberately replacing
  the previous omission behavior.
- Existing queries that filter on `titleEs` must remove those filters, and the
  built-output tests must cover null, empty-string, and empty-array fallback.
- Every new nested localized field must use the same helper semantics so empty
  Spanish content cannot produce a blank section where English content exists.
- The old exception in ADR-0008 is retained only as historical context and is
  marked as superseded by this decision.
