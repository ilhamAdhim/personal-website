import { useTranslation } from "next-i18next";
import { useEffect, useMemo, useRef } from "react";

import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import { getGsap, prefersReducedMotion } from "lib/motion/gsap";

import Frame from "./Frame";

type TokenKind = "kw" | "tag" | "str" | "fn" | "plain" | "punct";

interface Token {
  text: string;
  kind: TokenKind;
}

const TOKEN_CLASS: Record<TokenKind, string> = {
  kw: "text-[#A259FF]",
  tag: "text-[#0D99FF]",
  fn: "text-[#F24E1E]",
  str: "text-[#0A9F62]",
  punct: "text-ink-muted",
  plain: "text-ink",
};

/** Wraps prose to a code-editor width. */
function wrap(text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  text.split(/\s+/).forEach((word) => {
    if ((line + word).length > width && line) {
      lines.push(line.trimEnd());
      line = "";
    }
    line += `${word} `;
  });
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

/** The JSX that renders this very section, as syntax-coloured tokens. */
function buildSource(heading: string, body: string): Token[] {
  const tk = (text: string, kind: TokenKind = "plain"): Token => ({
    text,
    kind,
  });
  const tokens: Token[] = [
    tk("export ", "kw"),
    tk("function ", "kw"),
    tk("About", "fn"),
    tk("() {\n  ", "punct"),
    tk("return ", "kw"),
    tk("(\n    <", "punct"),
    tk("section", "tag"),
    tk(">\n      <", "punct"),
    tk("h2", "tag"),
    tk(">", "punct"),
    tk(heading),
    tk("</", "punct"),
    tk("h2", "tag"),
    tk(">\n      <", "punct"),
    tk("p", "tag"),
    tk(">\n", "punct"),
  ];
  wrap(body, 46).forEach((line) => tokens.push(tk(`        ${line}\n`, "str")));
  tokens.push(
    tk("      </", "punct"),
    tk("p", "tag"),
    tk(">\n    </", "punct"),
    tk("section", "tag"),
    tk(">\n  );\n}", "punct")
  );
  return tokens;
}

/**
 * Pinned while you scroll: the paragraph lights up word by word and the
 * editor beside it types the component that renders it, in step.
 */
const AboutSection = () => {
  const { t } = useTranslation("canvas");
  const heading = t("about.heading");
  const body = t("about.body");
  const tokens = useMemo(() => buildSource(heading, body), [heading, body]);
  const total = useMemo(
    () => tokens.reduce((n, tok) => n + tok.text.length, 0),
    [tokens]
  );

  const frameRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const codeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const code = codeRef.current;
    const spans = code
      ? Array.from(code.querySelectorAll<HTMLSpanElement>("[data-tok]"))
      : [];
    const typeTo = (count: number) => {
      let left = count;
      spans.forEach((span, i) => {
        const full = tokens[i].text;
        const shown = Math.max(0, Math.min(full.length, left));
        // eslint-disable-next-line no-param-reassign
        span.textContent = full.slice(0, shown);
        left -= full.length;
      });
    };

    if (prefersReducedMotion()) {
      typeTo(total);
      return undefined;
    }

    const { gsap, SplitText } = getGsap();
    typeTo(0);
    const ctx = gsap.context(() => {
      const split = new SplitText(bodyRef.current, { type: "words" });
      const state = { typed: 0 };
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: frameRef.current,
          start: "top top+=72",
          end: "+=120%",
          scrub: 0.4,
          pin: true,
          // The page column is a flex container, where GSAP defaults this off.
          pinSpacing: true,
        },
      });
      tl.fromTo(
        split.words,
        { opacity: 0.14 },
        { opacity: 1, stagger: 0.05, ease: "none" },
        0
      );
      tl.to(
        state,
        {
          typed: total,
          ease: "none",
          duration: tl.duration(),
          onUpdate: () => typeTo(Math.round(state.typed)),
        },
        0
      );
    }, frameRef);
    return () => {
      ctx.revert();
      typeTo(total);
    };
  }, [tokens, total]);

  return (
    <Frame ref={frameRef} id="about" name={t("about.frame")}>
      <BuildStageSection className="grid min-h-[calc(100svh-8rem)] grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:items-center lg:p-14">
        <div className="lg:col-span-6">
          <BuildPrimitive mode="typewriter">
            <h2 className="mb-6 w-fit text-[clamp(1.1rem,1.4vw,1.25rem)] font-medium text-ink-muted">
              {heading}
            </h2>
          </BuildPrimitive>
          <p
            ref={bodyRef}
            className="text-[clamp(1.35rem,2.3vw,2.1rem)] leading-[1.2] font-semibold tracking-[-0.02em]"
          >
            {body}
          </p>
        </div>
        <BuildPrimitive mode="wireframe" delay={200}>
          <figure className="overflow-hidden rounded-lg bg-code shadow-[0_0_0_1px_var(--hairline)] lg:col-span-6">
            <figcaption className="flex items-center gap-2 border-b border-ink/10 px-4 py-2.5 font-code text-[12px] text-ink-muted">
              <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
              <span className="ml-2">{t("about.file")}</span>
            </figcaption>
            <pre className="min-h-[360px] overflow-x-auto p-5 font-code text-[12.5px] leading-[1.7] sm:text-[13.5px]">
              <code ref={codeRef} aria-hidden="true">
                {tokens.map((tok, i) => (
                  <span
                    // eslint-disable-next-line react/no-array-index-key
                    key={i}
                    data-tok=""
                    className={TOKEN_CLASS[tok.kind]}
                  >
                    {tok.text}
                  </span>
                ))}
                <span className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-select" />
              </code>
            </pre>
          </figure>
        </BuildPrimitive>
      </BuildStageSection>
    </Frame>
  );
};

export default AboutSection;
