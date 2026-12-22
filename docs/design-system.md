# Rebuild Design System

The canonical, reusable design system for rebuild.us. This is the single source of
truth for brand fonts, color tokens, radius, the type scale, and the shared
component layer. Rationale and the decisions behind the overhaul live in
[ADR-0004](./adr/0004-design-system-overhaul.md); this file is the living catalog.

> **Status:** V2 implementation, awaiting human review. Brand values are unchanged.
> Styles live in `apps/web/src/styles/`; components in `apps/web/src/components/`.
> Production cutover is separate.
>
> **Full site (V2):** brand values are reused for the full-site build
> (ADR-0012). The V2 wireframes supply layout blocks only; see §8 and
> [`full-site.md`](./full-site.md).

Design source: Figma — Rebuild V2
([Styled Components](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=84-2143),
[Styled Wireframes](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=84-2624)).

---

## 1. Fonts

Three brand typefaces. New Burns Trial, Armand Grotesk, and Helvetica Neue are
**retired** on the main site.

| Role | Family | Weights shipped |
| --- | --- | --- |
| Headlines / subheads | **Instrument Serif** | Regular (400), Italic (400) |
| Body + buttons/CTAs | **Basis Grotesque Pro** | Light (300), Regular (400), Medium (500), Bold (700), Italic (400) |
| Eyebrows / labels / meta | **Basis Grotesque Mono Pro** | **Bold (700) only** |

> **Constraint:** Basis Grotesque Mono Pro ships **Bold only** (no regular weight).
> The mono face is therefore used only where a heavy weight is correct — uppercase
> eyebrows/labels. Small meta captions use Basis Grotesque Pro Regular instead (see
> `ty-caption` below), so meta text is not forced bold.

### Font files

These live in `apps/web/public/fonts/`:

```
InstrumentSerif-Regular.ttf
InstrumentSerif-Italic.ttf
BasisGrotesquePro-Lt.otf        → Light 300
BasisGrotesquePro.otf           → Regular 400
BasisGrotesquePro-Italic.otf    → Regular 400 italic
BasisGrotesquePro-Md.otf        → Medium 500
BasisGrotesquePro-Bold.otf      → Bold 700
BasisGrotesqueMonoPro-Bd.otf    → Bold 700
```

### `@font-face`

```css
@font-face {
  font-family: "Instrument Serif";
  src: url("/fonts/InstrumentSerif-Regular.ttf") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Instrument Serif";
  src: url("/fonts/InstrumentSerif-Italic.ttf") format("truetype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}

@font-face {
  font-family: "Basis Grotesque Pro";
  src: url("/fonts/BasisGrotesquePro-Lt.otf") format("opentype");
  font-weight: 300;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Basis Grotesque Pro";
  src: url("/fonts/BasisGrotesquePro.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Basis Grotesque Pro";
  src: url("/fonts/BasisGrotesquePro-Italic.otf") format("opentype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Basis Grotesque Pro";
  src: url("/fonts/BasisGrotesquePro-Md.otf") format("opentype");
  font-weight: 500;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Basis Grotesque Pro";
  src: url("/fonts/BasisGrotesquePro-Bold.otf") format("opentype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Basis Grotesque Mono Pro";
  src: url("/fonts/BasisGrotesqueMonoPro-Bd.otf") format("opentype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
```

---

## 2. Tokens and surfaces

Color reaches components only through semantic tokens and named surfaces. Brand
values are unchanged. Restyling edits `tokens.css` and `surfaces.css`, not markup.
Tailwind's palette is disabled. `test/style-guard.test.mjs` rejects raw colors,
token bypasses, inline color/background styles, clip paths and nonstandard radii.

### Palette primitives (`tokens.css` only)

| Primitive | Value | Role |
| --- | --- | --- |
| `--palette-cream` | `#F5F0E7` | `base`, hero, nav, default sections, inverse text on cobalt |
| `--palette-paper` | `#FDFCF9` | `card` surface, news body, guide, action, and donation cards |
| `--palette-ink` | `#231E1D` | Default foreground, icons, `inverse` dark media fallback |
| `--palette-cobalt` | `#3434F9` | `strong` with cream text, tickers, footer, primary action, light-surface links and top rules |
| `--palette-gold` | `#F4CF6D` | `brand` / `alert` with ink, signup, timely line, rails, watching label, selected badges |
| `--palette-lavender` | `#C2C3D2` | `soft` with ink, panels, card borders, nav divider, icon rules |
| `--palette-green` | `#7AC051` | Fund donation top edge, quote highlight, Article tag |
| `--palette-forest` | `#2C4C40` | Association donation top edge, article hero tag, Insurance document accent |
| `--palette-shade` | `#000000` | Photo scrim |

Components must not reference primitives. Ink on paper and paper on ink clear
WCAG AA. Orange does not clear AA for body text on paper; this refactor preserves
existing values, not a contrast redesign.

### Surface assignments (`surfaces.css`)

Each surface sets `--surface-bg`, `--surface-fg`, `--surface-fg-muted`,
`--surface-line` and `--surface-line-strong`. Lines use
`color-mix(in oklab, <color> N%, transparent)`, matching Tailwind's previous output.

| Surface | Background | Foreground | Muted | Line / strong | Default for |
| --- | --- | --- | --- | --- | --- |
| `base` (also `:root`) | paper | ink | stone | ink 20% / 50% | Body, Nav, lockups, headline, grids, cards, prose |
| `brand` | yellow | ink | ink | ink 20% / 50% | Hero, PageHero, yellow cards |
| `soft` | sage | ink | ink | ink 20% / 50% | FormEmbed, sage cards, carousel image well |
| `strong` | orange | ink | ink | ink 30% / 50% | Footer, orange cards |
| `alert` | orange | paper | paper | paper 30% / 50% | Announcement |
| `inverse` | ink | paper | paper | paper 20% / 50% | Marquee, photo cards, video facade |

Every block root accepts `surface?: SurfaceName` and renders through
`components/layout/Section.astro`, preserving its HTML tag and classes.
`[data-surface]` applies background and text color. Blocks do not set background
utilities. Nested cards, image wells, video facades and nav dropdowns declare
`data-surface` directly. Sanity card choices remain `white`, `yellow`, `sage`,
`orange`; `lib/surfaces.ts` maps them to `base`, `brand`, `soft`, `strong`.

### Semantic aliases

| Tailwind token | CSS variable |
| --- | --- |
| `--color-surface` | `--surface-bg` |
| `--color-fg` | `--surface-fg` |
| `--color-fg-muted` | `--surface-fg-muted` |
| `--color-line` | `--surface-line` |
| `--color-line-strong` | `--surface-line-strong` |
| `--color-action` / `--color-action-fg` | `--action-bg` / `--action-fg` |
| `--color-action-alt` / `--color-action-alt-fg` | `--action-alt-bg` / `--action-alt-fg` |
| `--color-action-invert` | `--action-invert-bg` |
| `--color-highlight` / `--color-highlight-fg` | `--action-invert-bg` | paper |
| `--highlight-bg` / `--highlight-fg` |
| `--color-scrim` / `--color-veil` | `--scrim` / `--veil` |
| `--color-marquee-label` | `--marquee-label` |

Root values are shared across all surfaces:

| Variable | Value |
| --- | --- |
| `--action-bg` / `--action-fg` | orange / paper |
| `--action-alt-bg` / `--action-alt-fg` | ink / paper |
| `--highlight-bg` / `--highlight-fg` | yellow / ink |
| `--link` | orange |
| `--marquee-label` | orange (5.922:1 on ink) |
| `--scrim` | shade 85% mixed with transparent |
| `--veil` | paper 90% mixed with transparent |
| `--doc-rule` | rule |
| `--doc-accent-disaster-tipsheets` | orange |
| `--doc-accent-survivors-communities` | yellow |
| `--doc-accent-fema-government` | sage |
| `--doc-accent-insurance` | sky |

Use semantic utilities such as `border-line`, `hover:border-line-strong`,
`text-fg-muted`, `bg-action` and `text-action-fg`. Links use `var(--link)`, marks
use highlight variables. `.shape-notch` reads `--shape-notch` from `tokens.css`.

---

## 3. Radius

Single radius token. Reverses the previous strictly-square stance (see ADR-0004).

| Token | Value | Applies to |
| --- | --- | --- |
| `--radius` | `5px` | Buttons, cards, inputs, image frames |

Hairline dividers and full-width section bands stay square (no radius). The old
global `border-radius: 0 !important` reset is removed.

---

## 4. Type scale

The brand `ty-*` utilities use the existing fonts. Fluid roles use `clamp()`
so one token is responsive without `lg:` variants.

| Utility | Family | Size (clamp min → max) | Line-height | Notes |
| --- | --- | --- | --- | --- |
| `ty-display` | Instrument Serif | `clamp(2.5rem, 6vw + 1rem, 5.625rem)` (40 → 90px) | 1.02 | Reserved, no current caller |
| `ty-h1` | Instrument Serif | `clamp(2rem, 4vw + 1rem, 4.375rem)` (32 → 70px) | 1.05 | Hero and major section headline |
| `ty-h2` | Instrument Serif | `clamp(1.75rem, 3vw + 1rem, 3.4375rem)` (28 → 55px) | 1.1 | Section heading |
| `ty-statement` | Instrument Serif | `clamp(1.5rem, 1.6vw + 1rem, 2.375rem)` (24 → 38px) | 1.2 | Statement and section labels |
| `ty-h3` | Basis Grotesque Pro **Bold** | `clamp(1.375rem, 1.5vw + 0.75rem, 1.875rem)` (22 → 30px) | 1.15 | Card / sub titles — **sans, not serif** |
| `ty-lead` | Basis Grotesque Pro | `clamp(1.125rem, 1vw + 0.5rem, 1.375rem)` (18 → 22px) | 1.36 | Intro / lead paragraph |
| `ty-body` | Basis Grotesque Pro | `1.125rem` (18px) | 1.55 | Default body |
| `ty-eyebrow` | Basis Grotesque Mono Pro Bold | `0.875rem` (14px) | 1.4 | UPPERCASE label, `letter-spacing: 0.04em` |
| `ty-caption` | Basis Grotesque Pro | `0.9375rem` (15px) | 1.45 | Meta / caption (Pro, not mono — see font constraint) |
| `ty-marquee` | Basis Grotesque Pro Medium (500) | `1rem` (16px) | 1.4 | Authored casing, no letter-spacing; items and pinned labels |

### Emphasis convention

Inline emphasis in serif headings is **Instrument Serif italic only** — same ink
color, no orange *text*. The previous italic + orange treatment is dropped.

A **marker highlight** (`--highlight-bg` fill behind the phrase, per
the splash comp's "strength in numbers") is a sanctioned pattern and does not
conflict with the rule above: the ban is on colored text, not marker fills. The
highlight is editor-controlled (rich-text highlight decorator → `Highlight.astro`
`<mark>`) and **animatable**: implement the fill as a `linear-gradient` background
with `background-size: 0% 100%` swept to `100% 100%` on scroll (IntersectionObserver),
with `box-decoration-clone` so the sweep survives line wraps. Static
`background-color` fills are the no-JS fallback.

```html
<h1 class="ty-h1">When things fall apart, we come <em>together.</em></h1>
```

`em` inside a serif heading inherits Instrument Serif and renders italic; do not add
a color class.

---

## 5. CSS files and token block

| File (`apps/web/src/styles/`) | Owns |
| --- | --- |
| `global.css` | Tailwind and stylesheet imports; body/hidden rules; `v2-prose` |
| `tokens.css` | Palette primitives (only source stylesheet with hex), aliases, radius, fonts, footer notch |
| `layout.css` | Page geometry, gutters, section spacing, and block sizing |
| `surfaces.css` | Surface rules, shared root semantic values, `.shape-notch` |
| `typography.css` | `ty-*`, links, mark sweep, `@font-face` |

```css
@theme {
  --color-*: initial;
  --radius: 5px;
  --font-display: "Instrument Serif", Georgia, serif;
  --font-body: "Basis Grotesque Pro", system-ui, sans-serif;
  --font-mono: "Basis Grotesque Mono Pro", ui-monospace, monospace;
}
@theme inline {
  --color-surface: var(--surface-bg);
  --color-fg: var(--surface-fg);
  --color-fg-muted: var(--surface-fg-muted);
  --color-line: var(--surface-line);
  --color-line-strong: var(--surface-line-strong);
  --color-action: var(--action-bg);
  --color-action-fg: var(--action-fg);
  --color-action-alt: var(--action-alt-bg);
  --color-action-alt-fg: var(--action-alt-fg);
  --color-action-invert: var(--action-invert-bg);
  --color-highlight: var(--highlight-bg);
  --color-highlight-fg: var(--highlight-fg);
  --color-scrim: var(--scrim);
  --color-veil: var(--veil);
  --color-marquee-label: var(--marquee-label);
}
```

`global.css` imports `tailwindcss`, `./tokens.css`, `./surfaces.css`, and
`./typography.css`. Body reads `--surface-bg`, `--surface-fg`, `--font-body`.
Keep `rounded-[var(--radius)]`, `rounded-full` and `rounded-none` only.

### Component color replacements

| File | Semantic replacement |
| --- | --- |
| `global.css` body | `--surface-bg`, `--surface-fg` |
| `typography.css` links / mark | `--link`; `--highlight-bg`, `--highlight-fg` |
| `Nav.astro` header / dropdown | Surface plus `border-line` |
| `Announcement.astro` | `alert` |
| `Hero.astro` | `brand`; caption `bg-veil`; segment tabs use `--surface-fg` / `--surface-line-strong`; joined outlined arrows with a 350ms directional fill on hover and keyboard focus |
| `PageHero.astro` | `brand` |
| `Marquee.astro` | `inverse`; opaque label `bg-surface text-marquee-label` |
| `FormEmbed.astro` | `soft` |
| `Footer.astro` | `strong`; `border-line`; `shape-notch` |
| `CardGridSection.astro` | `cardSurface[card.surface]`; base cards `border border-line`; photo cards `inverse` and `from-scrim` |
| `PhotoCarousel.astro` | Image well `data-surface="soft"` |
| `VideoLibrary.astro` | Facade `inverse` and `border-surface` (preserves zero-width border corner rendering); play button `bg-action text-action-fg` |
| `Lockup48.astro` | `border-line` |
| `NewsArticleCard.astro` | `border-line hover:border-line-strong`; chip `bg-highlight text-highlight-fg` |
| `CompactCard.astro` | `base`; `border-line hover:border-line-strong`; `text-fg-muted` |
| `RichTextImage.astro`, `GroupedCardGrid.astro`, `pages/404.astro` | `text-fg-muted` |
| `DocumentIcon.astro` | `--doc-accent-<section>`, `--surface-bg`, `--doc-rule` |
| `Button.astro` | Primary and secondary reverse fill and text using `bg-action-invert`; outline fills with ink. All retain their border. |

---

## 6. Components

Page blocks compose canonical primitives without ad hoc color choices.

### Button

`rounded-[var(--radius)]`, Basis Grotesque Pro Bold. Sizes remain `sm`, `base`,
and `lg`. Exactly one action: a link or a Fundraise Up checkout button.

| Variant | Rest fill / text | Hover and focus-visible fill / text | Border |
| --- | --- | --- | --- |
| `primary` | orange / paper | paper / orange | orange |
| `outline` | transparent / surface foreground | ink / paper | surface foreground |
| `secondary` | ink / paper | paper / ink | ink |

All variants have equal height at a given size. Button colors transition over 200ms. Trailing arrows and the header Donate arrow swap diagonally over 250ms without moving the button.

### Card

Compact cards use `base`, `border-line`, and `hover:border-line-strong`, with a
leading icon/logo and title. Surface cards retain the Sanity choices mapped in
§2; base cards add a border. Photo cards use `inverse` with a `from-scrim` overlay.
All retain the 5px radius.

### Field

Embedded forms are styled on Solidarity Tech (see §7), not by the website CSS.
Any native fields must use semantic surface, foreground, line, muted and action
tokens with the shared radius.

### Eyebrow

`ty-eyebrow` (Basis Mono Bold, uppercase) inherits the surface foreground.
Headings stand bare, without numbered kickers.

### Logo / Nav / Footer

- **Logo** preserves the hardcoded `REBUILD★` association lockup.
- **Nav** uses `base` and `border-line`. Its dropdown also declares a surface.
  Get Help opens on desktop hover, click, or keyboard activation. Below
  64rem, the menu takes over the viewport; Get Help is a label with both links
  visible, not an accordion. Close and Escape release the scroll lock and
  return focus to Menu. The chevron, desktop panel, and mobile overlay animate
  over 200ms, except with reduced motion. Without JavaScript, desktop uses
  hover/focus and the mobile links remain visible.
- **Footer** uses `strong`, `border-line`, and `shape-notch`. It overlaps the
  preceding block by `--notch-h` (24px), so the cutout shows that block's surface.

### Guide section and card

`GroupedCardGrid.astro` groups guides in order Disaster Tipsheets → FEMA &
Government → For Survivors → Insurance. Each guide uses a `CompactCard` anchor
to its PDF in a new tab, a Document icon and bold body title. No separate Download link.
Missing files produce a dimmed, inert card.

### Document icon

Inline SVG, approximately 51×67px. Body uses `--surface-bg`, the top strip uses
its section accent, and simulated text lines use `--doc-rule`.

| Section | Accent token |
| --- | --- |
| `disaster-tipsheets` | `--doc-accent-disaster-tipsheets` |
| `survivors-communities` | `--doc-accent-survivors-communities` |
| `fema-government` | `--doc-accent-fema-government` |
| `insurance` | `--doc-accent-insurance` |

### Motion

- Fade-up starts at 20px down and zero opacity. It runs for 0.9s with
  `power2.out` once the top reaches 95% of the viewport. Card groups stagger by
  0.1s from the same trigger point.
- Hero cascade runs on load: heading 1.1s after a 0.2s delay; copy delay 0.5s;
  buttons delay 0.35s, duration 0.6s, stagger 0.08s, with inline styles cleared at
  1.5s; image delay 0.35s. Only the first slide animates.
- Hero slides cross-fade over 0.4s and autoplay every 6s. Hover, focus, hidden
  documents, and offscreen heroes pause autoplay; manual navigation stops it.
  Reduced motion swaps instantly and disables autoplay. Testimonials remain
  manual and hide inactive slides without reserving their layout space.
- Lenis uses `lerp: 0.12`, driven by the GSAP ticker with `lagSmoothing(0)`.
  Lenis updates ScrollTrigger when scrolling. Same-page anchor navigation
  offsets the sticky header by 16px. Fine pointers with hover have no vertical
  scroll bounce; touch keeps native overscroll.
- Marquees scroll continuously and pause on hover/focus. Form iframes use
  `scrolling="no"` and transition their height over 0.35s.
- Reduced motion disables entrance motion, Lenis, hero cross-fades/autoplay,
  nav transitions, marquee movement, and iframe height transitions. Without
  JavaScript, content remains visible, scrolling is native, and slideshow
  controls stay hidden. Announcement and footer skip entrance motion.
- **Underline reveal (`.link-reveal`):** standalone text links (navigation,
  footer, form social links). No underline at rest. Underline grows
  left-to-right on `:hover` (under `@media (hover: hover)`) and `:focus-visible`,
  250ms ease-out. Erases left-to-right on leave.
- **Underline retract (`.link-retract`):** inline and always-underlined text
  (announcement CTA, marquee items, `.link-main`, classless prose links).
  Underline present at rest. Erases left-to-right on hover and focus-visible,
  redraws left-to-right on leave, 250ms ease-out. Opacity does not change on
  hover.
- **Card titles:** no underline treatment on any card. Cards change only their
  border (`hover:border-line-strong`), and may use the arrow swap (PressCard) or
  the directional icon wipe (DonateCards).
- **Diagonal arrow swap (`.btn-arrow-trigger`):** 250ms ease-out single pass.
  Used by `Button` (default 1em, 8px gap) and PressCard (20px,
  `margin-inline-start: auto`, set via `--arrow-swap-size` and
  `--arrow-swap-margin` through `.btn-arrow-swap-card`).
- **Reduced motion & forced colors:** all of the above switch to instant state
  changes under `prefers-reduced-motion: reduce`. Under `forced-colors: active`,
  native underline is the affordance.

### Decorative patterns

Section bands are named surfaces. The existing footer polygon is stored as
`--shape-notch` in `tokens.css`, applied by `.shape-notch` in `surfaces.css`.
Components do not declare clip paths or inline color/background styles. Raster
textures, if used, remain assets applied through semantic fills.

---

## 7. Solidarity Tech form parity

The V2 Solidarity Tech forms (currently the general `act.rebuild.us/web/embed`) are
cross-origin iframes styled from ST's **Website → Settings → Site-wide HTML Head
Content**. See [`splash/solidarity-tech-form-styling.md`](./splash/solidarity-tech-form-styling.md)
for the full selector inventory. The paste-ready block
(`splash/solidarity-tech-form-styles.html`) was removed from the repo on
2026-09-25 (commit `67ef1e8`); the live copy is in Solidarity Tech's settings, and
the last committed version is in git history.

**Changes for the overhaul:**

1. **Font → Basis Grotesque Pro** via `@font-face` (replaces Helvetica Neue). Because
   the embed is a different origin (`act.rebuild.us`), the font files must be served
   from a **public, CORS-enabled URL** under a web-font license that permits it.
   Confirm licensing + CORS before shipping — this is the one gate on this change.
2. **Single light theme.** White `#FFFFFC` surface, `#1C1B19` text, `#6B655C` hints,
   black-bordered white inputs, orange `#FD683E` primary/focus. Do not add a
   separate dark form treatment.
3. **Radius 5px** everywhere (buttons, inputs, cards, step badges), replacing the
   `border-radius: 0 !important` square rule.
4. New hex values throughout (`--cream`/`--ink`/`--orange` vars in the block update to
   `#fffffc` / `#1c1b19` / `#fd683e`; `--yellow #eaf261`, `--sage #b5c1ab`).

**`@font-face` to prepend to the ST `<style>` block** (only if licensing/CORS clears;
otherwise keep Helvetica Neue as fallback):

```css
@font-face {
  font-family: "Basis Grotesque Pro";
  src: url("https://<cors-enabled-host>/fonts/BasisGrotesquePro.otf") format("opentype");
  font-weight: 400; font-style: normal; font-display: swap;
}
@font-face {
  font-family: "Basis Grotesque Pro";
  src: url("https://<cors-enabled-host>/fonts/BasisGrotesquePro-Bold.otf") format("opentype");
  font-weight: 700; font-style: normal; font-display: swap;
}
```

Then the family declaration in the block becomes:

```css
body.embedded-iframe,
body.embedded-iframe input, body.embedded-iframe button,
body.embedded-iframe select, body.embedded-iframe textarea,
body.embedded-iframe label,  body.embedded-iframe legend,
body.embedded-iframe h1, body.embedded-iframe h2, body.embedded-iframe h3,
body.embedded-iframe h4, body.embedded-iframe p,
body.embedded-iframe span, body.embedded-iframe a {
  font-family: "Basis Grotesque Pro", "Helvetica Neue", system-ui, sans-serif !important;
  letter-spacing: -0.011em;
}
```

And the square + token setup changes to:

```css
body.embedded-iframe {
  --white: #fffffc;
  --ink:   #1c1b19;
  --muted: #6b655c;
  --orange:#fd683e;
  --yellow:#eaf261;
  --sage:  #b5c1ab;
  --radius: 5px;
  --error: #b3261e;
  background: var(--white) !important;
  color: var(--ink) !important;
}
/* 5px radius on controls (replaces the border-radius:0 reset) */
body.embedded-iframe .form-control,
body.embedded-iframe .btn,
body.embedded-iframe .btn-primary,
body.embedded-iframe .donation-amount-label,
body.embedded-iframe .donation-recurring-label,
body.embedded-iframe .round-tab,
body.embedded-iframe #card-element,
body.embedded-iframe .StripeElement {
  border-radius: 5px !important;
}
```

The dark-theme block (everything scoped under `body.embedded-iframe:has(.multipage)`)
is **deleted**; the forms share the single light treatment above. Re-run the
verification checklist in the HTML file after applying.

Whether the §7 rewrite has been applied on the Solidarity Tech side is not tracked
in this repo; check the live forms.

---

## 8. Layout

The [approved wireframes](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15094)
set geometry and block order. Use their measurements, not their grayscale colors
or placeholder font. See [the block map and page order](./full-site.md#block-order).

### Geometry

`layout.css` owns the responsive geometry. `Container.astro` is the only source of
the page max width and horizontal inset. `Section.astro` sets block spacing,
surface, and `data-block`, and wraps content in `Container` unless it bleeds.

| Item | Wireframe at 1440 | Token |
| --- | --- | --- |
| Frame | 1440 | `--page-max: 90rem` |
| Side margin | 80 | `--page-margin`: 1.5rem, then 2.5rem from `md`, 5rem from `xl` |
| Content width | 1280 | result of the two rows above |
| Grid | 12 columns of 88.33, gutter 20 | `--grid-gutter: 1.25rem` |
| Card gap | 40 (resource cards, news cards, image pairs) | `--card-gap: 2.5rem` |
| Section padding | 80 top and bottom | `--section-pad`: 3rem, then 5rem from `lg` |
| Loose padding | 120 (headline, secondary hero) | `--section-pad-loose`: 4rem, then 7.5rem from `lg` |
| Tight padding | 40 (carousels, image + text, article body) | `--section-pad-tight`: 1.5rem, then 2.5rem from `lg` |
| Timely line, marquees | 54 high | `--bar-h: 3.375rem`, applied as min-height |
| Navigation bar | 80 high, logo at x40, links end at x1400 | `--nav-h: 5rem`; `--nav-inset`: 1.5rem, then 2.5rem from `md` |
| Footer | content inset 40 | uses `--nav-inset` |
| Full-bleed hero | 627 high | `--hero-h: 39.1875rem`, min-height from `xl` |
| Full-bleed image | 600 high | `--bleed-h`: 22.5rem, then 30rem from `sm`, 37.5rem from `lg` |
| Email signup, footer | 419 and 425 high | result of content, not enforced |

### Grid spans

`Grid.astro` starts as one column and switches to 12 columns at `md`.
Use the classes in `lib/layout.ts` rather than handwritten column spans.
`signup` and `thirds` remain stacked until `lg`.

| `spans` key | Wireframe name | Columns | Pixels at 1440 | Used by |
| --- | --- | --- | --- | --- |
| `lockup` | 4-8 | 1 to 3, 5 to 12 | 305 / 847 (body starts at x513) | `Lockup48` |
| `hero` | 8-4 | 1 to 8, 9 to 12 | 847 / 413 | `PageHero` |
| `heroAside` | 8-1-3 | 1 to 8, 10 to 12 | 847 / 305 (the button hugs its label) | `PageHero` with `aside` slot |
| `signup` | 6-1-5 | 1 to 6, 8 to 12, from `lg` | 630 / 522 | `FormEmbed` |
| `headline` | 1-10-1 | 2 to 11 | 1064 at x188 | `HeadlineSection`, `Testimonials` |
| `header` | section header | 1 to 7, 8 to 12 | 738 / 522 | `SectionHeader` |
| `halves` | 6-6 | 1 to 6, 7 to 12 | 630 / 630 | `HighlightBlock` (image has `ps-5`, so 610) |
| `thirds` | 3-up | 4, 4, 4, from `lg` | 413 each | photo cards, surface cards, hub cards |

Full-bleed hero columns are equal; article hero columns use 818:622. Resource,
press, and news rows are single-column below `md`, two-up at `md`, and three-up
at `xl`. At 1440px those cards are 400px wide and at least 110px, 240px, and
520px high, respectively. Donate cards use a 60px split gap and a 300px minimum
height. Image + text uses a 197px square and a 40px gap. Carousel tracks are
full-bleed, with a 20px gap and 400px square photo cards or 267 × 200px logo cards.

### Type roles

| Wireframe | Where | Utility (size at 1440) |
| --- | --- | --- |
| 68 bold | hero and secondary hero titles; highlight heading | `ty-h1` (70) |
| 58 bold | article title | `ty-h2` (55) |
| 48 to 50 bold | headline block heading; image + text heading | `ty-h2` (55) |
| 38 bold | larger-text statements; section header headings; signup heading; lockup heading when `headingSize` is `h2` | `ty-statement` (38, new) |
| 32 bold or medium | card titles, donate card titles; lockup heading when `headingSize` is `h3` | `ty-h3` (30) |
| 32 regular, 28 | headline block support; testimonial quote | `ty-h3 font-normal` |
| 22 | intros, hero subcopy, card body, image + text body, press card title and outlet | `ty-lead` (22) |
| 18 | body copy, link and button labels, nav links, footer column links | `ty-body` (18) |
| 16 | captions, dates, footer legal row | `ty-caption` (15) |
| 14 | eyebrows, footer column headings | `ty-eyebrow` (14) |

The marquee uses `ty-marquee`, with 40px gaps including the loop seam and a
constant 40px/s speed. Each sequence fills at least 2560px; reduced motion
wraps the original items and hides all copies. The timely line keeps `text-xs sm:text-sm`.
`ty-display` remains defined but has no caller.
