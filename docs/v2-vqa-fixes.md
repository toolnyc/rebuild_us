# V2 VQA fixes, round 1

Spec for the visual QA notes received 2026-12-08 against the V2 preview
(`v2-standardization`, Sanity `staging` dataset). Decisions below were settled
in an interview with Pete on 2026-12-08; do not reopen them during
implementation. Where this spec names a file, the path is relative to the V2
worktree root.

"Prod" in the notes means the splash site on `main` (`www.rebuild.us`).

## Source notes

Interactions, transitions
1. "Get Help" nav dropdown needs to open on hover and animate the arrow; arrow
   needs to be smaller and right of "Get Help".
2. Consistent button hover effects; b/w buttons invert their colors, orange
   ones don't.
3. Tipsheets, videos, resources etc. should open in a new window.
4. Use the same animate-in properties for text and other items as prod; same
   with scroll behavior.
5. Disable scroll bounce.

Design
1. Notch in footer needs to blend with the section above it (sage, not white).
2. CTAs in cards vertically aligned (member, donor, volunteer differ today).
3. Use temp photos from current prod, and stock if need be.

Components, cleanup
1. Remove founding membership banner and associated code.

## Decisions

| # | Topic | Decision |
| --- | --- | --- |
| D1 | Baseline | Pete commits the current uncommitted V2 work first. VQA fixes are separate commits on `v2-standardization`. |
| D2 | Banner | Keep the generic announcement bar. Replace the founding text on staging with the seeded copy. |
| D3 | Founding code | Remove founding and splash-only code from the web app and from Studio. Keep what the cutover needs (`v2-migration-dry-run.mjs`) and leave the unrelated legacy page stubs alone. |
| D4 | Membership form | The Membership block on Get Involved embeds the general signup form (`https://act.rebuild.us/web/embed`). |
| D5 | Motion | Restore GSAP and Lenis with prod's exact values. |
| D6 | Motion scope | Hero cascade on load, fade-up for text and images, stagger for card grids. Announcement, nav, marquees, carousel tracks, form iframes, and footer do not animate. |
| D7 | Reduced motion | With `prefers-reduced-motion: reduce`, no fades and no smooth scroll. This is the one deliberate difference from prod. |
| D8 | Scroll bounce | Disabled for mouse and trackpad devices only. Touch devices keep native bounce and pull-to-refresh. |
| D9 | Button hover | Every variant swaps fill and text. Orange becomes white fill, orange text, orange border. |
| D10 | Dropdown | Opens on hover. Chevron to the right of the label rotates 180 degrees in 0.2s. Panel fades in over the same 0.2s. |
| D11 | New tabs | All files and all off-site links open in a new tab, site-wide. Internal pages stay in the same tab. |
| D12 | Videos | Keep the inline player. No change to `VideoLibrary.astro` behavior. |
| D13 | Footer notch | The footer overlaps the block above by the notch height, so the notch shows that block. |
| D14 | Card CTAs | Pinned to the bottom-left of every card that has one. |
| D15 | Photos | The 5 production photos plus about 10 Unsplash photos chosen by the implementer. No photo repeats within a page. |
| D16 | Logos, icons | Partner logos and Membership Hub icons stay as gray placeholders and are recorded as owed content. |
| D17 | Staging writes | Approved: re-run `seed:v2` on `staging` and overwrite the announcement fields. No production writes. No Studio deploy. |

## Preconditions

- The V2 worktree is clean (D1). Stop and ask if `git status` shows uncommitted
  changes outside this work.
- `apps/web/.env.local` has `SANITY_DATASET=staging`. Never edit the shared
  `apps/web/.env`.

## 1. Get Help dropdown

**Today.** `Nav.astro` uses `<details data-nav-group><summary>`. It opens on
click only, and the arrow is the browser's default triangle on the left.

**Change** (`apps/web/src/components/Nav.astro`)

- Replace `<details>/<summary>` with a `<button type="button">` trigger
  (`aria-expanded`, `aria-controls`) and the existing `<ul>` panel. Keep
  `data-nav-group` on the `<li>`. `<details>` cannot be opened by hover or
  faded without scripting its `open` attribute, so it goes.
- Trigger content: label, then an inline chevron SVG to its right
  (about 10px, `stroke="currentColor"`, `aria-hidden="true"`).
- Open state lives in one attribute on the group (for example `data-open`).
  `aria-expanded` always matches it, including when opened by hover.
- Chevron rotates 180 degrees over 0.2s when open. Panel goes from
  `opacity: 0; translateY(4px); visibility: hidden` to visible over 0.2s.
  No transitions under `prefers-reduced-motion: reduce`.
- At `>= 64rem` on `(hover: hover) and (pointer: fine)`: pointer entering the
  group opens it; pointer leaving closes it after a 150ms grace period. The
  panel must sit flush against the trigger's hover area (use padding, not a
  margin gap) so moving the pointer down does not close it. A click on the
  trigger while it is hover-open must not close it.
- Everywhere: click or tap toggles; Enter and Space work through the native
  button; Escape closes and returns focus to the trigger; clicking outside,
  following a link, or focus leaving the group closes it.
- Below `64rem` (mobile menu): no hover. Tap expands the sub-list inline. The
  chevron rotates the same way.
- No JavaScript: at desktop width the panel opens with CSS `:hover` and
  `:focus-within`; in the mobile layout the sub-list is always visible. Follow
  the existing `has-mobile-menu` pattern for the no-JS fallback.

**Tests** (`apps/web/test/navigation.test.mjs`)

- Read the group label from the trigger button instead of `<summary>`.
- Assert the trigger has `aria-expanded="false"` and an `aria-controls` that
  matches the panel `id`. Keep the existing link-order assertions.

**Accept**

- Hovering "Get Help" at 1440px opens the panel; moving onto a panel link keeps
  it open; leaving closes it.
- Keyboard: Tab to trigger, Enter opens, Tab reaches both links, Escape closes
  and focus returns to the trigger.
- At 390px the menu button, tap-to-expand, and link navigation all work.

## 2. Button hover

**Today.** `Button.astro`: `primary` and `secondary` fade to 90% opacity;
`outline` inverts. `outline` is also 2px taller than the other two because only
it has a border.

**Change**

- `apps/web/src/styles/surfaces.css`: add `--action-invert-bg: var(--palette-paper);`
  to the `:root` action block.
- `apps/web/src/styles/tokens.css`: add
  `--color-action-invert: var(--action-invert-bg);` to `@theme inline`.
- `apps/web/src/components/Button.astro` variants:

| Variant | Rest | Hover and `focus-visible` |
| --- | --- | --- |
| `primary` | `border border-action bg-action text-action-fg` | `bg-action-invert text-action` (border stays orange) |
| `secondary` | `border border-action-alt bg-action-alt text-action-alt-fg` | `bg-action-invert text-action-alt` (border stays ink) |
| `outline` | unchanged | unchanged |

- Replace `transition` with `transition-colors duration-200` in the base class.
  Remove both `hover:opacity-90` uses.
- Applies to both the `<a>` and the Fundraise Up `<button>` forms.

Not in scope: carousel arrows, slideshow dots, the mobile menu toggle, and the
video play button. They are not `Button.astro`.

**Accept**

- Nav Donate, hero CTAs, photo-card buttons, and donate-card buttons all swap
  fill and text on hover with no change in size or position.
- All three variants have the same height at the same `size`.
- `test/style-guard.test.mjs` passes (no raw palette or hex in components).

## 3. New-tab links

**Rule (D11).**

- New tab: an absolute `http(s)` or protocol-relative URL whose host is not
  `www.rebuild.us` or `rebuild.us`; and any URL whose path ends in `.pdf`.
  `act.rebuild.us` counts as off-site.
- Same tab: relative paths, hashes, `mailto:`, `tel:`, same-origin absolute
  URLs, and `/share/<slug>` pages.
- Attributes: `target="_blank" rel="noopener"`, the string the existing tests
  match.

**Change**

- New helper `apps/web/src/lib/links.ts` exporting one function that returns
  `{ target, rel }` or `{}` for a URL. Use `SITE_ORIGIN` for the host check.
  Keep it free of Astro and alias imports so `node --test` can import it.
- Apply it at every place an editor-supplied or file URL is rendered:

| File | Link | Today |
| --- | --- | --- |
| `components/Button.astro` | every `href` button (hero, lockup, group, card, utility, 404 CTAs) | same tab |
| `components/CompactCard.astro` | guide PDFs and hub cards; drop the `external` prop and derive from `href` | guides same tab, hub new tab |
| `components/sections/Footer.astro` | social icons | same tab |
| `components/sections/FormEmbed.astro` | social links | same tab |
| `components/sections/Announcement.astro` | CTA | same tab |
| `components/sections/Marquee.astro` | "currently watching" links | same tab |
| `components/sections/PhotoCarousel.astro` | partner links | same tab |
| `components/RichText.astro` | links in body copy, through a new `link` mark component | same tab |
| `components/NewsArticleCard.astro`, `components/PressCard.astro` | switch to the helper; rendered output unchanged | new tab |

- `GroupedCardGrid.astro`: remove the `external` argument passed to
  `CompactCard`.
- `ShareLinks.astro` already opens new tabs; leave it.
- Rich-text links keep their authored `href`; only `target` and `rel` are added.
- Videos are unchanged (D12).

**Tests**

- New `apps/web/test/links.test.mjs` covering: off-site URL, `act.rebuild.us`,
  same-origin absolute URL, relative path, hash, `mailto:`, `.pdf` on any host,
  `/share/x`, empty string.
- `apps/web/test/spanish-routes.test.mjs` (fixture run): the guide card
  `https://example.com/guide-en.pdf` and the partner link carry
  `target="_blank" rel="noopener"`; `/es/resources` and the `mailto:` contact
  CTA carry no `target`. Add a social URL to `test/fixtures/v2.mjs` and assert
  the footer icon opens a new tab.

**Accept**

- Clicking a tipsheet on `/resources` or Home opens the PDF in a new tab and
  the site stays open in the original tab.
- Nav and footer page links stay in the same tab.

## 4. Motion and scroll

**Today.** V2 has no entrance animation and native scrolling. Commit `aba0641`
removed `gsap`, `lenis`, `scripts/motion.ts`, and `SmoothScroll.astro`.

**Dependencies** (`apps/web/package.json`, lockfile): `gsap ^3.15.0`,
`lenis ^1.3.25`, the versions on `main`.

**Files**

- Restore `apps/web/src/scripts/motion.ts` from
  `git show main:apps/web/src/scripts/motion.ts`. Remove the stat count-up
  block (V2 has no stat section) and the `<mark>` sweep block (V2's
  `Highlight.astro` already does it with the same 0.8s timing).
- New `apps/web/src/components/Motion.astro` combining `main`'s
  `SmoothScroll.astro` and the `setupMotion()` call. Include it in
  `components/layout/PageShell.astro` and `pages/404.astro`. Do not add it to
  the share pages.

**Values. Do not tune these; they are prod's.**

| Pattern | Values |
| --- | --- |
| Fade-up | from `y: 20, opacity: 0`; `duration: 0.9`; `ease: "power2.out"`; ScrollTrigger `start: "top 95%"`, `once: true` |
| Group stagger | fade-up with `stagger: 0.1`, triggered by the group at `top 95%`, once |
| Hero cascade (on load) | heading `duration: 1.1, delay: 0.2`; copy `delay: 0.5`; buttons `delay: 0.35, duration: 0.6, stagger: 0.08`, then clear inline props at 1.5s; image `delay: 0.35` |
| Smooth scroll | `new Lenis({ lerp: 0.12 })`, driven by `gsap.ticker`, `lagSmoothing(0)`, `ScrollTrigger.update` on scroll |
| In-page anchors | `a[href^="#"]` clicks scroll with Lenis, offset by the sticky header height plus 16px |

**Where each pattern applies (D6)**

| Pattern | Element |
| --- | --- |
| Hero cascade | First slide only in `Hero.astro`; `PageHero.astro`; `ArticleHero.astro` |
| Fade-up | `SectionHeader.astro` header; `HeadlineSection.astro` text block; `Lockup48Grid.astro`; `HighlightBlock.astro` text column and image; `ImageText.astro`; `Testimonials.astro` wrapper (not the hidden slides); `ProseSection.astro` body; `FullBleedImage.astro` image; `FormEmbed.astro` text column; `VideoLibrary.astro` heading |
| Group stagger | Card wrappers in `CardGridSection.astro` (both variants), `GroupedCardGrid.astro` (guides, news, press, hub), `DonateCards.astro`, `VideoLibrary.astro` cards |
| None | `Announcement.astro`, `Nav.astro`, `Marquee.astro`, `PhotoCarousel.astro` track and items, `SlideshowControls.astro`, form iframes, `Footer.astro` |

Mark elements with `data-animate="hero"`, `data-animate="fade"`, and
`data-animate-group` as on `main`. Generalize the hero selectors enough to cover
the three V2 heroes (buttons may be `<a>` or `<button>`), keeping the timings.

**Reduced motion (D7).** Wrap all tweens and the Lenis instance in
`gsap.matchMedia()` under `(prefers-reduced-motion: no-preference)`. Under
`reduce`, nothing is created and scrolling is native. No CSS may hide content
by default: with JavaScript off, every block is visible.

**Lenis details**

- Add `data-lenis-prevent` to the mobile nav scroll container
  (`[data-site-nav]`) so the open menu scrolls on its own.
- Check that these still scroll correctly: the horizontal photo and logo
  carousels, Solidarity Tech iframes, the Fundraise Up checkout modal, and hash
  links arriving from another page (`/get-involved#membership`).

**Accept**

- Side by side with `www.rebuild.us`, hero cascade, section fade-ups, and wheel
  scrolling feel the same.
- With "reduce motion" emulated, content appears immediately and scrolling is
  native.
- With JavaScript disabled, all content is visible.

## 5. Scroll bounce

**Change** (`apps/web/src/styles/global.css`)

```css
@media (hover: hover) and (pointer: fine) {
  html, body { overscroll-behavior-y: none; }
}
```

**Accept**

- macOS Chrome and Safari with a trackpad: scrolling past the top or bottom
  shows no white gap above the announcement bar or below the footer. This must
  hold with reduced motion on (Lenis off).
- iOS Safari and Android Chrome: native bounce and pull-to-refresh unchanged.

## 6. Footer notch

**Today.** `.shape-notch` cuts a 24px triangle out of the footer with
`clip-path`, so the white page background shows through. The block above is the
sage signup on every `PageShell` page and a white section on the 404 page.

**Change**

- `apps/web/src/styles/tokens.css`: add `--notch-h: 24px;` and use it inside
  `--shape-notch` in place of the literal `24px`.
- `apps/web/src/styles/surfaces.css`: `.shape-notch` also gets
  `margin-top: calc(-1 * var(--notch-h));`. The footer is already `relative`
  and later in the DOM, so it paints over the block above.

**Accept**

- On Home, Resources, and Get Involved the notch is sage with no white edge at
  any zoom level (check 90%, 100%, 110%).
- On the 404 page the notch matches the white section above.
- Footer content keeps its current spacing.

Known limit: if a page ever ends in a captioned full-bleed image with no signup
block, the footer covers the bottom 24px of that image, including part of the
caption strip. No page does this today.

## 7. Card CTA alignment

**Today.** In `CardGridSection.astro` (`variant="surface"`), the button follows
the body text (`space-y-4`), so "Become a Member / Donor / Volunteer" buttons
sit at different heights.

**Change** (`apps/web/src/components/sections/CardGridSection.astro`)

- Surface card `<article>`: `flex flex-col items-start gap-4` in place of
  `space-y-4`; the `Button` gets `mt-auto`.
- Check `DonateCards.astro` (already bottom-pinned) and the photo cards (single
  button). Change them only if they show the same problem.

**Accept**

- On Home at `>= 1024px`, in English and Spanish, the three button tops are
  within 1px of each other.

## 8. Temporary photos

**Today.** Staging uses four gray placeholders (`wide`, `square`, `portrait`,
`landscape`) for every image.

**Pool (D15): about 15 photos**

Production photos, already present in `staging`. Reference by asset ID; do not
re-upload. The seed must fail with a clear message if one is missing.

| Photo | Asset ID |
| --- | --- |
| Splash hero (`DSC00564`) | `image-531a01a3fb2c6f070201066ba42381dee81ea818-3211x2207-jpg` |
| "Why join" background (`TS_FIONA_VILLA SANTOS-4`) | `image-317742311ce134f710311c67f7b5bf67ad2187da-7008x3944-jpg` |
| `Training Photo` | `image-ebb9299b21c7eb66f734268a741c7750ddfc7d10-2630x1526-png` |
| Unsplash, Dylan Gillis (meeting) | `image-2f2c9bbde4616f32ff547e0990d4c58a9fd5e97a-2560x1743-jpg` |
| Unsplash, Joel Muniz (volunteers) | `image-1ea155ba41df9d3a0406ed200f26e43a2d78ba0c-2560x1707-jpg` |

Stock: about 10 Unsplash photos picked by the implementer.

- Unsplash License only. No AI-generated images. No visible third-party logos.
- Themes: cleanup and rebuilding, volunteers distributing supplies, neighbors
  helping neighbors, community meetings, advocacy. Show people acting, not
  people in distress (see "Disaster survivor" in `CONTEXT.md`).
- At least 2400px wide. Subject centered, because crops are center-weighted.
  At least three must survive a 3:4 portrait crop.
- Save as JPEG, long edge 2400px, at most 600 KB each, in
  `apps/studio/scripts/content/photos/`.
- Add `apps/studio/scripts/content/photos/manifest.json` with, per photo: key,
  file or asset ID, source URL, photographer, and English alt text describing
  the actual image.

**Slots to fill**

| Page | Slots | Count |
| --- | --- | --- |
| Home | hero, carousel (4), photo cards (3), highlight, mid image | 10 |
| Rebuild Us | hero, carousel (4), pillars (3), mid image, closing image | 10 |
| Get Involved | top image, jump cards (3), closing image | 5 |
| Donate | mid image, closing image | 2 |
| Resources, Membership Hub, Newsroom | closing image each | 3 |
| Utility pages (5) | closing image each; Accessibility also has an image pair and one inline image | 8 |
| News articles (12 "latest") | hero image each | 12 |

**Rules**

- No photo appears twice on one rendered page. The tightest cases are Home
  (10), Rebuild Us (10), and a News Archive page (9 cards plus the closing
  image).
- Replace every "Placeholder for ..." alt on a filled slot with the manifest
  alt text.
- Left as gray placeholders (D16): the 9 partner logos and the 3 Membership Hub
  icons. Keep `placeholders/square.jpg` for them and delete placeholder files
  that are no longer referenced.
- Testimonial portrait: remove the image from the seed rather than filling it.
  A stock face beside a real person's quote would misattribute it, and
  `Testimonials.astro` already renders without an image.

**Change**

- `apps/studio/scripts/seed-v2.mjs`: load the manifest; upload stock files with
  the existing SHA-1 de-duplication; resolve production photos by asset ID.
- `apps/studio/scripts/content/v2-content.mjs`: assign photos to slots by
  manifest key.

**Accept**

- After the staging seed (section 10), no gray rectangle remains on any page
  except partner tiles and hub cards.
- No photo repeats within any page.

## 9. Founding and splash removal

### 9a. Web app

| File | Change |
| --- | --- |
| `apps/web/src/lib/v2-view.ts` | Delete `foundingSignup`. `heroSlides`: return `home.heroSlides` or `[{ headline: pageTitle(site, route) }]`. `pageTitle` (home): `home.heroSlides[0].headline ?? "Rebuild"`. `pageHeroImage` (home): hero slide image only. `homeHeadline` and `homeGuideGroups`: read `home` only. `signup`: remove the `splash` and `splashSignup` branches. `announcement`: remove the `#join` to `/get-involved#membership` remap; keep the generic hash handling. |
| `apps/web/src/lib/v2.ts` | Remove `splash` from the `Site` type and from the GROQ query. |
| `apps/web/src/components/pages/HomePage.astro` | Remove the `{!home && <FormEmbed id="join" ... />}` line and the unused imports. |
| `apps/web/src/components/sections/Announcement.astro` | Remove the `'#join'` default. Render the CTA only when both a label and a destination exist. |

Consequence: without a `homePage` document, Home renders only a hero titled
"Rebuild". The cutover already creates `homePage` before V2 deploys; state this
in `docs/v2-cutover.md`.

### 9b. Studio

| File | Change |
| --- | --- |
| `apps/studio/schemaTypes/pages.ts` | Delete `splashPage` and any helper only it used. |
| `apps/studio/schemaTypes/index.ts` | Remove the `splashPage` import and entry. |
| `apps/studio/sanity.config.ts` | Remove "Splash Page" from the Legacy group. |
| `apps/studio/schemaTypes/siteSettings.ts` | Remove `joinDestination`, `resourcesDestination`, `foundingMemberFormSrc`, `fundraiseUpCampaignId`, `navJoinEs`. Remove the `initialValue` from `announcementText`, `announcementCtaLabel`, and `announcementDestination`. |
| `apps/studio/scripts/seed.mjs` | Remove the `splashPage` document, `featuredGuideIds`, the helpers only it used, and the founding and splash settings values. |
| `apps/studio/scripts/seed-v2.mjs` | Stop reading `foundingMemberFormSrc`. Write the announcement fields with `set`, not `setIfMissing`, and unset `announcementTextEs` and `announcementCtaLabelEs` (they hold the Spanish founding text; English is the fallback until a translation exists). |
| `apps/studio/scripts/content/v2-content.mjs` | `membershipForm.formSrc`: `existing.getInvolvedFormSrc \|\| "https://act.rebuild.us/web/embed"` (D4). Expose the announcement values separately so the seed can force them. |

Keep unchanged: `apps/studio/scripts/v2-migration-dry-run.mjs` (it reads the
production `splashPage` document, not the schema), the generic capture-then-pay
hook in `apps/web/src/scripts/checkout.js`, and the legacy stubs `privacyPage`,
`aboutPage`, `newsPage`, `contactPage`, `caseStudiesPage`, `memberPortalPage`.

Do not run `sanity deploy`. Do not write to `production`.

### 9c. Tests

- Fixture run: assert the built `/`, `/es/`, and `/get-involved` contain no
  `#join` and no case-insensitive `founding`.
- `grep -ri "founding\|splash" apps/web/src apps/studio/schemaTypes apps/studio/sanity.config.ts apps/studio/scripts/seed.mjs apps/studio/scripts/seed-v2.mjs apps/studio/scripts/content`
  returns nothing.

### 9d. Docs

| File | Change |
| --- | --- |
| `docs/adr/0016-retire-founding-flow-and-splash-fallback.md` (new) | Record D2 to D4: no founding flow in V2, no splash fallback, Membership uses the general form, generic checkout hook stays. |
| `docs/adr/0005-capture-then-pay-split.md` | Add a status line pointing to ADR-0016. |
| `docs/v2-cutover.md` | Add the five removed `siteSettings` fields to "Orphaned siteSettings values". Note that the `splashPage` document stays in the dataset until its deletion is approved. Add cutover inputs: final Membership form embed; launch announcement text in English and Spanish; `homePage` must exist before V2 deploys. |
| `docs/full-site.md` | Close external questions 1 and 2 with D3 and D4. |
| `docs/design-system.md` | Button hover (sections 5 and 6), `--action-invert-bg`, `--notch-h` and the footer overlap, the nav dropdown, and a short Motion subsection with the values from section 4. |
| `docs/v2-standardization-diff.md` | Update the `splashPage` rows to say the schema is already removed. |
| `AGENTS.md`, `CONTEXT.md` | Drop "founding-member" from the integrations line; mark "Founding member" as a splash-era term; add GSAP and Lenis to the stack line. |

## 10. Staging content writes (D17)

Run once, after sections 8 and 9 are merged locally, from `apps/studio`:

```sh
SANITY_STUDIO_DATASET=staging pnpm --filter studio seed:v2
```

Before and after, record `count(*)` and the newest `_updatedAt` for
`production` and confirm they did not change, as `docs/v2-cutover.md` requires.

Safe to re-run: every V2 document in staging was last written by the seed
(all share `_updatedAt` 2026-12-07T18:33:53Z), so no hand edits are lost.

Expected staging result:

- Announcement reads "Supporting survivors of Hurricane Isaias in Florida with
  clean up, resources, and hope!" with "Learn more →" linking to `/newsroom`,
  in English on both `/` and `/es/`.
- Get Involved Membership block embeds `https://act.rebuild.us/web/embed`.
- Photos per section 8.

Staging publishes do not trigger a deploy. Redeploy the Vercel preview by hand.

## Verification

Automated, all must pass:

```sh
pnpm --filter web test:v2     # fixture build and tests
pnpm --filter web test        # staging build and tests
pnpm --filter studio build
cd apps/web && pnpm dlx --package=@astrojs/check --package=typescript@6 astro-check
cd apps/studio && pnpm dlx --package=typescript@6 tsc --noEmit -p .
node apps/studio/scripts/v2-migration-dry-run.mjs   # read-only; confirms the cutover tool still runs
```

Manual, in Chrome and Safari at 1440px, 1024px, and 390px, on `/`,
`/resources`, `/get-involved`, `/membership-hub`, `/newsroom`, a news story,
`/rebuild-us`, `/donate`, `/privacy`, `/es/`, and a 404 URL: walk the "Accept"
list of every section above. Do not submit live forms or complete a donation on
the preview.

## Suggested commit order

1. Founding and splash removal, web (9a, 9c)
2. Founding and splash removal, Studio and seeds (9b)
3. New-tab link rule (3)
4. Button hover (2)
5. Nav dropdown (1)
6. Footer notch and card CTAs (6, 7)
7. Motion, smooth scroll, scroll bounce (4, 5)
8. Temporary photos, then the staging seed run (8, 10)
9. Docs (9d)

## Owed content and known consequences

Not fixed by this work; track in Notion with the other cutover inputs.

- Real partner logos (9), Membership Hub icons (3), and the testimonial
  portrait.
- The final Solidarity Tech membership form. Until then Get Involved shows the
  general signup form three times: Membership, Volunteer, and the page-bottom
  signup.
- Playable video URLs. All three staging videos point at `https://www.youtube.com`
  with no video ID, so the Video Library shows its empty state.
- Spanish announcement text.
- Production still stores values for the five removed `siteSettings` fields and
  the `splashPage` document. They are unset or deleted at cutover, with
  approval.
