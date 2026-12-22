# REBUILD.US

Shared language for this project. Keep variable, function, file, and content-model names consistent with the terms below. This glossary grows lazily as decisions are made (see `/grill-with-docs`).

## Language

**Disaster survivor**:
A person who has lived through a catastrophic climate disaster (or loves someone who has). The audience the organization serves and organizes.
_Avoid_: victim — the organization explicitly rejects this framing ("we are not victims; we are agents of change").

**Rebuild**:
The short name of the organization and the product. Used as the wordmark (`REBUILD★`) and in running copy.

**Rebuild: The National Disaster Survivors Association**:
The canonical long name of the Association. The wordmark uses the short name “Rebuild”; the footer copyright is separately editable as `footerCopyright`.

**Association**:
The 501(c)(4) social welfare organization, one of two legal entities on the site. It focuses on survivor membership, community, and advocacy. Its canonical name is **Rebuild: The National Disaster Survivors Association**.
_Avoid_: charity, fund (when describing the org itself)

**Founding member** (splash-era term):
A disaster survivor who signed up for early access to trainings, member calls, legislative updates, and resources during Phase 1. V2 retires that signup flow (ADR-0016).
**Resource**:
Content that helps people prepare for and respond to a disaster and navigate recovery. The umbrella term is realized as two Sanity document types (see ADR-0003):

- **Guide** — a written, downloadable PDF that belongs to one **section** (see four locked values below). Shown on the Resources page grouped by section as a grid of Guide cards; each card is a clickable anchor to the file. Also shown on the splash as curated hairline-separated rows (document icon + title + "Download" link) in the splash Resources section.
- **Video** — a YouTube video (link/embed). Has no section; shown in a flat "Video Library" grid on the Resources page below the Written Guides section.


**Share page**:
An unlisted, full-screen PDF page at `www.rebuild.us/share/<slug>` (Español: `/es/share/<slug>`) created from a `sharePage` Sanity document. Editors upload a PDF and pick a slug; the page has no nav or footer, is absent from the sitemap and nav, and is reached only by direct link (see ADR-0011). Distinct from a **Guide**, which is a listed resource shown on the Resources page.

**News article**:
A dated item published in the **Newsroom**. Belongs to one **stream** (Latest or Press) and carries one **category** (the topic badge, such as Report).
_Avoid_: vertical

**Claims Ready** (our page) / **ClaimReady** (the vendor):
"Claims Ready" (with "s") is the rebuild.us page and program. "ClaimReady" (no space, no "s") is the third-party vendor product — a white-label policy-scan tool (upload a policy → AI coverage-gap analysis → hosted report). The Claims Ready page is a static "Coming Soon" section with a link to claimreadyapp.com. Always keep the two names distinct in code, copy, and route names.

**Rebuild Us**:
The 501(c)(3) charitable entity and its landing page at `/rebuild-us`. It funds local recovery organizations. The entity’s status and deductibility remain subject to client confirmation.
_Avoid_: Rebuild Fund, Rebuild Foundation.

**Donate page**:
The shared destination at `/donate` where donors choose an entity and learn about other ways to give. The two cards use separate Fundraise Up campaigns.

**Staging dataset**:
The public Sanity dataset used by the V2 review build and the branch-specific Vercel Preview. It contains the seeded wireframe copy and a copy of existing content; it never publishes to production.

**Solidarity Tech**:
The CRM and form platform used by rebuild.us. The Solidarity Tech instance is hosted at `act.rebuild.us`. It provides iframe embeds for general signup and Get Involved forms. On submission it dispatches `st:embed:submitted` on the originating iframe. The event bubbles to the form wrapper, which handles any Fundraise Up handoff (see ADR-0005). UTM parameters on inbound links are persisted and forwarded into form submissions for campaign attribution (see ADR-0009).
_Avoid_: "Action Network" as a synonym — these are two distinct platforms.

**Fundraise Up**:
The payment processing platform used for donations. Integrated via an org-specific async `<script>` in `<head>` (account `AEFYDEJU`). In Phase 1 the Checkout Modal is opened programmatically via `FundraiseUp.openCheckout(campaignId, options)` after the Solidarity Tech founding-member form submits, creating a capture-then-pay flow. V2 retires the dedicated flow but keeps the generic form-to-checkout hook for configured forms (ADR-0016).

**Plausible**:
Privacy-friendly, cookieless web analytics loaded directly from `plausible.io` via its site-specific script tag in `BaseLayout.astro` only on production builds (`VERCEL_ENV === "production"`, see ADR-0018). Tracks automatic pageviews plus custom events `Signup`, `Donation Started`, `Donation Completed`, and `404` using only non-PII properties (`form`, `locale`, `campaign`, `frequency`). Unlisted **Share pages** (`/share/<slug>`, `/es/share/<slug>`) stay untracked (ADR-0011).

**Phase 1 / splash**:
The static splash site live at `www.rebuild.us` since launch: a single long-scroll home page with the Solidarity Tech founding-member form embed, plus Resources, Privacy, and share pages. No user auth or backend. The **full site** replaces its home page.

**Full site**:
The site described by the V2 sitemap and wireframes, launching the week of 2026-12-02. It adds the pages below to the splash-era site and replaces the splash home page. Fully static, built with the existing design system (ADR-0012). The working brief is `docs/full-site.md`.
_Avoid_: "Phase 2" — that name belonged to an earlier plan that included user accounts and a backend.

**Partner**:
An organization affiliated with Rebuild. Partner documents retain logos, names, locations and categories for the Rebuild Us logo carousel; there is no partner grid or dedicated partner page.

**Membership Hub**:
The page where existing members manage their membership, email preferences, and recurring donations. It is a set of link cards to the outside systems that hold that state; there is no login on rebuild.us (ADR-0012).
_Avoid_: member portal — implies an authenticated area, which is out of scope.

**Get Help** / **Get Involved**:
**Get Help** is a nav dropdown for Resources and Membership Hub. **Get Involved** is a plain page link with sections for Membership, Volunteer, and Donate.

**Newsroom**:
The news landing page and its children: the News Archive (paginated list) and News Story pages (one per **News article**).

**Utility page**:
One of five policy pages linked from the footer: Association Privacy, Rebuild Us Privacy, Terms of Use, a Donor Policy & Disclosures page shared by both entities, and Accessibility.

**Currently watching**:
The ticker of active disasters Rebuild is tracking, shown as a marquee on the Home and News Story pages.

**Surface**:
A named color context (`base`, `brand`, `soft`, `strong`, `alert`, `inverse`) assigning background, foreground, muted text and line colors to a block or nested element. Shared actions, links and highlights use semantic tokens independent of the surface. `Section.astro` applies block surfaces; Sanity card choices map to them without changing stored values.

**Spanish (`es`) fields**:
Editor-managed translations live as parallel `*Es` fields on the same Sanity
documents as the English source (see ADR-0008). Pages under `/es/` render from
these fields, falling back to English when a translation is empty (the `es()`
helper in `apps/web/src/lib/i18n.ts`). There is no build-time translation pipeline.

## Relationships

- The **Association** has many **Members**.
- A **News article** belongs to one **stream** and carries one **category**.
- **Rebuild Us** funds **Partners**, featured in its logo carousel.
- The **Newsroom** groups **News articles** by **stream**; Latest items have a News Story page and appear in the News Archive, while Press items link to their outside source.
- A **Guide** belongs to one **section** (one of four locked values); a **Video** has no section.
- The splash features a curated, ordered subset of **Guides** (referenced from the splash page).
- Each **`es` field** mirrors the English field on the same document; an empty `es`
  value falls back to English at render time.


