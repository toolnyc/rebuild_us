import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const page = (route) => readFileSync(new URL(`../dist${route === "/" ? "" : route}/index.html`, import.meta.url), "utf8");
const gated = { skip: !process.env.REBUILD_TEST_CONTENT };

// Attribute-aware tag matcher: class values may contain ">" (Tailwind arbitrary variants).
const TAG = /<[a-zA-Z][^\s>/]*(?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*\s*\/?>/g;
const tags = (html) => [...html.matchAll(TAG)].map((match) => ({ tag: match[0], index: match.index }));
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const has = (tag, name) => new RegExp(`\\s${name}(?=[\\s>/])`).test(tag);

function hero(html) {
  const marker = html.indexOf('data-block="hero"');
  assert.notEqual(marker, -1, "hero section missing");
  return html.slice(html.lastIndexOf("<", marker), html.indexOf("</section>", marker));
}
const heroTags = (html) => tags(hero(html));
const slideTags = (html) => heroTags(html).filter(({ tag }) => has(tag, "data-slide"));
const tabTags = (html) => heroTags(html).filter(({ tag }) => attr(tag, "data-slide-index") !== undefined);
const headings = (html) => [...hero(html).replace(/<!--.*?-->/g, "").matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/g)].map(([, text]) => text.replace(/<[^>]+>/g, "").trim());

test("home hero renders one slide per fixture headline", gated, () => {
  const html = page("/");
  assert.equal(slideTags(html).length, 5);
  assert.deepEqual(headings(html), ["First slide", "Second slide", "Third slide", "Fourth slide", "Fifth slide"]);
});

test("home hero renders exactly one tab per slide, labelled with its headline", gated, () => {
  const html = page("/");
  const tabs = tabTags(html);
  assert.equal(tabs.length, 5);
  assert.deepEqual(tabs.map(({ tag }) => attr(tag, "aria-label")), headings(html));
});

test("exactly one tab carries aria-current=true, and it is the first", gated, () => {
  const current = tabTags(page("/")).filter(({ tag }) => attr(tag, "aria-current") === "true");
  assert.equal(current.length, 1);
  assert.equal(attr(current[0].tag, "data-slide-index"), "0");
});

test("previous and next arrow buttons carry their labels", gated, () => {
  const html = hero(page("/"));
  const previous = tags(html).find(({ tag }) => attr(tag, "data-direction") === "-1");
  const next = tags(html).find(({ tag }) => attr(tag, "data-direction") === "1");
  assert.equal(attr(previous.tag, "aria-label"), "Previous");
  assert.equal(attr(next.tag, "aria-label"), "Next");
});

test("controls render once, outside every slide", gated, () => {
  const html = page("/");
  const controls = tags(html).filter(({ tag }) => has(tag, "data-slideshow-controls"));
  assert.equal(controls.length, 1);
  const lastSlide = slideTags(html).at(-1).index;
  assert.ok(heroTags(html).find(({ tag }) => has(tag, "data-slideshow-controls")).index > lastSlide, "controls must follow the last slide");
  assert.ok(heroTags(html).filter(({ index }) => index < lastSlide).every(({ tag }) => attr(tag, "data-slide-index") === undefined), "no tab inside a slide");
});

test("inactive slides are inert and aria-hidden, the first slide is not", gated, () => {
  const [first, ...rest] = slideTags(page("/"));
  assert.equal(has(first.tag, "inert"), false);
  assert.equal(attr(first.tag, "aria-hidden"), undefined);
  for (const { tag } of rest) {
    assert.equal(has(tag, "inert"), true, tag);
    assert.equal(attr(tag, "aria-hidden"), "true", tag);
  }
});

test("first slide keeps the h1 and eager image, later slides use h2 and lazy images", gated, () => {
  const html = page("/");
  assert.equal([...hero(html).matchAll(/<h1[\s>]/g)].length, 1);
  const [first, second] = slideTags(html);
  const firstSlide = hero(html).slice(first.index, second.index);
  const secondSlide = hero(html).slice(second.index);
  assert.match(firstSlide, /<h1[\s>]/);
  assert.match(firstSlide, /<img[^>]*loading="eager"/);
  assert.doesNotMatch(secondSlide, /<h1[\s>]/);
  assert.match(secondSlide, /<img[^>]*loading="lazy"/);
});

test("the heading precedes the image in the DOM, and the image sits first below md", gated, () => {
  const html = page("/");
  const [first, second] = slideTags(html);
  const firstSlide = hero(html).slice(first.index, second.index);
  const figure = firstSlide.match(/<figure[^>]*>/)[0];
  assert.ok(firstSlide.indexOf("<h1") < firstSlide.indexOf("<figure"), "h1 must come first in the DOM");
  assert.match(figure, /order-first/);
  assert.match(figure, /md:order-none/);
});

test("controls start hidden until the script runs, and the live region starts off", gated, () => {
  const html = hero(page("/"));
  const controls = tags(html).find(({ tag }) => has(tag, "data-slideshow-controls"));
  assert.equal(has(controls.tag, "hidden"), true);
  const live = tags(html).find(({ tag }) => has(tag, "data-slideshow-live"));
  assert.equal(attr(live.tag, "aria-live"), "off");
});

test("Rebuild Us has a single slide and renders no controls or live region", gated, () => {
  const html = page("/rebuild-us");
  assert.equal(slideTags(html).length, 1);
  // Element tags only: the bundled client script also contains these attribute names as text.
  const rendered = tags(html).filter(({ tag }) => ["data-slideshow-controls", "data-slide-index", "data-slideshow-live"].some((name) => has(tag, name)));
  assert.deepEqual(rendered, []);
});

test("crossfade is 0.4s with instant swap under reduced motion", () => {
  const css = source("src/styles/global.css");
  assert.match(css, /\[data-slide\] \{\s*transition: opacity 0\.4s ease, visibility 0\.4s ease;/);
  assert.match(css, /\[data-slide\]\[inert\] \{\s*opacity: 0;\s*visibility: hidden;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\[data-slide\] \{\s*transition: none;/);
});

test("hero image keeps the shaped frame and the 45svh cap, with no inline styles", () => {
  const hero = source("src/components/sections/Hero.astro");
  assert.match(hero, /shape-hero-mask/);
  assert.match(hero, /max-h-\[45svh\]/);
  assert.match(hero, /rounded-\[var\(--radius\)\]/);
  assert.doesNotMatch(hero, /\sstyle="/);
  assert.match(hero, /col-span-full row-start-1/);
});

test("the controls are one row with a tab group and joined arrows", () => {
  const controls = source("src/components/SlideshowControls.astro");
  const interactions = source("src/styles/interactions.css");
  assert.match(controls, /<DirectionalIcon direction="left"/);
  assert.match(controls, /<DirectionalIcon direction="right"/);
  assert.match(interactions, /\.dir-icon-face\s*\{[^}]*width:\s*45px;[^}]*height:\s*40px;/s);
  assert.match(controls, /h-6/);
  assert.match(controls, /-ms-px/);
  assert.doesNotMatch(controls, /bg-veil|rounded-full/);
});

test("hero controls sit above the overlapping slide grid", () => {
  assert.match(source("src/components/sections/Hero.astro"), /<div class="relative z-10 [^"]*">[\s\S]*?<SlideshowControls/);
});

test("the highlight block puts the image first below md, with desktop order unchanged", () => {
  const highlight = source("src/components/sections/HighlightBlock.astro");
  assert.match(highlight, /order-first md:order-none/);
});
