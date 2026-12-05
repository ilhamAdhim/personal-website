/* eslint-disable no-param-reassign -- LayerState objects are mutable animation state, tweened by GSAP and updated in place every frame. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";

import { circle, iso, roundedRect, silhouette, toPath } from "lib/isometric";
import { getGsap, prefersReducedMotion } from "lib/motion/gsap";
import { getCursorEngine } from "lib/self-build/cursorEngine";

/* ------------------------------------------------------------------ */
/* The figure: an exploded web page, drawn in hairlines                */
/* ------------------------------------------------------------------ */

interface Slab {
  x: number;
  y: number;
  w: number;
  d: number;
  r: number;
  t: number;
  accent?: boolean;
}

interface LayerDef {
  label: string;
  slabs: Slab[];
  /** Detail strokes on the layer's plane: [points, closed]. */
  details: [[number, number][], boolean][];
  /** Where the layer starts before a cursor drags it in (world units). */
  from: { dx: number; dy: number; dz: number };
}

const line = (pts: [number, number][]): [[number, number][], boolean] => [
  pts,
  false,
];
const shape = (pts: [number, number][]): [[number, number][], boolean] => [
  pts,
  true,
];

const card = (x: number): Slab => ({ x, y: 34, w: 86, d: 62, r: 7, t: 4 });

const LAYERS: LayerDef[] = [
  {
    label: "Page",
    slabs: [{ x: -150, y: -110, w: 300, d: 220, r: 12, t: 7 }],
    details: [shape(roundedRect(-138, -98, 276, 196, 6))],
    from: { dx: 0, dy: 0, dz: 0 },
  },
  {
    label: "Navbar",
    slabs: [{ x: -140, y: -100, w: 280, d: 24, r: 7, t: 4 }],
    details: [
      shape(circle(-122, -88, 5, 18)),
      line([
        [40, -88],
        [60, -88],
      ]),
      line([
        [72, -88],
        [92, -88],
      ]),
      line([
        [104, -88],
        [124, -88],
      ]),
    ],
    from: { dx: -30, dy: -120, dz: 70 },
  },
  {
    label: "Headline",
    slabs: [{ x: -140, y: -62, w: 140, d: 62, r: 6, t: 4 }],
    details: [
      shape(roundedRect(-128, -54, 96, 9, 4.5)),
      shape(roundedRect(-128, -41, 72, 9, 4.5)),
      line([
        [-128, -24],
        [-40, -24],
      ]),
      line([
        [-128, -16],
        [-62, -16],
      ]),
    ],
    from: { dx: -130, dy: 20, dz: 40 },
  },
  {
    label: "Media",
    slabs: [{ x: 10, y: -62, w: 130, d: 84, r: 8, t: 5 }],
    details: [
      shape(circle(112, -42, 9, 20)),
      line([
        [22, 12],
        [52, -22],
        [72, 0],
        [94, -24],
        [128, 12],
      ]),
    ],
    from: { dx: 120, dy: -30, dz: 60 },
  },
  {
    label: "Cards",
    slabs: [card(-140), card(-43), card(54)],
    details: [-140, -43, 54].flatMap((x) => [
      line([
        [x + 10, 48],
        [x + 62, 48],
      ]),
      line([
        [x + 10, 58],
        [x + 46, 58],
      ]),
    ]),
    from: { dx: 20, dy: 120, dz: 24 },
  },
  {
    label: "Button",
    slabs: [{ x: -140, y: 6, w: 58, d: 18, r: 9, t: 4, accent: true }],
    details: [],
    from: { dx: -120, dy: 100, dz: 90 },
  },
];

const SPACING = 50;
// Theme tokens (see globals.css), so the figure follows day/night.
const INK = "var(--color-ink)";
const SELECT = "var(--color-select)";

interface LayerState {
  draw: number;
  fill: number;
  content: number;
  dx: number;
  dy: number;
  dz: number;
  lift: number;
  liftV: number;
  mode: "none" | "approach" | "draw" | "grip";
  cursor: string | null;
}

const finalState = (): LayerState => ({
  draw: 1,
  fill: 1,
  content: 1,
  dx: 0,
  dy: 0,
  dz: 0,
  lift: 0,
  liftV: 0,
  mode: "none",
  cursor: null,
});

export interface FigureProgress {
  /** 0 = exploded, 1 = flattened into one page ("shipped"). */
  collapse: number;
}

interface Geometry {
  sides: { d: string; t: number; accent: boolean }[];
  verticals: string;
  tops: { d: string; accent: boolean }[];
  outline: string;
  details: string;
  anchor: { x: number; y: number };
  labelAt: { x: number; y: number };
  /** Outer left/right silhouette points, where the drop guides start. */
  guideFrom: { x: number; y: number }[];
  depth: number;
}

function buildGeometry(layer: LayerDef): Geometry {
  const polys = layer.slabs.map((s) => roundedRect(s.x, s.y, s.w, s.d, s.r));
  let verticals = "";
  polys.forEach((poly, i) => {
    const { left, right, bottom } = silhouette(poly);
    const { t } = layer.slabs[i];
    [left, right, bottom].forEach((p) => {
      verticals += `M${p.x.toFixed(2)} ${p.y.toFixed(2)} L${p.x.toFixed(2)} ${(
        p.y + t
      ).toFixed(2)} `;
    });
  });
  const first = silhouette(polys[0]);
  const rightMost = polys
    .map((p) => silhouette(p).right)
    .reduce((a, b) => (b.x > a.x ? b : a));
  return {
    sides: polys.map((poly, i) => ({
      d: toPath(poly),
      t: layer.slabs[i].t,
      accent: !!layer.slabs[i].accent,
    })),
    verticals,
    tops: polys.map((poly, i) => ({
      d: toPath(poly),
      accent: !!layer.slabs[i].accent,
    })),
    outline: polys.map((poly) => toPath(poly)).join(" "),
    details: layer.details
      .map(([pts, closed]) => toPath(pts, closed))
      .join(" "),
    anchor: first.bottom,
    labelAt: rightMost,
    guideFrom: [
      polys
        .map((p) => silhouette(p).left)
        .reduce((a, b) => (b.x < a.x ? b : a)),
      rightMost,
    ],
    depth: Math.max(...layer.slabs.map((sl) => sl.t)),
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/*
 * Camera. Exploded, the figure needs headroom for the floating layers; once
 * flat, that headroom is empty (a big gap on phones). So the view zooms from
 * the exploded framing to a tight frame around the flat page as it collapses.
 */
type View = [number, number, number, number];
const EXPLODED_VIEW: View = [-245, -415, 490, 565];
const FLAT_VIEW: View = (() => {
  const page = LAYERS[0].slabs[0];
  const pts = [
    iso(page.x, page.y),
    iso(page.x + page.w, page.y),
    iso(page.x, page.y + page.d),
    iso(page.x + page.w, page.y + page.d),
  ];
  const pad = 28;
  const minX = Math.min(...pts.map((p) => p.x)) - pad;
  const maxX = Math.max(...pts.map((p) => p.x)) + pad;
  const minY = Math.min(...pts.map((p) => p.y)) - pad;
  const maxY = Math.max(...pts.map((p) => p.y)) + page.t + pad;
  return [minX, minY, maxX - minX, maxY - minY];
})();
const viewAt = (t: number) =>
  EXPLODED_VIEW.map((a, i) => (a + (FLAT_VIEW[i] - a) * t).toFixed(2)).join(
    " "
  );

/** Space the fixed floating toolbar covers in the one-column layout. */
const TOOLBAR_CLEARANCE = 88;

export interface HairlineFigureProps {
  progress: MutableRefObject<FigureProgress>;
}

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * The hero figure. On load the builder cursors construct it together: each
 * one draws a layer's outline (riding the stroke tip), then grabs the layer
 * and drags it into the stack. Afterwards, hovering lifts and names a layer,
 * cursors drop by now and then to nudge one, and scrolling flattens it.
 * Plain SVG and springs; no 3D library.
 */
const HairlineFigure = ({ progress }: HairlineFigureProps) => {
  const geometry = useMemo(() => LAYERS.map(buildGeometry), []);
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const groupRefs = useRef<(SVGGElement | null)[]>([]);
  const outlineRefs = useRef<(SVGPathElement | null)[]>([]);
  const detailRefs = useRef<(SVGPathElement | null)[]>([]);
  const solidRefs = useRef<(SVGGElement | null)[]>([]);
  const labelRefs = useRef<(SVGGElement | null)[]>([]);
  const guideRefs = useRef<(SVGPathElement | null)[]>([]);
  const states = useRef<LayerState[]>(LAYERS.map(finalState));
  const hovered = useRef(-1);

  // Hidden-start state is applied before paint, and only when the page will
  // animate; without JS the figure renders finished.
  useIsoLayoutEffect(() => {
    const animate =
      document.documentElement.getAttribute("data-anim-ready") === "true" &&
      !prefersReducedMotion();
    if (!animate) return;
    states.current.forEach((s, i) => {
      Object.assign(s, {
        draw: 0,
        fill: 0,
        content: 0,
        ...LAYERS[i].from,
      });
      // Paint the starting pose now, before the first frame.
      const p = iso(s.dx, s.dy, i * SPACING + s.dz);
      groupRefs.current[i]?.setAttribute(
        "transform",
        `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`
      );
      const outline = outlineRefs.current[i];
      if (outline) outline.style.strokeDashoffset = "1";
      const details = detailRefs.current[i];
      if (details) details.style.strokeDashoffset = "1";
      const solid = solidRefs.current[i];
      if (solid) solid.style.opacity = "0";
    });
  }, []);

  useEffect(() => {
    const { gsap } = getGsap();
    const engine = getCursorEngine();
    const reduced = prefersReducedMotion();
    const animate =
      document.documentElement.getAttribute("data-anim-ready") === "true" &&
      !reduced;
    let visible = true;
    let time = 0;
    // Scrolling flattens the figure only once it has been built; until then
    // the cursors are still dragging layers in. Eases in after the build.
    const gate = { open: animate ? 0 : 1 };

    const toClient = (el: SVGGraphicsElement, x: number, y: number) => {
      const m = el.getScreenCTM();
      if (!m) return null;
      return new DOMPoint(x, y).matrixTransform(m);
    };

    /** Hover lift spring; returns the layer's height above the page. */
    const updateLift = (
      s: LayerState,
      i: number,
      collapse: number,
      spacing: number
    ) => {
      const target = hovered.current === i && collapse < 0.05 ? 18 : 0;
      s.liftV += (target - s.lift) * 0.16;
      s.liftV *= 0.72;
      s.lift += s.liftV;
      const float = reduced ? 0 : Math.sin(time * 1.3 + i * 0.8) * 2.2;
      return i * spacing + s.dz + s.lift + float * (1 - collapse);
    };

    /** Writes one layer's transform, strokes, fills, guide and label. */
    const paintLayer = (
      s: LayerState,
      i: number,
      z: number,
      collapse: number
    ) => {
      const p = iso(s.dx, s.dy, z);
      groupRefs.current[i]?.setAttribute(
        "transform",
        `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`
      );
      const outline = outlineRefs.current[i];
      if (outline) {
        outline.style.strokeDashoffset = `${1 - s.draw}`;
        outline.style.stroke =
          s.mode === "grip" || hovered.current === i ? SELECT : INK;
      }
      const details = detailRefs.current[i];
      if (details) details.style.strokeDashoffset = `${1 - s.content}`;
      const solid = solidRefs.current[i];
      if (solid) solid.style.opacity = `${s.fill}`;
      const label = labelRefs.current[i];
      if (label) {
        label.style.opacity =
          hovered.current === i && collapse < 0.05 ? "1" : "0";
      }

      // Exploded-view guides: dotted drops from the layer to the page.
      const guide = guideRefs.current[i];
      if (guide) {
        const drop = Math.max(0, i * SPACING * (1 - collapse) + s.dz + s.lift);
        const { guideFrom, depth } = geometry[i];
        guide.setAttribute(
          "d",
          guideFrom
            .map(
              (g) =>
                `M${g.x.toFixed(1)} ${(g.y + depth).toFixed(1)} L${g.x.toFixed(
                  1
                )} ${(g.y + depth + drop - 7).toFixed(1)}`
            )
            .join(" ")
        );
        guide.style.opacity = `${(s.fill * (1 - collapse) * 0.55).toFixed(3)}`;
      }
      return outline;
    };

    /** Points this layer's cursor at the stroke tip or the grab handle. */
    const steer = (
      s: LayerState,
      i: number,
      outline: SVGPathElement | null | undefined
    ) => {
      if (!s.cursor || !outline) return;
      if (s.mode === "approach" || s.mode === "draw") {
        const len = outline.getTotalLength();
        const at = outline.getPointAtLength(
          s.mode === "draw" ? len * s.draw : 0
        );
        const c = toClient(outline, at.x, at.y);
        if (c) engine.steerCursor(s.cursor, c.x, c.y);
      } else if (s.mode === "grip") {
        const g = groupRefs.current[i];
        const a = geometry[i].anchor;
        const c = g ? toClient(g, a.x, a.y) : null;
        if (c) engine.steerCursor(s.cursor, c.x, c.y, true);
      }
    };

    const render = () => {
      const collapse = clamp01(progress.current.collapse) * gate.open;
      svgRef.current?.setAttribute("viewBox", viewAt(smooth(collapse)));
      const spacing = SPACING * (1 - collapse);
      // deltaRatio is NaN until GSAP's ticker has ticked once, and this first
      // render can run before that; one NaN would poison the clock for good.
      const ratio = gsap.ticker.deltaRatio(60);
      time += (Number.isFinite(ratio) ? ratio : 1) / 60;

      states.current.forEach((s, i) => {
        const z = updateLift(s, i, collapse, spacing);
        const outline = paintLayer(s, i, z, collapse);
        steer(s, i, outline);
      });
    };

    const tick = () => {
      if (visible) render();
    };
    gsap.ticker.add(tick);
    render();

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    if (wrapRef.current) io.observe(wrapRef.current);

    /* ---------- pointer: hovering lifts and names a layer ---------- */
    const wrap = wrapRef.current;
    const onMove = (e: PointerEvent) => {
      let hit = -1;
      for (let i = LAYERS.length - 1; i >= 0; i -= 1) {
        const path = outlineRefs.current[i];
        const m = path?.getScreenCTM();
        if (path && m) {
          const local = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            m.inverse()
          );
          if (path.isPointInFill(local)) {
            hit = i;
            break;
          }
        }
      }
      hovered.current = hit;
    };
    const onLeave = () => {
      hovered.current = -1;
    };
    wrap?.addEventListener("pointermove", onMove);
    wrap?.addEventListener("pointerleave", onLeave);

    /* ---------- the build: cursors construct the figure ---------- */
    const timelines: gsap.core.Timeline[] = [];
    const claimed: string[] = [];
    let nudgeCall: gsap.core.Tween | null = null;

    const releaseAll = () => {
      states.current.forEach((s) => {
        if (s.cursor) engine.releaseCursor(s.cursor);
        Object.assign(s, { cursor: null, mode: "none" });
      });
      claimed.forEach((id) => engine.releaseCursor(id));
      claimed.length = 0;
    };

    const scheduleNudge = () => {
      nudgeCall = gsap.delayedCall(5 + Math.random() * 4, () => {
        const busy =
          !visible ||
          hovered.current !== -1 ||
          progress.current.collapse > 0.02 ||
          engine.isSkipped;
        if (!busy) {
          const i = 1 + Math.floor(Math.random() * (LAYERS.length - 1));
          const s = states.current[i];
          const g = groupRefs.current[i];
          const a = geometry[i].anchor;
          const at = g ? toClient(g, a.x, a.y) : null;
          const [id] = at ? engine.claimCursors(1, at.x, at.y) : [];
          if (id) {
            claimed.push(id);
            s.cursor = id;
            s.mode = "grip";
            const push = (Math.random() > 0.5 ? 1 : -1) * 26;
            const tl = gsap.timeline({
              onComplete: () => {
                s.mode = "none";
                s.cursor = null;
                engine.releaseCursor(id);
              },
            });
            tl.call(() => engine.tapCursor(id), [], 0.55)
              .to(
                s,
                { dz: 30, dx: push, duration: 0.45, ease: "power2.out" },
                0.6
              )
              .to(
                s,
                { dz: 0, dx: 0, duration: 0.7, ease: "power3.inOut" },
                1.35
              );
            timelines.push(tl);
          }
        }
        scheduleNudge();
      });
    };

    let offSkip = () => {};
    let buildIo: IntersectionObserver | null = null;
    let buildFallback: gsap.core.Tween | null = null;
    let buildStarted = false;
    const startBuild = () => {
      if (buildStarted) return;
      buildStarted = true;
      buildIo?.disconnect();
      buildFallback?.kill();
      if (engine.isSkipped) return;
      engine.setExternalBusy("hero", true);
      const box = wrap?.getBoundingClientRect();
      const ids = box
        ? engine.claimCursors(
            LAYERS.length,
            box.left + box.width / 2,
            box.top + box.height / 2
          )
        : [];
      claimed.push(...ids);

      const tl = gsap.timeline({
        delay: 0.15,
        onComplete: () => {
          releaseAll();
          engine.setExternalBusy("hero", false);
          gsap.to(gate, { open: 1, duration: 0.6, ease: "power2.out" });
          scheduleNudge();
        },
      });
      timelines.push(tl);

      states.current.forEach((s, i) => {
        const start = 0.25 + i * 0.2;
        const id = ids[i] ?? null;
        tl.call(
          () => {
            s.cursor = id;
            s.mode = "approach";
          },
          [],
          Math.max(0, start - 0.25)
        );
        tl.call(
          () => {
            s.mode = "draw";
          },
          [],
          start
        );
        tl.to(s, { draw: 1, duration: 0.6, ease: "power1.inOut" }, start);
        let settled = start + 0.6;
        if (i > 0) {
          // Grab the layer and drag it into the stack.
          tl.call(
            () => {
              s.mode = "grip";
              if (id) engine.tapCursor(id);
            },
            [],
            settled + 0.02
          );
          tl.to(
            s,
            { dx: 0, dy: 0, dz: 0, duration: 0.7, ease: "power3.inOut" },
            settled + 0.08
          );
          settled += 0.8;
        }
        tl.call(
          () => {
            s.mode = "none";
            if (id) engine.releaseCursor(id);
            s.cursor = null;
          },
          [],
          settled
        );
        tl.to(s, { fill: 1, content: 1, duration: 0.45 }, settled - 0.1);
      });
    };

    if (animate) {
      offSkip = engine.onSkip(() => {
        buildIo?.disconnect();
        buildFallback?.kill();
        timelines.forEach((t) => t.progress(1).kill());
        states.current.forEach((s) => Object.assign(s, finalState()));
        releaseAll();
        gate.open = 1;
      });
      // Build where it can be seen: once the figure is (nearly) all on
      // screen, clear of the floating toolbar in the one-column layout.
      // On a tall enough screen that is straight away.
      const oneColumn = window.innerWidth < 1024;
      buildIo = new IntersectionObserver(
        ([entry]) => {
          if (entry.intersectionRatio >= (oneColumn ? 0.9 : 0.6)) startBuild();
        },
        {
          rootMargin: oneColumn ? `0px 0px -${TOOLBAR_CLEARANCE}px 0px` : "0px",
          threshold: [0, 0.25, 0.5, 0.6, 0.75, 0.9, 1],
        }
      );
      if (wrap) buildIo.observe(wrap);
      // Never leave it unbuilt for long if the visitor does not scroll.
      buildFallback = gsap.delayedCall(6, startBuild);
    } else if (!reduced) {
      scheduleNudge();
    }

    return () => {
      offSkip();
      buildIo?.disconnect();
      buildFallback?.kill();
      gsap.ticker.remove(tick);
      io.disconnect();
      wrap?.removeEventListener("pointermove", onMove);
      wrap?.removeEventListener("pointerleave", onLeave);
      timelines.forEach((t) => t.kill());
      nudgeCall?.kill();
      releaseAll();
      engine.setExternalBusy("hero", false);
    };
  }, [geometry, progress]);

  return (
    <div ref={wrapRef} className="h-full w-full">
      <svg
        ref={svgRef}
        viewBox={EXPLODED_VIEW.join(" ")}
        className="h-full w-full overflow-visible"
        aria-hidden="true"
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {LAYERS.map((layer, i) => {
          const g = geometry[i];
          return (
            <g
              key={layer.label}
              ref={(el) => {
                groupRefs.current[i] = el;
              }}
            >
              {i > 0 && (
                <path
                  ref={(el) => {
                    guideRefs.current[i] = el;
                  }}
                  style={{ stroke: SELECT, opacity: 0 }}
                  strokeWidth={1}
                  strokeDasharray="2 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <g
                ref={(el) => {
                  solidRefs.current[i] = el;
                }}
              >
                {g.sides.map((side) => (
                  <path
                    key={`side-${side.d.slice(0, 24)}`}
                    d={side.d}
                    transform={`translate(0 ${side.t})`}
                    style={{
                      fill: side.accent
                        ? "var(--color-accent-side)"
                        : "var(--color-side)",
                      stroke: "var(--crease)",
                    }}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <path
                  d={g.verticals}
                  style={{ stroke: "var(--crease)" }}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
                {g.tops.map((top) => (
                  <path
                    key={`top-${top.d.slice(0, 24)}`}
                    d={top.d}
                    style={{
                      fill: top.accent ? SELECT : "var(--color-frame)",
                    }}
                  />
                ))}
              </g>
              <path
                ref={(el) => {
                  outlineRefs.current[i] = el;
                }}
                d={g.outline}
                pathLength={1}
                strokeDasharray="1 1"
                style={{ stroke: INK }}
                strokeWidth={1.15}
                vectorEffect="non-scaling-stroke"
              />
              {g.details && (
                <path
                  ref={(el) => {
                    detailRefs.current[i] = el;
                  }}
                  d={g.details}
                  pathLength={1}
                  strokeDasharray="1 1"
                  style={{ stroke: "var(--crease-strong)" }}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <g
                ref={(el) => {
                  labelRefs.current[i] = el;
                }}
                style={{ opacity: 0, transition: "opacity 150ms" }}
                transform={`translate(${(g.labelAt.x + 10).toFixed(1)} ${(
                  g.labelAt.y - 9
                ).toFixed(1)})`}
              >
                <rect
                  width={layer.label.length * 6.6 + 14}
                  height={18}
                  rx={4}
                  style={{ fill: SELECT }}
                />
                <text x={7} y={12.5} fill="#fff" fontSize={11} fontWeight={600}>
                  {layer.label}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default HairlineFigure;
