import { useEffect, useRef } from "react";

import { getGsap } from "lib/motion/gsap";
import type { CanvasTheme } from "lib/theme/canvasTheme";

/** Gull silhouette: two wing arcs meeting at the body. */
const BIRD = "M-18 0 Q-9 -11 0 0 Q9 -11 18 0";
const FLOCK = [
  { x: 0, y: 0, s: 1 },
  { x: -56, y: -26, s: 0.85 },
  { x: -56, y: 30, s: 0.9 },
  { x: -110, y: -50, s: 0.75 },
  { x: -108, y: 56, s: 0.8 },
  { x: -164, y: -72, s: 0.65 },
  { x: -160, y: 80, s: 0.7 },
];

const RAYS = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

/**
 * The flourish after a theme swap: a hairline moon (night) or sun (day)
 * rises in the top right while a flock of hairline birds crosses the page.
 * Fixed to the viewport, so it plays over whatever page is open.
 */
const SkyShow = ({
  theme,
  onDone,
}: {
  theme: CanvasTheme;
  onDone: () => void;
}) => {
  const root = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = root.current;
    if (!svg) return undefined;
    const { gsap } = getGsap();
    const w = window.innerWidth;
    const h = window.innerHeight;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: onDone });

      // The moon or sun rises, then fades away.
      tl.fromTo(
        "[data-orb]",
        { y: 90, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.4, ease: "power3.out" },
        0
      );
      tl.fromTo(
        "[data-orb-draw]",
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          duration: 1.2,
          ease: "power2.inOut",
          stagger: 0.05,
        },
        0.1
      );
      if (theme === "day") {
        tl.to(
          "[data-rays]",
          { rotate: 40, transformOrigin: "50% 50%", duration: 6, ease: "none" },
          0
        );
      } else {
        tl.fromTo(
          "[data-star]",
          { scale: 0, transformOrigin: "50% 50%" },
          {
            scale: 1,
            duration: 0.5,
            stagger: { each: 0.12, repeat: 3, yoyo: true },
            ease: "back.out(3)",
          },
          0.6
        );
      }
      tl.to(
        "[data-orb]",
        { opacity: 0, y: -20, duration: 0.9, ease: "power2.in" },
        5.4
      );

      // The flock crosses from left to right on a gentle swell.
      const flock = svg.querySelector<SVGGElement>("[data-flock]");
      if (flock) {
        const flight = { p: 0 };
        gsap.set(flock, { x: -160, y: h * 0.32 });
        tl.to(
          flight,
          {
            p: 1,
            duration: 5.6,
            ease: "none",
            onUpdate: () =>
              gsap.set(flock, {
                x: -160 + flight.p * (w + 340),
                y: h * 0.32 - Math.sin(flight.p * Math.PI) * h * 0.12,
              }),
          },
          0.3
        );
      }
      svg.querySelectorAll<SVGPathElement>("[data-wing]").forEach((wing, i) => {
        gsap.to(wing, {
          scaleY: -0.35,
          // Flap about the wing line (the bottom of the arc).
          transformOrigin: "50% 100%",
          duration: 0.32 + (i % 3) * 0.04,
          repeat: 19,
          yoyo: true,
          ease: "sine.inOut",
          delay: i * 0.05,
        });
      });
    }, svg);
    return () => ctx.revert();
  }, [theme, onDone]);

  const orbX = Math.max(
    160,
    (typeof window !== "undefined" ? window.innerWidth : 1200) - 170
  );

  return (
    <svg
      ref={root}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[58] h-full w-full overflow-visible"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ stroke: "var(--color-ink)" }}
    >
      <g transform={`translate(${orbX} 190)`}>
        <g data-orb="" style={{ opacity: 0 }}>
          {theme === "night" ? (
            <>
              <circle
                r={54}
                style={{ stroke: "var(--color-select)", opacity: 0.35 }}
                strokeDasharray="2 6"
                strokeWidth={1}
              />
              <path
                data-orb-draw=""
                pathLength={1}
                strokeDasharray="1 1"
                strokeWidth={1.4}
                d="M14 -36 A38 38 0 1 0 14 36 A30 30 0 1 1 14 -36 Z"
              />
              {[
                [-120, -40, 5],
                [-70, 60, 4],
                [70, -70, 4.5],
                [-150, 30, 3.5],
              ].map(([x, y, r]) => (
                <path
                  key={`${x}:${y}`}
                  data-star=""
                  strokeWidth={1.2}
                  d={`M${x} ${y - r * 2} L${x} ${y + r * 2} M${x - r * 2} ${y} L${x + r * 2} ${y}`}
                />
              ))}
            </>
          ) : (
            <>
              <circle
                data-orb-draw=""
                r={30}
                pathLength={1}
                strokeDasharray="1 1"
                strokeWidth={1.4}
              />
              <g data-rays="">
                {RAYS.map((a) => (
                  <line
                    key={a}
                    strokeWidth={1.2}
                    x1={Math.cos(a) * 40}
                    y1={Math.sin(a) * 40}
                    x2={Math.cos(a) * 52}
                    y2={Math.sin(a) * 52}
                  />
                ))}
              </g>
            </>
          )}
        </g>
      </g>
      <g data-flock="">
        {FLOCK.map((b) => (
          <g
            key={`${b.x}:${b.y}`}
            transform={`translate(${b.x} ${b.y}) scale(${b.s})`}
          >
            <path data-wing="" d={BIRD} strokeWidth={1.6} />
          </g>
        ))}
      </g>
    </svg>
  );
};

export default SkyShow;
