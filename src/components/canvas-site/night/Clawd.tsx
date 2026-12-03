import { forwardRef } from "react";

const BODY = "#DA7756";

interface ClawdProps {
  size: number;
  /** Show the wand (held in the right hand). */
  wand?: boolean;
  className?: string;
}

/**
 * Clawd, drawn from the reference: a pixel critter with squinting eyes,
 * side arms and four legs, outlined in white. The wand pivots at the hand
 * (SVG point 30,10) and is exposed via data attributes for animation.
 */
const Clawd = forwardRef<SVGSVGElement, ClawdProps>(
  ({ size, wand = false, className }, ref) => {
    const shapes = (
      <>
        <rect x={5} y={1} width={22} height={17} />
        <rect x={1.5} y={7} width={4} height={5} />
        <rect x={26.5} y={7} width={4} height={5} />
        <rect x={7} y={17} width={2.6} height={7} />
        <rect x={11.2} y={17} width={2.6} height={7} />
        <rect x={18.2} y={17} width={2.6} height={7} />
        <rect x={22.4} y={17} width={2.6} height={7} />
      </>
    );
    return (
      <svg
        ref={ref}
        width={size}
        height={(size * 34) / 46}
        viewBox="-2 -8 46 34"
        className={className}
        aria-hidden="true"
        overflow="visible"
      >
        {wand && (
          <g data-wand="">
            <line
              x1={30}
              y1={10}
              x2={38}
              y2={-2}
              stroke="#5B3A29"
              strokeWidth={1.6}
              strokeLinecap="round"
            />
            <path
              data-wand-tip=""
              d="M38.5 -7 L39.8 -3.3 L43.5 -2 L39.8 -0.7 L38.5 3 L37.2 -0.7 L33.5 -2 L37.2 -3.3 Z"
              fill="#FFD54A"
              stroke="#fff"
              strokeWidth={0.8}
              strokeLinejoin="round"
            />
          </g>
        )}
        <g fill="#fff" stroke="#fff" strokeWidth={2.6} strokeLinejoin="round">
          {shapes}
        </g>
        <g fill={BODY}>{shapes}</g>
        <g
          fill="none"
          stroke="#111"
          strokeWidth={1.7}
          strokeLinecap="square"
          strokeLinejoin="miter"
        >
          <polyline points="10,6.5 13,8.5 10,10.5" />
          <polyline points="22,6.5 19,8.5 22,10.5" />
        </g>
      </svg>
    );
  }
);

Clawd.displayName = "Clawd";

export default Clawd;
