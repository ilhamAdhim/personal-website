import type { GetStaticPropsContext } from "next";
import Link from "next/link";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

import Frame from "components/canvas-site/Frame";
import MetaData from "components/Metadata";
import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import SwarmFinaleCanvas from "components/self-build/SwarmFinaleCanvas";

export async function getStaticProps({ locale }: GetStaticPropsContext) {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? "en", ["canvas"])),
    },
  };
}

/** Not found: the cursors gather to spell the status code. */
const Page404 = () => {
  const { t } = useTranslation("canvas");

  return (
    <>
      <MetaData
        title="Ilham Adhim | Page not found"
        description={t("notFound.body")}
      />
      <Frame name={t("notFound.frame")}>
        <BuildStageSection className="flex min-h-[calc(100svh-12rem)] flex-col items-center justify-center px-6 py-12 text-center">
          <SwarmFinaleCanvas word={t("notFound.word")} />
          <BuildPrimitive mode="fade-snap" delay={300}>
            <p className="mt-2 max-w-[40ch] text-[clamp(1.05rem,1.6vw,1.3rem)] leading-[1.5] text-ink-muted">
              {t("notFound.body")}
            </p>
          </BuildPrimitive>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <BuildPrimitive mode="paint-fill" delay={500}>
              <Link
                href="/"
                className="inline-flex h-12 items-center rounded-lg bg-ink px-5 text-[15px] font-medium text-frame"
              >
                {t("notFound.home")}
              </Link>
            </BuildPrimitive>
            <BuildPrimitive mode="paint-fill" delay={650}>
              <Link
                href="/blog"
                className="inline-flex h-12 items-center rounded-lg px-5 text-[15px] font-medium shadow-[inset_0_0_0_1.5px_var(--color-ink)]"
              >
                {t("notFound.blog")}
              </Link>
            </BuildPrimitive>
          </div>
        </BuildStageSection>
      </Frame>
    </>
  );
};

export default Page404;
