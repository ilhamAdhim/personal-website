import fs from "fs";
import matter from "gray-matter";
import type { GetStaticPropsContext } from "next";
import Image from "next/image";
import Link from "next/link";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import path from "path";

import Frame from "components/canvas-site/Frame";
import PageHeader from "components/canvas-site/PageHeader";
import MetaData from "components/Metadata";
import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";

interface PostMeta {
  slug: string;
  title: string;
  description: string;
  date: string;
  thumbnailUrl: string;
  tags: string[];
  timeEstimation: string;
}

/**
 * One post. Each row is its own build stage, so as it scrolls into view a
 * cursor traces the cover, types the title and taps the details into place.
 */
const PostRow = ({ post }: { post: PostMeta }) => {
  const { t } = useTranslation("canvas");
  const minutes = post.timeEstimation.replace(
    /\bmins?\b/i,
    t("blogPage.minutes")
  );
  return (
    <li className="border-t border-[var(--hairline)] first:border-t-0">
      <Link
        href={`/blog/${post.slug}`}
        className="group block p-6 transition-colors hover:bg-canvas/40 sm:p-8 lg:px-14"
      >
        <BuildStageSection
          budgetMs={1000}
          className="grid grid-cols-1 gap-5 md:grid-cols-12 md:gap-10"
        >
          <div className="md:col-span-4">
            <BuildPrimitive mode="wireframe">
              <div className="relative aspect-[16/10] overflow-hidden rounded-md bg-panel">
                <Image
                  src={post.thumbnailUrl}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 360px, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
            </BuildPrimitive>
            <BuildPrimitive mode="fade-snap" delay={450}>
              <p className="mt-3 text-[14px] text-ink-muted tabular-nums">
                <time>{post.date}</time>
                {minutes && `, ${minutes} ${t("blogPage.read")}`}
              </p>
            </BuildPrimitive>
          </div>
          <div className="md:col-span-8 md:self-center">
            <BuildPrimitive mode="typewriter" delay={150}>
              <h2 className="w-fit text-[clamp(1.4rem,2.6vw,2.25rem)] leading-[1.1] font-bold tracking-[-0.02em] decoration-select decoration-2 underline-offset-4 group-hover:underline">
                {post.title}
              </h2>
            </BuildPrimitive>
            <BuildPrimitive mode="fade-snap" delay={550}>
              <p className="mt-2 max-w-[62ch] text-[16px] leading-[1.55] text-ink-muted">
                {post.description}
              </p>
            </BuildPrimitive>
            {post.tags.length > 0 && (
              <p className="mt-3 font-code text-[12px] text-ink-muted">
                {post.tags.join(", ")}
              </p>
            )}
          </div>
        </BuildStageSection>
      </Link>
    </li>
  );
};

const BlogPage = ({ posts }: { posts: PostMeta[] }) => {
  const { t } = useTranslation("canvas");

  return (
    <>
      <MetaData
        title="Ilham Adhim | Blog"
        description="Ilham Adhim writes about frontend development: what he tried, what broke and what he learned."
      />
      <div className="flex flex-col gap-12 sm:gap-16">
        <PageHeader
          frame={t("blogPage.frame")}
          heading={t("blogPage.heading")}
          lede={t("blogPage.lede")}
        />
        <Frame name={t("blogPage.count", { count: posts.length })}>
          <ol>
            {posts.map((post) => (
              <PostRow key={post.slug} post={post} />
            ))}
          </ol>
        </Frame>
      </div>
    </>
  );
};

export default BlogPage;

export const getStaticProps = async ({ locale }: GetStaticPropsContext) => {
  const files = fs.readdirSync(path.join("src/posts"));

  const posts: PostMeta[] = files
    .map((filename) => {
      const { data } = matter(
        fs.readFileSync(path.join("src/posts", filename), "utf-8")
      );
      return {
        slug: filename.replace(/\.mdx?$/, ""),
        title: String(data.title ?? ""),
        description: String(data.description ?? ""),
        date: String(data.date ?? ""),
        thumbnailUrl: String(data.thumbnailUrl ?? ""),
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        timeEstimation: String(data.timeEstimation ?? ""),
      };
    })
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));

  return {
    props: {
      ...(await serverSideTranslations(locale ?? "en", ["canvas"])),
      posts,
    },
  };
};
