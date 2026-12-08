import { fileURLToPath } from "node:url";
import { createClient } from "@sanity/client";
import { config } from "dotenv";

const dataset = process.argv[2] ?? process.env.SANITY_STUDIO_DATASET ?? process.env.SANITY_DATASET;
if (!dataset) {
  console.error("Usage: node scripts/check-markers.mjs <dataset>");
  process.exit(1);
}
config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
config({ path: fileURLToPath(new URL("../../web/.env", import.meta.url)), quiet: true });
const projectId = process.env.SANITY_STUDIO_PROJECT_ID ?? process.env.SANITY_PROJECT_ID;
if (!projectId) {
  console.error("Missing the Sanity project ID.");
  process.exit(1);
}
const token = process.env.SANITY_API_TOKEN;
const client = createClient({
  projectId, dataset, token, apiVersion: "2024-01-01", useCdn: false,
  perspective: token ? "raw" : "published",
});
const marker = /\[CONFIRM|\[BANK DETAILS|XX-XXXXXXX|Description text goes here|\[[A-Z][A-Z0-9 ,]*\]/;
let count = 0;
function check(value, path) {
  if (typeof value === "string" && marker.test(value)) {
    console.log(`${path}: ${JSON.stringify(value)}`);
    count++;
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => check(item, `${path}[${i}]`));
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) check(item, `${path}.${key}`);
  }
}

let after = "";
for (;;) {
  const docs = await client.fetch('*[_id > $after] | order(_id asc)[0...200]', { after });
  if (!docs.length) break;
  for (const { _id, ...fields } of docs) check(fields, _id);
  after = docs.at(-1)._id;
}
console.log(`${count} matching strings in ${dataset}.`);
process.exitCode = count ? 1 : 0;
