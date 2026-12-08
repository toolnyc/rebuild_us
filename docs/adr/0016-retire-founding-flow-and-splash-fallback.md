# 0016 - Retire the founding flow and splash fallback

- Status: Accepted
- Date: 2026-12-08

The founding-member campaign was specific to the Phase 1 splash site. V2
keeps the generic announcement bar, but replaces the staging announcement
with the recovery update. Spanish falls back to English until translated.

V2 removes the founding flow and the splash fallback from the web app, Studio
schema, and seed. Create `homePage` before deploying V2. The cutover dry run
still reads the stored `splashPage`; leave it in place until deletion is
separately approved.

The Membership block on Get Involved uses the general Solidarity Tech signup
embed (`https://act.rebuild.us/web/embed`) until a dedicated form is supplied.
The generic capture-then-pay hook remains available for forms configured with
their own campaign ID ([ADR-0005](./0005-capture-then-pay-split.md)).
