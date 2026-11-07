// Classical Vedic derivations: divisional charts, Vimshottari dasha, yogas,
// Ashtakavarga, partial Shadbala, Jaimini karakas, KP lords.
import {
  norm360, signOf, degInSign, DASHA_ORDER, DASHA_YEARS, nakshatraLord, SIGN_LORDS,
  EXALTATION, OWN_SIGNS, NATURAL_FRIENDS, type PlanetId, SEVEN_PLANETS, PLANET_NAMES, SIGNS,
} from "./constants";
import { type ChartData, planet, nakshatraOf, porphyryCusps, houseFromCusps } from "./engine";

// ---------- Divisional charts (Parashari) ----------
export interface Varga { id: string; name: string; division: number; theme: string }
export const VARGAS: Varga[] = [
  { id: "D1", name: "Rasi", division: 1, theme: "Body and the whole life" },
  { id: "D2", name: "Hora", division: 2, theme: "Wealth" },
  { id: "D3", name: "Drekkana", division: 3, theme: "Siblings and courage" },
  { id: "D4", name: "Chaturthamsa", division: 4, theme: "Property and fortune" },
  { id: "D7", name: "Saptamsa", division: 7, theme: "Children" },
  { id: "D9", name: "Navamsa", division: 9, theme: "Spouse and dharma" },
  { id: "D10", name: "Dasamsa", division: 10, theme: "Career" },
  { id: "D12", name: "Dwadasamsa", division: 12, theme: "Parents" },
  { id: "D16", name: "Shodasamsa", division: 16, theme: "Vehicles and comforts" },
  { id: "D20", name: "Vimsamsa", division: 20, theme: "Spiritual practice" },
  { id: "D24", name: "Chaturvimsamsa", division: 24, theme: "Learning" },
  { id: "D27", name: "Bhamsa", division: 27, theme: "Strengths and weaknesses" },
  { id: "D30", name: "Trimsamsa", division: 30, theme: "Misfortunes" },
  { id: "D40", name: "Khavedamsa", division: 40, theme: "Maternal legacy" },
  { id: "D45", name: "Akshavedamsa", division: 45, theme: "Paternal legacy" },
  { id: "D60", name: "Shashtiamsa", division: 60, theme: "Past karma, overall" },
];

const isOdd = (s: number) => s % 2 === 0; // Aries (0) is an odd sign
const modality = (s: number) => s % 3; // 0 movable, 1 fixed, 2 dual

export function vargaSign(lon: number, division: number): number {
  const s = signOf(lon);
  const d = degInSign(lon);
  const part = Math.floor(d / (30 / division));
  switch (division) {
    case 1: return s;
    case 2: return isOdd(s) ? (d < 15 ? 4 : 3) : (d < 15 ? 3 : 4);
    case 3: return (s + part * 4) % 12;
    case 4: return (s + part * 3) % 12;
    case 7: return (s + (isOdd(s) ? 0 : 6) + part) % 12;
    case 9: return Math.floor(norm360(lon) / (30 / 9)) % 12;
    case 10: return (s + (isOdd(s) ? 0 : 8) + part) % 12;
    case 12: return (s + part) % 12;
    case 16: return ([0, 4, 8][modality(s)] + part) % 12;
    case 20: return ([0, 8, 4][modality(s)] + part) % 12;
    case 24: return ((isOdd(s) ? 4 : 3) + part) % 12;
    case 27: return ([0, 3, 6, 9][s % 4] + part) % 12;
    case 30: {
      if (isOdd(s)) return d < 5 ? 0 : d < 10 ? 10 : d < 18 ? 8 : d < 25 ? 2 : 6;
      return d < 5 ? 1 : d < 12 ? 5 : d < 20 ? 11 : d < 25 ? 9 : 7;
    }
    case 40: return ((isOdd(s) ? 0 : 6) + part) % 12;
    case 45: return ([0, 4, 8][modality(s)] + part) % 12;
    case 60: return (s + part) % 12;
    default: return s;
  }
}

export function vargaChart(c: ChartData, division: number) {
  return {
    ascSign: vargaSign(c.ascendant, division),
    signs: Object.fromEntries(c.planets.map((p) => [p.id, vargaSign(p.lon, division)])) as Record<PlanetId, number>,
  };
}

// ---------- Vimshottari dasha ----------
export interface DashaPeriod { lord: PlanetId; start: Date; end: Date; sub?: DashaPeriod[] }
const YEAR_MS = 365.25 * 86400000;

function subPeriods(lord: PlanetId, start: Date, totalMs: number, depth: number): DashaPeriod[] {
  const out: DashaPeriod[] = [];
  let idx = DASHA_ORDER.indexOf(lord);
  let t = start.getTime();
  for (let i = 0; i < 9; i++) {
    const l = DASHA_ORDER[(idx + i) % 9];
    const ms = (totalMs * DASHA_YEARS[l]) / 120;
    const p: DashaPeriod = { lord: l, start: new Date(t), end: new Date(t + ms) };
    if (depth > 1) p.sub = subPeriods(l, p.start, ms, depth - 1);
    out.push(p);
    t += ms;
  }
  idx = 0;
  return out;
}

export function vimshottari(c: ChartData): { balance: { lord: PlanetId; years: number }; periods: DashaPeriod[] } {
  const moon = planet(c, "Mo");
  const nk = nakshatraOf(moon.lon);
  const lord = nakshatraLord(nk.index);
  const totalMs = DASHA_YEARS[lord] * YEAR_MS;
  const elapsedMs = nk.fraction * totalMs;
  const firstStart = new Date(c.date.getTime() - elapsedMs);
  const periods: DashaPeriod[] = [];
  let t = firstStart.getTime();
  const startIdx = DASHA_ORDER.indexOf(lord);
  for (let i = 0; i < 9; i++) {
    const l = DASHA_ORDER[(startIdx + i) % 9];
    const ms = DASHA_YEARS[l] * YEAR_MS;
    const p: DashaPeriod = { lord: l, start: new Date(t), end: new Date(t + ms) };
    p.sub = subPeriods(l, p.start, ms, 2);
    periods.push(p);
    t += ms;
  }
  return { balance: { lord, years: (totalMs - elapsedMs) / YEAR_MS }, periods };
}

export const DASHA_LEVELS = ["Mahadasha", "Antardasha", "Pratyantardasha", "Sookshma dasha", "Prana dasha"] as const;

/** Children of any period, computed on demand (same Vimshottari proportions at every level). */
export function dashaChildren(p: DashaPeriod): DashaPeriod[] {
  if (!p.sub) p.sub = subPeriods(p.lord, p.start, p.end.getTime() - p.start.getTime(), 1);
  return p.sub;
}

export function currentDasha(periods: DashaPeriod[], at = new Date()) {
  const find = (ps?: DashaPeriod[]) => ps?.find((p) => p.start <= at && at < p.end);
  const md = find(periods);
  const ad = find(md?.sub);
  const pd = find(ad?.sub);
  const sd = pd ? find(dashaChildren(pd)) : undefined;
  const pr = sd ? find(dashaChildren(sd)) : undefined;
  return { md, ad, pd, sd, pr };
}

// ---------- Bhava Chalit (Sripati) ----------
/** House (1-12) of each body when houses are measured from Sripati sandhis (Porphyry bhava madhyas). */
export function chalitHouses(c: ChartData): { houses: Record<string, number>; madhya: number[] } {
  const mids = porphyryCusps(c.ascendant, c.mc);
  const sandhi = mids.map((m, i) => { const prev = mids[(i + 11) % 12]; return norm360(prev + norm360(m - prev) / 2); });
  const houses: Record<string, number> = {};
  for (const p of c.planets) houses[p.id] = houseFromCusps(p.lon, sandhi);
  return { houses, madhya: mids };
}

// ---------- Yogas ----------
export interface YogaResult { name: string; present: boolean; rule: string; detail: string; category: string }

const kendraFrom = (a: number, b: number) => [0, 3, 6, 9].includes((b - a + 12) % 12);
const houseFrom = (a: number, b: number) => ((b - a + 12) % 12) + 1;

export function detectYogas(c: ChartData): YogaResult[] {
  const P = (id: PlanetId) => planet(c, id);
  const asc = signOf(c.ascendant);
  const moon = P("Mo");
  const res: YogaResult[] = [];

  const gk = kendraFrom(moon.sign, P("Ju").sign);
  res.push({
    name: "Gaja Kesari Yoga", category: "Lunar", present: gk,
    rule: "Jupiter in a kendra (1st, 4th, 7th or 10th) counted from the Moon.",
    detail: `Jupiter is in house ${houseFrom(moon.sign, P("Ju").sign)} from the Moon.`,
  });

  const ba = P("Su").sign === P("Me").sign;
  res.push({
    name: "Budha-Aditya Yoga", category: "Solar", present: ba,
    rule: "Sun and Mercury occupy the same sign.",
    detail: ba ? `Both in ${SIGNS[P("Su").sign]}.` : `Sun in ${SIGNS[P("Su").sign]}, Mercury in ${SIGNS[P("Me").sign]}.`,
  });

  const cm = moon.sign === P("Ma").sign || (moon.sign + 6) % 12 === P("Ma").sign;
  res.push({
    name: "Chandra-Mangala Yoga", category: "Lunar", present: cm,
    rule: "Moon and Mars conjoined in a sign, or in mutual opposition.",
    detail: `Mars is in house ${houseFrom(moon.sign, P("Ma").sign)} from the Moon.`,
  });

  const mahapurusha: [PlanetId, string][] = [["Ma", "Ruchaka"], ["Me", "Bhadra"], ["Ju", "Hamsa"], ["Ve", "Malavya"], ["Sa", "Sasa"]];
  for (const [id, nm] of mahapurusha) {
    const p = P(id);
    const strong = EXALTATION[id]?.sign === p.sign || OWN_SIGNS[id]?.includes(p.sign);
    const kendra = kendraFrom(asc, p.sign);
    res.push({
      name: `${nm} Yoga (Pancha Mahapurusha)`, category: "Mahapurusha", present: !!strong && kendra && c.timeKnown,
      rule: `${PLANET_NAMES[id]} in its own or exaltation sign and in a kendra from the Lagna.`,
      detail: c.timeKnown
        ? `${PLANET_NAMES[id]} in ${SIGNS[p.sign]} (${strong ? "own/exalted" : "not own/exalted"}), house ${houseFrom(asc, p.sign)} from Lagna.`
        : "Needs a known birth time (depends on the Lagna).",
    });
  }

  const others = (["Ma", "Me", "Ju", "Ve", "Sa"] as PlanetId[]).map((id) => P(id).sign);
  const in2 = others.includes((moon.sign + 1) % 12);
  const in12 = others.includes((moon.sign + 11) % 12);
  res.push({
    name: "Sunapha Yoga", category: "Lunar", present: in2 && !in12,
    rule: "A planet other than the Sun (and the nodes) in the 2nd from the Moon, none in the 12th.", detail: "",
  });
  res.push({
    name: "Anapha Yoga", category: "Lunar", present: in12 && !in2,
    rule: "A planet other than the Sun (and the nodes) in the 12th from the Moon, none in the 2nd.", detail: "",
  });
  res.push({
    name: "Durudhara Yoga", category: "Lunar", present: in2 && in12,
    rule: "Planets other than the Sun (and the nodes) on both sides of the Moon (2nd and 12th).", detail: "",
  });
  const withMoon = others.includes(moon.sign);
  const kem = !in2 && !in12 && !withMoon;
  res.push({
    name: "Kemadruma Yoga", category: "Lunar", present: kem,
    rule: "No planet (other than the Sun and nodes) in the 2nd, 12th or with the Moon. Many texts list cancellations.",
    detail: kem ? "Check cancellations (e.g. planets in kendras from Lagna or Moon) before drawing conclusions." : "",
  });

  const marsH = houseFrom(asc, P("Ma").sign);
  const md = [1, 2, 4, 7, 8, 12].includes(marsH);
  res.push({
    name: "Mangal Dosha (Kuja Dosha)", category: "Dosha", present: md && c.timeKnown,
    rule: "Mars in the 1st, 2nd, 4th, 7th, 8th or 12th from the Lagna (variants also count from the Moon and Venus; many cancellations exist).",
    detail: c.timeKnown ? `Mars is in house ${marsH} from the Lagna; house ${houseFrom(moon.sign, P("Ma").sign)} from the Moon.` : "Needs a known birth time.",
  });

  const ra = P("Ra").lon;
  const inArc = SEVEN_PLANETS.every((id) => norm360(P(id).lon - ra) <= 180);
  const inArc2 = SEVEN_PLANETS.every((id) => norm360(P(id).lon - ra) >= 180);
  res.push({
    name: "Kaal Sarp configuration", category: "Dosha", present: inArc || inArc2,
    rule: "All seven classical planets hemmed between Rahu and Ketu. A later tradition; not found in the oldest classical texts.",
    detail: "Free remedies come first; please never pay for fear-based 'dosha removal'.",
  });

  const adhi = (["Me", "Ju", "Ve"] as PlanetId[]).every((id) => [5, 6, 7].includes(houseFrom(moon.sign, P(id).sign)));
  res.push({
    name: "Adhi Yoga", category: "Lunar", present: adhi,
    rule: "Mercury, Jupiter and Venus all in the 6th, 7th or 8th from the Moon.", detail: "",
  });
  return res;
}

// ---------- Ashtakavarga (Parashari bindu tables) ----------
type Contributor = PlanetId | "La";
const BAV: Record<string, Record<Contributor, number[]>> = {
  Su: { Su: [1,2,4,7,8,9,10,11], Mo: [3,6,10,11], Ma: [1,2,4,7,8,9,10,11], Me: [3,5,6,9,10,11,12], Ju: [5,6,9,11], Ve: [6,7,12], Sa: [1,2,4,7,8,9,10,11], La: [3,4,6,10,11,12] } as Record<Contributor, number[]>,
  Mo: { Su: [3,6,7,8,10,11], Mo: [1,3,6,7,10,11], Ma: [2,3,5,6,9,10,11], Me: [1,3,4,5,7,8,10,11], Ju: [1,4,7,8,10,11,12], Ve: [3,4,5,7,9,10,11], Sa: [3,5,6,11], La: [3,6,10,11] } as Record<Contributor, number[]>,
  Ma: { Su: [3,5,6,10,11], Mo: [3,6,11], Ma: [1,2,4,7,8,10,11], Me: [3,5,6,11], Ju: [6,10,11,12], Ve: [6,8,11,12], Sa: [1,4,7,8,9,10,11], La: [1,3,6,10,11] } as Record<Contributor, number[]>,
  Me: { Su: [5,6,9,11,12], Mo: [2,4,6,8,10,11], Ma: [1,2,4,7,8,9,10,11], Me: [1,3,5,6,9,10,11,12], Ju: [6,8,11,12], Ve: [1,2,3,4,5,8,9,11], Sa: [1,2,4,7,8,9,10,11], La: [1,2,4,6,8,10,11] } as Record<Contributor, number[]>,
  Ju: { Su: [1,2,3,4,7,8,9,10,11], Mo: [2,5,7,9,11], Ma: [1,2,4,7,8,10,11], Me: [1,2,4,5,6,9,10,11], Ju: [1,2,3,4,7,8,10,11], Ve: [2,5,6,9,10,11], Sa: [3,5,6,12], La: [1,2,4,5,6,7,9,10,11] } as Record<Contributor, number[]>,
  Ve: { Su: [8,11,12], Mo: [1,2,3,4,5,8,9,11,12], Ma: [3,5,6,9,11,12], Me: [3,5,6,9,11], Ju: [5,8,9,10,11], Ve: [1,2,3,4,5,8,9,10,11], Sa: [3,4,5,8,9,10,11], La: [1,2,3,4,5,8,9,11] } as Record<Contributor, number[]>,
  Sa: { Su: [1,2,4,7,8,10,11], Mo: [3,6,11], Ma: [3,5,6,10,11,12], Me: [6,8,9,10,11,12], Ju: [5,6,11,12], Ve: [6,11,12], Sa: [3,5,6,11], La: [1,3,4,6,10,11] } as Record<Contributor, number[]>,
};

export function ashtakavarga(c: ChartData) {
  const ascSign = signOf(c.ascendant);
  const pos: Record<Contributor, number> = { La: ascSign } as Record<Contributor, number>;
  for (const id of SEVEN_PLANETS) pos[id] = planet(c, id).sign;
  const bav: Record<string, number[]> = {};
  for (const target of SEVEN_PLANETS) {
    const row = new Array(12).fill(0);
    for (const [contrib, houses] of Object.entries(BAV[target]) as [Contributor, number[]][]) {
      for (const h of houses) row[(pos[contrib] + h - 1) % 12] += 1;
    }
    bav[target] = row;
  }
  const sav = new Array(12).fill(0).map((_, s) => SEVEN_PLANETS.reduce((a, id) => a + bav[id][s], 0));
  return { bav, sav, ascSign };
}

/** Did `contrib` (natal position) give a bindu to `target`'s BAV in `sign`? Used by the Kakshya chakra. */
export function binduFrom(c: ChartData, target: PlanetId, contrib: PlanetId | "La", sign: number): boolean {
  if (!BAV[target]) return false;
  const from = contrib === "La" ? signOf(c.ascendant) : planet(c, contrib).sign;
  return BAV[target][contrib].includes(((sign - from + 12) % 12) + 1);
}

// ---------- Partial Shadbala ----------
const NAISARGIKA: Record<string, number> = { Su: 60, Mo: 51.43, Ve: 42.86, Ju: 34.29, Me: 25.71, Ma: 17.14, Sa: 8.57 };
const DIG_POINT: Record<string, number> = { Su: 10, Ma: 10, Mo: 4, Ve: 4, Ju: 1, Me: 1, Sa: 7 };

export function partialShadbala(c: ChartData) {
  return SEVEN_PLANETS.map((id) => {
    const p = planet(c, id);
    const ex = EXALTATION[id]!;
    const debil = norm360(ex.sign * 30 + ex.deg + 180);
    const dist = Math.abs(norm360(p.lon - debil + 180) - 180);
    const uchcha = (180 - Math.abs(180 - dist)) / 3; // 0 at debilitation, 60 at exaltation
    const strongPoint = norm360(c.ascendant + (DIG_POINT[id] - 1) * 30);
    const dd = Math.abs(norm360(p.lon - strongPoint + 180) - 180);
    const dig = (180 - dd) / 3;
    return { id, uchcha: Math.abs(uchcha), dig: c.timeKnown ? dig : null, naisargika: NAISARGIKA[id] };
  });
}

// ---------- Jaimini ----------
export const KARAKA_NAMES = ["Atmakaraka", "Amatyakaraka", "Bhratrikaraka", "Matrikaraka", "Putrakaraka", "Gnatikaraka", "Darakaraka"];
export function charaKarakas(c: ChartData) {
  const ranked = SEVEN_PLANETS.map((id) => ({ id, deg: planet(c, id).deg })).sort((a, b) => b.deg - a.deg);
  return ranked.map((r, i) => ({ ...r, karaka: KARAKA_NAMES[i] }));
}

export function arudhaLagna(c: ChartData) {
  const asc = signOf(c.ascendant);
  const lord = SIGN_LORDS[asc];
  const lordSign = planet(c, lord).sign;
  const dist = (lordSign - asc + 12) % 12;
  let al = (lordSign + dist) % 12;
  const fromAsc = (al - asc + 12) % 12;
  if (fromAsc === 0 || fromAsc === 6) al = (al + 9) % 12; // classical exception: take the 10th from there
  return { sign: al, lord, lordSign };
}

// ---------- KP star and sub lords ----------
export function kpLords(lon: number) {
  const span = 360 / 27;
  const nk = nakshatraOf(lon);
  const starLord = nakshatraLord(nk.index);
  let within = norm360(lon) - nk.index * span;
  let width = span;
  let lord: PlanetId = starLord;
  const chain: PlanetId[] = [];
  // sub, sub-sub, sookshma, prana: each level divides the previous arc in Vimshottari proportion
  for (let level = 0; level < 4; level++) {
    const idx = DASHA_ORDER.indexOf(lord);
    let next: PlanetId = lord;
    let nextW = width;
    for (let i = 0; i < 9; i++) {
      const l = DASHA_ORDER[(idx + i) % 9];
      const w = (width * DASHA_YEARS[l]) / 120;
      if (within < w || i === 8) { next = l; nextW = w; break; }
      within -= w;
    }
    chain.push(next);
    lord = next;
    width = nextW;
  }
  return { signLord: SIGN_LORDS[signOf(lon)], starLord, subLord: chain[0], subSubLord: chain[1], sookshmaLord: chain[2], pranaLord: chain[3] };
}

// ---------- Relationship helper ----------
export function relation(a: PlanetId, b: PlanetId): "friend" | "neutral" | "enemy" | "same" {
  if (a === b) return "same";
  const r = NATURAL_FRIENDS[a];
  if (!r) return "neutral";
  if (r.friends.includes(b)) return "friend";
  if (r.enemies.includes(b)) return "enemy";
  return "neutral";
}

// ---------- KP significators ----------
export interface HouseSignificators { house: number; cuspSign: number; a: PlanetId[]; b: PlanetId[]; c: PlanetId[]; d: PlanetId[] }
const KP_BODIES: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];

/**
 * Four-fold KP significators per house (Krishnamurti's order of strength):
 * A = planets in the star of occupants, B = occupants, C = planets in the star of the cusp's sign lord, D = the sign lord.
 */
export function kpHouseSignificators(c: ChartData): HouseSignificators[] {
  const pos = KP_BODIES.map((id) => planet(c, id));
  return c.cusps.map((cusp, i) => {
    const house = i + 1;
    const occupants = pos.filter((p) => c.houseOf[p.id] === house).map((p) => p.id);
    const owner = SIGN_LORDS[signOf(cusp)];
    const inStarOf = (lords: PlanetId[]) => pos.filter((p) => lords.includes(nakshatraLord(p.nakshatra))).map((p) => p.id);
    return { house, cuspSign: signOf(cusp), a: inStarOf(occupants), b: occupants, c: inStarOf([owner]), d: [owner] };
  });
}

export const KP_MATTERS: { name: string; houses: number[]; note: string }[] = [
  { name: "Marriage", houses: [2, 7, 11], note: "Family, partner, fulfilment" },
  { name: "Career & job", houses: [2, 6, 10, 11], note: "Income, service, status, gains" },
  { name: "Business", houses: [7, 10, 11], note: "Partners, profession, gains" },
  { name: "Education", houses: [4, 9, 11], note: "Learning, higher study, success" },
  { name: "Children", houses: [2, 5, 11], note: "Family growth, progeny, fulfilment" },
  { name: "Property & vehicle", houses: [4, 11, 12], note: "Home, gain, investment" },
  { name: "Foreign travel", houses: [3, 9, 12], note: "Journeys, distant lands" },
  { name: "Health & recovery", houses: [1, 5, 11], note: "Vitality and relief (6, 8, 12 indicate strain)" },
];

/** All planets that signify any of the houses at any of the four levels. */
export function matterSignificators(sig: HouseSignificators[], houses: number[]): PlanetId[] {
  const set = new Set<PlanetId>();
  for (const h of houses) { const s = sig[h - 1]; [...s.a, ...s.b, ...s.c, ...s.d].forEach((p) => set.add(p)); }
  return KP_BODIES.filter((p) => set.has(p));
}

export const WEEKDAY_LORDS: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];

/** KP ruling planets for a chart cast at a given moment (day lord uses the civil weekday at the place). */
export function rulingPlanets(c: ChartData, tz: string) {
  const wd = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: tz }).format(c.date);
  const dayIdx = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd);
  const moon = kpLords(planet(c, "Mo").lon);
  const asc = kpLords(c.ascendant);
  return {
    day: WEEKDAY_LORDS[Math.max(0, dayIdx)],
    moonSign: moon.signLord, moonStar: moon.starLord, moonSub: moon.subLord,
    lagnaSign: asc.signLord, lagnaStar: asc.starLord, lagnaSub: asc.subLord,
  };
}
