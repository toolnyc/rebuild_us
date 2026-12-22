# Full site build (V2)

Rebuild replaces the splash with a fully static site for disaster survivors.
[ADR-0012](./adr/0012-static-full-site.md) records the static architecture.
[Styled Components](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=84-2143) and [Styled Wireframes](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=84-2624) define visual styling, placement, and component defaults, summarized in the [design system](./design-system.md).

## Sitemap and routes

The route and navigation source of truth is `apps/web/src/lib/site-map.ts`.
Public URLs have `/es/` twins; empty translations fall back to English
([ADR-0014](./adr/0014-universal-spanish-fallback.md)). Utility pages require
documents; `/privacy` keeps its legacy fallback until the replacement exists.

| # | Page | Wireframe | Route | Sanity source |
| --- | --- | --- | --- | --- |
| 01 | Home | [49:15095](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15095) | `/` | homePage |
| 02 | Resources | [49:15113](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15113) | `/resources` | resourcesPage, guides, videos |
| 03 | Membership Hub | [49:15152](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15152) | `/membership-hub` | membershipHubPage |
| 04 | Get Involved | [49:15197](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15197) | `/get-involved` | getInvolvedPage |
| 05 | Newsroom | [49:15161](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15161) | `/newsroom` | newsroomPage, newsArticle |
| 06 | News Archive | [49:15383](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15383) | `/newsroom/archive` | newsroomPage, newsArticle |
| 06.1 | News Story | [49:15419](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15419) | `/newsroom/<slug>` | newsArticle |
| 07 | Rebuild Us | [49:15216](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15216) | `/rebuild-us` | rebuildUsPage |
| 08 | Donate | [49:15244](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15244) | `/donate` | donatePage |
| 09 | Association Privacy | [49:15284](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15284) | `/privacy` | utilityPage |
| 10 | Rebuild Us Privacy | [49:15305](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15305) | `/rebuild-us/privacy` | utilityPage with parent |
| 11 | Terms of Use | [49:15327](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15327) | `/terms` | utilityPage |
| 12 | Donor Policy & Disclosures | [49:15352](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15352) | `/donor-policy` | utilityPage |
| 13 | Accessibility | [49:15372](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15372) | `/accessibility` | utilityPage |

The archive lists nine Latest stories per page. Pages 2 and later use
`/newsroom/archive/page/<n>`; there is no duplicate page 1. Press items are
external links, not story pages. The sitemap lists both locales for every
indexable route. Share pages (`/share/<slug>`), the English-first `/404`,
`/sitemap.xml`, and `robots.txt` keep their existing behavior.

## Navigation

[Header](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=84-2210): Vector REBUILD logo; Get Involved; Resources; Newsroom; **Rebuild Us Fund** (bold cobalt); Donate button linking to `/donate`. `/membership-hub` remains routable from the footer and internal links but is omitted from the header.

[Footer](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=84-2144): Vector cream logo and configured social links, then these columns:

| Heading | Links (in order) |
| --- | --- |
| Rebuild: The National Disaster Survivors Association | Resources, Membership Hub, Get Involved, Newsroom |
| Rebuild Us Fund | Rebuild Us Fund (`/rebuild-us`), RUF Privacy Policy (`/rebuild-us/privacy`), RUF Donor Disclosures (`/donor-policy`) |
| Help us rebuild | Donate (`/donate`) |

The legal row lists the Association Privacy Policy, Terms of Use, Donor Policy
& Disclosures, Accessibility, then the language switch. Policy link labels come
from their documents; links for missing utility documents are omitted. The
two-entity disclosure and copyright line come from Site Settings. No Home or
Studio Edit text link is shown. One donor policy serves both entities.

## Block order

Page templates use the shared announcement, header, final Email Signup, and
footer. Blocks between those shared elements:

| Page | Blocks in order |
| --- | --- |
| Home | Hero → Watching marquee → Headline → Photo carousel → Photo cards → Marquee → Highlight → Marquee → Headline → Surface cards → Marquee → Featured resources → Full-bleed image |
| Resources | Secondary hero → Marquee → Guide groups → Video library → Full-bleed image |
| Membership Hub | Secondary hero → Marquee → Membership cards → Full-bleed image |
| Get Involved | Full-bleed image → Marquee → Secondary hero → Jump cards → Membership marquee, lockup, form → Volunteer marquee, lockup, form → Donate marquee, lockup, image |
| Newsroom | Secondary hero → Marquee → Latest grid → Press grid → Full-bleed image |
| News Archive | Secondary hero → Marquee → Paginated grid with back link → Full-bleed image |
| News Story | Article hero → Watching marquee → Story body with share links |
| Rebuild Us | Hero → Marquee → Headline → Photo carousel → Marquee → Three image-text pillars → Full-bleed image → Headline → Logo carousel → Partner lockup → Marquee → Testimonials → Support lockup → Marquee → Headline → Disclosures and Privacy lockups → Full-bleed image |
| Donate | Secondary hero → Marquee → Headline → Donate cards → Marquee → Four ways-to-give lockups → Full-bleed image → Headline → Disclosures and Contact lockups → Full-bleed image |
| Utility pages | Secondary hero (with cross-policy CTA on the Privacy pages) → Marquee → Prose → Contact lockup → Full-bleed image |

Only the two Donate cards use direct checkout buttons, and only when their
campaign ID is configured. Solidarity Tech embeds and their separate optional
capture-then-pay flow are unchanged. See [ADR-0015](./adr/0015-two-legal-entities-on-one-site.md).

## Staging and launch

See [the cutover runbook](./v2-cutover.md) for staging, the content marker gate,
and production sign-off. The [copy notes](./v2-copy-changes.md) record the
departures from the wireframes. Production remains read-only during preview.

## Resolved external questions

1. Retire the founding flow and splash fallback from web and Studio. Keep the generic announcement bar and checkout hook.
2. Use the general Solidarity Tech signup embed for Get Involved Membership until the final form URL is supplied.

See [ADR-0016](./adr/0016-retire-founding-flow-and-splash-fallback.md).

## Client confirmations (Spec 3 §12)

1. One Donor Policy & Disclosures page for both entities.
2. Rebuild Us tax status and deductibility: 501(c)(3), tax-deductible to the extent allowed by law.
3. Canonical Association name: Rebuild: The National Disaster Survivors Association.
4. Legal names, EINs, contact details, mailing addresses, and effective dates for policy placeholders.
5. Bank, wire, and brokerage details, entered in Sanity at cutover, never in Git.
6. Fundraise Up campaign IDs for both entities. Neither campaign ID was present in the imported settings.
7. Keep the Resources video library although the wireframe omits it. Supply playable video URLs and the Home film destination.
8. Get Help contains Resources and Membership Hub.
9. Terms date 2026 and the copyright line “© Organizing Resilience, 2026.”
10. Spanish translation of all new copy before launch.
11. Exact names and roles of Organizing Resilience and Assets Under Movement: check payee, brokerage account holder, and copyright holder.
