import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import content from "./fixtures/v2.mjs";

const directory = mkdtempSync(join(tmpdir(), "rebuild-v2-test-"));
try {
  const fixture = join(directory, "content.json");
  writeFileSync(fixture, JSON.stringify(content));
  const env = { ...process.env, REBUILD_TEST_CONTENT: fixture, SANITY_PROJECT_ID: "", SANITY_DATASET: "", SANITY_API_TOKEN: "" };
  const run = spawnSync("pnpm", ["test"], { env, stdio: "inherit" });
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(directory, { recursive: true, force: true });
}
