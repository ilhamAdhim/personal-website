import Lenis from "lenis";
import { useEffect } from "react";

import { getGsap, prefersReducedMotion } from "./gsap";

let lenisInstance: Lenis | null = null;

export function getLenis() {
  return lenisInstance;
}

/** Scrolls to an element or y-offset, smoothly when Lenis is running. */
export function scrollToTarget(target: string | HTMLElement | number) {
  if (lenisInstance) {
    // Land frames below the fixed top bar.
    lenisInstance.scrollTo(target, { offset: -64, duration: 1.2 });
    return;
  }
  if (typeof target === "number") {
    window.scrollTo({ top: target });
  } else {
    const el =
      typeof target === "string" ? document.querySelector(target) : target;
    el?.scrollIntoView();
  }
}

/**
 * Lenis smooth scrolling driven by GSAP's ticker, so ScrollTrigger and Lenis
 * read the same scroll position on the same frame. Off for reduced motion.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const { gsap, ScrollTrigger } = getGsap();

    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenisInstance = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisInstance = null;
    };
  }, []);
}
