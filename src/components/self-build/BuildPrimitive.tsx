import { Slot } from "@radix-ui/react-slot";
import type { ReactElement } from "react";
import { useContext, useEffect, useState } from "react";

import type { BuildMode } from "lib/self-build/types";

import { BuildStageContext } from "./BuildStageSection";

export interface BuildPrimitiveProps {
  mode: BuildMode;
  /** Milliseconds after the section is triggered. */
  delay?: number;
  /** A single element that accepts a ref; it is rendered as-is, with no wrapper. */
  children: ReactElement;
}

/**
 * Marks one element for the self-building reveal. It adds `data-build-mode`
 * to its child (the server-rendered HTML stays complete and readable) and
 * registers the element with the nearest BuildStageSection.
 */
const BuildPrimitive = ({ mode, delay = 0, children }: BuildPrimitiveProps) => {
  const stage = useContext(BuildStageContext);
  const [node, setNode] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!node) return undefined;
    if (!stage) {
      node.setAttribute("data-built", "true");
      return undefined;
    }
    return stage.register({ el: node, mode, delay });
  }, [node, mode, delay, stage]);

  return (
    <Slot ref={setNode} data-build-mode={mode}>
      {children}
    </Slot>
  );
};

export default BuildPrimitive;
