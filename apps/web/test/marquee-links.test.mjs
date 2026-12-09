import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../src/components/sections/Marquee.astro", import.meta.url), "utf8");
const body = source.match(/const repeatedItem = \(item: Element\) => \{([\s\S]*?)\n    \};/)[1]
  .replace(" as HTMLElement", "");
const repeatedItem = vm.runInNewContext(`(item) => {${body}}`, {
  document: { createElement: () => item("SPAN", "Text") },
});
function item(tagName, textContent, attributes = {}) {
  return {
    tagName, textContent, className: "ty-marquee underline", attributes,
    cloneNode() { return item(this.tagName, this.textContent, { ...this.attributes }); },
    setAttribute(name, value) { this.attributes[name] = value; },
  };
}

test("repeated marquee links retain their destination and external-link attributes", () => {
  const original = item("A", "Weather", { href: "https://example.com/weather", target: "_blank", rel: "noopener" });
  const copy = repeatedItem(original);
  assert.equal(copy.tagName, "A");
  assert.equal(copy.attributes.href, original.attributes.href);
  assert.equal(copy.attributes.target, "_blank");
  assert.equal(copy.attributes.rel, "noopener");
  assert.equal(copy.attributes["aria-hidden"], "true");
  assert.equal(copy.attributes.tabindex, "-1");
  assert.match(copy.className, /repeat/);
  assert.equal(original.attributes.tabindex, undefined);
});

test("unlinked marquee repetitions stay plain text", () => {
  const copy = repeatedItem(item("SPAN", "Recovery"));
  assert.equal(copy.tagName, "SPAN");
  assert.equal(copy.textContent, "Recovery");
  assert.equal(copy.attributes.href, undefined);
  assert.equal(copy.attributes["aria-hidden"], "true");
});
