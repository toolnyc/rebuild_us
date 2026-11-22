# Full site build (V2)

Working brief for the current development phase. The splash site (Phase 1) is
live; this phase builds the full site described by the V2 sitemap and wireframes.
The decision record is [ADR-0012](./adr/0012-static-full-site.md).

- **Launch:** week of 2026-12-02.
- **Scope:** new pages laid out per the V2 wireframes, styled with the existing
  design system ([`design-system.md`](./design-system.md)). Fully static, same
  stack as today. No login, backend, or database.
- **Status of this doc:** written 2026-11-18 from the Figma file as it stood that
  day. Figma is the source of truth for layout; re-fetch a node before building it.

## Design sources

Figma file: Rebuild - V2 (`EmtlSAPCMoFBiEl5noWHWZ`).

| What | Node | Link |
| --- | --- | --- |
| Sitemap | `8:1769` | <https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=8-1769> |
| Components (layout blocks) | `8:1818` | <https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=8-1818> |
| Wireframes (pages) | `8:2234` | <https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=8-2234> |

The wireframes are grayscale and set in a placeholder sans. They define page
structure, block order, and draft copy only. Color, type, radius, buttons, and
decorative patterns come from `design-system.md`, not from the wireframes.

## Sitemap

From the sitemap frame (`8:1770`):

- **Homepage**
- **Rebuild Ready Network**
- **Get Help** (nav dropdown, no landing page): Resources, Membership Hub
- **Get Involved** (nav dropdown): Membership, Volunteer, Chapters & Partnerships, Donate
- **Newsroom**: Blog, Social Feed, Press
- **Footer links**: Privacy Policy, Terms & Conditions, Donor Policy & Disclosures,
  Accessibility, Merch Store

Navigation as drawn in the wireframes:

- **Nav bar:** "Rebuild" wordmark at left; Rebuild Ready Network, Get Help,
  Get Involved, Newsroom at right; a filled "Donate" button.
- **Footer:** dark band. Wordmark and social icons (Instagram, Facebook, X) at
  left. Link columns: *About Us* (Home, Rebuild Ready Network, Resources,
  Newsroom), *Get Involved* (Membership, Volunteer, Chapters & Partnerships,
  Donate), *For Members* (Membership Hub). Legal row: Privacy Policy, Terms &
  Conditions, Donor Policy & Disclosures, Accessibility, then a legal-entity
  paragraph and copyright line (both still placeholder copy).

## Pages

Routes below are **accepted for implementation**. Existing routes keep their
URLs; any later route change requires a redirect and a documentation update.

| # | Page | Wireframe node | Route | State today |
| --- | --- | --- | --- | --- |
| 01 | Home | `8:2235` | `/` | Splash page lives here; to be replaced |
| 02 | The Rebuild Ready Network | `8:2248` | `/network` | New |
| 03 | Resources | `8:2286` | `/resources` | Exists; restyle to wireframe |
| 04 | Membership Hub | `8:2325` | `/membership-hub` | New |
| 05 | Get Involved | `8:2368` | `/get-involved` | New |
| 06 | Newsroom | `8:2334` | `/newsroom` | New; frame is flagged "TO BE UPDATED" |
| 07 | News Archive | `8:2464` | `/newsroom/archive` | New |
| 07.1 | News Story | `8:2500` | `/newsroom/<slug>` | New |
| 8 | Privacy Policy | `8:2387` | `/privacy` | Exists; move to utility-page layout |
| 9 | Terms of Use | `8:2408` | `/terms` | New |
| 10 | Donor Policy & Disclosures | `8:2433` | `/donor-policy` | New |
| 11 | Accessibility Statement | `8:2453` | `/accessibility` | New |

Archive pages 2+ use `/newsroom/archive/page/<n>` and
`/es/newsroom/archive/page/<n>`; there is no duplicate `/page/1` route. See the
static route contract in `v2-standardization-diff.md` §6.1.

Unchanged: `/share/<slug>` (ADR-0011), `/404`, `/sitemap.xml`, `robots.txt`.

### Block order per page

Every page starts with the announcement bar and nav bar and ends with an Email
Signup block and the footer. Those four are omitted below.

- **Home:** Full-bleed Hero (6-6) → Currently Watching marquee → Headline with
  larger text block → 3-Up Photo Cards → Fundraising (6-6) → Resources Block →
  Full-bleed image → 3-Up Block.
- **Rebuild Ready Network:** Full-bleed image → Tagline marquee → Lockup (4-8)
  intro → Full-bleed image → 3-column stat lockup → Headline → Lockup (4-8)
  "Our Partners" → Partners list (Partner Cards grouped by category) → Lockup
  (4-8) "Join our network" → Full-bleed image.
- **Resources:** Secondary Page Hero → Tagline marquee → Resources Block (four
  guide sections of Resources Cards) → Full-bleed image.
- **Membership Hub:** Secondary Page Hero → Tagline marquee → three Membership
  Hub Cards (chapter membership, email preferences, recurring donations) →
  Full-bleed image.
- **Get Involved:** Full-bleed image → Tagline marquee → Secondary Page Hero →
  4-Up Photo Cards (Membership, Volunteer, Chapters & Partnerships, Donate) →
  then one Lockup (4-8) per topic, each followed by its own Email Signup,
  carousel, or image: Membership, Volunteer, Chapters & Partnerships (with a
  "Selected Partners" scrolling photo carousel), Donate.
- **Newsroom:** Secondary Page Hero → Tagline marquee → three rows of News
  Article Cards ("The Latest from Rebuild", "From Our Social Feed", "Press") →
  Full-bleed image.
- **News Archive:** Secondary Page Hero → Tagline marquee → paginated grid of
  News Article Cards (nine per page) with a "Back to the Newsroom" button →
  Full-bleed image.
- **News Story:** Full-bleed image → Currently Watching marquee → story header
  (title, category tag, date, byline) → rich body (headings, paragraphs, inline
  images, share links).
- **Utility pages** (Privacy, Terms, Donor Policy, Accessibility): Secondary
  Page Hero → Tagline marquee → stack of Utility Text Blocks (4-8: section title
  left, body right) → Lockup (4-8) "Contact Us" with a button → Full-bleed image.

## Layout blocks

The Figma "components" section is a set of grid-based layout blocks. See
[`v2-standardization-diff.md`](./v2-standardization-diff.md) and
[ADR-0013](./adr/0013-typed-page-schemas-over-block-builder.md) for how these 28
blocks consolidate into ~15 parameterized Astro components and typed Sanity
schemas.

| Figma block | Node | Existing code to start from |
| --- | --- | --- |
| navigation bar | `8:1819` | `components/Nav.astro` (needs new structure: left wordmark, dropdowns, Donate) |
| scrolling marquee (announcement bar and tagline band) | `8:2149` | `components/sections/Announcement.astro` covers the announcement line and is wired to `siteSettings` fields, but no page renders it today. Tagline band is new |
| currently watching marquee | `8:1829` | New |
| footer | `8:2083` | `components/sections/Footer.astro` (needs link columns and legal row) |
| Button | `8:2168` | `components/Button.astro` |
| 2x Column (6-6) - Full-bleed Hero | `8:1838` | `components/sections/Hero.astro` is the closest |
| 1x Column (8-4) - Secondary Page Hero | `8:2123` | Inline hero in `pages/resources.astro`; extract |
| 1x Column (12) - Full-bleed img | `8:2120` | New |
| 2x Column (4-8) Lockup | `8:1858` | New |
| 2x Column (4-8) Lockup - Stacked Small | `8:2182` | New; not used in any wireframe yet |
| 2x Column (4-8) Lockup - Utility Pages | `8:2056` | New |
| 2x Column (4-8) - Utility Text Block | `8:2062` | `pages/privacy.astro` renders the same content as one rich-text column |
| 3x Column (4-4-4) Lockup | `8:2067` | `components/sections/Stats.astro` is the closest |
| 1x Column (1-10-1) - Headline | `8:2077` | `components/sections/About.astro` is the closest |
| 1x Column (1-10-1) - Headline Larger Text Block | `8:2080` | Same |
| 3-Up Block | `8:1865` | New |
| 3-Up Block - Photo Cards | `8:1885` | New |
| 4-Up Block - Photo Cards | `8:1908` | New |
| 3-Up Block - Scrolling Photo Carousel | `8:1937` | New |
| 2-Column (6-6) - What We Stand For | `8:1963` | New; not used in any wireframe yet |
| 2-Column (6-6) - Fundraising | `8:2015` | New |
| 2x Column (6-1-5) - Email Signup | `8:2126` | `components/sections/GetInvolved.astro` (Solidarity Tech iframe embed) |
| Resources Block / Resources Card | `8:2193` / `8:2141` | `components/sections/WrittenGuides.astro` already renders this card grid |
| 3x Column (4-4-4) - Membership Hub / Membership Hub Card | `8:2153` / `8:2160` | New |
| News Article Card | `8:2170` | New |
| Partner Card | `8:2226` | New |

## Constraints that carry over

- **Static only** (ADR-0012). Forms stay Solidarity Tech embeds; payments stay
  Fundraise Up. Membership Hub cards are links to those systems.
- **Design system** (ADR-0004, `design-system.md`). Tokens, `ty-*` type scale,
  5px radius, and the Button variants are unchanged.
- **Canonical origin** is `https://www.rebuild.us` (ADR-0010). Every public route
  needs canonical/hreflang metadata, sitemap handling, and page-appropriate
  JSON-LD, enforced by built-output checks (`v2-standardization-diff.md` §6.3–6.4).
- **UTM pass-through** (ADR-0009) works for any page that uses `BaseLayout.astro`
  and marks Solidarity Tech iframes with `data-st-embed`.
- **Spanish** (ADR-0008, amended by ADR-0014). Every public page has an `/es/`
  twin fed by `*Es` fields, with universal English fallback for missing or empty
  translations, including guides/videos. Extend route and fallback tests.
- **Schema changes** need a Studio redeploy (see `AGENTS.md`).

## Sanity content today

Production holds `siteSettings`, the `splashPage`, `privacyPage`, and
`resourcesPage` singletons, 16 guides, 3 videos, and 7 share pages. It also holds
five placeholder singletons from the earlier information architecture, all with
`visible: false` and only a title: `aboutPage`, `newsPage`, `contactPage`,
`caseStudiesPage`, `memberPortalPage`. Retire these through the backup, cutover,
and cleanup sequence in `v2-standardization-diff.md` §5.3 rather than deciding
ad hoc during page implementation.

New content the wireframes imply, not yet modeled: partners (logo, name, state,
category), news articles (title, category tag, date, byline, hero image, rich
body), the "currently watching" list, three more utility pages, and page copy for
Home, Network, Get Involved, Membership Hub, and Newsroom. Record each modeling
decision as an ADR.

## Remaining external questions

Technical implementation decisions are settled in
[`v2-standardization-diff.md`](./v2-standardization-diff.md). Track the remaining
content/design questions in Notion with an owner, needed-by date, status, and
final decision; do not leave them as implicit engineering choices.

1. **Founding-member flow placement.** Determine where the ADR-0005
   capture-then-pay form appears in V2. Global Donate buttons already have a
   defined direct-checkout behavior.
2. **Solidarity Tech form URLs.** Confirm which embed backs each Membership,
   Volunteer, and optional Donate form, or whether that block becomes an
   ordinary link/popup. The default Email Signup uses `getInvolvedFormSrc`.
3. **Newsroom final design.** The frame remains "TO BE UPDATED"; curated Latest,
   Social, and Press documents are nevertheless the settled static content model.
4. **Membership Hub link targets.** Supply the exact external Solidarity Tech and
   Fundraise Up URLs for the three cards.
5. **Footer legal copy and organization name.** Replace bracketed placeholders
   with counsel-approved copy and confirm the final social links.
6. **Terms naming.** Confirm "Terms & Conditions" versus "Terms of Use" before
   content entry; navigation labels and page titles are separately editable.
7. **Partner category labels.** Confirm final category copy before optionally
   locking the initial string field to a Sanity options list.
8. **Photography.** Replace every wireframe placeholder and supply meaningful
   alt text or an explicit decorative-image decision.
9. **Merch Store (optional).** It stays omitted unless a launch URL is supplied.
