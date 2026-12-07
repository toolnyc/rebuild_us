# Spec 1: unset-styles verification

Implemented, awaiting human review. Verified 2026-12-07 in `rebuild-v2`, branch
`v2-standardization`. No push, Studio deploy, Sanity write, or merge to `main`.

## Checks

- `pnpm --filter web test:v2`: 44 passed, 0 failed; 47 static pages built.
- Studio build and Studio TypeScript check: passed.
- Astro check: 0 errors, 0 warnings, 0 hints across 58 files.
- Feature-removal and motion/dependency searches: no matches.
- No `apps/web/dist/network/`; original brand values restored.
- Hero next/previous, desktop dropdown/Escape, mobile menu open/close and video
  facade activation: all 7 browser checks passed (`interactions.json`).
- Solidarity Tech CSS in design-system §7 is unchanged.

## Visual parity

All 16 pairs have identical dimensions and **zero changed pixels**
(`comparison.json`). Before is the real post-removal baseline at `f05bded`,
captured before the CSS split and recaptured from that unchanged commit after
waiting for external embeds to settle. After includes the final surface changes.

Driver: agent-browser 0.37.1, Chrome for Testing 147, macOS. Viewports:
1440×900 and 390×900, full-page PNGs. Both builds use the requested fixture
runner. Reduced motion and disabled capture-time transitions stabilize animation;
fonts, images and network activity settle before capture. Fixture editorial
images remain placeholders, so this verifies parity, not final photography.

The initial comparison exposed asynchronous Solidarity Tech iframe resizing.
Waiting for network idle removed that timing difference. A remaining video
corner difference came from the inverse foreground affecting the zero-width
button border; `border-surface` preserves its previous corner pixels without
changing the required surface foreground.

| Route | 1440 before / after | 390 before / after |
| --- | --- | --- |
| `/` | [Before](before/home-1440.png) / [After](after/home-1440.png) | [Before](before/home-390.png) / [After](after/home-390.png) |
| `/resources` | [Before](before/resources-1440.png) / [After](after/resources-1440.png) | [Before](before/resources-390.png) / [After](after/resources-390.png) |
| `/membership-hub` | [Before](before/membership-hub-1440.png) / [After](after/membership-hub-1440.png) | [Before](before/membership-hub-390.png) / [After](after/membership-hub-390.png) |
| `/get-involved` | [Before](before/get-involved-1440.png) / [After](after/get-involved-1440.png) | [Before](before/get-involved-390.png) / [After](after/get-involved-390.png) |
| `/newsroom` | [Before](before/newsroom-1440.png) / [After](after/newsroom-1440.png) | [Before](before/newsroom-390.png) / [After](after/newsroom-390.png) |
| `/newsroom/story-1` | [Before](before/newsroom-story-1-1440.png) / [After](after/newsroom-story-1-1440.png) | [Before](before/newsroom-story-1-390.png) / [After](after/newsroom-story-1-390.png) |
| `/privacy` | [Before](before/privacy-1440.png) / [After](after/privacy-1440.png) | [Before](before/privacy-390.png) / [After](after/privacy-390.png) |
| `/404.html` | [Before](before/404-1440.png) / [After](after/404-1440.png) | [Before](before/404-390.png) / [After](after/404-390.png) |

These paired files are saved for human review and subsequent PR attachment.
No pull request was created or updated during this implementation.

## Token-only restyle proof

Changed only `--palette-orange` in `tokens.css` to `#2b6df6`, and the `strong`
surface background in `surfaces.css` to `var(--palette-sky)`, then rebuilt.

| Element on `/404.html` | Original | Changed | Restored |
| --- | --- | --- | --- |
| Footer background | `rgb(253, 104, 62)` | `rgb(219, 241, 254)` | `rgb(253, 104, 62)` |
| Primary button background | `rgb(253, 104, 62)` | `rgb(43, 109, 246)` | `rgb(253, 104, 62)` |
| Main link text | `rgb(253, 104, 62)` | `rgb(43, 109, 246)` | `rgb(253, 104, 62)` |

Browser assertions passed in all three states. Git confirmed no component edit,
and no source diff remained after restoration and rebuilding.

[Original](restyle-original.png), [Changed](restyle-changed.png),
[Restored](restyle-restored.png). The matching JSON files record observed and
expected colors.
