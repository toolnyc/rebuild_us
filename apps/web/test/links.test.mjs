import { test } from "node:test";
import assert from "node:assert/strict";
import { linkAttrs } from "../src/lib/links.ts";

const newTab = { target: "_blank", rel: "noopener" };

test("off-site absolute URLs open in a new tab", () => {
  assert.deepEqual(linkAttrs("https://example.com/page"), newTab);
  assert.deepEqual(linkAttrs("http://example.org/"), newTab);
});

test("act.rebuild.us counts as off-site", () => {
  assert.deepEqual(linkAttrs("https://act.rebuild.us/web/embed"), newTab);
});

test("same-origin absolute URLs stay in the same tab", () => {
  assert.deepEqual(linkAttrs("https://www.rebuild.us/resources"), {});
  assert.deepEqual(linkAttrs("https://rebuild.us/donate"), {});
});

test("protocol-relative off-site URLs open in a new tab", () => {
  assert.deepEqual(linkAttrs("//example.com/x"), newTab);
});

test("relative paths and hashes stay in the same tab", () => {
  assert.deepEqual(linkAttrs("/resources"), {});
  assert.deepEqual(linkAttrs("#membership"), {});
  assert.deepEqual(linkAttrs("/get-involved#membership"), {});
});

test("mailto and tel links stay in the same tab", () => {
  assert.deepEqual(linkAttrs("mailto:contact@example.com"), {});
  assert.deepEqual(linkAttrs("tel:+15555550100"), {});
});

test(".pdf paths open in a new tab on any host", () => {
  assert.deepEqual(linkAttrs("https://example.com/guide-en.pdf"), newTab);
  assert.deepEqual(linkAttrs("https://www.rebuild.us/files/Tipsheet.PDF"), newTab);
  assert.deepEqual(linkAttrs("/files/tipsheet.pdf"), newTab);
});

test("share pages stay in the same tab", () => {
  assert.deepEqual(linkAttrs("/share/x"), {});
  assert.deepEqual(linkAttrs("/es/share/x"), {});
});

test("empty values return no attributes", () => {
  assert.deepEqual(linkAttrs(""), {});
  assert.deepEqual(linkAttrs("   "), {});
  assert.deepEqual(linkAttrs(undefined), {});
  assert.deepEqual(linkAttrs(null), {});
});
