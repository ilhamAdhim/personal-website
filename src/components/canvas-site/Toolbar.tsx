import {
  ChevronDown,
  House,
  LayoutGrid,
  Menu,
  PenLine,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { cn } from "lib/utils";

interface Tool {
  href: string;
  label: string;
  icon: ReactNode;
  match: (path: string) => boolean;
}

const HIDDEN_KEY = "canvas-toolbar-hidden";

/**
 * The site navigation, styled as a design tool's bottom toolbar. On phones
 * it can be tucked away (it would otherwise cover pinned animations) and
 * brought back with a small button; the choice lasts for the visit.
 */
const Toolbar = () => {
  const { t } = useTranslation("canvas");
  const { pathname } = useRouter();
  const [hidden, setHidden] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // The toolbar only tucks away on phones (max-sm: classes). There, make it
  // inert so it can't be tabbed into; React 18 doesn't know the attribute.
  useEffect(() => {
    const nav = navRef.current;
    if (nav) {
      nav.inert = hidden && window.matchMedia("(max-width: 639px)").matches;
    }
  }, [hidden]);

  useEffect(() => {
    try {
      setHidden(sessionStorage.getItem(HIDDEN_KEY) === "1");
    } catch {
      // Storage unavailable: start visible.
    }
  }, []);

  const toggle = (next: boolean) => {
    setHidden(next);
    try {
      sessionStorage.setItem(HIDDEN_KEY, next ? "1" : "0");
    } catch {
      // Not persisted; still applies now.
    }
  };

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
    <>
      <nav
        ref={navRef}
        aria-label={t("nav.label")}
        className={cn(
          "fixed bottom-4 left-1/2 z-[55] flex -translate-x-1/2 items-center gap-1 rounded-xl bg-frame p-1.5 shadow-[0_0_0_1px_var(--hairline),0_8px_24px_-8px_rgb(22_24_29/0.3)] transition-[transform,opacity] duration-300 ease-out",
          hidden &&
            "max-sm:pointer-events-none max-sm:translate-y-[calc(100%+24px)] max-sm:opacity-0"
        )}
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
        {/* The ⌘K button is hidden for now; the shortcut still opens the menu. */}
        <span
          aria-hidden="true"
          className="mx-1 h-6 w-px bg-ink/10 sm:hidden"
        />
        <button
          type="button"
          onClick={() => toggle(true)}
          aria-label={t("nav.hide")}
          title={t("nav.hide")}
          className="flex h-10 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-ink/[0.06] hover:text-ink sm:hidden"
        >
          <ChevronDown size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </nav>
      <button
        type="button"
        onClick={() => toggle(false)}
        aria-label={t("nav.show")}
        title={t("nav.show")}
        tabIndex={hidden ? 0 : -1}
        className={cn(
          "fixed right-4 bottom-4 z-[55] flex h-11 w-11 items-center justify-center rounded-full bg-frame text-ink shadow-[0_0_0_1px_var(--hairline),0_8px_24px_-8px_rgb(22_24_29/0.3)] transition-[transform,opacity] duration-300 sm:hidden",
          hidden
            ? "scale-100 opacity-100"
            : "pointer-events-none scale-75 opacity-0"
        )}
      >
        <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </>
  );
};

export default Toolbar;
