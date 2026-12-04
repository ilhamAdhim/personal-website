import type { i18n as I18n } from "i18next";

import en from "../../../public/locales/en/canvas.json";
import id from "../../../public/locales/id/canvas.json";

const BUNDLES: Record<string, Record<string, unknown>> = { en, id };

/**
 * The site shell's strings ship with the code, so they are never missing:
 * not even when a long-running dev server still holds an older copy of
 * canvas.json. Runs during render, before any child asks for a string,
 * and works the same on the server and in the browser.
 */
const applied = new WeakMap<I18n, Set<string>>();

export function ensureCanvasStrings(i18n: I18n | undefined) {
  // Pages without serverSideTranslations (e.g. the built-in /500) get a stub.
  if (typeof i18n?.addResourceBundle !== "function") return;
  const lng = i18n.language in BUNDLES ? i18n.language : "en";
  const done = applied.get(i18n) ?? new Set<string>();
  if (done.has(lng)) return;
  i18n.addResourceBundle(lng, "canvas", BUNDLES[lng], true, true);
  done.add(lng);
  applied.set(i18n, done);
}
