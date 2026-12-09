import { test } from "node:test";
import assert from "node:assert/strict";
import { AUTOPLAY_MS, SWIPE_MIN_PX, createSlideshow, swipeDirection, wrap } from "../src/scripts/slideshow-state.ts";

test("autoplay advances every 6 seconds", () => {
  assert.equal(AUTOPLAY_MS, 6000);
});

test("automatic advance wraps from the last slide to the first without going manual", () => {
  const show = createSlideshow(3);
  show.advance();
  show.advance();
  assert.equal(show.current, 2);
  show.advance();
  assert.equal(show.current, 0);
  assert.equal(show.manual, false);
  assert.equal(show.autoplay, true);
});

test("previous from the first slide wraps to the last", () => {
  const show = createSlideshow(5);
  show.step(-1);
  assert.equal(show.current, 4);
});

test("wrap handles negative and overflowing indices", () => {
  assert.equal(wrap(-1, 5), 4);
  assert.equal(wrap(5, 5), 0);
  assert.equal(wrap(2, 5), 2);
});

test("autoplay never starts under reduced motion, and resumes if reduced motion is lifted", () => {
  const show = createSlideshow(3, true);
  assert.equal(show.autoplay, false);
  show.setReducedMotion(false);
  assert.equal(show.autoplay, true);
});

test("hover, focus, hidden and offscreen each pause autoplay until all are released", () => {
  const show = createSlideshow(3);
  show.hold("pointer", true);
  assert.equal(show.autoplay, false);
  show.hold("focus", true);
  show.hold("pointer", false);
  assert.equal(show.autoplay, false);
  show.hold("focus", false);
  assert.equal(show.autoplay, true);
  show.hold("hidden", true);
  assert.equal(show.autoplay, false);
  show.hold("hidden", false);
  show.hold("offscreen", true);
  assert.equal(show.autoplay, false);
  show.hold("offscreen", false);
  assert.equal(show.autoplay, true);
});

test("a manual select stops autoplay for the page view, even after holds release", () => {
  const show = createSlideshow(3);
  show.select(1);
  assert.equal(show.current, 1);
  assert.equal(show.manual, true);
  assert.equal(show.autoplay, false);
  show.hold("pointer", true);
  show.hold("pointer", false);
  assert.equal(show.autoplay, false);
});

test("an arrow step stops autoplay for good", () => {
  const show = createSlideshow(3);
  show.step(1);
  assert.equal(show.current, 1);
  assert.equal(show.autoplay, false);
});

test("a horizontal swipe of at least 40px changes slide", () => {
  assert.equal(SWIPE_MIN_PX, 40);
  assert.equal(swipeDirection(-40, 0), 1);
  assert.equal(swipeDirection(40, 0), -1);
  assert.equal(swipeDirection(-80, -10), 1);
});

test("a shorter swipe or a mostly vertical gesture does not change slide", () => {
  assert.equal(swipeDirection(-39, 0), 0);
  assert.equal(swipeDirection(0, 120), 0);
  assert.equal(swipeDirection(-50, -60), 0);
});
