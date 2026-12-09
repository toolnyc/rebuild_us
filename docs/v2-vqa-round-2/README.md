# V2 VQA fixes, round 2

Ongoing integration work now targets `staging`, created at the verified
`v2-cleanup` head. `v2-standardization` and cleanup worktrees have **not** been
retired. Preserve their unique/untracked material until scoped cleanup approval.
The environment/workflow instructions below supersede the historical shared-env
defaults recorded in the findings.

Specs for the visual QA notes received 2026-12-09 against the V2 preview
(`v2-standardization`, Sanity `staging` dataset). Decisions below were settled
in an interview with Pete on 2026-12-09; do not reopen them during
implementation. Paths are relative to the V2 worktree root. Round 1 is
[`../v2-vqa-fixes.md`](../v2-vqa-fixes.md); its decisions still hold unless a
row below overrides one.

## Specs and run order

| # | Spec | Depends on |
| --- | --- | --- |
| 1 | [Hero carousel and mobile image order](./01-hero-and-mobile-order.md) | none |
| 2 | [Marquee and section headers](./02-marquee-and-section-headers.md) | after spec 1 (both edit `apps/studio/scripts/content/v2-content.mjs`) |
| 3 | [Mobile menu and form iframes](./03-mobile-menu-and-form-iframes.md) | none |
| 4 | [Studio and CMS](./04-studio-and-cms.md) | none |

Specs 3 and 4 can run in parallel with anything. Each spec was implemented on
its own branch from `origin/v2-cleanup`; all four are integrated into
`v2-cleanup`. Verification notes and remaining human VQA are in each spec.

### Integration verification (2026-12-09)

- Preserved `navClose` / `navCloseEs` in the reorganized Navigation tab and
  extended the exact Settings field-list test.
- Fixed the shared slideshow regression that kept later testimonials hidden;
  testimonials remain manual, while heroes autoplay.
- Preserved destinations on repeated marquee links without adding duplicate
  keyboard stops.
- Browser QA exposed overlapping hero slides blocking control clicks. The
  controls now sit above the slide grid.
- Updated the Home image-count gate from ten to fourteen for the four approved
  additional hero photos; the distinct-photo and alt-text checks remain.
- Passed the real staging web suite (96 passed, 46 fixture-only skips), the
  complete fixture suite (145 passed), and Studio tests (30 passed). Both
  builds and type checks passed. Astro reports one hint for the deliberately
  specified deprecated `scrolling` attribute.
- Chromium verified `/` and `/es/` at 390px, 768px, and 1440px, with normal and
  reduced motion: hero layout and clickable tabs, mobile menu Close/Escape,
  focus and inert restoration. Autoplay advanced and stopped after arrow
  interaction; reduced motion stayed on the first slide after 6.5 seconds.
- Live Solidarity Tech forms loaded at 655px with `scrolling="no"` and the
  0.35s height transition. A wheel gesture inside an iframe scrolled the parent
  page. No forms were submitted or donations completed.
- The standards review also restored the explicit hidden-slide display rule
  and updated the design-system catalog. Its resize/Escape concern did not
  reproduce with either keyboard or non-focusing activation; the existing
  outside-click handler clears the dropdown when Menu opens. The scoped mobile
  link typography remains unchanged.

Remaining acceptance: authenticated Studio, Safari, Firefox, and physical
iOS/Android checks. No CMS writes, seed runs, or Studio deployments were
performed during integration.

## Source notes and where they went

| Note | Spec |
| --- | --- |
| Carousel of images on the homepage / scroller tabs | 1 |
| Images come first when stacking to a column on mobile | 1 |
| Menu takes over fullscreen on mobile | 3 |
| Disable scroll on act.rebuild iframes | 3 |
| Marquee: tighter spacing, body font, pinned item same background with accent text | 2 |
| Split heading left, sub copy right; Newsroom and Archive button not flush right | 2 |
| Resources home section: inline link, not a button | 2 |
| Settings shows old founding announcement; clean up old Sanity fields | 4 |
| Settings reads as one long unorganized list | 4 |
| No copy visible in Sanity; cannot tell datasets apart | 4 |

## Decisions

| # | Topic | Decision |
| --- | --- | --- |
| R1 | Dataset visibility | Keep one Studio workspace selected by `SANITY_STUDIO_DATASET`. Show the dataset name visibly in Studio. No workspace switcher. |
| R2 | Orphaned fields | Unset the 10 orphaned `siteSettings` fields on `staging` now with a guarded script. Production waits for cutover. |
| R3 | Settings layout | Seven topical tabs plus Español. Each Spanish twin appears beside its English field and in the Español tab. No stored-data change. |
| R4 | Marquee type | Basis Grotesque Medium (500), 16px, casing as authored, no letter-spacing. Fixed 40px gap. Every marquee site-wide. |
| R5 | Pinned marquee label | Same background as the bar; text in `--palette-orange`. |
| R6 | Get Involved header (Home) | Seed fix: heading "Get Involved"; the "They can't outmaneuver…" sentence becomes the right-hand sub copy. |
| R7 | Newsroom CTA | "See more articles →" sits below the Latest grid, flush to the right gutter. |
| R8 | Archive CTA | "← Back to the Newsroom" stays in the header row, flush to the right gutter. |
| R9 | Resources link (Home) | Remove the hard-coded button. The link is an editor-managed rich text link on the word "resources". Rich text links accept relative paths. |
| R10 | Hero advance | Autoplay every 6s. Pauses on hover and keyboard focus. Stops permanently once the visitor uses a tab, arrow, or swipe. Never runs under `prefers-reduced-motion: reduce`. |
| R11 | Hero tabs | Static segment tabs. Active tab is a thicker dark line; inactive tabs are thin muted lines. No progress fill. |
| R12 | Hero scope | One shared `Hero` component: Home and Rebuild Us both get the tabs, the joined arrow pair, and the inset rounded image. |
| R13 | Hero slides | Seed four more Home slides on staging (five total) with temp photos and marked placeholder copy that `check-markers.mjs` catches. |
| R14 | Mobile image order | Image first when two-column image/text blocks stack. The hero image is capped at about 45% of viewport height on mobile. |
| R15 | Mobile menu | Fullscreen takeover below 64rem. "Get Help" is a label with its two links always visible; no accordion. |
| R16 | Form iframe scroll | The symptom is page scroll stalling over the form. Fix with `scrolling="no"` and a height transition. A click-to-activate overlay is added only if verification shows the stall persists. |
| R17 | Staging writes | Approved: re-run `seed:v2` on `staging` and run the orphaned-field unset on `staging`. No production writes. No Studio deploy. |

## Findings behind the CMS notes

Queried read-only on 2026-12-09:

- The founding announcement ("Founding membership is open — only 500 spots.")
  is stored in **production**, not staging. Staging holds the seeded Hurricane
  Isaias text. `apps/studio/.env` sets `SANITY_STUDIO_DATASET="production"`, so
  a Studio started without an override shows production. That also explains the
  missing V2 copy.
- Both datasets still store the 10 orphaned fields listed in
  `docs/v2-cutover.md` under "Orphaned siteSettings values".

## Preconditions (all specs)

- `git status` in the V2 worktree is clean before starting. Stop and ask if it
  is not.
- Shared web/Studio `.env` defaults are staging. Preserve existing `.env.local`
  overrides; new helpers do not create them. Production reads are explicit.
- `seed:v2` uses `createOrReplace` on the page singletons, so a re-run
  overwrites manual edits made to those documents in staging Studio. Check with
  Pete before re-seeding if staging has been hand-edited since 2026-12-08.

## Checks (all specs)

```
pnpm --filter web test
pnpm --filter studio build        # when apps/studio changed
pnpm --filter web typecheck
pnpm --filter studio typecheck
pnpm --filter web test:v2
pnpm --filter studio test
pnpm test:infra
```

UI changes also need a browser pass at 390px, 768px, and 1440px on `/` and
`/es/`, with and without reduced motion. Do not submit live forms or complete
donations on a preview.

## Not in this round

Seen in the styled Home design but not raised in the notes, so left alone: the
underline treatment on the hero headline, the hero surface colour, and the
announcement bar colour.

One correction to the interview: the Get Involved "Donate" lockup and its image
are two separate full-width sections at every width, not a two-column block
that stacks. R14 therefore applies to the Hero and the Highlight block only.
Raise it with Pete if the Donate image should move above its lockup.
