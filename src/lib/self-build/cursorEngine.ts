/* eslint-disable sonarjs/no-duplicate-string -- build modes are a string union; constants would only obscure the switch cases */
import { IdleSketch } from "./idleSketch";
import type { SketchHost, SketchPalette, SketchState } from "./idleSketch";
import type {
  BuildMode,
  BuildTask,
  CursorState,
  Point,
  PrimitiveRegistration,
  SwarmSource,
  TypewriterLayout,
  ViewportProfile,
  VirtualCursor,
} from "./types";

/* ------------------------------------------------------------------ */
/* Tuning                                                              */
/* ------------------------------------------------------------------ */

const APPROACH_MS = 160;
const TRACE_MS = 450;
const WIRE_FADE_MS = 260;
const PAINT_MS = 420;
const TAP_MS = 250;
const TAP_RING_MS = 420;
const TYPE_MIN_RATE = 42; // chars / second
const TYPE_MAX_MS = 1100;
const SWARM_SETTLE_MS = 2200;
const SWARM_STREAM_MS = 520;
const REPEL_RADIUS = 80;
const REPEL_STRENGTH = 4;
const WIRE_COLOR = "#0D99FF";

const IDLE_SPRING = { stiffness: 0.035, damping: 0.86 };
const WORK_SPRING = { stiffness: 0.14, damping: 0.74 };
/** taskId used for cursors claimed by components outside the task queue. */
const EXTERNAL_TASK = -1;
/** taskId used for cursors drawing an idle sketch. */
const SKETCH_TASK = -2;
/** How long the page must be quiet before idle cursors start sketching. */
const IDLE_BEFORE_SKETCH_MS = 3000;

const COLORS = [
  "#F24E1E",
  "#A259FF",
  "#1ABCFE",
  "#0ACF83",
  "#FF7262",
  "#F59E0B",
  "#EC4899",
  "#14B8A6",
  "#6366F1",
  "#84CC16",
  "#EF4444",
  "#06B6D4",
  "#8B5CF6",
  "#22C55E",
  "#F97316",
  "#3B82F6",
  "#E11D48",
  "#0EA5E9",
];

const LABELS = [
  "Architect",
  "UI_Bot",
  "Builder_01",
  "Pixel_Pusher",
  "Layout_AI",
  "Type_Setter",
  "Grid_Master",
  "Builder_02",
  "Color_Bot",
  "QA_Bot",
  "Spacing_Cop",
  "Builder_03",
  "Motion_Dev",
  "Copy_Bot",
  "Builder_04",
  "Render_Bot",
  "Builder_05",
  "Ship_It",
];

/** Pointer arrow, tip at (0, 0), about 13 x 19 px at scale 1. */
const ARROW: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, 16.5],
  [4.4, 12.6],
  [7.3, 19],
  [10.1, 17.8],
  [7.3, 11.6],
  [12.8, 11.6],
];

const TAG_FONT = "600 11px system-ui, -apple-system, 'Segoe UI', sans-serif";
const DIM_FONT = "500 10px system-ui, -apple-system, 'Segoe UI', sans-serif";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

function perimeterPoint(r: DOMRect, u: number): Point {
  const w = r.width;
  const h = r.height;
  const total = 2 * (w + h);
  let d = (((u % 1) + 1) % 1) * total;
  if (d <= w) return { x: r.left + d, y: r.top };
  d -= w;
  if (d <= h) return { x: r.right, y: r.top + d };
  d -= h;
  if (d <= w) return { x: r.right - d, y: r.bottom };
  d -= w;
  return { x: r.left, y: r.bottom - d };
}

/** Adds the perimeter stretch from u0 to u1 (u1 may exceed 1) to the path. */
function tracePerimeter(
  ctx: CanvasRenderingContext2D,
  r: DOMRect,
  u0: number,
  u1: number
) {
  const total = 2 * (r.width + r.height);
  if (total === 0 || u1 <= u0) return;
  const corners = [
    0,
    r.width / total,
    (r.width + r.height) / total,
    (2 * r.width + r.height) / total,
  ];
  const start = perimeterPoint(r, u0);
  ctx.moveTo(start.x, start.y);
  const base = Math.floor(u0);
  for (let lap = base; lap <= Math.ceil(u1); lap += 1) {
    corners.forEach((c) => {
      const u = lap + c;
      if (u > u0 && u < u1) {
        const p = perimeterPoint(r, u);
        ctx.lineTo(p.x, p.y);
      }
    });
  }
  const end = perimeterPoint(r, u1);
  ctx.lineTo(end.x, end.y);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Adds one glyph box to the layout, starting a new line when it wraps. */
function addChar(layout: TypewriterLayout, rect: DOMRect, base: DOMRect) {
  const top = rect.top - base.top;
  const bottom = rect.bottom - base.top;
  const center = (top + bottom) / 2;
  let line = layout.lines[layout.lines.length - 1];
  if (!line || center > line.bottom) {
    line = { top, bottom };
    layout.lines.push(line);
  } else {
    line.top = Math.min(line.top, top);
    line.bottom = Math.max(line.bottom, bottom);
  }
  layout.chars.push({
    right: rect.right - base.left,
    line: layout.lines.length - 1,
  });
}

/** Measures every visible character of an element for the typewriter mask. */
function measureTypewriter(el: HTMLElement): TypewriterLayout {
  const base = el.getBoundingClientRect();
  const layout: TypewriterLayout = {
    width: base.width,
    height: base.height,
    chars: [],
    lines: [],
  };
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let node = walker.nextNode();
  while (node) {
    const text = node.textContent ?? "";
    let i = 0;
    while (i < text.length) {
      const cp = text.codePointAt(i) ?? 0;
      const len = cp > 0xffff ? 2 : 1;
      if (!/\s/.test(text[i])) {
        range.setStart(node, i);
        range.setEnd(node, i + len);
        const rect = range.getClientRects()[0];
        if (rect && rect.width > 0) addChar(layout, rect, base);
      }
      i += len;
    }
    node = walker.nextNode();
  }
  range.detach();
  return layout;
}

function visibleCharCount(el: HTMLElement) {
  return (el.textContent ?? "").replace(/\s/g, "").length;
}

function typeRate(chars: number) {
  return Math.max(TYPE_MIN_RATE, chars / (TYPE_MAX_MS / 1000));
}

/** Time from dispatch until the element is visibly complete. */
function estimateDuration(reg: PrimitiveRegistration) {
  switch (reg.mode) {
    case "wireframe":
      return APPROACH_MS + TRACE_MS;
    case "typewriter": {
      const n = visibleCharCount(reg.el);
      return APPROACH_MS + (n / typeRate(n)) * 1000;
    }
    case "paint-fill":
      return APPROACH_MS + PAINT_MS;
    default:
      return APPROACH_MS + TAP_MS;
  }
}

/** Puts an element in its finished state (optionally with a CSS transition). */
function finalizeElement(el: HTMLElement, animate: boolean) {
  /* eslint-disable no-param-reassign */
  el.style.clipPath = "";
  el.removeAttribute("data-building");
  if (animate) {
    el.setAttribute("data-build-anim", "true");
    window.setTimeout(() => el.removeAttribute("data-build-anim"), 400);
  }
  el.setAttribute("data-built", "true");
  /* eslint-enable no-param-reassign */
}

function randomEdgeAnchor() {
  const inset = 0.04;
  const along = 0.08 + Math.random() * 0.84;
  switch (Math.floor(Math.random() * 4)) {
    case 0:
      return { u: along, v: inset };
    case 1:
      return { u: 1 - inset, v: along };
    case 2:
      return { u: along, v: 1 - inset };
    default:
      return { u: inset, v: along };
  }
}

const CLIP_MODES: ReadonlyArray<BuildMode> = ["typewriter", "paint-fill"];

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

interface SwarmRuntime {
  el: HTMLElement;
  points: Point[];
  startedAt: number;
  snap: boolean;
}

export class CursorEngine {
  cursors: VirtualCursor[] = [];

  private byId = new Map<string, VirtualCursor>();

  private tasks: BuildTask[] = [];

  private taskSeq = 0;

  private cursorSeq = 0;

  private enabled = false;

  private skipped = false;

  private profile: ViewportProfile | null = null;

  private width = 0;

  private height = 0;

  private lastTime = 0;

  private swarm: SwarmRuntime | null = null;

  private pointer = { x: 0, y: 0, active: false };

  private listeners = new Set<() => void>();

  private skipListeners = new Set<() => void>();

  private externalBusy = new Set<string>();

  private sketch = new IdleSketch();

  private palette: SketchPalette | null = null;

  private lastActivity = 0;

  private sketchHost: SketchHost = {
    width: 0,
    height: 0,
    // Builders parked in an off-screen swarm count as free: they come back
    // to their spot in the word once released.
    freeCursors: () =>
      this.cursors.filter((c) => c.kind === "builder" && c.taskId === null),
    claim: (c) => {
      /* eslint-disable no-param-reassign */
      c.taskId = SKETCH_TASK;
      c.state = "tracing";
      c.stiffness = WORK_SPRING.stiffness;
      c.damping = WORK_SPRING.damping;
      c.opacity = 1;
      /* eslint-enable no-param-reassign */
    },
    release: (c) => {
      if (c.taskId === SKETCH_TASK) this.release(c);
    },
    steer: (c, x, y) => {
      /* eslint-disable no-param-reassign */
      c.targetX = x;
      c.targetY = y;
      /* eslint-enable no-param-reassign */
    },
  };

  private running = false;

  private tagWidths = new Map<string, number>();

  private forwardEl: HTMLElement | null = null;

  /* ---------------- lifecycle ---------------- */

  get isEnabled() {
    return this.enabled;
  }

  get isSkipped() {
    return this.skipped;
  }

  get isRunning() {
    return this.running;
  }

  enable(profile: ViewportProfile, width: number, height: number) {
    this.enabled = true;
    this.skipped = false;
    this.resize(width, height, profile);
  }

  disable() {
    this.tasks.forEach((t) => finalizeElement(t.reg.el, false));
    this.tasks = [];
    this.cursors = [];
    this.byId.clear();
    this.swarm = null;
    this.enabled = false;
    this.skipped = false;
    this.forwardEl = null;
    this.externalBusy.clear();
    const { listener, dismissed } = this.sketch;
    this.sketch = new IdleSketch();
    this.sketch.listener = listener;
    this.sketch.dismissed = dismissed;
    if (this.palette) this.sketch.palette = this.palette;
    this.setRunning(false);
  }

  resize(width: number, height: number, profile: ViewportProfile) {
    this.width = width;
    this.height = height;
    this.profile = profile;
    const builders = this.cursors.filter((c) => c.kind === "builder");
    if (builders.length < profile.builderCount) {
      for (let i = builders.length; i < profile.builderCount; i += 1) {
        this.addCursor(this.createBuilder(i));
      }
    } else if (builders.length > profile.builderCount) {
      const extra = builders
        .filter((c) => c.taskId === null)
        .slice(0, builders.length - profile.builderCount);
      extra.forEach((c) => this.removeCursor(c));
    }
    this.cursors.forEach((c) => {
      // eslint-disable-next-line no-param-reassign
      c.scale = this.cursorScale(c.kind);
    });
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  setPointer(x: number, y: number, active: boolean) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = active;
  }

  /* ---------------- dispatch ---------------- */

  /**
   * Schedules a section's primitives, compressing delays when needed so the
   * whole section finishes inside `budgetMs`.
   */
  dispatchStage(regs: PrimitiveRegistration[], budgetMs: number) {
    this.noteActivity();
    if (!this.enabled || this.skipped) {
      regs.forEach((r) => finalizeElement(r.el, false));
      return;
    }
    const sorted = [...regs].sort(
      (a, b) => a.delay - b.delay || a.order - b.order
    );
    let scale = 1;
    sorted.forEach((r) => {
      const dur = estimateDuration(r);
      if (r.delay > 0 && r.delay + dur > budgetMs) {
        scale = Math.min(scale, Math.max(0, (budgetMs - dur) / r.delay));
      }
    });
    const now = performance.now();
    sorted.forEach((reg) => {
      const startAt = now + reg.delay * scale;
      this.taskSeq += 1;
      this.tasks.push({
        id: this.taskSeq,
        reg,
        startAt,
        workStart: startAt + APPROACH_MS,
        cursorIds: [],
        assigned: false,
        revealed: false,
        done: false,
        layout: null,
        rate: TYPE_MIN_RATE,
        overlayAlpha: 0,
        rect: null,
      });
    });
    this.setRunning(true);
  }

  /** Snaps an element to its finished state, ending any task running on it. */
  completeImmediately(el: HTMLElement) {
    this.finishTaskFor(el);
  }

  /* ---------------- external choreography ---------------- */
  /*
   * Components with their own timelines (e.g. the hero figure) borrow builder
   * cursors and steer them directly. Claimed cursors show their name tag and
   * ignore idle drift until released.
   */

  /** Claims up to `count` free builders, nearest to (x, y) first. */
  claimCursors(count: number, x: number, y: number): string[] {
    if (!this.enabled || this.skipped) return [];
    const free = this.cursors.filter(
      (c) => c.kind === "builder" && c.taskId === null
    );
    const dist = (c: VirtualCursor) => (c.x - x) ** 2 + (c.y - y) ** 2;
    const picked = free.sort((a, b) => dist(a) - dist(b)).slice(0, count);
    picked.forEach((c) => {
      /* eslint-disable no-param-reassign */
      c.taskId = EXTERNAL_TASK;
      c.state = "tracing";
      c.stiffness = WORK_SPRING.stiffness;
      c.damping = WORK_SPRING.damping;
      c.opacity = 1;
      /* eslint-enable no-param-reassign */
    });
    return picked.map((c) => c.id);
  }

  /** Points a claimed cursor at (x, y). `grip` makes it follow tightly (dragging). */
  steerCursor(id: string, x: number, y: number, grip = false) {
    const c = this.byId.get(id);
    if (!c || c.taskId !== EXTERNAL_TASK) return;
    c.targetX = x;
    c.targetY = y;
    c.state = grip ? "painting" : "tracing";
    c.stiffness = grip ? 0.32 : WORK_SPRING.stiffness;
    c.damping = grip ? 0.6 : WORK_SPRING.damping;
  }

  /** Plays the click ripple on a claimed cursor. */
  tapCursor(id: string) {
    const c = this.byId.get(id);
    if (c && c.taskId === EXTERNAL_TASK) c.tapAt = performance.now();
  }

  releaseCursor(id: string) {
    const c = this.byId.get(id);
    if (c && c.taskId === EXTERNAL_TASK) this.release(c);
  }

  /** Keeps the "Skip animation" button visible while an outside timeline runs. */
  setExternalBusy(key: string, busy: boolean) {
    if (busy && !this.skipped) this.externalBusy.add(key);
    else this.externalBusy.delete(key);
  }

  /**
   * Something happened (a build started): restart the quiet-time countdown.
   * A sketch already on screen keeps going; it uses its own cursors, and
   * builds take other free ones. Only the swarm and "Skip" stop it.
   */
  noteActivity() {
    this.lastActivity = performance.now();
  }

  private stopSketch() {
    this.sketch.cancel(performance.now(), this.sketchHost);
  }

  /* ---------------- idle sketch controls (for the caption UI) ---------------- */

  onSketch(listener: (state: SketchState | null) => void) {
    this.sketch.listener = listener;
    return () => {
      if (this.sketch.listener === listener) this.sketch.listener = null;
    };
  }

  setSketchCaptionHeight(height: number) {
    this.sketch.captionH = height;
  }

  setSketchLabel(label: string) {
    this.sketch.label = label;
  }

  setSketchHover(hovered: boolean) {
    this.sketch.hovered = hovered;
  }

  nextSketch() {
    this.sketch.next(performance.now(), this.sketchHost);
  }

  dismissSketches() {
    this.sketch.dismiss(performance.now(), this.sketchHost);
  }

  /** Turns sketches back on and deals one right away. */
  showSketches() {
    this.sketch.dismissed = false;
    this.sketch.next(performance.now(), this.sketchHost);
  }

  /** Colors for things the engine draws itself, from the page theme. */
  setPalette(palette: SketchPalette) {
    this.palette = palette;
    this.sketch.palette = palette;
  }

  /** Called when the visitor presses "Skip animation". */
  onSkip(listener: () => void) {
    this.skipListeners.add(listener);
    return () => {
      this.skipListeners.delete(listener);
    };
  }

  skipAll() {
    this.skipped = true;
    this.noteActivity();
    this.stopSketch();
    this.tasks.forEach((t) => finalizeElement(t.reg.el, false));
    this.tasks = [];
    this.cursors.forEach((c) => this.release(c));
    document
      .querySelectorAll<HTMLElement>("[data-build-mode]:not([data-built])")
      .forEach((el) => finalizeElement(el, false));
    if (this.swarm) this.swarm.snap = true;
    this.externalBusy.clear();
    this.skipListeners.forEach((l) => l());
    this.setRunning(false);
  }

  /* ---------------- swarm ---------------- */

  startSwarm(source: SwarmSource) {
    if (!this.enabled || !this.profile) return;
    this.noteActivity();
    this.stopSketch();
    const now = performance.now();
    this.swarm = {
      el: source.el,
      points: [],
      startedAt: now,
      snap: this.skipped,
    };
    this.updateSwarmPoints(source.points);
    if (!this.skipped) this.setRunning(true);
  }

  /**
   * Ends the swarm: its cursors leave and the builders go back to idle.
   * Pass the element to end only that swarm (e.g. when its page unmounts).
   */
  stopSwarm(el?: HTMLElement) {
    if (!this.swarm || (el && this.swarm.el !== el)) return;
    this.swarm = null;
    this.cursors
      .filter((c) => c.kind === "swarm")
      .forEach((c) => this.removeCursor(c));
    this.cursors.forEach((c) => {
      // eslint-disable-next-line no-param-reassign
      c.swarmIndex = -1;
      if (c.taskId === null) this.release(c);
    });
  }

  updateSwarmPoints(rawPoints: Point[]) {
    const { swarm, profile } = this;
    if (!swarm || !profile) return;

    let points = rawPoints;
    if (points.length > profile.swarmMax) {
      const stride = points.length / profile.swarmMax;
      points = Array.from(
        { length: profile.swarmMax },
        (_, i) => rawPoints[Math.floor(i * stride)]
      );
    }
    swarm.points = points;

    const builders = this.cursors.filter((c) => c.kind === "builder");
    let swarmCursors = this.cursors.filter((c) => c.kind === "swarm");
    const needed = points.length - builders.length;

    if (swarmCursors.length < needed) {
      const now = performance.now();
      for (let i = swarmCursors.length; i < needed; i += 1) {
        const spawn = this.offscreenPoint();
        this.cursorSeq += 1;
        const cursor: VirtualCursor = {
          id: `s${this.cursorSeq}`,
          label: "",
          color: COLORS[i % COLORS.length],
          x: spawn.x,
          y: spawn.y,
          vx: 0,
          vy: 0,
          targetX: spawn.x,
          targetY: spawn.y,
          state: "swarming",
          scale: this.cursorScale("swarm"),
          opacity: 1,
          kind: "swarm",
          stiffness: 0.035 + Math.random() * 0.035,
          damping: 0.82,
          taskId: null,
          anchorU: 0,
          anchorV: 0,
          seed: Math.random() * 1000,
          tapAt: 0,
          swarmIndex: -1,
          activateAt: now + Math.random() * SWARM_STREAM_MS,
        };
        this.addCursor(cursor);
      }
    } else if (swarmCursors.length > Math.max(0, needed)) {
      swarmCursors
        .slice(Math.max(0, needed))
        .forEach((c) => this.removeCursor(c));
    }
    swarmCursors = this.cursors.filter((c) => c.kind === "swarm");

    // Pair cursors and targets in x order so they don't criss-cross the screen.
    const rect = swarm.el.getBoundingClientRect();
    const participants = [...swarmCursors, ...builders].sort(
      (a, b) => a.x - b.x || a.y - b.y
    );
    const order = points
      .map((p, i) => ({ i, x: rect.left + p.x, y: rect.top + p.y }))
      .sort((a, b) => a.x - b.x || a.y - b.y);
    participants.forEach((c, i) => {
      // eslint-disable-next-line no-param-reassign
      c.swarmIndex = i < order.length ? order[i].i : -1;
    });
  }

  /* ---------------- input forwarding ---------------- */

  /**
   * clip-path also clips hit-testing, so a click on a half-revealed button would
   * miss it. Finish such elements on pointerdown and forward the click.
   */
  handlePointerDown(e: PointerEvent) {
    this.forwardEl = null;
    const selector = CLIP_MODES.map(
      (m) => `[data-build-mode="${m}"]:not([data-built])`
    ).join(",");
    const pending = document.querySelectorAll<HTMLElement>(selector);
    pending.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom
      ) {
        this.finishTaskFor(el);
        if (!(e.target instanceof Node && el.contains(e.target))) {
          this.forwardEl = el;
        }
      }
    });
  }

  handleClick(e: MouseEvent) {
    const el = this.forwardEl;
    this.forwardEl = null;
    if (!el || (e.target instanceof Node && el.contains(e.target))) return;
    const target = el.matches("a, button")
      ? el
      : el.querySelector<HTMLElement>("a, button");
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    target.click();
  }

  /* ---------------- frame ---------------- */

  step(now: number) {
    if (!this.enabled || !this.profile) return;
    const dt = this.lastTime ? Math.min(now - this.lastTime, 50) : 16.667;
    this.lastTime = now;

    this.tasks.forEach((t) => this.updateTask(t, now));
    if (this.tasks.some((t) => t.done)) {
      this.tasks = this.tasks.filter((t) => !t.done);
    }

    // The layout persists across client-side navigation, so the swarm's word
    // can disappear under us; never keep drawing a detached element.
    if (this.swarm && !this.swarm.el.isConnected) this.stopSwarm();
    this.updateSketch(now);
    this.updateIdleAndSwarmTargets(now);
    this.integrate(now, dt);

    const swarmBusy =
      !!this.swarm &&
      !this.swarm.snap &&
      now - this.swarm.startedAt < SWARM_SETTLE_MS;
    this.setRunning(
      this.tasks.length > 0 || swarmBusy || this.externalBusy.size > 0
    );
  }

  render(ctx: CanvasRenderingContext2D, now: number) {
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.enabled || !this.profile) return;

    this.tasks.forEach((t) => this.renderTaskOverlay(ctx, t, now));
    this.sketch.render(ctx, now, this.width, this.height);
    this.renderSwarmBatch(ctx, now);

    const builders = this.cursors.filter((c) => c.kind === "builder");
    builders.forEach((c) => this.renderBuilder(ctx, c, now));
  }

  /* ---------------- internals: idle sketch ---------------- */

  private updateSketch(now: number) {
    this.sketchHost.width = this.width;
    this.sketchHost.height = this.height;
    let swarmOnScreen = false;
    if (this.swarm) {
      const r = this.swarm.el.getBoundingClientRect();
      swarmOnScreen = r.bottom > 0 && r.top < this.height;
    }
    const quiet =
      !this.profile?.isMobile &&
      !this.skipped &&
      this.tasks.length === 0 &&
      this.externalBusy.size === 0 &&
      !swarmOnScreen &&
      now - this.lastActivity > IDLE_BEFORE_SKETCH_MS;
    this.sketch.update(now, quiet, this.sketchHost);
  }

  /* ---------------- internals: tasks ---------------- */

  private updateTask(task: BuildTask, now: number) {
    const { reg } = task;
    if (now < task.startAt) return;
    if (!reg.el.isConnected) {
      this.endTask(task);
      return;
    }

    const rect = reg.el.getBoundingClientRect();
    // eslint-disable-next-line no-param-reassign
    task.rect = rect;
    if (rect.width === 0 && rect.height === 0) {
      finalizeElement(reg.el, false);
      this.endTask(task);
      return;
    }

    if (!task.assigned) this.assign(task, rect);
    const cursors = task.cursorIds
      .map((id) => this.byId.get(id))
      .filter((c): c is VirtualCursor => !!c && c.taskId === task.id);
    const t = now - task.workStart;

    switch (reg.mode) {
      case "wireframe":
        this.stepWireframe(task, rect, cursors, t);
        break;
      case "typewriter":
        this.stepTypewriter(task, rect, cursors, t);
        break;
      case "paint-fill":
        this.stepPaint(task, rect, cursors, t);
        break;
      default:
        this.stepFadeSnap(task, rect, cursors, t, now);
    }
  }

  private assign(task: BuildTask, rect: DOMRect) {
    // eslint-disable-next-line no-param-reassign
    task.assigned = true;
    task.reg.el.setAttribute("data-building", "true");
    let count = 1;
    if (task.reg.mode === "wireframe") {
      const area = rect.width * rect.height;
      if (area > 200000) count = 4;
      else if (area > 40000) count = 3;
      else count = 2;
    }
    const cx = rect.left;
    const cy = rect.top + rect.height / 2;
    const dist = (c: VirtualCursor) => (c.x - cx) ** 2 + (c.y - cy) ** 2;
    const builders = this.cursors.filter((c) => c.kind === "builder");
    let pool = builders.filter((c) => c.taskId === null);
    if (pool.length === 0) pool = builders; // everyone is busy: borrow one
    const picked = pool.sort((a, b) => dist(a) - dist(b)).slice(0, count);
    const state: CursorState = {
      wireframe: "tracing",
      typewriter: "typing",
      "paint-fill": "painting",
      "fade-snap": "tracing",
    }[task.reg.mode] as CursorState;
    picked.forEach((c) => {
      /* eslint-disable no-param-reassign */
      c.taskId = task.id;
      c.state = state;
      c.stiffness = WORK_SPRING.stiffness;
      c.damping = WORK_SPRING.damping;
      c.opacity = 1;
      /* eslint-enable no-param-reassign */
    });
    // eslint-disable-next-line no-param-reassign
    task.cursorIds = picked.map((c) => c.id);
  }

  private stepWireframe(
    task: BuildTask,
    rect: DOMRect,
    cursors: VirtualCursor[],
    t: number
  ) {
    /* eslint-disable no-param-reassign */
    const n = Math.max(1, task.cursorIds.length);
    const p = easeInOutCubic(clamp01(t / TRACE_MS));
    cursors.forEach((c) => {
      const i = task.cursorIds.indexOf(c.id);
      const pt = perimeterPoint(rect, i / n + p / n);
      c.targetX = pt.x;
      c.targetY = pt.y;
    });

    if (t < 0) task.overlayAlpha = clamp01(1 + t / APPROACH_MS);
    else if (t <= TRACE_MS) task.overlayAlpha = 1;
    else task.overlayAlpha = clamp01(1 - (t - TRACE_MS) / WIRE_FADE_MS);

    if (t >= TRACE_MS && !task.revealed) {
      task.revealed = true;
      finalizeElement(task.reg.el, true);
      cursors.forEach((c) => this.release(c));
    }
    if (t >= TRACE_MS + WIRE_FADE_MS) task.done = true;
    /* eslint-enable no-param-reassign */
  }

  private stepTypewriter(
    task: BuildTask,
    rect: DOMRect,
    cursors: VirtualCursor[],
    t: number
  ) {
    /* eslint-disable no-param-reassign */
    if (!task.layout || Math.abs(task.layout.width - rect.width) > 1) {
      task.layout = measureTypewriter(task.reg.el);
      task.rate = typeRate(task.layout.chars.length);
    }
    const { layout } = task;
    const total = layout.chars.length;
    const idx = Math.min(
      total,
      Math.floor((Math.max(0, t) * task.rate) / 1000)
    );
    const { el } = task.reg;

    if (total === 0 || idx >= total) {
      if (!task.revealed) {
        task.revealed = true;
        finalizeElement(el, false);
      }
      cursors.forEach((c) => this.release(c));
      task.done = true;
      return;
    }

    const char = layout.chars[Math.max(0, idx - 1)];
    const line = layout.lines[char.line];
    const x = idx === 0 ? 0 : char.right;
    if (idx > 0) {
      const W = layout.width + 60;
      const T = line.top;
      const B = line.bottom + 4;
      el.style.clipPath = `polygon(-60px -60px, ${W}px -60px, ${W}px ${T}px, ${x}px ${T}px, ${x}px ${B}px, -60px ${B}px)`;
    }
    cursors.forEach((c) => {
      c.targetX = rect.left + x + 1;
      c.targetY = rect.top + (line.top + line.bottom) / 2 - 4;
    });
    /* eslint-enable no-param-reassign */
  }

  private stepPaint(
    task: BuildTask,
    rect: DOMRect,
    cursors: VirtualCursor[],
    t: number
  ) {
    /* eslint-disable no-param-reassign */
    const p = easeInOutCubic(clamp01(t / PAINT_MS));
    if (t >= 0 && !task.revealed) {
      task.reg.el.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`;
    }
    cursors.forEach((c) => {
      c.targetX = rect.left + rect.width * p;
      c.targetY = rect.top + rect.height * 0.55;
    });
    if (t >= PAINT_MS) {
      task.revealed = true;
      finalizeElement(task.reg.el, false);
      cursors.forEach((c) => this.release(c));
      task.done = true;
    }
    /* eslint-enable no-param-reassign */
  }

  private stepFadeSnap(
    task: BuildTask,
    rect: DOMRect,
    cursors: VirtualCursor[],
    t: number,
    now: number
  ) {
    /* eslint-disable no-param-reassign */
    cursors.forEach((c) => {
      c.targetX = rect.left + rect.width / 2;
      c.targetY = rect.top + rect.height / 2;
    });
    if (t >= 0 && !task.revealed) {
      task.revealed = true;
      cursors.forEach((c) => {
        c.tapAt = now;
      });
      finalizeElement(task.reg.el, true);
    }
    if (t >= TAP_MS) {
      cursors.forEach((c) => this.release(c));
      task.done = true;
    }
    /* eslint-enable no-param-reassign */
  }

  private endTask(task: BuildTask) {
    /* eslint-disable no-param-reassign */
    task.done = true;
    task.cursorIds.forEach((id) => {
      const c = this.byId.get(id);
      if (c && c.taskId === task.id) this.release(c);
    });
    /* eslint-enable no-param-reassign */
  }

  private finishTaskFor(el: HTMLElement) {
    const task = this.tasks.find((t) => t.reg.el === el);
    if (task) this.endTask(task);
    finalizeElement(el, false);
  }

  /* ---------------- internals: cursors ---------------- */

  private cursorScale(kind: VirtualCursor["kind"]) {
    const mobile = this.profile?.isMobile ?? false;
    if (kind === "swarm") return mobile ? 0.45 : 0.5;
    return mobile ? 0.85 : 1;
  }

  private addCursor(c: VirtualCursor) {
    this.cursors.push(c);
    this.byId.set(c.id, c);
  }

  private removeCursor(c: VirtualCursor) {
    this.cursors = this.cursors.filter((x) => x !== c);
    this.byId.delete(c.id);
  }

  private createBuilder(i: number): VirtualCursor {
    const anchor = randomEdgeAnchor();
    const spawn = this.offscreenFromAnchor(anchor.u, anchor.v);
    this.cursorSeq += 1;
    return {
      id: `b${this.cursorSeq}`,
      label: LABELS[i % LABELS.length],
      color: COLORS[i % COLORS.length],
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      targetX: spawn.x,
      targetY: spawn.y,
      state: "idle",
      scale: this.cursorScale("builder"),
      opacity: 0.9,
      kind: "builder",
      stiffness: IDLE_SPRING.stiffness,
      damping: IDLE_SPRING.damping,
      taskId: null,
      anchorU: anchor.u,
      anchorV: anchor.v,
      seed: Math.random() * 1000,
      tapAt: 0,
      swarmIndex: -1,
      activateAt: 0,
    };
  }

  /** Anchor on the edge nearest the cursor's current position. */
  private nearestEdgeAnchor(c: VirtualCursor) {
    const inset = 0.04;
    const u = clamp01(c.x / Math.max(1, this.width));
    const v = clamp01(c.y / Math.max(1, this.height));
    const along = (x: number) => Math.min(0.92, Math.max(0.08, x));
    const d = [v, 1 - u, 1 - v, u];
    const side = d.indexOf(Math.min(...d));
    if (side === 0) return { u: along(u), v: inset };
    if (side === 1) return { u: 1 - inset, v: along(v) };
    if (side === 2) return { u: along(u), v: 1 - inset };
    return { u: inset, v: along(v) };
  }

  private offscreenFromAnchor(u: number, v: number): Point {
    const x = u * this.width;
    const y = v * this.height;
    const pad = 40;
    if (v < 0.1) return { x, y: -pad };
    if (v > 0.9) return { x, y: this.height + pad };
    if (u > 0.9) return { x: this.width + pad, y };
    return { x: -pad, y };
  }

  private offscreenPoint(): Point {
    const a = randomEdgeAnchor();
    const p = this.offscreenFromAnchor(a.u, a.v);
    return {
      x: p.x + (Math.random() - 0.5) * 60,
      y: p.y + (Math.random() - 0.5) * 60,
    };
  }

  private release(c: VirtualCursor) {
    /* eslint-disable no-param-reassign */
    c.taskId = null;
    c.state = this.swarm && c.swarmIndex >= 0 ? "swarming" : "idle";
    c.stiffness = IDLE_SPRING.stiffness;
    c.damping = IDLE_SPRING.damping;
    c.opacity = 0.9;
    const a = this.nearestEdgeAnchor(c);
    c.anchorU = a.u;
    c.anchorV = a.v;
    /* eslint-enable no-param-reassign */
  }

  private updateIdleAndSwarmTargets(now: number) {
    const { swarm } = this;
    const swarmRect = swarm ? swarm.el.getBoundingClientRect() : null;

    this.cursors.forEach((c) => {
      /* eslint-disable no-param-reassign */
      if (c.taskId !== null) return;
      if (swarm && swarmRect && c.swarmIndex >= 0) {
        const p = swarm.points[c.swarmIndex];
        if (p) {
          c.state = "swarming";
          c.targetX = swarmRect.left + p.x;
          c.targetY = swarmRect.top + p.y;
          if (c.kind === "builder") {
            c.stiffness = 0.07;
            c.damping = 0.8;
          }
          if (swarm.snap) {
            c.x = c.targetX;
            c.y = c.targetY;
            c.vx = 0;
            c.vy = 0;
            c.activateAt = 0;
          }
          return;
        }
      }
      c.state = "idle";
      c.targetX = c.anchorU * this.width + Math.sin(now * 0.0006 + c.seed) * 22;
      c.targetY =
        c.anchorV * this.height + Math.cos(now * 0.0005 + c.seed * 1.7) * 16;
      /* eslint-enable no-param-reassign */
    });
    if (swarm) swarm.snap = false;
  }

  private integrate(now: number, dt: number) {
    const f = Math.min(dt / 16.667, 2);
    const { pointer, swarm } = this;
    let repel = false;
    if (swarm && pointer.active) {
      const r = swarm.el.getBoundingClientRect();
      repel =
        pointer.x > r.left - REPEL_RADIUS &&
        pointer.x < r.right + REPEL_RADIUS &&
        pointer.y > r.top - REPEL_RADIUS &&
        pointer.y < r.bottom + REPEL_RADIUS;
    }
    const r2 = REPEL_RADIUS * REPEL_RADIUS;

    this.cursors.forEach((c) => {
      /* eslint-disable no-param-reassign */
      if (c.kind === "swarm" && now < c.activateAt) return;
      c.vx += (c.targetX - c.x) * c.stiffness * f;
      c.vy += (c.targetY - c.y) * c.stiffness * f;

      if (repel && c.state === "swarming") {
        const dx = c.x - pointer.x;
        const dy = c.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2 && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const force = (1 - d / REPEL_RADIUS) ** 2 * REPEL_STRENGTH * f;
          c.vx += (dx / d) * force;
          c.vy += (dy / d) * force;
        }
      }

      const damp = c.damping ** f;
      c.vx *= damp;
      c.vy *= damp;
      c.x += c.vx * f;
      c.y += c.vy * f;
      /* eslint-enable no-param-reassign */
    });
  }

  private setRunning(value: boolean) {
    if (this.running === value) return;
    this.running = value;
    this.listeners.forEach((l) => l());
  }

  /* ---------------- internals: rendering ---------------- */

  private renderTaskOverlay(
    ctx: CanvasRenderingContext2D,
    task: BuildTask,
    now: number
  ) {
    const r = task.rect;
    if (!r || now < task.startAt) return;

    if (task.reg.mode === "wireframe" && task.overlayAlpha > 0) {
      const n = Math.max(1, task.cursorIds.length);
      const p = easeInOutCubic(clamp01((now - task.workStart) / TRACE_MS));
      const box = new DOMRect(
        Math.round(r.left) + 0.5,
        Math.round(r.top) + 0.5,
        Math.round(r.width),
        Math.round(r.height)
      );
      ctx.save();
      ctx.globalAlpha = task.overlayAlpha;
      ctx.strokeStyle = WIRE_COLOR;
      ctx.lineWidth = 1;

      ctx.globalAlpha = task.overlayAlpha * 0.45;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(box.x, box.y, box.width, box.height);
      ctx.setLineDash([]);

      ctx.globalAlpha = task.overlayAlpha;
      ctx.beginPath();
      for (let i = 0; i < n; i += 1) {
        tracePerimeter(ctx, box, i / n, i / n + p / n);
      }
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      [
        [box.left, box.top],
        [box.right, box.top],
        [box.right, box.bottom],
        [box.left, box.bottom],
      ].forEach(([hx, hy]) => {
        ctx.fillRect(hx - 3, hy - 3, 6, 6);
        ctx.strokeRect(hx - 3, hy - 3, 6, 6);
      });

      if (!this.profile?.isMobile) {
        const label = `${Math.round(r.width)} × ${Math.round(r.height)}`;
        ctx.font = DIM_FONT;
        const tw = ctx.measureText(label).width + 10;
        const lx = box.left + box.width / 2 - tw / 2;
        const ly = box.bottom + 8;
        ctx.beginPath();
        roundRectPath(ctx, lx, ly, tw, 16, 3);
        ctx.fillStyle = WIRE_COLOR;
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.textBaseline = "middle";
        ctx.fillText(label, lx + 5, ly + 8.5);
      }
      ctx.restore();
      return;
    }

    if (task.reg.mode === "typewriter" && now >= task.workStart) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = WIRE_COLOR;
      ctx.lineWidth = 1;
      ctx.strokeRect(
        Math.round(r.left) - 3.5,
        Math.round(r.top) - 3.5,
        Math.round(r.width) + 7,
        Math.round(r.height) + 7
      );
      ctx.restore();
      return;
    }

    if (task.reg.mode === "paint-fill" && now >= task.workStart) {
      const p = easeInOutCubic(clamp01((now - task.workStart) / PAINT_MS));
      const owner = this.byId.get(task.cursorIds[0] ?? "");
      ctx.save();
      ctx.fillStyle = owner?.color ?? WIRE_COLOR;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(r.left + r.width * p - 1, r.top - 2, 2, r.height + 4);
      ctx.restore();
    }
  }

  private renderSwarmBatch(ctx: CanvasRenderingContext2D, now: number) {
    const groups = new Map<string, VirtualCursor[]>();
    const margin = 20;
    this.cursors.forEach((c) => {
      if (c.kind !== "swarm" || now < c.activateAt) return;
      if (
        c.x < -margin ||
        c.y < -margin ||
        c.x > this.width + margin ||
        c.y > this.height + margin
      ) {
        return;
      }
      const list = groups.get(c.color);
      if (list) list.push(c);
      else groups.set(c.color, [c]);
    });
    if (groups.size === 0) return;

    ctx.save();
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineJoin = "round";
    groups.forEach((list, color) => {
      ctx.beginPath();
      list.forEach((c) => {
        const s = c.scale;
        ctx.moveTo(c.x, c.y);
        for (let i = 1; i < ARROW.length; i += 1) {
          ctx.lineTo(c.x + ARROW[i][0] * s, c.y + ARROW[i][1] * s);
        }
        ctx.closePath();
      });
      ctx.fillStyle = color;
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  private renderBuilder(
    ctx: CanvasRenderingContext2D,
    c: VirtualCursor,
    now: number
  ) {
    const margin = 120;
    if (
      c.x < -margin ||
      c.y < -margin ||
      c.x > this.width + margin ||
      c.y > this.height + margin
    ) {
      return;
    }
    ctx.save();
    ctx.globalAlpha = c.opacity;

    const sinceTap = now - c.tapAt;
    if (c.tapAt > 0 && sinceTap < TAP_RING_MS) {
      const p = easeOutCubic(sinceTap / TAP_RING_MS);
      ctx.beginPath();
      ctx.arc(c.x, c.y, 4 + p * 18, 0, Math.PI * 2);
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = c.opacity * (1 - p);
      ctx.stroke();
      ctx.globalAlpha = c.opacity;
    }

    const press = c.tapAt > 0 && sinceTap < 160 ? 0.85 : 1;
    const s = c.scale * press;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    for (let i = 1; i < ARROW.length; i += 1) {
      ctx.lineTo(c.x + ARROW[i][0] * s, c.y + ARROW[i][1] * s);
    }
    ctx.closePath();
    ctx.fillStyle = c.color;
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.25;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Name tags only while a cursor is doing something, so idle cursors at the
    // edges stay out of the way of the content.
    const showTag =
      this.profile?.showTags &&
      (c.taskId !== null || (c.state === "swarming" && c.id.endsWith("1")));
    if (showTag) {
      ctx.font = TAG_FONT;
      let tw = this.tagWidths.get(c.label);
      if (tw === undefined) {
        tw = ctx.measureText(c.label).width;
        this.tagWidths.set(c.label, tw);
      }
      const w = tw + 14;
      const x = c.x + 11 * s;
      const y = c.y + 17 * s;
      ctx.beginPath();
      roundRectPath(ctx, x, y, w, 18, 9);
      ctx.fillStyle = c.color;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.textBaseline = "middle";
      ctx.fillText(c.label, x + 7, y + 9.5);
    }
    ctx.restore();
  }
}

let instance: CursorEngine | null = null;

/** The engine is a client-only singleton shared by the overlay and sections. */
export function getCursorEngine() {
  if (!instance) {
    instance = new CursorEngine();
    // Handy for poking at the engine from DevTools while developing.
    if (
      process.env.NODE_ENV === "development" &&
      typeof window !== "undefined"
    ) {
      (window as unknown as { cursorEngine: CursorEngine }).cursorEngine =
        instance;
    }
  }
  return instance;
}
