// Extra match-making checks for the Match Making Studio: South Indian Dashakoota
// (porutham), Mangal dosha with commonly cited cancellations, and the commonly
// cited Nadi / Bhakoot exceptions. Where traditions differ, the rule used is
// stated next to the result.
import type { ChartData } from "./engine";
import { planet } from "./engine";
import { SIGNS, SIGN_LORDS, type PlanetId } from "./constants";
import { relation } from "./vedic";
import { GANA, GANA_NAMES, YONI, nadiOf, yoniPoints } from "./matching";

export type Verdict = "good" | "average" | "bad" | "unscored";
export interface Porutham { name: string; verdict: Verdict; basis: string; meaning: string }

/** Inclusive count from star a to star b (1..27). */
const count = (a: number, b: number) => ((b - a + 27) % 27) + 1;

const RAJJU: { name: string; part: string; stars: number[] }[] = [
  { name: "Siro", part: "head", stars: [4, 13, 22] },
  { name: "Kantha", part: "neck", stars: [3, 5, 12, 14, 21, 23] },
  { name: "Nabhi", part: "navel", stars: [2, 6, 11, 15, 20, 24] },
  { name: "Kati", part: "waist", stars: [1, 7, 10, 16, 19, 25] },
  { name: "Pada", part: "feet", stars: [0, 8, 9, 17, 18, 26] },
];
export const rajjuOf = (nk: number) => RAJJU.find((r) => r.stars.includes(nk))!;

const VEDHA: [number, number][] = [[0, 17], [1, 16], [2, 15], [3, 14], [5, 21], [6, 20], [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23], [4, 13], [4, 22], [13, 22]];

export interface MoonFacts { sign: number; nakshatra: number; pada: number }

// Vashya porutham: for each bride Moon sign, the signs that are "vashya" to it.
const VASHYA_SIGNS: number[][] = [[4, 7], [3, 6], [5], [7, 8], [6], [11, 2], [5, 9], [3], [11], [0, 10], [0], [9]];

/** Ten poruthams. Counting runs from the bride's star (B) to the groom's star (A), as is customary. */
export function dashakoota(groom: MoonFacts, bride: MoonFacts): { items: Porutham[]; good: number; scored: number } {
  const n = count(bride.nakshatra, groom.nakshatra);
  const items: Porutham[] = [];

  const r9 = n % 9;
  items.push({ name: "Dina", verdict: [2, 4, 6, 8, 0].includes(r9) ? "good" : "bad", basis: `Count ${n}, remainder ${r9 === 0 ? 9 : r9} after 9`, meaning: "Day-to-day health and harmony." });

  const ga = GANA[groom.nakshatra], gb = GANA[bride.nakshatra];
  const gv: Verdict = ga === gb ? "good" : ga === 2 || gb === 2 ? "bad" : "average";
  items.push({ name: "Gana", verdict: gv, basis: `${GANA_NAMES[ga]} / ${GANA_NAMES[gb]}`, meaning: "Temperament. Same gana agrees, Deva with Manushya is middling, a Rakshasa mix with another gana does not." });

  items.push({ name: "Mahendra", verdict: [4, 7, 10, 13, 16, 19, 22, 25].includes(n) ? "good" : "bad", basis: `Count ${n}`, meaning: "Growth of the family and lasting prosperity." });

  items.push({ name: "Stree Deergha", verdict: n > 13 ? "good" : n >= 7 ? "average" : "bad", basis: `Count ${n} (more than 13 agrees)`, meaning: "Well-being and long life of the bride's side." });

  const ya = YONI[groom.nakshatra], yb = YONI[bride.nakshatra];
  const yp = yoniPoints(groom.nakshatra, bride.nakshatra);
  items.push({ name: "Yoni", verdict: yp >= 3 ? "good" : yp === 0 ? "bad" : "average", basis: `${ya} / ${yb} · ${yp} of 4 on the yoni table`, meaning: "Physical and instinctive compatibility." });

  const d = ((groom.sign - bride.sign + 12) % 12) + 1;
  items.push({ name: "Rasi", verdict: d === 1 || d > 6 ? "good" : "bad", basis: `Groom's Moon sign is ${d} from the bride's`, meaning: "Continuity of the family line. Same sign, or the groom's sign 7th or beyond from the bride's, agrees." });

  const la = SIGN_LORDS[groom.sign] as PlanetId, lb = SIGN_LORDS[bride.sign] as PlanetId;
  const r1 = relation(la, lb), r2 = relation(lb, la);
  const av: Verdict = r1 === "same" || (r1 === "friend" && r2 === "friend") ? "good" : r1 === "enemy" || r2 === "enemy" ? "bad" : "average";
  items.push({ name: "Rasi Adhipati", verdict: av, basis: `Sign lords ${la} / ${lb}`, meaning: "Mutual understanding, from the friendship of the Moon-sign lords." });

  const vOk = VASHYA_SIGNS[bride.sign].includes(groom.sign), vBack = VASHYA_SIGNS[groom.sign].includes(bride.sign);
  items.push({
    name: "Vashya",
    verdict: vOk || vBack ? "good" : groom.sign === bride.sign ? "average" : "bad",
    basis: vOk ? `${SIGNS[groom.sign]} is vashya to ${SIGNS[bride.sign]}` : vBack ? `${SIGNS[bride.sign]} is vashya to ${SIGNS[groom.sign]}` : groom.sign === bride.sign ? "Same Moon sign" : `${SIGNS[groom.sign]} and ${SIGNS[bride.sign]} are not a vashya pair`,
    meaning: "Mutual attraction, from the classical list of vashya sign pairs. Either direction counts; the same sign is middling.",
  });

  const rg = rajjuOf(groom.nakshatra), rb = rajjuOf(bride.nakshatra);
  items.push({ name: "Rajju", verdict: rg.name === rb.name ? "bad" : "good", basis: `${rg.name} (${rg.part}) / ${rb.name} (${rb.part})`, meaning: "Considered the most important porutham in the South: both stars in the same rajju group is avoided." });

  const vedha = VEDHA.some(([x, y]) => (x === groom.nakshatra && y === bride.nakshatra) || (y === groom.nakshatra && x === bride.nakshatra));
  items.push({ name: "Vedha", verdict: vedha ? "bad" : "good", basis: vedha ? "The two stars obstruct each other" : "No obstructing pair", meaning: "Affliction between the two stars." });

  const scored = items.filter((i) => i.verdict !== "unscored");
  return { items, good: scored.filter((i) => i.verdict === "good").length, scored: scored.length };
}

/* ───────── Mangal dosha ───────── */

export const MANGAL_HOUSES = [1, 2, 4, 7, 8, 12];
export interface MangalReport { from: { ref: string; house: number | null; present: boolean }[]; present: boolean; cancels: string[] }

export function mangal(c: ChartData): MangalReport {
  const ma = planet(c, "Ma"), mo = planet(c, "Mo"), ve = planet(c, "Ve"), ju = planet(c, "Ju");
  const h = (refSign: number) => ((ma.sign - refSign + 12) % 12) + 1;
  const from = [
    { ref: "Lagna", house: c.timeKnown ? c.signHouseOf.Ma : null, present: false },
    { ref: "Moon", house: h(mo.sign), present: false },
    { ref: "Venus", house: h(ve.sign), present: false },
  ].map((x) => ({ ...x, present: x.house !== null && MANGAL_HOUSES.includes(x.house) }));
  const present = from.some((x) => x.present);
  const cancels: string[] = [];
  if (present) {
    if ([0, 7].includes(ma.sign)) cancels.push("Mars is in its own sign (Aries or Scorpio)");
    if (ma.sign === 9) cancels.push("Mars is exalted in Capricorn");
    const fromJu = ((ma.sign - ju.sign + 12) % 12) + 1;
    if ([1, 5, 7, 9].includes(fromJu)) cancels.push(fromJu === 1 ? "Jupiter is with Mars" : `Jupiter aspects Mars (Mars is ${fromJu}th from Jupiter)`);
  }
  return { from, present, cancels };
}

/* ───────── Nadi and Bhakoot exceptions ───────── */

export function nadiException(a: MoonFacts, b: MoonFacts): { same: boolean; exceptions: string[] } {
  const same = nadiOf(a.nakshatra) === nadiOf(b.nakshatra);
  const ex: string[] = [];
  if (same) {
    if (a.sign === b.sign && a.nakshatra !== b.nakshatra) ex.push("Same Moon sign but different nakshatras");
    if (a.nakshatra === b.nakshatra && a.sign !== b.sign) ex.push("Same nakshatra but different Moon signs");
    if (a.nakshatra === b.nakshatra && a.pada !== b.pada) ex.push("Same nakshatra but different padas");
  }
  return { same, exceptions: ex };
}

export function bhakootException(a: MoonFacts, b: MoonFacts): { bad: boolean; distance: [number, number]; exceptions: string[] } {
  const d1 = ((b.sign - a.sign + 12) % 12) + 1, d2 = ((a.sign - b.sign + 12) % 12) + 1;
  const bad = [2, 12, 5, 9, 6, 8].includes(d1);
  const ex: string[] = [];
  if (bad) {
    const la = SIGN_LORDS[a.sign] as PlanetId, lb = SIGN_LORDS[b.sign] as PlanetId;
    if (la === lb) ex.push("Both Moon signs share the same lord");
    else if (relation(la, lb) === "friend" && relation(lb, la) === "friend") ex.push("The two Moon-sign lords are mutual friends");
  }
  return { bad, distance: [d1, d2], exceptions: ex };
}
