import type { GetStaticPropsContext } from "next";
import Image from "next/image";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

import Frame from "components/canvas-site/Frame";
import HistorySection from "components/canvas-site/HistorySection";
import type { HistoryJob } from "components/canvas-site/HistorySection";
import MetaData from "components/Metadata";
import { socialIcons } from "components/PortfolioSection/SocialList";
import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import favTechStack, { techStack } from "data/techStackList";
import type { ITechStackProps } from "types/TechStackListProps";

export async function getStaticProps({ locale }: GetStaticPropsContext) {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? "en", ["about", "canvas"])),
    },
  };
}

/** Display names with the brands' own casing. */
const BRAND_NAMES: Record<string, string> = {
  Github: "GitHub",
  Linkedin: "LinkedIn",
};

/** The portrait, shown "selected" the way a design tool shows a layer. */
const SelectedPortrait = ({ alt }: { alt: string }) => (
  <figure className="relative w-fit">
    <div className="relative h-[220px] w-[220px] overflow-hidden sm:h-[260px] sm:w-[260px]">
      <Image
        src="/images/my-profile.jpg"
        alt={alt}
        fill
        sizes="260px"
        priority
        className="object-cover"
      />
    </div>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1.5px_#0D99FF]"
    />
    {[
      "-top-1 -left-1",
      "-top-1 -right-1",
      "-bottom-1 -left-1",
      "-bottom-1 -right-1",
    ].map((pos) => (
      <span
        key={pos}
        aria-hidden="true"
        className={`absolute h-2 w-2 bg-card shadow-[inset_0_0_0_1.5px_#0D99FF] ${pos}`}
      />
    ))}
    <figcaption
      aria-hidden="true"
      className="absolute -bottom-7 left-1/2 -translate-x-1/2 rounded bg-select px-1.5 py-0.5 font-code text-[11px] text-white"
    >
      260 × 260
    </figcaption>
  </figure>
);

/** Each tool is its own stage, so a cursor builds it as it scrolls in. */
const StackRow = ({ item }: { item: ITechStackProps }) => (
  <li className="border-t border-ink/10 py-5 first:border-t-0">
    <BuildStageSection className="grid grid-cols-[40px_1fr] gap-4">
      <BuildPrimitive mode="wireframe">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-canvas text-[20px]"
          style={{ color: item.color === "cyan" ? "#0891B2" : item.color }}
        >
          {item.icon}
        </span>
      </BuildPrimitive>
      <div>
        <BuildPrimitive mode="typewriter" delay={150}>
          <h3 className="w-fit text-[17px] font-semibold">{item.name}</h3>
        </BuildPrimitive>
        <BuildPrimitive mode="fade-snap" delay={400}>
          <p className="mt-1 max-w-[60ch] text-[15px] leading-[1.55] text-ink-muted">
            {item.description}{" "}
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink underline decoration-ink/30 underline-offset-2 hover:decoration-select"
            >
              {item.descWithLink}
            </a>{" "}
            {item.nextDesc}
          </p>
        </BuildPrimitive>
      </div>
    </BuildStageSection>
  </li>
);

const AboutPage = () => {
  const { t, i18n } = useTranslation("about");
  const { t: tc } = useTranslation("canvas");
  const jobs = t("data", { returnObjects: true }) as HistoryJob[];
  const links = socialIcons.filter((s) => s.url);

  return (
    <>
      <MetaData
        title="Ilham Adhim | About"
        description="Muhammad Ilham Adhim is a frontend developer from Indonesia working with React, Next.js and TypeScript. Background, stack and work history."
      />
      <div className="flex flex-col gap-16 sm:gap-24">
        <Frame name={tc("aboutPage.frame")}>
          <BuildStageSection
            budgetMs={1500}
            className="grid grid-cols-1 gap-12 p-6 sm:p-10 lg:grid-cols-12 lg:p-14"
          >
            <div className="flex flex-col gap-10 lg:col-span-5">
              <BuildPrimitive mode="wireframe">
                <div className="w-fit">
                  <SelectedPortrait alt={tc("aboutPage.photo")} />
                </div>
              </BuildPrimitive>
              <div>
                <BuildPrimitive mode="typewriter" delay={100}>
                  <h1 className="text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[0.95] font-extrabold tracking-[-0.03em]">
                    Muhammad Ilham Adhim
                  </h1>
                </BuildPrimitive>
                <p className="mt-3 text-[17px] text-ink-muted">
                  {tc("aboutPage.role")}
                </p>
              </div>
              <div>
                <h2 className="text-[13px] text-ink-muted">
                  {tc("aboutPage.links")}
                </h2>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {links.map((s) => (
                    <li key={s.id}>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-[15px] font-medium shadow-[inset_0_0_0_1.5px_var(--color-ink)] hover:bg-ink hover:text-frame"
                      >
                        <span aria-hidden="true">{s.icon}</span>
                        {(s.name && BRAND_NAMES[s.name]) ?? s.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="flex flex-col gap-6 text-[clamp(1.05rem,1.4vw,1.2rem)] leading-[1.65] lg:col-span-7 lg:pt-2">
              <BuildPrimitive mode="fade-snap" delay={350}>
                <p>
                  {t("firstParagraph")}{" "}
                  <a
                    href="https://belli.ai"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline decoration-select decoration-2 underline-offset-4"
                  >
                    Front-End Developer {i18n.language === "id" ? "di" : "in"}{" "}
                    Belli AI
                  </a>
                  .
                </p>
              </BuildPrimitive>
              <BuildPrimitive mode="fade-snap" delay={500}>
                <p className="text-ink-muted">{t("secondParagraph")}</p>
              </BuildPrimitive>
              <BuildPrimitive mode="fade-snap" delay={650}>
                <p className="text-ink-muted">{t("thirdParagraph")}</p>
              </BuildPrimitive>
            </div>
          </BuildStageSection>
        </Frame>

        <Frame id="stack" name={tc("aboutPage.stackFrame")}>
          <div className="grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:p-14">
            <div className="lg:col-span-4">
              <BuildStageSection className="lg:sticky lg:top-28">
                <BuildPrimitive mode="typewriter">
                  <h2 className="text-[clamp(2rem,4.4vw,3.75rem)] leading-none font-extrabold tracking-[-0.03em]">
                    {tc("aboutPage.stackHeading")}
                  </h2>
                </BuildPrimitive>
              </BuildStageSection>
            </div>
            <div className="flex flex-col gap-10 lg:col-span-8">
              {(
                [
                  [tc("aboutPage.favourite"), favTechStack],
                  [tc("aboutPage.other"), techStack],
                ] as [string, ITechStackProps[]][]
              ).map(([label, items]) => (
                <section key={label}>
                  <BuildStageSection>
                    <BuildPrimitive mode="typewriter">
                      <h3 className="w-fit text-[13px] text-ink-muted">
                        {label}
                      </h3>
                    </BuildPrimitive>
                  </BuildStageSection>
                  <ul className="mt-2">
                    {items.map((item) => (
                      <StackRow key={item.name} item={item} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </Frame>

        <HistorySection
          jobs={Array.isArray(jobs) ? jobs : []}
          heading={tc("aboutPage.historyHeading")}
        />
      </div>
    </>
  );
};

export default AboutPage;
