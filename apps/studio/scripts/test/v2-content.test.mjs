import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { v2Content } from "../content/v2-content.mjs";

const manifest = JSON.parse(await readFile(new URL("../content/photos/manifest.json", import.meta.url), "utf8"));
const photos = Object.fromEntries(manifest.map(({ key, assetId, file, alt }) => [key, { assetId: assetId ?? file, alt }]));
const placeholder = "square.jpg";
const { documents, announcement, resources } = v2Content(photos, placeholder);
const byId = (id) => documents.find((doc) => doc._id === id);

function editorialImages(value) {
  if (!value || typeof value !== "object") return [];
  if (value._type === "editorialImage") return [value];
  return Object.values(value).flatMap(editorialImages);
}

function checkImages(page, docs, count) {
  const images = docs.flatMap(editorialImages);
  assert.equal(images.length, count, `${page} image count`);
  assert.equal(new Set(images.map((image) => image.asset._ref)).size, count, `${page} repeats a photo`);
  for (const { asset, alt } of images) {
    const photo = manifest.find((entry) => (entry.assetId ?? entry.file) === asset._ref);
    assert.ok(photo, `${page} uses an unlisted photo`);
    assert.equal(alt, photo.alt);
  }
}

test("manifest identifies five existing photos and ten compact Unsplash files", async () => {
  assert.equal(Object.keys(photos).length, manifest.length);
  assert.equal(manifest.filter(({ assetId }) => assetId).length, 5);
  const stock = manifest.filter(({ file }) => file);
  assert.equal(stock.length, 10);
  for (const { file, sourceUrl, photographer, alt } of stock) {
    assert.match(sourceUrl, /^https:\/\/unsplash\.com\/photos\//);
    assert.ok(photographer.trim());
    assert.ok(alt.trim());
    assert.match(file, /\.jpg$/);
    const { size } = await stat(new URL(`../content/photos/${file}`, import.meta.url));
    assert.ok(size > 0 && size <= 600_000, `${file}: ${size} bytes`);
  }
});

test("each page uses the required number of distinct photos and honest alt text", () => {
  assert.equal(byId("homePage").heroSlides.length, 5);
  for (const [id, count] of Object.entries({
    homePage: 14, // Round 2 adds four distinct hero photos to the original ten.
    rebuildUsPage: 10,
    getInvolvedPage: 5,
    donatePage: 2,
    membershipHubPage: 1,
    "utility-privacy": 1,
    "utility-rebuild-us-privacy": 1,
    "utility-terms": 1,
    "utility-donor-policy": 1,
    "utility-accessibility": 4,
  })) {
    checkImages(id, [byId(id)], count);
  }
  checkImages("Resources", [resources], 1);
  const latest = documents.filter((doc) => doc._type === "newsArticle" && doc.stream === "latest")
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  assert.equal(latest.length, 12);
  const newsroom = byId("newsroomPage");
  const cards = (stories) => stories.map(({ heroImage }) => heroImage);
  checkImages("Newsroom", [newsroom, ...cards(latest.slice(0, 3))], 4);
  checkImages("News Archive, page 1", [newsroom, ...cards(latest.slice(0, 9))], 10);
  checkImages("News Archive, page 2", [newsroom, ...cards(latest.slice(9))], 4);
  for (const [index, story] of latest.entries()) checkImages(story._id, [story], index === 0 ? 4 : 1);
});

test("only partner logos and Membership Hub icons retain the gray placeholder", () => {
  const partners = documents.filter((doc) => doc._type === "partner");
  const hub = byId("membershipHubPage").hubCards;
  assert.equal(partners.length, 9);
  assert.equal(hub.length, 3);
  for (const { asset } of [...partners.map(({ logo }) => logo), ...hub.map(({ icon }) => icon)]) {
    assert.equal(asset._ref, placeholder);
  }
  assert.ok(byId("rebuildUsPage").testimonials.every(({ image }) => !image));
});

test("staging uses the generic membership form and announcement", () => {
  assert.equal(byId("getInvolvedPage").membershipForm.formSrc, "https://act.rebuild.us/web/embed");
  const override = "https://act.rebuild.us/example/embed";
  assert.equal(v2Content(photos, placeholder, { getInvolvedFormSrc: override }).documents
    .find((doc) => doc._id === "getInvolvedPage").membershipForm.formSrc, override);
  assert.deepEqual(announcement, {
    showAnnouncement: true,
    announcementText: "Supporting survivors of Hurricane Isaias in Florida with clean up, resources, and hope!",
    announcementCtaLabel: "Learn more →",
    announcementDestination: "/newsroom",
  });
});
