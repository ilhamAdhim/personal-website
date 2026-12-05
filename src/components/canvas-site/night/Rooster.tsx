import { forwardRef } from "react";

import { Outline, Pixels } from "./pixel";

/*
 * Ayam jago, facing left. R comb/wattle · C copper · D dark copper ·
 * G tail · K eye · P upper beak · p lower beak (hidden until it crows) ·
 * Y legs
 */
const ROOSTER = [
  "..RR...........",
  ".RRRR......GG..",
  ".CCCC.....GGGG.",
  "PCKCC....GG..GG",
  "pRCCC....G....G",
  ".RCCD...GG.....",
  "..CCDD..G......",
  "..CCCDDDGG.....",
  "..CCCCCCDDG....",
  "..CCCCCCCDD....",
  "...CCCCCCD.....",
  "....CCCCC......",
  ".....Y..Y......",
  ".....Y..Y......",
  "....YY.YY......",
];

const PALETTE = {
  R: "#E23A2E",
  C: "#C9652C",
  D: "#8C3A1A",
  G: "#2E5E3C",
  K: "#17120E",
  P: "#F2B233",
  p: "#F2B233",
  Y: "#F2B233",
};

/** Feet, in sprite units: the point to pivot the whole bird around. */
export const ROOSTER_FEET = "7 15";

/**
 * The day keeper: a pixel rooster. Hooks for animation: [data-body] (tilt
 * and puff around ROOSTER_FEET), [data-beak] (where the crow starts) and
 * [data-beak-low] (hidden lower beak; show it to open the beak).
 */
const Rooster = forwardRef<SVGSVGElement, { size: number; className?: string }>(
  ({ size, className }, ref) => (
    <svg
      ref={ref}
      width={size}
      height={size}
      viewBox="-1.5 -1.5 18 18"
      className={className}
      aria-hidden="true"
      overflow="visible"
    >
      <g data-body="">
        <Outline rows={ROOSTER} skip="p" />
        <Pixels rows={ROOSTER} palette={PALETTE} only="RCDGKY" />
        <g data-beak="">
          <Pixels rows={ROOSTER} palette={PALETTE} only="P" />
        </g>
        <g data-beak-low="" opacity={0}>
          <Outline rows={ROOSTER} skip="RCDGKPY" width={1} />
          <Pixels rows={ROOSTER} palette={PALETTE} only="p" />
        </g>
      </g>
    </svg>
  )
);

Rooster.displayName = "Rooster";

export default Rooster;
