import type { APIRoute } from "astro";
import { getSite, localePath, SITE_ORIGIN } from "../lib/v2";
import { buildRoutes } from "../lib/v2-routes";

export const GET: APIRoute = async () => {
  const { articles, utility } = await getSite("en");
  const routes = buildRoutes(articles, utility);
  const entries = routes.map(({ path }) => {
    const en = SITE_ORIGIN + path;
    const es = SITE_ORIGIN + localePath(path, "es");
    const alternates = [["en", en], ["es", es], ["x-default", en]]
      .map(([lang, url]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${url}"/>`).join("");
    return [en, es].map((url) => `<url><loc>${url}</loc>${alternates}</url>`).join("");
  }).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries}</urlset>`, {
    headers: { "Content-Type": "application/xml" },
  });
};
