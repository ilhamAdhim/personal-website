import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { useEffect, useState } from "react";

import ThemeSpell from "./night/ThemeSpell";
import SketchToggle from "./SketchToggle";

const COLLABORATORS = [
  { initial: "A", color: "#F24E1E" },
  { initial: "U", color: "#A259FF" },
  { initial: "B", color: "#1ABCFE" },
  { initial: "P", color: "#0ACF83" },
];

const PAGE_NAMES: Record<string, string> = {
  "/": "nav.home",
  "/projects": "nav.work",
  "/blog": "nav.blog",
  "/about": "nav.about",
  "/404": "nav.notFound",
  "/fallback": "nav.offline",
};

/** Local time, rendered only on the client so it never mismatches SSR. */
function useClock(timeZone: string) {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    });
    const update = () => setTime(fmt.format(new Date()));
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, [timeZone]);
  return time;
}

const TopBar = () => {
  const { t } = useTranslation("canvas");
  const router = useRouter();
  const time = useClock("Asia/Jakarta");
  const section = `/${router.pathname.split("/")[1] ?? ""}`;
  const pageKey = PAGE_NAMES[section] ?? "nav.home";
  const nextLocale = router.locale === "id" ? "en" : "id";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-[55] flex items-center justify-between px-4 py-3 sm:px-6">
      <Link
        href="/"
        className="pointer-events-auto rounded-md bg-frame/80 px-2.5 py-1.5 text-[14px] backdrop-blur-sm"
      >
        <span className="text-ink-muted">Ilham Adhim / </span>
        <span className="text-ink">{t(pageKey)}</span>
      </Link>

      <div className="pointer-events-auto flex items-center gap-3 rounded-md bg-frame/80 px-2.5 py-1.5 backdrop-blur-sm">
        <div
          className="hidden items-center sm:flex"
          role="img"
          aria-label={t("collaborators")}
        >
          {COLLABORATORS.map((c, i) => (
            <span
              key={c.initial}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold text-white ring-2 ring-frame"
              style={{ background: c.color, marginLeft: i === 0 ? 0 : -6 }}
            >
              {c.initial}
            </span>
          ))}
          <span className="ml-1.5 text-[12px] text-ink-muted">+12</span>
        </div>
        <span className="hidden text-[13px] text-ink-muted tabular-nums sm:inline">
          {time ?? "--:--"} {t("clock")}
        </span>
        <SketchToggle />
        <ThemeSpell />
        <Link
          href={router.asPath}
          locale={nextLocale}
          aria-label={t("language")}
          className="rounded px-1.5 text-[13px] font-medium text-ink hover:bg-ink/[0.06]"
        >
          {nextLocale.toUpperCase()}
        </Link>
      </div>
    </header>
  );
};

export default TopBar;
