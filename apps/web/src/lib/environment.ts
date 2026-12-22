export function isPreview(environment = process.env.VERCEL_ENV): boolean {
  return environment === "preview";
}

export function isIndexable(environment = process.env.VERCEL_ENV): boolean {
  return !isPreview(environment);
}

export function isAnalyticsEnabled(environment = process.env.VERCEL_ENV): boolean {
  return environment === "production";
}
