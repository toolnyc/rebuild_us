// Autoplay and manual-navigation state for one hero slideshow. DOM wiring lives in slideshow.ts.
export const AUTOPLAY_MS = 6000;
export const SWIPE_MIN_PX = 40;

export type Hold = "pointer" | "focus" | "hidden" | "offscreen";

export const wrap = (index: number, count: number) => ((index % count) + count) % count;

// Horizontal swipes of at least SWIPE_MIN_PX change slide; mostly vertical gestures are left to scrolling.
export function swipeDirection(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

export function createSlideshow(count: number, reducedMotion = false) {
  let current = 0;
  let manual = false;
  let reduced = reducedMotion;
  const holds = new Set<Hold>();

  return {
    get current() { return current; },
    // Once the visitor takes control, autoplay stays off for the rest of the page view.
    get manual() { return manual; },
    get autoplay() { return !manual && !reduced && holds.size === 0; },
    hold(reason: Hold, on: boolean) {
      if (on) holds.add(reason);
      else holds.delete(reason);
    },
    setReducedMotion(on: boolean) { reduced = on; },
    advance() { current = wrap(current + 1, count); },
    select(index: number) { manual = true; current = wrap(index, count); },
    step(direction: -1 | 1) { manual = true; current = wrap(current + direction, count); },
  };
}
