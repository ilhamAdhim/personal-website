/* eslint-disable class-methods-use-this -- drawing helpers grouped with the sketch they draw */
import { ownerTime, sketchFacts } from "data/sketchFacts";
import type { SketchFacts } from "data/sketchFacts";
import { iso, roundedRect } from "lib/isometric";

import type { VirtualCursor } from "./types";

/*
 * When the builder cursors have nothing to do, a few of them gather on a
 * small artboard and draw a hairline isometric figure together, play with it
 * for a moment, then let it go. Any real work (a build, the swarm) or a
 * scroll cancels it at once.
 */

type V2 = [number, number];
type V3 = [number, number, number];

interface Prism {
  kind: "prism";
  foot: V2[];
  z: number;
  h: number;
  accent?: boolean;
}

interface Line3 {
  kind: "line";
  pts: V3[];
  accent?: boolean;
}

type Item = Prism | Line3;

/** What each figure stands for; the page shows a caption and link for it. */
export type SketchTopic = "career" | "shipped" | "stack" | "clock";

/** A text tag pinned to a point of the figure, shown once its item is drawn. */
interface Tag {
  at: V3;
  text: string;
  item: number;
  accent?: boolean;
  /** "pill" floats above the point; "face" sits on a surface (keycaps). */
  style?: "pill" | "face";
  /** Extra screen-space height, to stagger neighbouring pills. */
  lift?: number;
}

interface Figure {
  name: string;
  topic: SketchTopic;
  /** Items in painter's order (back to front). `t` = seconds of play. */
  build: (t: number, facts: SketchFacts) => Item[];
  tags: (t: number, facts: SketchFacts) => Tag[];
}

const rect = (x: number, y: number, w: number, d: number): V2[] => [
  [x, y],
  [x + w, y],
  [x + w, y + d],
  [x, y + d],
];

/* ---------- Career, to scale: one pillar per role ---------- */

const CAREER_STEP = 26;

/**
 * A staircase in chronological order: every role a step up, so the latest
 * one is always the tallest and the only one highlighted.
 */
function careerBars(facts: SketchFacts) {
  const bars = facts.career.slice(-7);
  const x0 = -((bars.length - 1) * CAREER_STEP) / 2;
  const rise = 62 / Math.max(1, bars.length - 1);
  return bars.map((b, i) => ({
    ...b,
    current: i === bars.length - 1,
    x: x0 + i * CAREER_STEP,
    h: 14 + i * rise,
  }));
}

/* ---------- Shipped lately: labelled crates on a belt ---------- */

const BELT_SPAN = 196;

function crates(t: number, facts: SketchFacts) {
  const names = facts.projects.slice(0, 3);
  return names
    .map((name, i) => {
      const x =
        ((i * (BELT_SPAN / names.length) + t * 30) % BELT_SPAN) - BELT_SPAN / 2;
      const edge = Math.min(1, (BELT_SPAN / 2 - Math.abs(x)) / 14);
      return { name, x, h: 26 * Math.max(0.05, edge), accent: i === 0 };
    })
    .sort((a, b) => a.x - b.x);
}

/* ---------- Keys I press daily: a little keyboard ---------- */

const KEY_SPOTS: V2[] = [
  [-38, -16],
  [0, -16],
  [38, -16],
  [-19, 20],
  [19, 20],
];

/** Which keycap the caption is talking about (-1: press in a loop). */
let keyFocus = -1;

export function setKeyFocus(index: number) {
  keyFocus = index;
}

function keys(t: number, facts: SketchFacts) {
  // Keycaps are small: drop suffixes like " CSS".
  const names = facts.stack
    .slice(0, KEY_SPOTS.length)
    .map((n) => n.replace(/\s+CSS$/i, ""));
  const looping = t > 0 ? Math.floor(t * 2.4) % names.length : -1;
  const pressedAt = keyFocus >= 0 && t > 0 ? keyFocus : looping;
  const phase = (t * 2.4) % 1;
  return names
    .map((name, i) => {
      const [x, y] = KEY_SPOTS[i];
      const pressed = i === pressedAt;
      return {
        name,
        x,
        y,
        dip: pressed ? 4 * Math.sin(phase * Math.PI) : 0,
        pressed,
      };
    })
    .sort((a, b) => a.x + a.y - (b.x + b.y));
}

/* ---------- Local time: a desk clock showing the owner's real time ---------- */

const FACE_Y = 14.2;
const FACE_Z = 34;

function hand(turns: number, length: number): V3 {
  const a = turns * Math.PI * 2;
  return [Math.sin(a) * length, FACE_Y, FACE_Z + Math.cos(a) * length];
}

const FIGURES: Figure[] = [
  {
    name: "Career",
    topic: "career",
    build: (t, facts) => {
      const bars = careerBars(facts);
      const half = ((bars.length - 1) * CAREER_STEP) / 2 + 16;
      return [
        { kind: "prism", foot: rect(-half, -16, half * 2, 32), z: 0, h: 3 },
        ...bars.map((b): Item => ({
          kind: "prism",
          foot: rect(b.x - 9, -9, 18, 18),
          z: 3,
          h: b.h + (b.current && t > 0 ? 2.5 * Math.sin(t * 3) : 0),
          accent: b.current,
        })),
      ];
    },
    tags: (_t, facts) =>
      careerBars(facts).map((b, i) => ({
        at: [b.x, 0, 3 + b.h + 3] as V3,
        text: b.label,
        item: i + 1,
        accent: b.current,
        // Every other name sits higher so neighbours never overlap.
        lift: (careerBars(facts).length - 1 - i) % 2 === 1 ? 17 : 0,
      })),
  },
  {
    name: "Shipped",
    topic: "shipped",
    build: (t, facts) => [
      { kind: "prism", foot: rect(-112, -18, 224, 36), z: 0, h: 8 },
      {
        kind: "line",
        pts: [
          [-112, -24, 4],
          [112, -24, 4],
        ],
      },
      {
        kind: "line",
        pts: [
          [-112, 24, 4],
          [112, 24, 4],
        ],
      },
      ...crates(t, facts).map((c): Item => ({
        kind: "prism",
        foot: rect(c.x - 14, -14, 28, 28),
        z: 8,
        h: c.h,
        accent: c.accent,
      })),
    ],
    tags: (t, facts) =>
      crates(t, facts)
        .map((c, i) => ({
          at: [c.x, 0, 8 + c.h + 4] as V3,
          text: c.name,
          item: 3 + i,
          accent: c.accent,
          show: c.h > 12,
        }))
        .filter((tag) => tag.show)
        .map(({ show: _show, ...tag }) => tag),
  },
  {
    name: "Keys",
    topic: "stack",
    build: (t, facts) => [
      { kind: "prism", foot: roundedRect(-62, -36, 124, 76, 8), z: 0, h: 7 },
      ...keys(t, facts).map((k): Item => ({
        kind: "prism",
        foot: roundedRect(k.x - 15, k.y - 15, 30, 30, 4),
        z: 7,
        h: 10 - k.dip,
        accent: k.pressed,
      })),
    ],
    tags: (t, facts) =>
      keys(t, facts).map((k, i) => ({
        at: [k.x, k.y, 17 - k.dip] as V3,
        text: k.name,
        item: i + 1,
        accent: k.pressed,
        style: "face",
      })),
  },
  {
    name: "Clock",
    topic: "clock",
    build: (_t, facts) => {
      const now = ownerTime(facts.timeZone);
      const sec = now.s + (Date.now() % 1000) / 1000;
      const ticks: Item[] = Array.from({ length: 12 }, (_, i) => {
        const a = i / 12;
        return { kind: "line", pts: [hand(a, 19), hand(a, 22)] } as Item;
      });
      return [
        { kind: "prism", foot: rect(-34, -14, 68, 28), z: 0, h: 66 },
        {
          kind: "line",
          pts: [...Array.from({ length: 33 }, (_, i) => hand(i / 32, 25))],
        },
        ...ticks,
        {
          kind: "line",
          pts: [hand(0, 0), hand((now.h % 12) / 12 + now.m / 720, 12)],
        },
        { kind: "line", pts: [hand(0, 0), hand(now.m / 60 + sec / 3600, 18)] },
        { kind: "line", pts: [hand(0, 0), hand(sec / 60, 20)], accent: true },
      ];
    },
    tags: (_t, facts) => {
      const now = ownerTime(facts.timeZone);
      const pad = (n: number) => String(n).padStart(2, "0");
      return [
        {
          at: [0, 0, 66 + 6] as V3,
          text: `${pad(now.h)}:${pad(now.m)} WIB`,
          item: 0,
          accent: true,
        },
      ];
    },
  },
];

/* ------------------------------------------------------------------ */

const CARD_W = 360;
/** The figure area; the HTML caption below it sets the rest of the height. */
const FIGURE_H = 196;
const TOP_PAD = 12;
const DEFAULT_CAPTION_H = 96;
const MARGIN = 24;
const GATHER_S = 0.7;
const DRAW_S = 2.6;
const PLAY_S = 7;
/** Hovering the artboard slows the figure down (and keeps it up). */
const HOVER_RATE = 0.2;
const FADE_S = 0.6;
const COOLDOWN_S = 9;
const MAX_CURSORS = 5;

/** Colors come from the page theme (CSS variables), set by the engine. */
export interface SketchPalette {
  ink: string;
  crease: string;
  fill: string;
  side: string;
  accent: string;
  accentSide: string;
  card: string;
  border: string;
  label: string;
}

export const DAY_PALETTE: SketchPalette = {
  ink: "rgba(22,24,29,0.88)",
  crease: "rgba(22,24,29,0.32)",
  fill: "#FBFBFA",
  side: "#E9EAED",
  accent: "#0D99FF",
  accentSide: "#0A78C9",
  card: "rgba(251,251,250,0.96)",
  border: "rgba(22,24,29,0.1)",
  label: "rgba(94,99,112,0.95)",
};

/** The artboard's rectangle in viewport coordinates. */
export function sketchArea(
  width: number,
  height: number,
  captionH = DEFAULT_CAPTION_H
) {
  const h = FIGURE_H + captionH;
  return {
    x: width - CARD_W - MARGIN,
    y: height - h - MARGIN,
    w: CARD_W,
    h,
    figureH: FIGURE_H,
    captionH,
  };
}

export interface SketchHost {
  width: number;
  height: number;
  freeCursors: () => VirtualCursor[];
  claim: (c: VirtualCursor) => void;
  release: (c: VirtualCursor) => void;
  steer: (c: VirtualCursor, x: number, y: number) => void;
}

interface Run {
  figure: Figure;
  startedAt: number;
  cursors: VirtualCursor[];
  /** item index -> [cursor index, slot within that cursor's queue, queue length] */
  jobs: [number, number, number][];
  scale: number;
  ox: number;
  oy: number;
  /** Figure origin relative to the card's top-left corner. */
  relOx: number;
  relOy: number;
  fadeFrom: number | null;
  /** Seconds of play so far (runs slower while hovered). */
  playT: number;
  lastT: number;
}

export interface SketchState {
  topic: SketchTopic;
  name: string;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => v * v * (3 - 2 * v);

/** Points of an item's main outline (projected later), for tracing. */
function outlineOf(item: Item): V3[] {
  if (item.kind === "line") return item.pts;
  const top = item.z + item.h;
  return [...item.foot, item.foot[0]].map(([x, y]) => [x, y, top] as V3);
}

function project(run: Run, [x, y, z]: V3) {
  const p = iso(x, y, z);
  return { x: run.ox + p.x * run.scale, y: run.oy + p.y * run.scale };
}

/** How much of item `i` is drawn, 0..1. */
function reveal(run: Run, i: number, elapsed: number) {
  const tDraw = elapsed - GATHER_S;
  const [, slot, len] = run.jobs[i];
  const dur = DRAW_S / Math.max(1, len);
  return clamp01((tDraw - slot * dur) / dur);
}

/** A point `r` of the way along an item's outline, plus the projected outline. */
function pointAlong(run: Run, item: Item, r: number) {
  const pts = outlineOf(item).map((p) => project(run, p));
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    lens.push(l);
    total += l;
  }
  let d = total * r;
  for (let i = 1; i < pts.length; i += 1) {
    if (d <= lens[i - 1] || i === pts.length - 1) {
      const f = lens[i - 1] ? Math.min(1, d / lens[i - 1]) : 0;
      return {
        x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f,
        y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f,
        pts,
        lens,
        total,
      };
    }
    d -= lens[i - 1];
  }
  return { x: pts[0].x, y: pts[0].y, pts, lens, total };
}

export class IdleSketch {
  private run: Run | null = null;

  private nextAllowed = 0;

  private figureIndex = Math.floor(Math.random() * FIGURES.length);

  palette: SketchPalette = DAY_PALETTE;

  /** Height of the HTML caption, measured by the page. */
  captionH = DEFAULT_CAPTION_H;

  facts: SketchFacts = sketchFacts;

  /** Small heading on the artboard, translated by the caption UI. */
  label = "Idle sketch";

  hovered = false;

  /** Turned off by the visitor for this visit. */
  dismissed = false;

  /** Told when a sketch appears (state) or starts to leave (null). */
  listener: ((state: SketchState | null) => void) | null = null;

  get active() {
    return this.run !== null;
  }

  /** Called every frame. `idle` says whether the page is quiet enough. */
  update(now: number, idle: boolean, host: SketchHost) {
    const t = now / 1000;
    if (!this.run) {
      if (idle && !this.dismissed && t >= this.nextAllowed) {
        this.start(t, host, 2);
      }
      return;
    }
    const { run } = this;
    this.place(run, host.width, host.height);
    const elapsed = t - run.startedAt;
    const dt = Math.min(0.1, t - run.lastT);
    run.lastT = t;
    if (run.fadeFrom === null && elapsed >= GATHER_S + DRAW_S) {
      run.playT += dt * (this.hovered ? HOVER_RATE : 1);
    }
    if (run.fadeFrom === null && run.playT >= PLAY_S && !this.hovered) {
      this.cancel(now, host);
    }
    if (run.fadeFrom !== null && t - run.fadeFrom >= FADE_S) {
      this.run = null;
      return;
    }
    if (run.fadeFrom !== null) return;
    if (elapsed < GATHER_S + DRAW_S) {
      this.steer(run, elapsed, host);
    } else if (run.cursors.length) {
      // Drawing done: the cursors go back to work and the figure plays alone.
      run.cursors.forEach((c) => host.release(c));
      run.cursors = [];
    }
  }

  /** Stops drawing now: cursors go back to work, the artboard fades. */
  cancel(now: number, host: SketchHost) {
    const t = now / 1000;
    if (!this.run) {
      this.nextAllowed = Math.max(this.nextAllowed, t + 3);
      return;
    }
    if (this.run.fadeFrom === null) {
      this.run.fadeFrom = t;
      this.listener?.(null);
      this.run.cursors.forEach((c) => host.release(c));
      this.run.cursors = [];
    }
    this.nextAllowed = t + COOLDOWN_S;
  }

  /** Pins the figure to the card, which moves with the caption's height. */
  private place(run: Run, width: number, height: number) {
    const area = sketchArea(width, height, this.captionH);
    /* eslint-disable no-param-reassign */
    run.ox = area.x + run.relOx;
    run.oy = area.y + run.relOy;
    /* eslint-enable no-param-reassign */
  }

  /** Deals the next figure now (the visitor pressed "Next"). */
  next(now: number, host: SketchHost) {
    if (this.run && this.run.fadeFrom === null) {
      this.run.cursors.forEach((c) => host.release(c));
      this.listener?.(null);
    }
    this.run = null;
    this.start(now / 1000, host, 0);
  }

  dismiss(now: number, host: SketchHost) {
    this.dismissed = true;
    this.hovered = false;
    this.cancel(now, host);
  }

  private start(t: number, host: SketchHost, minCursors: number) {
    const free = host.freeCursors();
    if (free.length < minCursors) return;
    const figure = FIGURES[this.figureIndex % FIGURES.length];
    this.figureIndex += 1;

    // Fit the figure (at rest) and its labels inside the figure area.
    const tags = figure.tags(0, this.facts);
    const pills = tags.filter((tag) => tag.style !== "face");
    const headroom = pills.length
      ? 26 + Math.max(0, ...pills.map((tag) => tag.lift ?? 0))
      : 4;
    const pts = figure
      .build(0, this.facts)
      .flatMap((item) =>
        item.kind === "line"
          ? item.pts
          : item.foot.flatMap(([x, y]) => [
              [x, y, item.z] as V3,
              [x, y, item.z + item.h] as V3,
            ])
      )
      .concat(tags.map((tag) => tag.at))
      .map(([x, y, z]) => iso(x, y, z));
    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x));
    const minY = Math.min(...pts.map((p) => p.y));
    const maxY = Math.max(...pts.map((p) => p.y));
    const availH = FIGURE_H - TOP_PAD - headroom - 10;
    const scale = Math.min(
      (CARD_W - 40) / (maxX - minX),
      availH / (maxY - minY)
    );
    const relOx = CARD_W / 2 - ((minX + maxX) / 2) * scale;
    const relOy = TOP_PAD + headroom + availH / 2 - ((minY + maxY) / 2) * scale;
    const area = sketchArea(host.width, host.height, this.captionH);
    const ox = area.x + relOx;
    const oy = area.y + relOy;

    // Nearest free cursors to the artboard.
    const cx = area.x + CARD_W / 2;
    const cy = area.y + FIGURE_H / 2;
    const cursors = free
      .sort(
        (a, b) =>
          (a.x - cx) ** 2 +
          (a.y - cy) ** 2 -
          ((b.x - cx) ** 2 + (b.y - cy) ** 2)
      )
      .slice(0, MAX_CURSORS);
    cursors.forEach((c) => host.claim(c));

    // Deal the items out round-robin; each cursor works through its queue.
    const count = figure.build(0, this.facts).length;
    // With no free cursors (e.g. "Next" during a build) it draws on its own.
    const lanes = Math.max(1, cursors.length);
    const queues = Array.from({ length: lanes }, () => 0);
    const jobs: [number, number, number][] = [];
    for (let i = 0; i < count; i += 1) {
      const k = i % lanes;
      jobs.push([k, queues[k], 0]);
      queues[k] += 1;
    }
    jobs.forEach((job) => {
      // eslint-disable-next-line no-param-reassign
      job[2] = queues[job[0]];
    });

    this.run = {
      figure,
      startedAt: t,
      cursors,
      jobs,
      scale,
      ox,
      oy,
      relOx,
      relOy,
      fadeFrom: null,
      playT: 0,
      lastT: t,
    };
    this.listener?.({ topic: figure.topic, name: figure.name });
  }

  private steer(run: Run, elapsed: number, host: SketchHost) {
    const items = run.figure.build(0, this.facts);
    run.cursors.forEach((c, k) => {
      // Find this cursor's current item: the first of its queue not done.
      let target: { x: number; y: number } | null = null;
      for (let i = 0; i < items.length && !target; i += 1) {
        if (run.jobs[i][0] === k) {
          const r = reveal(run, i, elapsed);
          if (r < 1) target = pointAlong(run, items[i], r);
        }
      }
      if (target) host.steer(c, target.x, target.y);
    });
  }

  render(
    ctx: CanvasRenderingContext2D,
    now: number,
    width: number,
    height: number
  ) {
    const { run } = this;
    if (!run) return;
    const t = now / 1000;
    const elapsed = t - run.startedAt;
    const fade =
      run.fadeFrom === null ? 1 : 1 - clamp01((t - run.fadeFrom) / FADE_S);
    const appear = ease(clamp01(elapsed / 0.35));
    const alpha = Math.min(fade, appear);
    if (alpha <= 0) return;

    this.place(run, width, height);
    const area = sketchArea(width, height, this.captionH);
    const cardX = area.x;
    const cardY = area.y;
    const play = run.playT;

    ctx.save();
    ctx.globalAlpha = alpha;

    // The artboard.
    const pal = this.palette;
    ctx.fillStyle = pal.card;
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cardX + 0.5, cardY + 0.5, CARD_W, area.h, 10);
    ctx.fill();
    ctx.stroke();

    // Clip the drawing to the artboard.
    ctx.beginPath();
    // A hairline above the caption band (the caption itself is HTML).
    ctx.moveTo(cardX + 12, cardY + FIGURE_H + 0.5);
    ctx.lineTo(cardX + CARD_W - 12, cardY + FIGURE_H + 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(cardX, cardY, CARD_W, FIGURE_H);
    ctx.clip();

    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const items = run.figure.build(play, this.facts);
    items.forEach((item, i) => {
      const r = reveal(run, i, elapsed);
      if (r <= 0) return;
      if (item.kind === "line") {
        this.strokePartial(
          ctx,
          run,
          item,
          r,
          item.accent ? pal.accent : pal.ink
        );
        return;
      }
      if (r < 1) {
        this.strokePartial(ctx, run, item, r, pal.accent);
        return;
      }
      this.drawPrism(ctx, run, item);
    });

    // Labels: the data each figure shows, readable at a glance.
    run.figure.tags(play, this.facts).forEach((tag) => {
      if (reveal(run, tag.item, elapsed) < 1) return;
      this.drawTag(ctx, run, tag);
    });
    ctx.restore();
  }

  private drawTag(ctx: CanvasRenderingContext2D, run: Run, tag: Tag) {
    const pal = this.palette;
    const p = project(run, tag.at);
    ctx.save();
    ctx.font = "600 10px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (tag.style === "face") {
      // Printed on the keycap, so it reads as part of the object.
      ctx.fillStyle = tag.accent ? "#fff" : pal.ink;
      ctx.font = "600 9px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.fillText(tag.text, p.x, p.y);
      ctx.restore();
      return;
    }
    const w = ctx.measureText(tag.text).width + 10;
    const x = p.x - w / 2;
    const y = p.y - 20 - (tag.lift ?? 0);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 2);
    ctx.lineTo(p.x, y + 15);
    ctx.strokeStyle = tag.accent ? pal.accent : pal.crease;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(x, y, w, 15, 4);
    ctx.fillStyle = tag.accent ? pal.accent : pal.card;
    ctx.fill();
    if (!tag.accent) {
      ctx.strokeStyle = pal.border;
      ctx.stroke();
    }
    ctx.fillStyle = tag.accent ? "#fff" : pal.ink;
    ctx.fillText(tag.text, p.x, y + 8);
    ctx.restore();
  }

  private strokePartial(
    ctx: CanvasRenderingContext2D,
    run: Run,
    item: Item,
    r: number,
    color: string
  ) {
    const { pts, lens, total } = pointAlong(run, item, r);
    let left = total * r;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length && left > 0; i += 1) {
      const f = Math.min(1, left / (lens[i - 1] || 1));
      ctx.lineTo(
        pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f,
        pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f
      );
      left -= lens[i - 1];
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private drawPrism(ctx: CanvasRenderingContext2D, run: Run, item: Prism) {
    const pal = this.palette;
    const top = item.foot.map(([x, y]) =>
      project(run, [x, y, item.z + item.h])
    );
    const drop = item.h * run.scale;
    const path = (pts: { x: number; y: number }[], dy: number) => {
      ctx.beginPath();
      pts.forEach((p, i) =>
        i ? ctx.lineTo(p.x, p.y + dy) : ctx.moveTo(p.x, p.y + dy)
      );
      ctx.closePath();
    };

    // Side band: the top outline dropped to the base, with silhouette edges.
    if (drop > 0.4) {
      path(top, drop);
      ctx.fillStyle = item.accent ? pal.accentSide : pal.side;
      ctx.fill();
      ctx.strokeStyle = pal.crease;
      ctx.lineWidth = 1;
      ctx.stroke();
      let left = top[0];
      let right = top[0];
      top.forEach((p) => {
        if (p.x < left.x) left = p;
        if (p.x > right.x) right = p;
      });
      ctx.fillStyle = item.accent ? pal.accentSide : pal.side;
      ctx.beginPath();
      // Fill between top and dropped outline across the silhouette.
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(right.x, right.y + drop);
      ctx.lineTo(left.x, left.y + drop);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(left.x, left.y + drop);
      ctx.moveTo(right.x, right.y);
      ctx.lineTo(right.x, right.y + drop);
      ctx.strokeStyle = pal.crease;
      ctx.stroke();
    }

    path(top, 0);
    ctx.fillStyle = item.accent ? pal.accent : pal.fill;
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
