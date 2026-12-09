import { fileURLToPath } from "node:url";
import { createClient } from "@sanity/client";
import { config } from "dotenv";
import { assertDataset, assertProjectId } from "../../../scripts/lib/environments.mjs";

export const marker = /\[CONFIRM|\[BANK DETAILS|XX-XXXXXXX|Description text goes here|\[[A-Z][A-Z0-9 ,]*\]/;

export function markerMatches(value, path) {
  if (typeof value === "string") return marker.test(value) ? [{ path, value }] : [];
  if (Array.isArray(value)) return value.flatMap((item, i) => markerMatches(item, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => markerMatches(item, `${path}.${key}`));
  }
  return [];
}

export async function runMarkerCheck(options, factory = createClient, log = console.log) {
  const dataset = assertDataset(options.dataset);
  const projectId = assertProjectId(options.projectId);
  const token = options.redact ? undefined : options.token;
  const client = factory({
    projectId, dataset, token, apiVersion: "2024-01-01", useCdn: false,
    perspective: token ? "raw" : "published",
  });
  let count = 0;
  let after = "";
  for (;;) {
    const docs = await client.fetch('*[_id > $after] | order(_id asc)[0...200]', { after });
    if (!docs.length) break;
    for (const { _id, ...fields } of docs) {
      for (const match of markerMatches(fields, _id)) {
        log(options.redact ? `${match.path}: [redacted marker]` : `${match.path}: ${JSON.stringify(match.value)}`);
        count++;
      }
    }
    const next = docs.at(-1)._id;
    if (typeof next !== "string" || next <= after) throw new Error("Marker scan did not advance.");
    after = next;
  }
  log(`${count} matching strings in ${dataset}.`);
  return count ? 1 : 0;
}

export function markerOptions(args, env) {
  const redact = args.includes("--redact");
  const positional = args.filter(arg => arg !== "--redact");
  if (positional.length > 1 || positional.some(arg => arg.startsWith("-")) || args.filter(arg => arg === "--redact").length > 1) {
    throw new Error("Usage: node scripts/check-markers.mjs <dataset> [--redact]");
  }
  return {
    dataset: positional[0] ?? env.SANITY_STUDIO_DATASET ?? env.SANITY_DATASET,
    projectId: env.SANITY_STUDIO_PROJECT_ID ?? env.SANITY_PROJECT_ID,
    token: env.SANITY_API_TOKEN,
    redact,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
  config({ path: fileURLToPath(new URL("../../web/.env", import.meta.url)), quiet: true });
  try {
    process.exitCode = await runMarkerCheck(markerOptions(process.argv.slice(2), process.env));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
