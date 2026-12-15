import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { CiError, command, ensure, fetchResponse, poll, requireSuccess, shaPattern, studio } from "./runtime.mjs";

export function assertStudioApp(app, target, projectId, scopedApplications = []) {
  const matchesProject = app?.projectId === projectId
    || (app?.projectId === undefined && scopedApplications.some(
      (member) => member.id === target.appId && member.appHost === target.host &&
        (member.projectId === undefined || member.projectId === projectId) &&
        (member.type === undefined || member.type === "studio")));
  ensure(app?.id === target.appId && app.appHost === target.host &&
    matchesProject && (app.type === undefined || app.type === "studio"),
  "Sanity application ID, project, host, or type did not match the selected Studio target.");
}

export function buildInfo({ sha, dataset, host, appId, runId, runAttempt }) {
  ensure(shaPattern.test(sha ?? "") && /^[1-9][0-9]*$/.test(runId ?? "") &&
    /^[1-9][0-9]*$/.test(runAttempt ?? ""), "Missing checked revision or unique Actions run/attempt.");
  return { sha, dataset, host, appId, runId, runAttempt };
}

const fields = ["sha", "dataset", "host", "appId", "runId", "runAttempt"];
export function matchesBuildInfo(actual, expected) {
  return actual && Object.keys(actual).length === fields.length &&
    fields.every((key) => Object.hasOwn(actual, key) && actual[key] === expected[key]);
}

export function studioRevision(info) {
  return `${info.sha}/run-${info.runId}/attempt-${info.runAttempt}`;
}

export async function hostedBuildInfo(target, probe, request = fetchResponse) {
  const url = `https://${target.host}.sanity.studio/static/build-info.json?ci=${probe}`;
  const res = await request(url, { redirect: "manual" });
  if (!res.ok) return null;
  let info;
  try { info = await res.json(); } catch { return null; }
  if (!info || !shaPattern.test(info.sha) || !/^[1-9][0-9]*$/.test(info.runId) ||
    !/^[1-9][0-9]*$/.test(info.runAttempt)) return null;
  const expected = { ...target, sha: info.sha, runId: info.runId, runAttempt: info.runAttempt };
  return matchesBuildInfo(info, expected) ? info : null;
}

export function assertWorkspace(manifest, target, projectId) {
  const workspaces = manifest?.workspaces;
  ensure(Array.isArray(workspaces) && workspaces.length === 1
    && workspaces[0].projectId === projectId && workspaces[0].dataset === target.dataset,
  "Studio schema manifest does not contain the exact one-workspace project and dataset.");
}

export function createStudioOps({ target, projectId, client, env, token, sha, runId, runAttempt, request = fetchResponse,
  run = command, wait = poll }) {
  ensure(/^[a-z][a-z0-9-]+$/.test(target.host ?? "") && /^[a-z0-9]+$/.test(target.appId ?? ""),
    "Missing or invalid registered Studio host/app ID.");
  const expected = buildInfo({ sha, ...target, runId, runAttempt });
  const origin = `https://${target.host}.sanity.studio`;
  const dist = join(studio, "dist");
  const validate = async () => {
    let app, scopedApplications;
    try {
      app = await client.request({ uri: `/user-applications/${target.appId}` });
      // The installed CLI lists Studio apps through this project-host API.
      // Membership also proves project scope when the result omits projectId.
      if (app && app.projectId === undefined) {
        scopedApplications = await client.request({ uri: "/user-applications", query: { appType: "studio" } });
        ensure(Array.isArray(scopedApplications), "Invalid project Studio application list.");
      }
    }
    catch { throw new CiError("Could not validate the Sanity application with the Deploy Studio credential."); }
    assertStudioApp(app, target, projectId, scopedApplications);
  };
  const hostedInfo = () => hostedBuildInfo(target, `${runId}-${runAttempt}-${crypto.randomUUID()}`, request);
  return {
    validate,
    async observedRevision() {
      const actual = await hostedInfo();
      if (actual) return studioRevision(actual);
      // Managed hosting may redirect the root to Sanity Dashboard even though
      // static files are public. Hash the deployed manifest when no CI marker exists.
      const probe = `${runId}-${runAttempt}-${crypto.randomUUID()}`;
      const manifest = await request(`${origin}/static/create-manifest.json?ci=${probe}`, { redirect: "manual" });
      if (manifest.ok) {
        const text = await manifest.text();
        let data;
        try { data = JSON.parse(text); } catch { /* Legacy Studio HTML fallback. */ }
        if (data) {
          assertWorkspace(data, target, projectId);
          return `manifest-sha256:${createHash("sha256").update(text).digest("hex")}`;
        }
      }
      const res = await request(`${origin}/?ci=${probe}`, { redirect: "manual" });
      ensure(res.ok && /text\/html/i.test(res.headers.get("content-type") ?? ""), "Live Studio revision could not be read.");
      const hash = createHash("sha256").update(Buffer.from(await res.arrayBuffer())).digest("hex");
      return `shell-sha256:${hash}`;
    },
    async prepare() {
      await validate();
      requireSuccess(run("Studio build", "pnpm", ["--filter", "studio", "build"], { env, timeout: 360_000 }));
      // Sanity 4.22 deploy --no-build does not extract schema manifests.
      requireSuccess(run("Extract Studio schema manifest", "pnpm", ["--filter", "studio", "exec", "sanity",
        "manifest", "extract", "--path", join(dist, "static")], { env, timeout: 150_000 }));
      assertWorkspace(JSON.parse(await readFile(join(dist, "static/create-manifest.json"), "utf8")), target, projectId);
      await writeFile(join(dist, "static/build-info.json"), `${JSON.stringify(expected)}\n`, { flag: "wx" });
      // Revalidate after the build to put the app/host check next to the upload.
      await validate();
    },
    async deploy() {
      const result = requireSuccess(run("Studio deployment/schema store", "pnpm", ["--filter", "studio", "exec", "sanity",
        "deploy", "--yes", "--no-build", "--schema-required"], { env: { ...env, SANITY_AUTH_TOKEN: token }, timeout: 240_000 }));
      ensure(/\bDeployed 1\/1 schemas\b/.test(`${result.output}\n${result.stderr}`),
        "Sanity CLI did not confirm the required schema was stored.");
      await wait(async () => {
        try { return matchesBuildInfo(await hostedInfo(), expected); }
        catch { return false; }
      }, { tries: 18, interval: 4000, label: "Exact hosted Studio build-info" });
      return studioRevision(expected);
    },
  };
}
