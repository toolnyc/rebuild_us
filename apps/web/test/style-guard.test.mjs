import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Source-level guard: colour and radius must reach components through tokens and surfaces.
const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");

const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  if (entry.isDirectory()) return walk(path);
  return /\.(astro|ts)$/.test(entry.name) ? [path] : [];
});

const scanned = [
  ...walk("src/components"),
  ...walk("src/layouts"),
  ...walk("src/pages"),
  "src/styles/global.css",
  "src/styles/interactions.css",
  "src/styles/layout.css",
  "src/styles/typography.css",
];

const hex = /(?<![&\w])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b/i;
const colourFunction = /\b(?:rgba?|hsla?|oklch|oklab|color-mix)\(/;
const rawColour = /(?<![\w-])(?:bg|text|border|from|via|to|ring|fill|stroke|divide|outline|decoration|shadow)-(?:accent-[\w-]+|ink|muted|white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950))\b/;
const tokenBypass = /var\(--(?:palette-|color-)/;
const inlineStyle = /\bclip-path\b|\bstyle="[^"]*(?:color|background)/;
const radiusToken = /\brounded(?:-[^\s"'`{}<>]*)?/g;
const allowedRadius = new Set(["rounded-[var(--radius)]", "rounded-full", "rounded-none"]);

const rules = [
  { name: "hex colour", test: (line) => hex.test(line) },
  { name: "colour function", test: (line) => colourFunction.test(line) },
  { name: "raw colour utility", test: (line) => rawColour.test(line) },
  { name: "token bypass", test: (line) => tokenBypass.test(line) },
  { name: "clip-path or colour in style attribute", test: (line) => inlineStyle.test(line) },
  { name: "radius other than the token", test: (line) => [...line.matchAll(radiusToken)].some(([token]) => !allowedRadius.has(token)) },
];

const violations = (paths) => paths.flatMap((path) => read(path).split("\n").flatMap((line, i) =>
  rules.filter((rule) => rule.test(line)).map((rule) => ({ rule: rule.name, where: `${path}:${i + 1}`, line: line.trim() }))));

const format = (hits) => hits.map(({ rule, where, line }) => `${where}: ${rule}: ${line}`).join("\n");

for (const rule of rules) {
  test(`no ${rule.name} in scanned sources`, () => {
    const hits = violations(scanned).filter((hit) => hit.rule === rule.name);
    assert.equal(hits.length, 0, format(hits));
  });
}

test("every surface in lib/surfaces.ts has a data-surface rule in surfaces.css", () => {
  const names = [...read("src/lib/surfaces.ts").match(/export const surfaces = \[([^\]]*)\]/)[1].matchAll(/"([^"]+)"/g)]
    .map(([, name]) => name);
  assert.ok(names.length > 0, "no surfaces found in src/lib/surfaces.ts");
  const css = read("src/styles/surfaces.css");
  for (const name of names) {
    assert.match(css, new RegExp(`\\[data-surface="${name}"\\]`), `src/styles/surfaces.css: missing [data-surface="${name}"]`);
  }
});

test("surfaces.css and typography.css contain no hex value", () => {
  const hits = ["src/styles/surfaces.css", "src/styles/typography.css"].flatMap((path) =>
    read(path).split("\n").flatMap((line, i) => hex.test(line) ? [`${path}:${i + 1}: ${line.trim()}`] : []));
  assert.equal(hits.length, 0, hits.join("\n"));
});
