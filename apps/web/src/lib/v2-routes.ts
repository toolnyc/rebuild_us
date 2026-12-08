import { pages, utilityPaths } from "./site-map";

export const archiveSize = 9;

export type PageKind = (typeof pages)[keyof typeof pages]["kind"] | "story" | "utility";
export type Route = { path: string; kind: PageKind; story?: string; archive?: number; utility?: string };
export const archivePath = (page: number) => page === 1 ? pages.archive.path : `${pages.archive.path}/page/${page}`;
export const articlePath = (slug: string) => `${pages.newsroom.path}/${slug}`;

export function latestArticles<T extends { slug?: string; stream: string }>(articles: T[]) {
  const seen = new Set<string>();
  return articles.filter(({ stream, slug }) => {
    if (stream !== "latest" || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || articlePath(slug) === pages.archive.path || seen.has(slug)) return false;
    seen.add(slug);
    return true;
  });
}

export function buildRoutes(articles: Parameters<typeof latestArticles>[0], utility: { path: string }[]): Route[] {
  const latest = latestArticles(articles);
  return [
    ...Object.values(pages).map(({ path, kind }) => ({ path, kind, ...(kind === "archive" && { archive: 1 }) })),
    ...utilityPaths.filter((path) => utility.some((page) => page.path === path)).map((path) => ({ path, kind: "utility" as const, utility: path })),
    ...latest.map(({ slug }) => ({ path: articlePath(slug!), kind: "story" as const, story: slug })),
    ...Array.from({ length: Math.max(0, Math.ceil(latest.length / archiveSize) - 1) },
      (_, i) => ({ path: archivePath(i + 2), kind: "archive" as const, archive: i + 2 })),
  ];
}
