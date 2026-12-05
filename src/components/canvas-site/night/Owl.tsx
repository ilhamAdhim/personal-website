import { forwardRef } from "react";

import { Outline, Pixels } from "./pixel";

/* B feathers · b belly · Y eye · K pupil · O beak/feet */
const OWL = [
  ".B........B.",
  ".BB......BB.",
  ".BBBBBBBBBB.",
  "BBYYYBBYYYBB",
  "BBYKYBBYKYBB",
  "BBYYYOOYYYBB",
  "BBBBBOOBBBBB",
  "BBbbbbbbbbBB",
  "BBbBbbbbBbBB",
  "BBbbbBBbbbBB",
  ".BBbbbbbbBB.",
  "..BBBBBBBB..",
  "...O....O...",
  "..OOO..OOO..",
];

const PALETTE = {
  B: "#7B5233",
  b: "#E3C28F",
  Y: "#FFD54A",
  K: "#17120E",
  O: "#F08A2B",
};

/** Where the wing holds the wand, in sprite units (for svgOrigin). */
export const OWL_WAND_PIVOT = "11.5 8.5";

interface OwlProps {
  size: number;
  /** Show the wand, held in the right wing. */
  wand?: boolean;
  className?: string;
}

/**
 * The night keeper: a round pixel owl with big yellow eyes. Hooks for
 * animation: [data-eyes] (blink with scaleY), [data-wand] (rotate around
 * OWL_WAND_PIVOT) and [data-wand-tip] (where the spell starts).
 */
const Owl = forwardRef<SVGSVGElement, OwlProps>(
  ({ size, wand = false, className }, ref) => (
    <svg
      ref={ref}
      width={size}
      height={(size * 17) / 21}
      viewBox="-1.5 -1.5 21 17"
      className={className}
      aria-hidden="true"
      overflow="visible"
    >
      {wand && (
        <g data-wand="">
          <line
            x1={11.5}
            y1={8.5}
            x2={16.5}
            y2={3.5}
            stroke="#fff"
            strokeWidth={2.2}
            strokeLinecap="square"
          />
          <line
            x1={11.5}
            y1={8.5}
            x2={16.5}
            y2={3.5}
            stroke="#4A2E1C"
            strokeWidth={1}
            strokeLinecap="square"
          />
          <g data-wand-tip="">
            <path
              d="M16 0h1v1h1v1h1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h1v-1h1z"
              fill="#fff"
              stroke="#fff"
              strokeWidth={1.2}
            />
            <path
              d="M16 0h1v1h1v1h1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h1v-1h1z"
              fill="#FFD54A"
              shapeRendering="crispEdges"
            />
          </g>
        </g>
      )}
      <Outline rows={OWL} />
      <Pixels rows={OWL} palette={PALETTE} as={{ Y: "B", K: "B" }} />
      <g data-eyes="">
        <Pixels rows={OWL} palette={PALETTE} only="YK" />
      </g>
    </svg>
  )
);

Owl.displayName = "Owl";

export default Owl;
