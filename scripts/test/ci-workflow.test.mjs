import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runChecks, stagingInputsChanged, stagingNeedsStudio } from "../ci/checks.mjs";
import { publicEnv, root } from "../ci/runtime.mjs";

const workflow = readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8");
const resolver = workflow.split("        run: |\n", 2)[1].split("\n      - uses:")[0].replace(/^ {10}/gm, "");
const sha = "a".repeat(40);
function resolve(env) {
  const temp = mkdtempSync(join(tmpdir(), "ci-ref-"));
  try {
    const file = join(temp, "output");
    const run = spawnSync("bash", ["-e", "-c", resolver], { env: { ...env, GITHUB_OUTPUT: file }, encoding: "utf8" });
    return { ...run, outputs: run.status === 0 ? Object.fromEntries(readFileSync(file, "utf8").trim().split("\n").map((l) => l.split("="))) : {} };
  } finally { rmSync(temp, { recursive: true, force: true }); }
}

test("PRs check the synthetic merge with the base branch dataset and cannot reach a deployment job", () => {
  for (const [base, dataset] of [["main", "production"], ["staging", "staging"]]) {
    const run = resolve({ GITHUB_EVENT_NAME: "pull_request", GITHUB_BASE_REF: base, GITHUB_SHA: sha,
      GITHUB_REF: "refs/pull/6/merge", GITHUB_REF_NAME: "6/merge" });
    assert.equal(run.status, 0);
    assert.deepEqual(run.outputs, { ref: sha, branch: base, dataset, production_enabled: "false" });
  }
  const checks = workflow.split("\n  deploy-staging-studio:", 1)[0];
  assert.doesNotMatch(checks, /secrets\.|pull_request_target|^ +paths:/m);
  assert.match(checks, /^permissions:\n  contents: read$/m);
  for (const section of workflow.split("\n  deploy-").slice(1)) {
    assert.doesNotMatch(section, /github.event_name == 'pull_request'/);
    assert.match(section, /needs: checks\n    environment: (?:production|staging)/);
    assert.match(section, /ref: \$\{\{ needs\.checks\.outputs\.sha \}\}/);
    assert.match(section, /persist-credentials: false/);
  }
});

test("main triggers resolve a moving branch, serialize together, and reject invalid manual refs", () => {
  for (const type of ["push", "workflow_dispatch", "repository_dispatch"]) {
    const run = resolve({ GITHUB_EVENT_NAME: type, GITHUB_REF_TYPE: "branch", GITHUB_REF_NAME: "main",
      GITHUB_REF: "refs/heads/main", GITHUB_SHA: sha, PRODUCTION_DEPLOY_ENABLED: "true", DISPATCH_ACTION: "sanity-production-publish" });
    assert.equal(run.status, 0);
    assert.deepEqual(run.outputs, { ref: "refs/heads/main", branch: "main", dataset: "production", production_enabled: "true" });
  }
  assert.match(workflow, /github\.ref_name == 'main' && 'production'/);
  assert.match(workflow, /cancel-in-progress: \$\{\{ github.event_name == 'pull_request' \}\}/);
  for (const [type, ref, refType, action] of [
    ["workflow_dispatch", "refs/heads/fix/main", "branch"], ["workflow_dispatch", "refs/tags/main", "tag"],
    ["repository_dispatch", "refs/heads/staging", "branch", "sanity-production-publish"],
    ["repository_dispatch", "refs/heads/main", "branch", "other"],
  ]) {
    const run = resolve({ GITHUB_EVENT_NAME: type, GITHUB_REF: ref, GITHUB_REF_TYPE: refType, DISPATCH_ACTION: action });
    assert.equal(run.status, 1);
    assert.equal(Object.keys(run.outputs).length, 0);
  }
  assert.equal(resolve({ GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_REF: "refs/heads/main",
    GITHUB_REF_TYPE: "branch", GITHUB_REF_NAME: "main", PRODUCTION_DEPLOY_ENABLED: "TRUE" }).outputs.production_enabled, "false");
});

test("candidate-only dispatch requires manual main and explicitly disabled production", () => {
  const env = { GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_REF_TYPE: "branch", GITHUB_REF_NAME: "main",
    GITHUB_REF: "refs/heads/main", CANDIDATE_ONLY: "true", PRODUCTION_DEPLOY_ENABLED: "false" };
  const result = resolve(env);
  assert.equal(result.status, 0);
  assert.equal(result.outputs.production_enabled, "false");
  for (const change of [{ GITHUB_EVENT_NAME: "push" }, { GITHUB_EVENT_NAME: "repository_dispatch" },
    { GITHUB_REF: "refs/heads/staging" }, { PRODUCTION_DEPLOY_ENABLED: "true" }, { PRODUCTION_DEPLOY_ENABLED: "" }]) {
    assert.equal(resolve({ ...env, ...change }).status, 1);
  }
  assert.match(workflow, /!inputs\.candidate_only && secrets\.SANITY_AUTH_TOKEN/);
});

function bootstrap({ env = {}, web = {}, studio = {}, marker } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "ci-workflow-only-"));
  try {
    for (const dir of [".github/workflows", "apps/web", "apps/studio", "bin"]) mkdirSync(join(cwd, dir), { recursive: true });
    const wf = join(cwd, ".github/workflows/ci.yml");
    writeFileSync(wf, workflow);
    writeFileSync(join(cwd, "package.json"), JSON.stringify({ private: true }));
    writeFileSync(join(cwd, "apps/web/package.json"), JSON.stringify({ scripts: { test: "astro build", ...web } }));
    writeFileSync(join(cwd, "apps/studio/package.json"), JSON.stringify({ scripts: { build: "sanity build", ...studio } }));
    if (marker) {
      mkdirSync(join(cwd, "apps/studio/scripts"));
      writeFileSync(join(cwd, "apps/studio/scripts/check-markers.mjs"), marker);
    }
    assert.equal(existsSync(join(cwd, "scripts/ci")), false);
    writeFileSync(join(cwd, "bin/git"), `#!/bin/sh\n[ "$*" = "rev-parse HEAD" ] && printf '${sha}\\n'\n`, { mode: 0o755 });
    writeFileSync(join(cwd, "bin/pnpm"), `#!/usr/bin/env node
const fs = require("node:fs");
const env = process.env;
for (const key of ["SANITY_AUTH_TOKEN", "VERCEL_TOKEN", "GH_TOKEN", "GITHUB_TOKEN"]) {
  if (env[key] !== undefined) process.exit(1);
}
const keys = ["SANITY_PROJECT_ID", "SANITY_STUDIO_PROJECT_ID", "SANITY_DATASET", "SANITY_STUDIO_DATASET",
  "VERCEL_ENV", "REBUILD_TEST_CONTENT", "SANITY_API_TOKEN"];
fs.appendFileSync(env.COMMAND_LOG, JSON.stringify({
  cwd: require("node:path").relative(fs.realpathSync(env.FIXTURE_ROOT), process.cwd()),
  args: process.argv.slice(2), environment: keys.map(key => env[key]),
}) + "\\n");
`, { mode: 0o755 });
    const commandLog = join(cwd, "commands"), output = join(cwd, "output");
    const source = readFileSync(wf, "utf8").split("\n      - id: checked\n")[1].split("\n\n  deploy-staging-studio:")[0];
    const step = source.split("        run: |\n")[1].replace(/^ {10}/gm, "");
    const run = spawnSync("bash", ["-e", "-c", step], { cwd, encoding: "utf8", env: {
      ...process.env, PATH: `${join(cwd, "bin")}:${process.env.PATH}`, FIXTURE_ROOT: cwd, COMMAND_LOG: commandLog,
      GITHUB_EVENT_NAME: "pull_request", GITHUB_BASE_REF: "main", GITHUB_SHA: sha, GITHUB_REF: "refs/pull/6/merge",
      CI_BRANCH: "main", CI_DATASET: "production", SANITY_PROJECT_ID: "nj0067fd",
      REBUILD_TEST_CONTENT: "leftover-fixture", SANITY_API_TOKEN: "secret", SANITY_AUTH_TOKEN: "secret",
      VERCEL_TOKEN: "secret", GH_TOKEN: "secret", GITHUB_TOKEN: "secret", VERCEL_ENV: "preview",
      GITHUB_OUTPUT: output, ...env,
    } });
    const commands = existsSync(commandLog) ? readFileSync(commandLog, "utf8").trim().split("\n").map(JSON.parse) : [];
    return { ...run, commands, output: existsSync(output) ? readFileSync(output, "utf8") : "" };
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}

test("a splash checkout with only the workflow can run the exact checks and publish the checked merge SHA", () => {
  const run = bootstrap();
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.output, `sha=${sha}\nstaging_studio=false\n`);
  assert.deepEqual(run.commands.map(({ cwd, args }) => [cwd, args]), [
    ["apps/web", ["dlx", "--package=@astrojs/check@0.9.12", "--package=typescript@6.0.3", "astro-check"]],
    ["apps/studio", ["dlx", "--package=typescript@6.0.3", "tsc", "--noEmit", "-p", "."]],
    ["", ["--filter", "web", "test"]], ["", ["--filter", "web", "run", "--if-present", "test:v2"]],
    ["", ["--filter", "web", "run", "--if-present", "test:environments"]],
    ["", ["--filter", "studio", "run", "--if-present", "test"]], ["", ["--filter", "studio", "build"]],
  ]);
  for (const { environment } of run.commands) {
    assert.deepEqual(environment, ["nj0067fd", "nj0067fd", "production", "production", "production", "", ""]);
  }
  const staging = bootstrap({ env: { GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_REF: "refs/heads/staging",
    CI_BRANCH: "staging", CI_DATASET: "staging" }, web: { typecheck: "astro check" }, studio: { typecheck: "tsc" } });
  assert.equal(staging.status, 0, staging.stderr);
  assert.equal(staging.output, `sha=${sha}\nstaging_studio=false\n`);
  assert.deepEqual(staging.commands.slice(0, 2).map(({ args }) => args),
    [["--filter", "web", "typecheck"], ["--filter", "studio", "typecheck"]]);
  assert.deepEqual(staging.commands[0].environment, ["nj0067fd", "nj0067fd", "staging", "staging", "preview", "", ""]);
  const dispatch = bootstrap({ env: { GITHUB_EVENT_NAME: "repository_dispatch", GITHUB_REF: "refs/heads/main",
    DISPATCH_ACTION: "sanity-production-publish" } });
  assert.equal(dispatch.status, 0, dispatch.stderr);
});

test("bootstrap refuses invalid targets and incomplete V2 CI without bypassing the production PR marker gate", () => {
  for (const env of [{ SANITY_PROJECT_ID: "" }, { CI_DATASET: "staging" }, { GITHUB_SHA: "b".repeat(40) }]) {
    const run = bootstrap({ env });
    assert.equal(run.status, 1);
    assert.deepEqual(run.commands, []);
    assert.equal(run.output, "");
  }
  const web = { "test:v2": "node fixtures" };
  assert.match(bootstrap({ web }).stderr, /marker gate is missing/);
  const blocked = bootstrap({ web, marker: `
    if (process.argv.slice(2).join(" ") !== "production --redact" || process.env.SANITY_API_TOKEN !== "") process.exit(2);
    console.log("doc.field: [redacted marker]");
    console.log("private fixture value");
    console.log("1 matching strings in production.");
    process.exit(1);
  ` });
  assert.equal(blocked.status, 1);
  assert.match(blocked.stdout, /doc\.field: \[redacted marker\]/);
  assert.doesNotMatch(blocked.stdout, /private fixture value/);
  assert.match(blocked.stderr, /Production marker gate failed/);
  const incomplete = bootstrap({ web, marker: 'console.log("0 matching strings in production.");' });
  assert.equal(incomplete.status, 1);
  assert.match(incomplete.stdout, /0 matching strings in production/);
  assert.match(incomplete.stderr, /fallback is only supported on the legacy splash line/);
});

test("shared CI runs the environment matrix after live tests without configuring a Git identity", (t) => {
  if (!JSON.parse(readFileSync(join(root, "package.json"))).scripts?.["test:infra"]) {
    t.skip("Shared infrastructure package script has not landed on this bootstrap line.");
    return;
  }
  const calls = [];
  const run = () => runChecks({ dataset: "production", markerGate: false, env: {}, log: () => {},
    run(_label, executable, args) {
      calls.push([executable, ...args]);
      return { ok: true };
    },
  });
  run();
  assert.equal(calls.some(([tool]) => tool === "git"), false);
  const names = calls.map(args => args.at(-1));
  assert.ok(names.indexOf("test:environments") > names.indexOf("test"));
  assert.ok(names.indexOf("test:environments") < names.indexOf("build"));
  assert.equal(names.at(-1), "test:infra");
});

test("staging deploys for unknown diffs, manual events, and Studio/toolchain inputs only", async () => {
  const before = "b".repeat(40);
  for (const value of [undefined, "", "0".repeat(40), "not-a-sha"]) {
    assert.equal(stagingInputsChanged(value, sha, () => assert.fail("must not diff")), true);
  }
  assert.equal(stagingInputsChanged(before, sha, () => ({ ok: false })), true);
  assert.equal(await stagingNeedsStudio({ event: "workflow_dispatch" }), true);
  assert.equal(await stagingNeedsStudio({ event: "pull_request" }), false);
  const names = (...files) => (_label, _exe, args) => {
    assert.deepEqual(args, ["diff", "--no-renames", "--name-only", "-z", before, sha, "--"]);
    return { ok: true, output: files.map(f => `${f}\0`).join("") };
  };
  for (const file of ["apps/studio/package.json", "pnpm-lock.yaml", "package.json", "pnpm-workspace.yaml",
    ".nvmrc", ".npmrc", ".github/workflows/ci.yml", "scripts/lib/environments.mjs", "scripts/ci/studio.mjs"]) {
    assert.equal(stagingInputsChanged(before, sha, names(file)), true, file);
  }
  assert.equal(stagingInputsChanged(before, sha, names("apps/web/src/index.astro", "docs/environments.md")), false);
});

test("coalesced staging pushes include changes since hosted Studio, not just the last web push", async () => {
  const hosted = "c".repeat(40);
  const push = { event: "push", before: "b".repeat(40), sha };
  const diff = (_label, _tool, args) => ({ ok: true, output: args.includes(hosted)
    ? "apps/studio/sanity.config.ts\0apps/web/package.json\0" : "apps/web/package.json\0" });
  const marker = { sha: hosted, runId: "34", runAttempt: "1", dataset: "staging",
    host: "rebuild-us-staging", appId: "ck7gqk9vvug43du0fixso9t1" };
  const check = (info) => stagingNeedsStudio(push, diff, async () => Response.json(info));
  assert.equal(await check(marker), true);
  assert.equal(await check({ ...marker, sha: push.before }), false);
  assert.equal(await check({ ...marker, sha: push.before, dataset: "production" }), true);
  assert.equal(await stagingNeedsStudio(push, diff, async () => { throw Error("offline"); }), true);
});

test("live build environment is explicit and removes all deployment credentials and fixture overrides", () => {
  const env = publicEnv({ SANITY_PROJECT_ID: "project", SANITY_AUTH_TOKEN: "secret", VERCEL_TOKEN: "secret",
    GH_TOKEN: "secret", SANITY_STUDIO_DATASET: "staging", SANITY_DATASET: "staging",
    REBUILD_TEST_CONTENT: "fixture", SANITY_API_TOKEN: "secret", VERCEL_ENV: "preview" }, "production");
  assert.equal(env.SANITY_DATASET, "production");
  assert.equal(env.SANITY_STUDIO_DATASET, "production");
  assert.equal(env.SANITY_STUDIO_PROJECT_ID, "project");
  assert.equal(env.VERCEL_ENV, "production");
  assert.equal(env.REBUILD_TEST_CONTENT, "");
  assert.equal(env.SANITY_API_TOKEN, "");
  for (const name of ["SANITY_AUTH_TOKEN", "VERCEL_TOKEN", "GH_TOKEN"]) assert.equal(Object.hasOwn(env, name), false);
});
