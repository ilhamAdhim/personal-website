/* eslint-disable react/jsx-props-no-spreading */
/* eslint-disable react/no-children-prop */
import { Alert, Box, Button, Flex, Link, Text } from "@chakra-ui/react";
import type { TextProps } from "@chakra-ui/react";
import fs from "fs";
import matter from "gray-matter";
import { ArrowLeft } from "lucide-react";
import type { GetStaticPaths, GetStaticProps } from "next";
import dynamic from "next/dynamic";
import NextLink from "next/link";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import type { MDXRemoteSerializeResult } from "next-mdx-remote";
import { MDXRemote } from "next-mdx-remote";
import { serialize } from "next-mdx-remote/serialize";
import path from "path";
import { useEffect, useRef } from "react";
import {
  atomOneDark,
  github,
} from "react-syntax-highlighter/dist/cjs/styles/hljs";

import Frame from "components/canvas-site/Frame";
import Metadata from "components/Metadata";
import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import { getGsap, prefersReducedMotion } from "lib/motion/gsap";
import { useCanvasTheme } from "lib/theme/canvasTheme";

const SyntaxHighlighter = dynamic(() => import("react-syntax-highlighter"), {
  ssr: false,
});

/** Name kept as-is: the MDX posts reference it. Follows day/night. */
const SyntaxHighlighterWithVariant = ({ children }: { children: string }) => {
  const theme = useCanvasTheme();
  return (
    <SyntaxHighlighter
      showLineNumbers
      language="javascript"
      style={theme === "night" ? atomOneDark : github}
      customStyle={{ background: "transparent", padding: 0 }}
      children={children}
    />
  );
};

/**
 * Posts wrap markdown headings in <Text> (`<Text># Heading</Text>`). Chakra's
 * Text is a <p>, and an <h1> inside a <p> is invalid HTML that breaks
 * hydration, so in MDX it renders as a <div> instead.
 */
const MdxText = (props: TextProps) => <Text as="div" {...props} />;

// Chakra components stay available because the posts' MDX uses them.
const components = {
  Button,
  SyntaxHighlighterWithVariant,
  Box,
  Flex,
  Text: MdxText,
  Alert,
  Link,
};

interface PostPageProps {
  frontMatter: {
    title: string;
    date: string;
    description: string;
    metaDescription: string;
    tags?: string[];
    timeEstimation?: string;
    metaKeywords: string[] | string;
  };
  mdxSource: MDXRemoteSerializeResult;
}

/** A thin line across the top that fills as you read. */
const ReadingProgress = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const { ScrollTrigger } = getGsap();
    const st = ScrollTrigger.create({
      trigger: "[data-article]",
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        el.style.transform = `scaleX(${self.progress.toFixed(4)})`;
      },
    });
    if (prefersReducedMotion()) el.style.transition = "none";
    return () => st.kill();
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[57] h-[3px] origin-left scale-x-0 bg-select"
    />
  );
};

const PostPage = ({
  frontMatter: {
    title,
    date,
    description,
    metaDescription,
    metaKeywords,
    tags = [],
    timeEstimation,
  },
  mdxSource,
}: PostPageProps) => {
  const { t } = useTranslation("canvas");
  const finalMetaDescription = metaDescription.includes(
    "Article by Ilham Adhim"
  )
    ? `${description} ${metaDescription}`
    : metaDescription;
  const keywords = Array.isArray(metaKeywords)
    ? metaKeywords.join(",")
    : metaKeywords;

  return (
    <>
      <Metadata
        isArticle
        keywords={keywords}
        title={title}
        description={finalMetaDescription}
      />
      <ReadingProgress />
      <Frame name={t("article.frame")}>
        <article data-article="" className="px-6 py-10 sm:px-10 lg:px-14">
          <BuildStageSection
            budgetMs={1200}
            className="mx-auto flex max-w-[720px] flex-col gap-5"
          >
            <NextLink
              href="/blog"
              className="inline-flex w-fit items-center gap-1.5 text-[14px] text-ink-muted hover:text-ink"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              {t("article.back")}
            </NextLink>
            <BuildPrimitive mode="typewriter">
              <h1 className="text-[clamp(2rem,5vw,3.5rem)] leading-[1.02] font-extrabold tracking-[-0.03em]">
                {title}
              </h1>
            </BuildPrimitive>
            <BuildPrimitive mode="fade-snap" delay={250}>
              <p className="text-[15px] text-ink-muted">
                <time>{date}</time>
                {timeEstimation
                  ? `, ${timeEstimation.replace(/\bmins?\b/i, t("blogPage.minutes"))} ${t("article.read")}`
                  : ""}
                {tags.length > 0 && (
                  <span className="mt-1 block font-code text-[12px]">
                    {tags.join(", ")}
                  </span>
                )}
              </p>
            </BuildPrimitive>
          </BuildStageSection>
          <div
            suppressHydrationWarning
            className="canvas-prose mx-auto mt-10 max-w-[720px] border-t border-ink/10 pt-10"
          >
            <MDXRemote {...mdxSource} components={components} />
          </div>
        </article>
      </Frame>
    </>
  );
};

export const getStaticPaths: GetStaticPaths = async ({ locales = ["en"] }) => {
  const files = fs.readdirSync(path.join("src/posts"));
  return {
    paths: files.flatMap((filename) =>
      locales.map((locale) => ({
        params: { slug: filename.replace(/\.mdx?$/, "") },
        locale,
      }))
    ),
    fallback: false,
  };
};

export const getStaticProps: GetStaticProps = async ({ params, locale }) => {
  const { slug } = params as { slug: string };
  const markdownWithMeta = fs.readFileSync(
    path.join("src/posts", `${slug}.mdx`),
    "utf-8"
  );

  const { data: frontMatter, content } = matter(markdownWithMeta);
  const mdxSource = await serialize(content);

  return {
    props: {
      ...(await serverSideTranslations(locale ?? "en", ["canvas"])),
      frontMatter,
      slug,
      mdxSource,
    },
  };
};

export default PostPage;
