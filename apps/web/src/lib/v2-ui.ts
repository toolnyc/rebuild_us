import type { Copy } from "./v2";
import { hasContent } from "./i18n";

export type Settings = Partial<Record<string, string | boolean | Copy | { text: string; url?: string }[]>> & {
  showAnnouncement?: boolean;
  currentlyWatching?: { text: string; url?: string }[];
  footerLegalDisclosure?: Copy;
  donateCampaignId?: string;
};

export const ui = (settings?: Settings) => (key: string, fallback: string = "") => {
  const value = settings?.[key];
  return typeof value === "string" && hasContent(value) ? value : fallback;
};

export function navigation(t: ReturnType<typeof ui>) {
  return {
    network: { label: t("navNetwork", "Rebuild Ready Network"), path: "/network" },
    newsroom: { label: t("navNewsroom", "Newsroom"), path: "/newsroom" },
    help: { label: t("navGetHelp", "Get Help"), items: [
      { label: t("navResources", "Resources"), path: "/resources" },
      { label: t("navMembershipHub", "Membership Hub"), path: "/membership-hub" },
    ] },
    involved: { label: t("navGetInvolved", "Get Involved"), items: [
      { label: t("navMembership", "Membership"), path: "/get-involved#membership" },
      { label: t("navVolunteer", "Volunteer"), path: "/get-involved#volunteer" },
      { label: t("navChapters", "Chapters & Partnerships"), path: "/get-involved#chapters" },
      { label: t("navDonate", "Donate"), path: "/get-involved#donate" },
    ] },
  };
}

export const socialLinks = (settings?: Settings) => [
  ["Instagram", "instagramUrl", "instagram"], ["Facebook", "facebookUrl", "facebook"],
  ["YouTube", "youtubeUrl", "youtube"], ["X", "xUrl", "x"],
].flatMap(([label, key, icon]) => {
  const url = ui(settings)(key);
  return url ? [{ label, url, icon }] : [];
});
