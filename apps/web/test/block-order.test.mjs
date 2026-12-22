import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const archive = ["secondary-hero", "marquee", "news-grid", "full-bleed"];
const story = ["article-hero", "watching-marquee", "article-body"];
const utility = ["secondary-hero", "marquee", "prose", "lockup", "full-bleed"];

const routes = {
  "/": ["hero", "watching-marquee", "headline", "photo-carousel", "photo-cards", "marquee", "highlight",
    "marquee", "headline", "card-block", "marquee", "resources", "full-bleed"],
  "/resources": ["secondary-hero", "marquee", "resources", "video-library", "full-bleed"],
  "/membership-hub": ["secondary-hero", "marquee", "hub-cards", "full-bleed"],
  "/get-involved": ["full-bleed", "marquee", "secondary-hero", "photo-cards", "marquee", "lockup", "lockup", "email-signup",
    "marquee", "lockup", "email-signup", "marquee", "lockup", "donate-cards", "full-bleed"],
  "/newsroom": ["secondary-hero", "marquee", "news-grid", "press-grid", "full-bleed"],
  "/newsroom/archive": archive,
  "/newsroom/archive/page/2": archive,
  ...Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`/newsroom/story-${i + 1}`, story])),
  "/rebuild-us": ["hero", "marquee", "headline", "photo-carousel", "marquee", "image-text", "image-text", "image-text",
    "full-bleed", "headline", "logo-carousel", "lockup", "marquee", "testimonials", "lockup", "marquee", "headline", "lockup", "lockup", "full-bleed"],
  "/donate": ["secondary-hero", "marquee", "headline", "donate-cards", "marquee", "lockup", "lockup", "lockup", "lockup",
    "full-bleed", "headline", "lockup", "lockup", "full-bleed"],
  "/rebuild-us/privacy": utility,
  "/privacy": utility, "/terms": utility, "/donor-policy": utility, "/accessibility": utility,
};

for (const [route, blocks] of Object.entries(routes)) {
  test(`fixture block order: ${route}`, { skip: !process.env.REBUILD_TEST_CONTENT }, () => {
    const expected = ["timely-line", "nav", ...blocks, "email-signup", "footer"];
    for (const prefix of ["", "/es"]) {
      const path = prefix + route;
      const html = readFileSync(new URL(`../dist${path.replace(/\/$/, "")}/index.html`, import.meta.url), "utf8");
      const actual = [...html.matchAll(/<[^>]+\sdata-block="([^"]+)"/g)].map(([, block]) => block);
      assert.deepEqual(actual, expected, path);
    }
  });
}

test("404 block order and recovery links", { skip: !process.env.REBUILD_TEST_CONTENT }, () => {
  const html = readFileSync(new URL("../dist/404.html", import.meta.url), "utf8");
  const actual = [...html.matchAll(/<[^>]+\sdata-block="([^"]+)"/g)].map(([, block]) => block);
  assert.deepEqual(actual, ["timely-line", "nav", "secondary-hero", "marquee", "email-signup", "footer"]);
  assert.match(html, /href="\/"[^>]*>Back to home<\/a>/);
  assert.match(html, /href="\/resources"[^>]*>Browse resources<\/a>/);
  assert.match(html, /lang="es"[^>]*>[\s\S]*href="\/es\/"/);
  const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? "";
  assert.doesNotMatch(footer, /<a [^>]*data-language-switch/);
});
