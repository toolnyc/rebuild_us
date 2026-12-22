export interface DriftMetrics {
  scrollWidth: number;
  clientWidth: number;
  firstCardWidth: number;
  trackTop: number;
  trackHeight: number;
  viewportHeight: number;
}

export interface DriftResult {
  overflow: number;
  travel: number;
  progress: number;
  target: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (value <= min) return min;
  if (value >= max) return max;
  return value;
}

export function carouselGeometry(scrollWidth: number, clientWidth: number, firstCardWidth: number) {
  const overflow = Math.max(0, scrollWidth - clientWidth);
  const travel = Math.min(overflow, Math.max(0, firstCardWidth) / 2);
  return { overflow, travel };
}

/**
 * Computes scroll-linked horizontal drift for a photo/logo strip.
 * Linear, reversible progress from track entry (top bottom) to exit (bottom top).
 */
export function computeCarouselDrift(metrics: DriftMetrics): DriftResult {
  const { overflow, travel } = carouselGeometry(metrics.scrollWidth, metrics.clientWidth, metrics.firstCardWidth);
  const total = metrics.viewportHeight + metrics.trackHeight;
  const rawProgress = total > 0 ? (metrics.viewportHeight - metrics.trackTop) / total : 0;
  const progress = clamp(rawProgress, 0, 1);
  return {
    overflow,
    travel,
    progress,
    target: progress * travel,
  };
}

/**
 * Returns true if a scroll event represents manual horizontal movement
 * rather than our own automatic scrollLeft write.
 */
export function shouldTakeManualControl(
  lastWrittenOffset: number | null,
  currentScrollLeft: number,
  overflow = Infinity,
): boolean {
  if (lastWrittenOffset === null) return false;
  // The browser clamps scrollLeft before ResizeObserver reports a narrower range.
  return Math.abs(currentScrollLeft - Math.min(lastWrittenOffset, overflow)) > 1.5;
}

/**
 * Detects dominant horizontal wheel intent or Shift+wheel horizontal scrolling.
 */
export function isHorizontalWheelIntent(
  deltaX: number,
  deltaY: number,
  shiftKey = false,
): boolean {
  if (shiftKey && Math.abs(deltaY) > 0) return true;
  return Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 0;
}

/**
 * Detects horizontal drag/swipe intent beyond a small threshold.
 */
export function isHorizontalDragIntent(dx: number, dy: number, threshold = 6): boolean {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  return absX > threshold && absX > absY;
}

/**
 * When scroll-linked motion is re-enabled mid-page on an untouched track,
 * interpolate from its current progress/offset toward the appropriate endpoint
 * so there is no sudden jump.
 */
export function computeResumeOffset(
  progress: number,
  travel: number,
  anchorProgress: number,
  anchorOffset: number,
): number {
  if (travel <= 0) return 0;
  const p = clamp(progress, 0, 1);
  const startP = clamp(anchorProgress, 0, 1);
  const startO = clamp(anchorOffset, 0, travel);
  if (Math.abs(p - startP) < 1e-6) return startO;
  if (p > startP) {
    const t = (p - startP) / (1 - startP);
    return startO + t * (travel - startO);
  }
  const t = p / startP;
  return t * startO;
}
