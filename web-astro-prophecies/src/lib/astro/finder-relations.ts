// Relationship conditions for the Combination Finder: two or more planets, house lords or the
// Lagna standing in a chosen relation (same sign, 1·5·9, kendra, graha drishti…) in D1 and/or D9.
// Sign-based (whole-sign) counting, as in Parashari practice. House lords use classical
// rulership counted from the Lagna of the same chart (D9 lords from the Navamsha Lagna).
import { vargaSign } from "./vedic";
import { PLANET_NAMES, SIGNS, SIGN_LORDS, SEVEN_PLANETS, norm360, type PlanetId } from "./constants";

/** A planet, a house lord "L1".."L12", or the Lagna itself ("As"). */
export type Member = PlanetId | `L${number}` | "As";
export type RelKind = "conj" | "trine" | "kendra" | "opp" | "2-12" | "3-11" | "6-8" | "drishti" | "mutual";
export type Varga = 1 | 9;
/** `any`: one related pair is enough (OR). Otherwise every pair must be related (AND). */
export interface Relation { uid: string; members: Member[]; kinds: RelKind[]; vargas: Varga[]; any?: boolean }

const DIST: Partial<Record<RelKind, number[]>> = {
  conj: [1], trine: [1, 5, 9], kendra: [1, 4, 7, 10], opp: [7], "2-12": [2, 12], "3-11": [3, 11], "6-8": [6, 8],
};
export const REL_KINDS: { id: RelKind; label: string; short: string; dist: number[]; note: string }[] = [
  { id: "trine", label: "Trine", short: "1·5·9", dist: [1, 5, 9], note: "Same sign, or 5th / 9th from each other" },
  { id: "kendra", label: "Kendra", short: "1·4·7·10", dist: [1, 4, 7, 10], note: "Same sign, or 4th / 7th / 10th from each other" },
  { id: "conj", label: "Conjunct", short: "same sign", dist: [1], note: "Both in one sign" },
  { id: "opp", label: "Opposite", short: "1·7", dist: [7], note: "7th from each other" },
  { id: "mutual", label: "Mutual drishti", short: "both aspect", dist: [], note: "Each casts a full Parashari aspect on the other's sign" },
  { id: "drishti", label: "Graha drishti", short: "either aspects", dist: [], note: "At least one casts a full Parashari aspect on the other's sign" },
  { id: "2-12", label: "2 / 12", short: "dwirdwadasha", dist: [2, 12], note: "Adjacent signs" },
  { id: "3-11", label: "3 / 11", short: "labha", dist: [3, 11], note: "3rd / 11th from each other" },
  { id: "6-8", label: "6 / 8", short: "shadashtaka", dist: [6, 8], note: "6th / 8th from each other" },
];
export const REL_LABEL = Object.fromEntries(REL_KINDS.map((k) => [k.id, k.short === "same sign" ? k.label : `${k.label} (${k.short})`])) as Record<RelKind, string>;

const ORD = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
export const isLord = (m: Member): m is `L${number}` => m.startsWith("L");
export const memberName = (m: Member) => (m === "As" ? "Lagna" : isLord(m) ? (m === "L1" ? "Lagna lord" : `${ORD(Number(m.slice(1)))} lord`) : PLANET_NAMES[m as PlanetId]);
export const memberShort = (m: Member) => (m === "As" ? "Lg" : isLord(m) ? m : m);
export const ALL_MEMBERS: Member[] = ["As", ...Array.from({ length: 12 }, (_, i) => `L${i + 1}` as Member), "Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];

/** Full Parashari aspect from `from` onto a sign `n` houses away (1 = own sign). Nodes: 7th only. */
export function fullAspect(from: PlanetId, n: number): boolean {
  if (n === 7) return true;
  if (from === "Ma") return n === 4 || n === 8;
  if (from === "Ju") return n === 5 || n === 9;
  if (from === "Sa") return n === 3 || n === 10;
  return false;
}
const houseDist = (a: number, b: number) => ((b - a + 12) % 12) + 1;

/** Resolved member in one chart: its sign and, for planets, which planet it is. */
interface Pos { sign: number; planet: PlanetId | null }

function pairHolds(a: Pos, b: Pos, kinds: RelKind[]): boolean {
  if (a.planet && b.planet && a.planet === b.planet) return true; // one planet holding both roles
  const n = houseDist(a.sign, b.sign), m = houseDist(b.sign, a.sign);
  for (const k of kinds) {
    const d = DIST[k];
    if (d) { if (d.includes(n)) return true; continue; }
    const ab = a.planet ? fullAspect(a.planet, n) : false;
    const ba = b.planet ? fullAspect(b.planet, m) : false;
    if (k === "drishti" && (ab || ba)) return true;
    // The Lagna does not cast aspects, so "mutual" with the Lagna means the planet aspects it.
    if (k === "mutual" && (a.planet && b.planet ? ab && ba : ab || ba)) return true;
  }
  return false;
}

export function resolve(m: Member, lagnaSign: number, signOfPlanet: (p: PlanetId) => number): Pos {
  if (m === "As") return { sign: lagnaSign, planet: null };
  const p = isLord(m) ? SIGN_LORDS[(lagnaSign + Number(m.slice(1)) - 1) % 12] : (m as PlanetId);
  return { sign: signOfPlanet(p), planet: p };
}

export function holdsIn(rel: Relation, lagnaSign: number, signOfPlanet: (p: PlanetId) => number): boolean {
  const pos = rel.members.map((m) => resolve(m, lagnaSign, signOfPlanet));
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) if (!pairHolds(pos[i], pos[j], rel.kinds)) return false;
  return true;
}

export const relNeedsAsc = (r: Relation) => r.members.some((m) => m === "As" || isLord(m));
/** Planets whose position can matter: named planets, plus all seven sign lords when lords are involved. */
export function relBodies(r: Relation): PlanetId[] {
  const s = new Set<PlanetId>();
  for (const m of r.members) if (m !== "As" && !isLord(m)) s.add(m as PlanetId);
  if (r.members.some(isLord)) SEVEN_PLANETS.forEach((p) => s.add(p));
  return [...s];
}

/** Does the relation hold for this Lagna longitude and these planet longitudes? */
export function relationHolds(r: Relation, asc: number | null, lon: Partial<Record<PlanetId, number>>): boolean {
  for (const v of r.vargas) {
    const lag = asc === null ? 0 : vargaSign(asc, v);
    if (!holdsIn(r, lag, (p) => vargaSign(lon[p]!, v))) return false;
  }
  return true;
}

/**
 * Lagna "slots": with D9 in play the Lagna matters per navamsha pada (108 slots of 3°20′),
 * otherwise per sign (12). Returns which slots satisfy the relation for fixed planets.
 */
export function goodSlots(r: Relation, lon: Partial<Record<PlanetId, number>>): { width: number; good: boolean[] } {
  const n = r.vargas.includes(9) ? 108 : 12;
  const width = 360 / n;
  const good = Array.from({ length: n }, (_, k) => relationHolds(r, k * width + width / 2, lon));
  return { width, good };
}

/** Planet-only impossibilities in the rashi chart (D1). */
const D1_REACH: [PlanetId, PlanetId, number[]][] = [
  ["Ra", "Ke", [7]],
  ["Su", "Me", [12, 1, 2]],
  ["Su", "Ve", [11, 12, 1, 2, 3]],
  ["Me", "Ve", [10, 11, 12, 1, 2, 3, 4]],
];
export function relationErrors(r: Relation): string[] {
  const out: string[] = [];
  if (r.members.length < 2) out.push("Pick at least two members for a relationship.");
  if (!r.kinds.length) out.push("Pick at least one kind of relationship.");
  if (!r.vargas.length) out.push("Pick D1, D9 or both.");
  if (out.length || !r.vargas.includes(1)) return out;
  for (const [x, y, reach] of D1_REACH) {
    if (!r.members.includes(x) || !r.members.includes(y)) continue;
    const ok = reach.some((n) => pairHolds({ sign: 0, planet: x }, { sign: n - 1, planet: y }, r.kinds));
    if (!ok) out.push(`${PLANET_NAMES[x]} and ${PLANET_NAMES[y]} can only be ${reach.map(ORD).join(" / ")} from each other in D1, so ${r.kinds.map((k) => REL_LABEL[k]).join(" or ")} never happens.`);
  }
  return out;
}

export function describeRelation(r: Relation): string {
  const who = r.members.map(memberName);
  const list = who.length <= 2 ? who.join(" and ") : `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]}`;
  const how = r.kinds.map((k) => REL_LABEL[k]).join(" or ");
  const where = r.vargas.length === 2 ? "in both D1 and D9" : r.vargas[0] === 9 ? "in D9" : "in D1";
  return `${list}${who.length > 2 ? " all" : ""} ${how || "…"} ${where}`;
}

/** Explain each pair against a chart's Lagna and planet longitudes. */
export interface RelCheck { varga: Varga; a: string; b: string; got: string; ok: boolean }
export function verifyRelation(r: Relation, asc: number, lon: Partial<Record<PlanetId, number>>): RelCheck[] {
  const out: RelCheck[] = [];
  for (const v of r.vargas) {
    const lag = vargaSign(asc, v);
    const sp = (p: PlanetId) => vargaSign(lon[p]!, v);
    const pos = r.members.map((m) => ({ m, ...resolve(m, lag, sp) }));
    const nm = (x: (typeof pos)[number]) => `${memberName(x.m)}${isLord(x.m) && x.planet ? ` (${PLANET_NAMES[x.planet]})` : ""} in ${SIGNS[x.sign]}`;
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
      const A = pos[i], B = pos[j];
      const same = A.planet && A.planet === B.planet;
      const n = houseDist(A.sign, B.sign);
      out.push({ varga: v, a: nm(A), b: nm(B), got: same ? "same planet rules both" : n === 1 ? "same sign" : `${ORD(n)} / ${ORD(houseDist(B.sign, A.sign))}`, ok: pairHolds(A, B, r.kinds) });
    }
  }
  return out;
}

/** Distance (°) from x to the nearest multiple of w, either direction. */
export const toBoundary = (x: number, w: number) => { const r = norm360(x) % w; return Math.min(r, w - r); };
