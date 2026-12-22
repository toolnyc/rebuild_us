import { readFile } from "node:fs/promises";
import type { ComponentProps } from "astro/types";
import type { SanityImageSource } from "@sanity/image-url";
import type RichText from "../components/RichText.astro";
import { localize } from "./i18n";
import { sanityClient, urlFor } from "./sanity";
import { SITE_ORIGIN } from "./sharePages";
import { archivePath, articlePath, buildRoutes, type Route } from "./v2-routes";
import type { Settings } from "./v2-ui";

export type Locale = "en" | "es";
export type Copy = ComponentProps<typeof RichText>["value"];
export type Image = { asset?: { _ref?: string }; alt?: string; caption?: string } & Record<string, unknown>;
export type Link = { label: string; url: string };
export type Lockup = { heading: string; body: Copy; headingSize?: "h2" | "h3"; bodyScale?: "lead" | "body"; linkCta?: Link };
export type Embed = { heading?: string; subcopy?: string; formSrc?: string; fundraiseUpCampaignId?: string; finePrint?: string };
export type Photo = { title: string; image: Image; linkCta: Link };
export type Surface = { title: string; body: string; surface: "white" | "yellow" | "sage" | "orange"; linkCta?: Link; emphasis?: string };
export type CardSection<T> = { heading: string; intro: string; cards: T[] };
export type HeroSlide = { headline: string; subcopy?: string; image?: Image; linkCta?: Link; accent?: string; emphasis?: string };
export type Headline = { heading?: Copy; support?: string };
export type Highlight = { heading: string; body: string; image: Image; linkCta?: Link };
export type Partner = { name: string; logo: Image; photo?: Image; location: string; category: string; url?: string };
export type Guide = { title: string; section: "disaster-tipsheets" | "survivors-communities" | "fema-government" | "insurance"; fileUrl?: string };
export type Video = { title: string; youtubeUrl: string };
export type DonateEntity = "association" | "rebuild-us";
export type DonateCard = { title: string; note: string; ctaLabel: string; entity: DonateEntity };
export type CategoryKey = "report" | "article" | "press-release" | "other";
export type Group = {
  heading?: string;
  intro?: string | Copy;
  cta?: Link;
  empty?: string;
  headerLayout?: "intro" | "balanced" | "action";
  featured?: boolean;
  listingContext?: "newsroom" | "archive";
} & (
  | { kind: "guides"; items: Guide[] }
  | { kind: "news" | "press"; items: Article[] }
  | { kind: "hub"; items: { title: string; url: string; icon?: Image }[] }
);
export type Seo = { metaTitle?: string; metaDescription?: string; socialImage?: Image };
export type Stream = "latest" | "press";
export type Article = {
  _id: string;
  title: string;
  slug?: string;
  stream: Stream;
  category: string;
  categoryKey?: CategoryKey;
  publishedAt: string;
  author?: string;
  storyHeadline?: string;
  storySubcopy?: string;
  outlet?: string;
  heroImage?: Image;
  externalUrl?: string;
  body?: Copy;
  seo?: Seo;
};
type SharedPage = { seo?: Seo; signupHeading?: string; signupSubcopy?: string };
type Secondary = SharedPage & { heroHeadline?: string; heroSubcopy?: string; taglineMarquee?: string; bottomImage?: Image };
export type Utility = Secondary & {
  path: string;
  heroCta?: Link;
  navigationLabel: string;
  title: string;
  slug: string;
  intro?: Copy;
  sections?: Lockup[];
  contactHeading?: string;
  contactBody?: Copy;
  contactCta?: Link;
  legacyBody?: Copy;
};
export type Site = {
  settings?: Settings;
  home?: SharedPage & {
    heroSlides?: HeroSlide[]; headlineStatement?: Copy; headlineSupport?: string;
    photoCarousel?: Image[]; photoCardsSection?: CardSection<Photo>; marqueeOne?: string; marqueeTwo?: string; marqueeThree?: string;
    highlightBlock?: Highlight; secondHeadline?: Headline; surfaceCardsSection?: CardSection<Surface>;
    resourcesHeading?: string; resourcesIntro?: string | Copy; featuredGuides?: Guide[]; midImage?: Image;
  };
  resources?: Secondary & { title?: string; writtenGuidesHeading?: string; writtenGuidesSubcopy?: string; videoLibraryHeading?: string; newsletterCopy?: string; newsletterFinePrint?: string };
  membership?: Secondary & { cardsHeading?: string; hubCards?: { icon?: Image; title: string; url: string }[] };
  involved?: Secondary & {
    topImage?: Image; jumpCards?: CardSection<Photo>; membershipMarquee?: string; volunteerMarquee?: string; donateMarquee?: string;
    membershipLockup?: Lockup; existingMembersLockup?: Lockup; volunteerLockup?: Lockup; donateLockup?: Lockup;
    membershipForm?: Embed; volunteerForm?: Embed; donateImage?: Image;
  };
  newsroom?: Secondary & { latestHeading?: string; pressHeading?: string; latestArchiveCtaLabel?: string; archiveHeroHeadline?: string; archiveHeroSubcopy?: string; archiveHeading?: string; backToNewsroomLabel?: string; archiveSeo?: Seo };
  rebuildUs?: SharedPage & {
    heroSlides?: HeroSlide[]; taglineMarquee?: string; introHeadline?: Headline;
    photoCarousel?: Image[]; pillarsMarquee?: string; pillars?: { image: Image; heading: string; body: string }[];
    midImage?: Image; partnersHeadline?: Headline; partnersCarousel?: { heading?: string; intro?: string; partners?: Partner[] };
    partnersLockup?: Lockup; testimonialsMarquee?: string;
    testimonials?: { quote: string; name: string; role?: string; organization?: string; image?: Image }[];
    supportLockup?: Lockup; policiesMarquee?: string; policiesHeadline?: Headline;
    disclosuresLockup?: Lockup; privacyLockup?: Lockup; bottomImage?: Image;
  };
  donate?: Secondary & {
    introHeadline?: Headline;
    donateCards?: CardSection<DonateCard>;
    waysMarquee?: string; waysToGive?: Lockup[]; midImage?: Image; closingHeadline?: Headline;
    disclosuresLockup?: Lockup; contactLockup?: Lockup;
  };
  legacyPrivacy?: { title: string; body: Copy };
  utility: Utility[]; articles: Article[]; partners: Partner[]; guides: Guide[]; videos: Video[];
};

import { deriveCategoryKey } from "./v2-helpers";

const guideFields = `..., "fileUrl": file.asset->url, "fileUrlEs": fileEs.asset->url`;
const query = `{
  "settings": *[_id == "siteSettings" && _type == "siteSettings"][0],
  "home": *[_id == "homePage" && _type == "homePage"][0]{..., featuredGuides[]->{${guideFields}}},
  "resources": *[_id == "resourcesPage" && _type == "resourcesPage"][0],
  "membership": *[_id == "membershipHubPage" && _type == "membershipHubPage"][0],
  "involved": *[_id == "getInvolvedPage" && _type == "getInvolvedPage"][0],
  "newsroom": *[_id == "newsroomPage" && _type == "newsroomPage"][0],
  "rebuildUs": *[_id == "rebuildUsPage" && _type == "rebuildUsPage"][0]{..., partnersCarousel{..., partners[]->}},
  "donate": *[_id == "donatePage" && _type == "donatePage"][0],
  "legacyPrivacy": *[_id == "privacyPage" && _type == "privacyPage"][0],
  "utility": *[_type == "utilityPage"] | order(_id asc){..., "slug": slug.current,
    "path": select(defined(parent) && parent != "" => "/" + parent + "/" + slug.current, "/" + slug.current)},
  "articles": *[_type == "newsArticle"]{..., "slug": slug.current},
  "partners": *[_type == "partner"] | order(order asc, _id asc),
  "guides": *[_type == "resourceGuide"] | order(order asc, _id asc){${guideFields}},
  "videos": *[_type == "resourceVideo"] | order(order asc, _id asc)
}`;

let loading: Promise<Site> | undefined;
function load(): Promise<Site> {
  const fixture = process.env.REBUILD_TEST_CONTENT;
  const read = (): Promise<Site> => fixture
    ? readFile(fixture, "utf8").then(JSON.parse)
    : sanityClient.fetch<Site>(query, {}, { perspective: "published" });
  return loading ??= read().then((data) => ({
    ...data,
    articles: data.articles
      .map((article) => ({ ...article, categoryKey: deriveCategoryKey(article.category) }))
      .sort((a, b) =>
        (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0) ||
        (a._id < b._id ? -1 : a._id > b._id ? 1 : 0)),
  }));
}

export async function getSite(locale: Locale): Promise<Site> {
  const raw = await load();
  const data = localize(raw, locale);
  // Keep the live policy available until its reviewed replacement is published.
  if (data.legacyPrivacy && !data.utility.some(({ path }) => path === "/privacy")) {
    return { ...data, utility: [...data.utility, {
      slug: "privacy",
      path: "/privacy",
      title: data.legacyPrivacy.title,
      navigationLabel: typeof data.settings?.footerPrivacy === "string" ? data.settings.footerPrivacy : data.legacyPrivacy.title,
      legacyBody: data.legacyPrivacy.body,
    }] };
  }
  return data;
}

export async function getRoutes(): Promise<Route[]> {
  const data = await getSite("en");
  return buildRoutes(data.articles, data.utility);
}

export function localePath(path: string, locale: Locale) {
  return locale === "es" ? (path === "/" ? "/es/" : `/es${path}`) : path;
}

export function internalLink(url: string, locale: Locale) {
  if (locale === "es" && url.startsWith("/") && !url.startsWith("//") && !/^\/es(?:[/?#]|$)/.test(url)) {
    return url === "/" ? "/es/" : `/es${url}`;
  }
  return url;
}

export const imageUrl = (image?: Image, width = 1600, height?: number) => {
  if (!image?.asset?._ref) return;
  const url = urlFor(image as SanityImageSource).width(width).auto("format");
  return (height ? url.height(height).fit("crop") : url).url();
};

export { archivePath, articlePath, SITE_ORIGIN };

export function formatDate(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "es" ? "es-US" : "en-US", {
    dateStyle: "long", timeZone: "UTC",
  }).format(new Date(date));
}
