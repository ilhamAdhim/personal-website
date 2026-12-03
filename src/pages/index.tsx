import type { GetStaticPropsContext } from "next";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

import AboutSection from "components/canvas-site/AboutSection";
import CommentsSection from "components/canvas-site/CommentsSection";
import type { TestimonialType } from "components/canvas-site/CommentsSection";
import ContactSection from "components/canvas-site/ContactSection";
import HeroSection from "components/canvas-site/hero/HeroSection";
import HistorySection from "components/canvas-site/HistorySection";
import type { HistoryJob } from "components/canvas-site/HistorySection";
import WorkSection from "components/canvas-site/WorkSection";
import MetaData from "components/Metadata";
import type { IDataProjectsProps } from "types/ProjectProps";

export async function getStaticProps({ locale }: GetStaticPropsContext) {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? "en", [
        "landingPage",
        "canvas",
        "about",
      ])),
    },
  };
}

const Home = () => {
  const { t } = useTranslation("landingPage");
  // Arrays come straight from the locale file, so they are in the static HTML.
  const projects = t("FeaturedProjects.projects", {
    returnObjects: true,
  }) as IDataProjectsProps[];
  const { t: tAbout } = useTranslation("about");
  const jobs = tAbout("data", { returnObjects: true }) as HistoryJob[];
  const testimonials = t("testimonials.list", {
    returnObjects: true,
  }) as TestimonialType[];

  return (
    <>
      <MetaData
        title="Ilham Adhim | Frontend Developer"
        description="Muhammad Ilham Adhim is a frontend developer from Indonesia building fast, carefully crafted web interfaces with React, Next.js and TypeScript."
      />
      <div className="flex flex-col gap-16 sm:gap-24">
        <HeroSection />
        <AboutSection />
        <WorkSection projects={Array.isArray(projects) ? projects : []} />
        <HistorySection jobs={Array.isArray(jobs) ? jobs : []} />
        <CommentsSection
          testimonials={Array.isArray(testimonials) ? testimonials : []}
        />
        <ContactSection />
      </div>
    </>
  );
};

export default Home;
