import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const fixture = Boolean(process.env.REBUILD_TEST_CONTENT);
const origin = "https://www.rebuild.us";
const file = (path) => new URL(`../dist${path.replace(/\/$/, "")}/index.html`, import.meta.url);
const read = (path) => readFileSync(file(path), "utf8");
const sitemap = readFileSync(new URL("../dist/sitemap.xml", import.meta.url), "utf8");
const englishPaths = ["/", "/resources", "/membership-hub", "/get-involved", "/newsroom", "/newsroom/archive", "/rebuild-us", "/donate", "/privacy"];
if (fixture) englishPaths.push("/rebuild-us/privacy", "/terms", "/donor-policy", "/accessibility", "/newsroom/archive/page/2",
  ...Array.from({ length: 11 }, (_, i) => `/newsroom/story-${i + 1}`));

test("all indexable routes are paired, canonical, uniquely described, and listed", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const en of englishPaths) {
    const es = `/es${en}`;
    for (const [lang, path, other] of [["en", en, es], ["es", es, en]]) {
      const html = read(path);
      assert.ok(html.includes(`<html lang="${lang}">`), path);
      assert.ok(html.includes(`<link rel="canonical" href="${origin}${path}">`), path);
      for (const [tag, url] of [["en", en], ["es", es], ["x-default", en]]) {
        assert.ok(html.includes(`hreflang="${tag}" href="${origin}${url}"`), path);
      }
      const switches = [...html.matchAll(/<a [^>]*data-language-switch[^>]*>/g)];
      assert.equal(switches.length, 1, path);
      assert.ok(switches.every(([link]) => link.includes(`href="${other}"`)), path);
      assert.ok(sitemap.includes(`<loc>${origin}${path}</loc>`), path);
      const title = html.match(/<title>(.*?)<\/title>/)?.[1];
      const description = html.match(/name="description" content="([^"]+)"/)?.[1];
      assert.ok(title && !titles.has(title), `duplicate/missing title at ${path}`);
      assert.ok(description && !descriptions.has(description), `duplicate/missing description at ${path}`);
      titles.add(title);
      descriptions.add(description);
      for (const field of ["og:title", "og:description", "og:url", "twitter:card", "twitter:title", "twitter:description"]) {
        assert.ok(html.includes(`="${field}"`), `${path}: ${field}`);
      }
      const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
      assert.equal(ld["@context"], "https://schema.org");
      const [organization, website, page] = ld["@graph"];
      assert.equal(organization["@type"], "Organization");
      assert.equal(website["@type"], "WebSite");
      assert.equal(page.url, origin + path);
      assert.equal(page.inLanguage, lang);
      assert.equal(page.isPartOf["@id"], website["@id"]);
      assert.equal(page.publisher["@id"], organization["@id"]);
      const type = en.startsWith("/newsroom/story-") ? "NewsArticle"
        : en.startsWith("/newsroom") ? "CollectionPage" : "WebPage";
      assert.equal(page["@type"], type);
      if (type === "NewsArticle") {
        assert.ok(page.headline && page.image && page.datePublished && page.author && page.mainEntityOfPage);
        assert.match(html, /property="og:image"/);
      }
    }
  }
  if (fixture) assert.equal([...sitemap.matchAll(/<loc>/g)].length, englishPaths.length * 2);
});

test("unlisted PDFs and the English-first 404 are absent from the sitemap", () => {
  assert.doesNotMatch(sitemap, /\/(?:404|share\/)/);
  const html = readFileSync(new URL("../dist/404.html", import.meta.url), "utf8");
  assert.match(html, /<html lang="en">/);
  assert.match(html, /name="robots" content="noindex"/);
  assert.doesNotMatch(html, /rel="canonical"/);
});

if (fixture) {
  test("streams and archive limit cards, use stable order, and reject invalid paths", () => {
    for (const prefix of ["", "/es"]) {
      const newsroom = read(`${prefix}/newsroom`);
      const archive = read(`${prefix}/newsroom/archive`);
      const page2 = read(`${prefix}/newsroom/archive/page/2`);
      const storyRoutes = (html) => [...html.matchAll(/href="(?:\/es)?\/newsroom\/story-(\d+)"/g)].map((match) => Number(match[1]));
      assert.deepEqual(storyRoutes(newsroom), [1, 2, 3, 4, 5, 6]);
      assert.deepEqual(storyRoutes(archive), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
      assert.deepEqual(storyRoutes(page2), [10, 11]);
      assert.match(archive, prefix ? /Página 1 de 2/ : /Page 1 of 2/);
      assert.match(page2, prefix ? /Página 2 de 2/ : /Page 2 of 2/);
      assert.match(archive, new RegExp(`rel="next"[^>]*href="${prefix}/newsroom/archive/page/2"`));
      assert.match(page2, new RegExp(`rel="prev"[^>]*href="${prefix}/newsroom/archive"`));
      for (const stream of ["press"]) {
        const cards = [...newsroom.matchAll(new RegExp(`href="https://example.com/${stream}-(\\d+)" target="_blank" rel="noopener"`, "g"))];
        assert.deepEqual(cards.map((card) => Number(card[1])), [1, 2, 3, 4]);
        assert.match(newsroom, /Fixture press outlet/);
        for (const [tag] of cards) {
          const cardBody = newsroom.slice(newsroom.indexOf(tag)).split("</a>", 1)[0];
          assert.doesNotMatch(cardBody, /<img\b/);
        }
        assert.doesNotMatch(archive + page2, new RegExp(`example.com/${stream}`));
      }
      for (const path of ["/newsroom/social-1", "/newsroom/press-1", "/newsroom/archive/page/1",
        "/newsroom/archive/page/0", "/newsroom/archive/page/3", "/newsroom/archive/page/abc", "/not-a-utility"]) {
        assert.equal(existsSync(file(prefix + path)), false, prefix + path);
      }
      assert.doesNotMatch(archive, /Reserved route collision/);
    }
  });

  test("empty Spanish values fall back without filtering items or losing rich content", () => {
    const resources = read("/es/resources");
    assert.match(resources, /Untranslated guide/);
    assert.match(resources, /https:\/\/example.com\/guide-en.pdf/);
    assert.match(resources, /Guía traducida/);
    assert.match(resources, /https:\/\/example.com\/second-es.pdf/);
    assert.match(resources, /Fallback video/);
    assert.doesNotMatch(resources, /Invalid video URL/);
    const home = read("/es/");
    assert.match(home, /Fallback photo card/);
    assert.match(home, /href="\/es\/resources"/);
    assert.match(home, /Reusable headline/);
    assert.match(home, /Fixture announcement/);
    assert.match(home, /Weather watch/);
    const story = read("/es/newsroom/story-1");
    assert.match(story, /Historia de prueba/);
    assert.match(story, /<h2>Story 1 body heading<\/h2>/);
    assert.match(story, /<li>List item<\/li>/);
    assert.match(story, /Leyenda/);
    assert.match(story, /alt="Imagen de prueba"/);
    assert.match(story, /alt="Fixture image"/);
    assert.match(story, /Newsroom signup override/);
    const pdf = read("/es/share/fixture-pdf");
    assert.match(pdf, /Fallback PDF/);
    assert.match(pdf, /<a [^>]*href="[^"]*share-en\.pdf"[^>]*target="_blank" rel="noopener"/);
  });

  test("rendered CTAs encode link versus popup and keep independent embed campaigns", () => {
    const html = read("/es/get-involved");
    for (const prefix of ["", "/es"]) {
      for (const path of englishPaths) {
        const page = read(prefix + path);
        const campaigns = [...page.matchAll(/data-fundraise-up-campaign="([^"]+)"/g)].map(([, id]) => id);
        assert.deepEqual(campaigns, path === "/donate" ? ["MOCK-DONATE", "MOCK-REBUILD-US"] : [], prefix + path);
      }
    }
    const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? "";
    assert.match(main, /href="\/es\/donate#association"/);
    assert.match(main, /href="\/es\/donate#rebuild-us"/);
    const donateHtml = read("/es/donate");
    assert.equal([...donateHtml.matchAll(/id="association"/g)].length, 1);
    assert.equal([...donateHtml.matchAll(/id="rebuild-us"/g)].length, 1);
    assert.match(read("/es/privacy"), /href="\/es\/rebuild-us\/privacy"[^>]*>Rebuild Us Privacy Policy/);
    assert.match(read("/es/rebuild-us/privacy"), /href="\/es\/privacy"[^>]*>Association Privacy Policy/);
    for (const anchor of ["membership", "volunteer", "donate"]) {
      assert.match(html, new RegExp(`id="${anchor}"`));
      assert.match(html, new RegExp(`href="#${anchor}"`));
    }
    assert.match(html, /data-form-embed(?:="true")? data-campaign-id="MOCK-MEMBER"/);
    assert.match(html, /data-form-embed(?:="true")? data-campaign-id="MOCK-VOLUNTEER"/);
    assert.match(html, /volunteer\/embed\?existing=1&(?:amp;)?locale=es/);
    assert.match(read("/membership-hub"), /href="https:\/\/example.com\/membership" target="_blank"/);
    assert.match(read("/es/resources"), /<a [^>]*href="https:\/\/example.com\/guide-en.pdf"[^>]*target="_blank" rel="noopener"/);
    assert.doesNotMatch(read("/es/resources"), /<a [^>]*href="\/es\/resources"[^>]*target=/);
    assert.match(read("/rebuild-us"), /<a [^>]*href="https:\/\/example.com\/partner"[^>]*target="_blank" rel="noopener"/);
    assert.doesNotMatch(read("/es/privacy").match(/<a [^>]*href="mailto:contact@example.com"[^>]*>/)[0], /target=/);
    assert.match(read("/").match(/<a [^>]*aria-label="Instagram"[^>]*>/)[0], /target="_blank"/);
    assert.match(read("/"), /<a [^>]*href="https:\/\/example.com\/rich"[^>]*target="_blank"/);
  });
}
