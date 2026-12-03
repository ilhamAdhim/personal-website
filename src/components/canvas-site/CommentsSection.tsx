import { useTranslation } from "next-i18next";

import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import { cn } from "lib/utils";

import Frame from "./Frame";

export interface TestimonialType {
  name: string;
  role: string;
  text: string;
}

const PIN_COLORS = [
  "#F24E1E",
  "#A259FF",
  "#1ABCFE",
  "#0ACF83",
  "#F59E0B",
  "#EC4899",
];

/** Small vertical offsets so the pins look dropped on, not gridded. */
const OFFSETS = [
  "lg:mt-0",
  "lg:mt-16",
  "lg:mt-6",
  "lg:-mt-4",
  "lg:mt-10",
  "lg:mt-2",
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
}

/** Testimonials as comment threads pinned to the canvas. */
const CommentsSection = ({
  testimonials,
}: {
  testimonials: TestimonialType[];
}) => {
  const { t } = useTranslation("canvas");

  return (
    <Frame id="comments" name={t("comments.frame")}>
      <BuildStageSection className="p-6 sm:p-10 lg:p-14">
        <BuildPrimitive mode="typewriter">
          <h2 className="w-fit text-[clamp(2rem,4.4vw,3.75rem)] leading-none font-extrabold tracking-[-0.03em]">
            {t("comments.heading")}
          </h2>
        </BuildPrimitive>
        <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {testimonials.map((item, i) => {
            const color = PIN_COLORS[i % PIN_COLORS.length];
            return (
              // A cursor drops each comment onto the canvas with a tap.
              <BuildPrimitive
                key={item.name}
                mode="fade-snap"
                delay={250 + i * 110}
              >
                <li
                  data-pin=""
                  className={cn(
                    "flex items-end gap-2.5",
                    OFFSETS[i % OFFSETS.length]
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full rounded-bl-none text-[13px] font-semibold text-white shadow-[0_2px_6px_rgb(22_24_29/0.2)]"
                    style={{ background: color }}
                  >
                    {initials(item.name)}
                  </span>
                  <figure className="rounded-2xl rounded-bl-sm bg-card p-4 shadow-[0_0_0_1px_var(--hairline),0_6px_20px_-8px_rgb(22_24_29/0.25)]">
                    <figcaption className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[14px] font-semibold">
                        {item.name}
                      </span>
                      <span className="text-[13px] text-ink-muted">
                        {item.role}
                      </span>
                    </figcaption>
                    <blockquote className="mt-1.5 text-[15px] leading-[1.5]">
                      {item.text}
                    </blockquote>
                  </figure>
                </li>
              </BuildPrimitive>
            );
          })}
        </ul>
      </BuildStageSection>
    </Frame>
  );
};

export default CommentsSection;
