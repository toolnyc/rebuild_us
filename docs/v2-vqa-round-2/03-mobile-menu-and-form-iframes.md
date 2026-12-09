# Spec 3: Mobile menu and form iframes

**Status: await human VQA** (2026-12-09)

Implements R15 (fullscreen mobile menu) and R16 (form iframe scrolling).
Independent of the other specs.

## 1. Fullscreen mobile menu (`apps/web/src/components/Nav.astro`)

**Today.** Below `64rem` the Menu button toggles `[data-site-nav]` inline under
the header, capped at `max-height: 65dvh`. "Get Help" is a tap-to-expand group.
Desktop behaviour (hover dropdown, round 1 D10) lives in the same component.

**Change** (below `64rem` only; desktop is untouched)

- Open state: `[data-site-nav][data-open]` becomes a fixed overlay,
  `inset: 0`, full `100dvh`, above everything including the announcement bar,
  on the `base` surface. It scrolls internally if the links exceed the height.
- Top row: the logo at the left and a "Close" button at the right, in the same
  positions as the header's logo and Menu button so nothing appears to move.
  The label comes from a new Settings string pair `navClose` / `navCloseEs`
  (fallback "Close"); add the fields in `apps/studio/schemaTypes/siteSettings.ts`
  under the Navigation tab if spec 4 has landed, otherwise beside `navMenu`.
- Links: left-aligned, `ty-h2` size, generous vertical spacing.
- "Get Help" (R15): rendered as a small muted label (`ty-caption` or similar),
  not a button, with Resources and Membership Hub always visible beneath it at
  the same size as the other links. No chevron and no accordion at this width.
  The trigger button must not be focusable or announced as expandable here.
- Donate: full-width button pinned at the bottom of the overlay content.
- Motion: overlay fades in over 0.2s. Instant under
  `prefers-reduced-motion: reduce`.
- Scroll lock: while open, the page behind does not scroll. Stop Lenis and set
  `overflow: hidden` on the root. `apps/web/src/scripts/motion.ts` creates
  Lenis privately, so expose a small stop/start hook (for example custom
  events `scroll:lock` and `scroll:unlock` that the Lenis setup listens for).
  The hook must be a no-op when Lenis was never created (reduced motion).
  Keep `data-lenis-prevent` on the nav so the overlay itself scrolls natively.
- Focus: on open, move focus to the Close button. Trap Tab inside the overlay.
  On close, return focus to the Menu button. Mark the rest of the page `inert`
  while open.
- Close on: Close button, Escape, following any link, and crossing to
  `>= 64rem` (resize or rotation), which must also release the scroll lock.
- No JavaScript: unchanged from today. The links render inline and the Menu
  button stays hidden (`has-mobile-menu` pattern).

**Tests** (`apps/web/test/navigation.test.mjs`)

- Keep the link-order and `aria-expanded` / `aria-controls` assertions for the
  Menu button and the desktop Get Help trigger.
- Assert a Close button exists inside the navigation with its label, and that
  both Get Help child links are present in the markup.

**Accept**

- At 390px, Menu opens an overlay that covers the announcement bar, header, and
  page. The page behind cannot be scrolled by touch or wheel.
- Resources and Membership Hub are visible under "Get Help" without a tap.
- Tab cycles within the overlay; Escape closes and focus returns to Menu.
- Tapping a link navigates and the next page loads with the menu closed.
- Rotating or resizing past 1024px closes the overlay and page scroll works.
- At 1440px the hover dropdown from round 1 behaves exactly as before.
- With reduced motion on, the overlay appears without a fade.

## 2. Form iframes (`apps/web/src/components/sections/FormEmbed.astro`)

**Today.** The Solidarity Tech iframe has `min-h-[480px] w-full`. The script
`https://act.rebuild.us/embed/v1.js` (loaded in `BaseLayout.astro`) sets the
iframe height to fit the form. The splash site paired that with
`transition: height 0.35s ease`; V2 dropped it. When the form's document is
taller than the iframe, the wheel scrolls the form before the page, which
reads as the page stalling.

The iframe is cross-origin. Nothing inside it can be styled or scripted from
the site.

**Change, step 1** (R16)

- Add `scrolling="no"` to the embed iframe so its document cannot be scrolled
  by the visitor and wheel and touch scrolling pass to the page.
- Restore `transition: height 0.35s ease` on the iframe (none under reduced
  motion). Keep `min-h-[480px]` as a floor.
- Apply to every `iframe[data-st-embed]` (final signup block and the Get
  Involved Membership and Volunteer forms). Do not change `src`, `allow`,
  `data-st-embed`, or anything `st-embed-utm.js` and `checkout.js` rely on.

**Verify step 1** on the preview, at `/` (final signup) and `/get-involved`
(both forms), in Chrome, Safari, and Firefox on desktop plus one iOS and one
Android device or emulator:

1. With the pointer over the form, a continuous wheel or trackpad scroll moves
   the page without stopping, in both directions.
2. A touch drag that starts on the form scrolls the page.
3. The form is never clipped: every field and the submit button are visible at
   390px and 1440px, including after validation errors expand the form. Trigger
   validation by focusing and leaving required fields; do not submit.
4. UTM pass-through still works: load with `?utm_source=vqa` and confirm the
   `st:embed:context` message is sent (existing `st-embed-utm.test.mjs` plus a
   manual check in DevTools).

Scrolling over the form will be native, not Lenis-smoothed. That is expected
and is not a failure.

**Change, step 2: overlay fallback.** Only if check 1 or 2 fails after step 1.

- On `(hover: hover) and (pointer: fine)` devices only, place a transparent
  element over the iframe that lets wheel events reach the page. A click or
  keyboard focus on the form area removes the overlay and focuses the iframe;
  it returns when the pointer leaves the form block and focus is outside it.
- The overlay must not block keyboard users: Tab enters the iframe directly.
- Touch devices get no overlay.
- Record in this spec's follow-up notes which browsers needed it.

If check 3 fails (clipping because `v1.js` did not resize), stop and report
instead of removing `scrolling="no"`.

**Tests**

- Assert on built HTML that every `iframe[data-st-embed]` has
  `scrolling="no"`.
- `checkout.test.mjs` and `st-embed-utm.test.mjs` keep passing unchanged.

**Accept**

- Checks 1 to 4 above pass, with the overlay only if step 2 was needed.
- The final report states which path shipped (step 1 only, or step 1 plus
  overlay) and lists any browser where a stall remains.

## Implementation and follow-up notes

- Implemented on `v2-mobile-menu-form-iframes`, based on `origin/v2-cleanup`.
- **Iframe path: step 1 only.** Every Solidarity Tech iframe has
  `scrolling="no"` and the height transition, with the reduced-motion override.
  No overlay fallback was added: no remaining wheel/touch stall was verified.
- The mobile overlay keeps the header logo in its original position below the
  announcement bar while covering the entire viewport. Lenis also respects an
  existing menu lock if motion preferences change while the menu is open.
- Automated validation passed:
  - `pnpm --filter web test`: 102 tests, 72 passed, 30 fixture-gated skips,
    no failures.
  - `pnpm --filter web test:v2`: 105 passed, no skips or failures.
  - Web `astro-check`: no errors or warnings; one deprecation hint for the
    spec-required iframe `scrolling` attribute.
  - Studio build and TypeScript check passed. Studio was not deployed; no
    Sanity content was changed.
- Local Chrome menu checks passed on `/` and `/es/` at 390px, 768px, and
  1440px, with and without reduced motion: viewport coverage, visible Get Help
  child links, focus containment, Escape/focus restoration, page wheel lock,
  link navigation, resize cleanup, and desktop hover opening. Repeated final
  menu-only checks blocked external form requests to avoid further rate limits.
  Additional checks passed for focus wrapping at both ends, internal scrolling
  in a 390px by 360px viewport, Close-button cleanup, exact 1024px cleanup,
  unchanged logo coordinates, and Lenis recreation while open.
- **External iframe verification is incomplete.** An initial Home embed
  resized to 729px with the 480px floor and correct transition. Later
  `act.rebuild.us/web/embed` requests returned HTTP 429 during browser QA.
  At `/get-involved`, all three iframe documents returned rate-limit responses
  and remained at the 480px floor. This is not evidence of form clipping or a
  wheel/touch stall; verification stopped rather than changing `scrolling`.
- Human VQA must finish iframe checks 1–4 on the preview after the rate limit
  clears, including validation-error resizing and the actual
  `st:embed:context` message. The unchanged checkout and UTM unit tests pass,
  but the manual UTM check was not completed. Safari, Firefox, iOS, and Android
  remain untested. No browser is confirmed to have a remaining stall; none can
  yet be cleared for the full iframe acceptance criteria.
- No forms were submitted and no donations were completed.
