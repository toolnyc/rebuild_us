import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { getStudioTarget } from "../lib/environments.mjs";
import { hostedBuildInfo } from "./studio.mjs";
import { command, ensure, publicEnv, readHead, requireSuccess, root, safeMessage, shaPattern, studio, web } from "./runtime.mjs";

const loadPackage = (directory) => JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
const hasScript = (directory, script) => Object.hasOwn(loadPackage(directory).scripts ?? {}, script);
export const isV2 = () => hasScript(web, "test:v2");

export async function stagingNeedsStudio({ event, sha }, run = command, request) {
  if (event === "workflow_dispatch") return true;
  if (event !== "push") return false;
  // Pending pushes can coalesce, so the last event's parent may never have deployed.
  const marker = await hostedBuildInfo(getStudioTarget("staging"), crypto.randomUUID(), request).catch(() => null);
  return stagingInputsChanged(marker?.sha, sha, run);
}

export function stagingInputsChanged(before, sha, run = command) {
  if (!shaPattern.test(before ?? "") || /^0+$/.test(before)) return true;
  const diff = run("Compare staging inputs", "git", ["diff", "--no-renames", "--name-only", "-z", before, sha, "--"]);
  if (!diff.ok) return true;
  return diff.output.split("\0").filter(Boolean).some((name) =>
    !/^(apps\/web\/|docs\/|scripts\/test\/)/.test(name));
}

export function runChecks({ dataset, markerGate, env, log = console.log, cwd = root, run = command }) {
  const v2 = isV2();
  const marker = join(studio, "scripts/check-markers.mjs");
  ensure(!v2 || existsSync(marker), "The V2 production marker gate is missing.");
  const step = (label, tool, args, options = {}) => {
    requireSuccess(run(label, tool, args, { cwd, env, ...options }));
    log(`${label}: passed`);
  };
  const typecheck = (app, dir, fallback) => {
    if (hasScript(dir, "typecheck")) step(`${app} typecheck`, "pnpm", ["--filter", app, "typecheck"]);
    // Remove after both the splash bootstrap and V2 line have locked typecheck scripts.
    else step(`${app} typecheck (bootstrap)`, "pnpm", fallback, { cwd: dir });
  };
  typecheck("web", web, ["dlx", "--package=@astrojs/check@0.9.12", "--package=typescript@6.0.3", "astro-check"]);
  typecheck("studio", studio, ["dlx", "--package=typescript@6.0.3", "tsc", "--noEmit", "-p", "."]);
  step(`Web tests (${dataset} published)`, "pnpm", ["--filter", "web", "test"]);
  step(v2 ? "Web fixture tests" : "Optional web fixture command (legacy)", "pnpm", ["--filter", "web", "run", "--if-present", "test:v2"]);
  step(hasScript(web, "test:environments") ? "Web environment fixture tests" : "Optional web environment fixture command (legacy)",
    "pnpm", ["--filter", "web", "run", "--if-present", "test:environments"]);
  step(hasScript(studio, "test") ? "Studio tests" : "Optional Studio test command (legacy)", "pnpm", ["--filter", "studio", "run", "--if-present", "test"]);
  step("Studio build", "pnpm", ["--filter", "studio", "build"]);

  if (hasScript(root, "test:infra")) {
    step("Offline infrastructure tests", "pnpm", ["test:infra"]);
  }
  else {
    // Shared runner present before the root test:infra package script lands.
    const dir = join(root, "scripts/test");
    const tests = readdirSync(dir).filter((name) => /^(ci|production)-.*\.test\.mjs$/.test(name));
    ensure(tests.length, "Missing offline infrastructure tests.");
    step("Offline infrastructure tests (bootstrap)", "node", ["--test", ...tests.map((name) => join(dir, name))]);
  }

  if (markerGate && v2) {
    ensure(dataset === "production" && env.SANITY_API_TOKEN === "", "Marker gate requires tokenless published production reads.");
    const result = run("Production marker gate", "node", [marker, "production", "--redact"], { cwd, env });
    // This is the explicitly redacted scanner; only accept its structural
    // output. Unexpected output is withheld, not forwarded to Actions.
    for (const line of result.output.split(/\r?\n/)) {
      if (/^\d+ matching strings in production\.$/.test(line) ||
        /^[a-zA-Z0-9_.[\]-]+: \[redacted marker\]$/.test(line)) log(line);
    }
    requireSuccess(result);
    ensure(result.output.split(/\r?\n/).includes("0 matching strings in production."),
      "Production marker gate did not confirm a clean redacted scan.");
    log("Production marker gate: passed");
  }
}

async function main() {
  const env = process.env;
  const dataset = env.CI_DATASET;
  ensure(dataset === "production" || dataset === "staging", "Missing or invalid CI dataset.");
  // Kept independent of the deployment target map for the workflow-only rollout.
  ensure(env.SANITY_PROJECT_ID === "nj0067fd", "Set the repository SANITY_PROJECT_ID to the verified Rebuild project.");
  const sha = readHead();
  if (env.GITHUB_EVENT_NAME === "pull_request") {
    ensure(env.GITHUB_SHA === sha, "Pull request checkout is not its test merge.");
  }
  runChecks({ dataset, markerGate: env.GITHUB_EVENT_NAME === "pull_request" && dataset === "production",
    env: publicEnv(env, dataset) });
  const deploy = dataset === "staging" && await stagingNeedsStudio({ event: env.GITHUB_EVENT_NAME, sha });
  appendFileSync(env.GITHUB_OUTPUT, `sha=${sha}\nstaging_studio=${deploy}\n`);
  console.log(`Checked source: ${sha}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await main(); } catch (error) { console.error(safeMessage(error)); process.exitCode = 1; }
}
