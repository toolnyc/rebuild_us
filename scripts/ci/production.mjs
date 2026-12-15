import { createHash } from "node:crypto";
import { CiError, ensure, safeMessage } from "./runtime.mjs";

const idPage = `*[_id > $after && !(_id in path("drafts.**")) && !(_id in path("versions.**"))]
  | order(_id asc)[0...200]{_id, _rev}`;

async function scanPublished(client) {
  const hash = createHash("sha256");
  const seen = new Set();
  let after = "";
  for (let page = 0; page < 1000; page++) {
    const rows = await client.fetch(idPage, { after });
    ensure(Array.isArray(rows) && rows.length <= 200, "Invalid published revision page.");
    for (const { _id, _rev } of rows) {
      ensure(typeof _id === "string" && _id > after && !seen.has(_id) &&
        typeof _rev === "string" && _rev.length, "Invalid published document revision or paging order.");
      hash.update(`${JSON.stringify([_id, _rev])}\n`);
      seen.add(_id);
      after = _id;
    }
    if (!rows.length) return { hash: hash.digest("hex"), count: seen.size };
  }
  throw new CiError("Published revision scan exceeded its page limit.");
}

export async function stablePublishedManifest(client, attempts = 3) {
  // Two complete reads, each starting at the beginning. A per-page retry alone
  // misses revisions/deletions behind the cursor and insertions into old ranges.
  for (let attempt = 0; attempt < attempts; attempt++) {
    const a = await scanPublished(client);
    const b = await scanPublished(client);
    if (a.count > 0 && a.count === b.count && a.hash === b.hash) return a;
  }
  throw new CiError("Published revisions were empty or did not stabilize while paging.");
}

export async function runProduction(io, { sha, candidateOnly = false, report = console.log }) {
  let phase = "preflight";
  let baseline, manifest, candidate, studioRevision;
  let studioAttempted = false;
  let promotionAttempted = false;
  const requireHead = async () => {
    ensure(await io.head() === sha, "Main moved after checks; rebuild current main.");
  };
  const requireContent = async () => {
    const latest = await io.manifest();
    ensure(latest.hash === manifest.hash && latest.count === manifest.count,
      "Published production content moved; rebuild current content.");
  };

  report(`Checked source: ${sha}.`);
  try {
    await io.link();
    baseline = await io.baseline();
    report(`Before: web ${baseline.web}; Studio ${baseline.studio}; staging web ${baseline.staging}.`);
    await requireHead();
    manifest = await io.manifest();
    report(`Published manifest: ${manifest.hash} (${manifest.count} documents).`);

    phase = "fresh checks and candidate build";
    await io.check();
    const artifact = await io.buildAndCheck();
    await requireContent();

    phase = "candidate upload and readiness";
    candidate = await io.upload(artifact);
    report(`Candidate deployment: ${candidate.id}.`);
    await io.waitReady(candidate);
    await io.requireAliasesUnchanged(baseline);
    if (candidateOnly) {
      phase = "rehearsal verification";
      await io.requireNoPendingPromotion();
      await requireContent();
      await requireHead();
      await io.requireAliasesUnchanged(baseline);
      report(`READY: ${candidate.id} unpromoted; aliases unchanged, no Studio deployment requested.`);
      return;
    }

    phase = "Studio preparation";
    await requireHead();
    // Build and check the app/workspace first; distinguish this from a provider
    // upload/schema attempt that can partially change Sanity.
    await io.prepareStudio();
    await requireHead();

    phase = "Studio deployment and verification";
    studioAttempted = true;
    studioRevision = await io.deployStudio();
    report(`Verified Studio revision: ${studioRevision}.`);

    phase = "final source/content/promotion fences";
    await io.requireAliasesUnchanged(baseline);
    await io.requireNoPendingPromotion();
    await requireContent();
    await requireHead();

    phase = "web promotion and verification";
    promotionAttempted = true;
    await io.promote(candidate);
    await io.verifyPromotion(candidate, artifact, baseline);
    report(`Complete: web ${candidate.id}; Studio ${studioRevision}; manifest ${manifest.hash}; public routes and aliases verified.`);
  } catch (error) {
    report(`Stopped during ${phase}: ${safeMessage(error)}`);
    if (baseline) {
      // Do not let a failed inspection turn a partial deployment into a claimed rollback.
      try {
        const observed = await io.inspect({ baseline, candidate, studioAttempted, promotionAttempted });
        for (const line of observed) report(line);
      } catch {
        report("Current provider state could not be established; inspect before retrying.");
      }
    }
    if (studioAttempted && !studioRevision) report("Studio/schema may have partially updated; operator review required.");
    if (studioRevision) report(`Studio had already advanced to ${studioRevision}; no Studio rollback requested.`);
    if (!promotionAttempted) report("No web promotion was requested by this run.");
    else report("Promotion was requested; do not retry or roll back until pending promotion and live aliases are known.");
    throw new CiError(`Production deployment did not complete verification (${phase}).`);
  }
}
