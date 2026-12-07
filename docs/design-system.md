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

Design source: Figma — Rebuild Splash
([palette](https://www.figma.com/design/LC4ZJUQYVgnoGltxEuElHN/Rebuild-Splash?node-id=34-167),
[typography](https://www.figma.com/design/LC4ZJUQYVgnoGltxEuElHN/Rebuild-Splash?node-id=34-146),
[splash](https://www.figma.com/design/LC4ZJUQYVgnoGltxEuElHN/Rebuild-Splash?node-id=34-174)).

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
| `--palette-paper` | `#fffffc` | Light background and inverse text |
| `--palette-ink` | `#1c1b19` | Text and dark backgrounds |
| `--palette-stone` | `#6b655c` | Muted base text |
| `--palette-yellow` | `#eaf261` | Brand surface and highlights |
| `--palette-sage` | `#b5c1ab` | Soft surface |
| `--palette-orange` | `#fd683e` | Strong/alert surfaces and actions |
| `--palette-sky` | `#dbf1fe` | Insurance document accent |
| `--palette-rule` | `#d9d9d9` | Document icon rules |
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
| `--color-highlight` / `--color-highlight-fg` | `--highlight-bg` / `--highlight-fg` |
| `--color-scrim` / `--color-veil` | `--scrim` / `--veil` |

Root values are shared across all surfaces:

| Variable | Value |
| --- | --- |
| `--action-bg` / `--action-fg` | orange / paper |
| `--action-alt-bg` / `--action-alt-fg` | ink / paper |
| `--highlight-bg` / `--highlight-fg` | yellow / ink |
| `--link` | orange |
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

Keep the eight existing `ty-*` utility names (components already consume them);
repoint them to the new fonts and sizes. Sizes use `clamp()` so one token is
responsive without `lg:` variants.

| Utility | Family | Size (clamp min → max) | Line-height | Notes |
| --- | --- | --- | --- | --- |
| `ty-display` | Instrument Serif | `clamp(2.5rem, 6vw + 1rem, 5.625rem)` (40 → 90px) | 1.02 | Hero headline |
| `ty-h1` | Instrument Serif | `clamp(2rem, 4vw + 1rem, 4.375rem)` (32 → 70px) | 1.05 | Major section headline |
| `ty-h2` | Instrument Serif | `clamp(1.75rem, 3vw + 1rem, 3.4375rem)` (28 → 55px) | 1.1 | Section heading |
| `ty-h3` | Basis Grotesque Pro **Bold** | `clamp(1.375rem, 1.5vw + 0.75rem, 1.875rem)` (22 → 30px) | 1.15 | Card / sub titles — **sans, not serif** |
| `ty-lead` | Basis Grotesque Pro | `clamp(1.125rem, 1vw + 0.5rem, 1.375rem)` (18 → 22px) | 1.36 | Intro / lead paragraph |
| `ty-body` | Basis Grotesque Pro | `1.125rem` (18px) | 1.55 | Default body |
| `ty-eyebrow` | Basis Grotesque Mono Pro Bold | `0.875rem` (14px) | 1.4 | UPPERCASE label, `letter-spacing: 0.04em` |
| `ty-caption` | Basis Grotesque Pro | `0.9375rem` (15px) | 1.45 | Meta / caption (Pro, not mono — see font constraint) |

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
<h1 class="ty-display">When things fall apart, we come <em>together.</em></h1>
```

`em` inside a serif heading inherits Instrument Serif and renders italic; do not add
a color class.

---

## 5. CSS files and token block

| File (`apps/web/src/styles/`) | Owns |
| --- | --- |
| `global.css` | Tailwind and stylesheet imports; body/hidden rules; `v2-container` and `v2-prose` |
| `tokens.css` | Palette primitives (only source stylesheet with hex), aliases, radius, fonts, footer notch |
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
  --color-highlight: var(--highlight-bg);
  --color-highlight-fg: var(--highlight-fg);
  --color-scrim: var(--scrim);
  --color-veil: var(--veil);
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
| `Hero.astro` | `brand`; caption `bg-veil`; dot `aria-current:bg-fg` |
| `PageHero.astro` | `brand` |
| `Marquee.astro` | `inverse`; label `bg-highlight text-highlight-fg` |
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
| `Button.astro` | `primary`: `bg-action text-action-fg`; `outline`: `border-fg text-fg hover:bg-action-alt hover:text-action-alt-fg`; `secondary`: `bg-action-alt text-action-alt-fg` |

---

## 6. Components

Page blocks compose canonical primitives without ad hoc color choices.

### Button

`rounded-[var(--radius)]`, Basis Grotesque Pro Bold. Sizes remain `sm`, `base`,
and `lg`. Exactly one action: a link or a Fundraise Up checkout button.

| Variant | Fill | Border | Text |
| --- | --- | --- | --- |
| `primary` | `--action-bg` | none | `--action-fg` |
| `outline` | transparent; hover `--action-alt-bg` | `--surface-fg` | `--surface-fg`; hover `--action-alt-fg` |
| `secondary` | `--action-alt-bg` | none | `--action-alt-fg` |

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
  Language switch and Donate behavior remain unchanged.
- **Footer** uses `strong`, `border-line`, and `shape-notch`. Link columns, legal
  disclosure, locale switch and Studio Edit link retain their behavior.

### Guide section and card

`GroupedCardGrid.astro` groups guides in order Disaster Tipsheets → FEMA &
Government → For Survivors → Insurance. Each guide uses a `CompactCard` anchor
to its PDF, a Document icon and bold body title. No separate Download link.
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

### Decorative patterns

Section bands are named surfaces. The existing footer polygon is stored as
`--shape-notch` in `tokens.css`, applied by `.shape-notch` in `surfaces.css`.
Components do not declare clip paths or inline color/background styles. Raster
textures, if used, remain assets applied through semantic fills.

---

## 7. Solidarity Tech form parity

The two ST forms (`act.rebuild.us/founding-member/embed`, `/join-form/embed`) are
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
   black-bordered white inputs, orange `#FD683E` primary/focus. **Remove** the dark
   `:has(.multipage)` founding-form treatment entirely (the new splash renders the
   donation stepper on a light surface).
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
is **deleted**; both forms share the single light treatment above. Re-run the
verification checklist in the HTML file after applying.

Whether the §7 rewrite has been applied on the Solidarity Tech side is not tracked
in this repo; check the live forms.

---

## 8. Full-site layout blocks (V2)

The V2 Figma file adds a set of grid-based layout blocks (heroes, lockups, 3-up
and 4-up card rows, marquees, a carousel, and News Article, Partner, and
Membership Hub cards) and page wireframes built from them. They are grayscale
structure only. Build each block as a composition of the primitives in §6, using
the tokens in §2–§4; do not copy the wireframes' grays, placeholder font, or
square corners.

The block list, Figma node IDs, and the existing component each block should
start from are in [`full-site.md`](./full-site.md#layout-blocks). When a block
ships, document it in §6.
