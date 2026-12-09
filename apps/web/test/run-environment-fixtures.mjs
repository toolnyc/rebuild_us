import { spawnSync } from "node:child_process";

for (const environment of [undefined, "production", "preview"]) {
  const env={...process.env};
  if(environment===undefined)delete env.VERCEL_ENV;
  else env.VERCEL_ENV=environment;
  console.log(`Environment fixture: ${environment ?? "unset/local"}`);
  const result=spawnSync(process.execPath,["test/run-v2-fixture.mjs"],{env,stdio:"inherit",timeout:120000});
  if(result.status!==0) {
    process.exitCode=result.status??1;
    break;
  }
}
