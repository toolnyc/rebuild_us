import { archivePath, internalLink, localePath, type Group, type HeroSlide, type Locale, type Site } from "./v2";
import { archiveSize, latestArticles, type Route } from "./v2-routes";
import { pageSeo } from "./v2-seo";
import { socialLinks, ui } from "./v2-ui";
import { pages } from "./site-map";

export interface PageProps { site: Site; route: Route; locale: Locale }

export const utilityFor = (site: Site, route: Route) => site.utility.find(({ path }) => path === route.utility);
export const articleFor = (site: Site, route: Route) => route.story ? latestArticles(site.articles).find(({ slug }) => slug === route.story) : undefined;

function secondaryFor(site: Site, route: Route) {
  switch (route.kind) {
    case "resources": return site.resources;
    case "membership-hub": return site.membership;
    case "get-involved": return site.involved;
    case "utility": return utilityFor(site, route);
    case "rebuild-us": return site.rebuildUs;
    case "donate": return site.donate;
    default: return site.newsroom;
  }
}

export function pageTitle(site: Site, route: Route) {
  const t = ui(site.settings);
  switch (route.kind) {
    case "home": return site.home?.heroSlides?.[0]?.headline ?? site.splash?.heroHeadline ?? "Rebuild";
    case "resources": return site.resources?.heroHeadline ?? t("navResources", "Resources");
    case "membership-hub": return site.membership?.heroHeadline ?? t("navMembershipHub", "Membership Hub");
    case "get-involved": return site.involved?.heroHeadline ?? t("navGetInvolved", "Get Involved");
    case "rebuild-us": return site.rebuildUs?.heroSlides?.[0]?.headline ?? t(...pages.rebuildUs.label);
    case "donate": return site.donate?.heroHeadline ?? t(...pages.donate.label);
    case "archive": return site.newsroom?.archiveHeroHeadline ?? t("archiveLabel", "News Archive");
    case "utility": return utilityFor(site, route)?.title ?? t("navNewsroom", "Newsroom");
    case "story": return articleFor(site, route)?.title ?? site.newsroom?.heroHeadline ?? t("navNewsroom", "Newsroom");
    case "newsroom": return site.newsroom?.heroHeadline ?? t("navNewsroom", "Newsroom");
  }
}

export function pageHeroImage(site: Site, route: Route) {
  if (route.kind === "home") return site.home?.heroSlides?.[0]?.image ?? site.splash?.heroImage;
  if (route.kind === "get-involved") return site.involved?.topImage;
  if (route.kind === "rebuild-us") return site.rebuildUs?.heroSlides?.[0]?.image ?? site.rebuildUs?.bottomImage;
  return articleFor(site, route)?.heroImage ?? secondaryFor(site, route)?.bottomImage;
}

export function seoFor(site: Site, route: Route, locale: Locale) {
  const article = articleFor(site, route);
  const seo = article ? article.seo : route.kind === "archive" ? site.newsroom?.archiveSeo
    : (route.kind === "home" ? site.home : secondaryFor(site, route))?.seo;
  return pageSeo(route.path, locale, pageTitle(site, route), seo, pageHeroImage(site, route), article, route.archive);
}

export function announcement(site: Site, route: Route, locale: Locale) {
  const t = ui(site.settings);
  const text = t("announcementText");
  if (!site.settings?.showAnnouncement || !text) return;
  const url = t("announcementDestination");
  const destination = url === "#join" && site.home ? "/get-involved#membership"
    : url.startsWith("#") && route.kind !== "home" ? `/${url}` : url;
  return { text, ctaLabel: destination ? t("announcementCtaLabel") : undefined, destination: internalLink(destination, locale) };
}

export const tagline = (text?: string) => text ? [{ text }] : [];

export function watching(site: Site, locale: Locale) {
  return {
    items: (site.settings?.currentlyWatching ?? []).map((item) => ({ ...item, url: item.url && internalLink(item.url, locale) })),
    label: ui(site.settings)("watchingLabel", "Currently watching →"),
  };
}

export function carouselLabels(site: Site) {
  const t = ui(site.settings);
  return { previous: t("carouselPrevious", "Previous"), next: t("carouselNext", "Next") };
}

export const carouselPhotos = (site: Site) => (site.home?.photoCarousel ?? []).filter(Boolean).map((image) => ({ image }));

export function heroSlides(site: Site, route: Route): HeroSlide[] {
  const { home, splash, settings } = site;
  const t = ui(settings);
  if (home?.heroSlides?.length) return home.heroSlides;
  return [{
    headline: pageTitle(site, route), accent: splash?.heroHeadlineAccent, subcopy: splash?.heroSubcopy,
    image: splash?.heroImage && { ...splash.heroImage, caption: splash.heroImageCaption },
    linkCta: settings && t("foundingMemberFormSrc") && !home ? { label: t("navJoin", "Join"), url: "#join" } : undefined,
  }];
}

export function homeHeadline(site: Site) {
  return {
    statement: site.home?.headlineStatement ?? site.splash?.aboutStatement,
    support: site.home?.headlineSupport ?? site.splash?.aboutSupport,
  };
}

export function homeGuideGroups(site: Site): Group[] {
  const { home, splash, settings } = site;
  if (!(home?.resourcesHeading || home?.featuredGuides?.length || splash?.featuredResources?.length)) return [];
  return [{
    kind: "guides", heading: home?.resourcesHeading ?? splash?.resourcesHeadline,
    intro: home?.resourcesIntro ?? splash?.resourcesSubcopy,
    items: (home?.featuredGuides ?? splash?.featuredResources ?? []).filter(Boolean),
    cta: { label: ui(settings)("navResources", "Resources"), url: "/resources" },
  }];
}

export function foundingSignup(site: Site) {
  const t = ui(site.settings);
  return {
    heading: site.splash?.foundingCtaHeadline, subcopy: site.splash?.foundingCtaSubcopy,
    formSrc: t("foundingMemberFormSrc"), fundraiseUpCampaignId: t("fundraiseUpCampaignId"),
  };
}

const guideSections = [
  ["disaster-tipsheets", "guidesDisasterTipsheets", "Disaster Tipsheets"],
  ["fema-government", "guidesFema", "FEMA & Government Programs"],
  ["survivors-communities", "guidesSurvivors", "For Survivors & Our Communities"],
  ["insurance", "guidesInsurance", "Insurance"],
] as const;

export function guideGroups(site: Site): Group[] {
  const t = ui(site.settings);
  return guideSections.map(([section, key, label]) => ({
    kind: "guides", heading: t(key, label), empty: t("guidesEmpty", "No guides yet."),
    items: site.guides.filter((guide) => guide.section === section),
  }));
}

export function newsGroups(site: Site): { latest: Group[]; press: Group[] } {
  const { newsroom } = site;
  const press = site.articles.filter(({ stream }) => stream === "press").slice(0, 6);
  return {
    latest: [{
      kind: "news", heading: newsroom?.latestHeading, items: latestArticles(site.articles).slice(0, 6),
      cta: { label: newsroom?.latestArchiveCtaLabel ?? ui(site.settings)("archiveLabel", "News Archive"), url: archivePath(1) },
    }],
    press: press.length || newsroom?.pressHeading ? [{ kind: "press", heading: newsroom?.pressHeading, items: press }] : [],
  };
}

export function archivePage(site: Site, route: Route, locale: Locale) {
  const page = route.archive ?? 1;
  const latest = latestArticles(site.articles);
  const t = ui(site.settings);
  const groups: Group[] = [{
    kind: "news", heading: site.newsroom?.archiveHeading, items: latest.slice((page - 1) * archiveSize, page * archiveSize),
    cta: { label: site.newsroom?.backToNewsroomLabel ?? t("navNewsroom", "Newsroom"), url: "/newsroom" },
  }];
  return {
    groups,
    pagination: {
      page, pageCount: Math.ceil(latest.length / archiveSize), href: (n: number) => localePath(archivePath(n), locale),
      labels: {
        navigation: t("paginationLabel", "Archive pages"),
        previous: t("paginationPrevious", "Previous"), next: t("paginationNext", "Next"),
        status: (n: number, count: number) => locale === "es" ? `Página ${n} de ${count}` : `Page ${n} of ${count}`,
      },
    },
  };
}

export function hubGroups(site: Site): Group[] {
  const { membership } = site;
  return membership ? [{ kind: "hub", heading: membership.cardsHeading, items: membership.hubCards ?? [] }] : [];
}

export function signup(site: Site, route: Route) {
  const { home, splash, resources, settings } = site;
  const t = ui(settings);
  const page = route.kind === "home" ? home : secondaryFor(site, route);
  const splashSignup = route.kind === "home" && !home;
  return {
    heading: page?.signupHeading ?? t("defaultSignupHeading"),
    subcopy: page?.signupSubcopy ?? (route.kind === "resources" ? resources?.newsletterCopy : splashSignup ? splash?.getInvolvedCopy : undefined) ?? t("defaultSignupSubcopy"),
    finePrint: route.kind === "resources" ? resources?.newsletterFinePrint : splashSignup ? splash?.getInvolvedFinePrint : undefined,
    formSrc: t("getInvolvedFormSrc"), socials: socialLinks(settings), frameTitle: t("signupFormLabel", "Signup form"),
  };
}

export function storyShare(site: Site, route: Route, locale: Locale) {
  const t = ui(site.settings);
  return {
    url: seoFor(site, route, locale).canonicalUrl,
    label: t("shareLabel", "Share"), copy: t("shareCopy", "Copy link"),
    copied: t("shareCopied", "Copied"), failed: t("shareFailed", "Could not copy the link"),
  };
}

export function utilityProse(site: Site, route: Route) {
  const utility = utilityFor(site, route);
  return { body: utility?.intro ?? utility?.legacyBody, sections: utility?.sections };
}

export function utilityContact(site: Site, route: Route) {
  const utility = utilityFor(site, route);
  return { heading: utility?.contactHeading, body: utility?.contactBody, linkCta: utility?.contactCta };
}
