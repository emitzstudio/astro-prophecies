// Ashtakoota (36-point) compatibility from the two Moons.
// Koota rules follow the commonly published North Indian scheme, with the full
// five-group Vashya table and the full fourteen-yoni table (the version used by
// the open-source Maitreya software), so every koota is fully scored.
import { SIGN_LORDS, type PlanetId } from "./constants";
import { relation } from "./vedic";

export const GANA = [0,1,2,1,0,1,0,0,2, 2,1,1,0,2,0,2,0,2, 2,1,1,0,2,2,1,1,0]; // 0 Deva, 1 Manushya, 2 Rakshasa
export const GANA_NAMES = ["Deva", "Manushya", "Rakshasa"];
const NADI_PATTERN = [0, 1, 2, 2, 1, 0];
export const NADI_NAMES = ["Adi", "Madhya", "Antya"];
export const nadiOf = (nk: number) => NADI_PATTERN[nk % 6];
export const YONI = ["Horse","Elephant","Sheep","Serpent","Serpent","Dog","Cat","Sheep","Cat","Rat","Rat","Cow","Buffalo","Tiger","Buffalo","Tiger","Deer","Deer","Dog","Monkey","Mongoose","Monkey","Lion","Horse","Lion","Cow","Elephant"];
export const YONI_ENEMIES: [string, string][] = [["Horse","Buffalo"],["Elephant","Lion"],["Sheep","Monkey"],["Serpent","Mongoose"],["Dog","Deer"],["Cat","Rat"],["Cow","Tiger"]];
export const VARNA_NAMES = ["Brahmin", "Kshatriya", "Vaishya", "Shudra"];
// water signs Brahmin, fire Kshatriya, earth Vaishya, air Shudra
const varnaRank = (s: number) => [1, 2, 3, 0][s % 4];

export const VASHYA_GROUPS = ["Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"] as const;
// Symmetric table, order as VASHYA_GROUPS (quadruped, human, water, wild, insect).
const VASHYA_TABLE = [
  [2, 1, 1, 0, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];
export const YONI_ORDER = ["Horse","Elephant","Sheep","Serpent","Dog","Cat","Rat","Cow","Buffalo","Tiger","Deer","Monkey","Mongoose","Lion"];
// Symmetric 14 x 14 yoni table, order as YONI_ORDER. 4 same yoni, 0 sworn enemies.
const YONI_TABLE = [
  [4,2,2,3,2,2,2,1,0,1,3,3,2,1],
  [2,4,3,3,2,2,2,2,3,1,2,3,2,0],
  [2,3,4,2,1,2,1,3,3,1,2,0,3,1],
  [3,3,2,4,2,1,1,1,1,2,2,2,0,2],
  [2,2,1,2,4,2,1,2,2,1,0,2,1,1],
  [2,2,2,1,2,4,0,2,2,1,3,3,2,1],
  [2,2,1,1,1,0,4,2,2,2,2,2,1,2],
  [1,2,3,1,2,2,2,4,3,0,3,2,2,1],
  [0,3,3,1,2,2,2,3,4,1,2,2,2,1],
  [1,1,1,2,1,1,2,0,1,4,1,1,2,1],
  [3,2,2,2,0,3,2,3,2,1,4,2,2,1],
  [3,3,0,2,2,3,2,2,2,1,2,4,3,2],
  [2,2,3,0,1,2,1,2,2,2,2,3,4,2],
  [1,0,1,2,1,1,2,1,1,1,1,2,2,4],
];
/** Yoni points (0-4) between two nakshatras. */
export const yoniPoints = (nkA: number, nkB: number) => YONI_TABLE[YONI_ORDER.indexOf(YONI[nkA])][YONI_ORDER.indexOf(YONI[nkB])];
const YONI_WORD = ["sworn enemies", "unfriendly", "neutral", "friendly", "same yoni"];

export function vashyaGroup(sign: number, deg: number): string {
  if (sign === 0 || sign === 1) return "Chatushpada";
  if (sign === 8) return deg < 15 ? "Manava" : "Chatushpada";
  if (sign === 9) return deg < 15 ? "Chatushpada" : "Jalachara";
  if ([2, 5, 6, 10].includes(sign)) return "Manava";
  if (sign === 3 || sign === 11) return "Jalachara";
  if (sign === 4) return "Vanachara";
  return "Keeta";
}

export interface MoonInfo { sign: number; deg: number; nakshatra: number }
export interface KootaScore { name: string; max: number; score: number; note: string }

export function ashtakoota(groom: MoonInfo, bride: MoonInfo): { kootas: KootaScore[]; total: number } {
  const k: KootaScore[] = [];
  // Varna (1)
  const vg = varnaRank(groom.sign), vb = varnaRank(bride.sign);
  k.push({ name: "Varna", max: 1, score: vg <= vb ? 1 : 0, note: `${VARNA_NAMES[vg]} / ${VARNA_NAMES[vb]}` });
  // Vashya (2)
  const ga = vashyaGroup(groom.sign, groom.deg), gb = vashyaGroup(bride.sign, bride.deg);
  const vi = (g: string) => VASHYA_GROUPS.indexOf(g as (typeof VASHYA_GROUPS)[number]);
  k.push({ name: "Vashya", max: 2, score: VASHYA_TABLE[vi(ga)][vi(gb)], note: `${ga} / ${gb}` });
  // Tara (3)
  const t1 = ((groom.nakshatra - bride.nakshatra + 27) % 27) % 9;
  const t2 = ((bride.nakshatra - groom.nakshatra + 27) % 27) % 9;
  const bad = (r: number) => [2, 4, 6].includes(r); // 3rd, 5th, 7th taras (0-based remainders)
  k.push({ name: "Tara", max: 3, score: (bad(t1) ? 0 : 1.5) + (bad(t2) ? 0 : 1.5), note: "Counted in both directions" });
  // Yoni (4)
  const ya = YONI[groom.nakshatra], yb = YONI[bride.nakshatra];
  const yp = yoniPoints(groom.nakshatra, bride.nakshatra);
  k.push({ name: "Yoni", max: 4, score: yp, note: `${ya} / ${yb} (${YONI_WORD[yp]})` });
  // Graha Maitri (5)
  const la = SIGN_LORDS[groom.sign] as PlanetId, lb = SIGN_LORDS[bride.sign] as PlanetId;
  const r1 = relation(la, lb), r2 = relation(lb, la);
  let gm = 0;
  if (r1 === "same") gm = 5;
  else {
    const key = [r1, r2].sort().join("-");
    gm = ({ "friend-friend": 5, "friend-neutral": 4, "neutral-neutral": 3, "enemy-friend": 1, "enemy-neutral": 0.5, "enemy-enemy": 0 } as Record<string, number>)[key] ?? 0;
  }
  k.push({ name: "Graha Maitri", max: 5, score: gm, note: `Sign lords ${la} / ${lb}` });
  // Gana (6)
  const gg = GANA[groom.nakshatra], gbn = GANA[bride.nakshatra];
  const ganaTable = [[6, 6, 1], [5, 6, 0], [1, 0, 6]];
  k.push({ name: "Gana", max: 6, score: ganaTable[gg][gbn], note: `${GANA_NAMES[gg]} / ${GANA_NAMES[gbn]}` });
  // Bhakoot (7)
  const d = ((bride.sign - groom.sign + 12) % 12) + 1;
  const badB = [2, 12, 5, 9, 6, 8].includes(d);
  k.push({ name: "Bhakoot", max: 7, score: badB ? 0 : 7, note: `Moon signs ${d}/${((groom.sign - bride.sign + 12) % 12) + 1} apart` });
  // Nadi (8)
  const na = nadiOf(groom.nakshatra), nb = nadiOf(bride.nakshatra);
  k.push({ name: "Nadi", max: 8, score: na === nb ? 0 : 8, note: `${NADI_NAMES[na]} / ${NADI_NAMES[nb]}` });
  return { kootas: k, total: k.reduce((a, x) => a + x.score, 0) };
}
