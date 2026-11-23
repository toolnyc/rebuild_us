export const utilitySlugs = ["privacy", "terms", "donor-policy", "accessibility"] as const;
const singletonRoutes = ["/", "/network", "/resources", "/membership-hub", "/get-involved", "/newsroom", "/newsroom/archive"];
export const archiveSize = 9;

export type Route = { path: string; story?: string; archive?: number; utility?: string };
export const archivePath = (page: number) => page === 1 ? "/newsroom/archive" : `/newsroom/archive/page/${page}`;

export function latestArticles<T extends { slug?: string; stream: string }>(articles: T[]) {
  const seen = new Set<string>();
  return articles.filter(({ stream, slug }) => {
    if (stream !== "latest" || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug === "archive" || seen.has(slug)) return false;
    seen.add(slug);
    return true;
  });
}

export function buildRoutes(articles: Parameters<typeof latestArticles>[0], utility: { slug: string }[]): Route[] {
  const latest = latestArticles(articles);
  return [
    ...singletonRoutes.map((path) => ({ path, ...(path === archivePath(1) && { archive: 1 }) })),
    ...utilitySlugs.filter((slug) => utility.some((page) => page.slug === slug)).map((slug) => ({ path: `/${slug}`, utility: slug })),
    ...latest.map(({ slug }) => ({ path: `/newsroom/${slug}`, story: slug })),
    ...Array.from({ length: Math.max(0, Math.ceil(latest.length / archiveSize) - 1) },
      (_, i) => ({ path: archivePath(i + 2), archive: i + 2 })),
  ];
}
