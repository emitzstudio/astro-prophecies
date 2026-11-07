// Client helpers for the astrologer chat. The chart is ALWAYS computed here by
// the deterministic engine; the AI only receives this text summary to interpret.

import { computeChart, DEFAULT_SETTINGS } from "@/lib/astro/engine";
import { resolveBirthTime, type BirthInput } from "@/lib/astro/time";
import { vimshottari, currentDasha, detectYogas } from "@/lib/astro/vedic";
import { NAKSHATRAS, PLANET_NAMES, SIGNS, type PlanetId } from "@/lib/astro/constants";
import { ACCESS_TOKEN_KEY } from "@/hooks/useAuth";

export const BACKEND_PATH = "/~api";

export const QUESTION_CATEGORIES = [
  "Career & job", "Business & money", "Love & relationships", "Marriage", "Family & children", "Health & wellbeing",
  "Education & exams", "Foreign travel & settlement", "Court cases & disputes", "Property & vastu", "Spiritual growth", "General guidance",
] as const;
export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];
export const MAX_CATEGORIES = 3;
const isCat = (c: unknown): c is QuestionCategory => QUESTION_CATEGORIES.includes(c as QuestionCategory);
/** Accepts old single-category drafts and new arrays; drops unknown values. */
export function normalizeCategories(v: unknown): QuestionCategory[] {
  const arr = Array.isArray(v) ? v : v ? [v] : [];
  return arr.filter(isCat).slice(0, MAX_CATEGORIES);
}

export const FREE_PROMPTS = 2;
export const FREE_MINUTES = 3;

const fmtDeg = (d: number) => `${Math.floor(d)}°${String(Math.floor((d % 1) * 60)).padStart(2, "0")}′`;
const fmtDate = (d?: Date) => (d ? d.toISOString().slice(0, 10) : "?");
const BODIES: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];

export function chartSummary(b: BirthInput): string {
  const r = resolveBirthTime(b);
  const known = !b.timeUnknown;
  const c = computeChart(r.utc, b.lat, b.lon, DEFAULT_SETTINGS, known);
  const lines: string[] = [];
  lines.push(`Name: ${b.name || "(not given)"}`);
  lines.push(`Birth: ${b.date} ${known ? b.time : "(time unknown — noon used)"} at ${b.place || `${b.lat.toFixed(2)}, ${b.lon.toFixed(2)}`}`);
  lines.push(`Zodiac: sidereal, Lahiri ayanamsa; whole-sign houses from Lagna.`);
  if (known) {
    const asc = c.ascendant;
    lines.push(`Lagna (Ascendant): ${SIGNS[Math.floor(asc / 30)]} ${fmtDeg(asc % 30)}`);
  } else {
    lines.push(`Lagna and houses: UNAVAILABLE (birth time unknown). Moon sign is from noon and may differ if the Moon changed sign that day.`);
  }
  lines.push("Planets:");
  for (const id of BODIES) {
    const p = c.planets.find((x) => x.id === id);
    if (!p) continue;
    const house = known ? `, house ${c.signHouseOf[id]}` : "";
    const extra = [p.retro && id !== "Ra" && id !== "Ke" ? "retrograde" : "", p.dignity].filter(Boolean).join(", ");
    lines.push(`- ${PLANET_NAMES[id]}: ${SIGNS[p.sign]} ${fmtDeg(p.deg)}, ${NAKSHATRAS[p.nakshatra]} pada ${p.pada}${house}${extra ? ` (${extra})` : ""}`);
  }
  try {
    const { periods } = vimshottari(c);
    const now = currentDasha(periods);
    if (now.md) lines.push(`Vimshottari now: ${PLANET_NAMES[now.md.lord]} Mahadasha (${fmtDate(now.md.start)} to ${fmtDate(now.md.end)})${now.ad ? `, ${PLANET_NAMES[now.ad.lord]} Antardasha (to ${fmtDate(now.ad.end)})` : ""}${now.pd ? `, ${PLANET_NAMES[now.pd.lord]} Pratyantardasha (to ${fmtDate(now.pd.end)})` : ""}`);
    if (!known) lines.push(`Dasha dates are approximate because the birth time is unknown.`);
  } catch {
    /* dasha optional */
  }
  if (known) {
    const ys = detectYogas(c).filter((y) => y.present).map((y) => y.name);
    if (ys.length) lines.push(`Yogas detected by the app's rules: ${ys.join(", ")}`);
  }
  return lines.join("\n");
}

export async function api<T>(path: string, token: string | null, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: T }> {
  const t = token ?? localStorage.getItem(ACCESS_TOKEN_KEY);
  const res = await fetch(`${BACKEND_PATH}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}), ...(t ? { Authorization: `Bearer ${t}` } : {}) },
  });
  const data = (await res.json().catch(() => ({ error: "network", message: "Could not reach the server." }))) as T;
  return { ok: res.ok, status: res.status, data };
}

export type QuotaState =
  | { state: "available"; promptsLeft: number; credits: number }
  | { state: "active"; sessionId: string; promptsLeft: number; endsAt: number; credits: number }
  | { state: "used"; resetAt: number; credits: number }
  | { state: "ip_blocked"; resetAt: number; credits: number; message?: string };

/** Opens the chat in its own window; falls back to the same tab if pop-ups are blocked. */
export function openChatWindow() {
  const w = window.open("/chat", "ap-astrologer-chat", "width=460,height=780,menubar=no,toolbar=no");
  if (!w) window.location.href = "/chat";
  else w.focus();
}
