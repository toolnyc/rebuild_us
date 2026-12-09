# Spec 1: Hero carousel and mobile image order

**Status: Awaiting human VQA.** Implemented on `v2-hero-mobile-order`, based on
`origin/v2-cleanup`, on 2026-12-09. Staging was re-seeded with approval; no
production writes or Studio deployment.

Decisions R10 to R14 in the [README](./README.md). Reference: the styled Home
hero Pete supplied on 2026-12-09 (segment tabs with a joined arrow pair under
the copy, image inset with rounded corners).

## Today

- `apps/web/src/components/sections/Hero.astro` renders each slide as a
  two-column grid: copy left, a full-bleed `<figure>` right. Slides other than
  the first carry `hidden`.
- `apps/web/src/components/SlideshowControls.astro` renders round dots between
  two bordered arrows, centered at the bottom of the hero on a veil.
- `apps/web/src/scripts/slideshow.ts` toggles `hidden` on click. No autoplay,
  no transition, no swipe.
- Staging `homePage.heroSlides` has one slide, so the controls never render.
- On mobile the hero and `HighlightBlock.astro` stack copy first, image second.

## Change

### 1. Layout (`Hero.astro`)

- All slides occupy the same grid cell so they can cross-fade. The inactive
  slides are `inert`, `aria-hidden="true"`, `opacity: 0`, `visibility: hidden`.
  The hero's height is the tallest slide, so it does not jump between slides.
- At `md` and up: copy column left, image column right. The image is inset by
  `--page-margin` on the right and by vertical padding top and bottom, with
  `rounded-[var(--radius)]` and `overflow-hidden`. It no longer bleeds to the
  viewport edge. Keep `xl:min-h-(--hero-h)`.
- The controls move out of the absolutely positioned bottom strip and sit in
  the copy column, below the button, left-aligned to the copy.
- Below `md` (R14): the image comes first using CSS `order`, not DOM order, so
  the heading stays first for assistive technology. The image keeps the page
  margin and rounded corners, and is capped at `max-height: 45svh` with
  `object-cover`. Copy follows, then the controls.
- Keep the caption overlay, `eager` on the first image, and the `h1` on slide
  one only.

### 2. Controls (`SlideshowControls.astro`)

- One row: the tabs take the available width; the arrow pair sits at the right
  end with a gap.
- Tabs: one `<button>` per slide in a `role="tablist"`-free plain group (keep
  the current `aria-label` per slide and `aria-current="true"` on the active
  one). Each button is at least 24px tall for the hit target and draws a
  horizontal line: inactive `1px` in `--surface-line-strong`; active `3px` in
  `--surface-fg`. No fill animation (R11). Segments share the width equally
  with a small gap.
- Arrows: two joined 44px squares. Previous is outlined (`border-fg`,
  transparent). Next is filled (`bg-fg`, text in the surface colour). Both
  invert on hover and `focus-visible`, consistent with round 1 D9.
- Remove the veil background and the round dots.
- Still rendered only when there are two or more slides, and still `hidden`
  until the script runs.

### 3. Behaviour (`slideshow.ts`)

- Cross-fade over 0.4s; instant under `prefers-reduced-motion: reduce`.
- Autoplay (R10): advance every 6s, wrapping from the last slide to the first.
  - Pause while the pointer is over the hero or focus is inside it; resume on
    leave or blur.
  - Pause while the document is hidden or the hero is out of the viewport.
  - Stop permanently for the page view after any tab click, arrow click,
    keyboard activation, or swipe.
  - Never start under `prefers-reduced-motion: reduce`.
- Touch: a horizontal swipe on the hero of at least 40px changes slide. Do not
  block vertical scrolling.
- Announce the slide change politely: an `aria-live="polite"` region that is
  `off` while autoplay runs and `polite` once the visitor takes control.
- `apps/web/src/scripts/motion.ts` hero cascade continues to animate the first
  slide only; confirm it does not fight the cross-fade.

### 4. Highlight block (`HighlightBlock.astro`)

- Below `md`, the image column comes first using CSS `order`. Desktop layout is
  unchanged.

### 5. Seed (`apps/studio/scripts/content/v2-content.mjs`)

- Add four slides to Home `heroSlides` (five total), each with a distinct temp
  photo from `scripts/content/photos/manifest.json` that the Home page does not
  already use (round 1 D15: no photo repeats within a page). Add stock photos
  to the manifest if fewer than four are free.
- Placeholder copy must match the marker gate, for example headline
  `[PLACEHOLDER HEADLINE 2]`, sub copy `[PLACEHOLDER SUBCOPY 2]`, link label
  "Learn more →" to `/get-involved`. Confirm
  `node scripts/check-markers.mjs staging` lists them.
- Run `SANITY_STUDIO_DATASET=staging pnpm --filter studio seed:v2` (R17). See
  the re-seed warning in the README preconditions.
- Add to `docs/v2-cutover.md` "Marker gate and cutover inputs": final copy,
  links, and photos for Home hero slides 2 to 5.

## Tests

- Extend the fixture used by `apps/web/test/run-v2-fixture.mjs` or the relevant
  test so a multi-slide hero is covered without depending on staging content.
- Assert on built HTML: one control button per slide, exactly one
  `aria-current="true"`, previous and next buttons with their labels, and the
  controls absent for a single-slide hero.
- Update `apps/web/test/block-order.test.mjs` and `motion.test.mjs` only where
  the markup they select has moved.

## Accept

- `/` at 1440px shows five tabs and the arrow pair under the copy, and the
  image inset with rounded corners.
- Slides advance every 6s, pause on hover and on keyboard focus, and stop for
  good after one manual tab or arrow use.
- With reduced motion on: no autoplay, no fade; tabs and arrows still work.
- Keyboard: Tab reaches every tab and both arrows; Enter and Space activate;
  focus never lands inside an inactive slide.
- `/` at 390px: image first, no taller than about 45% of the viewport, headline
  and button visible without scrolling on a 390x844 screen.
- Home Highlight block at 390px: image above the heading.
- `/rebuild-us` renders with the new layout and shows controls only when it has
  two or more slides.
- No layout shift when slides change.

## Implementation verification (2026-12-09)

- Deterministic fixture suite: 114 passed, no failures or skips. Staging web
  build/tests: 71 passed, 40 fixture-only checks skipped, no failures.
- Studio build and TypeScript check passed. Astro check: zero errors, warnings,
  or hints.
- Browser pass on `/` and `/es/` at 390, 768, and 1440px, with and without reduced
  motion: five segment tabs, inset rounded image, mobile image-first order, and
  Highlight image-first order. At 390×844 the image is 256.5px tall and the
  first-slide button ends at 676.5px, within the first screen.
- Verified 6s autoplay, hover/focus/document-hidden/offscreen pauses, resume,
  permanent manual stop, arrow wrapping, Tab/Enter/Space navigation, inert
  slide focus exclusion, horizontal swipe and vertical-gesture exclusion.
  Reduced motion disables autoplay and fade. Hero height remained 627px through
  all five desktop slides. The first-slide entrance cascade did not alter the
  slide wrapper or interfere with switching.
- `/rebuild-us` uses the shared layout and has no controls for its single slide.
- Staging seed: 38 documents, 15 photos. Home has five distinct hero photos and
  no repeated photo elsewhere on the page. The marker gate lists all eight new
  headline/subcopy placeholders (43 matching strings total, expected exit 1).
- Human visual acceptance and final copy, links, and photos remain outstanding.
  Local screenshots and a controls recording are in the worktree's ignored
  `qa.local/` directory.
