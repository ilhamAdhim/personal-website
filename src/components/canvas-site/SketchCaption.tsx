import { EyeOff, Shuffle } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "next-i18next";
import { useEffect, useRef, useState } from "react";

import { ownerTime, sketchFacts } from "data/sketchFacts";
import { getCursorEngine } from "lib/self-build/cursorEngine";
import { setKeyFocus, sketchArea } from "lib/self-build/idleSketch";
import type { SketchState } from "lib/self-build/idleSketch";

export const HIDE_SKETCHES_KEY = "canvas-sketches-hidden";
const HIDE_KEY = HIDE_SKETCHES_KEY;

/**
 * The HTML half of an idle sketch: the cursors draw the figure on the
 * canvas, and this caption says what it stands for, links to it, and lets
 * visitors deal another one or turn sketches off. Hovering slows the figure.
 */
const SketchCaption = () => {
  const { t } = useTranslation("canvas");
  const [state, setState] = useState<SketchState | null>(null);
  const [shown, setShown] = useState<SketchState | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number } | null>(
    null
  );
  const [captionH, setCaptionH] = useState<number | null>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const box = viewport
    ? sketchArea(viewport.w, viewport.h, captionH ?? undefined)
    : null;

  useEffect(() => {
    const engine = getCursorEngine();
    try {
      if (sessionStorage.getItem(HIDE_KEY)) engine.dismissSketches();
    } catch {
      // Storage unavailable: sketches stay on.
    }
    const measure = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    engine.setSketchLabel(t("sketch.label"));
    const off = engine.onSketch((s) => {
      setState(s);
      if (s) setShown(s);
    });
    return () => {
      off();
      window.removeEventListener("resize", measure);
      engine.setSketchHover(false);
    };
  }, [t]);

  // The keyboard sketch: step through the keys, one sentence per tech.
  const [keyIndex, setKeyIndex] = useState(0);
  useEffect(() => {
    if (state?.topic !== "stack") {
      setKeyFocus(-1);
      return undefined;
    }
    setKeyIndex(0);
    setKeyFocus(0);
    const id = window.setInterval(() => {
      setKeyIndex((i) => {
        const next = (i + 1) % Math.min(5, sketchFacts.stack.length);
        setKeyFocus(next);
        return next;
      });
    }, 2600);
    return () => {
      window.clearInterval(id);
      setKeyFocus(-1);
    };
  }, [state]);

  // The card grows to fit the caption: measure it and tell the canvas.
  useEffect(() => {
    const el = captionRef.current;
    if (!el) return undefined;
    const report = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      setCaptionH(h);
      getCursorEngine().setSketchCaptionHeight(h);
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [shown]);

  // Keep the last caption mounted while it fades out.
  useEffect(() => {
    if (state) return undefined;
    const id = window.setTimeout(() => setShown(null), 600);
    return () => window.clearTimeout(id);
  }, [state]);

  if (!shown || !box) return null;
  const engine = getCursorEngine();
  const key = `sketch.${shown.topic}`;

  // The numbers in the copy come from the same facts the figure draws.
  const list = (items: string[]) =>
    items.length < 2
      ? items.join("")
      : `${items.slice(0, -1).join(", ")} ${t("sketch.and")} ${items.at(-1)}`;
  const now = ownerTime();
  const pad = (n: number) => String(n).padStart(2, "0");
  const values = {
    count: sketchFacts.career.length,
    since: sketchFacts.since,
    list: list(
      shown.topic === "shipped"
        ? sketchFacts.projects.slice(0, 3)
        : sketchFacts.stack.slice(0, 5)
    ),
    time: `${pad(now.h)}:${pad(now.m)} WIB`,
  };
  let bodyKey = `${key}.body`;
  const tech = sketchFacts.stack[keyIndex] ?? "";
  const techSlug = tech.toLowerCase().replace(/[^a-z]/g, "");
  if (shown.topic === "stack") bodyKey = `${key}.why.${techSlug}`;
  if (shown.topic === "clock") {
    if (now.h < 7) bodyKey = `${key}.body_night`;
    else if (now.h < 18) bodyKey = `${key}.body_day`;
    else bodyKey = `${key}.body_evening`;
  }

  return (
    <aside
      aria-label={t("sketch.label")}
      onPointerEnter={() => engine.setSketchHover(true)}
      onPointerLeave={() => engine.setSketchHover(false)}
      className="fixed z-[51] flex flex-col justify-end transition-opacity duration-500"
      style={{
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        opacity: state ? 1 : 0,
        pointerEvents: state ? "auto" : "none",
      }}
    >
      <div ref={captionRef} className="px-3.5 pt-1 pb-3">
        <p className="pt-2.5 text-[13.5px] font-semibold text-ink">
          {t(`${key}.title`, values)}
        </p>
        <p className="mt-0.5 text-[12.5px] leading-[1.4] text-ink-muted">
          {shown.topic === "stack" && (
            <span className="font-semibold text-ink">{tech}: </span>
          )}
          {t(bodyKey, values)}
        </p>
        <div className="mt-1.5 flex items-center gap-1">
          <Link
            href={t(`${key}.href`)}
            className="mr-auto text-[12.5px] font-medium text-select underline-offset-2 hover:underline"
          >
            {t(`${key}.link`)}
          </Link>
          <button
            type="button"
            onClick={() => engine.nextSketch()}
            aria-label={t("sketch.next")}
            title={t("sketch.next")}
            className="flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:bg-ink/[0.08] hover:text-ink"
          >
            <Shuffle size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              engine.dismissSketches();
              try {
                sessionStorage.setItem(HIDE_KEY, "1");
              } catch {
                // Not persisted; still hidden for this page view.
              }
            }}
            aria-label={t("sketch.hide")}
            title={t("sketch.hide")}
            className="flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:bg-ink/[0.08] hover:text-ink"
          >
            <EyeOff size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default SketchCaption;
