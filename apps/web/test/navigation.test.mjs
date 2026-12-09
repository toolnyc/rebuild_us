import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const links = (html) => [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)]
  .map(([, path, label]) => [path, label.trim().replaceAll("&amp;", "&")]);
const headings = (html) => [...html.matchAll(/<h2[^>]*>([^<]*)<\/h2>/g)].map(([, label]) => label);
const triggers = (html) => [...html.matchAll(/<button [^>]*data-nav-trigger[^>]*>\s*<span[^>]*>([^<]+)<\/span>/g)].map(([, label]) => label);

for (const prefix of ["", "/es"]) {
  test(`header and footer follow the approved sitemap: ${prefix || "/"}`, { skip: !process.env.REBUILD_TEST_CONTENT }, () => {
    const html = readFileSync(new URL(`../dist${prefix}/index.html`, import.meta.url), "utf8");
    const nav = html.match(/<header\b[^>]*data-block="nav"[\s\S]*?<\/header>/)?.[0] ?? "";
    const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? "";
    const resources = prefix ? "Recursos" : "Resources";
    assert.deepEqual(triggers(nav), ["Get Help"]);
    const trigger = nav.match(/<button [^>]*data-nav-trigger[^>]*>/)[0];
    const controls = trigger.match(/aria-controls="([^"]+)"/)[1];
    assert.match(trigger, /aria-expanded="false"/);
    assert.match(nav, new RegExp(`<ul id="${controls}"`));
    assert.match(nav, new RegExp(`href="${prefix}/"[^>]*><img`));
    assert.deepEqual(links(nav), [
      [`${prefix}/resources`, resources], [`${prefix}/membership-hub`, "Membership Hub"],
      [`${prefix}/get-involved`, "Get Involved"], [`${prefix}/newsroom`, "Newsroom"],
      [`${prefix}/rebuild-us`, "Rebuild Us"], [`${prefix}/donate`, "Donate"],
    ]);
    assert.deepEqual(headings(footer), ["Rebuild: The National Disaster Survivors Association", "Rebuild Us", prefix ? "Participa" : "Get Involved"]);
    assert.deepEqual(links(footer), [
      [`${prefix}/resources`, resources], [`${prefix}/membership-hub`, "Membership Hub"], [`${prefix}/newsroom`, "Newsroom"],
      [`${prefix}/rebuild-us`, "Rebuild Us Home"], [`${prefix}/rebuild-us/privacy`, "Privacy Policy"], [`${prefix}/donor-policy`, "Donor Policy & Disclosures"],
      [`${prefix}/get-involved#membership`, "Membership"], [`${prefix}/get-involved#volunteer`, "Volunteer"], [`${prefix}/donate`, "Donate"],
      [`${prefix}/privacy`, "Privacy Policy"], [`${prefix}/terms`, "Terms of Use"], [`${prefix}/donor-policy`, "Donor Policy & Disclosures"],
      [`${prefix}/accessibility`, "Accessibility"], [prefix ? "/" : "/es/", prefix ? "English" : "Español"],
    ]);
    assert.doesNotMatch(nav + footer, /\/network|#chapters|sanity\.studio/);
    const navElement = nav.match(/<nav\b[\s\S]*?<\/nav>/)?.[0] ?? "";
    const close = navElement.match(/<button [^>]*data-menu-close[^>]*>([^<]+)<\/button>/);
    assert.equal(close?.[1], prefix ? "Cerrar" : "Close");
    assert.match(nav, /<span class="nav-group-label[^"]*"[^>]*>Get Help<\/span>/);
    assert.doesNotMatch(nav, /data-language-switch/);
  });
}
