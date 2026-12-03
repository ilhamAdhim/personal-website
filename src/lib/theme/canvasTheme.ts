import { useEffect, useState } from "react";

export type CanvasTheme = "day" | "night";

const KEY = "canvas-theme";
const ATTR = "data-canvas-theme";
const EVENT = "canvas:theme";

/** The theme set before first paint by the boot script in _document. */
export function getCanvasTheme(): CanvasTheme {
  if (typeof document === "undefined") return "day";
  return document.documentElement.getAttribute(ATTR) === "night"
    ? "night"
    : "day";
}

/** Applies and remembers a theme, and tells listeners (engine, hooks). */
export function applyCanvasTheme(theme: CanvasTheme) {
  document.documentElement.setAttribute(ATTR, theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private mode: the theme just won't persist.
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: theme }));
}

export function onCanvasTheme(listener: (theme: CanvasTheme) => void) {
  const handler = (e: Event) =>
    listener((e as CustomEvent<CanvasTheme>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

/** Current theme for components; "day" during SSR. */
export function useCanvasTheme() {
  const [theme, setTheme] = useState<CanvasTheme>("day");
  useEffect(() => {
    setTheme(getCanvasTheme());
    return onCanvasTheme(setTheme);
  }, []);
  return theme;
}

/**
 * Inline script for <head>: restores the saved theme (or the system
 * preference) before first paint, so night mode never flashes white.
 */
export const THEME_BOOT = `(function(){try{var t=localStorage.getItem('${KEY}');if(!t)t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'night':'day';document.documentElement.setAttribute('${ATTR}',t);}catch(e){}})();`;
