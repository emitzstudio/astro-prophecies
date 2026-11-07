// Analysis engines for the Jyotish Studio "Analysis" tab: Bhava Bala, Gochara (transits),
// Sade Sati, Varshaphala (Tajik solar return), Arudha padas / Upapada and dosha checks.
// Every rule is a published classical or widely used convention; simplifications are
// stated in the method notes returned alongside the numbers.
import { computeChart, planet, bodyLongitude, type ChartData, type ChartSettings } from "./engine";
import { norm360, signOf, degInSign, SIGNS, SIGN_LORDS, SEVEN_PLANETS, VEDIC_PLANETS, type PlanetId } from "./constants";
import { partialShadbala, ashtakavarga, detectYogas } from "./vedic";
import { mangal, type MangalReport } from "./matching-pro";

const houseFrom = (from: number, to: number) => ((to - from + 12) % 12) + 1;

/* ───────── Bhava Bala ───────── */
export interface BhavaRow { house: number; sign: number; lord: PlanetId; adhipati: number; dig: number; drishti: number; total: number; sav: number; rank: number }

/** BPHS sign classes used for Bhava Digbala, by the degree of the bhava madhya. */
function digClass(lon: number): "nara" | "jala" | "keeta" | "chatush" {
  const s = signOf(lon), d = degInSign(lon);
  if ([2, 5, 6, 10].includes(s) || (s === 8 && d < 15)) return "nara";
  if ([3, 11].includes(s) || (s === 9 && d >= 15)) return "jala";
  if (s === 7) return "keeta";
  return "chatush"; // Aries, Taurus, Leo, 2nd half Sagittarius, 1st half Capricorn
}
const DIG_STRONG = { nara: 1, jala: 4, keeta: 7, chatush: 10 } as const;
export const DIG_CLASS_LABEL = { nara: "Nara (human)", jala: "Jalachara (water)", keeta: "Keeta (insect)", chatush: "Chatushpada (quadruped)" } as const;

/** Parashari graha drishti by sign: fraction of a full aspect cast n houses away. */
export function drishtiFraction(id: PlanetId, n: number): number {
  if (n === 7) return 1;
  if (id === "Ma" && (n === 4 || n === 8)) return 1;
  if (id === "Ju" && (n === 5 || n === 9)) return 1;
  if (id === "Sa" && (n === 3 || n === 10)) return 1;
  if (n === 4 || n === 8) return 0.75;
  if (n === 5 || n === 9) return 0.5;
  if (n === 3 || n === 10) return 0.25;
  return 0;
}

export function isBenefic(c: ChartData, id: PlanetId): boolean {
  if (id === "Ju" || id === "Ve" || id === "Me") return true;
  if (id === "Mo") return norm360(planet(c, "Mo").lon - planet(c, "Su").lon) < 180; // waxing
  return false;
}

export function bhavaBala(c: ChartData): BhavaRow[] | null {
  if (!c.timeKnown) return null;
  const sb = new Map(partialShadbala(c).map((r) => [r.id, r.uchcha + (r.dig ?? 0) + r.naisargika]));
  const { sav } = ashtakavarga(c);
  const rows = Array.from({ length: 12 }, (_, i) => {
    const house = i + 1;
    const madhya = norm360(c.ascendant + 30 * i);
    const sign = signOf(madhya);
    const lord = SIGN_LORDS[sign];
    const strong = DIG_STRONG[digClass(madhya)];
    const gap = Math.abs(house - strong);
    const dist = Math.min(gap, 12 - gap);
    const dig = 60 - dist * 10;
    let dr = 0;
    for (const id of SEVEN_PLANETS) {
      const f = drishtiFraction(id, houseFrom(planet(c, id).sign, sign));
      if (f) dr += (isBenefic(c, id) ? 1 : -1) * f * 60;
    }
    const drishti = dr / 4;
    const adhipati = sb.get(lord) ?? 0;
    return { house, sign, lord, adhipati, dig, drishti, total: adhipati + dig + drishti, sav: sav[sign], rank: 0 };
  });
  [...rows].sort((a, b) => b.total - a.total).forEach((r, i) => { r.rank = i + 1; });
  return rows;
}
export const BHAVA_BALA_METHOD = "Bhavadhipati bala uses the lord's Uchcha + Dig + Naisargika bala (the parts of Shadbala this program computes). Bhava Digbala follows BPHS: Nara signs are strongest in the 1st, Jalachara in the 4th, Keeta in the 7th and Chatushpada in the 10th, losing 10 virupas per house away. Bhava Drishti bala sums sign-based Parashari aspects (full on the 7th and the special aspects, ¾, ½ and ¼ otherwise), benefics adding and malefics subtracting, divided by 4. Bhava madhya = Lagna degree + 30° per house. Sarvashtakavarga bindus are shown as a second, independent measure.";

/* ───────── Gochara (transits) ───────── */
/** Houses from the natal Moon where each planet's transit is classically favourable (Phaladeepika ch. 26). */
export const GOCHARA_GOOD: Record<string, number[]> = {
  Su: [3, 6, 10, 11], Mo: [1, 3, 6, 7, 10, 11], Ma: [3, 6, 11], Me: [2, 4, 6, 8, 10, 11],
  Ju: [2, 5, 7, 9, 11], Ve: [1, 2, 3, 4, 5, 8, 9, 11, 12], Sa: [3, 6, 11], Ra: [3, 6, 11], Ke: [3, 6, 11],
};
/** Vedha (obstruction) house for each favourable house, as commonly tabulated. */
export const VEDHA: Record<string, Record<number, number>> = {
  Su: { 3: 9, 6: 12, 10: 4, 11: 5 },
  Mo: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  Ma: { 3: 12, 6: 9, 11: 5 },
  Me: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  Ju: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  Ve: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  Sa: { 3: 12, 6: 9, 11: 5 }, Ra: { 3: 12, 6: 9, 11: 5 }, Ke: { 3: 12, 6: 9, 11: 5 },
};
const NO_VEDHA: [PlanetId, PlanetId][] = [["Su", "Sa"], ["Mo", "Me"]];

export interface GocharaRow { id: PlanetId; lon: number; sign: number; retro: boolean; fromMoon: number; fromLagna: number | null; good: boolean; vedhaBy: PlanetId[]; bav: number | null; sav: number }

export function gochara(c: ChartData, at: Date): { t: ChartData; rows: GocharaRow[] } {
  const t = computeChart(at, c.lat, c.lon, c.settings, true);
  const m = planet(c, "Mo").sign;
  const asc = signOf(c.ascendant);
  const { bav, sav } = ashtakavarga(c);
  const pos = VEDIC_PLANETS.map((id) => ({ id, p: planet(t, id), fromMoon: houseFrom(m, planet(t, id).sign) }));
  const rows = pos.map(({ id, p, fromMoon }) => {
    const good = GOCHARA_GOOD[id].includes(fromMoon);
    const vh = good ? VEDHA[id][fromMoon] : undefined;
    const vedhaBy = vh ? pos.filter((o) => o.id !== id && o.fromMoon === vh && !NO_VEDHA.some(([a, b]) => (a === id && b === o.id) || (b === id && a === o.id))).map((o) => o.id) : [];
    const b = (bav as Record<string, number[]>)[id];
    return { id, lon: p.lon, sign: p.sign, retro: p.retro, fromMoon, fromLagna: c.timeKnown ? houseFrom(asc, p.sign) : null, good, vedhaBy, bav: b ? b[p.sign] : null, sav: sav[p.sign] };
  });
  return { t, rows };
}

/* ───────── Sade Sati & Dhaiya ───────── */
export interface SaturnSpan { kind: "Sade Sati" | "Kantaka (4th)" | "Ashtama (8th)"; start: Date; end: Date }
export interface SadeSatiStatus { phase: string | null; house: number; current: SaturnSpan | null; next: SaturnSpan | null }

const DAY = 86400000;
export function sadeSati(c: ChartData, at = new Date()): SadeSatiStatus {
  const m = planet(c, "Mo").sign;
  const kindOf = (h: number): SaturnSpan["kind"] | null => ([12, 1, 2].includes(h) ? "Sade Sati" : h === 4 ? "Kantaka (4th)" : h === 8 ? "Ashtama (8th)" : null);
  const hAt = (d: Date) => houseFrom(m, signOf(bodyLongitude("Sa", d, c.settings)));
  // Scan 8 years back and 32 years ahead in 3-day steps; merge retrograde dips shorter than ~10 months.
  const spans: SaturnSpan[] = [];
  let prev: SaturnSpan["kind"] | null = null;
  for (let ms = at.getTime() - 8 * 365 * DAY; ms <= at.getTime() + 32 * 365 * DAY; ms += 3 * DAY) {
    const d = new Date(ms);
    const k = kindOf(hAt(d));
    const last = spans[spans.length - 1];
    if (k && k === prev) last.end = d;
    else if (k && last && last.kind === k && ms - last.end.getTime() < 300 * DAY) last.end = d;
    else if (k) spans.push({ kind: k, start: d, end: d });
    prev = k;
  }
  const h = hAt(at);
  const current = spans.find((s) => s.start <= at && at <= s.end) ?? null;
  const next = spans.find((s) => s.kind === "Sade Sati" && s.start > at) ?? null;
  const phase = h === 12 ? "Sade Sati — rising phase (Saturn 12th from Moon)" : h === 1 ? "Sade Sati — peak phase (Saturn over the Moon)" : h === 2 ? "Sade Sati — setting phase (Saturn 2nd from Moon)" : h === 4 ? "Kantaka Shani / Dhaiya (Saturn 4th from Moon)" : h === 8 ? "Ashtama Shani / Dhaiya (Saturn 8th from Moon)" : null;
  return { phase, house: h, current, next };
}

/* ───────── Varshaphala (Tajik annual chart) ───────── */
export interface Varsha { year: number; age: number; at: Date; chart: ChartData; muntha: number | null; munthaHouse: number | null; officials: { role: string; id: PlanetId; why: string }[]; dayBirth: boolean }

export function varshaphala(c: ChartData, year: number, birthYear: number): Varsha | null {
  const age = year - birthYear;
  if (age < 1) return null;
  const target = planet(c, "Su").lon;
  let d = c.date.getTime() + age * 365.25636 * DAY;
  for (let i = 0; i < 8; i++) {
    const diff = ((bodyLongitude("Su", new Date(d), c.settings) - target + 540) % 360) - 180;
    d -= (diff / 0.98565) * DAY;
    if (Math.abs(diff) < 1e-6) break;
  }
  const at = new Date(d);
  const chart = computeChart(at, c.lat, c.lon, c.settings, c.timeKnown);
  const vAsc = signOf(chart.ascendant);
  const muntha = c.timeKnown ? (signOf(c.ascendant) + age) % 12 : null;
  const sunAbove = norm360(planet(chart, "Su").lon - chart.ascendant) >= 180;
  const officials: Varsha["officials"] = [];
  if (muntha !== null) officials.push({ role: "Muntha lord", id: SIGN_LORDS[muntha], why: `Lord of the Muntha sign, ${SIGNS[muntha]}` });
  if (c.timeKnown) officials.push({ role: "Janma Lagna lord", id: SIGN_LORDS[signOf(c.ascendant)], why: "Lord of the birth Lagna" });
  if (c.timeKnown) officials.push({ role: "Varsha Lagna lord", id: SIGN_LORDS[vAsc], why: "Lord of the annual Lagna" });
  officials.push(sunAbove
    ? { role: "Dina pati (day return)", id: SIGN_LORDS[planet(chart, "Su").sign], why: "Lord of the Sun's sign" }
    : { role: "Ratri pati (night return)", id: SIGN_LORDS[planet(chart, "Mo").sign], why: "Lord of the Moon's sign" });
  return { year, age, at, chart, muntha, munthaHouse: muntha === null ? null : houseFrom(vAsc, muntha), officials, dayBirth: sunAbove };
}
export const VARSHA_METHOD = "The annual chart is cast for the moment the Sun returns to its exact natal sidereal longitude (same ayanamsa), at the birth place. Muntha starts in the natal Lagna sign and advances one sign per completed year. Tri-rashi pati, the final choice of the year lord (Varsheshwara) and Mudda dasha differ between Tajik texts and are not computed yet.";

/* ───────── Arudha padas & Upapada ───────── */
export interface Pada { house: number; sign: number; lord: PlanetId; name: string }
const PADA_NAMES: Record<number, string> = { 1: "Arudha Lagna (AL)", 7: "Darapada (A7)", 12: "Upapada (UL)" };

export function arudhaPadas(c: ChartData): Pada[] | null {
  if (!c.timeKnown) return null;
  const asc = signOf(c.ascendant);
  return Array.from({ length: 12 }, (_, i) => {
    const hs = (asc + i) % 12;
    const lord = SIGN_LORDS[hs];
    const ls = planet(c, lord).sign;
    let p = (ls + ((ls - hs + 12) % 12)) % 12;
    const from = (p - hs + 12) % 12;
    if (from === 0 || from === 6) p = (p + 9) % 12; // falls in the house itself or the 7th: take the 10th from there
    return { house: i + 1, sign: p, lord, name: PADA_NAMES[i + 1] ?? `A${i + 1}` };
  });
}

/* ───────── Doshas ───────── */
export interface Dosha { key: string; name: string; present: boolean; rule: string; detail: string; cancels?: string[]; concern: string; needsTime?: boolean; mangal?: MangalReport }

export function doshas(c: ChartData, ss: SadeSatiStatus): Dosha[] {
  const P = (id: PlanetId) => planet(c, id);
  const ys = detectYogas(c);
  const ks = ys.find((y) => y.name.startsWith("Kaal Sarp"));
  const kem = ys.find((y) => y.name.startsWith("Kemadruma"));
  const mg = mangal(c);
  const nodes = [P("Ra").sign, P("Ke").sign];
  const grahan = (["Su", "Mo"] as PlanetId[]).filter((id) => nodes.includes(P(id).sign));
  const out: Dosha[] = [
    { key: "mangal", name: "Mangal Dosha (Kuja Dosha)", present: mg.present, rule: "Mars in the 1st, 2nd, 4th, 7th, 8th or 12th, counted from the Lagna, the Moon and Venus.", detail: mg.from.map((f) => `From ${f.ref}: ${f.house === null ? "needs birth time" : `house ${f.house}${f.present ? " (counts)" : ""}`}`).join(" · "), cancels: mg.cancels, concern: "Mangal Dosha", mangal: mg },
    { key: "kaalsarp", name: "Kaal Sarp configuration", present: !!ks?.present, rule: ks?.rule ?? "", detail: ks?.detail ?? "", concern: "Kaal Sarp" },
    { key: "sadesati", name: "Sade Sati / Dhaiya (running now)", present: !!ss.phase, rule: "Saturn transiting the 12th, 1st or 2nd sign from the natal Moon (Sade Sati), or the 4th or 8th (Dhaiya).", detail: ss.phase ?? `Not running. Saturn is ${ss.house}th from the Moon.`, concern: "Sade Sati" },
    { key: "kemadruma", name: "Kemadruma", present: !!kem?.present, rule: kem?.rule ?? "No planet (other than Sun, Rahu, Ketu) in the 2nd or 12th from the Moon.", detail: kem?.detail ?? "", concern: "Weak Moon" },
    { key: "grahan", name: "Grahan yoga", present: grahan.length > 0, rule: "The Sun or the Moon in the same sign as Rahu or Ketu (a later, widely used rule).", detail: grahan.length ? `${grahan.map((g) => (g === "Su" ? "Sun" : "Moon")).join(" and ")} with a node.` : "Sun and Moon are clear of the nodes.", concern: grahan.includes("Mo") ? "Weak Moon" : "Weak Sun" },
    { key: "guruchandal", name: "Guru Chandala yoga", present: P("Ju").sign === P("Ra").sign, rule: "Jupiter in the same sign as Rahu (some authors also include Ketu).", detail: P("Ju").sign === P("Ra").sign ? "Jupiter shares a sign with Rahu." : "Jupiter is not with Rahu.", concern: "Weak Jupiter" },
  ];
  return out;
}
