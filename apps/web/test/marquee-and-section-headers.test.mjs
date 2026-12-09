import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { v2Content } from "../../studio/scripts/content/v2-content.mjs";

const read = (route) => readFileSync(new URL(`../dist${route}/index.html`, import.meta.url), "utf8");
const section = (html, name) => html.match(new RegExp(`<section\\b[^>]*data-block="${name}"[^>]*>([\\s\\S]*?)</section>`))?.[1];

test("seed separates the Get Involved header and marks the resources link", () => {
  const manifest = JSON.parse(readFileSync(new URL("../../studio/scripts/content/photos/manifest.json", import.meta.url)));
  const photos = Object.fromEntries(manifest.map(({ key, alt }) => [key, { assetId: "image-fixture-1x1-jpg", alt }]));
  const home = v2Content(photos, "image-fixture-1x1-jpg").documents.find(({ _id }) => _id === "homePage");
  assert.equal(home.surfaceCardsSection.heading, "Get Involved");
  assert.equal(home.surfaceCardsSection.intro, "They can’t outmaneuver all of us. When we come together, we’re unstoppable.");
  const intro = home.resourcesIntro[0];
  assert.equal(intro.children.map(({ text }) => text).join(""), "We offer an extensive list of resources for survivors at every stage of recovery. Check out our resources page for more.");
  const span = intro.children.find(({ text }) => text === "resources");
  assert.equal(intro.markDefs.find(({ _key }) => span.marks.includes(_key)).href, "/resources");
});

for (const prefix of ["", "/es"]) {
  test(`Home resources has a localized inline link, not a button: ${prefix || "/"}`, { skip: !process.env.REBUILD_TEST_CONTENT }, () => {
    const resources = section(read(prefix), "resources");
    assert.ok(resources);
    const header = resources.match(/<header\b[\s\S]*?<\/header>/)?.[0];
    assert.match(header, new RegExp(`<a href="${prefix}/resources" class="link-main"[^>]*>resources</a>`));
    const internal = header.match(new RegExp(`<a href="${prefix}/resources"[^>]*>`))?.[0];
    assert.doesNotMatch(internal, /target=|rel=/);
    assert.doesNotMatch(resources, /inline-flex/);
    assert.match(header, /<a href="\/files\/guide.pdf" class="link-main" target="_blank" rel="noopener">PDF guide<\/a>/);
    assert.match(header, /href="https:\/\/example.com\/rich"[^>]*target="_blank" rel="noopener"/);
  });
  test(`Article body internal links localize without changing file links or intro styles: ${prefix || "/"}`, { skip: !process.env.REBUILD_TEST_CONTENT }, () => {
    const html = read(`${prefix}/newsroom/story-1`);
    assert.match(html, new RegExp(`<a href="${prefix}/resources">resources</a>`));
    assert.match(html, /<a href="\/files\/guide.pdf" target="_blank" rel="noopener">PDF guide<\/a>/);
  });
  test(`Newsroom CTA follows the cards and Archive CTA stays in its header: ${prefix || "/"}`, { skip: !process.env.REBUILD_TEST_CONTENT }, () => {
    const latest = section(read(`${prefix}/newsroom`), "news-grid");
    const header = latest.match(/<header\b[\s\S]*?<\/header>/)?.[0];
    assert.doesNotMatch(header, /All latest stories/);
    assert.match(latest, /class="mt-8 flex justify-end"/);
    assert.ok(latest.indexOf("All latest stories") > latest.lastIndexOf("Mock story"));
    const archive = section(read(`${prefix}/newsroom/archive`), "news-grid");
    assert.match(archive.match(/<header\b[\s\S]*?<\/header>/)?.[0], /items-end[\s\S]*flex md:justify-end[\s\S]*Back to newsroom/);
    assert.match(archive, new RegExp(`href="${prefix}/newsroom"`));
  });
}

test("marquee uses semantic label color and fixed-gap body typography", () => {
  const marquee = readFileSync(new URL("../src/components/sections/Marquee.astro", import.meta.url), "utf8");
  assert.match(marquee, /bg-surface[^"]*text-marquee-label/);
  assert.match(marquee, /gap-10[^"]*pe-10/);
  assert.doesNotMatch(marquee, /ty-eyebrow|justify-around|min-w-\[100vw\]/);
  assert.match(marquee, /Math\.max\(2560, viewport\.clientWidth\)/);
  assert.match(marquee, /width \/ 40/);
  assert.match(marquee, /prefers-reduced-motion: reduce/);
  assert.match(marquee, /\.sequence :global\(\.repeat\) \{ display: none; \}/);
});

test("marquee label's orange on ink meets AA for 16px medium text", () => {
  const tokens = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
  const luminance = (name) => {
    const hex = tokens.match(new RegExp(`--palette-${name}: #([\\da-f]{6})`))[1];
    const [r, g, b] = hex.match(/../g).map((channel) => parseInt(channel, 16) / 255)
      .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  assert.ok((luminance("orange") + 0.05) / (luminance("ink") + 0.05) >= 4.5);
});
