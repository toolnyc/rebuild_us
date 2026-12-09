import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { assertDataset, assertProjectId, getStudioTarget, assertStudioTarget } from "../lib/environments.mjs";

test("dataset guards reject absent, empty, unknown, and inherited property names", () => {
  for (const value of [undefined, null, "", "dev", "PRODUCTION", "toString", "constructor", "__proto__", {}, 1]) {
    assert.throws(() => assertDataset(value), /Dataset/);
    assert.throws(() => getStudioTarget(value), /Dataset/);
  }
  for (const value of ["production", "staging"]) assert.equal(assertDataset(value), value);
});

test("project guards validate before any network access", () => {
  for (const value of [undefined, null, "", "test", "abc/defg", "nj0067FD", " nj0067fd", "nj0067fd\n", {}]) {
    assert.throws(() => assertProjectId(value), /project ID/);
  }
  assert.equal(assertProjectId("nj0067fd"), "nj0067fd");
});

test("both targets retain exact host, registered app ID, and bilingual share origin", () => {
  assert.deepEqual(getStudioTarget("production"), {
    dataset:"production",host:"rebuild-us",appId:"o63zudaedp7xa2joo1srkzya",shareOrigin:"https://www.rebuild.us",
  });
  assert.deepEqual(getStudioTarget("staging"), {
    dataset:"staging",host:"rebuild-us-staging",appId:"ck7gqk9vvug43du0fixso9t1",shareOrigin:"https://rebuild-us-staging.vercel.app",
  });
  for (const dataset of ["production","staging"]) {
    const target=getStudioTarget(dataset);
    assert.equal(assertStudioTarget(dataset,target),target);
    for(const wrong of [undefined, {}, {host:target.host}, {appId:target.appId}, getStudioTarget(dataset==="production"?"staging":"production")]) {
      assert.throws(()=>assertStudioTarget(dataset,wrong),/does not match/);
    }
  }
});

test("actual CLI config selects the correct target and refuses invalid inputs in fresh processes", () => {
  const cwd = new URL("../../", import.meta.url);
  for (const dataset of ["production", "staging", "", "toString"]) {
    const env = {...process.env,SANITY_STUDIO_PROJECT_ID:"nj0067fd",SANITY_STUDIO_DATASET:dataset};
    const result=spawnSync(process.execPath,["--input-type=module","-e",
      "const {default:c}=await import('./apps/studio/sanity.cli.ts'); console.log(JSON.stringify({host:c.studioHost,appId:c.deployment.appId,dataset:c.api.dataset}));"],
      {cwd,env,encoding:"utf8",timeout:15000});
    if (dataset==="production"||dataset==="staging") {
      assert.equal(result.status,0,result.stderr);
      const expected=getStudioTarget(dataset);
      assert.deepEqual(JSON.parse(result.stdout),{host:expected.host,appId:expected.appId,dataset});
    } else assert.notEqual(result.status,0);
  }
});
