import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import { useTranslation } from "next-i18next";
import type { ReactNode } from "react";

import CommandPalette from "components/canvas-site/CommandPalette";
import SketchCaption from "components/canvas-site/SketchCaption";
import Toolbar from "components/canvas-site/Toolbar";
import TopBar from "components/canvas-site/TopBar";
import CursorCanvasOverlay from "components/self-build/CursorCanvasOverlay";
import { ensureCanvasStrings } from "lib/i18n/canvasStrings";
import { useSmoothScroll } from "lib/motion/useSmoothScroll";
import { cn } from "lib/utils";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
  variable: "--font-bricolage",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

/**
 * The "canvas" shell for portfolio pages: dotted canvas background,
 * file-name top bar, bottom toolbar navigation, ⌘K menu, smooth scrolling
 * and the shared cursor overlay. Wedding pages keep their own layouts.
 */
const PortfolioLayout = ({ children }: { children: ReactNode }) => {
  const { t, i18n } = useTranslation("canvas");
  ensureCanvasStrings(i18n);
  useSmoothScroll();

  return (
    <div
      className={cn(
        bricolage.variable,
        jetbrains.variable,
        "canvas-site canvas-dots min-h-screen font-canvas text-ink antialiased"
      )}
    >
      <TopBar />
      <CursorCanvasOverlay />
      <SketchCaption />
      <main className="mx-auto w-full max-w-[1320px] px-3 pt-20 pb-32 sm:px-6">
        {children}
      </main>
      <footer className="px-6 pb-28 text-center text-[13px] text-ink-muted">
        {t("footer")} © {new Date().getFullYear()} Muhammad Ilham Adhim
      </footer>
      <Toolbar />
      <CommandPalette />
    </div>
  );
};

export default PortfolioLayout;
