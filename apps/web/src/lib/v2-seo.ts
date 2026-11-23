import { SITE_ORIGIN, imageUrl, localePath, type Article, type Image, type Locale, type Seo } from "./v2";

export function pageSeo(path: string, locale: Locale, heading: string, seo?: Seo, hero?: Image, article?: Article, page?: number) {
  const url = SITE_ORIGIN + localePath(path, locale);
  const alternate = SITE_ORIGIN + localePath(path, locale === "es" ? "en" : "es");
  const suffix = page && page > 1 ? ` (${locale === "es" ? "Página" : "Page"} ${page})` : "";
  const title = `${seo?.metaTitle || heading}${suffix} | ${locale === "es" ? "Rebuild en español" : "Rebuild"}`;
  const description = `${seo?.metaDescription || `${heading}, from Rebuild.`}${suffix}${locale === "es" ? " Versión en español." : ""}`;
  const socialImage = imageUrl(seo?.socialImage, 1200, 630) ?? imageUrl(hero, 1200, 630);
  const organization = { "@id": `${SITE_ORIGIN}/#organization` };
  const website = { "@id": `${SITE_ORIGIN}/#website` };
  const entity = {
    "@id": `${url}#page`,
    "@type": article ? "NewsArticle" : path === "/newsroom" || page ? "CollectionPage" : "WebPage",
    url, name: title, description, inLanguage: locale,
    isPartOf: website, publisher: organization,
    ...(socialImage && { image: socialImage }),
    ...(article && {
      headline: article.title, datePublished: article.publishedAt,
      mainEntityOfPage: url,
      author: article.author ? { "@type": "Person", name: article.author } : organization,
    }),
  };
  return { title, description, socialImage, canonicalUrl: url, alternateUrl: alternate,
    ogType: article ? "article" as const : "website" as const,
    jsonLd: { "@context": "https://schema.org", "@graph": [
      { "@type": "Organization", ...organization, name: "Rebuild", url: SITE_ORIGIN, logo: `${SITE_ORIGIN}/images/logo-lockup-black.png` },
      { "@type": "WebSite", ...website, name: "Rebuild", url: `${SITE_ORIGIN}/`, publisher: organization },
      entity,
    ] },
  };
}
