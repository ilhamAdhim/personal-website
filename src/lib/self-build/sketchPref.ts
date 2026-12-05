import { useEffect, useState } from "react";

/** Same key the caption's old session-only "hide" used, now kept for good. */
const KEY = "canvas-sketches-hidden";
const EVENT = "canvas:sketches";

/** Whether the visitor wants idle sketches (on unless they turned them off). */
export function getSketchesEnabled() {
  try {
    return localStorage.getItem(KEY) !== "1";
  } catch {
    return true;
  }
}

/** Remembers the choice and tells listeners (the caption applies it). */
export function setSketchesEnabled(enabled: boolean) {
  try {
    if (enabled) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "1");
  } catch {
    // Private mode: the choice holds for this page view only.
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: enabled }));
}

export function onSketchesEnabled(listener: (enabled: boolean) => void) {
  const handler = (e: Event) => listener((e as CustomEvent<boolean>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

/** Current preference for components; on during SSR. */
export function useSketchesEnabled() {
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    setEnabled(getSketchesEnabled());
    return onSketchesEnabled(setEnabled);
  }, []);
  return enabled;
}
