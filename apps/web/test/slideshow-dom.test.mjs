import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import vm from "node:vm";
import { AUTOPLAY_MS, createSlideshow, swipeDirection } from "../src/scripts/slideshow-state.ts";

const source = stripTypeScriptTypes(
  readFileSync(new URL("../src/scripts/slideshow.ts", import.meta.url), "utf8").replace(/^import .*;\n/, ""),
);

function run(block) {
  const slides = [false, true].map((hidden) => ({
    hidden, inert: hidden, attributes: {}, contains: () => false,
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
  }));
  const dots = slides.map((_, index) => ({
    attributes: { "aria-label": `Slide ${index + 1}` },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
    getAttribute(name) { return this.attributes[name]; },
  }));
  let click;
  let timers = 0;
  const controls = {
    hidden: true, querySelectorAll: () => dots, contains: () => true,
    addEventListener(type, listener) { if (type === "click") click = listener; },
  };
  const root = {
    dataset: { block }, matches: () => false, contains: () => false,
    querySelectorAll: () => slides,
    querySelector: (selector) => selector === "[data-slideshow-controls]" ? controls : null,
    addEventListener() {},
  };
  class Element {
    dataset = { direction: "1" };
    closest() { return this; }
  }
  vm.runInNewContext(source, {
    AUTOPLAY_MS, createSlideshow, swipeDirection, Element,
    window: {
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      clearTimeout() {}, setTimeout() { timers++; return timers; },
    },
    document: { activeElement: null, hidden: false, querySelectorAll: () => [root], addEventListener() {} },
  });
  return { slides, dots, timers, next: () => click({ target: new Element() }) };
}

test("testimonial arrows reveal the next quote and hide the previous one", () => {
  const show = run("testimonials");
  show.next();
  assert.equal(show.slides[1].hidden, false);
  assert.equal(show.slides[0].hidden, true);
  assert.equal(show.slides[1].inert, false);
  assert.equal(show.dots[1].attributes["aria-current"], "true");
  show.next();
  assert.equal(show.slides[0].hidden, false);
  assert.equal(show.slides[1].hidden, true);
});

test("testimonials remain manual, while hero slides schedule autoplay", () => {
  assert.equal(run("testimonials").timers, 0);
  assert.equal(run("hero").timers, 1);
});

test("hidden testimonial slides override their grid display, including without JavaScript", () => {
  const css = readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8");
  assert.match(css, /\[data-slide\]\[hidden\][^{]*\{\s*display: none;/);
});
