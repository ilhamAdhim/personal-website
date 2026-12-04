import Lenis from "lenis";
import Router from "next/router";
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
 * Every page opens at its top section, not at the scroll position of the page
 * we came from (Lenis outlives navigation in the shared layout and would
 * otherwise carry its old position over). Links to a #section keep their jump.
 */
function useTopOnNavigate() {
  useEffect(() => {
    const prev = window.history.scrollRestoration;
    // Back/forward too: always start from the top.
    window.history.scrollRestoration = "manual";

    const onStart = () => lenisInstance?.stop();
    const onDone = (url: string) => {
      const hasHash = url.includes("#");
      if (!hasHash) {
        lenisInstance?.scrollTo(0, { immediate: true, force: true });
        window.scrollTo(0, 0);
      }
      lenisInstance?.start();
      // New page, new pins: measure after the DOM has settled.
      requestAnimationFrame(() => getGsap().ScrollTrigger.refresh());
    };

    Router.events.on("routeChangeStart", onStart);
    Router.events.on("routeChangeComplete", onDone);
    Router.events.on("routeChangeError", onDone);
    return () => {
      Router.events.off("routeChangeStart", onStart);
      Router.events.off("routeChangeComplete", onDone);
      Router.events.off("routeChangeError", onDone);
      window.history.scrollRestoration = prev;
    };
  }, []);
}

/**
 * Lenis smooth scrolling driven by GSAP's ticker, so ScrollTrigger and Lenis
 * read the same scroll position on the same frame. Off for reduced motion.
 */
export function useSmoothScroll() {
  useTopOnNavigate();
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
