// Puja scheduling from the real Panchang (udaya tithi at Ujjain sunrise) and local booking requests.
import { useEffect, useState, useSyncExternalStore } from "react";
import { hinduDate, sunriseOn, tithiLabel } from "@/lib/astro/panchang-extra";
import { siderealMoonSun } from "@/lib/astro/engine";
import { norm360 } from "@/lib/astro/constants";
import * as A from "astronomy-engine";
import { FESTIVALS, PUJAS, VRATS, type Festival, type Puja, type TithiAt } from "@/data/puja";

export const REF = { name: "Ujjain", lat: 23.1765, lon: 75.7885, tz: "Asia/Kolkata" };
const DAY = 86400000;
const IST = 330 * 60000;

export interface PDay {
  key: string; y: number; m: number; d: number; weekday: number; sunrise: Date;
  tithi: number; tithiName: string; paksha: "Shukla" | "Krishna"; sunSign: number;
  /** Tithi about 12½ h after sunrise (pradosh) and 18 h after (nishita, near midnight). */
  eve: number; mid: number;
}

const cache = new Map<string, PDay>();
const pad = (n: number) => String(n).padStart(2, "0");

export function dayInfo(y: number, m: number, d: number): PDay {
  const t = new Date(Date.UTC(y, m, d));
  const Y = t.getUTCFullYear(), M = t.getUTCMonth(), D = t.getUTCDate();
  const key = `${Y}-${pad(M + 1)}-${pad(D)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const sr = sunriseOn(Y, M, D, REF.lat, REF.lon, REF.tz);
  const ti = (ms: number) => Math.floor(norm360(A.MoonPhase(new Date(sr.getTime() + ms))) / 12);
  const tithi = ti(0);
  const info: PDay = {
    key, y: Y, m: M, d: D, weekday: t.getUTCDay(), sunrise: sr, tithi, tithiName: tithiLabel(tithi),
    paksha: tithi < 15 ? "Shukla" : "Krishna", sunSign: Math.floor(siderealMoonSun(sr).sun / 30),
    eve: ti(12.5 * 3600000), mid: ti(18 * 3600000),
  };
  cache.set(key, info);
  return info;
}

const monthCache = new Map<string, { month: string; adhika: boolean }>();
export function lunarMonth(p: PDay) {
  let v = monthCache.get(p.key);
  if (!v) { const h = hinduDate(p.sunrise); v = { month: h.amanta, adhika: h.adhika }; monthCache.set(p.key, v); }
  return v;
}

/** Today's calendar date in India. */
export function istToday() {
  const t = new Date(Date.now() + IST);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
}

/** Bookings for a date close at 8 pm IST the evening before. */
export const closesAt = (p: PDay) => new Date(Date.UTC(p.y, p.m, p.d - 1, 20) - IST);

/** Days from tomorrow that are still open for booking. */
export function upcomingDays(count: number): PDay[] {
  const { y, m, d } = istToday();
  const now = Date.now();
  const out: PDay[] = [];
  for (let i = 1; i <= count; i++) {
    const p = dayInfo(y, m, d + i);
    if (closesAt(p).getTime() > now) out.push(p);
  }
  return out;
}

/**
 * Does tithi `t` name this day? Sunrise rites use the udaya tithi, or the day a tithi is skipped
 * between two sunrises (kshaya); evening and midnight rites use the tithi in force at that hour.
 */
export function hasTithi(day: PDay, t: number, at: TithiAt = "sunrise") {
  if (at === "evening") return day.eve === t;
  if (at === "midnight") return day.mid === t;
  if (day.tithi === t) return true;
  if (day.tithi !== (t + 29) % 30) return false;
  return dayInfo(day.y, day.m, day.d + 1).tithi === (t + 1) % 30;
}

export function matches(p: Puja, day: PDay) {
  const r = p.rule;
  if ("tithi" in r) return r.tithi.some((t) => hasTithi(day, t, r.at));
  if ("weekday" in r) return r.weekday.includes(day.weekday);
  return false;
}

/** Next open dates for a puja (empty for "choose your date" pujas). */
export function nextDates(p: Puja, count = 4, horizon = 75): PDay[] {
  if ("choose" in p.rule) return [];
  return upcomingDays(horizon).filter((day) => matches(p, day)).slice(0, count);
}

export interface Upcoming { puja: Puja; day: PDay }
/** Every puja occurrence in the next `days` days, soonest first. */
export function upcomingAll(days = 21): Upcoming[] {
  const ds = upcomingDays(days);
  const out: Upcoming[] = [];
  for (const day of ds) for (const p of PUJAS) if (matches(p, day)) out.push({ puja: p, day });
  return out;
}
/** The first upcoming date of each scheduled puja, soonest first. */
export function nextOfEach(): Upcoming[] {
  return PUJAS.flatMap((p) => { const d = nextDates(p, 1)[0]; return d ? [{ puja: p, day: d }] : []; })
    .sort((a, b) => a.day.sunrise.getTime() - b.day.sunrise.getTime());
}

export interface FestDay { f: Festival; day: PDay; month: string }
const SANKRANTI_SIGN = 9; // Makara
/** Festivals over the next `days` days, by amanta month and udaya tithi (adhika months skipped). */
export function upcomingFestivals(days = 370): FestDay[] {
  const { y, m, d } = istToday();
  const seen = new Set<string>();
  const out: FestDay[] = [];
  let prevSign = dayInfo(y, m, d).sunSign;
  for (let i = 0; i <= days; i++) {
    const day = dayInfo(y, m, d + i);
    if (day.sunSign !== prevSign && day.sunSign === SANKRANTI_SIGN && i > 0) {
      out.push({ f: { id: `makar-${day.y}`, name: "Makar Sankranti", month: "Pausha", tithi: -1, line: "The Sun enters Capricorn; the turn towards Uttarayana.", puja: "navagraha-shanti-homam" }, day, month: "Makara" });
    }
    prevSign = day.sunSign;
    const hits = FESTIVALS.filter((f) => hasTithi(day, f.tithi, f.at));
    if (!hits.length) continue;
    for (const f of hits) {
      // A skipped (kshaya) tithi at a month boundary belongs to the month that starts after it.
      const kshaya = (f.at ?? "sunrise") === "sunrise" && day.tithi !== f.tithi;
      const lm = lunarMonth(kshaya ? dayInfo(day.y, day.m, day.d + 1) : day);
      if (lm.adhika || f.month !== lm.month) continue;
      const k = `${f.id}-${day.y}-${lm.month}`;
      if (seen.has(f.id + day.y) || seen.has(k)) continue;
      seen.add(k); seen.add(f.id + day.y);
      out.push({ f, day, month: lm.month });
    }
  }
  return out;
}

export function vratsOn(day: PDay) {
  return VRATS.filter((v) => v.tithi.includes(day.tithi));
}

/* ───────── Formatting ───────── */

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...o });
const F_LONG = fmt({ weekday: "long", day: "numeric", month: "long" });
const F_SHORT = fmt({ weekday: "short", day: "numeric", month: "short" });
const F_YEAR = fmt({ day: "numeric", month: "short", year: "numeric" });
const utc = (p: PDay) => new Date(Date.UTC(p.y, p.m, p.d));
export const longDate = (p: PDay) => F_LONG.format(utc(p));
export const shortDate = (p: PDay) => F_SHORT.format(utc(p));
export const yearDate = (p: PDay) => F_YEAR.format(utc(p));
export const tithiLine = (p: PDay) => (p.tithi === 14 || p.tithi === 29 ? p.tithiName : `${p.paksha} ${p.tithiName}`);
export const keyToDay = (k: string) => { const [y, m, d] = k.split("-").map(Number); return dayInfo(y, m - 1, d); };
export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export function countdown(to: Date, now: number) {
  const s = Math.max(0, to.getTime() - now);
  const d = Math.floor(s / DAY), h = Math.floor((s % DAY) / 3600000), m = Math.floor((s % 3600000) / 60000);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

/* ───────── Booking requests (this device only) ───────── */

export interface Person { name: string; gotra: string }
export interface PujaBooking {
  id: string; createdAt: string; type: "puja" | "chadhava" | "pandit"; title: string; slug?: string;
  date?: string; pkg?: string; people: Person[]; wish?: string; addons: string[]; lines: string[];
  gift?: { to: string; note?: string }; contact: { name: string; phone: string; email?: string };
  address?: string; total: number; status: string;
}

export const newBookingId = (type: PujaBooking["type"]) =>
  `${type === "pandit" ? "PD" : type === "chadhava" ? "CH" : "PH"}-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

const KEY = "ap.puja.bookings.v1";
const listeners = new Set<() => void>();
let snapshot: PujaBooking[] | null = null;
function readBookings(): PujaBooking[] {
  if (snapshot) return snapshot;
  try { snapshot = JSON.parse(localStorage.getItem(KEY) || "[]") as PujaBooking[]; } catch { snapshot = []; }
  return snapshot;
}
function writeBookings(list: PujaBooking[]) {
  snapshot = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage full or disabled */ }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  const on = (e: StorageEvent) => { if (e.key === KEY) { snapshot = null; l(); } };
  window.addEventListener("storage", on);
  return () => { listeners.delete(l); window.removeEventListener("storage", on); };
}
const EMPTY: PujaBooking[] = [];

/** Booking requests saved on this device, shared live between the header and pages. */
export function usePujaBookings() {
  const list = useSyncExternalStore(subscribe, readBookings, () => EMPTY);
  return {
    list,
    add: (b: PujaBooking) => writeBookings([b, ...readBookings()]),
    update: (id: string, patch: Partial<PujaBooking>) => writeBookings(readBookings().map((b) => (b.id === id ? { ...b, ...patch } : b))),
    remove: (id: string) => writeBookings(readBookings().filter((b) => b.id !== id)),
  };
}
