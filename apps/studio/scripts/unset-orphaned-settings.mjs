import { isDeepStrictEqual } from "node:util";
import { writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createClient } from "@sanity/client";
import { config } from "dotenv";

// Orphaned siteSettings fields, not the campaign ID on page formConfig objects.
export const ORPHANED_SETTINGS_FIELDS = [
  "statsFoundingEs",
  "statsNetworkEs",
  "statsSurvivorsEs",
  "statsNetworkValueEs",
  "statsSurvivorsValueEs",
  "joinDestination",
  "resourcesDestination",
  "foundingMemberFormSrc",
  "fundraiseUpCampaignId",
  "navJoinEs",
];

const TARGET_IDS = ["siteSettings", "drafts.siteSettings"];
const ALLOWED_FLAGS = new Set(["--write", "--allow-production"]);
const VOLATILE_KEYS = ["_rev", "_updatedAt"];

// Resolves the dataset and write mode. Throws before any network call when the run is not allowed.
export function resolveTarget(argv, env) {
  const args = argv.slice(2);
  const flags = args.filter((arg) => arg.startsWith("--"));
  const positional = args.filter((arg) => !arg.startsWith("--"));
  const unknown = flags.filter((flag) => !ALLOWED_FLAGS.has(flag));
  if (unknown.length) throw new Error(`Unknown option: ${unknown.join(", ")}`);
  if (positional.length > 1) throw new Error("Pass at most one dataset name.");

  const dataset = (positional[0] ?? env.SANITY_STUDIO_DATASET ?? "").trim();
  if (!dataset) {
    throw new Error("Set a dataset: pass it as the first argument or set SANITY_STUDIO_DATASET. There is no default.");
  }

  const allowProduction = flags.includes("--allow-production");
  if (dataset === "production" && !(allowProduction && env.CONFIRM_PRODUCTION_WRITE === "siteSettings")) {
    throw new Error(
      'Refusing to run against "production". It needs both --allow-production and CONFIRM_PRODUCTION_WRITE=siteSettings, and runs only at cutover after a full backup and explicit approval.',
    );
  }

  return { dataset, write: flags.includes("--write"), allowProduction };
}

// Orphaned fields present (key set, even if null) on one siteSettings document.
export function orphanedFieldsOn(doc) {
  if (!doc) return [];
  return ORPHANED_SETTINGS_FIELDS.filter((field) => Object.hasOwn(doc, field));
}

function comparable(doc) {
  const copy = { ...doc };
  for (const key of VOLATILE_KEYS) delete copy[key];
  return copy;
}

// Compares pre-write and post-write snapshots (Map of id to doc or null). Empty means the write was clean.
export function verifyUnset(before, after) {
  const problems = [];
  for (const [id, prior] of before) {
    const current = after.get(id) ?? null;
    if (Boolean(prior) !== Boolean(current)) {
      problems.push(`${id}: document presence changed`);
      continue;
    }
    if (!prior) continue;

    for (const field of ORPHANED_SETTINGS_FIELDS) {
      if (Object.hasOwn(current, field)) problems.push(`${id}: ${field} is still set`);
    }

    const expected = comparable(prior);
    for (const field of orphanedFieldsOn(prior)) delete expected[field];
    const actual = comparable(current);
    const keys = new Set([...Object.keys(expected), ...Object.keys(actual)]);
    for (const key of keys) {
      if (!isDeepStrictEqual(expected[key], actual[key])) problems.push(`${id}: "${key}" changed unexpectedly`);
    }
  }
  return problems;
}

async function readTargets(client) {
  const docs = await client.fetch("*[_id in $ids]", { ids: TARGET_IDS });
  return new Map(TARGET_IDS.map((id) => [id, docs.find((doc) => doc._id === id) ?? null]));
}

export async function main(argv = process.argv) {
  const { dataset, write } = resolveTarget(argv, process.env);

  config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
  config({ path: fileURLToPath(new URL("../../web/.env", import.meta.url)), quiet: true });
  const projectId = process.env.SANITY_STUDIO_PROJECT_ID ?? process.env.SANITY_PROJECT_ID;
  const token = process.env.SANITY_API_TOKEN;
  if (!projectId || !token) throw new Error("Missing the Sanity project ID or SANITY_API_TOKEN (write token).");
  const client = createClient({ projectId, dataset, token, apiVersion: "2024-01-01", useCdn: false, perspective: "raw" });

  const before = await readTargets(client);
  for (const [id, doc] of before) {
    console.log(doc ? `${id}: exists` : `${id}: missing`);
    for (const field of orphanedFieldsOn(doc)) console.log(`  ${field} = ${JSON.stringify(doc[field])}`);
  }

  const plan = [...before].filter(([, doc]) => orphanedFieldsOn(doc).length > 0);
  if (plan.length === 0) {
    console.log(`Nothing to do: no orphaned siteSettings fields are set in ${dataset}.`);
    return;
  }
  if (!write) {
    console.log("Dry run: nothing changed. Re-run with --write to unset the fields listed above.");
    return;
  }

  const removed = Object.fromEntries(
    plan.map(([id, doc]) => [id, Object.fromEntries(orphanedFieldsOn(doc).map((field) => [field, doc[field]]))]),
  );
  const backupPath = join(tmpdir(), `unset-orphaned-siteSettings-${dataset}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  await writeFile(backupPath, JSON.stringify({ dataset, removed }, null, 2), { mode: 0o600, flag: "wx" });
  console.log(`Saved removed values to ${backupPath}`);

  const tx = client.transaction();
  for (const [id, doc] of plan) {
    tx.patch(id, (patch) => patch.ifRevisionId(doc._rev).unset(ORPHANED_SETTINGS_FIELDS));
  }
  await tx.commit();

  const after = await readTargets(client);
  const problems = verifyUnset(before, after);
  if (problems.length) throw new Error(`Verification failed in ${dataset}:\n${problems.join("\n")}`);
  const count = plan.reduce((sum, [, doc]) => sum + orphanedFieldsOn(doc).length, 0);
  console.log(`Unset ${count} field(s) across ${plan.length} document(s) in ${dataset}. Verified.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
