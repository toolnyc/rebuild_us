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
      return url.pathname.replace(/^\/+|\/embed\/?$/g, "") || null;
    } catch (e) {
      return null;
    }
  }

  document.addEventListener("st:embed:submitted", function (event) {
    var iframe = event.target;
    if (!iframe || typeof iframe.hasAttribute !== "function" || !iframe.hasAttribute("data-st-embed")) return;
    var form = resolveFormName(iframe);
    if (form) track("Signup", { form: form, locale: document.documentElement.lang || "en" });
  });

  function campaign(details) {
    var c = details && details.campaign;
    return (c && (c.name || c.id)) || "unknown";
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
        track("Donation Completed", { campaign: campaign(details), frequency: donation.frequency || "unknown" });
      });
    } catch (e) {
      /* noop */
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindFundraiseUp);
  } else {
    bindFundraiseUp();
  }
})();
