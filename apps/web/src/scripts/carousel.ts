import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  carouselGeometry,
  clamp,
  computeCarouselDrift,
  computeResumeOffset,
  isHorizontalDragIntent,
  isHorizontalWheelIntent,
  shouldTakeManualControl,
} from "../lib/carousel-math";

gsap.registerPlugin(ScrollTrigger);

const MOTION = "(prefers-reduced-motion: no-preference)";
const mounted = new WeakSet<HTMLElement>();

let refreshTimer: number | undefined;

function scheduleRefresh() {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 60);
}

interface TrackState {
  manual: boolean;
  lastWrittenOffset: number | null;
  overflow: number;
  travel: number;
  // When motion is disabled mid-page and later re-enabled on an untouched track,
  // interpolate from this anchor so the strip does not jump.
  resumeAnchor: { progress: number; offset: number } | null;
}

function measure(track: HTMLElement) {
  const firstCard = track.firstElementChild as HTMLElement | null;
  const firstCardWidth = firstCard ? firstCard.getBoundingClientRect().width : 0;
  return { ...carouselGeometry(track.scrollWidth, track.clientWidth, firstCardWidth), firstCardWidth };
}

function cardStep(track: HTMLElement): number {
  const firstCard = track.firstElementChild as HTMLElement | null;
  if (!firstCard) return 0;
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return firstCard.getBoundingClientRect().width + gap;
}

function scrollChildIntoViewHorizontal(track: HTMLElement, target: HTMLElement) {
  const trackRect = track.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const paddingLeft = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
  const paddingRight = parseFloat(getComputedStyle(track).scrollPaddingRight) || 0;

  if (targetRect.left < trackRect.left + paddingLeft) {
    track.scrollLeft -= (trackRect.left + paddingLeft) - targetRect.left;
  } else if (targetRect.right > trackRect.right - paddingRight) {
    track.scrollLeft += targetRect.right - (trackRect.right - paddingRight);
  }
}

function writeScrollLeft(track: HTMLElement, state: TrackState, offset: number) {
  const clamped = clamp(offset, 0, state.overflow);
  state.lastWrittenOffset = clamped;
  track.scrollLeft = clamped;
}

function mountTrack(track: HTMLElement) {
  if (mounted.has(track)) return;
  mounted.add(track);

  const state: TrackState = {
    manual: false,
    lastWrittenOffset: null,
    overflow: 0,
    travel: 0,
    resumeAnchor: null,
  };

  // Respect an already restored user-selected horizontal position on load.
  if (track.scrollLeft > 1.5) {
    state.manual = true;
  }

  const refreshMetrics = () => {
    const m = measure(track);
    state.overflow = m.overflow;
    state.travel = m.travel;
    const scrollable = m.overflow > 1;
    track.classList.toggle("is-enhanced", scrollable);
    track.classList.toggle("is-scrollable", scrollable);
  };

  const claimManual = () => {
    if (state.manual) return;
    state.manual = true;
    state.lastWrittenOffset = null;
    state.resumeAnchor = null;
  };

  // Initial measurement before any scroll or trigger writes.
  refreshMetrics();

  // --- Manual input listeners (outside motion gate so they work under reduced motion) ---

  const onWheel = (event: WheelEvent) => {
    if (state.overflow <= 1) return;
    if (isHorizontalWheelIntent(event.deltaX, event.deltaY, event.shiftKey)) {
      claimManual();
    }
  };

  const onScroll = () => {
    if (state.manual) return;
    const current = track.scrollLeft;
    if (shouldTakeManualControl(state.lastWrittenOffset, current, track.scrollWidth - track.clientWidth)) {
      claimManual();
    }
  };

  let pointerId: number | null = null;
  let pointerType = "";
  let startX = 0;
  let startY = 0;
  let startLeft = 0;
  let dragActive = false;
  let suppressClick = false;

  const endDrag = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", endDrag);
    if (dragActive && pointerId !== null && track.hasPointerCapture(pointerId)) {
      track.releasePointerCapture(pointerId);
    }
    if (dragActive) {
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 0);
    }
    pointerId = null;
    pointerType = "";
    dragActive = false;
    track.classList.remove("is-dragging");
  };

  const onPointerDown = (event: PointerEvent) => {
    if (state.overflow <= 1) return;
    if (pointerId !== null || !event.isPrimary || event.button !== 0) return;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    pointerId = event.pointerId;
    pointerType = event.pointerType;
    startX = event.clientX;
    startY = event.clientY;
    startLeft = track.scrollLeft;
    dragActive = false;
    suppressClick = false;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (pointerId === null || event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (!dragActive) {
      if (!isHorizontalDragIntent(dx, dy)) return;
      claimManual();
      if (pointerType === "mouse") {
        dragActive = true;
        track.classList.add("is-dragging");
        try {
          track.setPointerCapture(event.pointerId);
        } catch {
          // Ignore capture errors if pointer is already released.
        }
      } else {
        // Native touch panning takes over; stop listening for this gesture.
        endDrag(event);
        return;
      }
    }

    if (dragActive) {
      event.preventDefault();
      track.scrollLeft = clamp(startLeft - dx, 0, state.overflow);
    }
  };

  const onDragStart = (event: DragEvent) => {
    if (state.overflow > 1) {
      event.preventDefault();
    }
  };

  const onClickCapture = (event: MouseEvent) => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (state.overflow <= 1) return;
    if (event.target !== track) return;
    const step = cardStep(track);
    if (event.key === "ArrowRight") {
      event.preventDefault();
      claimManual();
      track.scrollLeft = clamp(track.scrollLeft + step, 0, state.overflow);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      claimManual();
      track.scrollLeft = clamp(track.scrollLeft - step, 0, state.overflow);
    } else if (event.key === "Home") {
      event.preventDefault();
      claimManual();
      track.scrollLeft = 0;
    } else if (event.key === "End") {
      event.preventDefault();
      claimManual();
      track.scrollLeft = state.overflow;
    }
  };

  const revealFocusedPartner = () => {
    const target = document.activeElement;
    if (!(target instanceof HTMLElement) || target === track || !track.contains(target)) return;
    claimManual();
    if (state.overflow > 1) scrollChildIntoViewHorizontal(track, target);
  };

  track.addEventListener("wheel", onWheel, { passive: true });
  track.addEventListener("scroll", onScroll, { passive: true });
  track.addEventListener("pointerdown", onPointerDown);
  track.addEventListener("lostpointercapture", endDrag);
  track.addEventListener("dragstart", onDragStart);
  track.addEventListener("click", onClickCapture, true);
  track.addEventListener("keydown", onKeyDown);
  track.addEventListener("focusin", revealFocusedPartner);
  revealFocusedPartner();

  // Resize observer keeps overflow/travel fresh without per-frame layout reads.
  const ro = new ResizeObserver(() => {
    refreshMetrics();
    revealFocusedPartner();
    scheduleRefresh();
  });
  ro.observe(track);
  if (track.firstElementChild) ro.observe(track.firstElementChild);

  // --- Scroll-linked drift gated by prefers-reduced-motion ---
  const mm = gsap.matchMedia();
  let hasRunOnce = false;

  mm.add(MOTION, () => {
    refreshMetrics();

    const applyProgress = (progress: number) => {
      if (state.manual || state.overflow <= 1 || state.travel <= 0) return;

      const offset = state.resumeAnchor
        ? computeResumeOffset(
            progress,
            state.travel,
            state.resumeAnchor.progress,
            state.resumeAnchor.offset,
          )
        : progress * state.travel;

      writeScrollLeft(track, state, offset);
    };

    const st = ScrollTrigger.create({
      trigger: track,
      start: "top bottom",
      end: "bottom top",
      onRefresh: (self) => {
        refreshMetrics();
        applyProgress(self.progress);
      },
      onUpdate: (self) => {
        applyProgress(self.progress);
      },
    });

    // On initial load or deep link / page restore, initialize from current progress.
    if (!hasRunOnce) {
      hasRunOnce = true;
      const rect = track.getBoundingClientRect();
      const metrics = measure(track);
      const initial = computeCarouselDrift({
        scrollWidth: track.scrollWidth,
        clientWidth: track.clientWidth,
        firstCardWidth: metrics.firstCardWidth,
        trackTop: rect.top,
        trackHeight: rect.height,
        viewportHeight: window.innerHeight,
      });
      if (!state.manual && initial.overflow > 1 && initial.travel > 0) {
        writeScrollLeft(track, state, initial.target);
      }
    } else if (!state.manual && state.overflow > 1 && state.travel > 0) {
      // Motion re-enabled mid-page on an untouched track: anchor at current position.
      state.resumeAnchor = {
        progress: st.progress,
        offset: clamp(track.scrollLeft, 0, state.travel),
      };
    }

    return () => {
      // Preserve live horizontal position when motion is disabled.
      st.kill();
      state.lastWrittenOffset = null;
    };
  });
}

export function setupCarousels() {
  for (const track of document.querySelectorAll<HTMLElement>("[data-photo-carousel] [data-track]")) {
    mountTrack(track);
  }
}
