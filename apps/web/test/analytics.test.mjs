import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { isAnalyticsEnabled } from "../src/lib/environment.ts";

const PLAUSIBLE_SCRIPT_SRC = "https://plausible.io/js/pa-MLtY2SNO0s2RgOd-4pUYP.js";
const PLAUSIBLE_TRACKING_PATTERN =
  /plausible\.io\/js\/|window\.plausible|plausible\.init|plausible\.q|plausible\(['"]404['"]\)/;
const source = readFileSync(new URL("../src/scripts/analytics-events.js", import.meta.url), "utf8");

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function makeIframe({ src = "https://act.rebuild.us/web/embed", tagName = "IFRAME", embed = true, formName } = {}) {
  const wrapper =
    formName === undefined
      ? null
      : {
          getAttribute: (name) => (name === "data-form-name" ? formName : null),
        };
  return {
    tagName,
    src,
    hasAttribute: (name) => (name === "data-st-embed" ? embed : false),
    closest: (selector) => (selector === "[data-form-embed]" ? wrapper : null),
  };
}

function runScript({
  lang = "en",
  readyState = "loading",
  hasPlausible = true,
  plausibleThrows = false,
  hasFundraiseUp = true,
  documentElement = undefined,
} = {}) {
  const calls = [];
  const docListeners = {};
  const fuHandlers = {};

  const windowObj = {};
  if (hasPlausible) {
    windowObj.plausible = (name, options) => {
      if (plausibleThrows) throw new Error("plausible boom");
      calls.push({ name, options: plain(options) });
    };
  }
  if (hasFundraiseUp) {
    windowObj.FundraiseUp = {
      on: (event, cb) => {
        fuHandlers[event] = fuHandlers[event] || [];
        fuHandlers[event].push(cb);
      },
    };
  }

  const documentObj = {
    readyState,
    documentElement: documentElement === undefined ? { lang } : documentElement,
    addEventListener: (type, fn) => {
      docListeners[type] = docListeners[type] || [];
      docListeners[type].push(fn);
    },
  };
  windowObj.document = documentObj;

  const sandbox = { URL, window: windowObj, document: documentObj };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);

  return {
    calls,
    docListeners,
    fuHandlers,
    fireDoc: (type, event = {}) => (docListeners[type] || []).forEach((fn) => fn(event)),
    fireFu: (event, details) => (fuHandlers[event] || []).forEach((fn) => fn(details)),
  };
}

test("built HTML includes Plausible and analytics-events only in production and never on share pages", () => {
  const directory = new URL("../dist/", import.meta.url);
  const files = readdirSync(directory, { recursive: true }).filter((file) => file.endsWith(".html"));
  assert.ok(files.includes("index.html") && files.includes("es/index.html") && files.includes("404.html"));
  if (process.env.REBUILD_TEST_CONTENT) {
    assert.ok(files.includes("share/fixture-pdf/index.html"));
    assert.ok(files.includes("es/share/fixture-pdf/index.html"));
  }

  const enabled = isAnalyticsEnabled();
  const scriptNeedle = `src="${PLAUSIBLE_SCRIPT_SRC}"`;

  for (const file of files) {
    const html = readFileSync(new URL(file, directory), "utf8");
    const isSharePage = file.startsWith("share/") || file.startsWith("es/share/");

    if (isSharePage) {
      assert.equal(PLAUSIBLE_TRACKING_PATTERN.test(html), false, `${file} must remain untracked`);
      assert.equal(html.includes("bindFundraiseUp"), false, `${file} must not inline analytics-events.js`);
      continue;
    }

    if (enabled) {
      const scriptMatches = html.split(scriptNeedle).length - 1;
      assert.equal(scriptMatches, 1, `${file} should load Plausible script exactly once`);
      assert.ok(html.includes("plausible.init()"), `${file} should call plausible.init()`);
      assert.ok(html.includes(source), `${file} should inline analytics-events.js in production`);
      if (file === "404.html") {
        assert.ok(html.includes("plausible('404')"), "404.html should track 404 event");
      } else {
        assert.equal(html.includes("plausible('404')"), false, `${file} should not track 404 event`);
      }
    } else {
      assert.equal(
        PLAUSIBLE_TRACKING_PATTERN.test(html),
        false,
        `${file} should not include Plausible tracking outside production`,
      );
      assert.equal(
        html.includes("bindFundraiseUp"),
        false,
        `${file} should not inline analytics-events.js outside production`,
      );
    }
  }
});

test("Plausible tracking detector ignores prose and privacy-policy links while catching script markers", () => {
  assert.equal(
    PLAUSIBLE_TRACKING_PATTERN.test(
      '<p>We use <a href="https://plausible.io/data-policy">Plausible</a> for cookieless analytics; this is plausible.</p>',
    ),
    false,
  );
  for (const marker of [
    `<script async src="${PLAUSIBLE_SCRIPT_SRC}"></script>`,
    "window.plausible=window.plausible||function(){}",
    "plausible.init();",
    "plausible('404')",
  ]) {
    assert.equal(PLAUSIBLE_TRACKING_PATTERN.test(marker), true, `expected tracking marker to match: ${marker}`);
  }
});

test("built HTML includes expected data-form-name attribution on signup forms", () => {
  const directory = new URL("../dist/", import.meta.url);

  for (const file of ["index.html", "es/index.html", "404.html"]) {
    const html = readFileSync(new URL(file, directory), "utf8");
    assert.ok(html.includes('data-form-name="general"'), `${file} should mark general signup form`);
  }

  for (const file of ["get-involved/index.html", "es/get-involved/index.html"]) {
    const html = readFileSync(new URL(file, directory), "utf8");
    assert.ok(html.includes('data-form-name="membership"'), `${file} should mark membership form`);
    assert.ok(html.includes('data-form-name="volunteer"'), `${file} should mark volunteer form`);
    assert.ok(html.includes('data-form-name="general"'), `${file} should mark general footer form`);
  }
});

test("st:embed:submitted tracks Signup with data-form-name and locale", () => {
  for (const formName of ["general", "membership", "volunteer"]) {
    for (const lang of ["en", "es"]) {
      const { calls, fireDoc } = runScript({ lang });
      const iframe = makeIframe({ formName });
      fireDoc("st:embed:submitted", { target: iframe });
      assert.deepEqual(calls, [{ name: "Signup", options: { props: { form: formName, locale: lang } } }]);
    }
  }
});

test("st:embed:submitted falls back to iframe.src path when data-form-name is absent or blank", () => {
  for (const formName of [undefined, null, "", "   "]) {
    const { calls, fireDoc } = runScript({ lang: "es" });
    const iframe = makeIframe({ src: "https://act.rebuild.us/web/embed?locale=es", formName });
    fireDoc("st:embed:submitted", { target: iframe });
    assert.deepEqual(calls, [{ name: "Signup", options: { props: { form: "web", locale: "es" } } }]);
  }

  for (const bareSrc of ["https://act.rebuild.us/embed", "https://act.rebuild.us/embed/", "https://act.rebuild.us/"]) {
    const { calls, fireDoc } = runScript();
    fireDoc("st:embed:submitted", { target: makeIframe({ src: bareSrc }) });
    assert.equal(calls.length, 0, `expected bare path ${bareSrc} to produce no form name`);
  }
});

test("st:embed:submitted ignores non-iframe targets, non-embed iframes, and non-Solidarity-Tech origins", () => {
  const { calls, fireDoc } = runScript();
  fireDoc("st:embed:submitted", { target: makeIframe({ tagName: "DIV", formName: "general" }) });
  fireDoc("st:embed:submitted", { target: makeIframe({ embed: false, formName: "general" }) });
  fireDoc("st:embed:submitted", {
    target: makeIframe({ src: "https://evil.example/web/embed", formName: "membership" }),
  });
  fireDoc("st:embed:submitted", { target: null });
  fireDoc("st:embed:submitted", { target: {} });
  fireDoc("st:embed:submitted", null);
  assert.equal(calls.length, 0);
});

test("Fundraise Up listeners bind on DOMContentLoaded when loading, or immediately otherwise", () => {
  const loading = runScript({ readyState: "loading" });
  assert.equal(Object.keys(loading.fuHandlers).length, 0);
  loading.fireDoc("DOMContentLoaded");
  assert.equal(loading.fuHandlers.checkoutOpen.length, 1);
  assert.equal(loading.fuHandlers.donationComplete.length, 1);

  for (const readyState of ["interactive", "complete"]) {
    const ready = runScript({ readyState });
    assert.equal(ready.fuHandlers.checkoutOpen.length, 1);
    assert.equal(ready.fuHandlers.donationComplete.length, 1);
  }
});

test("checkoutOpen tracks Donation Started with trimmed campaign name, id fallback, or unknown", () => {
  const { calls, fireFu } = runScript({ readyState: "complete" });
  fireFu("checkoutOpen", { livemode: true, campaign: { id: "FUN123", name: "  Rebuild Us 501(c)(3)  " } });
  fireFu("checkoutOpen", { livemode: true, campaign: { id: "FUN456", name: "   " } });
  fireFu("checkoutOpen", { livemode: true, campaign: { id: "FUN789" } });
  fireFu("checkoutOpen", { livemode: true });
  assert.deepEqual(calls, [
    { name: "Donation Started", options: { props: { campaign: "Rebuild Us 501(c)(3)" } } },
    { name: "Donation Started", options: { props: { campaign: "FUN456" } } },
    { name: "Donation Started", options: { props: { campaign: "FUN789" } } },
    { name: "Donation Started", options: { props: { campaign: "unknown" } } },
  ]);
});

test("donationComplete sends strictly campaign and frequency without amounts or supporter fields", () => {
  const { calls, fireFu } = runScript({ readyState: "complete" });
  fireFu("donationComplete", {
    livemode: true,
    campaign: { id: "FUN123", code: "general", name: "Association c4" },
    donation: { id: "DON999", amount: 50, currency: "USD", frequency: "monthly" },
    supporter: {
      id: "SUP777",
      firstName: "Jane",
      lastName: "Doe",
      name: "Jane Doe",
      email: "jane@example.com",
      employer: "Acme Corp",
    },
  });
  fireFu("donationComplete", { livemode: true, campaign: { id: "FUN456" }, donation: { frequency: "   " } });

  assert.equal(calls.length, 2);
  assert.deepEqual(Object.keys(calls[0].options.props).sort(), ["campaign", "frequency"]);
  assert.deepEqual(calls[0], {
    name: "Donation Completed",
    options: { props: { campaign: "Association c4", frequency: "monthly" } },
  });
  assert.deepEqual(calls[1], {
    name: "Donation Completed",
    options: { props: { campaign: "FUN456", frequency: "unknown" } },
  });
});

test("livemode: false sends nothing for checkoutOpen or donationComplete", () => {
  const { calls, fireFu } = runScript({ readyState: "complete" });
  fireFu("checkoutOpen", { livemode: false, campaign: { id: "FUN123", name: "Test" } });
  fireFu("donationComplete", {
    livemode: false,
    campaign: { id: "FUN123", name: "Test" },
    donation: { amount: 25, currency: "USD", frequency: "once" },
  });
  assert.equal(calls.length, 0);
});

test("missing plausible, missing FundraiseUp, missing documentElement, or throwing plausible never throws", () => {
  const noPlausible = runScript({ readyState: "complete", hasPlausible: false });
  noPlausible.fireDoc("st:embed:submitted", { target: makeIframe({ formName: "general" }) });
  noPlausible.fireFu("checkoutOpen", { livemode: true, campaign: { name: "Test" } });
  noPlausible.fireFu("donationComplete", { livemode: true, donation: { frequency: "once" } });

  const noFu = runScript({ readyState: "complete", hasFundraiseUp: false });
  noFu.fireDoc("st:embed:submitted", { target: makeIframe({ formName: "general" }) });
  assert.equal(noFu.calls.length, 1);

  const noDocEl = runScript({ documentElement: null });
  noDocEl.fireDoc("st:embed:submitted", { target: makeIframe({ formName: "general" }) });
  assert.deepEqual(noDocEl.calls, [{ name: "Signup", options: { props: { form: "general", locale: "en" } } }]);

  const throwing = runScript({ readyState: "complete", plausibleThrows: true });
  throwing.fireDoc("st:embed:submitted", { target: makeIframe({ formName: "general" }) });
  throwing.fireFu("checkoutOpen", { livemode: true, campaign: { name: "Test" } });
  throwing.fireFu("donationComplete", { livemode: true, donation: { frequency: "once" } });
});
