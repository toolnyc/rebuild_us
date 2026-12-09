import assert from "node:assert/strict";
import test from "node:test";
import { ORPHANED_SETTINGS_FIELDS, main, orphanedFieldsOn, resolveTarget, verifyUnset } from "../unset-orphaned-settings.mjs";

const argv = (...args) => ["node", "unset-orphaned-settings.mjs", ...args];

const EXPECTED_FIELDS = [
  "statsFoundingEs", "statsNetworkEs", "statsSurvivorsEs", "statsNetworkValueEs", "statsSurvivorsValueEs",
  "joinDestination", "resourcesDestination", "foundingMemberFormSrc", "fundraiseUpCampaignId", "navJoinEs",
];

test("the orphaned field list holds exactly the ten agreed fields", () => {
  assert.deepEqual([...ORPHANED_SETTINGS_FIELDS].sort(), [...EXPECTED_FIELDS].sort());
});

test("an unset dataset is refused", () => {
  assert.throws(() => resolveTarget(argv(), {}), /no default/);
});

test("the first argument names the dataset and overrides SANITY_STUDIO_DATASET", () => {
  assert.equal(resolveTarget(argv("staging"), { SANITY_STUDIO_DATASET: "other" }).dataset, "staging");
});

test("SANITY_STUDIO_DATASET is used when no argument is given", () => {
  assert.equal(resolveTarget(argv(), { SANITY_STUDIO_DATASET: "staging" }).dataset, "staging");
});

test("flags may come before the dataset", () => {
  const target = resolveTarget(argv("--write", "staging"), {});
  assert.deepEqual(target, { dataset: "staging", write: true, allowProduction: false });
});

test("dry run is the default", () => {
  assert.equal(resolveTarget(argv("staging"), {}).write, false);
});

test("unknown options are refused", () => {
  assert.throws(() => resolveTarget(argv("staging", "--writ"), {}), /Unknown option/);
});

test("production is refused without both --allow-production and the confirmation", () => {
  assert.throws(() => resolveTarget(argv("production"), {}), /Refusing to run against "production"/);
  assert.throws(() => resolveTarget(argv("production", "--allow-production"), {}), /Refusing/);
  assert.throws(() => resolveTarget(argv("production"), { CONFIRM_PRODUCTION_WRITE: "siteSettings" }), /Refusing/);
  assert.throws(
    () => resolveTarget(argv("production", "--allow-production", "--write"), { CONFIRM_PRODUCTION_WRITE: "yes" }),
    /Refusing/,
  );
});

test("production passes only with both confirmations", () => {
  const target = resolveTarget(argv("production", "--allow-production"), { CONFIRM_PRODUCTION_WRITE: "siteSettings" });
  assert.equal(target.dataset, "production");
});

test("main refuses production before loading config or creating a client", async () => {
  await assert.rejects(main(argv("production", "--write")), /Refusing to run against "production"/);
});

test("orphanedFieldsOn lists only the agreed fields that are present, including null values", () => {
  const doc = { _id: "siteSettings", announcementText: "x", statsFoundingEs: "old", navJoinEs: null };
  assert.deepEqual(orphanedFieldsOn(doc), ["statsFoundingEs", "navJoinEs"]);
  assert.deepEqual(orphanedFieldsOn(null), []);
  assert.deepEqual(orphanedFieldsOn({ _id: "siteSettings", announcementText: "x" }), []);
});

test("a clean removal with changed _rev and _updatedAt verifies", () => {
  const before = new Map([["siteSettings", { _id: "siteSettings", _rev: "a", _updatedAt: "t1", showAnnouncement: true, joinDestination: "/x" }]]);
  const after = new Map([["siteSettings", { _id: "siteSettings", _rev: "b", _updatedAt: "t2", showAnnouncement: true }]]);
  assert.deepEqual(verifyUnset(before, after), []);
});

test("a field that remains set is reported", () => {
  const before = new Map([["siteSettings", { _id: "siteSettings", joinDestination: "/x" }]]);
  const after = new Map([["siteSettings", { _id: "siteSettings", joinDestination: "/x" }]]);
  assert.ok(verifyUnset(before, after).some((p) => p.includes("joinDestination is still set")));
});

test("an unrelated field that changes is reported", () => {
  const before = new Map([["siteSettings", { _id: "siteSettings", announcementText: "Hurricane Isaias", joinDestination: "/x" }]]);
  const after = new Map([["siteSettings", { _id: "siteSettings", announcementText: "Changed" }]]);
  assert.ok(verifyUnset(before, after).some((p) => p.includes('"announcementText" changed')));
});

test("a document that appears or disappears is reported", () => {
  const before = new Map([["drafts.siteSettings", { _id: "drafts.siteSettings" }]]);
  const after = new Map([["drafts.siteSettings", null]]);
  assert.ok(verifyUnset(before, after).some((p) => p.includes("presence changed")));
});

test("a second run finds nothing to do", () => {
  const after = { _id: "siteSettings", showAnnouncement: true };
  assert.deepEqual(orphanedFieldsOn(after), []);
});
