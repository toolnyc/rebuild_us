for (const slideshow of document.querySelectorAll("[data-slideshow]")) {
  const slides = [...slideshow.querySelectorAll<HTMLElement>("[data-slide]")];
  const controls = slideshow.querySelector<HTMLElement>("[data-slideshow-controls]");
  if (!controls || slides.length < 2) continue;

  const dots = [...controls.querySelectorAll<HTMLButtonElement>("[data-slide-index]")];
  let current = 0;
  controls.hidden = false;
  controls.addEventListener("click", (event) => {
    const button = event.target instanceof Element && event.target.closest("button");
    if (!button) return;
    current = button.dataset.slideIndex === undefined
      ? (current + Number(button.dataset.direction) + slides.length) % slides.length
      : Number(button.dataset.slideIndex);
    slides.forEach((slide, index) => { slide.hidden = index !== current; });
    dots.forEach((dot, index) => {
      if (index === current) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  });
}
