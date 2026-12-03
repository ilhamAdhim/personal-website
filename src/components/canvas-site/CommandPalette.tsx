import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { Dialog } from "radix-ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

import { socialIcons } from "components/PortfolioSection/SocialList";
import { scrollToTarget } from "lib/motion/useSmoothScroll";
import { getCursorEngine } from "lib/self-build/cursorEngine";
import { cn } from "lib/utils";

import { CAST_THEME_EVENT } from "./night/ThemeSpell";
import { HIDE_SKETCHES_KEY } from "./SketchCaption";

export const OPEN_PALETTE_EVENT = "canvas:open-palette";

interface Command {
  id: string;
  label: string;
  keywords: string;
  run: () => void;
}

const email = socialIcons.find((s) => s.email)?.email ?? "";

/**
 * ⌘K / Ctrl+K command menu. Commands that point at home-page sections
 * navigate home first when used from another page.
 */
const CommandPalette = () => {
  const { t } = useTranslation("canvas");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [toast, setToast] = useState("");
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  const goSection = useCallback(
    (hash: string) => {
      if (router.pathname === "/") scrollToTarget(hash);
      else router.push(`/${hash}`);
    },
    [router]
  );

  const commands = useMemo<Command[]>(
    () => [
      {
        id: "home",
        label: t("palette.goHome"),
        keywords: "home top beranda",
        run: () => goSection("#home"),
      },
      {
        id: "work",
        label: t("palette.goWork"),
        keywords: "work projects karya",
        run: () => goSection("#work"),
      },
      {
        id: "history",
        label: t("palette.goHistory"),
        keywords: "history experience career riwayat",
        run: () => goSection("#history"),
      },
      {
        id: "contact",
        label: t("palette.goContact"),
        keywords: "contact hire kontak",
        run: () => goSection("#contact"),
      },
      {
        id: "projects",
        label: t("palette.openProjects"),
        keywords: "projects all",
        run: () => router.push("/projects"),
      },
      {
        id: "blog",
        label: t("palette.openBlog"),
        keywords: "blog writing posts",
        run: () => router.push("/blog"),
      },
      {
        id: "about",
        label: t("palette.openAbout"),
        keywords: "about me tentang",
        run: () => router.push("/about"),
      },
      {
        id: "email",
        label: t("palette.copyEmail"),
        keywords: "email mail copy contact",
        run: () => {
          navigator.clipboard?.writeText(email).then(() => {
            setToast(t("palette.copied"));
            window.setTimeout(() => setToast(""), 1800);
          });
        },
      },
      {
        id: "language",
        label: t("palette.switchLanguage"),
        keywords: "language bahasa english indonesia",
        run: () =>
          router.push(router.asPath, router.asPath, {
            locale: router.locale === "id" ? "en" : "id",
          }),
      },
      {
        id: "theme",
        label: t("palette.theme"),
        keywords: "theme dark night day light mode tema malam",
        run: () => window.dispatchEvent(new Event(CAST_THEME_EVENT)),
      },
      {
        id: "sketches",
        label: t("palette.sketches"),
        keywords: "idle sketch sketches show figures sketsa",
        run: () => {
          try {
            sessionStorage.removeItem(HIDE_SKETCHES_KEY);
          } catch {
            // Storage unavailable: nothing to clear.
          }
          getCursorEngine().showSketches();
        },
      },
      {
        id: "rebuild",
        label: t("palette.rebuild"),
        keywords: "rebuild replay animation",
        run: () => {
          window.scrollTo(0, 0);
          window.location.reload();
        },
      },
    ],
    [goSection, router, t]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) =>
      `${c.label} ${c.keywords}`.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => setActive(0), [query, open]);

  const run = (cmd: Command | undefined) => {
    if (!cmd) return;
    setOpen(false);
    setQuery("");
    // Let the dialog close (and give focus back) before navigating.
    window.setTimeout(cmd.run, 0);
  };

  const onInputKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(filtered.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(filtered[active]);
    }
  };

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-ink/25 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content
            className="canvas-site fixed top-[18vh] left-1/2 z-[61] w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-xl bg-frame font-canvas text-ink shadow-[0_0_0_1px_var(--hairline),0_24px_60px_-12px_rgb(22_24_29/0.35)] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
            aria-describedby={undefined}
          >
            <Dialog.Title className="sr-only">
              {t("palette.title")}
            </Dialog.Title>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKey}
              placeholder={t("palette.placeholder")}
              aria-label={t("palette.placeholder")}
              aria-controls="palette-list"
              aria-activedescendant={
                filtered[active] ? `cmd-${filtered[active].id}` : undefined
              }
              className="w-full border-b border-ink/10 bg-transparent px-5 py-4 text-[17px] outline-none placeholder:text-ink-muted"
            />
            <ul
              ref={listRef}
              id="palette-list"
              role="listbox"
              className="max-h-[320px] overflow-y-auto p-2"
            >
              {filtered.length === 0 && (
                <li className="px-3 py-6 text-center text-[15px] text-ink-muted">
                  {t("palette.empty")}
                </li>
              )}
              {filtered.map((cmd, i) => (
                // Keyboard use goes through the input (arrow keys + Enter,
                // announced via aria-activedescendant); this is the mouse path.
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                <li
                  key={cmd.id}
                  id={`cmd-${cmd.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(cmd)}
                  className={cn(
                    "cursor-pointer rounded-md px-3 py-2.5 text-[15px]",
                    i === active ? "bg-select text-white" : "text-ink"
                  )}
                >
                  {cmd.label}
                </li>
              ))}
            </ul>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "pointer-events-none fixed bottom-24 left-1/2 z-[62] -translate-x-1/2 rounded-full bg-ink px-4 py-2 font-canvas text-sm text-frame transition-opacity",
          toast ? "opacity-100" : "opacity-0"
        )}
      >
        {toast}
      </div>
    </>
  );
};

export default CommandPalette;
