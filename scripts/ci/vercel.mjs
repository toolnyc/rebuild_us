import { readFile, rm, writeFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { command, ensure, fetchJson, fetchResponse, poll, requireSuccess, requireStudio, root, web } from "./runtime.mjs";
import { digest } from "./artifact.mjs";

export const vercelProjectId = "prj_PwFAaSe4EmbkUg4gc2WlNmERhnh2";
export const productionDomains = ["www.rebuild.us", "survivors.rebuild.us", "rebuild-us-web.vercel.app"];
export const stagingDomain = "rebuild-us-staging.vercel.app";
export const deploymentId = /^dpl_[a-zA-Z0-9]+$/;
// The pinned CLI's ID-env link has no repoRoot override. Build still uses the
// remote apps/web root, but pull/build/deploy resolve .vercel at the command cwd.
export const prebuiltOutput = join(root, ".vercel/output");
const candidateHost = /^[a-z0-9][a-z0-9-]+\.vercel\.app$/;
const pendingStates = new Set(["pending", "in-progress"]);
const terminalStates = new Set(["succeeded", "failed", "skipped", "canceled", "cancelled"]);
const linkFile = join(root, ".vercel/project.json");
const envFiles = [join(web, ".vercel/.env.production.local"), join(root, ".vercel/.env.production.local")];
const allDomains = [...productionDomains, stagingDomain];

export function promotionStatus(project) {
  const info = project.lastAliasRequest;
  if (info == null) return "none";
  return pendingStates.has(info.jobStatus) || terminalStates.has(info.jobStatus) ? info.jobStatus : "unknown";
}

export function assertCandidate(details, { sha, orgId, url }) {
  ensure(deploymentId.test(details.id) && details.url === url && details.target === "production"
    && details.projectId === vercelProjectId && details.ownerId === orgId
    && details.meta?.githubCommitSha === sha && details.meta?.githubCommitRef === "main"
    && details.meta?.githubDeployment === "1", "Candidate identity, Production target, or checked source did not match.");
}

export function candidateFromOutput(stdout) {
  let payload;
  try { payload = JSON.parse(stdout); } catch { /* Fail closed if stdout is not the expected --json payload. */ }
  const candidate = payload?.deployment ?? payload;
  const host = /^https:\/\/([^/]+)$/.exec(candidate?.url ?? "")?.[1];
  ensure(candidateHost.test(host ?? "") && deploymentId.test(candidate?.id ?? ""),
    "Vercel CLI did not return one deployment URL and ID; inspect account before retrying.");
  return { id: candidate.id, host };
}

export function validatePulledEnv(pulled, projectId) {
  ensure(pulled.SANITY_PROJECT_ID === projectId && pulled.SANITY_DATASET === "production",
    "Vercel Production Sanity variables do not match the approved project and dataset.");
  for (const key of ["SANITY_API_TOKEN", "REBUILD_TEST_CONTENT", "VERCEL_TOKEN", "SANITY_AUTH_TOKEN",
    "GH_TOKEN", "GITHUB_TOKEN", "SANITY_STUDIO_DATASET", "SANITY_STUDIO_PROJECT_ID"]) {
    ensure(!pulled[key], "Vercel Production contains a forbidden CI, fixture, or Sanity override.");
  }
  ensure(!pulled.VERCEL_ENV || pulled.VERCEL_ENV === "production", "Downloaded VERCEL_ENV is not production.");
}

export async function prepareBuildEnv(path, data, projectId, candidateOnly) {
  const { parse } = requireStudio("dotenv");
  const pulled = parse(data);
  if (candidateOnly && Object.hasOwn(pulled, "SANITY_API_TOKEN")) {
    // Only change the disposable runner copy. Preserve every other Vercel setting verbatim.
    const clean = data.replace(/^[ \t]*(?:export[ \t]+)?SANITY_API_TOKEN[ \t]*=.*$/gm, "");
    const { SANITY_API_TOKEN, ...expected } = pulled;
    ensure(isDeepStrictEqual(parse(clean), expected), "Could not isolate the legacy Sanity token.");
    await writeFile(path, clean, { mode: 0o600 });
    validatePulledEnv(parse(await readFile(path, "utf8")), projectId);
  } else {
    validatePulledEnv(pulled, projectId);
  }
  // Include the original value in the artifact exclusion scan, never in the build environment.
  return pulled;
}

export function createVercelOps({ orgId, projectId, token, sha, env, requestJson = fetchJson, request = fetchResponse, run = command }) {
  ensure(projectId === vercelProjectId && /^(?:team_|user_)?[a-zA-Z0-9]+$/.test(orgId ?? "") && token,
    "The approved Vercel project, Environment account ID, and token are required.");
  const linkedEnv = { ...env, VERCEL_ORG_ID: orgId, VERCEL_PROJECT_ID: projectId, VERCEL_TELEMETRY_DISABLED: "1" };
  const cli = (label, args, timeout) => run(label, "pnpm", ["exec", "vercel", ...args, `--token=${token}`], { env: linkedEnv, timeout });
  const api = (path) => {
    const url = new URL(path, "https://api.vercel.com");
    if (orgId.startsWith("team_")) url.searchParams.set("teamId", orgId);
    return requestJson(url, { headers: { Authorization: `Bearer ${token}` } });
  };
  const project = async () => {
    const found = await api(`/v9/projects/${projectId}?rollbackInfo=true`);
    ensure(found.id === projectId && found.accountId === orgId && found.name === "rebuild-us-web"
      && found.rootDirectory === "apps/web", "Vercel project identity or repository root directory did not match.");
    ensure(found.autoAssignCustomDomains === false && !found.rollingRelease,
      "Vercel must disable automatic production aliasing and rolling releases for coordinated promotion.");
    return found;
  };
  const alias = async (host) => {
    const result = await api(`/v4/aliases/${host}`);
    ensure(deploymentId.test(result.deploymentId), "A required Vercel alias does not have a verified deployment ID.");
    return result.deploymentId;
  };
  const aliases = async () => Object.fromEntries(await Promise.all(
    allDomains.map(async (domain) => [domain, await alias(domain)])));
  const details = (hostOrId) => api(`/v13/deployments/${hostOrId}`);
  const requireNoPending = async () => {
    const status = promotionStatus(await project());
    ensure(!pendingStates.has(status) && status !== "unknown", "Vercel promotion is pending or could not be classified; inspect before retrying.");
  };

  async function publicRoute(domain, path, expectation) {
    let url = new URL(path, `https://${domain}`);
    for (let hop = 0; hop < 4; hop++) {
      url.searchParams.set("__ci", crypto.randomUUID());
      const res = await request(url, { redirect: "manual", headers: { "Cache-Control": "no-cache" } });
      if ([301, 302, 307, 308].includes(res.status)) {
        const next = new URL(res.headers.get("location") ?? "", url);
        if (next.protocol !== "https:" || next.port || next.username || next.password || !productionDomains.includes(next.hostname)
          || next.pathname.replace(/\/$/, "") !== url.pathname.replace(/\/$/, "")) return false;
        url = next;
        continue;
      }
      return res.status === expectation.status
        && !/\bnoindex\b/i.test(res.headers.get("x-robots-tag") ?? "")
        && (!expectation.type || (res.headers.get("content-type") ?? "").includes(expectation.type))
        && digest(Buffer.from(await res.arrayBuffer())) === expectation.hash;
    }
    return false;
  }

  return {
    async link() {
      await requireNoPending();
      requireSuccess(cli("Vercel Production pull", ["pull", "--yes", "--environment=production"], 150_000));
      const link = JSON.parse(await readFile(linkFile, "utf8"));
      ensure(link.orgId === orgId && link.projectId === projectId && link.settings?.rootDirectory === "apps/web",
        "Vercel pulled settings did not match the approved linked project and app root.");
    },
    async pulledEnv({ candidateOnly = false } = {}) {
      const found = [];
      for (const path of envFiles) {
        const data = await readFile(path, "utf8").catch((error) => error.code === "ENOENT" ? null : Promise.reject(error));
        if (data !== null) found.push({ path, data });
      }
      ensure(found.length === 1, "Expected one downloaded Vercel Production environment file.");
      return prepareBuildEnv(found[0].path, found[0].data, env.SANITY_PROJECT_ID, candidateOnly);
    },
    async removePulledEnv() {
      for (const path of envFiles) await rm(path, { force: true });
    },
    aliases,
    requireNoPending,
    async observe() {
      const [projectResult, ...aliasResults] = await Promise.allSettled([project(), ...allDomains.map(alias)]);
      const found = projectResult.status === "fulfilled" ? projectResult.value : undefined;
      const target = found?.lastAliasRequest?.toDeploymentId;
      return {
        aliases: Object.fromEntries(allDomains.map((domain, index) =>
          [domain, aliasResults[index].status === "fulfilled" ? aliasResults[index].value : null])),
        status: found ? promotionStatus(found) : "unknown",
        pendingTarget: deploymentId.test(target ?? "") ? target : undefined,
      };
    },
    build() {
      requireSuccess(cli("Vercel Production build", ["build", "--prod", "--output", prebuiltOutput], 360_000));
    },
    async upload() {
      const result = requireSuccess(cli("Unassigned prebuilt web upload", ["deploy", "--prebuilt", "--prod", "--skip-domain",
        "--yes", "--json", "--meta", "githubDeployment=1", "--meta", "githubCommitRef=main", "--meta", `githubCommitSha=${sha}`], 360_000));
      const { id, host } = candidateFromOutput(result.output);
      const candidate = await poll(async () => {
        try { return await details(host); } catch { return null; }
      }, { tries: 8, label: "Candidate deployment identity" });
      assertCandidate(candidate, { sha, orgId, url: host });
      ensure(candidate.id === id, "Vercel API and CLI candidate deployment IDs differ.");
      return { id, host };
    },
    async waitReady(candidate) {
      await poll(async () => {
        let found;
        try { found = await details(candidate.id); } catch { return false; }
        assertCandidate(found, { sha, orgId, url: candidate.host });
        ensure(found.id === candidate.id, "Vercel readiness response changed deployment ID.");
        ensure(!["ERROR", "CANCELED", "DELETED"].includes(found.readyState), "Vercel web candidate did not reach READY.");
        return found.readyState === "READY";
      }, { tries: 30, label: "Candidate READY" });
    },
    async promote(candidate) {
      // Repeat candidate identity/target verification so the CLI cannot create a
      // Production rebuild by promoting a Preview.
      assertCandidate(await details(candidate.id), { sha, orgId, url: candidate.host });
      requireSuccess(cli("Vercel promotion request", ["promote", `https://${candidate.host}`, "--timeout=2m"], 150_000));
    },
    async verify(candidate, routes, original) {
      await poll(async () => {
        const current = await this.observe();
        if (allDomains.some((domain) => !current.aliases[domain]) ||
          pendingStates.has(current.status) || current.status === "unknown") return false;
        ensure(current.aliases[stagingDomain] === original[stagingDomain], "Staging alias changed during production deployment.");
        return productionDomains.every((domain) => current.aliases[domain] === candidate.id);
      }, { tries: 20, label: "Production aliases and unchanged staging alias" });
      // Check the exact artifact bytes, not merely a successful response or a
      // stale cached homepage. Verify redirects for the secondary aliases too.
      await poll(async () => {
        try {
          return (await Promise.all([
            ...[...routes].map(([path, expected]) => publicRoute(productionDomains[0], path, expected)),
            ...productionDomains.slice(1).map((domain) => publicRoute(domain, "/", routes.get("/"))),
          ])).every(Boolean);
        } catch { return false; }
      }, { tries: 10, label: "Public production routes, SEO, and content" });
      const final = await aliases();
      ensure(productionDomains.every((domain) => final[domain] === candidate.id)
        && final[stagingDomain] === original[stagingDomain], "Final production/staging alias state changed during verification.");
    },
  };
}
