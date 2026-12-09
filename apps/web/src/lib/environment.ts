export function isIndexable(environment = process.env.VERCEL_ENV): boolean {
  return environment !== "preview";
}
