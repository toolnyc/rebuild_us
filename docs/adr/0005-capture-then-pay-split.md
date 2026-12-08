# 0005 - Capture-then-pay split: Solidarity Tech → Fundraise Up

- Status: Accepted for the generic hook; the founding-member flow was retired in V2 by [ADR-0016](./0016-retire-founding-flow-and-splash-fallback.md).
- Date: 2026-07-15

## Context

The founding-member flow originally used a single Solidarity Tech iframe embed. Donate.rebuild.us (an Action Network-hosted page) was the separate donation destination, linked from the nav "GIVE" button.

The organization needed a proper donation capture flow: first record the supporter in the CRM (ST), then process payment (FU), with the lead secured even if the donor abandons payment. Both steps should feel like one flow.

## Decision

Split the founding-member section into a two-step sequence:

1. Solidarity Tech iframe captures the supporter (name, email, opt-ins).
2. On `st:embed:submitted`, call `FundraiseUp.openCheckout(campaignId)` to open the FU Checkout Modal. The ST embed script verifies the source iframe and dispatches this bubbling event on that iframe, so a listener on its containing form wrapper can use that wrapper's campaign ID.

The ST embed URL has no `?breakout=true` — the redirect-based handoff approach was rejected because a ST page-level redirect navigates away before the FU modal can open, making the two mechanisms mutually exclusive.

The live `https://act.rebuild.us/embed/v1.js`, verified 2026-11-22, supplies `pageId`, `pageType`, and `instanceId` in `event.detail`, but no supporter fields. FU therefore opens without supporter prefill. If a future ST payload adds verified supporter fields, they can be mapped into the optional second argument without changing this handoff. The ST lead record is already secured when checkout opens.

The old `donate.rebuild.us` GIVE link and its `showGive` siteSettings flag are removed from the codebase entirely.

## Consequences

- Lead capture is guaranteed regardless of whether the donor completes payment.
- The FU Checkout Modal appears inline on the splash page with no page navigation.
- The implementation has no redirect fallback; the sole handoff path is the DOM event.
- Multi-embed pages attach the listener to each form wrapper and use only that wrapper's campaign ID. A document-wide selector for the first campaign element is forbidden.
- `siteSettings.fundraiseUpCampaignId` makes the campaign ID editor-configurable without a code deploy.
