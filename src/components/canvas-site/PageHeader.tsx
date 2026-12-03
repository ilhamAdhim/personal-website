import type { ReactNode } from "react";

import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";

import Frame from "./Frame";

interface PageHeaderProps {
  frame: string;
  heading: string;
  lede?: string;
  id?: string;
  /** Extra content under the lede (filters, meta, links). */
  children?: ReactNode;
}

/** The opening frame of an inner page; the cursors type its heading. */
const PageHeader = ({
  frame,
  heading,
  lede,
  id,
  children,
}: PageHeaderProps) => (
  <Frame id={id} name={frame}>
    <BuildStageSection
      budgetMs={1200}
      className="flex flex-col gap-5 p-6 sm:p-10 lg:p-14"
    >
      <BuildPrimitive mode="typewriter">
        <h1 className="text-[clamp(2.75rem,8vw,6.5rem)] leading-[0.9] font-extrabold tracking-[-0.035em]">
          {heading}
        </h1>
      </BuildPrimitive>
      {lede && (
        <BuildPrimitive mode="fade-snap" delay={250}>
          <p className="max-w-[52ch] text-[clamp(1.05rem,1.6vw,1.3rem)] leading-[1.5] text-ink-muted">
            {lede}
          </p>
        </BuildPrimitive>
      )}
      {children}
    </BuildStageSection>
  </Frame>
);

export default PageHeader;
