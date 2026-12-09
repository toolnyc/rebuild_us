import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

// Reduced motion (D7): nothing is created under reduce, and scrolling stays native.
const MOTION = "(prefers-reduced-motion: no-preference)";
const EASE = "power2.out";
const DUR = 0.9;
const Y = 20;

const fade = (o: gsap.TweenVars = {}): gsap.TweenVars => ({
  y: Y,
  opacity: 0,
  duration: DUR,
  ease: EASE,
  ...o,
});

const sc = (el: Element, start = "top 95%"): ScrollTrigger.Vars => ({
  trigger: el,
  start,
  once: true,
});

export function setupMotion() {
  gsap.matchMedia().add(MOTION, () => {
    // Hero cascade on load. Only the first slide animates.
    const hero = document.querySelector<HTMLElement>('[data-animate="hero"]');
    if (hero) {
      const scope = hero.querySelector<HTMLElement>("[data-slide]") ?? hero;
      const h1 = scope.querySelector("h1");
      const p = scope.querySelector("p");
      const links = scope.querySelectorAll("a, button");
      const img = scope.querySelector("img, div[style*='aspect']");
      if (h1) gsap.from(h1, fade({ duration: 1.1, delay: 0.2 }));
      if (p) gsap.from(p, fade({ delay: 0.5 }));
      if (links.length) {
        gsap.from(links, fade({
          delay: 0.35,
          duration: 0.6,
          stagger: 0.08,
          overwrite: "auto",
          clearProps: "opacity,transform",
        }));
        gsap.delayedCall(1.5, () => gsap.set(links, { clearProps: "opacity,visibility,transform" }));
      }
      if (img) gsap.from(img, fade({ delay: 0.35 }));
    }

    // Staggered card grids run first.
    document.querySelectorAll("[data-animate-group]").forEach((group) => {
      const children = group.querySelectorAll('[data-animate="fade"]');
      if (children.length) {
        gsap.from(children, { ...fade({ stagger: 0.1 }), scrollTrigger: sc(group) });
      }
    });

    // Generic scroll-triggered fade-up. Children of a group were handled above.
    document.querySelectorAll('[data-animate="fade"]').forEach((el) => {
      if (el.closest("[data-animate-group]")) return;
      gsap.from(el, { ...fade(), scrollTrigger: sc(el) });
    });
  });
}

// Lenis smooth scroll driven by the GSAP ticker, with prod values (D5).
export function setupSmoothScroll() {
  gsap.matchMedia().add(MOTION, () => {
    const lenis = new Lenis({ lerp: 0.12 });
    lenis.on("scroll", ScrollTrigger.update);
    // Nav overlay open/close (Nav.astro). Not created under reduced motion, so the events are no-ops there.
    const lock = () => lenis.stop();
    const unlock = () => lenis.start();
    if (document.documentElement.classList.contains("menu-open")) lock();
    window.addEventListener("scroll:lock", lock);
    window.addEventListener("scroll:unlock", unlock);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const stickyHeader = document.querySelector<HTMLElement>(".sticky");
    const headerOffset = () => -((stickyHeader?.offsetHeight ?? 80) + 16);
    // An element target also applies its CSS scroll margin, which is for native scrolling.
    const scrollTo = (target: HTMLElement, immediate = false) =>
      lenis.scrollTo(window.scrollY + target.getBoundingClientRect().top, { offset: headerOffset(), immediate });

    const detach = [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map((link) => {
      const onClick = (event: MouseEvent) => {
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const target = document.getElementById(link.hash.slice(1));
        if (!target) return;
        event.preventDefault();
        scrollTo(target);
      };
      link.addEventListener("click", onClick);
      return () => link.removeEventListener("click", onClick);
    });

    // Hash links that arrive from another page, such as /get-involved#membership.
    const arrival = document.getElementById(location.hash.slice(1));
    if (arrival) scrollTo(arrival, true);

    return () => {
      detach.forEach((off) => off());
      window.removeEventListener("scroll:lock", lock);
      window.removeEventListener("scroll:unlock", unlock);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  });
}
