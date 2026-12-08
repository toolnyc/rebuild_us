import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const fixture = Boolean(process.env.REBUILD_TEST_CONTENT);

for (const path of ["/", "/es/", "/get-involved"]) {
  test(`no #join anchor or founding copy on ${path}`, { skip: !fixture }, () => {
    const html = readFileSync(new URL(`../dist${path.replace(/\/$/, "")}/index.html`, import.meta.url), "utf8");
    assert.doesNotMatch(html, /#join/);
    assert.doesNotMatch(html, /founding/i);
  });
}
