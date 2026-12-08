import { readFile } from "node:fs/promises";
import { sanityClient } from "./sanity";
import { hasContent } from "./i18n";

import { SITE_ORIGIN } from "./links";

export { SITE_ORIGIN };

export interface SharePage {
  slug: string;
  title: string;
  titleEs: string | null;
  fileUrl: string;
  fileUrlEs: string | null;
}

export async function fetchSharePages(): Promise<SharePage[]> {
  if (process.env.REBUILD_TEST_CONTENT) {
    const { share } = JSON.parse(await readFile(process.env.REBUILD_TEST_CONTENT, "utf8"));
    return share ?? [];
  }
  return sanityClient.fetch(
    `*[_type == "sharePage" && defined(slug.current) && defined(file.asset)]{
      "slug": slug.current,
      title,
      titleEs,
      "fileUrl": file.asset->url,
      "fileUrlEs": fileEs.asset->url
    }`,
  );
}

export const sharePageUrl = (slug: string) => `${SITE_ORIGIN}/share/${slug}`;
export const sharePageUrlEs = (slug: string) =>
  `${SITE_ORIGIN}/es/share/${slug}`;

// The /es page is always built (it falls back to English), but hreflang must be
// reciprocal, so both pages only emit alternates when a translation exists.
export const hasSpanish = (page: SharePage) =>
  hasContent(page.titleEs) || hasContent(page.fileUrlEs);
