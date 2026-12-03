import { useTranslation } from "next-i18next";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import { getGsap, prefersReducedMotion } from "lib/motion/gsap";
import { cn } from "lib/utils";

import {
  BetweenVignette,
  BudgetVignette,
  MotionVignette,
  PixelVignette,
  StackVignette,
  TouchVignette,
} from "./about/Vignettes";
import Frame from "./Frame";

interface Point {
  text: string;
  tag: string;
}

/** The paragraph's six claims, in order, each with its illustration. */
const VIGNETTES: ReactNode[] = [
  <TouchVignette key="touch" />,
  <PixelVignette key="pixel" />,
  <MotionVignette key="motion" />,
  <BudgetVignette key="budget" />,
  <StackVignette key="stack" names={["React", "Next.js", "TypeScript"]} />,
  <BetweenVignette key="between" me="Ilham" />,
];

/** Point on the ease-out curve drawn in the motion vignette. */
function curveAt(u: number) {
  const p0 = [40, 240];
  const p1 = [75, 80];
  const p2 = [98, 80];
  const p3 = [200, 80];
  const m = 1 - u;
  const at = (i: number) =>
    m * m * m * p0[i] +
    3 * m * m * u * p1[i] +
    3 * m * u * u * p2[i] +
    u * u * u * p3[i];
  return { x: at(0), y: at(1) };
}

/** Adds one vignette's scrubbed animation to the timeline at `at`. */
function animateVignette(
  tl: gsap.core.Timeline,
  root: Element,
  index: number,
  at: number
) {
  const { gsap } = getGsap();
  const q = (sel: string) => root.querySelectorAll(`[data-v="${sel}"]`);
  const one = (sel: string) => root.querySelector(`[data-v="${sel}"]`);

  switch (index) {
    case 0: // touch: tap, ripple, the button confirms
      tl.fromTo(
        one("touch-cursor"),
        { attr: { transform: "translate(320 270)" } },
        { attr: { transform: "translate(206 228)" }, duration: 0.35 },
        at + 0.1
      )
        .fromTo(
          one("touch-ripple"),
          { attr: { r: 12 }, opacity: 0.9 },
          { attr: { r: 46 }, opacity: 0, duration: 0.25 },
          at + 0.48
        )
        .to(one("touch-label"), { opacity: 0, duration: 0.08 }, at + 0.5)
        .to(one("touch-check"), { opacity: 1, duration: 0.1 }, at + 0.55);
      break;
    case 1: // pixel: nudge the box onto the grid, then measure
      tl.fromTo(
        one("pixel-cursor"),
        { attr: { transform: "translate(300 220)" } },
        { attr: { transform: "translate(146 150)" }, duration: 0.3 },
        at + 0.05
      )
        .fromTo(
          one("pixel-box"),
          { attr: { transform: "translate(6 0)" } },
          { attr: { transform: "translate(0 0)" }, duration: 0.25 },
          at + 0.38
        )
        .fromTo(
          one("pixel-rect"),
          { stroke: "#E5484D" },
          { stroke: "var(--color-select)", duration: 0.1 },
          at + 0.6
        )
        .to(one("pixel-redline"), { opacity: 1, duration: 0.12 }, at + 0.66);
      break;
    case 2: {
      // motion: the dot rides the curve and the knob moves by the same amount
      const state = { u: 0 };
      const dot = one("motion-dot");
      const knob = one("motion-knob");
      const track = one("motion-track");
      tl.fromTo(
        one("motion-curve"),
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 0.6 },
        at + 0.1
      ).to(
        state,
        {
          u: 1,
          duration: 0.6,
          onUpdate: () => {
            const p = curveAt(state.u);
            const progress = (240 - p.y) / 160;
            gsap.set(dot, { attr: { cx: p.x, cy: p.y } });
            gsap.set(knob, { attr: { cx: 264 + 68 * progress } });
            gsap.set(track, {
              fill:
                progress > 0.98 ? "var(--color-select)" : "var(--color-panel)",
            });
          },
        },
        at + 0.1
      );
      break;
    }
    case 3: // budget: fill up, stop under the line, tick
      q("budget-bar").forEach((bar, i) => {
        const w = Number((bar as SVGRectElement).dataset.w ?? 0.5) * 250;
        tl.fromTo(
          bar,
          { attr: { width: 0 } },
          { attr: { width: w }, duration: 0.35 },
          at + 0.1 + i * 0.1
        );
      });
      tl.to(
        q("budget-check"),
        { opacity: 1, duration: 0.1, stagger: 0.05 },
        at + 0.62
      );
      break;
    case 4: // stack: the keys drop in
      tl.fromTo(
        q("stack-key"),
        { y: -70, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.25,
          stagger: 0.12,
          ease: "back.out(1.6)",
        },
        at + 0.1
      );
      break;
    default: // between: I hold the divider and nudge it both ways
      tl.fromTo(
        one("between-divider"),
        { attr: { transform: "translate(-40 0)" } },
        {
          attr: { transform: "translate(36 0)" },
          duration: 0.4,
          ease: "sine.inOut",
        },
        at + 0.1
      ).to(
        one("between-divider"),
        {
          attr: { transform: "translate(0 0)" },
          duration: 0.3,
          ease: "sine.inOut",
        },
        at + 0.5
      );
  }
}

/**
 * Pinned while you scroll: each sentence of the paragraph lights up in turn,
 * and the stage beside it shows that claim as a small working illustration.
 * With reduced motion, everything is shown at once as a static grid.
 */
const AboutSection = () => {
  const { t } = useTranslation("canvas");
  const raw = t("about.points", { returnObjects: true });
  const points = (Array.isArray(raw) ? raw : []) as Point[];
  const [staticMode, setStaticMode] = useState(false);
  const [active, setActive] = useState(0);

  const frameRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setStaticMode(true);
      return undefined;
    }
    const { gsap, SplitText } = getGsap();
    const ctx = gsap.context(() => {
      const segments = Array.from(
        bodyRef.current?.querySelectorAll<HTMLElement>("[data-seg]") ?? []
      );
      const slides = Array.from(
        stageRef.current?.querySelectorAll<HTMLElement>("[data-vig]") ?? []
      );
      const n = segments.length;
      if (!n) return;

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: frameRef.current,
          start: "top top+=72",
          end: `+=${n * 60}%`,
          scrub: 0.5,
          pin: true,
          // The page column is a flex container, where GSAP defaults this off.
          pinSpacing: true,
          onUpdate: (self) =>
            setActive(Math.min(n - 1, Math.floor(self.progress * n))),
        },
      });

      gsap.set(slides, { opacity: 0 });
      gsap.set(slides[0], { opacity: 1 });
      segments.forEach((seg, i) => {
        const { words } = new SplitText(seg, { type: "words" });
        tl.fromTo(
          words,
          { opacity: 0.14 },
          { opacity: 1, duration: 0.5, stagger: 0.5 / words.length },
          i
        );
        if (i > 0) {
          tl.to(slides[i - 1], { opacity: 0, duration: 0.12 }, i);
          tl.to(slides[i], { opacity: 1, duration: 0.12 }, i);
        }
        if (slides[i]) animateVignette(tl, slides[i], i, i);
      });
      // A beat at the end so the last illustration can be seen.
      tl.to({}, { duration: 0.3 });
    }, frameRef);
    return () => ctx.revert();
  }, [points.length]);

  return (
    <Frame ref={frameRef} id="about" name={t("about.frame")}>
      <BuildStageSection className="flex min-h-[calc(100svh-12rem)] flex-col gap-6 px-4 py-5 sm:grid sm:min-h-[calc(100svh-8rem)] sm:grid-cols-1 sm:gap-10 sm:p-10 lg:grid-cols-12 lg:items-center lg:p-14">
        <div className="lg:col-span-6">
          <BuildPrimitive mode="typewriter">
            <h2 className="mb-3 w-fit text-[clamp(1.1rem,1.4vw,1.25rem)] font-medium text-ink-muted sm:mb-6">
              {t("about.heading")}
            </h2>
          </BuildPrimitive>
          <p
            ref={bodyRef}
            className="text-[1.08rem] leading-[1.3] font-semibold tracking-[-0.015em] sm:text-[clamp(1.3rem,2.15vw,2rem)] sm:leading-[1.22] sm:tracking-[-0.02em]"
          >
            {points.map((point) => (
              <span key={point.tag} data-seg="">
                {point.text}{" "}
              </span>
            ))}
          </p>
          {!staticMode && (
            <ol className="mt-8 hidden flex-wrap gap-x-4 gap-y-1.5 text-[13px] sm:flex">
              {points.map((point, i) => (
                <li
                  key={point.tag}
                  className={cn(
                    "transition-colors",
                    i === active
                      ? "font-semibold text-select"
                      : "text-ink-muted"
                  )}
                >
                  {point.tag}
                </li>
              ))}
            </ol>
          )}
        </div>

        <BuildPrimitive mode="wireframe" delay={200}>
          <div className="flex flex-1 flex-col lg:col-span-6">
            {staticMode ? (
              <ul className="grid grid-cols-2 gap-4">
                {VIGNETTES.map((v, i) => (
                  <li
                    key={points[i]?.tag ?? i}
                    className="rounded-lg bg-canvas/60 p-2 shadow-[0_0_0_1px_var(--hairline)]"
                  >
                    <div className="aspect-[4/3]">{v}</div>
                    <p className="px-1 pb-1 text-[12px] text-ink-muted">
                      {points[i]?.tag}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div
                ref={stageRef}
                className="relative min-h-[150px] flex-1 overflow-hidden rounded-xl bg-canvas/60 shadow-[0_0_0_1px_var(--hairline)] sm:aspect-[4/3] sm:min-h-0 sm:flex-none"
              >
                {VIGNETTES.map((v, i) => (
                  <div
                    key={points[i]?.tag ?? i}
                    data-vig=""
                    className="absolute inset-0 p-2 sm:p-4"
                  >
                    {v}
                  </div>
                ))}
              </div>
            )}
          </div>
        </BuildPrimitive>
      </BuildStageSection>
    </Frame>
  );
};

export default AboutSection;
