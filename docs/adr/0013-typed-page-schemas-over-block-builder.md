# 0013 - Typed per-page Sanity schemas over a polymorphic block builder

- Status: Accepted
- Date: 2026-11-20

## Context

The V2 Figma file (`EmtlSAPCMoFBiEl5noWHWZ`) organizes the full site around 27
reusable layout blocks (`4-8 Lockup`, `Full-bleed img`, `3-Up` / `4-Up` card
rows, marquees, `Email Signup`) repeated in varying combinations across 12 page
frames. That visual modularity raises a CMS design choice: mirror those blocks in
Sanity as a polymorphic `blocks[]` page-builder array on a generic `page`
document, or standardize the reuse in Astro components while keeping typed,
purpose-named fields on per-page Sanity singletons (alongside shared document
collections where content repeats across pages or routes).

## Decision

Standardize layout reuse in **parameterized Astro components**, backed in Sanity
by **typed per-page singletons** (`homePage`, `networkPage`, `resourcesPage`,
`membershipHubPage`, `getInvolvedPage`, `newsroomPage`), **one shared
`utilityPage` type** for the four structurally identical legal pages, and
**standalone collections** for multi-instance domain entities (`campaign`,
`partner`, `newsArticle`, `resourceGuide`, `resourceVideo`, `sharePage`). Do not
introduce an open-ended Sanity block page-builder.

## Alternatives considered

- **Polymorphic Sanity `blocks[]` page builder.** Lets editors reorder or invent
  page layouts without code changes, but compounds Studio complexity under
  ADR-0008 (every block variant would carry parallel `*Es` fields or require
  localized block arrays), weakens GROQ type safety, and exceeds SOW §2.2
  ("update copy, images, and links without developer support").
- **Hybrid block array on `networkPage` and `getInvolvedPage` only.** Avoids
  repeated field groups (`membership*`, `volunteer*`, `chapters*`, `donate*`),
  but introduces two mental models in Studio for no editorial requirement — those
  four sections map directly to fixed nav dropdown anchors.

## Consequences

- Page structure and section order live in `.astro` templates; editors manage
  copy, images, links, and collection items in flat, predictable field groups
  with parallel `Español` tabs (ADR-0008).
- Adding or reordering sections on a page is a small template change rather than
  a Studio drag-and-drop action.
- Reversing this after content population would require migrating every page
  singleton and its `*Es` fields into block arrays, so the split is fixed before
  schema implementation begins.
