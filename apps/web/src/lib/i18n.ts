// Spanish copy is editor-managed in Sanity `*Es` fields (ADR-0008). Fall back to
// English for anything not yet translated so the page never breaks.
export function hasContent(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === "string") return Boolean(value.trim());
  if (Array.isArray(value)) return value.some(hasContent);
  if (typeof value === "object" && "_type" in value) {
    if (value._type === "block") return "children" in value && hasContent(value.children);
    if (value._type === "span") return "text" in value && hasContent(value.text);
  }
  return true;
}

export const es = <S, E>(spanish: S, english: E) =>
  hasContent(spanish) ? spanish as NonNullable<S> : english;

export function localize<T>(value: T, locale: "en" | "es"): T {
  if (locale === "en" || !value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => localize(item, locale)) as T;
  const source = value as Record<string, unknown>;
  const fields = new Set(Object.keys(source).map((key) => key.replace(/Es$/, "")));
  return Object.fromEntries([...fields].map((key) => [
    key, localize(es(source[`${key}Es`], source[key]), locale),
  ])) as T;
}

// Solidarity Tech forms carry their own Spanish translations behind ?locale=es.
export function esForm(src?: string) {
  if (!src) return src;
  try {
    const url = new URL(src);
    url.searchParams.set("locale", "es");
    return url.href;
  } catch {
    return undefined;
  }
}
