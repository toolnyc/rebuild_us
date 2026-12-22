import { hasContent } from "./i18n.ts";
import type { CategoryKey, DonateCard, DonateEntity, HeroSlide, Lockup, Video } from "./v2.ts";

export function deriveCategoryKey(category?: string): CategoryKey {
  const normalized = (category ?? "").trim().toLowerCase();
  if (normalized === "report") return "report";
  if (normalized === "article") return "article";
  if (normalized === "press release" || normalized === "press-release") return "press-release";
  return "other";
}

export function youtubeId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return match ? match[1] : null;
}

export function playableVideos(videos?: Video[]) {
  return (videos ?? [])
    .map((v) => ({ title: v.title, id: youtubeId(v.youtubeUrl) }))
    .filter((v): v is { title: string; id: string } => Boolean(v.id));
}

export function filterHeroFilmCta(slides: HeroSlide[], hasVideos: boolean): HeroSlide[] {
  return slides.map((slide) => {
    const url = slide.linkCta?.url?.trim();
    if (!hasVideos && url && /^\/(?:es\/)?resources\/?#videos$/i.test(url)) {
      const { linkCta: _, ...rest } = slide;
      return rest;
    }
    return slide;
  });
}

export function normalizeDonateCards(raw?: DonateCard[]): DonateCard[] {
  const seen = new Set<DonateEntity>();
  const valid: DonateCard[] = [];
  for (const card of raw ?? []) {
    if (!card || (card.entity !== "association" && card.entity !== "rebuild-us")) continue;
    if (seen.has(card.entity)) continue;
    if (!hasContent(card.title)) continue;
    seen.add(card.entity);
    valid.push(card);
  }
  return valid;
}

export function usableExistingMembersLockup(lockup?: Lockup): Lockup | undefined {
  if (!lockup) return;
  const headingOk = hasContent(lockup.heading);
  const bodyOk = hasContent(lockup.body);
  const labelOk = hasContent(lockup.linkCta?.label);
  const url = lockup.linkCta?.url?.trim() ?? "";
  const mailtoOk = /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(url);
  if (headingOk && bodyOk && labelOk && mailtoOk) {
    return { ...lockup, linkCta: { label: lockup.linkCta!.label.trim(), url } };
  }
  return;
}
