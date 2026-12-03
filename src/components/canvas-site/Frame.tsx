import { forwardRef } from "react";
import type { ReactNode } from "react";

import { cn } from "lib/utils";

export interface FrameProps {
  /** Shown above the top-left corner, like a frame name in a design tool. */
  name: string;
  id?: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/** One artboard on the canvas. Every section of the site is a frame. */
const Frame = forwardRef<HTMLElement, FrameProps>(
  ({ name, id, className, bodyClassName, children }, ref) => (
    <section ref={ref} id={id} className={cn("relative", className)}>
      <p
        aria-hidden="true"
        className="mb-2 px-0.5 text-[13px] leading-none text-ink-muted select-none"
      >
        {name}
      </p>
      <div
        className={cn(
          "relative bg-frame shadow-[0_0_0_1px_var(--hairline),0_1px_3px_var(--hairline)]",
          bodyClassName
        )}
      >
        {children}
      </div>
    </section>
  )
);

Frame.displayName = "Frame";

export default Frame;
