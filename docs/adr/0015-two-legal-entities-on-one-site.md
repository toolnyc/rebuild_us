# ADR-0015: Two legal entities on one site

**Status:** Accepted for V2 implementation. Legal details require client confirmation.

The Association (501(c)(4)) and Rebuild Us (501(c)(3)) share the same static
site. Rebuild Us has a landing page at `/rebuild-us` and its own privacy policy
at `/rebuild-us/privacy`. The Association’s policy remains at `/privacy`.
Both entities use the same `/donor-policy` page.

All donation entry points lead to `/donate`. The two entity cards open separate
Fundraise Up campaigns configured in Site Settings. A missing campaign hides
only that card’s checkout button. The footer discloses both entities and the
draft tax treatment for each. Resolve confirmation markers before cutover.

Organizing Resilience and Assets Under Movement appear in the Donate wireframe
as check payee and brokerage account holder, respectively. Their exact names,
roles, and relationship to the two legal entities are unconfirmed. They are
not modeled as site entities. Financial identifiers are entered in Sanity at
cutover, not stored in this repository.
