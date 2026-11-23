import { test } from "node:test";
import assert from "node:assert/strict";
import { bindCheckout } from "../src/scripts/checkout.js";

test("checkout is tied to the originating iframe or clicked button, with no supporter payload", () => {
  const iframe1 = new EventTarget();
  const iframe2 = new EventTarget();
  const wrapper = (iframe, campaignId) => Object.assign(new EventTarget(), {
    dataset: { campaignId }, querySelector: () => iframe,
  });
  const wrappers = [wrapper(iframe1, "first"), wrapper(iframe2, "second"), wrapper({}, undefined)];
  const root = Object.assign(new EventTarget(), { querySelectorAll: () => wrappers });
  const calls = [];
  bindCheckout(root, (...args) => calls.push(args));
  function submit(element, origin) {
    const event = new CustomEvent("st:embed:submitted", { bubbles: true, detail: { instanceId: "submitted" } });
    Object.defineProperty(event, "target", { value: origin });
    element.dispatchEvent(event);
  }
  submit(wrappers[1], iframe2);
  assert.deepEqual(calls, [["second"]]);
  submit(wrappers[0], iframe1);
  assert.deepEqual(calls, [["second"], ["first"]]);
  submit(wrappers[0], iframe2);
  submit(wrappers[2], wrappers[2].querySelector());
  assert.deepEqual(calls, [["second"], ["first"]]);
  const event = new Event("click", { bubbles: true });
  Object.defineProperty(event, "target", { value: { closest: () => ({ dataset: { fundraiseUpCampaign: "direct" } }) } });
  root.dispatchEvent(event);
  assert.deepEqual(calls, [["second"], ["first"], ["direct"]]);
});
