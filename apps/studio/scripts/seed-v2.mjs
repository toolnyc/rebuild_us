import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createClient } from "@sanity/client";
import { config } from "dotenv";
import { v2Content } from "./content/v2-content.mjs";

const dataset = process.env.SANITY_STUDIO_DATASET ?? process.env.SANITY_DATASET;
if (!dataset?.trim() || dataset.trim() === "production") {
  console.error("Set SANITY_STUDIO_DATASET to an explicit non-production dataset before seeding.");
  process.exit(1);
}
config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
config({ path: fileURLToPath(new URL("../../web/.env", import.meta.url)), quiet: true });
const projectId = process.env.SANITY_STUDIO_PROJECT_ID ?? process.env.SANITY_PROJECT_ID;
const token = process.env.SANITY_API_TOKEN;
if (!projectId || !token) {
  console.error("Missing the Sanity project ID or SANITY_API_TOKEN (write token).");
  process.exit(1);
}
const client = createClient({ projectId, dataset, token, apiVersion: "2024-01-01", useCdn: false });

const manifest = JSON.parse(await readFile(new URL("./content/photos/manifest.json", import.meta.url), "utf8"));
const productionPhotos = manifest.filter((photo) => photo.assetId);
const productionIds = productionPhotos.map((photo) => photo.assetId);
const availableIds = new Set(await client.fetch('*[_type == "sanity.imageAsset" && _id in $ids]._id', {
  ids: productionIds,
}));
for (const { key, assetId } of productionPhotos) {
  if (!availableIds.has(assetId)) {
    throw new Error(`Missing required production photo "${key}" (${assetId}) in dataset "${dataset}". Import the production asset before seeding.`);
  }
}

async function uploadImage(filename, data) {
  const hash = createHash("sha1").update(data).digest("hex");
  const existing = await client.fetch('*[_type == "sanity.imageAsset" && sha1hash == $hash][0]._id', { hash });
  return existing ?? (await client.assets.upload("image", data, { filename, contentType: "image/jpeg" }))._id;
}
const square = await readFile(new URL("./content/placeholders/square.jpg", import.meta.url));
const stockFiles = new Map(await Promise.all(manifest.filter((photo) => photo.file).map(async ({ file }) =>
  [file, await readFile(new URL(`./content/photos/${file}`, import.meta.url))],
)));
const photos = Object.fromEntries(await Promise.all(manifest.map(async ({ key, assetId, file, alt }) => {
  return [key, { assetId: assetId ?? await uploadImage(file, stockFiles.get(file)), alt }];
})));
const placeholderId = await uploadImage("square.jpg", square);

const { settings: existing, guides, resourceImageId } = await client.fetch(`{
  "settings": *[_id == "siteSettings"][0]{getInvolvedFormSrc},
  "resourceImageId": *[_id == "resourcesPage"][0].bottomImage.asset._ref,
  "guides": *[_type == "resourceGuide"] | order(order asc, _id asc){_id, title}
}`, {}, { perspective: "published" });
const featured = [
  { id: "guide-fema", title: /(?:applying for fema|fema application|fema\) assistance)/i },
  { id: "guide-mental-health", title: /disaster mental health/i },
  { id: "guide-insurance-dispute", title: /insurance dispute/i },
];
const guideIds = featured.flatMap(({ id, title }) => {
  const guide = guides.find((item) => item._id === id) ?? guides.find((item) => title.test(item.title));
  return guide ? [guide._id] : [];
});
const { documents, announcement, settings, resources } = v2Content(photos, placeholderId, { ...existing, guideIds });
const tx = client.transaction();
for (const doc of documents) tx.createOrReplace(doc);
for (const [id, fields] of Object.entries({ siteSettings: settings, resourcesPage: resources })) {
  tx.createIfNotExists({ _id: id, _type: id });
  tx.patch(id, (patch) => patch.setIfMissing(fields));
}
tx.patch("siteSettings", (patch) => patch.set(announcement).unset(["announcementTextEs", "announcementCtaLabelEs"]));
// Replace the old wide placeholder, not a photo supplied by an editor.
if (resourceImageId === "image-647b6df6a96ed2b31d37c5ac114989a534e7dc65-2400x1000-jpg") {
  tx.patch("resourcesPage", (patch) => patch.set({ bottomImage: resources.bottomImage }));
}
await tx.commit();
console.log(`Seeded ${documents.length} V2 documents, ${manifest.length} photos, and the announcement in ${dataset}.`);
