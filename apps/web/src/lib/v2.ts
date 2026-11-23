import { readFile } from "node:fs/promises";
import type { ComponentProps } from "astro/types";
import type { SanityImageSource } from "@sanity/image-url";
import type RichText from "../components/RichText.astro";
import { localize } from "./i18n";
import { sanityClient, urlFor } from "./sanity";
import { SITE_ORIGIN } from "./sharePages";
import { archivePath, buildRoutes, type Route } from "./v2-routes";
import type { Settings } from "./v2-ui";

export type Locale = "en" | "es";
export type Copy = ComponentProps<typeof RichText>["value"];
export type Image = { asset?: { _ref?: string }; alt?: string; caption?: string } & Record<string, unknown>;
export type Link = { label: string; url: string };
export type Lockup = { heading: string; body: Copy; headingSize?: "h2" | "h3"; bodyScale?: "lead" | "body"; linkCta?: Link };
export type Embed = { heading?: string; subcopy?: string; formSrc?: string; fundraiseUpCampaignId?: string; finePrint?: string };
export type Photo = { title: string; image: Image; linkCta: Link };
export type Surface = { title: string; body: string; surface: "white" | "yellow" | "sage" | "orange"; linkCta?: Link };
export type CardSection<T> = { heading: string; intro: string; cards: T[] };
export type HeroSlide = { headline: string; subcopy?: string; image?: Image; linkCta?: Link; accent?: string };
export type Campaign = { title: string; status: string; location: string; description: Copy; image: Image; ctaLabel: string; ctaUrl?: string; fundraiseUpCampaignId?: string };
export type Partner = { name: string; logo: Image; photo?: Image; location: string; category: string; url?: string };
export type Guide = { title: string; section: "disaster-tipsheets" | "survivors-communities" | "fema-government" | "insurance"; fileUrl?: string };
export type Video = { title: string; youtubeUrl: string };
export type Group = { heading?: string; intro?: string | Copy; cta?: Link; empty?: string } &
  ({ kind: "guides"; items: Guide[] } | { kind: "news"; items: Article[] } | { kind: "partners"; items: Partner[] } |
  { kind: "hub"; items: { title: string; url: string; icon?: Image }[] });
export type Seo = { metaTitle?: string; metaDescription?: string; socialImage?: Image };
export type Stream = "latest" | "social" | "press";
export type Article = { _id: string; title: string; slug?: string; stream: Stream; category: string; publishedAt: string; author?: string; heroImage?: Image; externalUrl?: string; body?: Copy; seo?: Seo };
type SharedPage = { seo?: Seo; signupHeading?: string; signupSubcopy?: string };
type Secondary = SharedPage & { heroHeadline?: string; heroSubcopy?: string; taglineMarquee?: string; bottomImage?: Image };
export type Utility = Secondary & { navigationLabel: string; title: string; slug: string; intro?: Copy; sections?: Lockup[]; contactHeading?: string; contactBody?: Copy; contactCta?: Link; legacyBody?: Copy };
type Data = {
  settings?: Settings;
  home?: SharedPage & { heroSlides?: HeroSlide[]; headlineStatement?: Copy; headlineSupport?: string; photoCardsSection?: CardSection<Photo>; fundraisingHeading?: string; fundraisingIntro?: string; featuredCampaigns?: Campaign[]; resourcesHeading?: string; resourcesIntro?: string | Copy; featuredGuides?: Guide[]; midImage?: Image; surfaceCardsSection?: CardSection<Surface> };
  splash?: { heroHeadline?: string; heroHeadlineAccent?: string; heroSubcopy?: string; heroImage?: Image; heroImageCaption?: string; aboutStatement?: Copy; aboutSupport?: string; foundingCtaHeadline?: string; foundingCtaSubcopy?: string; resourcesHeadline?: string; resourcesSubcopy?: Copy; featuredResources?: Guide[]; getInvolvedCopy?: string; getInvolvedFinePrint?: string };
  network?: Secondary & { topImage?: Image; midImage?: Image; missionLockup?: Lockup; stats?: { value: string; label: string }[]; headlineSection?: { heading: Copy; support?: string }; partnersIntroLockup?: Lockup; joinLockup?: Lockup };
  resources?: Secondary & { title?: string; writtenGuidesHeading?: string; writtenGuidesSubcopy?: string; videoLibraryHeading?: string; newsletterCopy?: string; newsletterFinePrint?: string };
  membership?: Secondary & { cardsHeading?: string; hubCards?: { icon?: Image; title: string; url: string }[] };
  involved?: Secondary & { topImage?: Image; jumpCards?: CardSection<Photo>; membershipLockup?: Lockup; volunteerLockup?: Lockup; chaptersLockup?: Lockup; donateLockup?: Lockup; membershipForm?: Embed; volunteerForm?: Embed; donateForm?: Embed; donateImage?: Image; selectedPartnersCarousel?: { heading: string; intro: string; partners: Partner[] } };
  newsroom?: Secondary & { latestHeading?: string; socialHeading?: string; pressHeading?: string; latestArchiveCtaLabel?: string; archiveHeroHeadline?: string; archiveHeroSubcopy?: string; archiveHeading?: string; backToNewsroomLabel?: string; archiveSeo?: Seo };
  legacyPrivacy?: { title: string; body: Copy };
  utility: Utility[]; articles: Article[]; partners: Partner[]; guides: Guide[]; videos: Video[];
};

const guideFields = `..., "fileUrl": file.asset->url, "fileUrlEs": fileEs.asset->url`;
const query = `{
  "settings": *[_id == "siteSettings" && _type == "siteSettings"][0],
  "home": *[_id == "homePage" && _type == "homePage"][0]{..., featuredCampaigns[]->, featuredGuides[]->{${guideFields}}},
  "splash": *[_id == "splashPage" && _type == "splashPage"][0]{..., featuredResources[]->{${guideFields}}},
  "network": *[_id == "networkPage" && _type == "networkPage"][0],
  "resources": *[_id == "resourcesPage" && _type == "resourcesPage"][0],
  "membership": *[_id == "membershipHubPage" && _type == "membershipHubPage"][0],
  "involved": *[_id == "getInvolvedPage" && _type == "getInvolvedPage"][0]{..., selectedPartnersCarousel{..., partners[]->}},
  "newsroom": *[_id == "newsroomPage" && _type == "newsroomPage"][0],
  "legacyPrivacy": *[_id == "privacyPage" && _type == "privacyPage"][0],
  "utility": *[_type == "utilityPage"] | order(_id asc){..., "slug": slug.current},
  "articles": *[_type == "newsArticle"]{..., "slug": slug.current},
  "partners": *[_type == "partner"] | order(order asc, _id asc),
  "guides": *[_type == "resourceGuide"] | order(order asc, _id asc){${guideFields}},
  "videos": *[_type == "resourceVideo"] | order(order asc, _id asc)
}`;

let loading: Promise<Data> | undefined;
function load(): Promise<Data> {
  const fixture = process.env.REBUILD_TEST_CONTENT;
  const read = (): Promise<Data> => fixture
    ? readFile(fixture, "utf8").then(JSON.parse)
    : sanityClient.fetch<Data>(query, {}, { perspective: "published" });
  return loading ??= read().then((data) => ({
    ...data,
    articles: data.articles.sort((a, b) =>
      (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0) ||
      (a._id < b._id ? -1 : a._id > b._id ? 1 : 0)),
  }));
}

export async function getSite(locale: Locale): Promise<Data> {
  const raw = await load();
  const data = localize(raw, locale);
  // Keep the live policy available until its reviewed replacement is published.
  if (data.legacyPrivacy && !data.utility.some(({ slug }) => slug === "privacy")) {
    return { ...data, utility: [...data.utility, {
      slug: "privacy",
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

export const articlePath = (slug: string) => `/newsroom/${slug}`;
export { archivePath, SITE_ORIGIN };

export function formatDate(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "es" ? "es-US" : "en-US", {
    dateStyle: "long", timeZone: "UTC",
  }).format(new Date(date));
}
