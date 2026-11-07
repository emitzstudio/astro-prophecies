// Varshaphal (Tajika annual chart): year lord, Muntha, Sahams, Mudda dasha, monthly charts and a year reading.
import { computeChart, bodyLongitude, nakshatraOf, planet, type ChartData } from "./engine";
import { varshaphala, type Varsha } from "./analysis";
import { vimshottari, relation, type DashaPeriod } from "./vedic";
import { judgeTajik, tajikAspect, tajikAspectList, TAJIK_PLANETS, VERDICT_LABEL, type TajikJudgement } from "./prashna";
import { norm360, signOf, degInSign, SIGNS, SIGN_LORDS, EXALTATION, PLANET_NAMES, type PlanetId } from "./constants";

const DAY = 86400000;
const houseFrom = (from: number, sign: number) => ((sign - from + 12) % 12) + 1;

/* ───────── Tri-rashi pati (day lord, night lord) by Varsha Lagna sign ───────── */
const TRI_RASHI: [PlanetId, PlanetId][] = [
  ["Su", "Ju"], ["Ve", "Mo"], ["Sa", "Me"], ["Ve", "Ma"], ["Ju", "Su"], ["Mo", "Ve"],
  ["Sa", "Me"], ["Ve", "Ma"], ["Sa", "Ju"], ["Ve", "Mo"], ["Sa", "Su"], ["Ve", "Ma"],
];

/* ───────── Planet strength (a simplified Pancha-vargiya style score, 0–20) ───────── */
export interface Strength { id: PlanetId; score: number; parts: string[]; aspectsLagna: boolean }

function combustNear(c: ChartData, id: PlanetId) {
  if (id === "Su") return false;
  const lim: Record<string, number> = { Mo: 12, Ma: 17, Me: 14, Ju: 11, Ve: 10, Sa: 15 };
  const d = Math.abs(norm360(planet(c, id).lon - planet(c, "Su").lon + 180) - 180);
  return d <= (lim[id] ?? 0);
}

export function strengthOf(c: ChartData, id: PlanetId): Strength {
  const p = planet(c, id);
  const parts: string[] = [];
  let s = 0;
  const lord = SIGN_LORDS[p.sign];
  if (p.dignity === "Exalted" || p.dignity === "Own sign" || p.dignity === "Moolatrikona") { s += 6; parts.push(p.dignity); }
  else if (p.dignity === "Debilitated") { s += 0.5; parts.push("Debilitated"); }
  else {
    const r = relation(id, lord);
    s += r === "friend" ? 4 : r === "neutral" ? 2.5 : 1.25;
    parts.push(`In ${r === "same" ? "own" : r}'s sign`);
  }
  const ex = EXALTATION[id];
  if (ex) {
    const dist = Math.abs(norm360(p.lon - (ex.sign * 30 + ex.deg) + 180) - 180); // 0 at exaltation point, 180 at debilitation
    s += (1 - dist / 180) * 6;
  } else s += 3;
  const h = c.signHouseOf[id];
  const hs = [1, 4, 7, 10].includes(h) ? 4 : [2, 5, 8, 11].includes(h) ? 2.5 : 1;
  s += hs; parts.push(`House ${h}`);
  if (h === 6 || h === 8 || h === 12) { s -= 1; parts.push("dusthana"); }
  if (p.retro) { s -= 1; parts.push("retrograde"); }
  if (combustNear(c, id)) { s -= 1.5; parts.push("combust"); }
  const asp = tajikAspect(p.sign, signOf(c.ascendant));
  const aspectsLagna = Boolean(asp);
  return { id, score: Math.max(0, Math.round(s * 10) / 10), parts, aspectsLagna };
}

/* ───────── Report ───────── */
export interface Official { role: string; id: PlanetId; why: string; strength: Strength }
export interface Saham { name: string; meaning: string; lon: number; sign: number; house: number; lord: PlanetId }
export interface MonthChart { n: number; at: Date; chart: ChartData; lagna: number; moon: number; moonNak: number; muntha: number; munthaHouse: number }
export interface VarshaReport {
  v: Varsha;
  birthChart: ChartData;
  lagnaSign: number;
  munthaSign: number;
  munthaLord: PlanetId;
  munthaHouse: number;
  triRashi: PlanetId;
  officials: Official[];
  yearLord: Official;
  yearLordWhy: string;
  mudda: DashaPeriod[];
  sahams: Saham[];
  months: MonthChart[];
  houseReads: { house: number; matter: string; j: TajikJudgement }[];
  munthaJudge: TajikJudgement;
  lagnaJudge: TajikJudgement;
}

export const HOUSE_MATTERS = ["Self, health, general tone", "Money and family", "Courage, siblings, effort", "Home, mother, comforts", "Children, learning, joy", "Work pressure, health, debts", "Partner and partnerships", "Sudden change, strain, inheritance", "Luck, travel, teachers", "Career and standing", "Gains and friends", "Expenses, rest, foreign matters"];

const MUNTHA_READ: Record<number, string> = {
  1: "Muntha in the 1st house: attention on the self, health and fresh starts; a year to take initiative.",
  2: "Muntha in the 2nd house: focus on income, savings, family and speech.",
  3: "Muntha in the 3rd house: effort, short travel, siblings and communication are active; courage is rewarded.",
  4: "Muntha in the 4th house: home, property, mother and peace of mind come to the front.",
  5: "Muntha in the 5th house: children, study, creativity and speculation themes; a generally favoured placement.",
  6: "Muntha in the 6th house: health, debts and work pressure need care; service and discipline help. Traditionally a testing placement.",
  7: "Muntha in the 7th house: partnerships, marriage and dealings with the public are in focus.",
  8: "Muntha in the 8th house: sudden changes, health and shared money need caution. Traditionally a testing placement.",
  9: "Muntha in the 9th house: fortune, travel, teachers and faith; a generally favoured placement.",
  10: "Muntha in the 10th house: career, status and responsibility are highlighted; a strong placement for work.",
  11: "Muntha in the 11th house: gains, friends and fulfilment of wishes; one of the most favoured placements.",
  12: "Muntha in the 12th house: expenses, withdrawal, foreign matters and rest; save energy and money. Traditionally a testing placement.",
};
export const munthaReading = (h: number) => MUNTHA_READ[h] ?? "";

/** Muntha by house: 3, 6, 8 and 12 are traditionally the testing places, others supportive. */
export const munthaTone = (h: number): "good" | "mixed" | "testing" => ([6, 8, 12].includes(h) ? "testing" : [3].includes(h) ? "mixed" : "good");

function solveSun(target: number, guess: Date, c: ChartData): Date {
  let d = guess.getTime();
  for (let i = 0; i < 10; i++) {
    const diff = ((bodyLongitude("Su", new Date(d), c.settings) - target + 540) % 360) - 180;
    d -= (diff / 0.98565) * DAY;
    if (Math.abs(diff) < 1e-6) break;
  }
  return new Date(d);
}

const MUDDA_DAYS_PER_YEAR = 3; // 120 Vimshottari years compressed into 360 days

function scalePeriod(p: DashaPeriod, anchor: number, k: number): DashaPeriod {
  const out: DashaPeriod = { lord: p.lord, start: new Date(anchor + (p.start.getTime() - anchor) * k), end: new Date(anchor + (p.end.getTime() - anchor) * k) };
  if (p.sub) out.sub = p.sub.map((s) => scalePeriod(s, anchor, k));
  return out;
}

/** Mudda dasha: the Vimshottari order from the Varsha Moon's nakshatra, 120 years compressed into 360 days. */
export function muddaDasha(vc: ChartData): DashaPeriod[] {
  const v = vimshottari(vc);
  const k = (MUDDA_DAYS_PER_YEAR * DAY) / (365.25 * DAY);
  return v.periods.map((p) => scalePeriod(p, vc.date.getTime(), k));
}

/* ───────── Sahams (sensitive points) ───────── */
interface SahamDef { name: string; meaning: string; f: (g: (k: string) => number, night: boolean, lord: (sign: number) => PlanetId) => [number, number, number]; rev?: boolean }
const SAHAMS: SahamDef[] = [
  { name: "Punya (fortune)", meaning: "Merit, fortune, general success", rev: true, f: (g) => [g("Mo"), g("Su"), g("La")] },
  { name: "Vidya (learning)", meaning: "Education and skill", rev: true, f: (g) => [g("Su"), g("Mo"), g("La")] },
  { name: "Yasha (fame)", meaning: "Reputation and recognition", rev: true, f: (g) => [g("Ju"), g("Punya"), g("La")] },
  { name: "Mahatmya (greatness)", meaning: "Honour and standing", rev: true, f: (g) => [g("Punya"), g("Ma"), g("La")] },
  { name: "Asha (hope)", meaning: "Wishes and expectations", rev: true, f: (g) => [g("Sa"), g("Ma"), g("La")] },
  { name: "Samarthya (capacity)", meaning: "Ability to carry out plans", rev: true, f: (g, _n, lord) => [g("Ma"), g(`L:${lord(signOf(g("Ma")))}`), g("La")] },
  { name: "Bhratri (siblings)", meaning: "Brothers and sisters", f: (g) => [g("Ju"), g("Sa"), g("La")] },
  { name: "Gaurava (respect)", meaning: "Respect and honour", rev: true, f: (g) => [g("Ju"), g("Mo"), g("Su")] },
  { name: "Pitri (father)", meaning: "Father and elders", rev: true, f: (g) => [g("Sa"), g("Su"), g("La")] },
  { name: "Matri (mother)", meaning: "Mother and home", rev: true, f: (g) => [g("Mo"), g("Ve"), g("La")] },
  { name: "Putra (children)", meaning: "Children", rev: true, f: (g) => [g("Ju"), g("Mo"), g("La")] },
  { name: "Vivaha (marriage)", meaning: "Marriage and partnership", rev: true, f: (g) => [g("Ve"), g("Sa"), g("La")] },
  { name: "Karma (work)", meaning: "Career and action", rev: true, f: (g) => [g("Ma"), g("Me"), g("La")] },
  { name: "Bandhu (kin)", meaning: "Relatives and close ones", rev: true, f: (g) => [g("Me"), g("Mo"), g("La")] },
  { name: "Vyapara (trade)", meaning: "Business and trade", rev: true, f: (g) => [g("Ma"), g("Sa"), g("La")] },
  { name: "Artha (wealth)", meaning: "Money and resources", f: (g, _n, lord) => [g("H2"), g(`L:${lord(signOf(g("H2")))}`), g("La")] },
  { name: "Paradesa (foreign)", meaning: "Foreign travel and settlement", f: (g, _n, lord) => [g("H9"), g(`L:${lord(signOf(g("H9")))}`), g("La")] },
];

export function sahamsOf(vc: ChartData, night: boolean): Saham[] {
  const asc = vc.ascendant;
  const cache: Record<string, number> = {};
  const get = (k: string): number => {
    if (k in cache) return cache[k];
    let v: number;
    if (k === "La") v = asc;
    else if (k.startsWith("L:")) v = planet(vc, k.slice(2) as PlanetId).lon;
    else if (k.startsWith("H")) v = norm360(asc + (Number(k.slice(1)) - 1) * 30);
    else if (k === "Punya") v = compute(SAHAMS[0]);
    else v = planet(vc, k as PlanetId).lon;
    cache[k] = v; return v;
  };
  const compute = (s: SahamDef): number => {
    const [a, b, c] = s.f(get, night, (sg) => SIGN_LORDS[sg]);
    const [x, y] = s.rev && night ? [b, a] : [a, b];
    return norm360(x - y + c);
  };
  return SAHAMS.map((s) => {
    const lon = compute(s);
    const sign = signOf(lon);
    return { name: s.name, meaning: s.meaning, lon, sign, house: houseFrom(signOf(asc), sign), lord: SIGN_LORDS[sign] };
  });
}

/* ───────── Whole report ───────── */
export function defaultVarshaYear(c: ChartData, now = new Date()): number {
  const by = c.date.getUTCFullYear();
  const y = now.getUTCFullYear();
  const v = varshaphala(c, y, by);
  if (v && v.at.getTime() <= now.getTime()) return y;
  return Math.max(by + 1, y - 1);
}

export function varshaReport(c: ChartData, year: number): VarshaReport | null {
  if (!c.timeKnown) return null;
  const v = varshaphala(c, year, c.date.getUTCFullYear());
  if (!v || v.muntha === null || v.munthaHouse === null) return null;
  const vc = v.chart;
  const lagnaSign = signOf(vc.ascendant);
  const munthaSign = v.muntha;
  const munthaLord = SIGN_LORDS[munthaSign];
  const [dayLord, nightLord] = TRI_RASHI[lagnaSign];
  const triRashi = v.dayBirth ? dayLord : nightLord;
  const base = v.officials.map((o) => ({ ...o, strength: strengthOf(vc, o.id) }));
  const officials: Official[] = [...base, { role: `Tri-rashi pati (${v.dayBirth ? "day" : "night"} return)`, id: triRashi, why: `Day/night lord of ${SIGNS[lagnaSign]}, the Varsha Lagna sign`, strength: strengthOf(vc, triRashi) }];
  const uniq: Official[] = [];
  for (const o of officials) {
    const prev = uniq.find((u) => u.id === o.id);
    if (prev) { prev.role = `${prev.role} + ${o.role}`; prev.why = `${prev.why}; ${o.why}`; } else uniq.push({ ...o });
  }
  const seeing = uniq.filter((o) => o.strength.aspectsLagna);
  const pool = seeing.length ? seeing : uniq;
  const yearLord = pool.reduce((a, b) => (b.strength.score > a.strength.score ? b : a));
  const yearLordWhy = seeing.length
    ? `${PLANET_NAMES[yearLord.id]} is among the five officials, has a Tajik aspect to the Varsha Lagna and scores highest (${yearLord.strength.score}) among those that do.`
    : `None of the five officials aspects the Varsha Lagna, so the strongest of them, ${PLANET_NAMES[yearLord.id]} (${yearLord.strength.score}), is taken.`;
  const night = !v.dayBirth;
  const sahams = sahamsOf(vc, night);
  const mudda = muddaDasha(vc);
  const natalSun = planet(c, "Su").lon;
  const months: MonthChart[] = [];
  for (let n = 1; n <= 12; n++) {
    const at = n === 1 ? v.at : solveSun(norm360(natalSun + (n - 1) * 30), new Date(v.at.getTime() + (n - 1) * 30.44 * DAY), c);
    const ch = computeChart(at, c.lat, c.lon, c.settings, true);
    const ms = (munthaSign + (n - 1)) % 12;
    months.push({ n, at, chart: ch, lagna: signOf(ch.ascendant), moon: planet(ch, "Mo").sign, moonNak: planet(ch, "Mo").nakshatra, muntha: ms, munthaHouse: houseFrom(signOf(ch.ascendant), ms) });
  }
  const houseReads = HOUSE_MATTERS.map((matter, i) => ({ house: i + 1, matter, j: judgeTajik(vc, i + 1) }));
  return {
    v, birthChart: c, lagnaSign, munthaSign, munthaLord, munthaHouse: v.munthaHouse, triRashi, officials: uniq, yearLord, yearLordWhy, mudda, sahams, months, houseReads,
    munthaJudge: judgeTajik(vc, v.munthaHouse), lagnaJudge: judgeTajik(vc, 1),
  };
}

export { tajikAspectList, TAJIK_PLANETS, VERDICT_LABEL, nakshatraOf, degInSign };

export const VARSHA_NOTES = [
  "Solar return: the chart is cast for the exact moment the Sun returns to its natal sidereal longitude (same ayanamsa as the natal chart), at the birth place.",
  "Muntha starts in the natal Lagna and moves one sign each completed year. Its house is counted from the Varsha Lagna.",
  "Year lord (Varsheshwara): chosen from the five officials (Muntha lord, Janma Lagna lord, Varsha Lagna lord, Dina or Ratri pati, Tri-rashi pati). Those that aspect the Varsha Lagna by Tajik aspect are preferred, then the highest strength score. The score is a simplified Pancha-vargiya style measure (sign, exaltation distance, house, retrograde and combustion), so it can differ from software that adds Hadda, Drekkana and Navamsa bala in full.",
  "Mudda dasha: Vimshottari order from the Varsha Moon's nakshatra, 120 years compressed into 360 days (3 days per Vimshottari year).",
  "Sahams are computed by the standard day and night formulas without the extra 30-degree correction some texts add.",
  "Monthly charts are cast when the Sun is at its natal longitude plus 30 degrees for each month; Muntha advances one sign per month.",
  "Tajik texts differ in several of these rules. Treat the result as guidance for reflection, not a guarantee, and never as a basis for health, legal or money decisions.",
];
