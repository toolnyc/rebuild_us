import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { v2Content } from "../../studio/scripts/content/v2-content.mjs";

test("Home seeds five hero slides without repeating a photo anywhere on the page", () => {
  const manifest = JSON.parse(readFileSync(new URL("../../studio/scripts/content/photos/manifest.json", import.meta.url)));
  const assets = Object.fromEntries(manifest.map((photo) => [photo.key, { assetId: photo.assetId ?? photo.key, alt: photo.alt }]));
  const { documents } = v2Content(assets, "placeholder");
  const home = documents.find((doc) => doc._type === "homePage");
  assert.equal(home.heroSlides.length, 5);
  const photoIds = [];
  const visit = (value) => {
    if (!value || typeof value !== "object") return;
    if (value._type === "editorialImage") photoIds.push(value.asset._ref);
    else Object.values(value).forEach(visit);
  };
  visit(home);
  assert.equal(new Set(photoIds).size, photoIds.length);
  home.heroSlides.slice(1).forEach((slide, index) => {
    assert.equal(slide.headline, `[PLACEHOLDER HEADLINE ${index + 2}]`);
    assert.equal(slide.subcopy, `[PLACEHOLDER SUBCOPY ${index + 2}]`);
    assert.deepEqual(slide.linkCta, { _type: "linkCta", label: "Learn more →", url: "/get-involved" });
    assert.ok(slide.image.alt);
  });
});
