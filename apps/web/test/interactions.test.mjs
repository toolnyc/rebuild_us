import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseButtonLabel } from "../src/lib/button-label.ts";
import {
  computeCarouselDrift,
  computeResumeOffset,
  isHorizontalDragIntent,
  isHorizontalWheelIntent,
  shouldTakeManualControl,
} from "../src/lib/carousel-math.ts";

const read = (path) => readFileSync(new URL(`../dist${path.replace(/\/$/, "")}/index.html`, import.meta.url), "utf8");
const fixture = Boolean(process.env.REBUILD_TEST_CONTENT);

test("parseButtonLabel handles trailing, interior, variation selector, arrow-only, and forced labels", () => {
  assert.deepEqual(parseButtonLabel("Learn more →"), { text: "Learn more", hasArrow: true });
  assert.deepEqual(parseButtonLabel("Learn more   ↗  "), { text: "Learn more", hasArrow: true });
  assert.deepEqual(parseButtonLabel("Watch the Film →\uFE0F"), { text: "Watch the Film", hasArrow: true });
  assert.deepEqual(parseButtonLabel("Step 1 → Step 2 →"), { text: "Step 1 → Step 2", hasArrow: true });
  assert.deepEqual(parseButtonLabel("Step 1 → Step 2"), { text: "Step 1 → Step 2", hasArrow: false });
  assert.deepEqual(parseButtonLabel("Plain button"), { text: "Plain button", hasArrow: false });
  assert.deepEqual(parseButtonLabel("Donate", true), { text: "Donate", hasArrow: true });
  assert.deepEqual(parseButtonLabel("Donate →", true), { text: "Donate", hasArrow: true });
  assert.deepEqual(parseButtonLabel("→"), { text: "→", hasArrow: false });
  assert.deepEqual(parseButtonLabel("  ↗  "), { text: "↗", hasArrow: false });
  assert.deepEqual(parseButtonLabel("→", true), { text: "→", hasArrow: false });
  assert.deepEqual(parseButtonLabel("   "), { text: "", hasArrow: false });
});

test("computeCarouselDrift matches exact photo, logo, limited, and zero overflow examples", () => {
  // 400 px photo with ample overflow: 0 / 100 / 200 px at entry / center / exit.
  const photoBase = { scrollWidth: 1800, clientWidth: 1000, firstCardWidth: 400, trackHeight: 400, viewportHeight: 800 };
  assert.equal(computeCarouselDrift({ ...photoBase, trackTop: 800 }).target, 0);
  assert.equal(computeCarouselDrift({ ...photoBase, trackTop: 200 }).target, 100);
  assert.equal(computeCarouselDrift({ ...photoBase, trackTop: -400 }).target, 200);
  // Clamped outside viewport range
  assert.equal(computeCarouselDrift({ ...photoBase, trackTop: 1200 }).target, 0);
  assert.equal(computeCarouselDrift({ ...photoBase, trackTop: -900 }).target, 200);
  // Reversible: same progress yields exact same position
  assert.equal(computeCarouselDrift({ ...photoBase, trackTop: 200 }).target, 100);

  // 267 px logo with ample overflow: 0 / 66.75 / 133.5 px
  const logoBase = { scrollWidth: 1600, clientWidth: 1000, firstCardWidth: 267, trackHeight: 200, viewportHeight: 800 };
  assert.equal(computeCarouselDrift({ ...logoBase, trackTop: 800 }).target, 0);
  assert.equal(computeCarouselDrift({ ...logoBase, trackTop: 300 }).target, 66.75);
  assert.equal(computeCarouselDrift({ ...logoBase, trackTop: -200 }).target, 133.5);

  // Limited overflow (60 px): midpoint 30 px, end 60 px
  const limited = { scrollWidth: 1060, clientWidth: 1000, firstCardWidth: 400, trackHeight: 400, viewportHeight: 800 };
  assert.equal(computeCarouselDrift({ ...limited, trackTop: 200 }).target, 30);
  assert.equal(computeCarouselDrift({ ...limited, trackTop: -400 }).target, 60);

  // Zero overflow
  assert.equal(computeCarouselDrift({ ...photoBase, scrollWidth: 900, trackTop: 200 }).target, 0);
});

test("manual ownership and intent helpers distinguish own writes from user input", () => {
  assert.equal(shouldTakeManualControl(null, 50), false);
  assert.equal(shouldTakeManualControl(100, 100.8), false);
  assert.equal(shouldTakeManualControl(100, 101.5), false);
  assert.equal(shouldTakeManualControl(100, 105), true);
  assert.equal(shouldTakeManualControl(100, 0, 0), false);
  assert.equal(shouldTakeManualControl(100, 40, 40), false);
  assert.equal(shouldTakeManualControl(100, 20, 40), true);

  assert.equal(isHorizontalWheelIntent(12, 2, false), true);
  assert.equal(isHorizontalWheelIntent(2, 12, false), false);
  assert.equal(isHorizontalWheelIntent(0, 12, true), true);
  assert.equal(isHorizontalWheelIntent(0, 0, true), false);

  assert.equal(isHorizontalDragIntent(7, 2), true);
  assert.equal(isHorizontalDragIntent(5, 2), false);
  assert.equal(isHorizontalDragIntent(8, 12), false);
});

test("computeResumeOffset interpolates smoothly from anchor toward endpoints", () => {
  assert.equal(computeResumeOffset(0.5, 200, 0.5, 40), 40);
  assert.equal(computeResumeOffset(1, 200, 0.5, 40), 200);
  assert.equal(computeResumeOffset(0, 200, 0.5, 40), 0);
  assert.equal(computeResumeOffset(0.75, 200, 0.5, 40), 120);
  assert.equal(computeResumeOffset(0.25, 200, 0.5, 40), 20);
});

if (fixture) {
  test("built V2 fixture pages satisfy interaction DOM contracts in both locales", () => {
    for (const prefix of ["", "/es"]) {
      const home = read(`${prefix}/`);
      const rebuild = read(`${prefix}/rebuild-us`);
      const involved = read(`${prefix}/get-involved`);
      const donate = read(`${prefix}/donate`);
      const archive = read(`${prefix}/newsroom/archive`);
      const archiveP2 = read(`${prefix}/newsroom/archive/page/2`);
      const newsroom = read(`${prefix}/newsroom`);

      // No carousel control buttons anywhere
      for (const html of [home, rebuild]) {
        assert.doesNotMatch(html, /data-carousel-controls/);
        assert.match(html, /data-photo-carousel[\s\S]*?<ul[^>]*data-track[^>]*tabindex="0"/);
      }

      // Localized accessible names on tracks without heading
      assert.match(home, prefix ? /aria-label="Fotos"/ : /aria-label="Photos"/);
      assert.match(rebuild, prefix ? /aria-label="Fotos"/ : /aria-label="Photos"/);
      // Partner destinations intact on Rebuild Us
      assert.match(rebuild, /href="https:\/\/example\.com\/partner"/);

      // Hero controls only on multi-slide home, absent on single-slide rebuild-us
      assert.equal((home.match(/<div[^>]*data-slideshow-controls/g) ?? []).length, 1);
      assert.equal((home.match(/<button[^>]*data-dir-trigger/g) ?? []).length, 2);
      assert.doesNotMatch(rebuild.match(/data-block="hero"[\s\S]*?<\/section>/)?.[0] ?? "", /<div[^>]*data-slideshow-controls/);

      // Header Donate has exactly one decorative arrow swap wrapper
      const nav = home.match(/<header\b[^>]*data-block="nav"[\s\S]*?<\/header>/)?.[0] ?? "";
      assert.equal((nav.match(/class="btn-arrow-swap"/g) ?? []).length, 1);

      // Announcement remains a redraw text link without arrow swap
      const ann = home.match(/data-announcement[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? "";
      assert.match(ann, /<span><a [^>]*class="link-redraw"/);
      assert.doesNotMatch(ann, /btn-arrow-swap/);

      // Linked marquee item uses redraw underline
      assert.match(home, /href="https:\/\/example\.com\/watch"[^>]*link-redraw/);

      // Suffixed text CTAs stripped trailing arrow and got swap wrapper; plain button did not
      assert.match(home, prefix ? /Más información<span class="btn-arrow-swap"/ : /Learn more<span class="btn-arrow-swap"/);
      assert.match(home, prefix ? /Ver la película<span class="btn-arrow-swap"/ : /Watch the Film<span class="btn-arrow-swap"/);
      assert.match(home, prefix ? /Botón simple<\/a>/ : /Plain button<\/a>/);
      assert.doesNotMatch(home, /Plain button<span class="btn-arrow-swap"/);

      // Donation cards: link mode has decorative directional face & reveal title; checkout mode has iconOnly buttons
      assert.match(involved, /href="(?:\/es)?\/donate#association"[^>]*data-dir-trigger/);
      assert.match(involved, /href="(?:\/es)?\/donate#rebuild-us"[^>]*data-dir-trigger/);
      assert.equal((involved.match(/class="link-reveal"/g) ?? []).length >= 2, true);
      assert.equal((donate.match(/data-fundraise-up-campaign="[^"]+"/g) ?? []).length, 2);
      assert.match(donate, /<button\b(?=[^>]*class="dir-icon-host\b)(?=[^>]*data-dir-trigger)[^>]*data-fundraise-up-campaign="MOCK-DONATE"/);

      // Pagination uses directional icon controls
      assert.match(archive, /<a\b(?=[^>]*class="dir-icon-host\b)[^>]*rel="next"/);
      assert.doesNotMatch(archive, /rel="prev"/);
      assert.match(archiveP2, /<a\b(?=[^>]*class="dir-icon-host\b)[^>]*rel="prev"/);
      assert.doesNotMatch(archiveP2, /rel="next"/);

      // Newsroom titles use reveal spans inside headings
      assert.match(newsroom, /<h3 class="ty-news-title"><span class="link-reveal">/);
      assert.match(newsroom, /<h3 class="ty-serif-sm"><span class="link-reveal">/);
    }
  });
}
