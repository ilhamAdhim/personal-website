import { Box, chakra } from "@chakra-ui/react";
import { useEffect, useRef } from "react";

import { getCursorEngine } from "lib/self-build/cursorEngine";
import { sampleText } from "lib/self-build/pixelSampler";

import { getViewportProfile } from "./CursorCanvasOverlay";

export interface SwarmFinaleCanvasProps {
  /** The word the cursor swarm spells. It is also the section's real <h2>. */
  word?: string;
}

/**
 * The finale: a real heading (readable without JS and by crawlers) whose
 * shape is sampled into points. When it scrolls into view, the engine sends
 * hundreds of cursors to those points. The cursors themselves are drawn on
 * the shared overlay canvas; this component only supplies the targets.
 */
const SwarmFinaleCanvas = ({
  word = "LET'S BUILD",
}: SwarmFinaleCanvasProps) => {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const engine = getCursorEngine();
    let started = false;
    let cancelled = false;
    let resizeTimer = 0;

    const sample = () => {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      const profile = getViewportProfile(window.innerWidth);
      return sampleText({
        text: word,
        width: rect.width,
        height: rect.height,
        fontFamily: style.fontFamily,
        fontWeight: style.fontWeight,
        fontSize: parseFloat(style.fontSize),
        step: profile.sampleStep,
        min: profile.swarmMin,
        max: profile.swarmMax,
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        // Sample with the real web font, not a fallback.
        document.fonts.ready.then(() => {
          if (cancelled || !engine.isEnabled) return;
          started = true;
          engine.startSwarm({ el, points: sample() });
        });
      },
      { threshold: 0.35 }
    );
    observer.observe(el);

    let { width: lastWidth } = el.getBoundingClientRect();
    const resizeObserver = new ResizeObserver(() => {
      const { width } = el.getBoundingClientRect();
      if (Math.abs(width - lastWidth) < 1) return;
      lastWidth = width;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (started && engine.isEnabled) engine.updateSwarmPoints(sample());
      }, 150);
    });
    resizeObserver.observe(el);

    return () => {
      cancelled = true;
      engine.stopSwarm(el);
      observer.disconnect();
      resizeObserver.disconnect();
      window.clearTimeout(resizeTimer);
    };
  }, [word]);

  return (
    <Box position="relative" width="full">
      <chakra.h2
        ref={ref}
        data-swarm-word=""
        height={["140px", "220px", "260px"]}
        lineHeight={["140px", "220px", "260px"]}
        fontSize={["clamp(2.25rem, 13vw, 4rem)", "clamp(3rem, 11vw, 9rem)"]}
        fontWeight="900"
        textAlign="center"
        whiteSpace="nowrap"
        overflow="hidden"
        bgGradient="linear(to-r, #0ea5e9, #2563eb, #7c3aed)"
        bgClip="text"
        color="transparent"
      >
        {word}
      </chakra.h2>
    </Box>
  );
};

export default SwarmFinaleCanvas;
