import type { Copy, Locale } from "./v2";
import { hasContent } from "./i18n";

export type Settings = Partial<Record<string, string | boolean | Copy | { text: string; url?: string }[]>> & {
  showAnnouncement?: boolean;
  currentlyWatching?: { text: string; url?: string }[];
  footerLegalDisclosure?: Copy;
  donateCampaignId?: string;
  rebuildUsCampaignId?: string;
};

export const ui = (settings?: Settings) => (key: string, fallback: string = "") => {
  const value = settings?.[key];
  return typeof value === "string" && hasContent(value) ? value : fallback;
};

export const homeLabel = (locale: Locale) => (locale === "es" ? "Rebuild — Inicio" : "Rebuild — Home");

export const socialLinks = (settings?: Settings) => [
  ["Instagram", "instagramUrl", "instagram"], ["Facebook", "facebookUrl", "facebook"],
  ["YouTube", "youtubeUrl", "youtube"], ["X", "xUrl", "x"],
].flatMap(([label, key, icon]) => {
  const url = ui(settings)(key);
  return url ? [{ label, url, icon }] : [];
});
