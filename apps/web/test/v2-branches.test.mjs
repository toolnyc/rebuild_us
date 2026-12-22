import { test } from "node:test";
import assert from "node:assert/strict";
import {
  deriveCategoryKey,
  filterHeroFilmCta,
  normalizeDonateCards,
  playableVideos,
  usableExistingMembersLockup,
} from "../src/lib/v2-helpers.ts";
import { localize } from "../src/lib/i18n.ts";

const block = (text) => ({ _type: "block", _key: text, style: "normal", markDefs: [], children: [{ _type: "span", _key: "s", text, marks: [] }] });

test("usableExistingMembersLockup accepts valid mailto and rejects incomplete rows", () => {
  const valid = {
    heading: "Existing members",
    body: [block("Need help with your membership?")],
    linkCta: { label: "Email member support", url: "mailto:support@rebuild.us" },
  };
  assert.equal(usableExistingMembersLockup(valid)?.linkCta?.url, "mailto:support@rebuild.us");
  assert.equal(usableExistingMembersLockup(undefined), undefined);
  assert.equal(usableExistingMembersLockup({ ...valid, heading: "  " }), undefined);
  assert.equal(usableExistingMembersLockup({ ...valid, body: [] }), undefined);
  assert.equal(usableExistingMembersLockup({ ...valid, linkCta: { label: "Help", url: "https://example.com" } }), undefined);
  assert.equal(usableExistingMembersLockup({ ...valid, linkCta: { label: " ", url: "mailto:support@rebuild.us" } }), undefined);

  const bilingual = localize({
    heading: "Existing members",
    headingEs: " ",
    body: [block("Need help?")],
    bodyEs: [],
    linkCta: { label: "Email support", labelEs: "", url: "mailto:support@rebuild.us" },
  }, "es");
  assert.equal(usableExistingMembersLockup(bilingual)?.heading, "Existing members");
});

test("normalizeDonateCards preserves order, deduplicates entities, and filters invalid entries", () => {
  const reversed = normalizeDonateCards([
    { entity: "rebuild-us", title: "Fund", note: "Note", ctaLabel: "Give" },
    { entity: "association", title: "Assoc", note: "Note", ctaLabel: "Give" },
    { entity: "rebuild-us", title: "Duplicate Fund", note: "Ignored", ctaLabel: "Give" },
    { entity: "unknown", title: "Bad", note: "Ignored", ctaLabel: "Give" },
  ]);
  assert.deepEqual(reversed.map((c) => c.entity), ["rebuild-us", "association"]);
  assert.equal(reversed[0].title, "Fund");

  const one = normalizeDonateCards([{ entity: "association", title: "Only Assoc", note: "", ctaLabel: "Give" }]);
  assert.deepEqual(one.map((c) => c.entity), ["association"]);

  assert.deepEqual(normalizeDonateCards([]), []);
});

test("playableVideos gates video library and removes broken /resources#videos hero CTA", () => {
  const invalidOnly = [{ title: "Bad", youtubeUrl: "https://www.youtube.com" }];
  assert.deepEqual(playableVideos(invalidOnly), []);

  const slides = [
    { headline: "Hero", linkCta: { label: "Watch the Film →", url: "/resources#videos" } },
    { headline: "Hero Slash", linkCta: { label: "Ver el video", url: "/es/resources/#videos" } },
  ];
  assert.equal(filterHeroFilmCta(slides, false)[0].linkCta, undefined);
  assert.equal(filterHeroFilmCta(slides, false)[1].linkCta, undefined);
  assert.equal(filterHeroFilmCta(slides, true)[0].linkCta?.url, "/resources#videos");
});

test("deriveCategoryKey maps canonical English categories before localization", () => {
  assert.equal(deriveCategoryKey("Report"), "report");
  assert.equal(deriveCategoryKey("Article"), "article");
  assert.equal(deriveCategoryKey("Press Release"), "press-release");
  assert.equal(deriveCategoryKey("Informe"), "other");
});
