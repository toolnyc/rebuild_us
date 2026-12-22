import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { isAnalyticsEnabled, isIndexable, isPreview } from "../src/lib/environment.ts";

const SIMPLE_COMMENTER_SCRIPT =
  '<script src="https://www.simplecommenter.com/js/comments.min.js?id=sc_88678e1e7239434b" defer></script>';

test("only Vercel Preview is non-indexable", () => {
  assert.equal(isPreview("preview"), true);
  assert.equal(isIndexable("preview"), false);
  for (const env of ["production", "development", ""]) {
    assert.equal(isPreview(env), false);
    assert.equal(isIndexable(env), true);
  }
});

test("only Vercel production enables analytics", () => {
  assert.equal(isAnalyticsEnabled("production"), true);
  for (const env of ["preview", "development", ""]) {
    assert.equal(isAnalyticsEnabled(env), false);
  }
  const previous = process.env.VERCEL_ENV;
  delete process.env.VERCEL_ENV;
  try {
    assert.equal(isAnalyticsEnabled(undefined), false);
    assert.equal(isAnalyticsEnabled(), false);
  } finally {
    if (previous !== undefined) process.env.VERCEL_ENV = previous;
  }
});

test("built robots response preserves production bytes or denies every Preview crawler", () => {
  const body=readFileSync(new URL("../dist/robots.txt",import.meta.url),"utf8");
  assert.equal(body, isIndexable()
    ? "User-agent: *\nAllow: /\n\nSitemap: https://www.rebuild.us/sitemap.xml\n"
    : "User-agent: *\nDisallow: /\n");
});

test("normal, translated, PDF, and 404 output has exactly the required robots metadata", () => {
  const directory=new URL("../dist/",import.meta.url);
  const files=readdirSync(directory,{recursive:true}).filter(file=>file.endsWith(".html"));
  assert.ok(files.includes("index.html")&&files.includes("es/index.html")&&files.includes("404.html"));
  if(process.env.REBUILD_TEST_CONTENT) {
    assert.ok(files.includes("share/fixture-pdf/index.html"));
    assert.ok(files.includes("es/share/fixture-pdf/index.html"));
  }
  for(const file of files){
    const html=readFileSync(new URL(file,directory),"utf8");
    const robots=[...html.matchAll(/<meta\b[^>]*name="robots"[^>]*>/g)];
    const expected=!isIndexable()||file==="404.html";
    assert.equal(robots.length,expected?1:0,file);
    if(expected)assert.match(robots[0][0],/content="noindex"/,file);
  }
});

test("Simple Commenter widget loads only in Preview builds", () => {
  const directory=new URL("../dist/",import.meta.url);
  const files=readdirSync(directory,{recursive:true}).filter(file=>file.endsWith(".html"));
  for(const file of files){
    const html=readFileSync(new URL(file,directory),"utf8");
    const isSharePage=file.startsWith("share/")||file.startsWith("es/share/");
    if(isPreview()&&!isSharePage){
      assert.ok(html.includes(SIMPLE_COMMENTER_SCRIPT),file);
    }else{
      assert.equal(html.includes("simplecommenter.com"),false,file);
    }
  }
});

test("host-specific noindex preserves font headers and disables only main Git deployments", () => {
  const config=JSON.parse(readFileSync(new URL("../vercel.json",import.meta.url)));
  assert.deepEqual(config.git.deploymentEnabled,{main:false});
  const header=config.headers.find(rule=>rule.source==="/(.*)");
  assert.deepEqual(header.has,[{type:"host",value:"rebuild-us-staging.vercel.app"}]);
  assert.deepEqual(header.headers,[{key:"X-Robots-Tag",value:"noindex, nofollow"}]);
  const font=config.headers.find(rule=>rule.source==="/fonts/(.*)");
  assert.deepEqual(font.headers,[{key:"Access-Control-Allow-Origin",value:"*"},{key:"Cache-Control",value:"public, max-age=31536000, immutable"}]);
});
