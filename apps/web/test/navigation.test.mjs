import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const links = (html) => [...html.matchAll(/<a ([^>]*href="([^"]+)"[^>]*)>([\s\S]*?)<\/a>/g)]
  .filter(([, attrs]) => !/aria-label="Rebuild — (?:Home|Inicio)"/.test(attrs))
  .map(([, , path, inner]) => {
    const label = inner
      .replace(/<svg\b[\s\S]*?<\/svg>/g, "")
      .replace(/<[^>]+>/g, "")
      .replaceAll("&amp;", "&")
      .trim();
    return [path, label];
  })
  .filter(([, label]) => label.length > 0);
const headings = (html) => [...html.matchAll(/<h2[^>]*>([^<]*)<\/h2>/g)].map(([, label]) => label);

for (const prefix of ["", "/es"]) {
  test(`header and footer follow the approved sitemap: ${prefix || "/"}`, { skip: !process.env.REBUILD_TEST_CONTENT }, () => {
    const html = readFileSync(new URL(`../dist${prefix}/index.html`, import.meta.url), "utf8");
    const nav = html.match(/<header\b[^>]*data-block="nav"[\s\S]*?<\/header>/)?.[0] ?? "";
    const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? "";
    const resources = prefix ? "Recursos" : "Resources";

    assert.doesNotMatch(nav, /data-nav-trigger|data-nav-group|Get Help|Membership Hub/);
    assert.match(nav, new RegExp(`href="${prefix}/"[^>]*><svg`));
    assert.deepEqual(links(nav), [
      [`${prefix}/get-involved`, "Get Involved"],
      [`${prefix}/resources`, resources],
      [`${prefix}/newsroom`, "Newsroom"],
      [`${prefix}/rebuild-us`, "Rebuild Us Fund"],
      [`${prefix}/donate`, "Donate"],
    ]);

    assert.deepEqual(headings(footer), [
      "Rebuild: The National Disaster Survivors Association",
      "Rebuild Us Fund",
      prefix ? "Participa" : "Help us rebuild",
    ]);
    assert.deepEqual(links(footer), [
      [`${prefix}/resources`, resources],
      [`${prefix}/membership-hub`, "Membership Hub"],
      [`${prefix}/get-involved`, "Get Involved"],
      [`${prefix}/newsroom`, "Newsroom"],
      [`${prefix}/rebuild-us`, "Rebuild Us Fund"],
      [`${prefix}/rebuild-us/privacy`, "RUF Privacy Policy"],
      [`${prefix}/donor-policy`, "RUF Donor Disclosures"],
      [`${prefix}/donate`, "Donate"],
      [`${prefix}/privacy`, "Privacy Policy"],
      [`${prefix}/terms`, "Terms of Use"],
      [`${prefix}/donor-policy`, "Donor Policy & Disclosures"],
      [`${prefix}/accessibility`, "Accessibility"],
      [prefix ? "/" : "/es/", prefix ? "English" : "Español"],
    ]);
    assert.doesNotMatch(nav + footer, /\/network|#chapters|#membership|#volunteer|sanity\.studio/);
    const navElement = nav.match(/<nav\b[\s\S]*?<\/nav>/)?.[0] ?? "";
    const close = navElement.match(/<button [^>]*data-menu-close[^>]*>([^<]+)<\/button>/);
    assert.equal(close?.[1], prefix ? "Cerrar" : "Close");
    assert.doesNotMatch(nav, /data-language-switch/);
  });
}
