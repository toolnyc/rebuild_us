# ADR-0018: Plausible analytics

- Status: Accepted
- Date: 2026-12-15
- Decision owner: Pete

## Context

Rebuild.us needs privacy-friendly traffic and conversion analytics (pageviews,
outbound links, file downloads, 404s, Solidarity Tech signups, and Fundraise Up
donations) without adding cookies, a consent banner, or visible UI changes.

## Decision

Add [Plausible Analytics](https://plausible.io/) via its site-specific script
tag directly in `apps/web/src/layouts/BaseLayout.astro`:

- **Direct loading, no proxy (D3).** Load directly from
  `https://plausible.io/js/pa-MLtY2SNO0s2RgOd-4pUYP.js`. Leave
  `apps/web/vercel.json` untouched and honor ad blockers and privacy browsers.
- **Script tag, not NPM package (D4).** Using the hosted site-specific script
  lets Plausible site-settings toggles (outbound links, file downloads) apply
  without a code deploy.
- **Production only (D5).** Emit the snippet and event listener script only when
  `VERCEL_ENV === "production"` (`isAnalyticsEnabled()` in
  `apps/web/src/lib/environment.ts`). Staging, feature Previews, and local builds
  emit nothing.
- **Custom events (D6).** Track four custom events:
  - `Signup` via `st:embed:submitted` on `[data-st-embed]` iframes from
    `https://act.rebuild.us`, reading `data-form-name` on `[data-form-embed]`
    (`general`, `membership`, `volunteer`) with fallback to the iframe URL path.
  - `Donation Started` via `FundraiseUp.on("checkoutOpen")`.
  - `Donation Completed` via `FundraiseUp.on("donationComplete")`.
  - `404` on `apps/web/src/pages/404.astro` via `DOMContentLoaded`.
- **Minimal, non-PII properties only (D7).** Only send `form`, `locale`,
  `campaign`, and `frequency`. Never send donation amounts, currencies, or any
  supporter field (name, email, employer, IDs). Ignore Fundraise Up test-mode
  events (`livemode === false`).
- **Share pages stay untracked (D8).** `/share/<slug>` and `/es/share/<slug>`
  use standalone `SharePdfPage.astro` and remain analytics-free (ADR-0011).
- **Video plays not tracked (D9).** No YouTube or video playback hooks.

## Consequences

- No cookies are set and no consent banner is needed. V2 privacy page copy
  referencing "analytics cookies" and a "cookie banner" must be updated before
  cutover (`docs/v2-cutover.md`).
- Ad-blocked visits are not counted.
- Custom property breakdowns (`form`, `locale`, `campaign`, `frequency`)
  require Plausible's Business plan (or trial); on Growth, event totals still
  record without error.
- Because `utm-persistence.js` restores stored UTMs to the URL for 12 hours
  (ADR-0009), direct return visits inside that window retain their campaign
  attribution, matching Solidarity Tech.
- Removing the `analytics` block in `BaseLayout.astro` disables all tracking
  immediately.
