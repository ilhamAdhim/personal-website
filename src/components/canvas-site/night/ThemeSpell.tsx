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

import Clawd from "./Clawd";
import SkyShow from "./SkyShow";

/** Other parts of the site (the ⌘K menu) can ask for the spell. */
export const CAST_THEME_EVENT = "canvas:cast-theme";

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

const SPARKS = 9;

/**
 * The theme toggle: a small Clawd in the top bar. Pressing it brings out a
 * big Clawd who shakes a wand; sparks fly, the new theme spreads from the
 * wand tip as a circle across the whole page, and a moon (or sun) rises
 * while hairline birds fly over.
 */
const ThemeSpell = () => {
  const { t } = useTranslation("canvas");
  const theme = useCanvasTheme();
  const [casting, setCasting] = useState(false);
  const [sky, setSky] = useState<CanvasTheme | null>(null);
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const clawdRef = useRef<SVGSVGElement>(null);
  const busy = useRef(false);

  useEffect(() => setMounted(true), []);

  const swap = useCallback(
    async (next: CanvasTheme, at: { x: number; y: number }) => {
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
    },
    []
  );

  const cast = useCallback(() => {
    if (busy.current) return;
    const next: CanvasTheme = getCanvasTheme() === "night" ? "day" : "night";
    if (prefersReducedMotion()) {
      applyCanvasTheme(next);
      return;
    }
    busy.current = true;
    setCasting(true);
    // Wait a frame for the big Clawd to mount.
    requestAnimationFrame(() => {
      const stage = stageRef.current;
      const svg = clawdRef.current;
      const button = buttonRef.current;
      if (!stage || !svg || !button) {
        applyCanvasTheme(next);
        busy.current = false;
        setCasting(false);
        return;
      }
      const { gsap } = getGsap();
      const from = button.getBoundingClientRect();
      const wand = svg.querySelector("[data-wand]");
      const tip = svg.querySelector("[data-wand-tip]");
      const sparks = stage.querySelectorAll<HTMLElement>("[data-spark]");

      const home = svg.getBoundingClientRect();
      const tl = gsap.timeline();
      // Clawd hops out of the top-bar button.
      tl.fromTo(
        svg,
        {
          x: from.left + from.width / 2 - (home.left + home.width / 2),
          y: from.top + from.height / 2 - (home.top + home.height / 2),
          scale: 0.17,
          transformOrigin: "50% 50%",
        },
        { x: 0, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.8)" }
      );
      // Shake the wand.
      tl.to(wand, {
        rotate: -32,
        transformOrigin: "30px 10px",
        duration: 0.12,
        ease: "power2.out",
      });
      tl.to(wand, {
        rotate: 26,
        duration: 0.14,
        repeat: 4,
        yoyo: true,
        ease: "sine.inOut",
      });
      tl.add(() => {
        // Sparks burst from the tip, then the page swaps from that point.
        const r = tip?.getBoundingClientRect();
        const at = r
          ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
          : { x: window.innerWidth - 120, y: 140 };
        sparks.forEach((spark, i) => {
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
        swap(next, at).then(() => {
          setSky(next);
          gsap.to(svg, {
            scale: 0.2,
            opacity: 0,
            y: -40,
            duration: 0.4,
            ease: "back.in(1.6)",
            onComplete: () => {
              setCasting(false);
              busy.current = false;
            },
          });
        });
      });
    });
  }, [swap]);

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
        <Clawd size={30} />
        {/* Badge: the mode you're in now. */}
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1 flex h-[17px] w-[17px] items-center justify-center rounded-full bg-frame text-ink shadow-[0_0_0_1px_var(--hairline-strong)]"
        >
          {theme === "night" ? (
            <Moon size={11} strokeWidth={2.2} />
          ) : (
            <Sun size={11} strokeWidth={2.2} />
          )}
        </span>
      </button>
      {mounted &&
        casting &&
        createPortal(
          <div
            ref={stageRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[60]"
            style={{ viewTransitionName: "clawd-spell" } as CSSProperties}
          >
            <div className="absolute top-16 right-8">
              <Clawd
                ref={clawdRef}
                size={150}
                wand
                className="overflow-visible"
              />
            </div>
            {Array.from({ length: SPARKS }, (_, i) => (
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
