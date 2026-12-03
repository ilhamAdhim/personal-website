import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslation } from "next-i18next";
import { useEffect, useRef } from "react";

import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import { getGsap, prefersReducedMotion } from "lib/motion/gsap";
import type { IDataProjectsProps } from "types/ProjectProps";

import Frame from "./Frame";

/** Grey placeholder blocks shown before a project "renders". */
const Skeleton = () => (
  <div
    data-skeleton=""
    aria-hidden="true"
    className="absolute inset-0 grid grid-rows-[auto_1fr] gap-3 bg-panel p-4 shadow-[inset_0_0_0_1.5px_#0D99FF]"
  >
    <div className="flex gap-2">
      <span className="h-3 w-16 rounded-sm bg-ink/10" />
      <span className="ml-auto h-3 w-10 rounded-sm bg-ink/10" />
      <span className="h-3 w-10 rounded-sm bg-ink/10" />
    </div>
    <div className="grid grid-cols-5 gap-3">
      <div className="col-span-3 flex flex-col gap-2 pt-4">
        <span className="h-5 w-4/5 rounded-sm bg-ink/15" />
        <span className="h-5 w-3/5 rounded-sm bg-ink/15" />
        <span className="mt-2 h-2.5 w-full rounded-sm bg-ink/10" />
        <span className="h-2.5 w-4/5 rounded-sm bg-ink/10" />
      </div>
      <div className="col-span-2 rounded-sm bg-[#0D99FF]/15" />
    </div>
  </div>
);

const ProjectPanel = ({
  project,
  visitLabel,
  ongoingLabel,
}: {
  project: IDataProjectsProps;
  visitLabel: string;
  ongoingLabel: string;
}) => (
  <article
    data-panel=""
    className="flex w-full shrink-0 flex-col gap-5 lg:w-[min(760px,58vw)]"
  >
    <div className="relative aspect-[16/10] overflow-hidden rounded-md bg-panel lg:aspect-auto lg:h-[min(46vh,430px)]">
      <div data-shot="" className="absolute inset-0">
        <Image
          src={project.cover}
          alt={`${project.title} screenshot`}
          fill
          sizes="(min-width: 1024px) 820px, 100vw"
          className="object-cover object-top"
        />
      </div>
      <Skeleton />
    </div>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-[52ch]">
        <h3 className="flex items-center gap-3 text-[clamp(1.5rem,2.4vw,2rem)] font-bold tracking-[-0.02em]">
          {project.title}
          {project.inProgress && (
            <span className="rounded-full bg-[#0ACF83]/15 px-2.5 py-0.5 text-[12px] font-medium tracking-normal text-[#08875a]">
              {ongoingLabel}
            </span>
          )}
        </h3>
        <p className="mt-2 text-[15px] leading-[1.55] text-ink-muted">
          {project.description}
        </p>
        <p className="mt-3 font-code text-[12px] text-ink-muted">
          {project.techStack.map((s) => s.name).join(", ")}
        </p>
      </div>
      {project.live && project.live !== "#" && (
        <a
          href={project.live}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-[14px] font-medium shadow-[inset_0_0_0_1.5px_var(--color-ink)] hover:bg-ink hover:text-frame"
        >
          {visitLabel}
          <ArrowUpRight size={15} aria-hidden="true" />
          <span className="sr-only">: {project.title}</span>
        </a>
      )}
    </div>
  </article>
);

/**
 * Desktop: the frame pins and the projects pan sideways; each one renders
 * from a wireframe as it slides in. Phones: a vertical list, same reveal.
 */
const WorkSection = ({ projects }: { projects: IDataProjectsProps[] }) => {
  const { t } = useTranslation("canvas");
  const frameRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !projects.length) return undefined;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();

    const reveal = (
      panel: Element,
      trigger: ScrollTrigger.Vars
    ): gsap.core.Timeline => {
      const tl = gsap.timeline({ scrollTrigger: trigger });
      tl.fromTo(
        panel.querySelector("[data-shot]"),
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", ease: "none" },
        0
      ).fromTo(
        panel.querySelector("[data-skeleton]"),
        { opacity: 1 },
        { opacity: 0, ease: "power1.in" },
        0.15
      );
      return tl;
    };

    mm.add("(min-width: 1024px)", () => {
      const track = trackRef.current;
      if (!track) return;
      const distance = () => track.scrollWidth - track.clientWidth;
      const pan = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: frameRef.current,
          start: "top top+=72",
          end: () => `+=${distance()}`,
          scrub: 0.5,
          pin: true,
          pinSpacing: true,
          invalidateOnRefresh: true,
        },
      });
      track.querySelectorAll("[data-panel]").forEach((panel, i) => {
        reveal(
          panel,
          i === 0
            ? {
                trigger: frameRef.current,
                start: "top 75%",
                end: "top top+=72",
                scrub: 0.5,
              }
            : {
                trigger: panel,
                containerAnimation: pan,
                start: "left 95%",
                end: "left 45%",
                scrub: 0.5,
              }
        );
      });
    });

    mm.add("(max-width: 1023px)", () => {
      trackRef.current?.querySelectorAll("[data-panel]").forEach((panel) => {
        reveal(panel, {
          trigger: panel,
          start: "top 85%",
          end: "top 40%",
          scrub: 0.5,
        });
      });
    });

    return () => mm.revert();
  }, [projects.length]);

  return (
    <Frame
      ref={frameRef}
      id="work"
      name={t("work.frame")}
      bodyClassName="overflow-hidden"
    >
      <div className="flex min-h-[calc(100svh-8rem)] flex-col justify-center gap-8 p-6 sm:p-10 lg:px-14 lg:py-10">
        <BuildStageSection className="flex flex-wrap items-end justify-between gap-4">
          <BuildPrimitive mode="typewriter">
            <h2 className="text-[clamp(2rem,4.4vw,3.75rem)] leading-none font-extrabold tracking-[-0.03em]">
              {t("work.heading")}
            </h2>
          </BuildPrimitive>
          <BuildPrimitive mode="fade-snap" delay={450}>
            <Link
              href="/projects"
              className="text-[15px] font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-select"
            >
              {t("work.all")}
            </Link>
          </BuildPrimitive>
        </BuildStageSection>
        <div
          ref={trackRef}
          className="flex flex-col gap-14 lg:flex-row lg:gap-12 lg:will-change-transform"
        >
          {projects.map((project) => (
            <ProjectPanel
              key={project.id}
              project={project}
              visitLabel={t("work.visit")}
              ongoingLabel={t("work.inProgress")}
            />
          ))}
        </div>
      </div>
    </Frame>
  );
};

export default WorkSection;
