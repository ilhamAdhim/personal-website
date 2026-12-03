import { Command, House, LayoutGrid, PenLine, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import type { ReactNode } from "react";

import { cn } from "lib/utils";

import { OPEN_PALETTE_EVENT } from "./CommandPalette";

interface Tool {
  href: string;
  label: string;
  icon: ReactNode;
  match: (path: string) => boolean;
}

/** The site navigation, styled as a design tool's bottom toolbar. */
const Toolbar = () => {
  const { t } = useTranslation("canvas");
  const { pathname } = useRouter();

  const tools: Tool[] = [
    {
      href: "/",
      label: t("nav.home"),
      icon: <House size={18} strokeWidth={1.75} />,
      match: (p) => p === "/",
    },
    {
      href: "/projects",
      label: t("nav.work"),
      icon: <LayoutGrid size={18} strokeWidth={1.75} />,
      match: (p) => p.startsWith("/projects"),
    },
    {
      href: "/blog",
      label: t("nav.blog"),
      icon: <PenLine size={18} strokeWidth={1.75} />,
      match: (p) => p.startsWith("/blog"),
    },
    {
      href: "/about",
      label: t("nav.about"),
      icon: <UserRound size={18} strokeWidth={1.75} />,
      match: (p) => p.startsWith("/about"),
    },
  ];

  return (
    <nav
      aria-label={t("nav.label")}
      className="fixed bottom-4 left-1/2 z-[55] flex -translate-x-1/2 items-center gap-1 rounded-xl bg-frame p-1.5 shadow-[0_0_0_1px_var(--hairline),0_8px_24px_-8px_rgb(22_24_29/0.3)]"
    >
      {tools.map((tool) => {
        const active = tool.match(pathname);
        return (
          <Link
            key={tool.href}
            href={tool.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-2 rounded-lg px-3 text-[14px] transition-colors",
              active ? "bg-select text-white" : "text-ink hover:bg-ink/[0.06]"
            )}
          >
            {tool.icon}
            <span className="hidden sm:inline">{tool.label}</span>
          </Link>
        );
      })}
      <span aria-hidden="true" className="mx-1 h-6 w-px bg-ink/10" />
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
        className="flex h-10 items-center gap-1.5 rounded-lg px-3 text-[14px] text-ink-muted hover:bg-ink/[0.06] hover:text-ink"
      >
        <Command size={16} strokeWidth={1.75} aria-hidden="true" />
        <span className="hidden sm:inline">K</span>
        <span className="sr-only">{t("nav.search")}</span>
      </button>
    </nav>
  );
};

export default Toolbar;
