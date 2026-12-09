import { isIndexable } from "../lib/environment";

export const prerender = true;

export function GET(): Response {
  const body = isIndexable()
    ? "User-agent: *\nAllow: /\n\nSitemap: https://www.rebuild.us/sitemap.xml\n"
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
