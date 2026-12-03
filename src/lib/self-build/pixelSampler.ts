import type { Point } from "./types";

const ALPHA_THRESHOLD = 128;
const MIN_STEP = 3;
const MAX_STEP = 24;

export interface TextSampleOptions {
  text: string;
  width: number;
  height: number;
  fontFamily: string;
  fontWeight: string;
  /** Preferred font size; it shrinks to fit the width when needed. */
  fontSize: number;
  /** Grid step to start from (6 desktop, 9 mobile). */
  step: number;
  /** The step adapts so the point count lands in [min, max]. */
  min: number;
  max: number;
}

function gridSample(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  step: number
): Point[] {
  const points: Point[] = [];
  const offset = step / 2;
  for (let y = offset; y < height; y += step) {
    const py = Math.floor(y);
    for (let x = offset; x < width; x += step) {
      const px = Math.floor(x);
      if (data[(py * width + px) * 4 + 3] > ALPHA_THRESHOLD) {
        points.push({ x: px, y: py });
      }
    }
  }
  return points;
}

/**
 * Samples an already-drawn canvas, adapting the grid step so the number of
 * points falls inside [min, max] whenever the shape allows it.
 */
export function sampleCanvasAlpha(
  canvas: HTMLCanvasElement,
  startStep: number,
  min: number,
  max: number
): Point[] {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || canvas.width === 0 || canvas.height === 0) return [];
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  let step = startStep;
  let points = gridSample(data, canvas.width, canvas.height, step);

  while (points.length > max && step < MAX_STEP) {
    step += 0.5;
    points = gridSample(data, canvas.width, canvas.height, step);
  }
  while (points.length < min && step > MIN_STEP) {
    const finer = gridSample(data, canvas.width, canvas.height, step - 0.5);
    if (finer.length > max) break;
    step -= 0.5;
    points = finer;
  }
  return points;
}

/**
 * Draws `text` on an off-screen canvas the size of the target box and returns
 * the filled pixel coordinates, relative to the box's top-left corner.
 */
export function sampleText(options: TextSampleOptions): Point[] {
  const { text, fontFamily, fontWeight, step, min, max } = options;
  const width = Math.max(1, Math.floor(options.width));
  const height = Math.max(1, Math.floor(options.height));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];

  let { fontSize } = options;
  const setFont = () => {
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  };
  setFont();
  const { width: measured } = ctx.measureText(text);
  const maxWidth = width * 0.96;
  if (measured > maxWidth) {
    fontSize = Math.floor((fontSize * maxWidth) / measured);
    setFont();
  }
  fontSize = Math.min(fontSize, height * 0.9);
  setFont();

  ctx.fillStyle = "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2);

  return sampleCanvasAlpha(canvas, step, min, max);
}
