import { useTranslation } from "next-i18next";
import { useState } from "react";

import { socialIcons } from "components/PortfolioSection/SocialList";
import BuildPrimitive from "components/self-build/BuildPrimitive";
import BuildStageSection from "components/self-build/BuildStageSection";
import SwarmFinaleCanvas from "components/self-build/SwarmFinaleCanvas";

import Frame from "./Frame";

const email = socialIcons.find((s) => s.email)?.email ?? "";
const linkedin =
  socialIcons.find((s) => s.name === "Linkedin")?.url ??
  "https://www.linkedin.com/in/muhammad-ilham-adhim/";

/** The finale: every cursor on the page converges to spell the word. */
const ContactSection = () => {
  const { t } = useTranslation("canvas");
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(email).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <Frame id="contact" name={t("finale.frame")}>
      <BuildStageSection className="flex flex-col items-center px-6 pt-10 pb-16 text-center sm:px-10 sm:pb-20">
        <SwarmFinaleCanvas word={t("finale.word")} />
        <BuildPrimitive mode="fade-snap" delay={300}>
          <p className="mt-2 max-w-[44ch] text-[clamp(1.05rem,1.6vw,1.3rem)] leading-[1.5] text-ink-muted">
            {t("finale.body")}
          </p>
        </BuildPrimitive>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <BuildPrimitive mode="paint-fill" delay={550}>
            <button
              type="button"
              onClick={copy}
              className="h-12 rounded-lg bg-ink px-5 text-[15px] font-medium text-frame"
            >
              <span aria-live="polite">
                {copied ? t("palette.copied") : t("finale.email")}
              </span>
            </button>
          </BuildPrimitive>
          <BuildPrimitive mode="paint-fill" delay={700}>
            <a
              href={linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center rounded-lg px-5 text-[15px] font-medium shadow-[inset_0_0_0_1.5px_var(--color-ink)]"
            >
              {t("finale.linkedin")}
            </a>
          </BuildPrimitive>
        </div>
      </BuildStageSection>
    </Frame>
  );
};

export default ContactSection;
