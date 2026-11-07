// Twelve dasha systems beyond Vimshottari on one generic engine. Nakshatra systems divide
// each period in proportion to the lords' years, starting from the period's own lord.
// Sign (Jaimini) systems use equal twelfths; Kalachakra follows the BPHS pada tables. Method notes state every simplification.
import { planet, type ChartData } from "./engine";
import { EXALTATION, NAKSHATRAS, PLANET_NAMES, SIGNS, SIGN_LORDS, signOf, type PlanetId } from "./constants";
import { nakshatraOf } from "./engine";

const YEAR_MS = 365.25 * 86400000;

export interface GPeriod { key: string; label: string; start: Date; end: Date; idx: number }
export interface DashaSystem {
  id: string; name: string; kind: string;
  /** "ready" calculated; "soon" not yet built. */
  state: "ready" | "soon";
  levels: string[];
  note: string;
  soonWhy?: string;
}
export interface DashaRun { periods: GPeriod[]; children: (p: GPeriod) => GPeriod[]; balance?: string; applicability?: string; note: string }

interface Seq { keys: string[]; labels: string[]; years: number[] }
const P = (ids: PlanetId[], years: number[]): Seq => ({ keys: ids, labels: ids.map((i) => PLANET_NAMES[i]), years });

/* ───────── Nakshatra-based ───────── */

interface NakDef { seq: Seq; /** index into seq for a 0-based nakshatra */ start: (nak: number) => number; group?: (nak: number) => { pos: number; size: number }; applicability?: (c: ChartData) => string }

const ASHTOTTARI_GROUPS: { lord: number; naks: number[] }[] = [
  // Order: Sun, Moon, Mars, Mercury, Saturn, Jupiter, Rahu, Venus (Abhijit folded into the Saturn group).
  { lord: 0, naks: [5, 6, 7, 8] }, { lord: 1, naks: [9, 10, 11] }, { lord: 2, naks: [12, 13, 14, 15] }, { lord: 3, naks: [16, 17, 18] },
  { lord: 4, naks: [19, 20, 21] }, { lord: 5, naks: [22, 23, 24] }, { lord: 6, naks: [25, 26, 0, 1] }, { lord: 7, naks: [2, 3, 4] },
];

const NAK_DEFS: Record<string, NakDef> = {
  ashtottari: {
    seq: P(["Su", "Mo", "Ma", "Me", "Sa", "Ju", "Ra", "Ve"], [6, 15, 8, 17, 10, 19, 12, 21]),
    start: (n) => ASHTOTTARI_GROUPS.find((g) => g.naks.includes(n))!.lord,
    group: (n) => { const g = ASHTOTTARI_GROUPS.find((x) => x.naks.includes(n))!; return { pos: g.naks.indexOf(n), size: g.naks.length }; },
    applicability: (c) => {
      const ll = SIGN_LORDS[signOf(c.ascendant)];
      const h = ((planet(c, "Ra").sign - planet(c, ll).sign + 12) % 12) + 1;
      const ok = [1, 4, 5, 7, 9, 10].includes(h) && planet(c, "Ra").sign !== signOf(c.ascendant);
      return ok ? `Applies: Rahu is in house ${h} from the Lagna lord (a kendra or trikona) and not in the Lagna.` : `Classically applied when Rahu is in a kendra or trikona from the Lagna lord (not in the Lagna). Here Rahu is in house ${h} from it, so treat this system as secondary.`;
    },
  },
  yogini: {
    seq: { keys: ["Mo", "Su", "Ju", "Ma", "Me", "Sa", "Ve", "Ra"], labels: ["Mangala (Moon)", "Pingala (Sun)", "Dhanya (Jupiter)", "Bhramari (Mars)", "Bhadrika (Mercury)", "Ulka (Saturn)", "Siddha (Venus)", "Sankata (Rahu)"], years: [1, 2, 3, 4, 5, 6, 7, 8] },
    start: (n) => ((n + 1 + 3) % 8 + 7) % 8,
  },
  shodashottari: {
    seq: P(["Su", "Ma", "Ju", "Sa", "Ke", "Mo", "Me", "Ve"], [11, 12, 13, 14, 15, 16, 17, 18]),
    start: (n) => (n - 7 + 27) % 27 % 8,
    applicability: () => "Classically used for a daytime birth in the Moon's hora (dark fortnight) or a night birth in the Sun's hora (bright fortnight).",
  },
  dwadashottari: {
    seq: P(["Su", "Ju", "Ke", "Me", "Ra", "Ma", "Sa", "Mo"], [7, 9, 11, 13, 15, 17, 19, 21]),
    start: (n) => ((26 - n + 27) % 27) % 8,
    applicability: () => "Classically used when the Lagna falls in a Venus navamsha (Taurus or Libra).",
  },
  panchottari: {
    seq: P(["Su", "Mo", "Ma", "Me", "Sa", "Ju", "Ve"], [12, 13, 14, 15, 16, 17, 18]),
    start: (n) => (n - 16 + 27) % 27 % 7,
    applicability: () => "Classically used when the Lagna is Cancer in Cancer dwadashamsha.",
  },
  shattrimsha: {
    seq: P(["Mo", "Su", "Ju", "Ma", "Me", "Sa", "Ve", "Ra"], [1, 2, 3, 4, 5, 6, 7, 8]),
    start: (n) => (n - 21 + 27) % 27 % 8,
    applicability: () => "Classically used for a daytime birth in the Sun's hora or a night birth in the Moon's hora.",
  },
};

function propChildren(seq: Seq, p: GPeriod): GPeriod[] {
  const total = seq.years.reduce((a, b) => a + b, 0);
  const span = p.end.getTime() - p.start.getTime();
  const out: GPeriod[] = [];
  let t = p.start.getTime();
  for (let i = 0; i < seq.keys.length; i++) {
    const k = (p.idx + i) % seq.keys.length;
    const ms = (span * seq.years[k]) / total;
    out.push({ key: seq.keys[k], label: seq.labels[k], idx: k, start: new Date(t), end: new Date(t + ms) });
    t += ms;
  }
  return out;
}

function runNakshatra(c: ChartData, id: string): DashaRun {
  const def = NAK_DEFS[id];
  const nk = nakshatraOf(planet(c, "Mo").lon);
  const first = def.start(nk.index);
  const yrs = def.seq.years[first];
  const g = def.group?.(nk.index) ?? { pos: 0, size: 1 };
  const elapsedFrac = (g.pos + nk.fraction) / g.size;
  const startMs = c.date.getTime() - elapsedFrac * yrs * YEAR_MS;
  const periods: GPeriod[] = [];
  let t = startMs;
  const total = def.seq.years.reduce((a, b) => a + b, 0);
  // Cover at least 120 years from birth.
  const cycles = Math.ceil(120 / total) + 1;
  for (let i = 0; i < def.seq.keys.length * cycles; i++) {
    const k = (first + i) % def.seq.keys.length;
    const ms = def.seq.years[k] * YEAR_MS;
    periods.push({ key: def.seq.keys[k], label: def.seq.labels[k], idx: k, start: new Date(t), end: new Date(t + ms) });
    t += ms;
    if (t > c.date.getTime() + 121 * YEAR_MS) break;
  }
  return {
    periods,
    children: (p) => propChildren(def.seq, p),
    balance: `${def.seq.labels[first]} ${((1 - elapsedFrac) * yrs).toFixed(2)} y remaining at birth`,
    applicability: def.applicability?.(c),
    note: `Starts from the Moon's nakshatra (${nk.name}). Sub-periods start from the period's own lord, in proportion to each lord's years; 365.25-day years.${id === "ashtottari" ? " Abhijit is folded into the Saturn group, so the balance is measured across the 3 or 4 nakshatras of the lord's group." : ""}${id === "shattrimsha" ? " Abhijit is not counted separately." : ""}`,
  };
}

/* ───────── Sign-based (Jaimini) ───────── */

const SAVYA = new Set([0, 1, 2, 6, 7, 8]); // Aries–Gemini, Libra–Sagittarius: counted zodiacally
const isOdd = (s: number) => s % 2 === 0; // Aries = 0 is an odd sign

function lordOf(c: ChartData, s: number): PlanetId {
  // Scorpio and Aquarius have two lords; take the stronger: the one not in the sign itself, else with more company, else the higher degree.
  const pair: PlanetId[] | null = s === 7 ? ["Ma", "Ke"] : s === 10 ? ["Sa", "Ra"] : null;
  if (!pair) return SIGN_LORDS[s];
  const [a, b] = pair;
  const inA = planet(c, a).sign === s, inB = planet(c, b).sign === s;
  if (inA && !inB) return b;
  if (inB && !inA) return a;
  const company = (x: PlanetId) => c.planets.filter((p) => p.id !== x && p.sign === planet(c, x).sign && ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"].includes(p.id)).length;
  if (company(a) !== company(b)) return company(a) > company(b) ? a : b;
  return planet(c, a).deg >= planet(c, b).deg ? a : b;
}

/** Chara/Narayana years: count from the sign to its lord (zodiacal for savya signs, reverse otherwise), minus one; 12 if zero; ±1 for exalted/debilitated lord. */
function signYears(c: ChartData, s: number, forwardBy: (s: number) => boolean): number {
  const lord = lordOf(c, s);
  const ls = planet(c, lord).sign;
  const n = forwardBy(s) ? (ls - s + 12) % 12 : (s - ls + 12) % 12;
  let y = n === 0 ? 12 : n;
  const ex = EXALTATION[lord];
  if (ex && ex.sign === ls) y += 1;
  if (ex && (ex.sign + 6) % 12 === ls) y -= 1;
  return Math.max(1, Math.min(12, y));
}

function signLabel(s: number) { return SIGNS[s]; }

function buildSignRun(c: ChartData, order: number[], years: (s: number) => number, secondCycle: boolean, subFrom: (s: number, dir: 1 | -1) => number[], dir: 1 | -1, note: string, extra?: string): DashaRun {
  const periods: GPeriod[] = [];
  let t = c.date.getTime();
  const first = order.map((s) => ({ s, y: years(s) }));
  const list = secondCycle ? [...first, ...first.map((x) => ({ s: x.s, y: 12 - x.y }))].filter((x) => x.y > 0) : [...first, ...first, ...first];
  for (const { s, y } of list) {
    const ms = y * YEAR_MS;
    periods.push({ key: String(s), label: signLabel(s), idx: s, start: new Date(t), end: new Date(t + ms) });
    t += ms;
    if (t > c.date.getTime() + 121 * YEAR_MS) break;
  }
  const children = (p: GPeriod): GPeriod[] => {
    const signs = subFrom(p.idx, dir);
    const span = (p.end.getTime() - p.start.getTime()) / signs.length;
    return signs.map((s, i) => ({ key: String(s), label: signLabel(s), idx: s, start: new Date(p.start.getTime() + i * span), end: new Date(p.start.getTime() + (i + 1) * span) }));
  };
  return { periods, children, note, applicability: extra };
}

const seqFrom = (s: number, dir: 1 | -1, step = 1) => Array.from({ length: 12 }, (_, i) => (((s + dir * i * step) % 12) + 12) % 12);
/** Antardashas start from the sign after the dasha sign; the dasha sign itself comes last. */
const subNext = (s: number, dir: 1 | -1) => seqFrom((s + dir + 12) % 12, dir);

function stronger(c: ChartData, a: number, b: number): number {
  const cnt = (s: number) => c.planets.filter((p) => p.sign === s && ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"].includes(p.id)).length;
  if (cnt(a) !== cnt(b)) return cnt(a) > cnt(b) ? a : b;
  return planet(c, lordOf(c, a)).deg >= planet(c, lordOf(c, b)).deg ? a : b;
}

function runChara(c: ChartData): DashaRun {
  const lag = signOf(c.ascendant);
  const ninth = (lag + 8) % 12;
  const dir: 1 | -1 = SAVYA.has(ninth) ? 1 : -1;
  return buildSignRun(c, seqFrom(lag, dir), (s) => signYears(c, s, (x) => SAVYA.has(x)), true, subNext, dir,
    "K.N. Rao method: starts from the Lagna; direct when the 9th house is Aries, Taurus, Gemini, Libra, Scorpio or Sagittarius, otherwise reverse. Years = count from the sign to its lord minus one (12 when the lord is in the sign), +1 for an exalted and −1 for a debilitated lord. Scorpio and Aquarius take the stronger of their two lords. The second cycle runs 12 minus the first-cycle years. Antardashas are equal twelfths starting from the next sign.",
    `Dasha moves ${dir === 1 ? "zodiacally" : "in reverse"} because the 9th house is ${SIGNS[ninth]}.`);
}

function runSthira(c: ChartData): DashaRun {
  const lag = signOf(c.ascendant);
  const start = stronger(c, lag, (lag + 6) % 12);
  const dir: 1 | -1 = isOdd(start) ? 1 : -1;
  return buildSignRun(c, seqFrom(start, dir), (s) => [7, 8, 9][s % 3], false, subNext, dir,
    "Fixed years: 7 for movable, 8 for fixed and 9 for dual signs (96-year cycle). Simplified start: the stronger of the Lagna and 7th (more planets, then the lord's degree) instead of the Brahma graha's sign, which this version does not yet compute. Direct from an odd sign, reverse from an even sign. Antardashas are equal twelfths.",
    `Starts from ${SIGNS[start]} (the stronger of Lagna and 7th) — treat dates as approximate until the Brahma graha start is added.`);
}

function runNarayana(c: ChartData): DashaRun {
  const lag = signOf(c.ascendant);
  const start = stronger(c, lag, (lag + 6) % 12);
  const dir: 1 | -1 = isOdd(start) ? 1 : -1;
  const kind = start % 3; // 0 movable, 1 fixed, 2 dual
  const order = kind === 0 ? seqFrom(start, dir) : kind === 1 ? seqFrom(start, dir, 5) : [0, 3, 6, 9, 1, 4, 7, 10, 2, 5, 8, 11].map((k) => (((start + dir * k) % 12) + 12) % 12);
  return buildSignRun(c, order, (s) => signYears(c, s, (x) => isOdd(x)), true, (s, d) => seqFrom(s, d), dir,
    "Parashari Narayana dasha: starts from the stronger of the Lagna and 7th (more planets, then the lord's degree). Movable start: consecutive signs; fixed start: every sixth sign; dual start: kendras, then panapharas, then apoklimas. Direct from an odd sign, reverse from an even one. Years = count to the lord (forward for odd signs, backward for even) minus one, ±1 for exaltation or debility. Special exceptions for Saturn and Ketu are not applied. Antardashas are equal twelfths from the dasha sign.",
    `Starts from ${SIGNS[start]} (${["movable", "fixed", "dual"][kind]} sign).`);
}

/** Signs a sign aspects by Jaimini rasi drishti: movable↔fixed (not the adjacent one), dual↔dual. */
function rasiAspects(s: number): number[] {
  const k = s % 3;
  return Array.from({ length: 12 }, (_, t) => t).filter((t) => t !== s && (
    k === 2 ? t % 3 === 2 : k === 0 ? t % 3 === 1 && t !== (s + 1) % 12 : t % 3 === 0 && t !== (s + 11) % 12));
}

/** Parashara: aspected signs are reckoned zodiacally from fixed and odd dual signs, in reverse from movable and even dual signs. */
const drigDir = (s: number): 1 | -1 => (s % 3 === 1 || (s % 3 === 2 && isOdd(s)) ? 1 : -1);

function runDrig(c: ChartData): DashaRun {
  const lag = signOf(c.ascendant);
  const order: number[] = [];
  for (const h of [8, 9, 10]) {
    const g = (lag + h) % 12;
    const dir = drigDir(g);
    const dist = (t: number) => (((t - g) * dir) % 12 + 12) % 12;
    order.push(...[g, ...rasiAspects(g)].sort((x, y) => dist(x) - dist(y)));
  }
  const dup = order.length - new Set(order).size;
  return buildSignRun(c, order, (s) => signYears(c, s, (x) => isOdd(x)), true, (s, d) => seqFrom(s, d), drigDir((lag + 8) % 12),
    "Drig dasha as given by Parashara: the 9th house and the signs it aspects, then the 10th and its aspected signs, then the 11th and its aspected signs (rasi drishti: movable and fixed signs aspect each other except the adjacent one; dual signs aspect each other). Aspected signs are counted zodiacally from fixed and odd dual signs and in reverse from movable and even dual signs. Years: count from the sign to its lord (forward for odd, backward for even signs) minus one, ±1 for an exalted or debilitated lord; the second cycle runs 12 minus those years. Antardashas are equal twelfths from the dasha sign. Some teachers change the bases for dual-sign Lagnas; that variant is not used here.",
    `Groups start from ${SIGNS[(lag + 8) % 12]}, ${SIGNS[(lag + 9) % 12]} and ${SIGNS[(lag + 10) % 12]}.${dup ? ` With a dual-sign Lagna, ${dup} sign${dup > 1 ? "s repeat" : " repeats"} and others are skipped — this follows the text as written.` : ""}`);
}

function runSudarshana(c: ChartData): DashaRun {
  const lag = c.timeKnown ? signOf(c.ascendant) : planet(c, "Mo").sign;
  const periods: GPeriod[] = [];
  for (let i = 0; i < 120; i++) {
    const s = (lag + i) % 12;
    periods.push({ key: String(i), label: `House ${(i % 12) + 1} · ${SIGNS[s]}`, idx: s, start: new Date(c.date.getTime() + i * YEAR_MS), end: new Date(c.date.getTime() + (i + 1) * YEAR_MS) });
  }
  return {
    periods,
    children: (p) => {
      const span = (p.end.getTime() - p.start.getTime()) / 12;
      return Array.from({ length: 12 }, (_, i) => { const s = (p.idx + i) % 12; return { key: String(s), label: SIGNS[s], idx: s, start: new Date(p.start.getTime() + i * span), end: new Date(p.start.getTime() + (i + 1) * span) }; });
    },
    note: `Sudarshana Chakra dasha: one year per house counted from the ${c.timeKnown ? "Lagna" : "Moon (time unknown)"}, repeating every 12 years; each year divides into twelve months of about 30.4 days. Read each year's sign from the Lagna, Moon and Sun together in the Chakras tab.`,
  };
}

/* ───────── Kalachakra (BPHS 46; PVR / Jagannatha Hora tables) ───────── */

const KC_YEARS = [7, 16, 9, 21, 5, 9, 16, 7, 10, 4, 4, 10];
const SG = (t: string) => t.split(" ").map((a) => ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"].indexOf(a));
// [group][pada] → 9 signs. Groups: 0 Savya-1 (Ashwini), 1 Savya-2 (Bharani), 2 Apasavya-1 (Rohini), 3 Apasavya-2 (Mrigashira).
const KC_TABLE: number[][][] = [
  ["Ar Ta Ge Cn Le Vi Li Sc Sg", "Cp Aq Pi Sc Li Vi Cn Le Ge", "Ta Ar Pi Aq Cp Sg Ar Ta Ge", "Cn Le Vi Li Sc Sg Cp Aq Pi"].map(SG),
  ["Sc Li Vi Cn Le Ge Ta Ar Pi", "Aq Cp Sg Ar Ta Ge Cn Le Vi", "Li Sc Sg Cp Aq Pi Sc Li Vi", "Cn Le Ge Ta Ar Pi Aq Cp Sg"].map(SG),
  ["Sg Cp Aq Pi Ar Ta Ge Le Cn", "Vi Li Sc Pi Aq Cp Sg Sc Li", "Vi Le Cn Ge Ta Ar Sg Cp Aq", "Pi Ar Ta Ge Le Cn Vi Li Sc"].map(SG),
  ["Pi Aq Cp Sg Sc Li Vi Le Cn", "Ge Ta Ar Sg Cp Aq Pi Ar Ta", "Ge Le Cn Vi Li Sc Pi Aq Cp", "Sg Sc Li Vi Le Cn Ge Ta Ar"].map(SG),
];
const KC_GROUP = (nak: number) => [1, 7, 13, 19, 25].includes(nak) ? 1 : [3, 9, 15, 21].includes(nak) ? 2 : [4, 5, 10, 11, 16, 17, 22, 23].includes(nak) ? 3 : 0;
const kcSeq = (pada108: number) => KC_TABLE[KC_GROUP(Math.floor(pada108 / 4) % 27)][pada108 % 4];
const kcTotal = (seq: number[]) => seq.reduce((a, s) => a + KC_YEARS[s], 0);

function runKalachakra(c: ChartData): DashaRun {
  const moon = planet(c, "Mo").lon;
  const nk = nakshatraOf(moon);
  const pada108 = nk.index * 4 + (nk.pada - 1);
  const padaFrac = nk.fraction * 4 - (nk.pada - 1);
  const seq = kcSeq(pada108), total = kcTotal(seq);
  const savya = KC_GROUP(nk.index) < 2;
  // Elapsed portion of the pada's paramayush → locate the running sign.
  let elapsed = padaFrac * total, pos = 0;
  while (pos < 8 && elapsed >= KC_YEARS[seq[pos]]) { elapsed -= KC_YEARS[seq[pos]]; pos++; }
  const periods: GPeriod[] = [];
  let t = c.date.getTime() - elapsed * YEAR_MS, pd = pada108, i = pos;
  const endAt = c.date.getTime() + 121 * YEAR_MS;
  while (t < endAt) {
    const sq = kcSeq(pd);
    for (; i < 9 && t < endAt; i++) {
      const ms = KC_YEARS[sq[i]] * YEAR_MS;
      periods.push({ key: `${pd}.${i}`, label: SIGNS[sq[i]], idx: sq[i], start: new Date(t), end: new Date(t + ms) });
      t += ms;
    }
    i = 0; pd = (pd + 1) % 108;
  }
  const deha = savya ? seq[0] : seq[8], jeeva = savya ? seq[8] : seq[0];
  return {
    periods,
    children: (p) => {
      const [pdS, posS] = p.key.split(".");
      const sq = kcSeq(Number(pdS)), tot = kcTotal(sq), start = Number(posS) % 9;
      const span = p.end.getTime() - p.start.getTime();
      let tt = p.start.getTime();
      return Array.from({ length: 9 }, (_, j) => {
        const k = (start + j) % 9, ms = (span * KC_YEARS[sq[k]]) / tot;
        const g: GPeriod = { key: `${pdS}.${k}`, label: SIGNS[sq[k]], idx: sq[k], start: new Date(tt), end: new Date(tt + ms) };
        tt += ms; return g;
      });
    },
    balance: `${SIGNS[seq[pos]]} ${(KC_YEARS[seq[pos]] - elapsed).toFixed(2)} y remaining at birth`,
    applicability: `Moon in ${NAKSHATRAS[nk.index]} pada ${nk.pada} — ${savya ? "Savya (direct)" : "Apasavya (reverse)"} group, paramayush ${total} years. Deha ${SIGNS[deha]}, Jeeva ${SIGNS[jeeva]}.`,
    note: "Kalachakra dasha (BPHS ch. 46, tables as given by P.V.R. Narasimha Rao / Jagannatha Hora): the Moon's nakshatra pada fixes a sequence of nine signs (years Ar 7, Ta 16, Ge 9, Cn 21, Le 5, Vi 9, Li 16, Sc 7, Sg 10, Cp 4, Aq 4, Pi 10). The balance is the unelapsed part of the pada's paramayush; after the ninth sign the dasha moves to the next pada's sequence. Sub-periods run through the same nine signs from the dasha sign, in proportion to their years. Gati jumps (Manduka, Markati, Simhavalokana) are visible as sign jumps in the sequence; the extra results some texts attach to them are not interpreted here.",
  };
}

export const DASHA_SYSTEMS: DashaSystem[] = [
  { id: "vimshottari", name: "Vimshottari", kind: "Nakshatra · 120 years", state: "ready", levels: [], note: "" },
  { id: "ashtottari", name: "Ashtottari", kind: "Nakshatra · 108 years", state: "ready", levels: [], note: "" },
  { id: "yogini", name: "Yogini", kind: "Nakshatra · 36 years", state: "ready", levels: [], note: "" },
  { id: "shodashottari", name: "Shodashottari", kind: "Nakshatra · 116 years", state: "ready", levels: [], note: "" },
  { id: "dwadashottari", name: "Dwadashottari", kind: "Nakshatra · 112 years", state: "ready", levels: [], note: "" },
  { id: "panchottari", name: "Panchottari", kind: "Nakshatra · 105 years", state: "ready", levels: [], note: "" },
  { id: "shattrimsha", name: "Shattrimsha Sama", kind: "Nakshatra · 36 years", state: "ready", levels: [], note: "" },
  { id: "kalachakra", name: "Kalachakra", kind: "Nakshatra pada", state: "ready", levels: [], note: "" },
  { id: "chara", name: "Chara", kind: "Rasi (Jaimini)", state: "ready", levels: [], note: "" },
  { id: "sthira", name: "Sthira", kind: "Rasi (Jaimini)", state: "ready", levels: [], note: "" },
  { id: "narayana", name: "Narayana", kind: "Rasi (Jaimini)", state: "ready", levels: [], note: "" },
  { id: "drig", name: "Drig", kind: "Rasi (Jaimini)", state: "ready", levels: [], note: "" },
  { id: "sudarshana", name: "Sudarshana Chakra", kind: "Lagna · Moon · Sun", state: "ready", levels: [], note: "" },
];

export const SIGN_LEVELS = ["Mahadasha", "Antardasha", "Pratyantardasha", "Sookshma", "Prana"];
export const SUDARSHANA_LEVELS = ["Year", "Month", "Days", "Hours", "Minutes"];

export function runDasha(c: ChartData, id: string): DashaRun | null {
  if (NAK_DEFS[id]) return runNakshatra(c, id);
  if (id === "chara") return runChara(c);
  if (id === "sthira") return runSthira(c);
  if (id === "narayana") return runNarayana(c);
  if (id === "drig") return runDrig(c);
  if (id === "sudarshana") return runSudarshana(c);
  if (id === "kalachakra") return runKalachakra(c);
  return null;
}

/** Running path down to five levels. */
export function runningPath(run: DashaRun, at = new Date(), depth = 5): GPeriod[] {
  const out: GPeriod[] = [];
  let list = run.periods;
  for (let i = 0; i < depth; i++) {
    const p = list.find((x) => x.start <= at && at < x.end);
    if (!p) break;
    out.push(p);
    list = run.children(p);
  }
  return out;
}
