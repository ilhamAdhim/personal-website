/**
 * Tiny isometric toolkit for the hairline hero. World axes: x runs to the
 * lower right, y to the lower left, z straight up. No library needed.
 */

export interface Pt {
  x: number;
  y: number;
}

const C = Math.cos(Math.PI / 6);
const S = Math.sin(Math.PI / 6);

/** World (x, y, z) to screen (x, y). */
export function iso(x: number, y: number, z = 0): Pt {
  return { x: (x - y) * C, y: (x + y) * S - z };
}

/** A world-space rounded rectangle on the z = 0 plane, as a polygon. */
export function roundedRect(
  x: number,
  y: number,
  w: number,
  d: number,
  r: number,
  segments = 5
): [number, number][] {
  const rr = Math.min(r, w / 2, d / 2);
  const corners: [number, number, number][] = [
    [x + w - rr, y + rr, -Math.PI / 2],
    [x + w - rr, y + d - rr, 0],
    [x + rr, y + d - rr, Math.PI / 2],
    [x + rr, y + rr, Math.PI],
  ];
  const pts: [number, number][] = [];
  corners.forEach(([cx, cy, start]) => {
    for (let i = 0; i <= segments; i += 1) {
      const a = start + (i / segments) * (Math.PI / 2);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
  });
  return pts;
}

/** A world-space circle on the z = 0 plane, as a polygon. */
export function circle(
  cx: number,
  cy: number,
  r: number,
  segments = 28
): [number, number][] {
  return Array.from({ length: segments }, (_, i) => {
    const a = (i / segments) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as [number, number];
  });
}

/** Projects world points to an SVG path string. */
export function toPath(points: [number, number][], closed = true, z = 0) {
  const d = points
    .map(([x, y], i) => {
      const p = iso(x, y, z);
      return `${i === 0 ? "M" : "L"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    })
    .join(" ");
  return closed ? `${d} Z` : d;
}

/** Screen-space silhouette corners of a projected outline: left, bottom, right. */
export function silhouette(points: [number, number][]) {
  const projected = points.map(([x, y]) => iso(x, y));
  let left = projected[0];
  let right = projected[0];
  let bottom = projected[0];
  projected.forEach((p) => {
    if (p.x < left.x) left = p;
    if (p.x > right.x) right = p;
    if (p.y > bottom.y) bottom = p;
  });
  return { left, right, bottom };
}
