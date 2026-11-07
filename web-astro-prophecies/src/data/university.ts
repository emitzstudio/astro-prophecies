// University of Astro Prophecies — types, fees, batches and the Student's Corner catalogue.
// Fees are never typed per course: they follow the academy's fixed duration matrix (feeFor).
// Classes run only on Saturdays and Sundays; every class is 1 hour.

export type CourseKind = "certificate" | "diploma" | "pg-diploma";
export type Level = "Beginner" | "Intermediate" | "Expert" | "Professional" | "Postgraduate";
export type Track = "Vedic" | "Western" | "Siddhanta" | "Predictive" | "Muhurta" | "Remedial" | "Vastu" | "Palmistry" | "Numerology" | "Tarot" | "Multi-discipline";

export interface Module { title: string; weeks: number; topics: string[] }
export interface Course {
  slug: string;
  code: string;
  kind: CourseKind;
  level: Level;
  track: Track;
  name: string;
  /** Banner photo shown on cards and the course page. */
  banner: string;
  /** Why enrol — reasons shown on the course page. */
  benefits: string[];
  /** Where it leads — next steps and uses of the skill. */
  careers: string[];
  /** One-line promise shown on cards. */
  line: string;
  weeks: number;
  /** Hours of the Saturday and Sunday class — always 1. */
  sat: 1;
  sun: 1;
  designation?: string;
  overview: string;
  outcomes: string[];
  modules: Module[];
  assessment: string;
  forWho: string;
  prereq: string;
}

export const UNI = {
  name: "University of Astro Prophecies",
  long: "University of Astro Prophecies",
  email: "astroprophecies@gmail.com",
  motto: "तमसो मा ज्योतिर्गमय",
  mottoEn: "Lead me from darkness to light",
  base: "/university",
} as const;

/** The academy's fixed fee matrix, by course length. */
export const FEE_TIERS = [
  { upTo: 3, fee: 2888, label: "Up to 3 months" },
  { upTo: 6, fee: 4888, label: "Up to 6 months" },
  { upTo: 9, fee: 6888, label: "Up to 9 months" },
  { upTo: 12, fee: 8888, label: "Up to 12 months" },
] as const;

export const monthsOf = (weeks: number) => Math.round((weeks / (52 / 12)) * 10) / 10;
export function feeFor(weeks: number) {
  const m = monthsOf(weeks);
  return (FEE_TIERS.find((t) => m <= t.upTo) ?? FEE_TIERS[3]).fee;
}
export function durationLabel(weeks: number) {
  if (weeks < 13) return `${weeks} weeks`;
  if (weeks >= 52) return "1 year";
  return `${Math.round(weeks / (52 / 12))} months`;
}
export const weeklyHours = (c: Course) => c.sat + c.sun;
export const totalHours = (c: Course) => c.weeks * weeklyHours(c);
export const sessions = (c: Course) => c.weeks * 2;
export const fee = (c: Course) => feeFor(c.weeks);
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Batches: live online, Saturday and Sunday only (times in IST). */
export const BATCHES = [
  { id: "morning", label: "Morning batch", start: "10:00 AM" },
  { id: "evening", label: "Evening batch", start: "6:30 PM" },
] as const;
export function classTime(startLabel: string, hours: number) {
  const [hm, ap] = startLabel.split(" ");
  const [h, m] = hm.split(":").map(Number);
  const h24 = (h % 12) + (ap === "PM" ? 12 : 0) + hours;
  const eh = ((h24 + 11) % 12) + 1;
  return `${startLabel} – ${eh}:${String(m).padStart(2, "0")} ${h24 >= 12 ? "PM" : "AM"}`;
}

/** Planned start: the first Saturday of next month. */
export function nextBatch(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
  return d;
}
export function batchEnd(start: Date, weeks: number) {
  const e = new Date(start);
  e.setDate(e.getDate() + weeks * 7 - 6); // the Sunday of the last week
  return e;
}
export const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

import { COURSE_LIST } from "./university-courses";
const C: Course[] = COURSE_LIST;

// Guard: module weeks must add up to the course length.
for (const c of C) {
  const sum = c.modules.reduce((s, m) => s + m.weeks, 0);
  if (sum !== c.weeks && import.meta.env.DEV) console.warn(`[university] ${c.slug}: modules ${sum}w ≠ ${c.weeks}w`);
}

export const COURSES = C;
export const courseBySlug = (slug?: string) => C.find((c) => c.slug === slug);
export const LEVEL_ORDER: Level[] = ["Beginner", "Intermediate", "Expert", "Professional", "Postgraduate"];
export const TRACKS: Track[] = ["Vedic", "Western", "Siddhanta", "Predictive", "Muhurta", "Remedial", "Vastu", "Palmistry", "Numerology", "Tarot", "Multi-discipline"];

/** Week ranges for a course's modules: [startWeek, endWeek]. */
export function moduleWeeks(c: Course) {
  let w = 1;
  return c.modules.map((m) => { const r: [number, number] = [w, w + m.weeks - 1]; w += m.weeks; return r; });
}

/** Certificate number format shown on samples. */
export const certNo = (c: Course, year: number) => `UAP/${c.code}/${year}/0001`;

/* ───────── Applications (kept on this device; the admissions team confirms by email) ───────── */
export interface Application { id: string; slug: string; name: string; email: string; phone: string; batch: string; start: string; at: number }
const KEY = "uap.applications.v1";
const listeners = new Set<() => void>();
let cache: Application[] | null = null;
function read(): Application[] {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { cache = []; }
  return cache!;
}
export const applications = {
  read,
  add(a: Application) { cache = [a, ...read()]; localStorage.setItem(KEY, JSON.stringify(cache)); listeners.forEach((l) => l()); },
  remove(id: string) { cache = read().filter((a) => a.id !== id); localStorage.setItem(KEY, JSON.stringify(cache)); listeners.forEach((l) => l()); },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};
