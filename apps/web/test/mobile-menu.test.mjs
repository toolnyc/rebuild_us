import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const nav = readFileSync(new URL("../src/components/Nav.astro", import.meta.url), "utf8");

test("overlay has a Close button in its top row, labelled from navClose with a Close fallback", () => {
  assert.match(nav, /class="nav-overlay-top"/);
  assert.match(nav, /data-menu-close[^>]*>\{t\("navClose", "Close"\)\}/);
});

test("open overlay is fixed, full viewport height, and fades in over 0.2s", () => {
  assert.match(nav, /\[data-site-nav\]\[data-open\] \{\s*position: fixed; inset: 0;/);
  assert.match(nav, /height: 100dvh;/);
  assert.match(nav, /animation: nav-fade 0\.2s ease;/);
});

test("reduced motion removes the overlay fade", () => {
  assert.match(nav, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\[data-site-nav\]\[data-open\] \{ animation: none; \}/);
});

test("the overlay top row retains the header position below the announcement bar", () => {
  assert.match(nav, /nav\.closest\("header"\)\?\.getBoundingClientRect\(\)\.top/);
  assert.match(nav, /padding: var\(--nav-header-offset, 0px\) var\(--nav-inset\) 2rem/);
  assert.match(nav, /nav\.style\.removeProperty\("--nav-header-offset"\)/);
});

test("navigation renders flat top-level links with no dropdown accordion", () => {
  assert.doesNotMatch(nav, /data-nav-group|data-nav-trigger|data-nav-panel|nav-group-label/);
});

test("open state locks page scroll through the html root and the scroll:lock events", () => {
  assert.match(nav, /:global\(html\.menu-open\) \{ overflow: hidden; \}/);
  assert.match(nav, /root\.classList\.toggle\("menu-open", open\)/);
  assert.match(nav, /new Event\(open \? "scroll:lock" : "scroll:unlock"\)/);
});

test("opening moves focus to Close and closing returns it to Menu on Escape or Close", () => {
  assert.match(nav, /if \(open\) closeButton\.focus\(\);\s*else if \(returnFocus\) toggle\.focus\(\);/);
  assert.match(nav, /closeButton\.addEventListener\("click", \(\) => setMenu\(false, true\)\)/);
  assert.match(nav, /if \(event\.key === "Escape" && nav\.hasAttribute\("data-open"\)\) \{\s*setMenu\(false, true\);/);
});

test("Tab is trapped inside the overlay", () => {
  assert.match(nav, /event\.key === "Tab" && nav\.hasAttribute\("data-open"\)/);
  assert.match(nav, /if \(event\.shiftKey && \(active === first \|\| outside\)\)/);
  assert.match(nav, /else if \(!event\.shiftKey && \(active === last \|\| outside\)\)/);
});

test("page siblings of the nav's ancestors are inert while open and restored on close", () => {
  assert.match(nav, /sibling\.setAttribute\("inert", ""\)/);
  assert.match(nav, /element\.removeAttribute\("inert"\)/);
  assert.match(nav, /setPageInert\(open\);/);
});

test("following a link closes the overlay, and crossing 64rem closes it and releases the lock", () => {
  assert.match(nav, /event\.target\.closest\("a"\)\) setMenu\(false\);/);
  assert.match(nav, /desktop\.addEventListener\("change", \(event\) => \{\s*if \(event\.matches\) setMenu\(false\);/);
});

test("nav keeps data-lenis-prevent, overscroll containment, and an idempotent setMenu guard", () => {
  assert.match(nav, /data-site-nav data-lenis-prevent data-surface="base"/);
  assert.match(nav, /overscroll-behavior: contain;/);
  assert.match(nav, /if \(nav\.hasAttribute\("data-open"\) === open\) return;/);
  assert.match(nav, /element\.getClientRects\(\)\.length > 0/);
});
