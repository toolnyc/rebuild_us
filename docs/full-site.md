# Full site build (V2)

Working brief for the current development phase. The splash site (Phase 1) is
live; this phase builds the full site described by the V2 sitemap and wireframes.
The decision record is [ADR-0012](./adr/0012-static-full-site.md).

- **Launch:** week of 2026-12-02.
- **Scope:** new pages laid out per the V2 wireframes, styled with the existing
  design system ([`design-system.md`](./design-system.md)). Fully static, same
  stack as today. No login, backend, or database.
- **Status:** updated 2026-12-07 to the approved wireframes and shared layout.

## Design sources

Figma file: Rebuild - V2 (`EmtlSAPCMoFBiEl5noWHWZ`).

| What | Node | Link |
| --- | --- | --- |
| Approved wireframes | `49:15094` | [Rebuild V2 wireframes](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15094) |

The wireframes are grayscale and set in a placeholder sans. They define page
structure, block order, and draft copy only. Color, type, radius, buttons, and
decorative patterns come from `design-system.md`, not from the wireframes.

## Sitemap

Routes in this implementation (Spec 3 adds the remaining pages):

- **Homepage**
- **Get Help** (nav dropdown, no landing page): Resources, Membership Hub
- **Get Involved** (nav dropdown): Membership, Volunteer, Donate
- **Newsroom**: Blog, Press
- **Footer links**: Privacy Policy, Terms & Conditions, Donor Policy & Disclosures,
  Accessibility, Merch Store

Navigation as drawn in the wireframes:

- **Nav bar:** "Rebuild" wordmark at left; Get Help,
  Get Involved, Newsroom at right; a filled "Donate" button.
- **Footer:** dark band. Wordmark and social icons (Instagram, Facebook, X) at
  left. Link columns: *About Us* (Home, Resources,
  Newsroom), *Get Involved* (Membership, Volunteer,
  Donate), *For Members* (Membership Hub). Legal row: Privacy Policy, Terms &
  Conditions, Donor Policy & Disclosures, Accessibility, then a legal-entity
  paragraph and copyright line (both still placeholder copy).

## Pages

Routes below are **accepted for implementation**. Existing routes keep their
URLs; any later route change requires a redirect and a documentation update.

| # | Page | Wireframe node | Route | Implementation |
| --- | --- | --- | --- | --- |
| 01 | Home | `49:15095` | `/` | Home template, with splash fallback |
| 02 | Resources | `49:15113` | `/resources` | Resources template |
| 03 | Membership Hub | `49:15152` | `/membership-hub` | V2 template |
| 04 | Get Involved | `49:15197` | `/get-involved` | V2 template |
| 05 | Newsroom | `49:15161` | `/newsroom` | Newsroom template |
| 06 | News Archive | `49:15383` | `/newsroom/archive` | V2 template |
| 06.1 | News Story | `49:15419` | `/newsroom/<slug>` | V2 template |
| 09 | Privacy Policy | `49:15284` | `/privacy` | Utility template, with legacy privacy fallback |
| 11 | Terms of Use | `49:15327` | `/terms` | V2 template |
| 12 | Donor Policy & Disclosures | `49:15352` | `/donor-policy` | V2 template |
| 13 | Accessibility Statement | `49:15372` | `/accessibility` | V2 template |

Archive pages 2+ use `/newsroom/archive/page/<n>` and
`/es/newsroom/archive/page/<n>`; there is no duplicate `/page/1` route. See the
static route contract in `v2-standardization-diff.md` §6.1.

Unchanged: `/share/<slug>` (ADR-0011), `/404`, `/sitemap.xml`, `robots.txt`.

### Block order per page

Every page starts with `timely-line`, `nav` and ends with `email-signup`,
`footer`. The intervening blocks in the fixture build are below. The shared
announcement and forms are omitted when their content is unavailable. Splash
fallbacks still render on Home before the V2 documents are published.

| Route (wireframe node) | Blocks between `nav` and the final `email-signup` |
| --- | --- |
| `/` (`49:15095`) | `hero`, `watching-marquee`, `headline`, `photo-carousel`, `photo-cards`, `marquee`, `highlight`, `marquee`, `headline`, `card-block`, `marquee`, `resources`, `full-bleed` |
| `/resources` (`49:15113`) | `secondary-hero`, `marquee`, `resources`, `video-library`, `full-bleed` |
| `/membership-hub` (`49:15152`) | `secondary-hero`, `marquee`, `hub-cards`, `full-bleed` |
| `/get-involved` (`49:15197`) | `full-bleed`, `marquee`, `secondary-hero`, `photo-cards`, `marquee`, `lockup`, `email-signup`, `marquee`, `lockup`, `email-signup`, `marquee`, `lockup`, `full-bleed` |
| `/newsroom` (`49:15161`) | `secondary-hero`, `marquee`, `news-grid`, `press-grid`, `full-bleed` |
| `/newsroom/archive` (`49:15383`) | `secondary-hero`, `marquee`, `news-grid`, `full-bleed` |
| `/newsroom/story-1` (`49:15419`) | `article-hero`, `watching-marquee`, `article-body` |
| `/privacy`, `/terms`, `/donor-policy`, `/accessibility` (`49:15284`, `49:15327`, `49:15352`, `49:15372`) | `secondary-hero`, `marquee`, `prose`, `lockup`, `full-bleed` |

The video library is not in the wireframe. It stays by decision and only renders
when there are videos. Archive page 2+ and all story slugs use the same block
order as their representative routes. The Spanish routes use the same templates.

## Layout blocks

The IDs below are examples from the approved section. Components live under
`apps/web/src/components/sections/` unless noted. The logo carousel, image + text,
testimonials, and donate cards are reusable blocks for pages that will be wired in
Spec 3. Only top-level blocks have `data-block`; utility prose can include compact
lockup rows, and archive pagination lives inside the news grid.

| `data-block` | Component | Layout at 1440 | Pad | Example node |
| --- | --- | --- | --- | --- |
| `timely-line` | `Announcement` | `--bar-h`, centred | `false` | [`49:15101`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15101) |
| `nav` | `../Nav` | `--nav-h`, `inset="nav"` | `false` | [`49:15096`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15096) |
| `hero` | `Hero` | full-bleed 720 / 720, `--hero-h` | `false` | [`49:15098`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15098) |
| `watching-marquee`, `marquee` | `Marquee` (with and without `label`) | `--bar-h` | `false` | [`49:15097`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15097), [`49:15106`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15106) |
| `headline` | `HeadlineSection` | `headline` | `loose` | [`49:15102`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15102), [`49:15112`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15112) |
| `photo-carousel` | `PhotoCarousel variant="photo"` | full-bleed track | `tight` | [`49:15109`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15109) |
| `logo-carousel` | `PhotoCarousel variant="logo"` | `header`, then track | `tight` | [`49:15240`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15240) |
| `photo-cards` | `CardGridSection variant="photo"` | `header`, `thirds`, 180 high | `default` | [`49:15103`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15103) |
| `card-block` | `CardGridSection variant="surface"` | `header`, `thirds`, 300 high | `default` | [`49:15105`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15105) |
| `highlight` | `HighlightBlock` (new) | `halves`, image 3:4 | `default` | [`49:15110`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15110) |
| `resources`, `news-grid`, `press-grid`, `hub-cards` | `GroupedCardGrid` | card rows (press: 240 high; hub: `thirds`, 200 high) | `default` | [`49:15116`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15116), [`49:15167`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15167), [`49:15181`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15181), [`49:15158`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15158) |
| `video-library` | `VideoLibrary` | unchanged inside `Container` | `default` | Not in Figma |
| `full-bleed` | `FullBleedImage` | `--bleed-h` | `false` | [`49:15111`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15111) |
| `secondary-hero` | `PageHero` | `hero`, or `heroAside` when the `aside` slot is filled | `loose` | [`49:15147`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15147), [`49:15291`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15291) |
| `article-hero` | `ArticleHero` (new) | full-bleed 818 / 622 | `false` | [`49:15459`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15459) |
| `article-body`, `prose` | `ProseSection` (new) | `Container`, `v2-prose` | `tight`, `default` | [`49:15424`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15424), [`49:15292`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15292) |
| `lockup` | `Lockup48` | `lockup` | `default` | [`49:15205`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15205) |
| `image-text` | `ImageText` (new) | 197 image, gap 40 | `tight` | [`49:15230`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15230) |
| `testimonials` | `Testimonials` (new) | `headline`, image 300 square, arrows | `default` | [`49:15235`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15235) |
| `donate-cards` | `DonateCards` (new) | `header`, two columns | `default` | [`49:15257`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15257) |
| `email-signup` | `FormEmbed` | `signup` | `default` | [`49:15099`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15099) |
| `footer` | `Footer` | `inset="nav"` | `false` | [`49:15100`](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15100) |

See [Layout](./design-system.md#8-layout) for geometry and typography and
[ADR-0013](./adr/0013-typed-page-schemas-over-block-builder.md) for the static
templates and typed Sanity schemas.

## Constraints that carry over

- **Static only** (ADR-0012). Forms stay Solidarity Tech embeds; payments stay
  Fundraise Up. Membership Hub cards are links to those systems.
- **Design system** (ADR-0004, `design-system.md`). Brand palette, fonts, and
  5px radius are unchanged. The design system defines the layout tokens and
  `ty-statement`. Colors use named surfaces and semantic tokens. Button variants are `primary`, `outline`, `secondary`.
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

V2 content models add partners for the logo carousel (logo, name, location,
category), news articles (title, category tag, date, byline, hero image, rich
body), the "currently watching" list, three more utility pages, and page copy for
Home, Get Involved, Membership Hub, and Newsroom. Record each modeling
decision as an ADR.

## Remaining external questions

Technical implementation decisions are settled in
[`v2-standardization-diff.md`](./v2-standardization-diff.md). Track the remaining
content/design questions in Notion with an owner, needed-by date, status, and
final decision; do not leave them as implicit engineering choices.

1. **Founding-member flow placement.** Determine where the ADR-0005
   capture-then-pay form appears in V2. Global Donate buttons already have a
   defined direct-checkout behavior.
2. **Solidarity Tech form URLs.** Confirm which embed backs each Membership
   and Volunteer form. Donate is a direct checkout CTA, not an embed. The
   default Email Signup uses `getInvolvedFormSrc`.
3. **Membership Hub link targets.** Supply the exact external Solidarity Tech and
   Fundraise Up URLs for the three cards.
4. **Footer legal copy and organization name.** Replace bracketed placeholders
   with counsel-approved copy and confirm the final social links.
5. **Terms naming.** Confirm "Terms & Conditions" versus "Terms of Use" before
   content entry; navigation labels and page titles are separately editable.
6. **Partner category labels.** Confirm final category copy before optionally
   locking the initial string field to a Sanity options list.
7. **Photography.** Replace every wireframe placeholder and supply meaningful
   alt text or an explicit decorative-image decision.
8. **Merch Store (optional).** It stays omitted unless a launch URL is supplied.
