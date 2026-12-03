import { Button, chakra } from "@chakra-ui/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { getCursorEngine } from "lib/self-build/cursorEngine";
import type { ViewportProfile } from "lib/self-build/types";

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
        <Button
          position="fixed"
          bottom={4}
          right={4}
          zIndex={51}
          size="xs"
          variant="outline"
          bg="whiteAlpha.800"
          _dark={{ bg: "blackAlpha.600" }}
          backdropFilter="blur(6px)"
          opacity={0.75}
          _hover={{ opacity: 1 }}
          onClick={() => getCursorEngine().skipAll()}
        >
          Skip animation
        </Button>
      )}
    </>
  );
};

export default CursorCanvasOverlay;
