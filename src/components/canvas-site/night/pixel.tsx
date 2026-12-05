/**
 * Tiny pixel-art helpers. A sprite is a list of equal-length strings, one
 * character per pixel ("." is empty); a palette maps characters to colours.
 * Each colour becomes one <path> of horizontal runs, so a sprite is a handful
 * of elements rather than hundreds of rects.
 */

export type Palette = Record<string, string>;

/** Path data covering every cell whose character passes `match`. */
export function runsPath(rows: string[], match: (c: string) => boolean) {
  let d = "";
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (match(row[x])) {
        let end = x;
        while (end < row.length && match(row[end])) end += 1;
        d += `M${x} ${y}h${end - x}v1h${x - end}z`;
        x = end;
      } else {
        x += 1;
      }
    }
  });
  return d;
}

interface PixelsProps {
  rows: string[];
  palette: Palette;
  /** Only draw these characters (default: every key in the palette). */
  only?: string;
  /** Draw these characters in another character's colour instead. */
  as?: Record<string, string>;
}

/** The coloured pixels of a sprite, one path per colour. */
export const Pixels = ({ rows, palette, only, as = {} }: PixelsProps) => {
  const chars = (only ?? Object.keys(palette).join("")).split("");
  const byColor = new Map<string, string[]>();
  chars.forEach((c) => {
    const color = palette[as[c] ?? c];
    if (!color) return;
    byColor.set(color, [...(byColor.get(color) ?? []), c]);
  });
  return (
    <g shapeRendering="crispEdges">
      {[...byColor].map(([color, cs]) => (
        <path
          key={color}
          d={runsPath(rows, (c) => cs.includes(c))}
          fill={color}
        />
      ))}
    </g>
  );
};

/** A white sticker outline around the given characters. */
export const Outline = ({
  rows,
  skip = "",
  width = 1.3,
}: {
  rows: string[];
  skip?: string;
  width?: number;
}) => (
  <path
    d={runsPath(rows, (c) => c !== "." && !skip.includes(c))}
    fill="#fff"
    stroke="#fff"
    strokeWidth={width}
    strokeLinejoin="miter"
  />
);
