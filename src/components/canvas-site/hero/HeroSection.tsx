import { ArrowDown } from "lucide-react";
import { useTranslation } from "next-i18next";
import { useEffect, useRef } from "react";

import Frame from "../Frame";
import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import { getGsap, prefersReducedMotion } from "lib/motion/gsap";
import { scrollToTarget } from "lib/motion/useSmoothScroll";

import HairlineFigure from "./HairlineFigure";
import type { FigureProgress } from "./HairlineFigure";

const HeroSection = () => {
  const { t } = useTranslation("canvas");
  const frameRef = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const progress = useRef<FigureProgress>({ collapse: 0 });

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      // Scrolling "ships" the page: the exploded layers collapse into one
      // flat page while the name condenses on Bricolage's width axis.
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: frameRef.current,
          start: "top top+=72",
          end: "+=75%",
          scrub: 0.6,
          pin: true,
          pinSpacing: true,
        },
      });
      tl.to(progress.current, { collapse: 1, ease: "none" }, 0);
      tl.fromTo(
        nameRef.current,
        { fontVariationSettings: "'wdth' 100" },
        { fontVariationSettings: "'wdth' 75", ease: "none" },
        0
      );
    }, frameRef);
    return () => ctx.revert();
  }, []);

  return (
    <Frame
      ref={frameRef}
      id="home"
      name={t("hero.frame")}
      bodyClassName="overflow-hidden"
    >
      <BuildStageSection budgetMs={1500}>
        <div className="grid grid-cols-1 lg:min-h-[calc(100svh-8rem)] lg:grid-cols-12">
          <div className="flex flex-col justify-end gap-8 p-6 sm:p-10 lg:col-span-7 lg:p-14">
            <BuildPrimitive mode="typewriter">
              <h1
                ref={nameRef}
                className="text-[clamp(3.75rem,11vw,9.75rem)] leading-[0.86] font-extrabold tracking-[-0.035em]"
                style={{ fontVariationSettings: "'wdth' 100" }}
              >
                Ilham
                <br />
                Adhim
              </h1>
            </BuildPrimitive>
            <BuildPrimitive mode="wireframe" delay={300}>
              <p className="max-w-[46ch] text-[clamp(1.05rem,1.6vw,1.3rem)] leading-[1.5] text-ink-muted">
                {t("hero.role")}
              </p>
            </BuildPrimitive>
            <div className="flex flex-wrap gap-3">
              <BuildPrimitive mode="paint-fill" delay={650}>
                <button
                  type="button"
                  onClick={() => scrollToTarget("#work")}
                  className="cursor-pointer h-12 rounded-lg bg-ink px-5 text-[15px] font-medium text-frame transition-transform hover:-translate-y-0.5"
                >
                  {t("hero.primary")}
                </button>
              </BuildPrimitive>
              <BuildPrimitive mode="paint-fill" delay={800}>
                <button
                  type="button"
                  onClick={() => scrollToTarget("#contact")}
                  className="cursor-pointer h-12 rounded-lg px-5 text-[15px] font-medium text-ink shadow-[inset_0_0_0_1.5px_var(--color-ink)] transition-transform hover:-translate-y-0.5"
                >
                  {t("hero.secondary")}
                </button>
              </BuildPrimitive>
            </div>
            <p className="flex items-center gap-2 text-[13px] text-ink-muted">
              <ArrowDown size={14} aria-hidden="true" />
              {t("hero.scroll")}
            </p>
          </div>
          <div className="relative h-[340px] sm:h-[440px] lg:col-span-5 lg:h-auto">
            <HairlineFigure progress={progress} />
          </div>
        </div>
      </BuildStageSection>
    </Frame>
  );
};

export default HeroSection;
