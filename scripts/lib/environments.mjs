export const STUDIO_TARGETS = Object.freeze({
  production: Object.freeze({
    dataset: "production",
    host: "rebuild-us",
    appId: "o63zudaedp7xa2joo1srkzya",
    shareOrigin: "https://www.rebuild.us",
  }),
  staging: Object.freeze({
    dataset: "staging",
    host: "rebuild-us-staging",
    appId: "ck7gqk9vvug43du0fixso9t1",
    shareOrigin: "https://rebuild-us-staging.vercel.app",
  }),
});

export function assertDataset(value) {
  if (value !== "production" && value !== "staging") {
    throw new Error("Dataset must be explicitly set to production or staging.");
  }
  return value;
}

export function assertProjectId(value) {
  if (typeof value !== "string" || !/^[a-z0-9]{8}$/.test(value)) {
    throw new Error("A valid eight-character Sanity project ID is required.");
  }
  return value;
}

export function getStudioTarget(dataset) {
  const target = STUDIO_TARGETS[assertDataset(dataset)];
  if (!target.host || !target.appId || !target.shareOrigin) {
    throw new Error("The selected Studio target is incomplete.");
  }
  return target;
}

export function assertStudioTarget(dataset, actual) {
  const expected = getStudioTarget(dataset);
  if (!actual || actual.host !== expected.host || actual.appId !== expected.appId) {
    throw new Error("Studio host/application does not match the selected dataset.");
  }
  return expected;
}
