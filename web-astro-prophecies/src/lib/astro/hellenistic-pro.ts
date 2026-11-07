// Hellenistic techniques (tropical zodiac, whole-sign houses): sect, Lots, essential dignities,
// profections, zodiacal releasing and firdaria. Explanatory text is original.
import { planet, type ChartData } from "./engine";
import { norm360, signOf, SIGN_LORDS, type PlanetId } from "./constants";

export const SEVEN: PlanetId[] = ["Su", "Mo", "Me", "Ve", "Ma", "Ju", "Sa"];
export const CHALDEAN: PlanetId[] = ["Sa", "Ju", "Ma", "Su", "Ve", "Me", "Mo"];

export const isDay = (c: ChartData) => norm360(planet(c, "Su").lon - c.ascendant) >= 180;

export interface Lot { id: string; name: string; lon: number; theme: string }
export function lots(c: ChartData): Lot[] {
  const day = isDay(c), A = c.ascendant;
  const L = (id: PlanetId) => planet(c, id).lon;
  const f = (a: number, b: number) => norm360(day ? A + a - b : A + b - a);
  const fortune = f(L("Mo"), L("Su")), spirit = f(L("Su"), L("Mo"));
  return [
    { id: "fortune", name: "Fortune", lon: fortune, theme: "the body, health, circumstances and what happens to you" },
    { id: "spirit", name: "Spirit", lon: spirit, theme: "the mind, intentions, career and what you choose to do" },
    { id: "eros", name: "Eros", lon: f(L("Ve"), spirit), theme: "desire, love and what you long for" },
    { id: "necessity", name: "Necessity", lon: f(fortune, L("Me")), theme: "constraints, obligations and struggles" },
    { id: "courage", name: "Courage", lon: f(fortune, L("Ma")), theme: "boldness, daring and conflict" },
    { id: "victory", name: "Victory", lon: f(L("Ju"), spirit), theme: "success, faith and alliances" },
    { id: "nemesis", name: "Nemesis", lon: f(fortune, L("Sa")), theme: "hidden matters, endings and what must be faced" },
  ];
}

export const EXALT: Partial<Record<PlanetId, [number, number]>> = { Su: [0, 19], Mo: [1, 3], Me: [5, 15], Ve: [11, 27], Ma: [9, 28], Ju: [3, 15], Sa: [6, 21] };
export const TRIP: Record<number, [PlanetId, PlanetId, PlanetId]> = { 0: ["Su", "Ju", "Sa"], 1: ["Ve", "Mo", "Ma"], 2: ["Sa", "Me", "Ju"], 3: ["Ve", "Ma", "Mo"] };
const BOUNDS: [PlanetId, number][][] = [
  [["Ju", 6], ["Ve", 6], ["Me", 8], ["Ma", 5], ["Sa", 5]], [["Ve", 8], ["Me", 6], ["Ju", 8], ["Sa", 5], ["Ma", 3]],
  [["Me", 6], ["Ju", 6], ["Ve", 5], ["Ma", 7], ["Sa", 6]], [["Ma", 7], ["Ve", 6], ["Me", 6], ["Ju", 7], ["Sa", 4]],
  [["Ju", 6], ["Ve", 5], ["Sa", 7], ["Me", 6], ["Ma", 6]], [["Me", 7], ["Ve", 10], ["Ju", 4], ["Ma", 7], ["Sa", 2]],
  [["Sa", 6], ["Me", 8], ["Ju", 7], ["Ve", 7], ["Ma", 2]], [["Ma", 7], ["Ve", 4], ["Me", 8], ["Ju", 5], ["Sa", 6]],
  [["Ju", 12], ["Ve", 5], ["Me", 4], ["Sa", 5], ["Ma", 4]], [["Me", 7], ["Ju", 7], ["Ve", 8], ["Sa", 4], ["Ma", 4]],
  [["Me", 7], ["Ve", 6], ["Ju", 7], ["Ma", 5], ["Sa", 5]], [["Ve", 12], ["Ju", 4], ["Me", 3], ["Ma", 9], ["Sa", 2]],
];
const DECAN_CYCLE: PlanetId[] = ["Ma", "Su", "Ve", "Me", "Mo", "Sa", "Ju"];

export function boundLord(lon: number): PlanetId {
  const s = signOf(lon), d = norm360(lon) % 30;
  let acc = 0;
  for (const [p, n] of BOUNDS[s]) { acc += n; if (d < acc) return p; }
  return BOUNDS[s][4][0];
}
export const decanLord = (lon: number) => DECAN_CYCLE[Math.floor(norm360(lon) / 10) % 7];
export const domicileLord = (s: number) => SIGN_LORDS[s];
export const exaltLord = (s: number) => (Object.entries(EXALT).find(([, v]) => v![0] === s)?.[0] as PlanetId | undefined);
export const tripLords = (s: number) => TRIP[s % 4];

/** Essential dignity of a planet at a longitude (traditional point weights 5/4/3/2/1, −5 detriment, −4 fall). */
export function dignity(id: PlanetId, lon: number, day: boolean) {
  const s = signOf(lon);
  const tags: string[] = [];
  let score = 0;
  if (domicileLord(s) === id) { tags.push("Domicile"); score += 5; }
  if (EXALT[id]?.[0] === s) { tags.push("Exaltation"); score += 4; }
  const t = tripLords(s);
  if ((day ? t[0] : t[1]) === id) { tags.push("Triplicity"); score += 3; }
  if (boundLord(lon) === id) { tags.push("Bound"); score += 2; }
  if (decanLord(lon) === id) { tags.push("Decan"); score += 1; }
  if (domicileLord((s + 6) % 12) === id) { tags.push("Detriment"); score -= 5; }
  if (EXALT[id] && (EXALT[id]![0] + 6) % 12 === s) { tags.push("Fall"); score -= 4; }
  if (!tags.length) tags.push("Peregrine");
  return { tags, score };
}

export const JOYS: Partial<Record<PlanetId, number>> = { Me: 1, Mo: 3, Ve: 5, Ma: 6, Su: 9, Ju: 11, Sa: 12 };
export const WS_HOUSE = (c: ChartData, lon: number) => ((signOf(lon) - signOf(c.ascendant) + 12) % 12) + 1;

export const HOUSE_TOPICS = [
  "Helm: life, body, character", "Gate of Hades: livelihood, possessions", "Goddess: siblings, short trips, rites", "Subterranean: home, parents, foundations",
  "Good Fortune: children, pleasure", "Bad Fortune: illness, labour, servants", "Setting: partners, marriage, opponents", "Idle: endings, inheritance, hidden worries",
  "God: travel, religion, divination", "Midheaven: action, career, reputation", "Good Spirit: friends, benefactors, hopes", "Bad Spirit: enemies, confinement, loss",
];

/* ───────── Zodiacal releasing ───────── */

export const MINOR_YEARS = [15, 8, 20, 25, 19, 20, 8, 15, 12, 27, 30, 12];
const YEAR = 360; // days, per the tradition
export interface ZRPeriod { sign: number; start: number; end: number; lb?: boolean; peak?: boolean }

/** Level 1 periods (in days from birth) up to maxYears. */
export function zrL1(lotSign: number, maxYears = 100): ZRPeriod[] {
  const out: ZRPeriod[] = [];
  let t = 0, s = lotSign;
  while (t < maxYears * 365.25) {
    const len = MINOR_YEARS[s] * YEAR;
    out.push({ sign: s, start: t, end: t + len, peak: [0, 3, 6, 9].includes((s - lotSign + 12) % 12) });
    t += len; s = (s + 1) % 12;
  }
  return out;
}
/** Level 2 periods inside one L1 period: same sign years as months (30 days), with loosing of the bond. */
export function zrL2(l1: ZRPeriod, lotSign: number): ZRPeriod[] {
  const out: ZRPeriod[] = [];
  let t = l1.start, s = l1.sign, n = 0, lb = false;
  while (t < l1.end - 0.5) {
    if (n === 12 && !lb) { s = (l1.sign + 6) % 12; lb = true; }
    const len = MINOR_YEARS[s] * 30;
    out.push({ sign: s, start: t, end: Math.min(t + len, l1.end), lb: lb && n === 12, peak: [0, 3, 6, 9].includes((s - lotSign + 12) % 12) });
    t += len; s = (s + 1) % 12; n++;
  }
  return out;
}

/* ───────── Firdaria ───────── */

const FIRD_DAY: [PlanetId | "NN" | "SN", number][] = [["Su", 10], ["Ve", 8], ["Me", 13], ["Mo", 9], ["Sa", 11], ["Ju", 12], ["Ma", 7], ["NN", 3], ["SN", 2]];
const FIRD_NIGHT: [PlanetId | "NN" | "SN", number][] = [["Mo", 9], ["Sa", 11], ["Ju", 12], ["Ma", 7], ["Su", 10], ["Ve", 8], ["Me", 13], ["NN", 3], ["SN", 2]];
export interface Fird { lord: PlanetId | "NN" | "SN"; from: number; to: number; subs: { lord: PlanetId; from: number; to: number }[] }
export function firdaria(day: boolean): Fird[] {
  const seq = day ? FIRD_DAY : FIRD_NIGHT;
  let age = 0;
  const out: Fird[] = [];
  for (let cycle = 0; cycle < 2; cycle++) for (const [lord, yrs] of seq) {
    const subs: Fird["subs"] = [];
    if (lord !== "NN" && lord !== "SN") {
      const i0 = CHALDEAN.indexOf(lord);
      for (let k = 0; k < 7; k++) subs.push({ lord: CHALDEAN[(i0 + k) % 7], from: age + (yrs * k) / 7, to: age + (yrs * (k + 1)) / 7 });
    }
    out.push({ lord, from: age, to: age + yrs, subs });
    age += yrs;
    if (age >= 100) return out;
  }
  return out;
}

export const P_NAME: Record<string, string> = { Su: "Sun", Mo: "Moon", Me: "Mercury", Ve: "Venus", Ma: "Mars", Ju: "Jupiter", Sa: "Saturn", NN: "North Node", SN: "South Node" };
export const P_SIG: Record<string, string> = {
  Su: "visibility, leadership, honour and vitality", Mo: "the body, home, change and the public", Me: "learning, commerce, writing and skill",
  Ve: "love, pleasure, beauty and reconciliation", Ma: "action, effort, cutting and conflict", Ju: "growth, benefit, friends and good counsel",
  Sa: "duty, endurance, delays and lasting structures", NN: "increase and new directions", SN: "release and letting go",
};
