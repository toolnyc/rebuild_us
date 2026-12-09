import { createHash } from "node:crypto";
import { lstat, readFile, readdir, rm, symlink } from "node:fs/promises";
import { join, posix } from "node:path";
import { ensure } from "./runtime.mjs";

export const digest = (value) => createHash("sha256").update(value).digest("hex");
const origin = "https://www.rebuild.us";
const robots = `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`;
const fixtureOrStaging = /rebuild-us-staging\.(vercel\.app|sanity\.studio)|cdn\.sanity\.io\/(?:images|files)\/[^/]+\/staging\/|api(?:cdn)?\.sanity\.io\/v[^/]+\/data\/(?:query|mutate)\/staging\b|fixture-pdf|Fixture announcement|Fixture press outlet|MOCK-(?:DONATE|REBUILD-US|MEMBER|VOLUNTEER)/i;
const robotsMeta = /<meta\b[^>]*\bname=["']robots["'][^>]*>/ig;
const noindex = /\bnoindex\b/i;

export async function pointTestsAtCandidate(dist, candidateStatic) {
  if (dist === candidateStatic) return;
  ensure((await lstat(candidateStatic)).isDirectory(), "Candidate static output is not a real directory.");
  const old = await lstat(dist).catch((error) => error.code === "ENOENT" ? null : Promise.reject(error));
  ensure(!old || old.isDirectory() || old.isSymbolicLink(), "Refusing to replace a non-generated dist path.");
  await rm(dist, { recursive: true, force: true });
  await symlink(candidateStatic, dist, "dir");
}

export async function hashOutput(output, forbidden = []) {
  const hash = createHash("sha256");
  async function walk(subdir) {
    const dir = join(output, subdir);
    for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name < b.name ? -1 : 1)) {
      const name = posix.join(subdir, entry.name);
      ensure(!/^\.env(?:[.-]|$)/i.test(entry.name), "Vercel output contains an environment file.");
      if (entry.isDirectory()) {
        await walk(name);
        continue;
      }
      ensure(entry.isFile(), "Vercel output contains a symlink or non-regular file.");
      const value = await readFile(join(output, name));
      ensure(!forbidden.some((secret) => value.includes(secret)), "Vercel output contains a forbidden environment value.");
      // Vercel's routing config legitimately contains the staging-only header
      // hostname. The public static files must not contain staging content.
      if (name.startsWith("static/") && /\.(?:html|css|js|mjs|json|xml|txt|svg)$/i.test(name)) {
        ensure(!fixtureOrStaging.test(value.toString("utf8")), "Vercel output contains fixture or staging evidence.");
      }
      hash.update(`${JSON.stringify(name)}:${digest(value)}\n`);
    }
  }
  ensure((await lstat(output)).isDirectory(), "Missing fresh Vercel output directory.");
  await walk("");
  return hash.digest("hex");
}

const escapeHtml = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const normalize = (value) => value.replace(/\s+/g, " ").trim();
const textFragment = (value) => normalize(escapeHtml(value)).replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const normalizeEntities = (value) => normalize(value).replace(/&#x27;|&apos;|'/gi, "&#39;").replaceAll('"', "&quot;");

export async function inspectStatic(candidateStatic, { v2, headline, projectId, heroAsset }) {
  ensure(typeof headline === "string" && headline.trim(), "Published homepage hero headline is missing.");
  const pages = [["/", "index.html"], ["/es/", "es/index.html"], ["/resources", "resources/index.html"],
    ["/es/resources", "es/resources/index.html"], ["/privacy", "privacy/index.html"], ["/es/privacy", "es/privacy/index.html"]];
  if (v2) pages.push(...["membership-hub", "get-involved", "newsroom", "newsroom/archive", "rebuild-us", "donate"]
    .flatMap((route) => [[`/${route}`, `${route}/index.html`], [`/es/${route}`, `es/${route}/index.html`]]));
  const routes = new Map();
  const read = (name) => readFile(join(candidateStatic, name), "utf8");
  for (const [route, name] of pages) {
    const html = await read(name);
    ensure(html.includes(`<link rel="canonical" href="${origin}${route}">`) &&
      ![...html.matchAll(robotsMeta)].some(([tag]) => noindex.test(tag)), "A production indexable route has unexpected SEO output.");
    if (route === "/") {
      const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "";
      ensure(normalizeEntities(h1.replace(/<[^>]*>/g, "")).includes(textFragment(headline)),
        "Candidate homepage does not render the current production hero headline.");
      if (heroAsset) {
        const asset = /^image-([a-zA-Z0-9]+-\d+x\d+)-([a-zA-Z0-9]+)$/.exec(heroAsset);
        ensure(asset && html.includes(`cdn.sanity.io/images/${projectId}/production/${asset[1]}.${asset[2]}`),
          "Candidate homepage does not render the current production hero image.");
      }
    }
    routes.set(route, { hash: digest(html), status: 200 });
  }
  const sitemap = await read("sitemap.xml");
  const robotsFile = await read("robots.txt");
  ensure(robotsFile === robots, "Production robots.txt is not the indexable response.");
  routes.set("/robots.txt", { hash: digest(robotsFile), status: 200, type: "text/plain" });
  routes.set("/sitemap.xml", { hash: digest(sitemap), status: 200 });
  const notFound = await read("404.html");
  const noindex404 = [...notFound.matchAll(robotsMeta)].filter(([tag]) => noindex.test(tag)).length;
  ensure(v2 ? noindex404 === 1 : noindex404 === 0 && notFound.includes(`<link rel="canonical" href="${origin}/404">`),
    "Production 404 did not preserve its expected SEO behavior.");
  routes.set("/__ci_nonexistent_route__", { hash: digest(notFound), status: 404 });

  async function shares(prefix, directory) {
    const entries = await readdir(join(candidateStatic, directory), { withFileTypes: true })
      .catch((error) => error.code === "ENOENT" ? [] : Promise.reject(error));
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      ensure(/^[a-z0-9-]+$/i.test(entry.name), "Unexpected generated share route slug.");
      const route = `${prefix}/share/${entry.name}`;
      const body = await read(`${directory}/${entry.name}/index.html`);
      ensure(body.includes(`<link rel="canonical" href="${origin}${route}">`) &&
        [...body.matchAll(robotsMeta)].length <= 1 &&
        !sitemap.includes(`<loc>${origin}${route}</loc>`), "A published share route did not preserve its unlisted SEO behavior.");
      // Only one unlisted route per language needs a hosted smoke check.
      if (![...routes.keys()].some((existing) => existing.startsWith(`${prefix}/share/`))) {
        routes.set(route, { hash: digest(body), status: 200 });
      }
    }
  }
  await shares("", "share");
  await shares("/es", "es/share");
  return routes;
}
