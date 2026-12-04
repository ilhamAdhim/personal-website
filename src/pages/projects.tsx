import { ArrowUpRight } from "lucide-react";
import type { GetStaticPropsContext } from "next";
import Image from "next/image";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { FaGithub } from "react-icons/fa";

import PageHeader from "components/canvas-site/PageHeader";
import MetaData from "components/Metadata";
import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import { getGsap, prefersReducedMotion } from "lib/motion/gsap";
import { cn } from "lib/utils";
import type { IDataProjectsProps } from "types/ProjectProps";

export async function getStaticProps({ locale }: GetStaticPropsContext) {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? "en", ["projects", "canvas"])),
    },
  };
}

const MAX_FILTERS = 7;

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** One project as its own artboard; the cursors trace it as it scrolls in. */
const ProjectBoard = ({
  project,
  codeLabel,
}: {
  project: IDataProjectsProps;
  codeLabel: string;
}) => (
  <li data-board="" className="flex flex-col">
    <p
      aria-hidden="true"
      className="mb-2 truncate px-0.5 text-[13px] leading-none text-ink-muted"
    >
      {project.title}
    </p>
    <BuildStageSection
      budgetMs={1000}
      className="flex flex-1 flex-col bg-frame shadow-[0_0_0_1px_var(--hairline),0_1px_3px_var(--hairline)]"
    >
      <BuildPrimitive mode="wireframe">
        <div className="relative aspect-[16/10] overflow-hidden bg-panel">
          <Image
            src={project.cover}
            alt={`${project.title} screenshot`}
            fill
            sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
            className="object-cover object-top"
          />
        </div>
      </BuildPrimitive>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h2 className="text-[20px] font-bold tracking-[-0.01em]">
          {project.title}
        </h2>
        <p className="text-[15px] leading-[1.55] text-ink-muted">
          {project.description}
        </p>
        <p className="font-code text-[12px] text-ink-muted">
          {project.techStack.map((s) => s.name).join(", ")}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          {project.live && project.live !== "#" && (
            <BuildPrimitive mode="paint-fill" delay={350}>
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-[14px] font-medium text-frame"
              >
                {hostOf(project.live)}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </BuildPrimitive>
          )}
          {project.url && project.url !== "#" && (
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[14px] font-medium shadow-[inset_0_0_0_1.5px_var(--color-ink)]"
            >
              <FaGithub size={14} aria-hidden="true" />
              {codeLabel}
              <span className="sr-only">: {project.title}</span>
            </a>
          )}
        </div>
      </div>
    </BuildStageSection>
  </li>
);

const ProjectPage = () => {
  const { t } = useTranslation("projects");
  const { t: tc } = useTranslation("canvas");
  const raw = t("data", { returnObjects: true });
  const projects = useMemo(
    () => (Array.isArray(raw) ? (raw as IDataProjectsProps[]) : []),
    [raw]
  );

  // The technologies used most often become the filters.
  const filters = useMemo(() => {
    const counts = new Map<string, number>();
    projects.forEach((p) =>
      p.techStack.forEach((s) =>
        counts.set(s.name, (counts.get(s.name) ?? 0) + 1)
      )
    );
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_FILTERS)
      .map(([name]) => name);
  }, [projects]);

  const [active, setActive] = useState<string | null>(null);
  const shown = active
    ? projects.filter((p) => p.techStack.some((s) => s.name === active))
    : projects;

  // Animate the grid reflow when the filter changes (GSAP Flip).
  const gridRef = useRef<HTMLUListElement>(null);
  const flipState = useRef<unknown>(null);
  const choose = async (value: string | null) => {
    if (!prefersReducedMotion() && gridRef.current) {
      const { Flip } = await import("gsap/dist/Flip");
      getGsap().gsap.registerPlugin(Flip);
      flipState.current = Flip.getState(
        gridRef.current.querySelectorAll("[data-board]")
      );
    }
    setActive(value);
  };

  useLayoutEffect(() => {
    if (!flipState.current || !gridRef.current) return;
    const state = flipState.current;
    flipState.current = null;
    import("gsap/dist/Flip").then(({ Flip }) => {
      Flip.from(state as ReturnType<typeof Flip.getState>, {
        duration: 0.55,
        ease: "power3.inOut",
        scale: true,
        absolute: true,
        onEnter: (els) =>
          getGsap().gsap.fromTo(
            els,
            { opacity: 0, scale: 0.92 },
            { opacity: 1, scale: 1, duration: 0.4 }
          ),
      });
    });
  }, [active]);

  return (
    <>
      <MetaData
        title="Ilham Adhim | Projects"
        description="Projects built by Muhammad Ilham Adhim, frontend developer: products and experiments with React, Next.js and TypeScript."
      />
      <div className="flex flex-col gap-12 sm:gap-16">
        <PageHeader
          frame={tc("projectsPage.frame")}
          heading={tc("projectsPage.heading")}
          lede={tc("projectsPage.lede")}
        >
          <div
            role="group"
            aria-label={tc("projectsPage.filter")}
            className="mt-2 flex flex-wrap gap-2"
          >
            {[null, ...filters].map((f) => {
              const on = active === f;
              return (
                <button
                  key={f ?? "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => choose(f)}
                  className={cn(
                    "cursor-pointer h-9 rounded-full px-3.5 text-[14px] font-medium transition-colors",
                    on
                      ? "bg-select text-white"
                      : "bg-canvas text-ink hover:bg-ink/10"
                  )}
                >
                  {f ?? tc("projectsPage.all")}
                </button>
              );
            })}
            <span
              className="ml-1 self-center text-[13px] text-ink-muted"
              aria-live="polite"
            >
              {tc("projectsPage.count", { count: shown.length })}
            </span>
          </div>
        </PageHeader>

        <ul
          ref={gridRef}
          className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
        >
          {shown.map((project) => (
            <ProjectBoard
              key={project.id}
              project={project}
              codeLabel={tc("projectsPage.code")}
            />
          ))}
        </ul>
      </div>
    </>
  );
};

export default ProjectPage;
