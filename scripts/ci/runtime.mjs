import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export const web = join(root, "apps/web");
export const studio = join(root, "apps/studio");
export const requireStudio = createRequire(join(studio, "package.json"));
export const shaPattern = /^[a-f0-9]{40}$/;
export const sha256Pattern = /^[a-f0-9]{64}$/;

export class CiError extends Error {}
export function ensure(ok, message) {
  if (!ok) throw new CiError(message);
}

export function safeMessage(error) {
  return error instanceof CiError ? error.message : "Unexpected error; details withheld.";
}

export function publicEnv(env, dataset, extra = {}) {
  const clean = { ...env };
  for (const key of ["SANITY_AUTH_TOKEN", "VERCEL_TOKEN", "GH_TOKEN", "GITHUB_TOKEN",
    "VERCEL_ORG_ID", "VERCEL_PROJECT_ID", "REBUILD_TEST_CONTENT", "SANITY_API_TOKEN"]) delete clean[key];
  return {
    ...clean,
    SANITY_PROJECT_ID: env.SANITY_PROJECT_ID,
    SANITY_STUDIO_PROJECT_ID: env.SANITY_PROJECT_ID,
    SANITY_DATASET: dataset,
    SANITY_STUDIO_DATASET: dataset,
    // Explicit empty values also prevent dotenv from supplying a local override.
    REBUILD_TEST_CONTENT: "",
    SANITY_API_TOKEN: "",
    VERCEL_ENV: dataset === "production" ? "production" : "preview",
    NO_COLOR: "1",
    ...extra,
  };
}

export function command(label, executable, args, { cwd = root, env, timeout = 300_000 } = {}) {
  const result = spawnSync(executable, args, {
    cwd, env, timeout, killSignal: "SIGKILL", encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"], maxBuffer: 12 * 1024 * 1024,
  });
  // Tool diagnostics and assertion diffs can contain content or credentials.
  return {
    ok: !result.error && result.status === 0,
    output: result.stdout ?? "",
    stderr: result.stderr ?? "",
    failure: `${label} ${result.error?.code === "ETIMEDOUT" ? "timed out" : "failed"} (details withheld).`,
  };
}

export function requireSuccess(result) {
  ensure(result.ok, result.failure);
  return result;
}

export function readHead() {
  const head = requireSuccess(command("Read checked revision", "git", ["rev-parse", "HEAD"])).output.trim();
  ensure(shaPattern.test(head) && !/^0+$/.test(head), "Invalid checked revision.");
  return head;
}

export async function fetchResponse(url, options = {}) {
  return fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(12_000), ...options });
}

export async function fetchJson(url, options) {
  const res = await fetchResponse(url, options);
  if (!res.ok) throw new CiError(`Provider read failed (HTTP ${res.status}).`);
  return res.json();
}

export async function poll(probe, { tries, label, interval = 3000 }) {
  for (let attempt = 0; attempt < tries; attempt++) {
    const result = await probe();
    if (result) return result;
    if (attempt + 1 < tries) await sleep(interval);
  }
  throw new CiError(`${label} could not be verified before the deadline.`);
}

// Resolve from the already installed Studio dependency, with no extra package or CLI auth state.
export function sanityClient(projectId, dataset, token) {
  const { createClient } = requireStudio("@sanity/client");
  return createClient({
    projectId, dataset, ...(token ? { token } : {}),
    apiVersion: "2024-08-01", perspective: "published", useCdn: false,
    timeout: 12_000, maxRetries: 0,
  });
}
