# V2 wireframe copy changes

Source: [approved wireframes](https://www.figma.com/design/EmtlSAPCMoFBiEl5noWHWZ/Rebuild---V2?node-id=49-15094).

| Wireframe text | Seeded text | Reason |
| --- | --- | --- |
| Home surface-card heading: “They can’t outmaneuver all of us. When we come together, we’re unstoppable.” | Heading: “Get Involved”; existing sentence moved to the intro | Round 2 R6: heading left, support copy right. Home `secondHeadline` contains different copy and is unchanged. |
| Home resources intro with plain-text “resources” | Same sentence, with “resources” linked to `/resources` | Round 2 R9: editor-managed inline link instead of a button; localized on Spanish pages. |
| “Rebuild: The National Association of Disaster Survivors”; “Rebuild: The Disaster Survivors Association” | “Rebuild: The National Disaster Survivors Association” | One Association name throughout Home, Donate, and navigation. |
| “Effective date: November 12, 2016.” | “Effective date: November 12, 2026.” | Use the intended V2 date, subject to client confirmation. |
| “REBUILD US is a 501(c)(4) organization registered in the state of Delaware. Donations to our fund are non-tax-deductible by law.” | “Rebuild Us is a 501(c)(3) charitable organization. Donations are tax-deductible to the extent allowed by law. [CONFIRM: tax status]” | Align the Rebuild Us disclosure with the footer, Donate, and the Rebuild Us Privacy wireframes. Jurisdiction and tax treatment require confirmation. |

The “Rebuild Us Donor Policy & Disclosures” link points to `/donor-policy`
and carries `[CONFIRM: single donor policy]`. The four ways-to-give lockups
preserve the prose and organization names but replace financial identifiers
and address lines with `[BANK DETAILS: entered in Sanity at cutover]`.
Original legal placeholders remain visible on staging.

Seeded article and partner entries beyond the wireframe are illustrative.
The wireframes do not supply the Home film, press, or Membership Hub
destination URLs. Staging uses provisional destinations; replace them with
approved targets before cutover. Imported `siteSettings` and Resources values
take precedence over seed defaults. The three imported YouTube URLs are
placeholders, so both Resources pages show the video library's empty state
until playable URLs are supplied.
