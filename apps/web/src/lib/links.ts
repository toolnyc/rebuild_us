export const SITE_ORIGIN = "https://www.rebuild.us";

export type LinkAttrs = { target?: "_blank"; rel?: "noopener" };

const siteUrl = new URL(SITE_ORIGIN);
const siteHosts = new Set([siteUrl.hostname, siteUrl.hostname.replace(/^www\./, "")]);

// Off-site links and file links open in a new tab (D11). Internal pages, hashes, and mail/phone links do not.
export function linkAttrs(href?: string | null): LinkAttrs {
  const value = href?.trim();
  if (!value) return {};
  let url: URL;
  try {
    url = new URL(value, siteUrl);
  } catch {
    return {};
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return {};
  const offSite = !siteHosts.has(url.hostname);
  return offSite || /\.pdf$/i.test(url.pathname) ? { target: "_blank", rel: "noopener" } : {};
}
