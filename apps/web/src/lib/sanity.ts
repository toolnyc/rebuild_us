import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import type { SanityImageSource } from '@sanity/image-url';
import { assertDataset, assertProjectId } from '../../../../scripts/lib/environments.mjs';

const isDev = import.meta.env.DEV;
const token = import.meta.env.SANITY_API_TOKEN;

const fixture = Boolean(process.env.REBUILD_TEST_CONTENT);
export const sanityClient = createClient({
  projectId: fixture ? 'test' : assertProjectId(import.meta.env.SANITY_PROJECT_ID),
  dataset: fixture ? 'fixture' : assertDataset(import.meta.env.SANITY_DATASET),
  apiVersion: '2024-01-01',
  // Static build: always read fresh published content so a publish-triggered
  // rebuild never races the ~60s apicdn cache and bakes stale data (e.g. a
  // just-published hero image) into the generated HTML.
  useCdn: false,
  // In dev, read draft edits from Studio without publishing.
  ...(isDev && token && !fixture ? { token, perspective: 'previewDrafts' as const } : {}),
});

if (fixture) {
  sanityClient.fetch = () => {
    throw new Error('Fixture builds must not fetch live Sanity content.');
  };
}

const builder = createImageUrlBuilder(sanityClient);

export const urlFor = (source: SanityImageSource) => builder.image(source);
