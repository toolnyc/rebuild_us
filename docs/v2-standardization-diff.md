# V2 Component Standardization & Schema Diff

- **Implementation status (2026-11-22):** Ready for component, schema, routing,
  and test implementation. Production content migration is gated on the backup
  and dry-run checks in §5.3; final visual styling and external content remain
  gated per §7. Pending questions must be tracked in Notion rather than treated
  as implicit engineering decisions.

Internal engineering specification comparing the V2 Figma wireframes and
component library (`EmtlSAPCMoFBiEl5noWHWZ`, audited 2026-11-20 ahead of the
2026-11-23 visual design handoff) against the live Astro/Sanity codebase,
`CONTEXT.md`, `docs/design-system.md`, and ADRs 0001–0013.

- **Sitemap (`8:1769`):** <https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=8-1769>
- **Components (`8:1818`):** <https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=8-1818>
- **Wireframes (`8:2234`):** <https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=8-2234>

---

## 1. Baseline Precedence Rules

When V2 wireframes and the shipped codebase disagree, apply these rules:

1. **Information architecture & page block order:** V2 Figma (`8:1769`, `8:2234`)
   governs nav/footer hierarchy and section sequence. The accepted URL contract
   in §6.1 governs routes; later route changes need a decision and redirects.
2. **Visual tokens & typography:** `docs/design-system.md` (ADR-0004, ADR-0012)
   governs palette, `ty-*` scale, and `--radius: 5px`. Discard Figma wireframe
   grays (`#e0e0e0`, `#e5e5e5`, `#595959`), placeholder `Inter`, and `4px`
   radius drift.
3. **Shipped ADR capabilities:** Static build (ADR-0012), Solidarity Tech
   iframes + UTM forwarding (ADR-0009), Fundraise Up checkout handoff (ADR-0005),
   Spanish `/es/` route pairs + universal fallback (ADR-0008 / ADR-0014), `resourceGuide` /
   `resourceVideo` split (ADR-0003), and the `Logo.astro` lockup (`CONTEXT.md`)
   persist by default unless explicitly superseded in the Nov 23 visual comps.
4. **Componentization boundary:** Consolidate layout blocks into parameterized
   Astro components; keep Sanity schemas as typed per-page singletons + domain
   collections rather than a polymorphic block builder ([ADR-0013](./adr/0013-typed-page-schemas-over-block-builder.md)).

---

## 2. Executive Summary of Consolidation

- **Figma `8:1818` inventory:** 27 symbols + 1 un-symbolized frame (`8:1980`) + 4
  inline wireframe-only structures (`8:2262`, `8:2488`, `8:2503`, `8:2541`).
- **Live Astro inventory:** 19 components (`8` primitives in `components/`, `11`
  sections in `components/sections/`).
- **Target standardized layer:** **15 reusable section/shell components** + **7
  primitives**, eliminating 13 redundant Figma block variants and retiring 2
  splash-only section components (`sections/Resources.astro`, `sections/WhyJoin.astro`,
  plus merging `FoundingCta.astro` + `GetInvolved.astro`).

```mermaid
flowchart LR
  subgraph Figma["V2 Figma (28 blocks)"]
    FLock["4x 4-8 Lockup variants"]
    FHead["2x 1-10-1 Headline variants"]
    FGrid["3x 3-Up / 4-Up Card blocks"]
    FMarq["2x Marquee + y=0 top bar"]
    FRows["Fundraising + Event frame 8:1980"]
    FCards["3x Bordered compact cards"]
    FForm["Email Signup (native inputs)"]
  end

  subgraph Astro["Standardized Astro Layer"]
    ALock["Lockup48.astro"]
    AHead["HeadlineSection.astro"]
    AGrid["CardGridSection.astro"]
    AAnn["Announcement.astro + Marquee.astro"]
    ARows["ActionRowList.astro"]
    ACard["CompactCard.astro + GroupedCardGrid.astro"]
    AForm["FormEmbed.astro (ST iframe)"]
  end

  FLock --> ALock
  FHead --> AHead
  FGrid --> AGrid
  FMarq --> AAnn
  FRows --> ARows
  FCards --> ACard
  FForm --> AForm
```

---

## 3. Component-by-Component Standardization Map

### 3.1 Shell & Global Chrome

| Target Astro Component | Figma Node(s) | Current Site File(s) | Action & Standardization Notes |
| --- | --- | --- | --- |
| `sections/Announcement.astro` | `8:2149` when placed at `y=0` (`8:2241`, etc.) | `sections/Announcement.astro` + hardcoded `28px bg-accent-sage` strip in pages | **Wire up existing component.** `Announcement.astro` is already backed by `siteSettings` (`showAnnouncement`, `announcementText`, `announcementCtaLabel`, `announcementDestination` + `*Es`), and `index.astro` even animates `[data-announcement]`, but zero pages render it today. Figma misuses `scrolling marquee` (`8:2149`) at `y=0` with static `#595959` centered text. Render `<Announcement />` above `<Nav />` in `BaseLayout` / page shell and remove the hardcoded sage strip. |
| `Nav.astro` | `8:1819` (`navigation bar`) | `Nav.astro`, `Logo.astro` | **Refactor.** Move `Logo.astro` lockup left. Use `/network`, `/resources`, `/membership-hub`, `/newsroom`, and `/get-involved#{membership,volunteer,chapters,donate}` for the nav items. The Get Involved children are same-page anchors, not separate routes. The separate global Donate button opens Fundraise Up with `siteSettings.donateCampaignId`. Preserve `/es/` and locale switching across article slugs, archive page numbers, and fragments. Widen both `Nav.route` and `Footer.route` from their restrictive unions to `string`; update the mobile drawer for dropdown groups. |
| `Marquee.astro` *(new)* | `8:1829` (`currently watching marquee`), `8:2149` (`scrolling marquee` mid-page) | *None* | **Consolidate 2-into-1.** Build one infinite ticker component (`prefers-reduced-motion: reduce` disables scroll). Optional `label?: string` prop renders the pinned left badge (`"Currently watching →"` for `8:1829`, fed by `siteSettings.currentlyWatching[]` on `Home` and `News Story`); omitting `label` renders the repeating phrase band (`8:2149` on secondary pages). |
| `sections/Footer.astro` | `8:2083` (`footer`) | `sections/Footer.astro` | **Refactor.** Expand to V2 3-column nav (*About Us*, *Get Involved*, *For Members*) + social icons + 4 utility page links (`Privacy`, `Terms`, `Donor Policy`, `Accessibility`) + preserved `/es/` switch & Studio `Edit` link + 501(c)(3)/(c)(4) disclosure rich text. Gate surface color (`--color-accent-orange` notched vs `--color-ink`) and copyright entity (`Rebuild` vs `Organizing Resilience`) on Nov 23 comps. |

### 3.2 Primitives

| Target Astro Component | Figma Node(s) | Current Site File(s) | Action & Standardization Notes |
| --- | --- | --- | --- |
| `Button.astro` | `8:2168` (`Button`) + inline CTA boxes | `Button.astro` | **Extend.** Keep `primary`, `outline`, `dark`, `small` variants and `--radius: 5px`. Accept exactly one action: `href` renders `<a>`, while `fundraiseUpCampaignId` renders `<button type="button" data-fundraise-up-campaign={fundraiseUpCampaignId}>`. One shared delegated script calls `FundraiseUp.openCheckout()` with the clicked button's campaign ID; never infer a campaign from another component. |
| `CompactCard.astro` *(new)* | `8:2141` (`Resources Card`), `8:2160` (`Membership Hub Card`), `8:2226` (`Partner Card`) | Inline `<a>` in `sections/WrittenGuides.astro` | **Consolidate 3-into-1.** All three Figma cards share the same horizontal bordered shell (`border border-ink/20 hover:border-ink/50 rounded-[var(--radius)] bg-white p-5 flex items-center gap-5`): leading visual slot (`DocumentIcon`, icon, or `70×70` Partner logo), title (`ty-body font-bold` / `ty-h3`), optional subtitle (Partner location, e.g. `"Texas"`), optional `minHeight` (`200px` for `Membership Hub Card`), and `<a>` vs `<div>` wrapper based on `href`. Fixes Figma's `rounded-[4px]` drift. |
| `NewsArticleCard.astro` *(new)* | `8:2170` (`News Article Card`) | *None* | **New.** Vertical card (`rounded-[var(--radius)] overflow-hidden`): `aspect-[20/13]` cover image, `ty-eyebrow` category pill (`"REPORT"`), `ty-h3` title, formatted `ty-caption` uppercase date. Resolves link automatically: `/newsroom/${slug}` (or `/es/newsroom/${slug}`) when `stream === 'latest'`, or `externalUrl` (`target="_blank" rel="noopener"`) for `social` / `press`. |
| `RichText.astro` + `Highlight.astro` | `8:2516` (`News Story` body), `8:2182` / `8:2397` (`Utility` lists) | `RichText.astro`, `Highlight.astro` | **Extend.** Add `articleRichText` / `utilityRichText` configs for `h2`/`h3`, bullet/numbered lists, and images. Portable Text `image` blocks carry `alt`, `altEs`, optional `caption`/`captionEs`, and Sanity hotspot/crop. An `imagePair` object carries `leftImage` and `rightImage` using that same image shape. Register `components.type.image` and `components.type.imagePair` serializers; pairs collapse to one column on small screens. Keep `Highlight.astro` yellow sweep mark. |
| `Logo.astro`, `DocumentIcon.astro`, `TornEdge.astro`, `SmoothScroll.astro`, `SharePdfPage.astro` | — | Existing primitives | **Keep unchanged.** Apply `TornEdge.astro` to V2 colored bands per Nov 23 visual comps. `SharePdfPage.astro` continues serving `/share/[slug]` (ADR-0011). |

### 3.3 Heroes, Lockups & Content Sections

| Target Astro Component | Figma Node(s) | Current Site File(s) | Action & Standardization Notes |
| --- | --- | --- | --- |
| `sections/Hero.astro` | `8:1838` (`2x Column (6-6) - Full-bleed Hero`) | `sections/Hero.astro` | **Refactor.** Shift from padded `max-w-7xl` `6/7` portrait card to V2's edge-to-edge `6-6` split. Accept `slides[]` for `8:1847` prev/next + pagination dots; hide carousel controls cleanly when only 1 slide is populated. |
| `sections/PageHero.astro` *(extract)* | `8:2123` (`1x Column (8-4) - Secondary Page Hero`), `8:2503` (`News Story` header) | Inline `<section class="bg-accent-yellow">` in `pages/resources.astro` | **Extract & parameterize.** `8-4` grid: left `8` cols hold `ty-display` / `ty-h1` title + optional `ty-lead` subcopy (or `category` pill on `News Story` `8:2503`); right `4` cols hold optional story metadata (`publishedAt`, `author`). |
| `sections/FullBleedImage.astro` *(new)* | `8:2120` (`1x Column (12) - Full-bleed img`) | *None* | **New.** Used 16 times across V2 wireframes. Full-bleed responsive Sanity image (`w-full h-[360px] sm:h-[480px] lg:h-[600px] object-cover`) with hotspot crop and `alt`. |
| `sections/Lockup48.astro` *(new)* | `8:1858` (`2x Column (4-8) Lockup`), `8:2056` (`Utility Pages`), `8:2062` (`Utility Text Block`), `8:2182` (`Stacked Small`) | Replaces single-column prose in `pages/privacy.astro` | **Consolidate 4-into-1.** Left `4` cols: `ty-h2` / `ty-h3` heading; right `8` cols: `RichText` (`ty-lead` or `ty-body` scale, lists enabled) + optional `Button` CTA. Supports standalone padded section mode (`Network`, `Get Involved`, `Utility` "Contact Us") and compact stacked-row mode inside `utilityPage`. |
| `sections/HeadlineSection.astro` | `8:2077` (`1x Column (1-10-1) - Headline`), `8:2080` (`Headline Larger Text Block`) | `sections/About.astro` | **Consolidate 2-into-1 (rename/extend `About.astro`).** Centered `10-col` statement (`RichText` with `<Highlight />`) + optional `ty-lead` support copy. Add `size?: 'h1' \| 'h2'` prop to cover `8:2077` (`50px`) vs `8:2080` (`38px`). |
| `sections/Stats.astro` | `8:2067` (`3x Column (4-4-4) Lockup`) | `sections/Stats.astro` | **Extend.** Support `surface?: 'dark' \| 'light'` and `{ value, label }[]` with sentence-length descriptions (used on `Network` `8:2259` for `"137 Million"`, `"For all of us"`, `"Nationwide"`). |
| `sections/CardGridSection.astro` *(new)* | `8:1865` (`3-Up Block`), `8:1885` (`3-Up Photo Cards`), `8:1908` (`4-Up Photo Cards`) | *None* | **Consolidate 3-into-1.** Shared 2-col header (`heading` left, `intro` right) + `columns: 3 \| 4` + card `variant: 'surface' \| 'photo'`. `'surface'` renders tinted cards with title, copy, and CTA (`Home` bottom `8:2247`); `'photo'` renders `300px` photo cards with scrim and bottom CTA (`Home` `8:2243`, `Get Involved` `8:2384` anchor jump cards). |
| `sections/PhotoCarousel.astro` *(new)* | `8:1937` (`3-Up Scrolling Photo Carousel`) | *None* | **New.** Shares section-header markup with `CardGridSection`; renders horizontal CSS scroll-snap track (+ prev/next controls) of `5px`-radius photo cards (`Get Involved` `8:2385` "Selected Partners"). |
| `sections/ActionRowList.astro` *(new)* | `8:2015` (`2-Column (6-6) - Fundraising`), `8:1980` (raw frame `What We Stand For` — events) | Replaces `sections/WhyJoin.astro` on Home | **Consolidate 2-into-1.** Header (`heading` + `intro`) + hairline-separated rows: `197×148` thumbnail (`--radius: 5px`), `ty-h3` title, meta (`status` / date + `location`), `RichText` description, and right-aligned `Button` (`fundraiseUpCampaignId` or `href`). |
| `sections/GroupedCardGrid.astro` | `8:2193` (`Resources Block`), `8:2153` (`Membership Hub`), `8:2262` (`Partners List Block`), `8:2340`/`8:2356`/`8:2348` (`Newsroom` rows), `8:2470` (`News Archive`) | `sections/WrittenGuides.astro` (retire `sections/Resources.astro`) | **Generalize `WrittenGuides.astro`.** One section wrapper rendering 1..N groups of `heading` + optional right-col `intro`/CTA (`8:2197` on Home, archive link to `/newsroom/archive` on Newsroom Latest row `8:2340`, `8:2474` `"← Back to the Newsroom"` on Archive) + `3-col` grid of `CompactCard` or `NewsArticleCard` + optional pagination bar (`8:2488`). Retires splash-only `sections/Resources.astro`. |
| `sections/VideoLibrary.astro` | *Omitted from V2 `03 — Resources` (`8:2286`)* | `sections/VideoLibrary.astro` | **Keep.** Continue rendering below `GroupedCardGrid` on `/resources` and `/es/resources` when `videos.length > 0` (ADR-0003; 3 videos live in production). |
| `sections/FormEmbed.astro` | `8:2126` (`2x Column (6-1-5) - Email Signup`) | `sections/GetInvolved.astro` + `sections/FoundingCta.astro` | **Merge 2-into-1 & discard native inputs.** `6-1-5` layout: left `heading`, `subcopy`, optional `socials`; right `<iframe data-st-embed src={formSrc}>` inside `[data-form-embed]`. Optional `fundraiseUpCampaignId` enables capture-then-pay (ADR-0005). The live ST script dispatches `st:embed:submitted` on the originating iframe with `bubbles: true`; one Astro script attaches a listener to every form wrapper and uses only that wrapper's campaign ID. Preserve `data-st-embed` UTM handling and `esForm()`. The event currently supplies `pageId`, `pageType`, and `instanceId`, not supporter fields, so checkout opens without prefill. Add a two-embed regression test proving only the submitted form's checkout opens. |

### 3.4 Unused / Orphaned Components Flagged

- **Figma `8:1963` (`2-Column (6-6) - What We Stand For` symbol):** Value-statement rows (`title` left, `body` right, no images or CTAs). Structurally matches live `sections/WhyJoin.astro` on a light background, **not placed on any of the 12 V2 wireframes**. Do not build unless Nov 23 comps place it; retire `WhyJoin.astro` once `splashPage` is retired.
- **Figma `8:1980` (un-symbolized frame also named `2-Column (6-6) - What We Stand For`):** Actually a 3-row organizing event/RSVP list (`"Canvass: Talk about FEMA IA"`, `"RSVP →"`). Covered for free by `ActionRowList.astro` if needed later, but **not placed on any V2 wireframe**.
- **Figma `8:2182` (`2x Column (4-8) Lockup - Stacked Small`) & `8:2056` (`Utility Pages`):** Unused directly in `8:2234` (`8 — Privacy Policy` uses `8:2062` + `8:1858` instead). Collapsed into `Lockup48.astro`.
- **Inline `ShareLinks.astro` (`8:2541` on `07.1 — News Story`):** Small utility inside the `News Story` template (Facebook share URL, X intent URL, and clipboard copy for canonical URL). Not a standalone Figma symbol in `8:1818`.

---

## 4. Figma Layer Hygiene Traps (Do Not Mirror in Code)

When pulling copy, spacing, or visual styles from `EmtlSAPCMoFBiEl5noWHWZ` after
the Nov 23 handoff, watch for these Figma authoring artifacts:

1. **Detached `"Resources Block"` wrappers on 5 unrelated frames:** `03 — Resources`
   (`8:2289`), `06 — Newsroom` (`8:2340`, `8:2356`, `8:2348`), `07 — News Archive`
   (`8:2470`), and `07.1 — News Story` (`8:2516`) all use copy-pasted frames named
   `"Resources Block"` containing child frames named `"News Archive"` or `"FEMA &
   Government Programs"` and body text layers named `"Mission label"`. Ignore
   Figma layer names on those frames.
2. **Mislabeled Partner category groups (`8:2262`):** Inside `02 — Network` →
   `Partners List Block`, the four category frames are named `"Disaster Tipsheets"`
   and `"FEMA & Government Programs"` in the layer tree, while the visible text
   nodes (`8:2264`, `8:2270`, etc.) hold Partner categories (`"Disaster Relief"`,
   etc.). Partner categories are distinct from `resourceGuide.section`.
3. **Overloaded `scrolling marquee` (`8:2149`):** Placed at `y=0` as a static
   announcement banner AND mid-page as a scrolling ticker. Always split into
   `Announcement.astro` vs `Marquee.astro`.

---

## 5. Sanity Content Model & Schema Diff

Per [ADR-0013](./adr/0013-typed-page-schemas-over-block-builder.md), layout stays
in Astro while editors control content in typed Sanity documents. Per
[ADR-0014](./adr/0014-universal-spanish-fallback.md), every translated content
field falls back to English when its Spanish value is missing, an empty string,
or an empty array/Portable Text value. This includes guides and videos; do not
filter untranslated items out of Spanish results. `fileEs` falls back to `file`.
Structural values such as slugs, references, and stream keys are not translated.

### 5.0 Editing and Studio Conventions

- **Editable by default:** All page-specific headings, body copy, card text, CTA
  labels, links, and image alt text have English fields plus parallel `*Es`
  fields. English is required unless stated otherwise; Spanish is optional and
  falls back per ADR-0014. Do not hardcode Figma copy. Global nav/footer labels
  and default signup copy live in `siteSettings`; only layout and the brand
  lockup live in code.
- **Singleton documents:** `siteSettings`, `homePage`, `networkPage`,
  `resourcesPage`, `membershipHubPage`, `getInvolvedPage`, and `newsroomPage`
  each use a fixed document ID matching its `_type`. Add Studio entries with
  `S.document().schemaType(type).documentId(type)` and query by `_id`, never an
  unordered `[0]`. Migrate `resourcesPage` to this convention and remove
  duplicate/stale page documents only after the §5.3 backup and verification.
- **Collections:** `campaign`, `partner`, `newsArticle`, `resourceGuide`,
  `resourceVideo`, `sharePage`, and `utilityPage` use normal document lists.
  `utilityPage.slug` is required, unique, and restricted to `privacy`, `terms`,
  `donor-policy`, and `accessibility`.
- **Shared signup defaults:** `siteSettings` supplies editable default signup
  copy and uses the existing `getInvolvedFormSrc`. Page-level signup fields
  override those defaults. Utility pages use the defaults; News Stories inherit
  Newsroom overrides before defaults, so every page can end with Email Signup
  without duplicated content.
- **SEO fields:** Every public page/document includes the `seo` object below.
  `newsroomPage.archiveSeo` covers archive pages. News Stories use their own
  fields, not the Newsroom singleton metadata.

### 5.1 Collections (Multi-Document Types)

| Schema Type | Status | Fields & Standardization Notes |
| --- | --- | --- |
| `resourceGuide` | **Schema unchanged; rendering changed** | Keep `title`, `section` (4 locked values), `file`, `titleEs`, `fileEs`, `order` (16 live docs). Spanish pages show every guide, falling back per ADR-0014. |
| `resourceVideo` | **Schema unchanged; rendering changed** | Keep `title`, `youtubeUrl`, `titleEs`, `order` (3 live docs). Spanish pages show every video, falling back per ADR-0014. |
| `sharePage` | **Unchanged** | Unlisted PDF share pages at `/share/[slug]` (ADR-0011; 7 live docs). Keep them out of the sitemap. |
| `campaign` | **New** | `title`, `status`, `location`, `description` (Portable Text), `image` (`editorialImage`), `ctaLabel`, `order`, plus `titleEs`, `statusEs`, `locationEs`, `descriptionEs`, `ctaLabelEs`. Require exactly one of `fundraiseUpCampaignId` (popup) or `ctaUrl` (link); neither empty nor both populated is valid. |
| `partner` | **New** | `name`, `logo`, `location`, `category`, `categoryEs`, `locationEs`, `url?`, `order`. Category starts as a required string and can gain a locked options list after final copy without changing stored values. Logo alt is empty because the adjacent partner name supplies the accessible label. |
| `newsArticle` | **New** | `title`, `slug`, `stream` (`latest` / `social` / `press`), `category`, `publishedAt`, `author?`, `heroImage` (`editorialImage`), `externalUrl`, `body` (`articleRichText`), `seo`, plus `titleEs`, `categoryEs`, `bodyEs`. Latest requires a unique slug other than `archive`, `body`, and `heroImage`; Social/Press requires `externalUrl` and does not generate a story route. All cards require title, category, date, and hero image. |
| `utilityPage` | **New** (replaces `privacyPage`) | `navigationLabel`, `title`, `slug`, `heroSubcopy`, `taglineMarquee`, `intro`, `sections[]` (`heading`, `body`, `headingEs`, `bodyEs`), `contactHeading`, `contactBody`, optional contact `linkCta`, `bottomImage`, `seo`, plus parallel `*Es` content fields. Footer labels use `navigationLabel`, avoiding shortened-label/full-title drift. Migrate live `privacyPage` per §7 #9 before retiring it. |

### 5.2 Singletons

| Schema Type | Status | Notes |
| --- | --- | --- |
| `siteSettings` | **Extend** | Keep existing announcement, ST embed URLs, Fundraise Up IDs, and social URLs. Add `donateCampaignId`, `currentlyWatching[]` (`text`, `textEs`, `url?`), `xUrl?`, `footerLegalDisclosure(+Es)`, `defaultSignupHeading(+Es)`, `defaultSignupSubcopy(+Es)`, and editable EN/ES UI strings for nav, footer, pagination, sharing, and donation controls. |
| `homePage` | **New** (replaces `splashPage`) | `heroSlides[]` (1..N `heroSlide`), `headlineStatement`, `headlineSupport`, `photoCardsSection` (`heading`, `intro`, `cards[3]` of `photoCard`), `fundraisingHeading`, `fundraisingIntro`, `featuredCampaigns[]->`, `resourcesHeading`, `resourcesIntro`, `featuredGuides[]->`, `midImage`, `surfaceCardsSection` (`heading`, `intro`, `cards[3]` of `surfaceCard`), optional signup overrides, `seo`, plus parallel `*Es` content fields. Preserve/migrate any reusable splash copy and featured-guide references during cutover. |
| `networkPage` | **New** | Three `editorialImage` fields (top/mid/bottom), `taglineMarquee`, `missionLockup`, `stats[3]` (`value`, `label`, `valueEs`, `labelEs`), `headlineSection`, `partnersIntroLockup`, `joinLockup`, optional signup overrides, `seo`, plus parallel `*Es` content fields. Partners query the collection directly. |
| `resourcesPage` | **Extend** | Preserve all current populated fields, including `title`, `visible`, `heroHeadline`, `heroSubcopy`, `writtenGuidesHeading`, `writtenGuidesSubcopy`, `videoLibraryHeading`, `newsletterCopy`, `newsletterFinePrint`, and their `*Es` fields. Add `taglineMarquee(+Es)`, `bottomImage`, and `seo`; retire `visible` only in a separate cleanup after cutover. |
| `membershipHubPage` | **New** | `heroHeadline`, `heroSubcopy`, `taglineMarquee`, `cardsHeading`, `hubCards[3]` (`icon`, `title`, `titleEs`, `url`), `bottomImage`, optional signup overrides, `seo`, plus parallel `*Es` content fields. All three cards are external links, never popups. |
| `getInvolvedPage` | **New** | Top `editorialImage`, `taglineMarquee`, `heroHeadline`, `heroSubcopy`, `jumpCards` (`heading`, `intro`, four `photoCard` items linking to `#membership`, `#volunteer`, `#chapters`, `#donate`), `membershipLockup` + optional `membershipForm`, `volunteerLockup` + optional `volunteerForm`, `chaptersLockup` + `selectedPartnersCarousel` (`heading`, `intro`, `partners[]->`), `donateLockup` + optional `donateImage` / `donateForm`, optional signup overrides, `seo`, plus parallel `*Es` content fields. Each topic section renders an anchor matching its jump card and nav link. |
| `newsroomPage` | **New** | `heroHeadline`, `heroSubcopy`, `taglineMarquee`, `latestHeading`, `socialHeading`, `pressHeading`, `latestArchiveCtaLabel`, `archiveHeroHeadline`, `archiveHeroSubcopy`, `archiveHeading`, `backToNewsroomLabel`, `bottomImage`, optional signup overrides used by Newsroom/Archive/Story, `seo`, `archiveSeo`, plus parallel `*Es` content fields. |
| `aboutPage`, `newsPage`, `contactPage`, `caseStudiesPage`, `memberPortalPage`, `splashPage` | **Retire after cutover** | Remove the five hidden stubs and `splashPage` only through the §5.3 sequence. Removing a schema does not delete its dataset documents; clean up seed definitions and old documents explicitly. |

### 5.3 Shared Field Shapes and Migration Gate

| Reusable shape | Required contract |
| --- | --- |
| `editorialImage` | Sanity image with hotspot/crop, required `alt`, optional `altEs`, optional `caption` / `captionEs`. Purely decorative images use an explicitly documented empty alt instead. |
| `linkCta` | `label`, `labelEs`, `url`; used for ordinary internal/external links. |
| `actionCta` | `label`, `labelEs`, plus exactly one of `url` or `fundraiseUpCampaignId`. |
| `heroSlide` | `headline`, `headlineEs`, `subcopy`, `subcopyEs`, `image` (`editorialImage`), optional `linkCta`. |
| `surfaceCard` | `title`, `titleEs`, `body`, `bodyEs`, `surface` (`white` / `yellow` / `sage` / `orange`), optional `linkCta`. |
| `photoCard` | `title`, `titleEs`, `image` (`editorialImage`), `linkCta`. |
| `lockup48` | `heading`, `headingEs`, `body`, `bodyEs`, `headingSize` (`h2` / `h3`), `bodyScale` (`lead` / `body`), optional `linkCta`. |
| `formConfig` | `heading`, `headingEs`, `subcopy`, `subcopyEs`, `formSrc`, optional `fundraiseUpCampaignId`; `formSrc` must be an approved Solidarity Tech `/embed` URL. |
| `seo` | Required `metaTitle` and `metaDescription`, optional `metaTitleEs`, `metaDescriptionEs`, and `socialImage`. Social image falls back to the page/story hero. |

**Production migration is blocked until steps 1–3 pass.** Component and schema
coding may proceed in parallel.

1. Take a complete Sanity dataset export, including assets, and store it outside
   Git with a timestamp and dataset name.
2. Write a timestamped JSON snapshot of every affected document and a dry-run
   report showing source-to-target mappings, additions, omissions, and deletions.
3. Validate the dry run: no unexpected content loss, ten Privacy sections in both
   languages, valid references/actions, and a reviewed rollback procedure.
4. Create and verify replacement documents, then switch web queries and run the
   §6.4 checks.
5. Remove retired desk/schema/seed entries, delete retired dataset documents only
   after verification, and redeploy Studio.

---

## 6. Routing, CTA, SEO, and Acceptance Contracts

### 6.1 Static Route Contract

All public routes have an English route and an `/es/` twin. Use the same
canonical English slugs in both locales.

- Fixed routes are `/`, `/network`, `/resources`, `/membership-hub`,
  `/get-involved`, `/newsroom`, `/newsroom/archive`, `/privacy`, `/terms`,
  `/donor-policy`, and `/accessibility`.
- Latest stories generate `/newsroom/[slug]` and `/es/newsroom/[slug]` through
  `getStaticPaths()`. Social and Press items never generate story routes.
- Newsroom Latest/Social/Press rows query their own stream, ordered
  `publishedAt desc, _id asc`, and show at most three cards per stream.
- The archive contains **Latest articles only**, with the same ordering, nine per page.
- `/newsroom/archive` is page 1. Pages 2..N use
  `/newsroom/archive/page/[page]`, with matching `/es/` routes. Do not generate
  `/page/1`; generate only pages containing articles, and let invalid page URLs
  use the branded static 404.
- Reserve `archive` as a News Article slug in both content validation and route
  tests so it cannot collide with the fixed archive route.
- Utility routes generate only from the four allowed `utilityPage.slug` values.
  `/share/[slug]` stays unlisted, and `/404` stays out of the sitemap.
- Update the branded 404 for the new Nav/Footer props while preserving its
  English-first behavior and canonical exclusion.

### 6.2 Link Versus Popup Contract

| Control | Behavior |
| --- | --- |
| Global nav Donate button | Open Fundraise Up using `siteSettings.donateCampaignId`. |
| Get Involved nav/footer Donate item | Link to `/get-involved#donate` (or `/es/get-involved#donate`). |
| Get Involved Donate section direct CTA | Open Fundraise Up using `siteSettings.donateCampaignId`. |
| Campaign CTA | Open Fundraise Up when `fundraiseUpCampaignId` is set; otherwise follow `ctaUrl`. Sanity requires exactly one. |
| Membership Hub cards | Follow their configured external URL; never open a popup. |
| Form with `fundraiseUpCampaignId` | After that specific form submits, open its own Fundraise Up campaign without supporter prefill. |

### 6.3 SEO and JSON-LD Contract

Every indexable page must emit a unique meta title/description, Open Graph and
Twitter metadata, a self-referencing production canonical, reciprocal `en`/`es`
hreflang links, and `x-default` pointing to English. Archive page metadata adds
the page number from page 2 onward. Generate the XML sitemap from the same route
data used by the templates; include all public fixed, story, and archive pages
in both locales, and exclude `/404` and `/share/*`.

Emit valid JSON-LD with stable `@id` references: `Organization` and `WebSite` on
Home, `CollectionPage` on Newsroom/Archive, `NewsArticle` on News Stories, and
`WebPage` on other public pages. Connect page entities to the WebSite and
Organization. Add `BreadcrumbList` only where matching breadcrumbs are visible.

### 6.4 Required Checks Before Ship

Run the repository-required web/Studio builds and type checks, and extend the
built-output tests to cover:

- Every fixed, story, utility, and archive EN/ES route pair, including archive
  slicing, page 2+, no duplicate page 1, invalid pages, and the `archive` slug
  rejection.
- Canonicals, reciprocal hreflang, `x-default`, sitemap membership/exclusions,
  unique metadata, and parseable JSON-LD with required properties.
- Two Solidarity Tech embeds with different campaign IDs: submitting each opens
  only its own checkout, preserves UTM forwarding, and requires no supporter
  payload.
- Universal Spanish fallback for null, empty-string, and empty-array values,
  including guides, videos, PDF files, nested cards, and rich text.
- Migration dry-run counts and source-text preservation before any production
  write.

## 7. Conflicts & Pre-Build Gate Register

| # | Area | V2 Figma (`EmtlSAPCMoFBiEl5noWHWZ`) | Current Site / Docs | Resolution / Gate |
| --- | --- | --- | --- | --- |
| 1 | **Form inputs & multi-embed page** | `8:2126` draws native inputs (Email, Phone, ZIP, SMS checkbox); `05 — Get Involved` stacks **3** `Email Signup` instances (`8:2377`, `8:2376`, `8:2386`). `01 — Home` omits `FoundingCta`. | Cross-origin Solidarity Tech iframes (`act.rebuild.us`); ST modifications excluded in SOW §5. Only 2 ST embed URLs exist today. | **Enforced:** Use ST iframes and the verified wrapper-scoped event contract in §3.3, with one shared ST script and no supporter-prefill assumption. **External content gate:** Confirm whether Membership/Volunteer/Donate need separate ST embed URLs or CTA links/modals, and where the Founding Member capture-then-pay flow lives. These choices use the optional `formConfig` fields without changing the component architecture. |
| 2 | **Card border & radius self-contradiction** | `Resources Card` (`8:2141`), `Membership Hub Card` (`8:2160`), `Partner Card` (`8:2226`) use `rounded-[4px]` and `1px black` border. | `design-system.md` §3 locks `--radius: 5px`. However, §6 contradicts itself: "Card > Resource card" says `2px --color-accent-orange` border + Download action, while "Guide card" (and live `WrittenGuides.astro`) uses `1px border-ink/20` with no Download text. | **Enforced:** Use `--radius: 5px` and the shipped `WrittenGuides.astro` (`1px border-ink/20`) pattern in `CompactCard.astro`; clean up the stale "Card > Resource card" bullet in `design-system.md` §6 unless Nov 23 comps deliberately introduce orange card borders. |
| 3 | **Footer palette & legal entity** | `8:2083` is a dark 3-column footer reading `"© Organizing Resilience, 2026"` with bracketed `[501(c)(4) LEGAL NAME]` placeholders and an X icon instead of YouTube. | `design-system.md` §6 explicitly retired the dark column footer in favor of the notched `--color-accent-orange` band; `CONTEXT.md` locks `"© 2026 Rebuild — The National Disaster Survivors Association"`; `siteSettings` stores Instagram, Facebook, YouTube. | **Enforced:** Build the 3-column IA and editable `footerLegalDisclosure` field. **Gate on Nov 23 comps:** Confirm orange notched band vs dark `--color-ink` surface, final legal entity/501(c)(3)/(c)(4) copy, and whether X is added alongside or instead of YouTube. |
| 4 | **Spanish (`/es/`) localization** | English-only wireframes; no language toggle in `8:1819` Nav or `8:2083` Footer. | ADR-0008 + `test/spanish-routes.test.mjs` require `/es/` twins and Nav/Footer toggles. | **Enforced:** Keep switchers and build every EN/ES route pair. ADR-0014 supersedes the old guide/video exception: all missing or empty Spanish content falls back to English, including nested content and files. Extend route and fallback tests accordingly. |
| 5 | **Resources Video Library** | `03 — Resources` (`8:2286`) renders Written Guides only; no video section. | Live `/resources` renders `VideoLibrary.astro` with 3 populated `resourceVideo` docs (ADR-0003). | **Enforced:** Preserve `VideoLibrary.astro` below `GroupedCardGrid` on `/resources` unless client explicitly retires videos. |
| 6 | **Nav wordmark lockup** | `8:1819` and `8:2083` set plain `"Rebuild"` text in `Inter Bold`. | `Logo.astro` + `CONTEXT.md` hardcode `REBUILD★ — The National Disaster Survivors Association` lockup PNG. | **Enforced:** Use `Logo.astro` (swap to SVG if supplied in Nov 23 handoff assets). |
| 7 | **Brand decoratives (edge bars & `TornEdge`)** | Wireframes are flat rectangles with zero edge bars or L-step/triangle notches. | Live `index.astro`, `resources.astro`, `Stats.astro`, and `Footer.astro` use 22px viewport edge bars, `TornEdge.astro` 60px L-steps, and triangle notches (`design-system.md` §6). | **Gate on Nov 23 comps:** Keep `TornEdge.astro` and edge-bar utilities ready; apply section band colors and notched transitions per final visual comps rather than guessing from grayscale wireframes. |
| 8 | **Newsroom `"TO BE UPDATED"`, Social Feed & orphan Archive** | `06 — Newsroom` (`8:2334`) carries a `"TO BE UPDATED"` banner, includes `"From Our Social Feed"` row using `News Article Card`, and omits any inbound link to `07 — News Archive` (`8:2464`, which links `"← Back to the Newsroom"` at `8:2474`). | Static-only build (ADR-0012); third-party APIs out of scope. Nav (`8:1819`) and Footer (`8:2083`) link only to `/newsroom`. | **Enforced:** Model `newsArticle` with `stream: 'latest' \| 'social' \| 'press'` + `externalUrl` so curated social/press cards work statically with zero API integration, and render `latestArchiveCtaLabel` (`"View All →"`) in the right-col header slot of `GroupedCardGrid` on the Latest row (`8:2340`) linking to `/newsroom/archive` (`/es/newsroom/archive` in ES) so the archive route is reachable. Adjust if Nov 23 comps revise frame `8:2334`. |
| 9 | **Privacy Policy migration** | `8 — Privacy Policy` (`8:2387`) splits policy copy into an `intro` block (`8:2396`) + 10 discrete `4-8` `(heading, body)` rows (`8:2397`–`8:2406`) + a `"Contact Us"` lockup (`8:2392`). | Live `privacyPage` stores 140 `style: "normal"` blocks in both `body` and `bodyEs`, with no `h2` blocks and whitespace spacers. | **Enforced:** Follow §7.1. Preserve original indices until all source ranges are partitioned, then remove whitespace-only blocks inside the output arrays. Backup, dry-run, and bilingual content-preservation checks are mandatory before writing. |
| 10 | **Sitemap vs Footer/Page drift** | Sitemap (`8:1770`) includes `Merch Store` in footer links and names `Terms & Conditions`; Footer (`8:2083`) omits `Merch Store`; wireframe `8:2408` titles the page `Terms of Use`. | Neither exists today. | **Decision / copy gate:** Omit `Merch Store` until a URL is supplied. Footer labels come from `utilityPage.navigationLabel(+Es)`, while page headings use `title(+Es)`, so short footer labels and full page titles remain deliberate and consistent. Confirm final Terms wording before content entry. |

### 7.1 Privacy Migration Procedure

The fixed indices below refer to the **original, unfiltered 140-block arrays**.
Use the same original indices for English and Spanish; never filter first and
then apply these positions.

1. Complete §5.3 steps 1–3 and snapshot `body` and `bodyEs` before writing.
2. Drop duplicate title block `[0]`. Map `[1]` (`Effective Date...`) to
   `heroSubcopy(+Es)` and `[3..11]` to `intro(+Es)`.
3. Partition `[13..138]` at original indices `13, 26, 37, 56, 65, 80, 92, 108,
   134, 137` into ten `{ heading, body, headingEs, bodyEs }` sections. Do not use
   `h2` styles or underline marks as the primary split rule.
4. Strip `underline` marks from the extracted heading blocks only. Then remove
   whitespace-only blocks inside each resulting body using trimmed Portable Text
   output, not only `pt::text(@) == ""`; original block `[139]` is `"\n\n"`.
5. Populate Contact Us separately from the approved V2 copy before switching the
   route.
6. In the dry-run report, assert ten sections per language, non-empty mapped
   fields, and preservation of every non-whitespace source block except the
   deliberately dropped duplicate title and spacer-only indices `[2]`, `[12]`,
   and `[139]`. Review the report before any production write.
