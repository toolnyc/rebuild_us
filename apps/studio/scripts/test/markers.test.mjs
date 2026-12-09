import { test } from "node:test";
import assert from "node:assert/strict";
import { markerMatches, markerOptions, runMarkerCheck } from "../check-markers.mjs";

test("all original marker patterns count strings, not occurrences", () => {
  const values = ["[CONFIRM payee]", "[BANK DETAILS private]", "XX-XXXXXXX",
    "Description text goes here", "[ABC 12, DEF]", "[CONFIRM] [OTHER]"];
  assert.equal(markerMatches({ values }, "doc").length, 6);
  assert.equal(markerMatches(["ordinary", "[lowercase]", null, 42], "doc").length, 0);
});

test("redacted full paged scans print paths/counts, never matching values or drafts credentials", async () => {
  const logs = [];
  const pages = [[{ _id: "a", body: [{ text: "[CONFIRM private payee]" }] }],
    [{ _id: "legacy", privateField: "[BANK DETAILS private account]" }], []];
  const cursors = [];
  const result = await runMarkerCheck({
    dataset: "production", projectId: "nj0067fd", token: "never-use-me", redact: true,
  }, options => {
    assert.equal(options.token, undefined);
    assert.equal(options.perspective, "published");
    assert.equal(options.useCdn, false);
    return { fetch: async (query, params) => {
      assert.match(query, /order\(_id asc\)\[0\.\.\.200\]/);
      cursors.push(params.after);
      return pages.shift();
    } };
  }, line => logs.push(line));
  assert.equal(result, 1);
  assert.deepEqual(cursors, ["", "a", "legacy"]);
  assert.equal(logs.at(-1), "2 matching strings in production.");
  assert.match(logs.join("\n"), /a\.body\[0\]\.text/);
  assert.match(logs.join("\n"), /legacy\.privateField/);
  assert.doesNotMatch(logs.join("\n"), /private payee|private account|never-use-me/);
});

test("normal local diagnostics preserve values and optional raw draft access", async () => {
  const logs = [];
  const pages = [[{ _id: "doc", text: "[CONFIRM original]" }], []];
  assert.equal(await runMarkerCheck({ dataset: "staging", projectId: "nj0067fd", token: "local" },
    options => {
      assert.equal(options.perspective, "raw");
      assert.equal(options.token, "local");
      return { fetch: async () => pages.shift() };
    }, line => logs.push(line)), 1);
  assert.equal(logs[0], 'doc.text: "[CONFIRM original]"');
});

test("clean content passes; invalid inputs cannot initialize a network client", async () => {
  assert.equal(await runMarkerCheck({dataset:"staging",projectId:"nj0067fd"},
    () => ({fetch:async()=>[]}), () => {}), 0);
  let initialized = false;
  for (const dataset of [undefined, "", "unknown", "toString", "__proto__", "constructor"]) {
    await assert.rejects(runMarkerCheck({dataset, projectId:"nj0067fd"},
      () => {initialized=true;}), /Dataset/);
  }
  await assert.rejects(runMarkerCheck({dataset:"production",projectId:""},
    () => {initialized=true;}), /project ID/);
  assert.equal(initialized, false);
});

test("flags reject unknown options and duplicate datasets", () => {
  assert.deepEqual(markerOptions(["production", "--redact"], {SANITY_PROJECT_ID:"nj0067fd"}),
    {dataset:"production",projectId:"nj0067fd",token:undefined,redact:true});
  for (const args of [["production","staging"],["--unknown"],["--redact","--redact"]]) {
    assert.throws(() => markerOptions(args, {}), /Usage/);
  }
});
