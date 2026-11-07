// Special points for the D1 details table: Bhava / Hora / Ghati Lagna, Gulika and Maandi,
// plus the 8-karaka Jaimini scheme. Deterministic, built on Astronomy Engine rise/set searches.
import * as A from "astronomy-engine";
import { type ChartData, ascendantAt, planet, tropicalLongitude } from "./engine";
import { norm360, SIGN_SHORT, signOf, degInSign, SEVEN_PLANETS, type PlanetId } from "./constants";

const MIN = 60_000;
const WEEK_LORDS: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];

export interface SpecialPoint { key: string; name: string; lon: number }
export interface SpecialPoints {
  sunrise: Date;
  sunset: Date;
  weekdayLord: PlanetId;
  points: SpecialPoint[];
}

function riseSet(dir: 1 | -1, lat: number, lon: number, from: Date, days: number): Date | null {
  const r = A.SearchRiseSet(A.Body.Sun, new A.Observer(lat, lon, 0), dir, from, days);
  return r ? r.date : null;
}

/** Last sunrise at or before `date` (null near the poles when the Sun does not rise). */
function lastSunrise(date: Date, lat: number, lon: number): Date | null {
  let sr = riseSet(1, lat, lon, new Date(date.getTime() - 30 * 3600_000), 1.5);
  if (!sr) return null;
  for (let i = 0; i < 3; i++) {
    const next = riseSet(1, lat, lon, new Date(sr.getTime() + MIN), 1.2);
    if (next && next.getTime() <= date.getTime()) sr = next; else break;
  }
  return sr.getTime() <= date.getTime() ? sr : null;
}

/**
 * Bhava, Hora and Ghati Lagna (Parasara: from the Sun at sunrise, moving 1 sign per 2 hours,
 * 1 hour and 24 minutes respectively), and Gulika / Maandi from Saturn's eighth of the day or night.
 */
export function specialPoints(c: ChartData): SpecialPoints | null {
  if (!c.timeKnown) return null;
  const sr = lastSunrise(c.date, c.lat, c.lon);
  if (!sr) return null;
  const ss = riseSet(-1, c.lat, c.lon, sr, 1);
  const nextSr = riseSet(1, c.lat, c.lon, new Date(sr.getTime() + MIN), 1.2);
  if (!ss || !nextSr) return null;

  const offset = c.ascTropical - c.ascendant; // ayanamsa + nutation used by this chart
  const sunSR = norm360(tropicalLongitude(A.Body.Sun, sr) - offset);
  const m = (c.date.getTime() - sr.getTime()) / MIN; // minutes since sunrise

  // Vedic weekday runs sunrise to sunrise; read it in local mean time so no timezone is needed.
  const wd = new Date(sr.getTime() + (c.lon / 15) * 3600_000).getUTCDay();
  const isDay = c.date.getTime() < ss.getTime();
  const start = isDay ? sr.getTime() : ss.getTime();
  const span = ((isDay ? ss.getTime() : nextSr.getTime()) - start) / 8;
  const firstLord = isDay ? wd : (wd + 4) % 7;
  const satPart = (6 - firstLord + 7) % 7;
  const gulikaT = new Date(start + satPart * span);
  const maandiT = new Date(start + (satPart + 0.5) * span);

  return {
    sunrise: sr,
    sunset: ss,
    weekdayLord: WEEK_LORDS[wd],
    points: [
      { key: "Md", name: "Maandi", lon: ascendantAt(maandiT, c.lat, c.lon, c.settings) },
      { key: "Gk", name: "Gulika", lon: ascendantAt(gulikaT, c.lat, c.lon, c.settings) },
      { key: "BL", name: "Bhava Lagna", lon: norm360(sunSR + 0.25 * m) },
      { key: "HL", name: "Hora Lagna", lon: norm360(sunSR + 0.5 * m) },
      { key: "GL", name: "Ghati Lagna", lon: norm360(sunSR + 1.25 * m) },
    ],
  };
}

// ---------- Jaimini chara karakas (7 or 8) ----------
export const KARAKA_7 = [
  ["AK", "Atmakaraka", "Self, soul"], ["AmK", "Amatyakaraka", "Career, advisers"], ["BK", "Bhratrikaraka", "Siblings, courage"],
  ["MK", "Matrikaraka", "Mother, home"], ["PK", "Putrakaraka", "Children, intellect"], ["GK", "Gnatikaraka", "Rivals, obstacles"],
  ["DK", "Darakaraka", "Spouse, partners"],
] as const;
export const KARAKA_8 = [
  KARAKA_7[0], KARAKA_7[1], KARAKA_7[2], KARAKA_7[3], ["PiK", "Pitrikaraka", "Father"], KARAKA_7[4], KARAKA_7[5], KARAKA_7[6],
] as const;

export interface Karaka { id: PlanetId; deg: number; short: string; name: string; meaning: string }

/** Chara karakas by degree within sign. The 8 scheme adds Rahu, counted backwards (30° minus its degree). */
export function karakas(c: ChartData, scheme: 7 | 8 = 8): Karaka[] {
  const ids: PlanetId[] = scheme === 8 ? [...SEVEN_PLANETS, "Ra"] : SEVEN_PLANETS;
  const table = scheme === 8 ? KARAKA_8 : KARAKA_7;
  return ids
    .map((id) => ({ id, deg: id === "Ra" ? 30 - planet(c, "Ra").deg : planet(c, id).deg }))
    .sort((a, b) => b.deg - a.deg)
    .map((r, i) => ({ ...r, short: table[i][0], name: table[i][1], meaning: table[i][2] }));
}

// ---------- Formatting ----------
/** JHora-style longitude: 11 Sg 14' 56" */
export function formatLonDMS(lon: number): string {
  const d = degInSign(lon);
  let deg = Math.floor(d);
  let mm = Math.floor((d - deg) * 60);
  let ss = Math.round(((d - deg) * 60 - mm) * 60);
  if (ss === 60) { ss = 0; mm += 1; }
  if (mm === 60) { mm = 0; deg += 1; }
  const sign = SIGN_SHORT[(signOf(lon) + (deg === 30 ? 1 : 0)) % 12];
  if (deg === 30) deg = 0;
  return `${deg} ${sign} ${String(mm).padStart(2, "0")}' ${String(ss).padStart(2, "0")}"`;
}

export const NAK_SHORT = ["Aswi", "Bhar", "Krit", "Rohi", "Mrig", "Ardr", "Puna", "Push", "Asre", "Magh", "PPha", "UPha", "Hast", "Chit", "Swat", "Visa", "Anu", "Jye", "Mool", "PSha", "USha", "Srav", "Dhan", "Sata", "PBha", "UBha", "Reva"];
