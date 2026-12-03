import { chakra } from "@chakra-ui/react";
import { useTranslation } from "next-i18next";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { getCursorEngine } from "lib/self-build/cursorEngine";
import type { SketchPalette } from "lib/self-build/idleSketch";
import type { ViewportProfile } from "lib/self-build/types";
import { onCanvasTheme } from "lib/theme/canvasTheme";

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const MOBILE_BREAKPOINT = 768;
const ANIM_READY = "data-anim-ready";

export function getViewportProfile(width: number): ViewportProfile {
  const isMobile = width < MOBILE_BREAKPOINT;
  return isMobile
    ? {
        isMobile,
        builderCount: 5,
        swarmMin: 220,
        swarmMax: 300,
        sampleStep: 9,
        showTags: false,
      }
    : {
        isMobile,
        builderCount: 16,
        swarmMin: 600,
        swarmMax: 750,
        sampleStep: 6,
        showTags: true,
      };
}

/**
 * One fixed full-viewport canvas that draws every virtual cursor and
 * wireframe, plus the "Skip animation" button. Mount it once per page.
 */
const CursorCanvasOverlay = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const { t } = useTranslation("canvas");

  useIsoLayoutEffect(() => {
    const root = document.documentElement;
    const engine = getCursorEngine();
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    // The head script gives up if hydration is slow, to avoid hiding content
    // that people may already be reading.
    const expired = root.dataset.animFallback === "expired";

    if (reduce || expired) {
      root.removeAttribute(ANIM_READY);
      engine.disable();
      return undefined;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      root.removeAttribute(ANIM_READY);
      return undefined;
    }

    root.setAttribute(ANIM_READY, "true");
    root.setAttribute("data-anim-engine", "live");

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    // Read the theme's colors for what the engine paints on the canvas.
    const readPalette = (): SketchPalette => {
      const css = window.getComputedStyle(canvas);
      const v = (name: string) => css.getPropertyValue(name).trim();
      return {
        ink: v("--color-ink"),
        crease: v("--crease"),
        fill: v("--color-frame"),
        side: v("--color-side"),
        accent: v("--color-select"),
        accentSide: v("--color-accent-side"),
        card: v("--color-frame"),
        border: v("--hairline-strong"),
        label: v("--color-ink-muted"),
      };
    };
    engine.setPalette(readPalette());
    const offTheme = onCanvasTheme(() => engine.setPalette(readPalette()));

    const size = fit();
    engine.enable(getViewportProfile(size.w), size.w, size.h);

    let frame = 0;
    const loop = () => {
      // Same clock the engine schedules with (rAF timestamps can lag it).
      const now = performance.now();
      engine.step(now);
      engine.render(ctx, now);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onResize = () => {
      const s = fit();
      engine.resize(s.w, s.h, getViewportProfile(s.w));
    };
    const onPointerMove = (e: PointerEvent) =>
      engine.setPointer(e.clientX, e.clientY, true);
    const onPointerLeave = () => engine.setPointer(0, 0, false);
    const onPointerUp = (e: PointerEvent) => {
      // A finger that lifts should stop parting the swarm.
      if (e.pointerType !== "mouse") onPointerLeave();
    };
    const onPointerDown = (e: PointerEvent) => engine.handlePointerDown(e);
    const onClick = (e: MouseEvent) => engine.handleClick(e);

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerLeave);
    root.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("click", onClick, true);
    const unsubscribe = engine.subscribe(() => setRunning(engine.isRunning));

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerLeave);
      root.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("click", onClick, true);
      unsubscribe();
      offTheme();
      engine.disable();
      root.removeAttribute(ANIM_READY);
      root.removeAttribute("data-anim-engine");
    };
  }, []);

  return (
    <>
      <chakra.canvas
        ref={canvasRef}
        aria-hidden="true"
        position="fixed"
        inset={0}
        width="100vw"
        height="100vh"
        pointerEvents="none"
        zIndex={50}
      />
      {running && (
        <button
          type="button"
          onClick={() => getCursorEngine().skipAll()}
          className="fixed right-4 bottom-20 z-[56] rounded-md bg-frame/85 px-2.5 py-1.5 font-[inherit] text-[12px] text-ink shadow-[0_0_0_1px_var(--hairline)] backdrop-blur-sm transition-opacity hover:bg-frame sm:bottom-4"
        >
          {t("skip")}
        </button>
      )}
    </>
  );
};

export default CursorCanvasOverlay;
