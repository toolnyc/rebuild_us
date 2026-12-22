const initialized = new WeakSet<HTMLElement>();
const hoverCapable = () =>
  typeof matchMedia === "function" && matchMedia("(hover: hover)").matches;
const prefersReduced = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function bindTrigger(host: HTMLElement) {
  if (initialized.has(host)) return;
  initialized.add(host);

  const fill = host.querySelector<HTMLElement>(".dir-icon-fill");
  if (!fill) return;

  host.setAttribute("data-wipe-ready", "");
  let active = false;

  const isCurrentlyActive = () => {
    const hovered = hoverCapable() && host.matches(":hover");
    const focused = host.matches(":focus-visible");
    return hovered || focused;
  };

  const sync = () => {
    const next = isCurrentlyActive();
    if (next === active) return;
    active = next;

    if (next) {
      host.dataset.wipe = "in";
    } else if (prefersReduced()) {
      delete host.dataset.wipe;
    } else {
      host.dataset.wipe = "out";
    }
  };

  sync();
  host.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse" || event.pointerType === "pen") sync();
  });
  host.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" || event.pointerType === "pen") sync();
  });
  host.addEventListener("keydown", sync);
  host.addEventListener("pointerdown", () => queueMicrotask(sync));
  host.addEventListener("focus", sync);
  host.addEventListener("blur", sync);
  // Also catch focus leaving via keyboard/mouse outside without delay.
  host.addEventListener("focusin", sync);
  host.addEventListener("focusout", () => queueMicrotask(sync));

  fill.addEventListener("transitionend", (event) => {
    if (event.propertyName !== "transform") return;
    if (host.dataset.wipe === "out" && !active) {
      delete host.dataset.wipe;
    }
  });
}

export function setupDirectionalWipes() {
  for (const host of document.querySelectorAll<HTMLElement>("[data-dir-trigger]")) {
    bindTrigger(host);
  }
}
