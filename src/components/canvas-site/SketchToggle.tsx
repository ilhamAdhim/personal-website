import { Pencil, PencilOff } from "lucide-react";
import { useTranslation } from "next-i18next";

import {
  setSketchesEnabled,
  useSketchesEnabled,
} from "lib/self-build/sketchPref";

/**
 * Top-bar switch for idle sketches. Hidden below md, where the engine
 * never sketches anyway (its mobile breakpoint is 768px).
 */
const SketchToggle = () => {
  const { t } = useTranslation("canvas");
  const enabled = useSketchesEnabled();
  const label = enabled ? t("sketch.turnOff") : t("sketch.turnOn");

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      title={label}
      onClick={() => setSketchesEnabled(!enabled)}
      className={`hidden h-8 w-8 cursor-pointer items-center justify-center rounded hover:bg-ink/[0.08] md:flex ${
        enabled ? "text-ink" : "text-ink-muted"
      }`}
    >
      {enabled ? (
        <Pencil size={15} strokeWidth={2} aria-hidden="true" />
      ) : (
        <PencilOff size={15} strokeWidth={2} aria-hidden="true" />
      )}
    </button>
  );
};

export default SketchToggle;
