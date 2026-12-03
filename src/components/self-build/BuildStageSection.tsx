/* eslint-disable react/jsx-props-no-spreading */
import { Box } from "@chakra-ui/react";
import type { BoxProps } from "@chakra-ui/react";
import { createContext, useEffect, useMemo, useRef } from "react";

import { getCursorEngine } from "lib/self-build/cursorEngine";
import type { PrimitiveRegistration } from "lib/self-build/types";

export interface BuildStageContextValue {
  register: (reg: Omit<PrimitiveRegistration, "order">) => () => void;
}

export const BuildStageContext = createContext<BuildStageContextValue | null>(
  null
);

const THRESHOLDS = [0, 0.05, 0.1, 0.15, 0.2];

export interface BuildStageSectionProps extends BoxProps {
  /** Every primitive in the section must be complete within this time. */
  budgetMs?: number;
}

/**
 * Collects the BuildPrimitives inside it and hands them to the cursor engine
 * once, when the section is at least 20% visible (or fills a good part of the
 * viewport, for sections taller than the screen).
 */
const BuildStageSection = ({
  budgetMs = 1200,
  children,
  ...boxProps
}: BuildStageSectionProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const regs = useRef(new Map<number, PrimitiveRegistration>());
  const seq = useRef(0);
  const triggered = useRef(false);

  const context = useMemo<BuildStageContextValue>(
    () => ({
      register(reg) {
        if (triggered.current) {
          // Mounted after the section ran (e.g. a remount): show it as built.
          getCursorEngine().completeImmediately(reg.el);
          return () => {};
        }
        seq.current += 1;
        const id = seq.current;
        regs.current.set(id, { ...reg, order: id });
        return () => {
          regs.current.delete(id);
        };
      },
    }),
    []
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const fire = (observer: IntersectionObserver) => {
      if (triggered.current) return;
      triggered.current = true;
      observer.disconnect();
      getCursorEngine().dispatchStage([...regs.current.values()], budgetMs);
      regs.current.clear();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (
            entry.intersectionRatio >= 0.2 ||
            entry.intersectionRect.height >= window.innerHeight * 0.35
          ) {
            fire(observer);
          }
        });
      },
      { threshold: THRESHOLDS }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [budgetMs]);

  return (
    <BuildStageContext.Provider value={context}>
      <Box ref={ref} {...boxProps}>
        {children}
      </Box>
    </BuildStageContext.Provider>
  );
};

export default BuildStageSection;
