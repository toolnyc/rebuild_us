import { AUTOPLAY_MS, createSlideshow, swipeDirection, type Hold } from "./slideshow-state";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

for (const root of document.querySelectorAll<HTMLElement>("[data-slideshow]")) {
  const slides = [...root.querySelectorAll<HTMLElement>("[data-slide]")];
  const controls = root.querySelector<HTMLElement>("[data-slideshow-controls]");
  const live = root.querySelector<HTMLElement>("[data-slideshow-live]");
  if (!controls || slides.length < 2) continue;
  const hero = root.dataset.block === "hero";

  const dots = [...controls.querySelectorAll<HTMLButtonElement>("[data-slide-index]")];
  const parsedLabels = (() => {
    try { return JSON.parse(controls.dataset.slideLabels ?? "[]") as string[]; } catch { return []; }
  })();
  const labelOf = (index: number) => dots[index]?.getAttribute("aria-label") ?? parsedLabels[index] ?? "";
  const state = createSlideshow(slides.length, reducedMotion.matches);
  state.hold("pointer", root.matches(":hover"));
  state.hold("focus", root.contains(document.activeElement));
  state.hold("hidden", document.hidden);
  let timer = 0;
  controls.hidden = false;

  const render = () => {
    // Move focus to the active tab if it sits in a slide that is about to become inert.
    const focused = document.activeElement;
    const focusLost = slides.some((slide, index) => index !== state.current && slide.contains(focused));
    slides.forEach((slide, index) => {
      const active = index === state.current;
      // Non-hero slides keep their original display-based visibility.
      if (!hero) slide.hidden = !active;
      slide.inert = !active;
      if (active) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
    });
    dots.forEach((dot, index) => {
      if (index === state.current) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    if (focusLost) (dots[state.current] ?? controls.querySelector<HTMLButtonElement>("button"))?.focus({ preventScroll: true });
  };

  const schedule = () => {
    window.clearTimeout(timer);
    if (!hero || !state.autoplay) return;
    timer = window.setTimeout(() => {
      state.advance();
      render();
      schedule();
    }, AUTOPLAY_MS);
  };

  const hold = (reason: Hold, on: boolean) => {
    state.hold(reason, on);
    schedule();
  };

  // A visitor-driven change stops autoplay for good and makes the live region polite.
  const choose = (update: () => void) => {
    update();
    render();
    if (live) {
      live.setAttribute("aria-live", "polite");
      live.textContent = labelOf(state.current);
    }
    schedule();
  };

  controls.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (!button || !controls.contains(button)) return;
    if (button.dataset.slideIndex !== undefined) {
      const index = Number(button.dataset.slideIndex);
      choose(() => state.select(index));
    } else {
      const direction = Number(button.dataset.direction) === -1 ? -1 : 1;
      choose(() => state.step(direction));
    }
  });

  root.addEventListener("pointerenter", () => hold("pointer", true));
  root.addEventListener("pointerleave", () => hold("pointer", false));
  root.addEventListener("focusin", () => hold("focus", true));
  root.addEventListener("focusout", (event) => hold("focus", root.contains(event.relatedTarget as Node | null)));
  document.addEventListener("visibilitychange", () => hold("hidden", document.hidden));
  if ("IntersectionObserver" in window) {
    state.hold("offscreen", true);
    new IntersectionObserver(([entry]) => hold("offscreen", !entry.isIntersecting)).observe(root);
  }
  reducedMotion.addEventListener("change", (event) => {
    state.setReducedMotion(event.matches);
    schedule();
  });

  let startX = 0;
  let startY = 0;
  let touchId: number | undefined;
  root.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) {
      touchId = undefined;
      return;
    }
    touchId = event.touches[0].identifier;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
  }, { passive: true });
  root.addEventListener("touchcancel", () => { touchId = undefined; }, { passive: true });
  root.addEventListener("touchend", (event) => {
    const touch = [...event.changedTouches].find((touch) => touch.identifier === touchId);
    touchId = undefined;
    if (!touch) return;
    const direction = swipeDirection(touch.clientX - startX, touch.clientY - startY);
    if (direction !== 0) choose(() => state.step(direction));
  }, { passive: true });

  render();
  schedule();
}
