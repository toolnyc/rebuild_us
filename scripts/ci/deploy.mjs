import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { assertDataset, assertProjectId, getStudioTarget } from "../lib/environments.mjs";
import { hashOutput, inspectStatic, pointTestsAtCandidate } from "./artifact.mjs";
import { isV2, runChecks } from "./checks.mjs";
import { runProduction, stablePublishedManifest } from "./production.mjs";
import { command, ensure, fetchJson, publicEnv, readHead, requireSuccess, safeMessage, sanityClient, shaPattern, web } from "./runtime.mjs";
import { createStudioOps } from "./studio.mjs";
import { createVercelOps, prebuiltOutput, productionDomains, stagingDomain } from "./vercel.mjs";

const verifiedProjectId = "nj0067fd";
const safeGitHubRepository = "toolnyc/rebuild_us";

function deploymentContext(dataset, env) {
  const production = dataset === "production";
  const branch = production ? "main" : "staging";
  const events = production ? ["push", "workflow_dispatch", "repository_dispatch"] : ["push", "workflow_dispatch"];
  ensure(env.GITHUB_ACTIONS === "true" && env.GITHUB_REPOSITORY === safeGitHubRepository &&
    env.GITHUB_REF === `refs/heads/${branch}` && events.includes(env.GITHUB_EVENT_NAME),
  "Rejected deployment outside the approved Actions repository, branch, or event.");
  if (env.GITHUB_EVENT_NAME === "repository_dispatch") {
    ensure(JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8")).action === "sanity-production-publish",
      "Rejected unsupported production dispatch.");
  }
  const candidateOnly = env.CANDIDATE_ONLY === "true";
  if (candidateOnly) {
    ensure(production && env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
      env.PRODUCTION_DEPLOY_ENABLED === "false" && !env.SANITY_AUTH_TOKEN,
    "Rehearsal requires manual main dispatch with production disabled and no Studio credential.");
  } else {
    ensure(!production || env.PRODUCTION_DEPLOY_ENABLED === "true", "Production deployment is not enabled.");
    ensure(env.SANITY_AUTH_TOKEN, "Missing GitHub Environment Deploy Studio credential.");
  }
  ensure(env.SANITY_STUDIO_DATASET === dataset, "GitHub Environment Studio dataset does not match the hardcoded deployment target.");
  const projectId = assertProjectId(env.SANITY_PROJECT_ID);
  ensure(projectId === verifiedProjectId, "Unexpected Sanity project for Rebuild.");
  ensure(shaPattern.test(env.CHECKED_SHA ?? "") && readHead() === env.CHECKED_SHA, "Deployment checkout is not the checked source.");
  const target = getStudioTarget(dataset);
  ensure(target.dataset === dataset, "Studio target map dataset does not match the selected deployment.");
  return { projectId, target, sha: env.CHECKED_SHA, candidateOnly, buildEnv: publicEnv(env, dataset) };
}

async function main(dataset, env) {
  assertDataset(dataset);
  const { projectId, target, sha, candidateOnly, buildEnv } = deploymentContext(dataset, env);
  const studio = createStudioOps({
    target, projectId, env: buildEnv, token: env.SANITY_AUTH_TOKEN, sha,
    runId: env.GITHUB_RUN_ID, runAttempt: env.GITHUB_RUN_ATTEMPT,
    client: sanityClient(projectId, dataset, env.SANITY_AUTH_TOKEN),
  });
  if (dataset === "staging") {
    const previous = await studio.observedRevision();
    console.log(`Checked source: ${sha}; prior staging Studio: ${previous}.`);
    await studio.prepare();
    try {
      const revision = await studio.deploy();
      console.log(`Verified staging Studio revision: ${revision}.`);
    } catch (error) {
      try { console.error(`Observed staging Studio shell/revision: ${await studio.observedRevision()}.`); }
      catch { console.error("Staging Studio state is unknown."); }
      console.error("Staging Studio/schema may have partially updated; operator review required.");
      throw error;
    }
    return;
  }

  ensure(env.GH_TOKEN, "Missing read-only Actions token for the live main head fence.");
  const vercel = createVercelOps({
    orgId: env.VERCEL_ORG_ID, projectId: env.VERCEL_PROJECT_ID, token: env.VERCEL_TOKEN, sha, env: buildEnv,
  });
  const content = sanityClient(projectId, "production"); // Always tokenless published reads.
  const output = prebuiltOutput;
  const candidateStatic = join(output, "static");
  const v2 = isV2();
  let secrets;
  const sameAliases = (a, b) => [...productionDomains, stagingDomain].every((domain) => a[domain] === b[domain]);
  await runProduction({
    async link() {
      // If pull succeeds but validation/checks fail, the runner's downloaded
      // env is still removed by the top-level finally block.
      await vercel.link();
      if (!candidateOnly) await studio.validate();
      const pulled = await vercel.pulledEnv({ candidateOnly });
      secrets = [env.SANITY_AUTH_TOKEN, env.VERCEL_TOKEN, env.GH_TOKEN,
        ...Object.entries(pulled).filter(([key]) => /(?:TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY)/i.test(key)).map(([, value]) => value)]
        .filter(Boolean).map((secret) => Buffer.from(secret));
    },
    async baseline() {
      const aliases = await vercel.aliases();
      const web = aliases[productionDomains[0]];
      ensure(productionDomains.every((domain) => aliases[domain] === web), "Production aliases disagree before deploy; operator review required.");
      return { aliases, web, studio: await studio.observedRevision(), staging: aliases[stagingDomain] };
    },
    async head() {
      const result = await fetchJson(`https://api.github.com/repos/${safeGitHubRepository}/git/ref/heads/main`, {
        headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      });
      const head = result.ref === "refs/heads/main" && result.object?.sha;
      ensure(shaPattern.test(head ?? ""), "GitHub did not return a valid current main head.");
      return head;
    },
    manifest: () => stablePublishedManifest(content),
    check: () => runChecks({ dataset: "production", markerGate: true, env: buildEnv }),
    async buildAndCheck() {
      // Protect against any previous output in the disposable Actions checkout.
      ensure(!existsSync(output), "Vercel output already exists before the fresh build.");
      vercel.build();
      await vercel.removePulledEnv();
      const artifactHash = await hashOutput(output, secrets);
      ensure(existsSync(join(output, "config.json")), "Missing Vercel Build Output configuration.");
      await pointTestsAtCandidate(join(web, "dist"), candidateStatic);
      const files = readdirSync(join(web, "test")).filter((name) => name.endsWith(".test.mjs")).sort();
      ensure(files.length, "No existing web artifact tests were found.");
      requireSuccess(command("Web tests on prebuilt Production output", "node",
        ["--test", ...files.map((name) => join(web, "test", name))], { env: buildEnv }));
      const publishedHero = await content.fetch(v2
        ? '*[_id == "homePage" && _type == "homePage"][0].heroSlides[0]{"headline": headline, "heroAsset": image.asset._ref}'
        : '*[_type == "splashPage"][0]{"headline": heroHeadline, "heroAsset": heroImage.asset._ref}');
      const routes = await inspectStatic(candidateStatic, { v2, projectId, ...publishedHero });
      ensure(await hashOutput(output, secrets) === artifactHash, "Prebuilt output changed during artifact tests.");
      console.log("Prebuilt web tests, production content/SEO, and artifact checks: passed.");
      return { artifactHash, routes };
    },
    async upload(artifact) {
      ensure(await hashOutput(output, secrets) === artifact.artifactHash, "Checked prebuilt output changed before upload.");
      return vercel.upload();
    },
    waitReady: vercel.waitReady,
    async requireAliasesUnchanged(baseline) {
      ensure(sameAliases(await vercel.aliases(), baseline.aliases), "Production or staging aliases moved unexpectedly.");
    },
    requireNoPendingPromotion: vercel.requireNoPending,
    prepareStudio: studio.prepare,
    deployStudio: studio.deploy,
    promote: vercel.promote,
    verifyPromotion: (candidate, artifact, baseline) => vercel.verify(candidate, artifact.routes, baseline.aliases),
    async inspect({ baseline, candidate, studioAttempted, promotionAttempted }) {
      const [webState, studioState] = await Promise.allSettled([vercel.observe(), studio.observedRevision()]);
      const lines = [];
      const actual = webState.status === "fulfilled" ? webState.value : {};
      if (!actual.aliases) lines.push("Current alias state is unknown.");
      else {
        lines.push(`Observed aliases: ${Object.entries(actual.aliases).map(([domain, id]) => `${domain}=${id ?? "unknown"}`).join(", ")}.`);
        if (productionDomains.some((domain) => !actual.aliases[domain])) lines.push("A production alias could not be classified; operator review required.");
        else if (productionDomains.every((domain) => actual.aliases[domain] === baseline.web)) lines.push("Recorded previous deployment still serves all production aliases at inspection time.");
        else if (candidate && productionDomains.every((domain) => actual.aliases[domain] === candidate.id)) lines.push("Candidate currently owns all production aliases; public output and final completion are not asserted.");
        else lines.push("Production aliases changed or are split; operator review required.");
        if (!actual.aliases[stagingDomain]) lines.push("Staging alias is unknown.");
        else lines.push(actual.aliases[stagingDomain] === baseline.staging ? "Staging alias is unchanged." : "Staging alias changed.");
      }
      if (promotionAttempted || actual.status !== "none") {
        lines.push(`Last observed promotion state: ${actual.status ?? "unknown"}${actual.pendingTarget ? ` for ${actual.pendingTarget}` : ""}.`);
      }
      if (studioState.status === "fulfilled") lines.push(`Observed Studio revision: ${studioState.value}${studioAttempted ? " (this does not prove schema state)" : ""}.`);
      else lines.push("Current Studio revision is unknown.");
      return lines;
    },
  }, { sha, candidateOnly }).finally(() => vercel.removePulledEnv());
}

try {
  await main(process.argv[2], process.env);
} catch (error) {
  console.error(safeMessage(error));
  process.exitCode = 1;
}
