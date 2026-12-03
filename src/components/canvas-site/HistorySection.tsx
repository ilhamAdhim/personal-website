import { useTranslation } from "next-i18next";
import { useEffect, useRef } from "react";

import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import { getGsap, prefersReducedMotion } from "lib/motion/gsap";

import Frame from "./Frame";

/** A stable, git-looking short hash for an entry. */
function shortHash(seed: string) {
  let h = 7;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) % 0xfffffff;
  }
  return h.toString(16).padStart(7, "0").slice(0, 7);
}

/**
 * Work history as a commit log, newest first. The branch line draws itself
 * as you scroll and each commit lights up when the line reaches it.
 */
export interface HistoryJob {
  id?: string;
  pointTitle: string;
  subDesc: string;
  description: { id?: string; job: string }[];
}

interface HistorySectionProps {
  jobs: HistoryJob[];
  heading?: string;
}

const HistorySection = ({ jobs, heading }: HistorySectionProps) => {
  const { t } = useTranslation("canvas");
  const frameRef = useRef<HTMLElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      gsap.fromTo(
        lineRef.current,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-log]",
            start: "top 70%",
            end: "bottom 60%",
            scrub: 0.4,
          },
        }
      );
      gsap.utils.toArray<HTMLElement>("[data-commit]").forEach((commit) => {
        gsap.fromTo(
          commit,
          { opacity: 0.25 },
          {
            opacity: 1,
            duration: 0.4,
            scrollTrigger: {
              trigger: commit,
              start: "top 62%",
              toggleActions: "play none none reverse",
            },
          }
        );
        gsap.fromTo(
          commit.querySelector("[data-dot]"),
          { scale: 0.4, backgroundColor: "#E6E7EA" },
          {
            scale: 1,
            backgroundColor: "#0D99FF",
            duration: 0.35,
            ease: "back.out(3)",
            scrollTrigger: {
              trigger: commit,
              start: "top 62%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });
    }, frameRef);
    return () => ctx.revert();
  }, []);

  return (
    <Frame ref={frameRef} id="history" name={t("history.frame")}>
      <div className="grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:p-14">
        <div className="lg:col-span-4">
          <BuildStageSection className="lg:sticky lg:top-28">
            <BuildPrimitive mode="typewriter">
              <h2 className="text-[clamp(2rem,4.4vw,3.75rem)] leading-none font-extrabold tracking-[-0.03em]">
                {heading ?? t("history.heading")}
              </h2>
            </BuildPrimitive>
            <BuildPrimitive mode="typewriter" delay={350}>
              <p className="mt-4 w-fit font-code text-[12px] text-ink-muted">
                git log --oneline {t("history.branch")}
              </p>
            </BuildPrimitive>
          </BuildStageSection>
        </div>
        <ol data-log="" className="relative lg:col-span-8">
          <span
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-[7px] w-[2px] bg-ink/10"
          />
          <span
            ref={lineRef}
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-[7px] w-[2px] origin-top bg-select"
          />
          {jobs.map((job, index) => (
            <li
              key={job.id ?? `${job.subDesc}-${index}`}
              data-commit=""
              className="relative grid grid-cols-[16px_1fr] gap-x-5 pb-12 last:pb-0"
            >
              <span
                data-dot=""
                aria-hidden="true"
                className="relative z-10 mt-1.5 h-4 w-4 rounded-full bg-select ring-4 ring-frame"
              />
              {/* Each commit has its own stage, so a cursor types it as it arrives. */}
              <BuildStageSection>
                <p className="font-code text-[12px] text-ink-muted">
                  {shortHash(job.subDesc + job.pointTitle)}
                </p>
                <BuildPrimitive mode="typewriter">
                  <h3 className="mt-1 w-fit text-[clamp(1.25rem,2vw,1.6rem)] font-bold tracking-[-0.015em]">
                    {job.pointTitle.trim()}
                  </h3>
                </BuildPrimitive>
                <BuildPrimitive mode="fade-snap" delay={300}>
                  <p className="mt-0.5 w-fit text-[15px] text-ink-muted">
                    {job.subDesc.trim()}
                  </p>
                </BuildPrimitive>
                <ul className="mt-3 flex max-w-[62ch] flex-col gap-1.5 text-[15px] leading-[1.5]">
                  {job.description.map((d) => (
                    <li key={d.id ?? d.job} className="flex gap-2">
                      <span aria-hidden="true" className="text-select">
                        +
                      </span>
                      {d.job}
                    </li>
                  ))}
                </ul>
              </BuildStageSection>
            </li>
          ))}
        </ol>
      </div>
    </Frame>
  );
};

export default HistorySection;
