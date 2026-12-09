import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const source = readFileSync(new URL("../src/components/sections/FormEmbed.astro", import.meta.url), "utf8");

const htmlFiles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  if (entry.isDirectory()) return htmlFiles(path);
  return entry.name.endsWith(".html") ? [path] : [];
});

test("every built iframe[data-st-embed] has scrolling=\"no\"", () => {
  assert.ok(existsSync(dist), "dist is missing; run astro build first");
  const tags = htmlFiles(dist).flatMap((file) => [...readFileSync(file, "utf8").matchAll(/<iframe\b[^>]*data-st-embed[^>]*>/g)].map(([tag]) => tag));
  assert.ok(tags.length > 0, "no form iframes found in the built HTML");
  assert.deepEqual(tags.filter((tag) => !/\sscrolling="no"/.test(tag)), []);
});

test("form iframe keeps its src, allow, and data-st-embed attributes and the 480px floor", () => {
  assert.match(source, /<iframe data-st-embed scrolling="no" src=\{src\}/);
  assert.match(source, /allow="payment \*"/);
  assert.match(source, /min-h-\[480px\]/);
});

test("form iframe restores the 0.35s height transition, and reduced motion turns it off", () => {
  assert.match(source, /iframe\[data-st-embed\] \{ transition: height 0\.35s ease; \}/);
  assert.match(source, /@media \(prefers-reduced-motion: reduce\) \{\s*iframe\[data-st-embed\] \{ transition: none; \}/);
});
