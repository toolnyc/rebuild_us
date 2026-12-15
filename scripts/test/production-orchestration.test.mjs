import assert from "node:assert/strict";
import { test } from "node:test";
import { runProduction, stablePublishedManifest } from "../ci/production.mjs";
import { CiError } from "../ci/runtime.mjs";

const sha = "a".repeat(40);
const revision = `${sha}/run-2/attempt-1`;
const first = { hash: "manifest-one", count: 10 };
const moved = { hash: "manifest-two", count: 11 };
function fixture({ fail, headAt, contentAt, current = sha, inspect = [], candidateOnly = false } = {}) {
  const steps = [], notes = [];
  let heads = 0, manifests = 0;
  const call = (name, value) => async (...args) => {
    steps.push(name);
    if (name === fail) throw new CiError(`${name} failed`);
    return typeof value === "function" ? value(...args) : value;
  };
  const io = {
    link: call("link"), baseline: call("baseline", { web: "dpl_old", studio: "old-revision", staging: "dpl_staging" }),
    head: call("head", () => ++heads === headAt ? "moved" : current),
    manifest: call("manifest", () => ++manifests === contentAt ? moved : first),
    check: call("check"), buildAndCheck: call("buildAndCheck", { artifactHash: "checked" }),
    upload: call("upload", (artifact) => {
      assert.deepEqual(artifact, { artifactHash: "checked" });
      return { id: "dpl_candidate" };
    }),
    waitReady: call("waitReady"), requireAliasesUnchanged: call("checkAliases"),
    prepareStudio: call("prepareStudio"), deployStudio: call("deployStudio", revision),
    requireNoPendingPromotion: call("checkPromotion"), promote: call("promote"),
    verifyPromotion: call("verifyPromotion", assertCandidate),
    inspect: call("inspect", inspect),
  };
  return { steps, notes, run: (source = sha) => runProduction(io, { sha: source, candidateOnly, report: line => notes.push(line) }) };
}

test("rehearsal stops at verified READY without Studio or promotion, including late drift", async () => {
  for (const options of [{}, { contentAt: 3 }, { headAt: 2 }, { fail: "checkPromotion" }, { fail: "checkAliases" }]) {
    const f = fixture({ candidateOnly: true, ...options });
    if (Object.keys(options).length) await assert.rejects(f.run(), /did not complete/);
    else {
      await f.run();
      assert.match(f.notes.at(-1), /READY.*unpromoted/);
    }
    assert.ok(f.steps.includes("waitReady"));
    assert.ok(!f.steps.some(step => /studio|promote|verifyPromotion/i.test(step)));
  }
});

function assertCandidate(candidate, artifact) {
  assert.equal(candidate.id, "dpl_candidate");
  assert.equal(artifact.artifactHash, "checked");
}

test("runs all fences and fresh checks, then READY candidate -> verified Studio -> promotion", async () => {
  const f = fixture();
  await f.run();
  assert.deepEqual(f.steps, ["link", "baseline", "head", "manifest", "check", "buildAndCheck", "manifest",
    "upload", "waitReady", "checkAliases", "head", "prepareStudio", "head", "deployStudio",
    "checkAliases", "checkPromotion", "manifest", "head", "promote", "verifyPromotion"]);
  assert.match(f.notes.at(-1), /Complete: web dpl_candidate; Studio .* manifest manifest-one/);
});

test("failures before a READY candidate or Studio preflight preserve live targets", async () => {
  for (const fail of ["check", "buildAndCheck", "upload", "waitReady", "prepareStudio"]) {
    const f = fixture({ fail });
    await assert.rejects(f.run(), /did not complete verification/);
    assert.equal(f.steps.includes("deployStudio"), false, fail);
    assert.equal(f.steps.includes("promote"), false, fail);
    assert.match(f.notes.at(-1), /No web promotion was requested/);
  }
  const f = fixture({ contentAt: 2 });
  await assert.rejects(f.run(), /candidate build/);
  assert.equal(f.steps.includes("upload"), false);
});

test("Studio/schema failure, pending promotion, or late source/content movement never promotes", async () => {
  const studio = fixture({ fail: "deployStudio", inspect: ["Observed Studio revision: unchanged or partially updated."] });
  await assert.rejects(studio.run(), /Studio deployment and verification/);
  assert.equal(studio.steps.includes("promote"), false);
  assert.match(studio.notes.join("\n"), /schema may have partially updated/);
  for (const options of [{ contentAt: 3 }, { headAt: 4 }, { fail: "checkPromotion" }]) {
    const f = fixture(options);
    await assert.rejects(f.run(), /final source\/content\/promotion fences/);
    assert.equal(f.steps.includes("promote"), false);
    assert.match(f.notes.join("\n"), /Studio had already advanced/);
  }
});

test("promotion timeout or verification failure reports actual observations and never retries or claims rollback", async () => {
  for (const [fail, state] of [["promote", "pending"], ["verifyPromotion", "candidate owns production aliases"]]) {
    const f = fixture({ fail, inspect: [`Observed: ${state}.`] });
    await assert.rejects(f.run(), /web promotion and verification/);
    assert.equal(f.steps.filter(x => x === "promote").length, 1);
    assert.equal(f.steps.at(-1), "inspect");
    assert.match(f.notes.join("\n"), new RegExp(state));
    assert.match(f.notes.at(-1), /do not retry or roll back/);
    assert.doesNotMatch(f.notes.join("\n"), /Complete:|rolled back/);
  }
});

test("a retained push/publish run rebuilds latest checked main, never promotes an obsolete checked SHA", async () => {
  const current = "c".repeat(40);
  const earlier = fixture({ headAt: 4 });
  await assert.rejects(earlier.run(), /final source/);
  assert.equal(earlier.steps.includes("promote"), false);
  const retained = fixture({ current });
  await retained.run(current);
  assert.equal(retained.steps.filter(x => x === "promote").length, 1);
  assert.match(retained.notes[0], new RegExp(current));
});

const rows = Array.from({ length: 201 }, (_x, i) => ({ _id: `doc-${String(i).padStart(3, "0")}`, _rev: "rev-one" }));
function paged(change) {
  let source = rows, scan = 0;
  const cursors = [];
  return { cursors, fetch(query, { after }) {
    assert.match(query, /drafts.*versions/s);
    assert.match(query, /\{_id, _rev\}/);
    if (after === "") scan++;
    cursors.push(after);
    const result = source.filter(x => x._id > after).slice(0, 200);
    source = change?.(source, scan, after) ?? source;
    return result;
  } };
}

test("double-scan manifest notices revised/deleted/inserted documents behind a moving cursor", async () => {
  const unchanged = await stablePublishedManifest(paged());
  const changes = [
    source => source.map((doc, index) => index === 0 ? { ...doc, _rev: "rev-two" } : doc),
    source => source.slice(1),
    source => [{ _id: "doc-000a", _rev: "added" }, ...source].sort((a, b) => a._id < b._id ? -1 : 1),
  ];
  for (const change of changes) {
    const unstable = paged((source, scan, after) => scan === 1 && after === "" ? change(source) : source);
    await assert.rejects(stablePublishedManifest(unstable, 1), /did not stabilize/);
    const settling = paged((source, scan, after) => scan === 1 && after === "" ? change(source) : source);
    const manifest = await stablePublishedManifest(settling);
    assert.notEqual(manifest.hash, unchanged.hash);
    assert.equal(settling.cursors.filter(cursor => cursor === "").length, 4);
  }
});
