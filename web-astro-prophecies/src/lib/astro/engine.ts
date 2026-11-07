// Deterministic astronomical engine.
// Planetary positions come from Astronomy Engine (MIT licence, VSOP87/ELP-based,
// accurate to roughly an arcminute). Everything else (ayanamsa, nodes, ascendant,
// houses) is computed here from published formulas. No AI is involved anywhere.
import * as A from "astronomy-engine";
import { norm360, signOf, degInSign, NAKSHATRAS, nakshatraLord, type PlanetId, SIGN_LORDS, EXALTATION, OWN_SIGNS } from "./constants";

export type Ayanamsa = "lahiri" | "truecitra" | "kp" | "raman" | "yukteshwar" | "bhasin" | "ushashashi" | "fagan" | "tropical";
export type HouseSystem = "whole" | "equal" | "placidus" | "porphyry" | "sripati";
export type NodeType = "mean" | "true";

export interface ChartSettings {
  ayanamsa: Ayanamsa;
  houses: HouseSystem;
  node: NodeType;
}

export const DEFAULT_SETTINGS: ChartSettings = { ayanamsa: "lahiri", houses: "whole", node: "mean" };

export const AYANAMSA_LABELS: Record<Ayanamsa, string> = {
  lahiri: "Lahiri (Chitrapaksha)",
  truecitra: "True Chitrapaksha (Spica 180°)",
  kp: "Krishnamurti (KP)",
  raman: "B. V. Raman",
  yukteshwar: "Sri Yukteshwar",
  bhasin: "J. N. Bhasin",
  ushashashi: "Usha–Shashi",
  fagan: "Fagan–Bradley",
  tropical: "Tropical (none)",
};

export const HOUSE_LABELS: Record<HouseSystem, string> = {
  whole: "Whole Sign",
  equal: "Equal (from Lagna)",
  placidus: "Placidus",
  porphyry: "Porphyry",
  sripati: "Sripati",
};

/** Ayanamsa values at J2000.0. Lahiri and Fagan–Bradley match published values;
 * KP and Raman are close approximations (within a few arcminutes). Yukteshwar, Bhasin and
 * Usha–Shashi use the Swiss Ephemeris J2000 values; True Chitrapaksha puts Spica (alpha Virginis)
 * at exactly 180° — 23.8400° at J2000, then carried forward with general precession. */
const AYANAMSA_J2000: Record<Exclude<Ayanamsa, "tropical">, number> = {
  lahiri: 23.85709,
  truecitra: 23.840018,
  kp: 23.7618,
  raman: 22.4108,
  yukteshwar: 22.4788,
  bhasin: 22.7621,
  ushashashi: 20.0575,
  fagan: 24.7403,
};

/** One-line description of each ayanamsa for settings screens. */
export const AYANAMSA_NOTES: Partial<Record<Ayanamsa, string>> = {
  lahiri: "Default. Chitrapaksha as adopted by the Indian Calendar Reform Committee (1955).",
  truecitra: "Chitrapaksha held to the star itself: Spica at exactly 0° Libra.",
  kp: "Krishnamurti Paddhati; use with Placidus houses for KP work.",
  raman: "From B. V. Raman's books and ephemeris.",
  yukteshwar: "From The Holy Science (1894).",
  bhasin: "J. N. Bhasin's value, zero point about 364 CE.",
  ushashashi: "Usha and Shashi's value, zero point about 559 CE.",
  fagan: "Western sidereal standard.",
  tropical: "No ayanamsa: Western zodiac positions.",
};

export function julianCenturies(date: Date): number {
  const t = A.MakeTime(date);
  return t.tt / 36525;
}

export function ayanamsaValue(date: Date, a: Ayanamsa): number {
  if (a === "tropical") return 0;
  const T = julianCenturies(date);
  const precession = (5028.796195 * T + 1.1054348 * T * T) / 3600;
  return AYANAMSA_J2000[a] + precession;
}

function nutationDeg(time: A.AstroTime): number {
  return A.e_tilt(time).dpsi / 3600;
}

export function meanNode(T: number): number {
  return norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441);
}

export function trueNode(T: number): number {
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  const r = Math.PI / 180;
  const corr =
    -1.4979 * Math.sin(2 * (D - F) * r) - 0.15 * Math.sin(M * r) - 0.1226 * Math.sin(2 * D * r) +
    0.1176 * Math.sin(2 * F * r) - 0.0801 * Math.sin(2 * (Mp - F) * r);
  return norm360(meanNode(T) + corr);
}

const BODY_MAP: [PlanetId, A.Body][] = [
  ["Su", A.Body.Sun], ["Mo", A.Body.Moon], ["Ma", A.Body.Mars], ["Me", A.Body.Mercury],
  ["Ju", A.Body.Jupiter], ["Ve", A.Body.Venus], ["Sa", A.Body.Saturn],
  ["Ur", A.Body.Uranus], ["Ne", A.Body.Neptune], ["Pl", A.Body.Pluto],
];

/** Tropical apparent longitude (true ecliptic of date) for a body. */
export function tropicalLongitude(body: A.Body, date: Date): number {
  if (body === A.Body.Moon) return norm360(A.EclipticGeoMoon(date).lon);
  if (body === A.Body.Sun) return norm360(A.SunPosition(date).elon);
  return norm360(A.Ecliptic(A.GeoVector(body, date, true)).elon);
}

export function siderealMoonSun(date: Date, ayan: Ayanamsa = "lahiri") {
  const t = A.MakeTime(date);
  const off = ayanamsaValue(date, ayan) + (ayan === "tropical" ? 0 : nutationDeg(t));
  return {
    sun: norm360(tropicalLongitude(A.Body.Sun, date) - off),
    moon: norm360(tropicalLongitude(A.Body.Moon, date) - off),
  };
}

export interface PlanetPosition {
  id: PlanetId;
  lon: number; // in chosen zodiac
  tropical: number;
  sign: number;
  deg: number;
  speed: number; // deg/day
  retro: boolean;
  nakshatra: number;
  pada: number;
  nakLord: PlanetId;
  dignity: "Exalted" | "Debilitated" | "Own sign" | "Moolatrikona" | "";
}

export interface ChartData {
  date: Date;
  lat: number;
  lon: number;
  settings: ChartSettings;
  ayanamsa: number;
  obliquity: number;
  lst: number; // local sidereal time, degrees (RAMC)
  ascendant: number; // in chosen zodiac
  mc: number;
  ascTropical: number;
  cusps: number[]; // 12 house cusps (start of each house) in chosen zodiac
  planets: PlanetPosition[];
  houseOf: Record<string, number>; // 1..12 by chosen house system
  signHouseOf: Record<string, number>; // whole-sign house from Lagna
  placidusFallback: boolean;
  timeKnown: boolean;
}

const MOOLATRIKONA: Partial<Record<PlanetId, { sign: number; from: number; to: number }>> = {
  Su: { sign: 4, from: 0, to: 20 }, Mo: { sign: 1, from: 3, to: 30 }, Ma: { sign: 0, from: 0, to: 12 },
  Me: { sign: 5, from: 15, to: 20 }, Ju: { sign: 8, from: 0, to: 10 }, Ve: { sign: 6, from: 0, to: 15 },
  Sa: { sign: 10, from: 0, to: 20 },
};

export function dignityOf(id: PlanetId, lon: number): PlanetPosition["dignity"] {
  const s = signOf(lon);
  const d = degInSign(lon);
  const ex = EXALTATION[id];
  if (ex && ex.sign === s) return "Exalted";
  if (ex && (ex.sign + 6) % 12 === s) return "Debilitated";
  const mt = MOOLATRIKONA[id];
  if (mt && mt.sign === s && d >= mt.from && d < mt.to) return "Moolatrikona";
  if (OWN_SIGNS[id]?.includes(s)) return "Own sign";
  return "";
}

export function nakshatraOf(lon: number) {
  const span = 360 / 27;
  const idx = Math.floor(norm360(lon) / span);
  const within = norm360(lon) - idx * span;
  return { index: idx, name: NAKSHATRAS[idx], pada: Math.floor(within / (span / 4)) + 1, fraction: within / span, lord: nakshatraLord(idx) };
}

const rad = Math.PI / 180;
const deg = 180 / Math.PI;

function ascendantFrom(ramc: number, eps: number, lat: number): number {
  const y = Math.cos(ramc * rad);
  const x = -(Math.sin(ramc * rad) * Math.cos(eps * rad) + Math.tan(lat * rad) * Math.sin(eps * rad));
  return norm360(Math.atan2(y, x) * deg);
}

function mcFrom(ramc: number, eps: number): number {
  return norm360(Math.atan2(Math.sin(ramc * rad), Math.cos(ramc * rad) * Math.cos(eps * rad)) * deg);
}

function placidusCusps(ramc: number, eps: number, lat: number, asc: number, mc: number): number[] | null {
  const lonFromRa = (ra: number) => norm360(Math.atan2(Math.sin(ra * rad), Math.cos(ra * rad) * Math.cos(eps * rad)) * deg);
  const semiArc = (lambda: number) => {
    const dec = Math.asin(Math.sin(eps * rad) * Math.sin(lambda * rad));
    const v = -Math.tan(lat * rad) * Math.tan(dec);
    if (v < -1 || v > 1) return null;
    return Math.acos(v) * deg;
  };
  const solve = (frac: number, below: boolean): number | null => {
    let lambda = norm360(mc + (below ? 90 + frac * 90 : frac * 90));
    for (let i = 0; i < 60; i++) {
      const sa = semiArc(lambda);
      if (sa === null) return null;
      const ra = below ? ramc + sa + frac * (180 - sa) : ramc + frac * sa;
      const next = lonFromRa(ra);
      if (Math.abs(norm360(next - lambda + 180) - 180) < 1e-7) return next;
      lambda = next;
    }
    return lambda;
  };
  const c11 = solve(1 / 3, false);
  const c12 = solve(2 / 3, false);
  const c2 = solve(1 / 3, true);
  const c3 = solve(2 / 3, true);
  if (c11 === null || c12 === null || c2 === null || c3 === null) return null;
  const c = [asc, c2, c3, norm360(mc + 180), 0, 0, norm360(asc + 180), 0, 0, mc, c11, c12];
  c[4] = norm360(c11 + 180);
  c[5] = norm360(c12 + 180);
  c[7] = norm360(c2 + 180);
  c[8] = norm360(c3 + 180);
  return c;
}

export function porphyryCusps(asc: number, mc: number): number[] {
  const ic = norm360(mc + 180);
  const q1 = norm360(ic - asc) / 3; // asc -> ic
  const q2 = norm360(norm360(asc + 180) - ic) / 3; // ic -> desc
  const c = [asc, asc + q1, asc + 2 * q1, ic, ic + q2, ic + 2 * q2];
  return [...c, ...c.map((x) => x + 180)].map(norm360);
}

/** Which house (1-12) a longitude falls in, given cusps where cusps[i] begins house i+1. */
export function houseFromCusps(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i];
    const end = cusps[(i + 1) % 12];
    const span = norm360(end - start);
    if (norm360(lon - start) < span) return i + 1;
  }
  return 1;
}

/** House cusps (start of each house, chosen zodiac) for any supported system. */
function cuspsFor(system: HouseSystem, asc: number, mc: number, ramc: number, eps: number, lat: number, ascT: number, mcT: number, sidOffset: number): { cusps: number[]; placidusFallback: boolean } {
  let cusps: number[];
  let placidusFallback = false;
  const ascSign = signOf(asc);
  switch (system) {
    case "whole":
      cusps = Array.from({ length: 12 }, (_, i) => ((ascSign + i) % 12) * 30);
      break;
    case "equal":
      cusps = Array.from({ length: 12 }, (_, i) => norm360(asc + i * 30));
      break;
    case "porphyry":
      cusps = porphyryCusps(asc, mc);
      break;
    case "sripati": {
      // Sripati: Porphyry cusps are bhava madhyas; house starts at the midpoint (sandhi) before each.
      const mids = porphyryCusps(asc, mc);
      cusps = mids.map((m, i) => {
        const prev = mids[(i + 11) % 12];
        return norm360(prev + norm360(m - prev) / 2);
      });
      break;
    }
    case "placidus":
    default: {
      const pc = placidusCusps(ramc, eps, lat, ascT, mcT);
      if (pc) cusps = pc.map((c) => norm360(c - sidOffset));
      else {
        placidusFallback = true;
        cusps = porphyryCusps(asc, mc);
      }
    }
  }

  return { cusps, placidusFallback };
}

export function computeChart(date: Date, lat: number, lon: number, settings: ChartSettings = DEFAULT_SETTINGS, timeKnown = true): ChartData {
  const t = A.MakeTime(date);
  const tilt = A.e_tilt(t);
  const eps = tilt.tobl;
  const ayan = ayanamsaValue(date, settings.ayanamsa);
  const sidOffset = settings.ayanamsa === "tropical" ? 0 : ayan + nutationDeg(t);
  const T = julianCenturies(date);

  const gast = A.SiderealTime(date) * 15;
  const ramc = norm360(gast + lon);
  const ascT = ascendantFrom(ramc, eps, lat);
  const mcT = mcFrom(ramc, eps);
  const asc = norm360(ascT - sidOffset);
  const mc = norm360(mcT - sidOffset);

  const later = new Date(date.getTime() + 12 * 3600 * 1000);
  const earlier = new Date(date.getTime() - 12 * 3600 * 1000);

  const planets: PlanetPosition[] = [];
  const pushPlanet = (id: PlanetId, trop: number, speed: number) => {
    const l = norm360(trop - sidOffset);
    const nk = nakshatraOf(l);
    planets.push({
      id, lon: l, tropical: trop, sign: signOf(l), deg: degInSign(l), speed, retro: speed < 0,
      nakshatra: nk.index, pada: nk.pada, nakLord: nk.lord, dignity: dignityOf(id, l),
    });
  };
  for (const [id, body] of BODY_MAP) {
    const trop = tropicalLongitude(body, date);
    const a = tropicalLongitude(body, earlier);
    const b = tropicalLongitude(body, later);
    const speed = (norm360(b - a + 180) - 180);
    pushPlanet(id, trop, speed);
  }
  const node = settings.node === "true" ? trueNode(T) : meanNode(T);
  pushPlanet("Ra", node, -0.053);
  pushPlanet("Ke", norm360(node + 180), -0.053);
  // keep Rahu/Ketu right after Saturn
  const order: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke", "Ur", "Ne", "Pl"];
  planets.sort((p, q) => order.indexOf(p.id) - order.indexOf(q.id));

  const { cusps, placidusFallback } = cuspsFor(settings.houses, asc, mc, ramc, eps, lat, ascT, mcT, sidOffset);
  const ascSign = signOf(asc);

  const houseOf: Record<string, number> = {};
  const signHouseOf: Record<string, number> = {};
  for (const p of planets) {
    houseOf[p.id] = houseFromCusps(p.lon, cusps);
    signHouseOf[p.id] = ((p.sign - ascSign + 12) % 12) + 1;
  }

  return {
    date, lat, lon, settings, ayanamsa: ayan, obliquity: eps, lst: ramc, ascendant: asc, mc, ascTropical: ascT,
    cusps, planets, houseOf, signHouseOf, placidusFallback, timeKnown,
  };
}

export const planet = (c: ChartData, id: PlanetId) => c.planets.find((p) => p.id === id)!;
export const lordOfSign = (s: number) => SIGN_LORDS[((s % 12) + 12) % 12];

/** Moon's possible sidereal range across a whole civil day (used when the birth time is unknown). */
export function moonRangeForDay(noon: Date, ayan: Ayanamsa) {
  const start = siderealMoonSun(new Date(noon.getTime() - 12 * 3600000), ayan).moon;
  const end = siderealMoonSun(new Date(noon.getTime() + 12 * 3600000), ayan).moon;
  return { start, end };
}

/** Sidereal (or tropical) ascendant only — fast, for root-finding (e.g. KP horary numbers). */
export function ascendantAt(date: Date, lat: number, lon: number, settings: ChartSettings = DEFAULT_SETTINGS): number {
  const t = A.MakeTime(date);
  const eps = A.e_tilt(t).tobl;
  const sidOffset = settings.ayanamsa === "tropical" ? 0 : ayanamsaValue(date, settings.ayanamsa) + nutationDeg(t);
  const ramc = norm360(A.SiderealTime(date) * 15 + lon);
  return norm360(ascendantFrom(ramc, eps, lat) - sidOffset);
}

/**
 * Planets as at `date`, but houses (Ascendant, MC, cusps) from `houseDate`.
 * Used by KP horary, where the querent's number fixes the Ascendant.
 */
export function composeChart(planetsChart: ChartData, housesChart: ChartData): ChartData {
  const ascSign = signOf(housesChart.ascendant);
  const houseOf: Record<string, number> = {};
  const signHouseOf: Record<string, number> = {};
  for (const p of planetsChart.planets) {
    houseOf[p.id] = houseFromCusps(p.lon, housesChart.cusps);
    signHouseOf[p.id] = ((p.sign - ascSign + 12) % 12) + 1;
  }
  return {
    ...planetsChart, lst: housesChart.lst, ascendant: housesChart.ascendant, mc: housesChart.mc, ascTropical: housesChart.ascTropical,
    cusps: housesChart.cusps, placidusFallback: housesChart.placidusFallback, houseOf, signHouseOf,
  };
}

/** Ascendant and house cusps only — fast, for time searches (no planets). */
export function housesAt(date: Date, lat: number, lon: number, settings: ChartSettings = DEFAULT_SETTINGS): { asc: number; cusps: number[] } {
  const t = A.MakeTime(date);
  const eps = A.e_tilt(t).tobl;
  const sidOffset = settings.ayanamsa === "tropical" ? 0 : ayanamsaValue(date, settings.ayanamsa) + nutationDeg(t);
  const ramc = norm360(A.SiderealTime(date) * 15 + lon);
  const ascT = ascendantFrom(ramc, eps, lat);
  const mcT = mcFrom(ramc, eps);
  const asc = norm360(ascT - sidOffset);
  const mc = norm360(mcT - sidOffset);
  return { asc, cusps: cuspsFor(settings.houses, asc, mc, ramc, eps, lat, ascT, mcT, sidOffset).cusps };
}

/** Sidereal (or tropical) longitude of one Vedic body, matching computeChart exactly. */
export function bodyLongitude(id: PlanetId, date: Date, settings: ChartSettings = DEFAULT_SETTINGS): number {
  const t = A.MakeTime(date);
  const sidOffset = settings.ayanamsa === "tropical" ? 0 : ayanamsaValue(date, settings.ayanamsa) + nutationDeg(t);
  if (id === "Ra" || id === "Ke") {
    const T = julianCenturies(date);
    const node = settings.node === "true" ? trueNode(T) : meanNode(T);
    return norm360(node + (id === "Ke" ? 180 : 0) - sidOffset);
  }
  const body = BODY_MAP.find(([p]) => p === id)![1];
  return norm360(tropicalLongitude(body, date) - sidOffset);
}
