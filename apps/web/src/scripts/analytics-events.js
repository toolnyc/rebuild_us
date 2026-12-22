(function () {
  "use strict";

  var ST_ORIGIN = "https://act.rebuild.us";

  function track(name, props) {
    try {
      if (typeof window.plausible === "function") window.plausible(name, { props: props });
    } catch (e) {
      /* noop */
    }
  }

  function isEmbedIframe(el) {
    return !!(
      el &&
      el.tagName &&
      String(el.tagName).toUpperCase() === "IFRAME" &&
      typeof el.hasAttribute === "function" &&
      el.hasAttribute("data-st-embed")
    );
  }

  // Enforces the Solidarity Tech origin, prefers data-form-name on the
  // [data-form-embed] wrapper ("general", "membership", "volunteer"), and
  // falls back to the embed URL path ("https://act.rebuild.us/web/embed" -> "web").
  function resolveFormName(iframe) {
    try {
      var url = new URL(iframe.src);
      if (url.origin !== ST_ORIGIN) return null;
      var wrapper = typeof iframe.closest === "function" ? iframe.closest("[data-form-embed]") : null;
      var named = wrapper && typeof wrapper.getAttribute === "function" ? wrapper.getAttribute("data-form-name") : null;
      if (named && named.trim()) return named.trim();
      return url.pathname.replace(/\/embed\/?$/, "").replace(/^\/+|\/+$/g, "") || null;
    } catch (e) {
      return null;
    }
  }

  function readLocale() {
    try {
      return (document.documentElement && document.documentElement.lang) || "en";
    } catch (e) {
      return "en";
    }
  }

  function onSubmit(event) {
    try {
      var iframe = event && event.target;
      if (!isEmbedIframe(iframe)) return;
      var form = resolveFormName(iframe);
      if (form) track("Signup", { form: form, locale: readLocale() });
    } catch (e) {
      /* noop */
    }
  }

  function nonEmptyString(value) {
    return typeof value === "string" && value.trim() ? value.trim() : null;
  }

  function campaign(details) {
    var c = details && details.campaign;
    return (c && (nonEmptyString(c.name) || nonEmptyString(c.id))) || "unknown";
  }

  // The Fundraise Up stub is defined by an Astro-bundled deferred module script,
  // which executes before DOMContentLoaded.
  function bindFundraiseUp() {
    try {
      var fu = window.FundraiseUp;
      if (!fu || typeof fu.on !== "function") return;
      fu.on("checkoutOpen", function (details) {
        if (details && details.livemode === false) return;
        track("Donation Started", { campaign: campaign(details) });
      });
      fu.on("donationComplete", function (details) {
        if (details && details.livemode === false) return;
        var donation = (details && details.donation) || {};
        track("Donation Completed", {
          campaign: campaign(details),
          frequency: nonEmptyString(donation.frequency) || "unknown",
        });
      });
    } catch (e) {
      /* noop */
    }
  }

  try {
    document.addEventListener("st:embed:submitted", onSubmit);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindFundraiseUp);
    } else {
      bindFundraiseUp();
    }
  } catch (e) {
    /* analytics must never break the page */
  }
})();
