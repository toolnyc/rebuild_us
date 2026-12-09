import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const motion = readFileSync(new URL("../src/scripts/motion.ts", import.meta.url), "utf8");
const shell = readFileSync(new URL("../src/components/Motion.astro", import.meta.url), "utf8");

test("fade-up and stagger use prod values", () => {
  assert.match(motion, /const DUR = 0\.9;/);
  assert.match(motion, /const Y = 20;/);
  assert.match(motion, /const EASE = "power2\.out";/);
  assert.match(motion, /stagger: 0\.1/);
  assert.match(motion, /start = "top 95%"/);
  assert.match(motion, /once: true/);
});

test("hero cascade keeps prod timings", () => {
  assert.match(motion, /fade\(\{ duration: 1\.1, delay: 0\.2 \}\)/);
  assert.match(motion, /fade\(\{ delay: 0\.5 \}\)/);
  assert.match(motion, /delay: 0\.35,\s*duration: 0\.6,\s*stagger: 0\.08/);
  assert.match(motion, /gsap\.delayedCall\(1\.5/);
  assert.match(motion, /fade\(\{ delay: 0\.35 \}\)/);
});

test("smooth scroll uses prod Lenis settings", () => {
  assert.match(motion, /new Lenis\(\{ lerp: 0\.12 \}\)/);
  assert.match(motion, /lagSmoothing\(0\)/);
  assert.match(motion, /offset: headerOffset\(\)/);
});

test("reduced motion gates every tween and the Lenis instance", () => {
  assert.equal(motion.split(".add(MOTION,").length - 1, 2);
  assert.match(motion, /const MOTION = "\(prefers-reduced-motion: no-preference\)";/);
});

test("stat count-up and mark sweep are not restored", () => {
  assert.doesNotMatch(motion, /data-animate="stat"|data-animate="sweep"|querySelectorAll\("mark"\)/);
});

test("scroll:lock and scroll:unlock stop and start Lenis, and exist only inside the reduced-motion-gated Lenis setup", () => {
  assert.match(motion, /window\.addEventListener\("scroll:lock", lock\)/);
  assert.match(motion, /window\.addEventListener\("scroll:unlock", unlock\)/);
  assert.match(motion, /const lock = \(\) => lenis\.stop\(\);/);
  assert.match(motion, /const unlock = \(\) => lenis\.start\(\);/);
  assert.match(motion, /if \(document\.documentElement\.classList\.contains\("menu-open"\)\) lock\(\);/);
  assert.ok(motion.indexOf('"scroll:lock"') > motion.indexOf("new Lenis("));
  assert.match(motion, /window\.removeEventListener\("scroll:lock", lock\)/);
  assert.match(motion, /window\.removeEventListener\("scroll:unlock", unlock\)/);
});

test("Motion.astro runs smooth scroll and entrance motion", () => {
  assert.match(shell, /setupSmoothScroll\(\)/);
  assert.match(shell, /setupMotion\(\)/);
});
