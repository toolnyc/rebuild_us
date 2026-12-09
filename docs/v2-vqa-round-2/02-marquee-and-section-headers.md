# Spec 2: Marquee and section headers

**Status: await human VQA** (2026-12-09).

Decisions R4 to R9 from the round-2 VQA review. Run after spec 1, because both
edit `apps/studio/scripts/content/v2-content.mjs`.

## 1. Marquee (`apps/web/src/components/sections/Marquee.astro`)

**Today.** Items use `ty-eyebrow` (mono, bold, uppercase, 14px). Each sequence
is `min-w-[100vw] justify-around gap-8`, which spreads items across the full
viewport. The pinned label is `bg-highlight text-highlight-fg` (yellow, ink).

**Change**

- Items (R4): `font-family: var(--font-body)`, weight 500, 16px, line-height
  about 1.4, no `text-transform`, no letter-spacing. Add a `ty-marquee` utility
  in `apps/web/src/styles/typography.css` instead of inlining values. Linked
  items keep their underline.
- Spacing: a fixed 40px between items, including across the seam between the
  two sequences. Remove `justify-around`. Repeat the item list enough times
  that one sequence is at least as wide as the viewport at 2560px, so the loop
  never shows a gap. Keep the duplicate sequence `aria-hidden`.
- Speed: constant apparent speed regardless of item count. Derive the animation
  duration from the sequence width (a small inline script or a per-item
  duration), targeting roughly the current pace at 1440px.
- Pinned label (R5): remove `bg-highlight`. The label uses the bar's own
  surface background and `color: var(--palette-orange)` through a semantic
  token (add `--marquee-label` in `surfaces.css` and expose it in
  `tokens.css`; do not reference the palette from the component). Keep
  `z-10`, `shrink-0`, and an opaque background so items pass behind it. The
  label uses the same `ty-marquee` type.
- Reduced motion behaviour (no animation, wrapped items, copies hidden) stays.
- Applies to every use of `Marquee`, including the "Currently watching" bars
  on Home and News Story.

**Accept**

- Items read in Basis Grotesque Medium, in the casing typed in Sanity.
- 40px between neighbouring items at 390px, 1440px, and 2560px; no blank run at
  the loop seam.
- "Currently watching →" is orange on the bar's ink background, and scrolling
  items never show through it.
- Orange on ink meets WCAG AA for 16px medium text (check the ratio; if it
  fails, stop and report instead of changing the colour).

## 2. Home "Get Involved" header (seed)

**Today.** Staging `homePage.surfaceCardsSection.heading` holds the sub copy
sentence and `intro` is empty, so the block shows no right-hand sub copy.

**Change** (`apps/studio/scripts/content/v2-content.mjs`, R6)

- `surfaceCardsSection.heading`: "Get Involved".
- `surfaceCardsSection.intro`: "They can’t outmaneuver all of us. When we come
  together, we’re unstoppable."
- Check whether Home `secondHeadline` already carries the same sentence. If it
  does, leave it and report the duplication to Pete; do not delete copy.
- Record the change in `docs/v2-copy-changes.md` if that file tracks seed copy.

No component change: `SectionHeader.astro` already renders heading left
(`spans.header[0]`) and intro right (`spans.header[1]`).

## 3. Newsroom and Archive CTAs

**Today.** `GroupedCardGrid.astro` renders `group.cta` as an outline `Button`
inside `SectionHeader`'s right column, left-aligned within that column.

**Change**

- Give the group CTA a placement: add `ctaPlacement?: "header" | "footer"` to
  the `Group` type in `apps/web/src/lib/v2.ts`.
- `footer` (R7, Newsroom Latest): render the button after the card grid in a
  row with `flex justify-end`, so its right edge meets the container's right
  gutter. The header row shows the heading only.
- `header` (R8, Archive): keep the button in the header row, but align it to
  the right gutter (`justify-self-end` / `ms-auto` inside the right column) and
  vertically align it with the heading baseline area (`items-end` on that
  header's grid). On mobile it stacks under the heading, left-aligned.
- `apps/web/src/lib/v2-view.ts`: `newsGroups` sets `footer` for Latest;
  `archivePage` sets `header`.
- Do not change how `SectionHeader` lays out intro copy for other blocks.

**Accept**

- `/newsroom` at 1440px: "See more articles →" is below the six cards with its
  right edge on the same line as the right edge of the third card column.
- `/newsroom/archive` at 1440px: "← Back to the Newsroom" is level with the
  heading and flush to the right gutter. Pagination is unchanged.
- Both at 390px: buttons are fully visible and do not overflow.
- `/es/` twins match.

## 4. Home Resources inline link

**Today.** `homeGuideGroups` in `v2-view.ts` always adds a "Resources" button.
The seeded `resourcesIntro` has no link. The rich text link annotation in
`apps/studio/schemaTypes/shared.ts` (`LINK_ANNOTATION`) is `type: "url"` with
default validation, which rejects relative paths. `RichTextLink.astro` outputs
the `href` as stored, so an internal link would not be localized on `/es/`.

**Change** (R9)

- `v2-view.ts`: remove the `cta` from `homeGuideGroups`.
- `shared.ts`: allow relative links in `LINK_ANNOTATION`:
  `validation: (r) => r.uri({ allowRelative: true, scheme: ["http", "https", "mailto", "tel"] })`.
- `RichTextLink.astro` and `RichText.astro`: pass internal hrefs through
  `internalLink(href, locale)` so `/resources` becomes `/es/resources` on
  Spanish pages. Off-site links and files keep `linkAttrs` behaviour.
- Rich text links inside section intros use the `.link-main` style (bold,
  underlined), matching the wireframe.
- Seed: `resourcesIntro` becomes "We offer an extensive list of resources for
  survivors at every stage of recovery. Check out our **resources** page for
  more." with a link mark on "resources" to `/resources`. Extend the `copy()`
  helper in `v2-content.mjs` or build the block by hand.
- Re-run `seed:v2` on staging (R17) once, covering sections 2 and 4.

**Tests**

- `apps/web/test/links.test.mjs` or a new case: a relative rich text link
  renders localized on `/es/` and without `target="_blank"`.
- Assert the Home `resources` block contains no `Button`-style CTA and does
  contain an `<a href="/resources">` inside the intro.

**Accept**

- `/` shows the heading left and the intro right with "resources" as a bold
  underlined link; no button in that block.
- `/es/` links to `/es/resources`.
- Studio accepts `/resources` in a rich text link without a validation error
  (verify locally against staging; Studio is not deployed).

## Implementation status

Implemented on `v2-marquee-section-headers`, in a worktree based on
`origin/v2-cleanup` (`201faac`). No production writes or Studio deploy.

### Verification

- `pnpm --filter web test:v2`: 98 passed, none skipped.
- `pnpm --filter web test` against staging: passed; fixture-only assertions
  are exercised separately by `test:v2`.
- Studio build, web Astro check, and Studio TypeScript check passed.
- Local Studio document validation against staging Home passed with no
  validation markers, including its relative `/resources` annotation.
- Browser: Home and Spanish Home at 390, 768, 1440, and 2560px, with and
  without reduced motion. All 16 cases passed. Checked 40px item gaps and
  seams, 40px/s speed, wrapped originals with hidden copies, label colors,
  inline resources links, and no horizontal overflow.
- Newsroom and Archive in both locales at 390, 768, and 1440px: all 12
  placement cases passed. Desktop right edges matched the card grid; Archive
  buttons aligned with the heading's bottom edge. Mobile Archive CTAs stayed
  left-aligned. Resource links, archive/back links, and page-2 pagination were
  clicked successfully in both locales.
- News Story watching bar, end-of-loop seam, and Home hover pause passed.
  Browser reported no uncaught errors.
- Orange on ink contrast: **5.922:1**, exceeding AA's 4.5:1 requirement.

### Staging and copy notes

Staging already had five Home hero slides from another worktree, but still had
both old copy fields. Pete approved a **three-field patch instead of a full
`seed:v2` re-run** to preserve that work: `surfaceCardsSection.heading`,
`surfaceCardsSection.intro`, and `resourcesIntro`. The saved values were
verified, and all five hero slides remained unchanged. Merge the seed changes
from specs 1 and 2 before any later full re-seed.

Home `secondHeadline` contains different copy, so no duplication was found
and it was left unchanged. Copy and marquee contracts are recorded in
`docs/v2-copy-changes.md` and `docs/design-system.md`.

Human visual approval remains pending. Screenshots are local review artifacts,
not committed source files.
