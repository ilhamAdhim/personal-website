import { Moon, Sun } from "lucide-react";
import { useTranslation } from "next-i18next";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";

import { getGsap, prefersReducedMotion } from "lib/motion/gsap";
import {
  applyCanvasTheme,
  getCanvasTheme,
  useCanvasTheme,
} from "lib/theme/canvasTheme";
import type { CanvasTheme } from "lib/theme/canvasTheme";

import Owl, { OWL_WAND_PIVOT } from "./Owl";
import Rooster, { ROOSTER_FEET } from "./Rooster";
import SkyShow from "./SkyShow";

/** Other parts of the site (the ⌘K menu) can ask for the spell. */
export const CAST_THEME_EVENT = "canvas:cast-theme";

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

type Gsap = ReturnType<typeof getGsap>["gsap"];
type Point = { x: number; y: number };

const SPARKS = 9;
const RINGS = 3;

const centre = (el: Element | null | undefined, fallback: Point): Point => {
  if (!el) return fallback;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/**
 * The theme toggle. The top bar shows the bird you'd call, with a badge for
 * the hour it brings: the rooster (sun) at night, the owl (moon) by day.
 * Pressing it calls that bird out.
 * The owl waves a wand and night spreads from its tip; the rooster crows
 * and day spreads from its beak. Then a moon (or sun) rises while hairline
 * birds fly over.
 */
const ThemeSpell = () => {
  const { t } = useTranslation("canvas");
  const theme = useCanvasTheme();
  /** The theme being cast, while the big bird is on stage. */
  const [spell, setSpell] = useState<CanvasTheme | null>(null);
  const [sky, setSky] = useState<CanvasTheme | null>(null);
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const birdRef = useRef<SVGSVGElement>(null);
  const busy = useRef(false);

  useEffect(() => setMounted(true), []);

  // Idle life for the bird in the button: the owl blinks, the rooster pecks.
  useEffect(() => {
    const button = buttonRef.current;
    if (!button || !mounted || prefersReducedMotion()) return undefined;
    const { gsap } = getGsap();
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 3.2, delay: 1.5 });
    if (theme === "day") {
      const eyes = button.querySelector("[data-eyes]");
      tl.to(eyes, {
        scaleY: 0.12,
        transformOrigin: "50% 50%",
        duration: 0.08,
        yoyo: true,
        repeat: 1,
      });
    } else {
      const body = button.querySelector("[data-body]");
      tl.to(body, {
        rotate: -18,
        svgOrigin: ROOSTER_FEET,
        duration: 0.12,
        ease: "power2.in",
        yoyo: true,
        repeat: 3,
      });
    }
    return () => {
      tl.kill();
    };
  }, [theme, mounted]);

  const swap = useCallback(async (next: CanvasTheme, at: Point) => {
    const doc = document as ViewTransitionDoc;
    if (!doc.startViewTransition || prefersReducedMotion()) {
      applyCanvasTheme(next);
      return;
    }
    const transition = doc.startViewTransition(() => applyCanvasTheme(next));
    await transition.ready;
    const radius = Math.hypot(
      Math.max(at.x, window.innerWidth - at.x),
      Math.max(at.y, window.innerHeight - at.y)
    );
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${at.x}px ${at.y}px)`,
          `circle(${radius}px at ${at.x}px ${at.y}px)`,
        ],
      },
      {
        duration: 1000,
        easing: "cubic-bezier(0.65, 0, 0.2, 1)",
        pseudoElement: "::view-transition-new(root)",
      }
    );
    await transition.finished;
  }, []);

  /** Swap the theme from `at`, then send the bird off stage. */
  const finish = useCallback(
    (gsap: Gsap, svg: SVGSVGElement, next: CanvasTheme, at: Point) => {
      swap(next, at).then(() => {
        setSky(next);
        gsap.to(svg, {
          scale: 0.2,
          opacity: 0,
          y: -40,
          duration: 0.4,
          ease: "back.in(1.6)",
          onComplete: () => {
            setSpell(null);
            busy.current = false;
          },
        });
      });
    },
    [swap]
  );

  /** Night: the owl shakes its wand, sparks fly from the tip. */
  const owlSpell = useCallback(
    (gsap: Gsap, svg: SVGSVGElement, stage: HTMLElement) => {
      const tl = gsap.timeline();
      const wand = svg.querySelector("[data-wand]");
      const eyes = svg.querySelector("[data-eyes]");
      // A slow blink, then the wand goes up.
      tl.to(eyes, {
        scaleY: 0.12,
        transformOrigin: "50% 50%",
        duration: 0.1,
        yoyo: true,
        repeat: 1,
      });
      tl.to(wand, {
        rotate: -40,
        svgOrigin: OWL_WAND_PIVOT,
        duration: 0.14,
        ease: "power2.out",
      });
      tl.to(wand, {
        rotate: 22,
        svgOrigin: OWL_WAND_PIVOT,
        duration: 0.13,
        repeat: 4,
        yoyo: true,
        ease: "sine.inOut",
      });
      tl.add(() => {
        const at = centre(svg.querySelector("[data-wand-tip]"), {
          x: window.innerWidth - 120,
          y: 140,
        });
        stage.querySelectorAll("[data-spark]").forEach((spark, i) => {
          const angle = (i / SPARKS) * Math.PI * 2 + Math.random() * 0.4;
          const dist = 50 + Math.random() * 60;
          gsap.fromTo(
            spark,
            { x: at.x, y: at.y, scale: 0.2, opacity: 1, rotate: 0 },
            {
              x: at.x + Math.cos(angle) * dist,
              y: at.y + Math.sin(angle) * dist,
              scale: 1,
              rotate: 90,
              opacity: 0,
              duration: 0.8,
              ease: "power2.out",
            }
          );
        });
        finish(gsap, svg, "night", at);
      });
    },
    [finish]
  );

  /** Day: the rooster crouches, stretches up and crows; rings ripple out. */
  const roosterSpell = useCallback(
    (gsap: Gsap, svg: SVGSVGElement, stage: HTMLElement) => {
      const tl = gsap.timeline();
      const body = svg.querySelector("[data-body]");
      const low = svg.querySelector("[data-beak-low]");
      tl.to(body, {
        scaleY: 0.86,
        scaleX: 1.06,
        svgOrigin: ROOSTER_FEET,
        duration: 0.22,
        ease: "power2.in",
      });
      tl.to(body, {
        scaleY: 1.08,
        scaleX: 0.96,
        rotate: 12,
        svgOrigin: ROOSTER_FEET,
        duration: 0.2,
        ease: "back.out(2.4)",
      });
      tl.to(low, { opacity: 1, y: 0.6, duration: 0.06 }, "<0.08");
      tl.add(() => {
        const at = centre(svg.querySelector("[data-beak]"), {
          x: window.innerWidth - 160,
          y: 140,
        });
        stage.querySelectorAll("[data-ring]").forEach((ring, i) => {
          gsap.fromTo(
            ring,
            {
              x: at.x,
              y: at.y,
              xPercent: -50,
              yPercent: -50,
              scale: 0.2,
              opacity: 1,
            },
            {
              scale: 9,
              opacity: 0,
              duration: 1,
              delay: i * 0.16,
              ease: "power2.out",
            }
          );
        });
        finish(gsap, svg, "day", at);
      });
      // Hold the crow (with a little shiver), then close the beak.
      tl.to(body, {
        x: 0.25,
        duration: 0.05,
        repeat: 7,
        yoyo: true,
        ease: "none",
      });
      tl.to(low, { opacity: 0, y: 0, duration: 0.06 });
      tl.to(body, {
        scaleY: 1,
        scaleX: 1,
        rotate: 0,
        x: 0,
        svgOrigin: ROOSTER_FEET,
        duration: 0.25,
        ease: "power2.out",
      });
    },
    [finish]
  );

  const cast = useCallback(() => {
    if (busy.current) return;
    const next: CanvasTheme = getCanvasTheme() === "night" ? "day" : "night";
    if (prefersReducedMotion()) {
      applyCanvasTheme(next);
      return;
    }
    busy.current = true;
    setSpell(next);
    // Wait a frame for the big bird to mount.
    requestAnimationFrame(() => {
      const stage = stageRef.current;
      const svg = birdRef.current;
      const button = buttonRef.current;
      if (!stage || !svg || !button) {
        applyCanvasTheme(next);
        busy.current = false;
        setSpell(null);
        return;
      }
      const { gsap } = getGsap();
      const from = button.getBoundingClientRect();
      const home = svg.getBoundingClientRect();
      // The bird hops out of the top-bar button.
      gsap.fromTo(
        svg,
        {
          x: from.left + from.width / 2 - (home.left + home.width / 2),
          y: from.top + from.height / 2 - (home.top + home.height / 2),
          scale: 0.17,
          transformOrigin: "50% 50%",
        },
        {
          x: 0,
          y: 0,
          scale: 1,
          duration: 0.5,
          ease: "back.out(1.8)",
          onComplete: () =>
            next === "night"
              ? owlSpell(gsap, svg, stage)
              : roosterSpell(gsap, svg, stage),
        }
      );
    });
  }, [owlSpell, roosterSpell]);

  useEffect(() => {
    window.addEventListener(CAST_THEME_EVENT, cast);
    return () => window.removeEventListener(CAST_THEME_EVENT, cast);
  }, [cast]);

  const label = theme === "night" ? t("theme.toDay") : t("theme.toNight");

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={cast}
        aria-label={label}
        title={label}
        className="cursor-pointer relative flex h-8 w-10 items-center justify-center rounded hover:bg-ink/[0.08]"
      >
        {/* The bird you'd call, wearing the badge of the hour it brings. */}
        {theme === "night" ? <Rooster size={24} /> : <Owl size={28} />}
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1 flex h-[17px] w-[17px] items-center justify-center rounded-full bg-frame text-ink shadow-[0_0_0_1px_var(--hairline-strong)]"
        >
          {theme === "night" ? (
            <Sun size={11} strokeWidth={2.2} />
          ) : (
            <Moon size={11} strokeWidth={2.2} />
          )}
        </span>
      </button>
      {mounted &&
        spell &&
        createPortal(
          <div
            ref={stageRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[60]"
            style={{ viewTransitionName: "theme-spell" } as CSSProperties}
          >
            <div className="absolute top-16 right-8">
              {spell === "night" ? (
                <Owl ref={birdRef} size={150} wand />
              ) : (
                <Rooster ref={birdRef} size={130} />
              )}
            </div>
            {spell === "night" &&
              Array.from({ length: SPARKS }, (_, i) => (
                <span
                  // eslint-disable-next-line react/no-array-index-key
                  key={i}
                  data-spark=""
                  className="absolute top-0 left-0 block h-3 w-3 opacity-0"
                  style={{
                    background: i % 3 === 0 ? "#FFD54A" : "#0D99FF",
                    clipPath:
                      "polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)",
                  }}
                />
              ))}
            {spell === "day" &&
              Array.from({ length: RINGS }, (_, i) => (
                <span
                  // eslint-disable-next-line react/no-array-index-key
                  key={i}
                  data-ring=""
                  className="absolute top-0 left-0 block h-10 w-10 rounded-full opacity-0"
                  style={{
                    border: `${i === 0 ? 3 : 2}px solid ${
                      i === 1 ? "#E23A2E" : "#FFD54A"
                    }`,
                  }}
                />
              ))}
          </div>,
          document.body
        )}
      {mounted &&
        sky &&
        createPortal(
          <div className="canvas-site">
            <SkyShow theme={sky} onDone={() => setSky(null)} />
          </div>,
          document.body
        )}
    </>
  );
};

export default ThemeSpell;
