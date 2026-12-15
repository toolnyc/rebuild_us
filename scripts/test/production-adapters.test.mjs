import assert from "node:assert/strict";
import { lstat, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { digest, hashOutput, inspectStatic, pointTestsAtCandidate } from "../ci/artifact.mjs";
import { assertStudioApp, assertWorkspace, buildInfo, createStudioOps } from "../ci/studio.mjs";
import { assertCandidate, candidateFromOutput, createVercelOps, productionDomains, promotionStatus, stagingDomain,
  prepareBuildEnv, validatePulledEnv, vercelProjectId } from "../ci/vercel.mjs";

const sha = "a".repeat(40), projectId = "project1";
const target = { dataset: "production", host: "demo-studio", appId: "fakeappid" };
const opts = { ...target, sha, runId: "123", runAttempt: "2" };
const app = { id: target.appId, appHost: target.host, projectId, type: "studio" };

test("Sanity API application and schema manifest must match the exact project, host, app, and one workspace", () => {
  assert.doesNotThrow(() => assertStudioApp(app, target, projectId));
  const scoped = { id: target.appId, appHost: target.host };
  assert.doesNotThrow(() => assertStudioApp(scoped, target, projectId, [scoped]));
  assert.throws(() => assertStudioApp(scoped, target, projectId, [{ ...scoped, appHost: "other" }]), /did not match/);
  for (const bad of [null, { ...app, id: "other" }, { ...app, projectId: "other" }, { ...app, type: "coreApp" },
    { ...app, appHost: "other" }, scoped]) {
    assert.throws(() => assertStudioApp(bad, target, projectId), /did not match/);
  }
  const workspace = { projectId, dataset: "production" };
  assert.doesNotThrow(() => assertWorkspace({ workspaces: [workspace] }, target, projectId));
  for (const bad of [[], [workspace, workspace], [{ ...workspace, dataset: "staging" }]]) {
    assert.throws(() => assertWorkspace({ workspaces: bad }, target, projectId), /exact one-workspace/);
  }
});

test("Studio command success without required schema success or exact hosted run/attempt is not deployment proof", async () => {
  const expected = buildInfo(opts);
  const stub = ({ cliSchema = true, res }) => createStudioOps({ target, projectId, sha, runId: opts.runId,
    runAttempt: opts.runAttempt, env: {}, token: "secret", client: { request: async () => app },
    run(_label, tool, args, options) {
      assert.equal(tool, "pnpm");
      assert.deepEqual(args, ["--filter", "studio", "exec", "sanity", "deploy", "--yes", "--no-build", "--schema-required"]);
      assert.equal(options.env.SANITY_AUTH_TOKEN, "secret");
      return { ok: true, output: cliSchema ? "Deployed 1/1 schemas" : "application does not exist" };
    },
    request: async (url) => {
      assert.match(url, /^https:\/\/demo-studio\.sanity\.studio\/static\/build-info\.json\?ci=123-2-/);
      return res;
    },
    async wait(probe) { assert.equal(!!await probe(), true, "Exact hosted build-info was not present"); },
  });
  const good = await stub({ res: Response.json(expected) }).deploy();
  assert.equal(good, `${sha}/run-123/attempt-2`);
  await assert.rejects(stub({ cliSchema: false, res: Response.json(expected) }).deploy(), /did not confirm/);
  for (const bad of [
    new Response("", { status: 404 }), new Response("<html>wrong</html>"),
    ...["runAttempt", "runId", "sha", "host", "appId", "dataset"].map((key) => Response.json({ ...expected, [key]: "wrong" })),
    Response.json({ ...expected, extra: true }),
  ]) await assert.rejects(stub({ res: bad }).deploy(), /Exact hosted build-info/);
});

test("Studio baseline uses the public static manifest rather than the Dashboard redirect", async () => {
  const manifest = JSON.stringify({ workspaces: [{ projectId, dataset: target.dataset }] });
  const urls = [];
  const studio = createStudioOps({ target, projectId, sha, runId: opts.runId, runAttempt: opts.runAttempt,
    request: async (url) => {
      const path = new URL(url).pathname;
      urls.push(path);
      if (path === "/static/build-info.json") return new Response("", { status: 404 });
      if (path === "/static/create-manifest.json") return new Response(manifest);
      return Response.redirect("https://www.sanity.io/");
    },
  });
  assert.equal(await studio.observedRevision(), `manifest-sha256:${digest(manifest)}`);
  assert.deepEqual(urls, ["/static/build-info.json", "/static/create-manifest.json"]);
});

test("prebuilt artifact checks replace fixture dist, detect leakage, and preserve legacy SEO", async () => {
  const temp = await mkdtemp(join(tmpdir(), "production-output-"));
  try {
    const output = join(temp, ".vercel/output"), dist = join(temp, "dist"), staticRoot = join(output, "static");
    const write = async (path, body) => { await mkdir(dirname(path), { recursive: true }); await writeFile(path, body); };
    await write(join(dist, "index.html"), "Fixture announcement");
    await write(join(output, "config.json"), JSON.stringify({ route: "rebuild-us-staging.vercel.app" }));
    const canonical = (route) => `<link rel="canonical" href="https://www.rebuild.us${route}">`;
    for (const route of ["/", "/es/", "/resources", "/es/resources", "/privacy", "/es/privacy", "/share/a"]) {
      const html = route === "/" ? "<h1>Current &amp; published <em>content</em></h1><img src=\"https://cdn.sanity.io/images/project1/production/photo-1200x900.jpg\">" : "";
      await write(join(staticRoot, route, "index.html"), canonical(route) + html);
    }
    await write(join(staticRoot, "robots.txt"), "User-agent: *\nAllow: /\n\nSitemap: https://www.rebuild.us/sitemap.xml\n");
    await write(join(staticRoot, "sitemap.xml"), "<urlset></urlset>");
    await write(join(staticRoot, "404.html"), canonical("/404"));
    await pointTestsAtCandidate(dist, staticRoot);
    assert.equal((await lstat(dist)).isSymbolicLink(), true);
    assert.match(await readFile(join(dist, "index.html"), "utf8"), /Current &amp; published/);
    const content = { projectId, headline: "Current & published", heroAsset: "image-photo-1200x900-jpg", v2: false };
    const routes = await inspectStatic(staticRoot, content);
    assert.equal(routes.get("/__ci_nonexistent_route__").status, 404);
    assert.equal(routes.get("/share/a").hash, digest(canonical("/share/a")));
    await assert.rejects(inspectStatic(staticRoot, { ...content, headline: "Private draft" }), /current production hero/);
    const stable = await hashOutput(output);
    assert.equal(await hashOutput(output), stable);
    const leak = join(staticRoot, "leak.js");
    await write(leak, "Fixture announcement");
    await assert.rejects(hashOutput(output), /fixture or staging/);
    await write(leak, "https://cdn.sanity.io/images/project1/staging/photo-1200x900.jpg");
    await assert.rejects(hashOutput(output), /fixture or staging/);
    await write(leak, "nonpublic-token");
    await assert.rejects(hashOutput(output, [Buffer.from("nonpublic-token")]), /forbidden environment value/);
    await rm(leak);
    await write(join(output, ".env.production"), "redacted");
    await assert.rejects(hashOutput(output), /environment file/);
  } finally { await rm(temp, { recursive: true, force: true }); }
});

const candidate = { id: "dpl_candidate", host: "candidate.vercel.app" };
const orgId = "team_test";
const details = { id: candidate.id, url: candidate.host, target: "production", projectId: vercelProjectId,
  ownerId: orgId, meta: { githubCommitSha: sha, githubCommitRef: "main", githubDeployment: "1" } };

test("Vercel JSON identity, Production-only candidate, and tokenless pulled environment are enforced", () => {
  assert.deepEqual(candidateFromOutput(JSON.stringify({ deployment: { id: candidate.id, url: `https://${candidate.host}` } })), candidate);
  assert.throws(() => candidateFromOutput(JSON.stringify({ id: candidate.id, url: "https://evil.example" })), /did not return/);
  assert.doesNotThrow(() => assertCandidate(details, { sha, orgId, url: candidate.host }));
  for (const altered of [{ target: null }, { ownerId: "other" }, { meta: { ...details.meta, githubCommitSha: "wrong" } }]) {
    assert.throws(() => assertCandidate({ ...details, ...altered }, { sha, orgId, url: candidate.host }), /did not match/);
  }
  const env = { SANITY_PROJECT_ID: projectId, SANITY_DATASET: "production", AXIOM_DATASET: "existing" };
  assert.doesNotThrow(() => validatePulledEnv(env, projectId));
  for (const altered of [{ SANITY_DATASET: "staging" }, { SANITY_API_TOKEN: "secret" }, { REBUILD_TEST_CONTENT: "on" }]) {
    assert.throws(() => validatePulledEnv({ ...env, ...altered }, projectId), /do not match|forbidden/);
  }
});

test("only rehearsal removes the legacy token from the disposable file without changing other settings", async (t) => {
  const temp = await mkdtemp(join(tmpdir(), "candidate-env-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const path = join(temp, ".env.production.local");
  const data = `SANITY_PROJECT_ID=${projectId}\nSANITY_DATASET=production\nSANITY_API_TOKEN="example"\nAXIOM_DATASET="unchanged"\n`;
  await writeFile(path, data);
  await assert.rejects(prepareBuildEnv(path, data, projectId, false), /forbidden/);
  assert.equal(await readFile(path, "utf8"), data);
  const scanned = await prepareBuildEnv(path, data, projectId, true);
  assert.equal(scanned.SANITY_API_TOKEN, "example");
  assert.equal(await readFile(path, "utf8"), data.replace('SANITY_API_TOKEN="example"', ""));
  await assert.rejects(prepareBuildEnv(path, data + "REBUILD_TEST_CONTENT=1\n", projectId, true), /forbidden/);
  await assert.rejects(prepareBuildEnv(path, data.replace("=production", "=staging"), projectId, true), /do not match/);
});

test("Vercel API observes pending promotion even if old, checks all aliases, and confirms served artifact bytes", async () => {
  const home = "<html>exact verified artifact</html>";
  let status = "pending";
  let staging = "dpl_staging";
  const requested = [];
  const vercel = createVercelOps({ orgId, projectId: vercelProjectId, token: "secret", sha, env: {},
    requestJson: async (url) => {
      assert.equal(url.searchParams.get("teamId"), orgId);
      if (url.pathname.startsWith("/v9/projects")) return { id: vercelProjectId, accountId: orgId,
        rootDirectory: "apps/web", name: "rebuild-us-web", autoAssignCustomDomains: false,
        lastAliasRequest: { jobStatus: status, requestedAt: 1 } };
      const host = url.pathname.split("/").at(-1);
      return { deploymentId: host === stagingDomain ? staging : candidate.id };
    },
    request: async url => { requested.push(url.hostname); return new Response(home); },
  });
  assert.equal(promotionStatus({ lastAliasRequest: { jobStatus: "pending", requestedAt: 1 } }), "pending");
  await assert.rejects(vercel.requireNoPending(), /is pending/);
  status = "succeeded";
  await vercel.requireNoPending();
  const routes = new Map([["/", { status: 200, hash: digest(home) }]]);
  await vercel.verify(candidate, routes, { [stagingDomain]: staging });
  assert.deepEqual(requested.sort(), [...productionDomains].sort());
  staging = "dpl_changed";
  await assert.rejects(vercel.verify(candidate, routes, { [stagingDomain]: "dpl_staging" }), /Staging alias changed/);
});
