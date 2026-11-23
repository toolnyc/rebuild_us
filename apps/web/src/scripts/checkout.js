export function bindCheckout(root, openCheckout) {
  root.addEventListener("click", (event) => {
    const campaign = event.target?.closest?.("button[data-fundraise-up-campaign]")
      ?.dataset.fundraiseUpCampaign;
    if (campaign) openCheckout(campaign);
  });

  for (const wrapper of root.querySelectorAll("[data-form-embed]")) {
    wrapper.addEventListener("st:embed:submitted", (event) => {
      if (event.target !== wrapper.querySelector("iframe[data-st-embed]")) return;
      const campaign = wrapper.dataset.campaignId;
      if (campaign) openCheckout(campaign);
    });
  }
}
