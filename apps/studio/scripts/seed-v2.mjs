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

const shapes = ["wide", "square", "portrait", "landscape"];
const assetIds = Object.fromEntries(await Promise.all(shapes.map(async (shape) => {
  const filename = `${shape}.jpg`;
  const data = await readFile(new URL(`./content/placeholders/${filename}`, import.meta.url));
  const hash = createHash("sha1").update(data).digest("hex");
  const existing = await client.fetch('*[_type == "sanity.imageAsset" && sha1hash == $hash][0]._id', { hash });
  const id = existing ?? (await client.assets.upload("image", data, { filename, contentType: "image/jpeg" }))._id;
  return [shape, id];
})));

const { settings: existing, guides } = await client.fetch(`{
  "settings": *[_id == "siteSettings"][0]{foundingMemberFormSrc, getInvolvedFormSrc},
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
const { documents, settings, resources } = v2Content(assetIds, { ...existing, guideIds });
const tx = client.transaction();
for (const doc of documents) tx.createOrReplace(doc);
for (const [id, fields] of Object.entries({ siteSettings: settings, resourcesPage: resources })) {
  tx.createIfNotExists({ _id: id, _type: id });
  tx.patch(id, (patch) => patch.setIfMissing(fields));
}
await tx.commit();
console.log(`Seeded ${documents.length} V2 documents and filled missing settings/resources fields in ${dataset}.`);
