/**
 * Real facts the idle sketches draw, derived from the site's own content so
 * they stay true when that content changes.
 */
import about from "../../public/locales/en/about.json";
import landing from "../../public/locales/en/landingPage.json";

import favTechStack from "./techStackList";

export interface CareerBar {
  /** Short company name, e.g. "Belli". */
  label: string;
  /** Start as a month index, for ordering. */
  start: number;
  months: number;
  current: boolean;
}

export interface SketchFacts {
  /** Oldest first. */
  career: CareerBar[];
  since: number;
  projects: string[];
  stack: string[];
  timeZone: string;
}

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

function toIndex(month: string, year: string) {
  const m = MONTHS.indexOf(month.slice(0, 3).toLowerCase());
  return (2000 + Number(year)) * 12 + Math.max(0, m);
}

/** "Belli AI | June '25 - Present" -> { label: "Belli", months, current } */
function parseRole(subDesc: string): CareerBar | null {
  const [company, range] = subDesc.split("|").map((s) => s.trim());
  const match = range?.match(
    /(\w+)\s*'(\d{2})\s*-\s*(Present|(\w+)\s*'(\d{2}))/i
  );
  if (!company || !match) return null;
  const start = toIndex(match[1], match[2]);
  const current = /present/i.test(match[3]);
  const now = new Date();
  const end = current
    ? now.getFullYear() * 12 + now.getMonth()
    : toIndex(match[4], match[5]);
  const label = company.replace(/^PT\.?\s*/i, "").split(/\s+/)[0];
  return { label, start, months: Math.max(1, end - start + 1), current };
}

// One entry per company (its first role there), oldest first.
const career = (about.data as { subDesc: string }[])
  .map((job) => parseRole(job.subDesc))
  .filter((bar): bar is CareerBar => bar !== null)
  .sort((a, b) => a.start - b.start)
  .filter((bar, i, all) => all.findIndex((o) => o.label === bar.label) === i);

const firstYear = (about.data as { subDesc: string }[])
  .map((job) => job.subDesc.match(/'(\d{2})/))
  .filter((m): m is RegExpMatchArray => !!m)
  .map((m) => 2000 + Number(m[1]));

export const sketchFacts: SketchFacts = {
  career,
  since: firstYear.length ? Math.min(...firstYear) : 2021,
  projects: (landing.FeaturedProjects.projects as { title: string }[]).map(
    (p) => p.title
  ),
  stack: favTechStack.map((s) => s.name),
  // Same zone as the top-bar clock.
  timeZone: "Asia/Jakarta",
};

/** Hours and minutes right now in the site owner's time zone. */
export function ownerTime(timeZone = sketchFacts.timeZone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).formatToParts(new Date());
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { h: get("hour"), m: get("minute"), s: get("second") };
}
