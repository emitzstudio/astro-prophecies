// Free-tool calculations for Astro Prophecies.
// Positions come from the in-browser engine. Jyotish rules are classical or widely
// published conventions, and each note says which. Name games are arithmetic defined
// here. The wording is ours.

import { computeChart, DEFAULT_SETTINGS, moonRangeForDay, planet, type ChartData } from "./engine";
import {
  NAKSHATRAS, NAKSHATRA_DEITIES, PLANET_NAMES, SEVEN_PLANETS, SIGN_LORDS, SIGNS, VEDIC_PLANETS,
  nakshatraLord, norm360, signOf, type PlanetId,
} from "./constants";
import { formatDate, resolveBirthTime, type BirthInput } from "./time";
import { runDasha, runningPath, type GPeriod } from "./dashas";
import { karakas, type Karaka } from "./special";
import { vargaChart, vargaSign } from "./vedic";
import { mangal, type MangalReport } from "./matching-pro";
import { gochara, sadeSati, type GocharaRow, type SadeSatiStatus } from "./analysis";
import { CHALDEAN, NUMBER_THEMES, letters, lifePath, loShu, nameNumbers, personalYear, reduce } from "./numerology";
import { NUMBER_PLANET, checkDigits, checkName, compound, luckyFor, nameVariants, parseYMD, single, validDate } from "./numerology-pro";

export interface BuiltChart {
  chart: ChartData;
  /** Moon may change nakshatra during a day whose birth time is unknown. */
  nakUncertain: boolean;
}

export function chartFromBirth(b: BirthInput): BuiltChart {
  const r = resolveBirthTime(b);
  const chart = computeChart(r.utc, b.lat, b.lon, DEFAULT_SETTINGS, !b.timeUnknown);
  const range = b.timeUnknown ? moonRangeForDay(r.utc, "lahiri") : null;
  const nakUncertain = range ? Math.floor(range.start / (360 / 27)) !== Math.floor(range.end / (360 / 27)) : false;
  return { chart, nakUncertain };
}

export function skyNow(lat: number, lon: number, at = new Date()): ChartData {
  return computeChart(at, lat, lon, DEFAULT_SETTINGS, true);
}

const SIGN_LINE: Record<number, string> = {
  0: "Aries is read as beginning, heat and a direct way of moving.",
  1: "Taurus is read as steadiness, the senses and what one keeps.",
  2: "Gemini is read as talk, pairing and a quick change of subject.",
  3: "Cancer is read as home, memory and a protective instinct.",
  4: "Leo is read as visibility, warmth and a wish to be recognised.",
  5: "Virgo is read as craft, sorting and care in the small things.",
  6: "Libra is read as balance, company and an eye for what is fair.",
  7: "Scorpio is read as depth, privacy and a long memory.",
  8: "Sagittarius is read as a wide view, teaching and the road.",
  9: "Capricorn is read as duty, time and a slow build.",
  10: "Aquarius is read as the group, the odd idea and a cool distance.",
  11: "Pisces is read as imagination, porous boundaries and quiet faith.",
};

export const signLine = (s: number) => SIGN_LINE[s] ?? "";

export function sunSigns(b: BirthInput) {
  const { chart } = chartFromBirth(b);
  const sun = planet(chart, "Su");
  let boundary = false;
  if (b.timeUnknown) {
    const r = resolveBirthTime(b);
    const early = computeChart(new Date(r.utc.getTime() - 12 * 3600_000), b.lat, b.lon, DEFAULT_SETTINGS, true);
    const late = computeChart(new Date(r.utc.getTime() + 12 * 3600_000), b.lat, b.lon, DEFAULT_SETTINGS, true);
    boundary = planet(early, "Su").sign !== planet(late, "Su").sign
      || signOf(planet(early, "Su").tropical) !== signOf(planet(late, "Su").tropical);
  }
  return {
    sidereal: sun.sign,
    tropical: signOf(sun.tropical),
    deg: sun.deg,
    boundary,
  };
}

export function risingSign(c: ChartData) {
  if (!c.timeKnown) return null;
  return { sidereal: signOf(c.ascendant), tropical: signOf(c.ascTropical), deg: c.ascendant % 30 };
}

export function moonSign(c: ChartData) {
  const m = planet(c, "Mo");
  return { sign: m.sign, deg: m.deg, tropical: signOf(m.tropical) };
}

export function moonNakshatra(c: ChartData) {
  const m = planet(c, "Mo");
  return {
    index: m.nakshatra,
    name: NAKSHATRAS[m.nakshatra],
    pada: m.pada,
    lord: nakshatraLord(m.nakshatra),
    deity: NAKSHATRA_DEITIES[m.nakshatra],
    deg: m.deg,
  };
}

export interface DashaView {
  balance: string;
  path: { level: string; label: string; start: string; end: string }[];
  next: { label: string; start: string; end: string }[];
  note: string;
}

const LEVELS = ["Mahadasha", "Antardasha", "Pratyantardasha"];

export function vimshottariNow(c: ChartData, at = new Date()): DashaView | null {
  const run = runDasha(c, "vimshottari");
  if (!run) return null;
  const path = runningPath(run, at, 3);
  const current = path[0];
  const later = run.periods.filter((p) => current && p.start >= current.end).slice(0, 3);
  const row = (p: GPeriod, level: string) => ({
    level,
    label: p.label,
    start: formatDate(p.start),
    end: formatDate(p.end),
  });
  return {
    balance: run.balance ?? "",
    path: path.map((p, i) => row(p, LEVELS[i] ?? "Period")),
    next: later.map((p) => ({ label: p.label, start: formatDate(p.start), end: formatDate(p.end) })),
    note: "Vimshottari is the 120-year nakshatra dasha. The Moon's nakshatra at birth fixes the first lord and the balance still to run. Sub-periods divide each lord's years in the same order.",
  };
}

export function karakaPair(c: ChartData): { seven: Karaka[]; eight: Karaka[] } {
  return { seven: karakas(c, 7), eight: karakas(c, 8) };
}

/** One published Jaimini correspondence. Schools name the deities differently. */
const ISHTA: Partial<Record<PlanetId, string>> = {
  Su: "Shiva", Mo: "Gauri", Ma: "Skanda", Me: "Vishnu", Ju: "Samba", Ve: "Lakshmi", Sa: "Narayana", Ra: "Durga", Ke: "Ganesha",
};

export interface IshtaResult {
  atmakaraka: PlanetId;
  karakamsa: number;
  twelfth: number;
  occupants: PlanetId[];
  lord: PlanetId;
  deities: { id: PlanetId; deity: string; by: "occupant" | "lord" }[];
}

export function ishtaDevata(c: ChartData): IshtaResult {
  const ak = karakas(c, 7)[0];
  const karakamsa = vargaSign(planet(c, ak.id).lon, 9);
  const twelfth = (karakamsa + 11) % 12;
  const nav = vargaChart(c, 9).signs;
  const occupants = VEDIC_PLANETS.filter((id) => nav[id] === twelfth);
  const lord = SIGN_LORDS[twelfth];
  const picked = occupants.length ? occupants : [lord];
  return {
    atmakaraka: ak.id,
    karakamsa,
    twelfth,
    occupants,
    lord,
    deities: picked.map((id) => ({ id, deity: ISHTA[id] ?? PLANET_NAMES[id], by: occupants.length ? "occupant" : "lord" })),
  };
}

export function mangalReport(c: ChartData): MangalReport {
  return mangal(c);
}

export function sadeSatiReport(c: ChartData, at = new Date()): SadeSatiStatus {
  return sadeSati(c, at);
}

/** Later popular names for Rahu's whole-sign house. Not a classical list, and not a forecast. */
const KAAL_NAMES = ["Anant", "Kulik", "Vasuki", "Shankhapal", "Padma", "Mahapadma", "Takshak", "Karkotak", "Shankhachud", "Ghatak", "Vishdhar", "Sheshnag"];

export interface KaalSarpResult {
  present: boolean;
  outside: PlanetId[];
  house: number | null;
  popularName: string | null;
}

export function kaalSarp(c: ChartData): KaalSarpResult {
  const ra = planet(c, "Ra").lon;
  const arc = (lon: number) => norm360(lon - ra);
  const forward = SEVEN_PLANETS.filter((id) => arc(planet(c, id).lon) <= 180);
  const back = SEVEN_PLANETS.filter((id) => arc(planet(c, id).lon) >= 180);
  const present = forward.length === 7 || back.length === 7;
  const inside = forward.length >= back.length ? forward : back;
  const outside = SEVEN_PLANETS.filter((id) => !inside.includes(id));
  const house = c.timeKnown ? c.signHouseOf.Ra : null;
  return { present, outside, house, popularName: house ? KAAL_NAMES[house - 1] : null };
}

export function transitView(natal: ChartData | null, lat: number, lon: number, at = new Date()) {
  const sky = skyNow(lat, lon, at);
  const fromBirth = natal ? gochara(natal, at) : null;
  return { sky, rows: fromBirth?.rows ?? null };
}

export type TransitRow = GocharaRow;

export function numerologyOf(name: string, date?: string) {
  const names = nameNumbers(name);
  return {
    ...names,
    lifePath: date ? lifePath(date) : null,
    personalYear: date ? personalYear(date) : null,
    theme: (n: number) => NUMBER_THEMES[n],
  };
}

export function loShuOf(date: string) {
  return loShu(date);
}

export function vehicleOf(plate: string, date?: string) {
  const digits = plate.replace(/\D/g, "").split("").map(Number);
  const digitSum = digits.reduce((a, n) => a + n, 0);
  const letterSum = letters(plate).reduce((a, ch) => a + (CHALDEAN[ch] || 0), 0);
  const fromDigits = digits.length ? reduce(digitSum, false) : null;
  const withLetters = digits.length || letterSum ? reduce(digitSum + letterSum, false) : null;
  const day = date ? Number(date.slice(8, 10)) : null;
  return {
    digits: digits.join(""),
    digitSum,
    fromDigits,
    withLetters,
    lifePath: date ? lifePath(date) : null,
    birthday: day ? reduce(day, false) : null,
  };
}

export interface NamePair {
  expression: number;
  soulUrge: number;
  personality: number;
  chaldean: number;
}

export function namePair(name: string): NamePair {
  const n = nameNumbers(name);
  return { expression: n.expression, soulUrge: n.soulUrge, personality: n.personality, chaldean: n.chaldean };
}

/** How many of the three Pythagorean numbers agree. A count, not a forecast. */
export function loveCount(a: string, b: string) {
  const A = namePair(a), B = namePair(b);
  const rows = [
    { name: "Expression", a: A.expression, b: B.expression },
    { name: "Soul urge", a: A.soulUrge, b: B.soulUrge },
    { name: "Personality", a: A.personality, b: B.personality },
  ];
  return { rows, agree: rows.filter((r) => r.a === r.b).length };
}

export function friendshipCount(a: string, b: string) {
  const A = new Set(letters(a));
  const B = new Set(letters(b));
  const shared = [...A].filter((ch) => B.has(ch));
  const all = new Set([...A, ...B]);
  return { shared, all: all.size, ratio: all.size ? shared.length / all.size : 0 };
}

const FLAMES = [
  ["F", "Friends"],
  ["L", "Love"],
  ["A", "Affection"],
  ["M", "Marriage"],
  ["E", "Enemies"],
  ["S", "Siblings"],
] as const;

export function flamesGame(a: string, b: string) {
  const left = letters(a);
  const right = letters(b);
  const used = new Array(right.length).fill(false);
  let remain = 0;
  for (const ch of left) {
    const i = right.findIndex((c, j) => !used[j] && c === ch);
    if (i >= 0) used[i] = true;
    else remain += 1;
  }
  remain += used.filter((u) => !u).length;
  if (remain === 0) return { remain, letter: null as string | null, word: null as string | null };
  const ring = FLAMES.map((w) => w[0]);
  let idx = 0;
  while (ring.length > 1) {
    idx = (idx + remain - 1) % ring.length;
    ring.splice(idx, 1);
    if (idx >= ring.length) idx = 0;
  }
  const hit = FLAMES.find((w) => w[0] === ring[0]);
  return { remain, letter: ring[0], word: hit?.[1] ?? null };
}

export const FLAMES_LINE: Record<string, string> = {
  Friends: "The counting game lands on Friends. That is its word for company, not a verdict about two people.",
  Love: "The counting game lands on Love. A letter game cannot promise a relationship.",
  Affection: "The counting game lands on Affection — its word for warmth.",
  Marriage: "The counting game lands on Marriage. It cannot decide whether two people should marry.",
  Enemies: "The counting game lands on Enemies. That is the game's word for friction, not a fact.",
  Siblings: "The counting game lands on Siblings — its word for a familial kind of bond.",
};

/** Reduction steps, last item is the single digit. Master numbers are not kept. */
export function digitSteps(n: number): number[] {
  const steps = [n];
  let x = Math.abs(Math.trunc(n));
  while (x > 9) {
    x = String(x).split("").reduce((a, d) => a + Number(d), 0);
    steps.push(x);
  }
  return steps;
}

export function mulankOf(date: string) {
  if (!validDate(date)) return null;
  const { d } = parseYMD(date);
  const steps = digitSteps(d);
  const n = steps[steps.length - 1];
  return { day: d, steps, n, planet: NUMBER_PLANET[n] };
}

export function destinyOf(date: string) {
  if (!validDate(date)) return null;
  const digits = date.replace(/\D/g, "").split("").map(Number);
  const raw = digits.reduce((a, n) => a + n, 0);
  const steps = digitSteps(raw);
  const n = steps[steps.length - 1];
  return { digits: digits.join(""), raw, steps, n, planet: NUMBER_PLANET[n] };
}

function civilDate(y: number, m: number, d: number) {
  const last = new Date(y, m, 0).getDate();
  return new Date(y, m - 1, Math.min(d, last));
}

/** Whole years, months and days between two calendar dates. Feb 29 lands on Feb 28 in a non-leap year. */
export function ageOn(birth: string, asOf?: string) {
  if (!validDate(birth) || (asOf && !validDate(asOf))) return null;
  const { y, m, d } = parseYMD(birth);
  const endSrc = asOf ? parseYMD(asOf) : null;
  const today = new Date();
  const end = endSrc ? civilDate(endSrc.y, endSrc.m, endSrc.d) : new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = civilDate(y, m, d);
  if (start.getTime() > end.getTime()) return { future: true as const };
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  let nextYear = end.getFullYear();
  let next = civilDate(nextYear, m, d);
  if (next.getTime() <= end.getTime()) next = civilDate(nextYear + 1, m, d);
  const until = Math.round((next.getTime() - end.getTime()) / 86400000);
  const rolled = d === 29 && m === 2 && next.getDate() !== 29;
  return { future: false as const, years, months, days, totalDays, until, next, rolled, asOf: end };
}

export function mobileOf(phone: string, date?: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return null;
  const raw = digits.split("").reduce((a, n) => a + Number(n), 0);
  const steps = digitSteps(raw);
  const n = steps[steps.length - 1];
  const birth = date && validDate(date) ? { driver: single(parseYMD(date).d), conductor: destinyOf(date)?.n ?? null } : null;
  const compared = birth?.conductor != null ? checkDigits(digits, birth.driver, birth.conductor) : null;
  return { digits, raw, steps, n, compound: compound(raw), planet: NUMBER_PLANET[n], birth, compared };
}

export function luckyNameOf(name: string, date: string) {
  if (letters(name).length < 2 || !validDate(date)) return null;
  const driver = single(parseYMD(date).d);
  const destiny = destinyOf(date);
  if (!destiny) return null;
  const { good, avoid } = luckyFor(driver, destiny.n);
  const check = checkName(name, good, avoid);
  const words = name.trim().split(/\s+/);
  const variants = check.verdict === "good" ? [] : words.flatMap((_, i) => nameVariants(name, i, good, avoid, 3)).slice(0, 6);
  return { driver, destiny: destiny.n, good, avoid, check, variants, planet: NUMBER_PLANET[check.reduced] };
}

export { NUMBER_THEMES, PLANET_NAMES, SIGNS };
