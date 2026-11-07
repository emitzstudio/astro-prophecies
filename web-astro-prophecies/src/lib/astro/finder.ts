// Guhya combination finder: exact zodiac arcs for each condition, feasibility proofs,
// and a safe-step time scan that never jumps over a window (steps are lower bounds
// derived from each body's maximum speed).
import { bodyLongitude, housesAt, houseFromCusps, type ChartSettings, type ChartData } from "./engine";
import { kpLords, vargaSign } from "./vedic";
import { relationErrors, relNeedsAsc, relBodies, relationHolds, goodSlots, toBoundary, type Relation } from "./finder-relations";
import { DASHA_ORDER, DASHA_YEARS, NAKSHATRAS, PLANET_NAMES, SIGNS, VEDIC_PLANETS, norm360, signOf, formatDeg, degInSign, type PlanetId } from "./constants";

export type PointAttr = "sign" | "nav" | "nak" | "star" | "sub" | "subsub";
export const POINT_ATTRS: PointAttr[] = ["sign", "nav", "nak", "star", "sub", "subsub"];
export const ATTR_LABEL: Record<PointAttr | "bhava", string> = {
  sign: "Sign", nav: "Navamsha", nak: "Nakshatra", star: "Star lord", sub: "Sub lord", subsub: "Sub-sub lord", bhava: "Bhava (house)",
};

/** Subject: one of the nine Vedic planets, or a house cusp "C1".."C12". */
export type Subject = PlanetId | `C${number}`;
export interface Row {
  uid: string;
  subject: Subject;
  sign: number | null;
  nav: number | null;
  nak: number | null;
  star: PlanetId | null;
  sub: PlanetId | null;
  subsub: PlanetId | null;
  bhava: number | null; // planets only
}

export const isCusp = (s: Subject): s is `C${number}` => s.startsWith("C");
export const cuspNo = (s: Subject) => Number(s.slice(1));
export const subjectName = (s: Subject) => (isCusp(s) ? (cuspNo(s) === 1 ? "Ascendant (cusp 1)" : `Cusp ${cuspNo(s)}`) : PLANET_NAMES[s as PlanetId]);
export const emptyRow = (subject: Subject, uid: string): Row => ({ uid, subject, sign: null, nav: null, nak: null, star: null, sub: null, subsub: null, bhava: null });
export const rowHasAny = (r: Row) => POINT_ATTRS.some((a) => r[a] !== null) || (!isCusp(r.subject) && r.bhava !== null);

export function valueLabel(a: PointAttr, v: number | string): string {
  if (a === "sign" || a === "nav") return SIGNS[v as number];
  if (a === "nak") return NAKSHATRAS[v as number];
  return PLANET_NAMES[v as PlanetId];
}
const condLabel = (a: PointAttr, v: number | string) => {
  const name = valueLabel(a, v);
  return a === "sign" ? `${name} sign` : a === "nav" ? `${name} navamsha` : a === "nak" ? `${name} nakshatra` : a === "star" ? `${name} as star lord` : a === "sub" ? `${name} as sub lord` : `${name} as sub-sub lord`;
};

// ---------- elementary zodiac segments ----------
interface Seg { a: number; b: number; sign: number; nav: number; nak: number; star: PlanetId; sub: PlanetId; subsub: PlanetId }
let SEGS: Seg[] | null = null;
export function segments(): Seg[] {
  if (SEGS) return SEGS;
  const pts: number[] = [];
  for (let i = 0; i < 12; i++) pts.push(i * 30);
  for (let i = 0; i < 108; i++) pts.push((i * 10) / 3);
  const span = 40 / 3;
  for (let k = 0; k < 27; k++) {
    const start = k * span;
    const idx = DASHA_ORDER.indexOf(DASHA_ORDER[k % 9]);
    let p = start;
    for (let i = 0; i < 9; i++) {
      const L = DASHA_ORDER[(idx + i) % 9];
      const w = (span * DASHA_YEARS[L]) / 120;
      const idx2 = DASHA_ORDER.indexOf(L);
      let q = p;
      for (let j = 0; j < 9; j++) {
        pts.push(q);
        q += (w * DASHA_YEARS[DASHA_ORDER[(idx2 + j) % 9]]) / 120;
      }
      p += w;
    }
  }
  pts.push(360);
  pts.sort((x, y) => x - y);
  const b: number[] = [];
  for (const x of pts) if (!b.length || x - b[b.length - 1] > 1e-9) b.push(x);
  const segs: Seg[] = [];
  for (let i = 0; i < b.length - 1; i++) {
    const m = (b[i] + b[i + 1]) / 2;
    const kp = kpLords(m);
    segs.push({ a: b[i], b: b[i + 1], sign: signOf(m), nav: vargaSign(m, 9), nak: Math.floor(m / span), star: kp.starLord, sub: kp.subLord, subsub: kp.subSubLord });
  }
  SEGS = segs;
  return segs;
}

// ---------- arcs on the circle: sorted, disjoint [a, b) inside [0, 360] ----------
export type Arc = [number, number];
const EPS = 1e-9;
export const FULL: Arc[] = [[0, 360]];
export const isFull = (A: Arc[]) => A.length === 1 && A[0][0] <= EPS && A[0][1] >= 360 - EPS;

function normalize(list: Arc[]): Arc[] {
  const parts: Arc[] = [];
  for (const [a0, b0] of list) {
    const len = b0 - a0;
    if (len <= EPS) continue;
    if (len >= 360 - EPS) return [[0, 360]];
    const a = norm360(a0);
    const b = a + len;
    if (b <= 360 + EPS) parts.push([a, Math.min(b, 360)]);
    else { parts.push([a, 360]); parts.push([0, b - 360]); }
  }
  parts.sort((x, y) => x[0] - y[0]);
  const out: Arc[] = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (last && p[0] <= last[1] + EPS) last[1] = Math.max(last[1], p[1]);
    else out.push([p[0], p[1]]);
  }
  return out;
}
export const shiftArcs = (A: Arc[], d: number) => normalize(A.map(([a, b]) => [a + d, b + d] as Arc));
export function intersect(A: Arc[], B: Arc[]): Arc[] {
  const out: Arc[] = [];
  for (const [a1, b1] of A) for (const [a2, b2] of B) {
    const a = Math.max(a1, a2), b = Math.min(b1, b2);
    if (b - a > EPS) out.push([a, b]);
  }
  return normalize(out);
}
export const contains = (A: Arc[], x: number) => { const v = norm360(x); return A.some(([a, b]) => v >= a && v < b); };
const circ = (x: number, y: number) => Math.min(norm360(x - y), norm360(y - x));
/** Least travel (either direction) to enter the arcs. */
export function distTo(A: Arc[], x: number): number {
  if (contains(A, x)) return 0;
  let d = Infinity;
  for (const [a, b] of A) d = Math.min(d, norm360(a - x), norm360(x - b) + 1e-12);
  return d;
}
/** Least travel (either direction) to leave the arcs, joining an arc that wraps through 0°. */
export function exitDist(A: Arc[], x: number): number {
  if (isFull(A)) return Infinity;
  const v = norm360(x);
  const i = A.findIndex(([a, b]) => v >= a && v < b);
  if (i < 0) return 0;
  const [a, b] = A[i];
  let fwd = b - v, back = v - a;
  const first = A[0], last = A[A.length - 1];
  if (b >= 360 - EPS && first[0] <= EPS && i !== 0) fwd += first[1];
  if (a <= EPS && last[1] >= 360 - EPS && i !== A.length - 1) back += 360 - last[0];
  return Math.min(fwd, back);
}
/** Smallest angular separation achievable between a point of A and a point of B. */
export function minSeparation(A: Arc[], B: Arc[]): number {
  if (intersect(A, B).length) return 0;
  let d = Infinity;
  for (const [a1, b1] of A) for (const [a2, b2] of B) d = Math.min(d, circ(b1, a2), circ(b2, a1), circ(a1, a2), circ(b1, b2));
  return d;
}
export const arcsWidth = (A: Arc[]) => A.reduce((s, [a, b]) => s + (b - a), 0);

const fmtPoint = (x: number) => {
  const v = norm360(x);
  return `${formatDeg(degInSign(v))} ${SIGNS[signOf(v)]}`;
};
export function describeArcs(A: Arc[], max = 3): string {
  if (isFull(A)) return "anywhere in the zodiac";
  // display wrap-joined arcs as one
  const list = A.map((x) => [x[0], x[1]] as Arc);
  if (list.length > 1 && list[0][0] <= EPS && list[list.length - 1][1] >= 360 - EPS) {
    const f = list.shift()!;
    list[list.length - 1][1] = 360 + f[1];
  }
  const parts = list.slice(0, max).map(([a, b]) => `${fmtPoint(a)} – ${fmtPoint(b - 1e-7)}`);
  return parts.join(" · ") + (list.length > max ? ` · +${list.length - max} more` : "");
}

// ---------- per-row arcs and conflict explanation ----------
const matches = (s: Seg, r: Pick<Row, PointAttr>) => POINT_ATTRS.every((a) => r[a] === null || s[a] === r[a]);

export function rowArcs(r: Row): Arc[] {
  if (POINT_ATTRS.every((a) => r[a] === null)) return FULL;
  const out: Arc[] = [];
  for (const s of segments()) if (matches(s, r)) {
    const last = out[out.length - 1];
    if (last && Math.abs(last[1] - s.a) < EPS) last[1] = s.b;
    else out.push([s.a, s.b]);
  }
  return normalize(out);
}

function explainEmpty(r: Row): string {
  const set = POINT_ATTRS.filter((a) => r[a] !== null);
  const segs = segments();
  for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) {
    const A = set[i], B = set[j];
    const withA = segs.filter((s) => s[A] === r[A]);
    if (!withA.some((s) => s[B] === r[B])) {
      const opts = Array.from(new Set(withA.map((s) => s[B])));
      const shown = opts.map((v) => valueLabel(B, v as number | string));
      return `${condLabel(A, r[A]!)} and ${condLabel(B, r[B]!)} never meet. Within ${condLabel(A, r[A]!)} the ${ATTR_LABEL[B].toLowerCase()} can only be ${shown.join(", ")}.`;
    }
  }
  return "Each pair of these conditions can meet, but not all of them at the same degree. Remove one to see where they overlap.";
}

export interface RowInfo { arcs: Arc[]; ok: boolean; text: string }
export function rowInfo(r: Row): RowInfo {
  if (!rowHasAny(r)) return { arcs: FULL, ok: false, text: "Pick at least one condition for this row." };
  const arcs = rowArcs(r);
  if (!arcs.length) return { arcs, ok: false, text: explainEmpty(r) };
  const pointPart = isFull(arcs) ? "" : `Allowed zone: ${describeArcs(arcs)} (${formatDeg(arcsWidth(arcs), true)} in total)`;
  const bhavaPart = !isCusp(r.subject) && r.bhava !== null ? `${pointPart ? " · " : ""}in bhava ${r.bhava}` : "";
  return { arcs, ok: true, text: pointPart + bhavaPart };
}

// ---------- whole query: merge rows, prove impossibility ----------
export const RATE: Record<string, number> = { Su: 1.05, Mo: 16.0, Me: 2.3, Ve: 1.3, Ma: 0.85, Ju: 0.26, Sa: 0.14, Ra: 0.06, Ke: 0.06 };
const TRUE_NODE_RATE = 0.3;
const ELONGATION: [PlanetId, PlanetId, number][] = [["Su", "Me", 28.5], ["Su", "Ve", 48], ["Me", "Ve", 77]];

export interface Compiled {
  ok: boolean;
  errors: string[];
  rowErrors: Record<string, string>;
  points: Map<Subject, Arc[]>; // merged arcs per subject (only constrained ones)
  bhavas: Map<PlanetId, number>;
  needsHouses: boolean;
  relations: Relation[];
}

const oppHouse = (h: number) => ((h + 5) % 12) + 1;

export function compile(rows: Row[], settings: ChartSettings, relations: Relation[] = []): Compiled {
  const errors: string[] = [];
  const rowErrors: Record<string, string> = {};
  const points = new Map<Subject, Arc[]>();
  const bhavas = new Map<PlanetId, number>();
  if (!rows.length && !relations.length) errors.push("Add a placement or a relationship.");
  relations.forEach((r, i) => relationErrors(r).forEach((e) => errors.push(relations.length > 1 ? `Relationship ${i + 1}: ${e}` : e)));
  for (const r of rows) {
    const info = rowInfo(r);
    if (!info.ok) { rowErrors[r.uid] = info.text; continue; }
    if (!isFull(info.arcs)) {
      const prev = points.get(r.subject);
      const merged = prev ? intersect(prev, info.arcs) : info.arcs;
      if (prev && !merged.length) errors.push(`The rows for ${subjectName(r.subject)} contradict each other: ${describeArcs(prev)} never overlaps ${describeArcs(info.arcs)}.`);
      points.set(r.subject, merged);
    }
    if (!isCusp(r.subject) && r.bhava !== null) {
      const p = r.subject as PlanetId;
      const prev = bhavas.get(p);
      if (prev !== undefined && prev !== r.bhava) errors.push(`${PLANET_NAMES[p]} can't be in bhava ${prev} and bhava ${r.bhava} at once.`);
      bhavas.set(p, r.bhava);
    }
  }
  const P = (s: Subject) => points.get(s);

  // Rahu–Ketu are always exactly opposite.
  const ra = P("Ra"), ke = P("Ke");
  if (ra && ke && !intersect(ra, shiftArcs(ke, 180)).length)
    errors.push(`Ketu is always exactly opposite Rahu (180° apart). Rahu in ${describeArcs(ra, 2)} puts Ketu in ${describeArcs(shiftArcs(ra, 180), 2)}, which the Ketu conditions exclude.`);
  const rb = bhavas.get("Ra"), kb = bhavas.get("Ke");
  if (rb !== undefined && kb !== undefined && kb !== oppHouse(rb))
    errors.push(`Ketu always sits in the house opposite Rahu: with Rahu in bhava ${rb}, Ketu must be in bhava ${oppHouse(rb)}, not ${kb}.`);

  // Inner planets stay close to the Sun.
  for (const [x, y, lim] of ELONGATION) {
    const A = P(x), B = P(y);
    if (A && B) {
      const sep = minSeparation(A, B);
      if (sep > lim) errors.push(`${PLANET_NAMES[x]} and ${PLANET_NAMES[y]} are never more than about ${lim}° apart, but these conditions keep them at least ${sep.toFixed(1)}° apart.`);
    }
  }

  // Opposite cusps are always 180° apart (true for every house system offered).
  for (let h = 1; h <= 6; h++) {
    const A = P(`C${h}`), B = P(`C${h + 6}`);
    if (A && B && !intersect(A, shiftArcs(B, 180)).length)
      errors.push(`Cusp ${h} and cusp ${h + 6} are always exactly opposite, so these two cusp conditions can't hold together.`);
  }
  const cuspSubjects = Array.from(points.keys()).filter(isCusp);
  if (settings.houses === "equal" && cuspSubjects.length > 1) {
    let asc: Arc[] = FULL;
    for (const s of cuspSubjects) asc = intersect(asc, shiftArcs(points.get(s)!, -30 * (cuspNo(s) - 1)));
    if (!asc.length) errors.push("With equal houses every cusp is the Ascendant plus a fixed 30° step, and these cusp conditions don't line up.");
  }
  if (settings.houses === "whole") {
    let ascSigns = new Set<number>(Array.from({ length: 12 }, (_, i) => i));
    for (const s of cuspSubjects) {
      const h = cuspNo(s);
      const ok = new Set<number>();
      for (let sg = 0; sg < 12; sg++) if (contains(points.get(s)!, ((sg + h - 1) % 12) * 30 + 1e-7)) ok.add(sg);
      if (!ok.size) errors.push(`With whole-sign houses every cusp sits at 0° of a sign, and no sign begins inside the zone picked for ${subjectName(s).toLowerCase()}.`);
      ascSigns = new Set([...ascSigns].filter((x) => ok.has(x)));
    }
    for (const [p, h] of bhavas) {
      const arcs = P(p) ?? FULL;
      const ok = new Set<number>();
      for (let ps = 0; ps < 12; ps++) if (intersect(arcs, [[ps * 30, ps * 30 + 30]]).length) ok.add((ps - h + 1 + 24) % 12);
      ascSigns = new Set([...ascSigns].filter((x) => ok.has(x)));
    }
    if (!ascSigns.size && !errors.length) errors.push("With whole-sign houses these house and cusp conditions would need two different rising signs at once.");
  }

  const needsHouses = cuspSubjects.length > 0 || bhavas.size > 0;
  const hasAny = points.size > 0 || bhavas.size > 0 || relations.length > 0;
  if (rows.length && !hasAny && !Object.keys(rowErrors).length) errors.push("Every row is empty. Pick at least one condition.");
  return { ok: !errors.length && !Object.keys(rowErrors).length && hasAny, errors, rowErrors, points, bhavas, needsHouses, relations };
}

// ---------- the time scan ----------
export interface FinderQuery { rows: Row[]; relations?: Relation[]; settings: ChartSettings; lat: number; lon: number; startMs: number; endMs: number; limit: number; budgetMs?: number }
export interface FoundWindow { start: number; end: number; clipStart: boolean; clipEnd: boolean }
export interface FinderResult { windows: FoundWindow[]; searchedUntil: number; stoppedBy: "limit" | "end" | "budget"; resumeAt: number; evaluations: number }

type Cond =
  | { kind: "point"; subject: Subject; arcs: Arc[]; rate: number }
  | { kind: "bhava"; planet: PlanetId; house: number; rate: number }
  | { kind: "rel"; rel: Relation; asc: boolean; bodies: PlanetId[]; width: number };

/** Fastest observed motion of every cusp over one sidereal day (°/day, with margin). */
export function cuspRates(lat: number, lon: number, settings: ChartSettings, atMs: number): number[] {
  const rates = new Array(12).fill(0);
  const dt = 120_000;
  let prev = housesAt(new Date(atMs), lat, lon, settings).cusps;
  for (let t = atMs + dt; t <= atMs + 86_164_000 + dt; t += dt) {
    const cur = housesAt(new Date(t), lat, lon, settings).cusps;
    for (let i = 0; i < 12; i++) rates[i] = Math.max(rates[i], circ(cur[i], prev[i]) / (dt / 86_400_000));
    prev = cur;
  }
  return rates.map((r) => Math.min(Math.max(r * 1.5, 30), 20000));
}

/** Fastest Lagna motion over one sidereal day (°/day, with margin). */
export function ascendantRate(lat: number, lon: number, settings: ChartSettings, atMs: number): number {
  const dt = 120_000;
  let prev = housesAt(new Date(atMs), lat, lon, settings).asc, max = 0;
  for (let t = atMs + dt; t <= atMs + 86_164_000 + dt; t += dt) {
    const cur = housesAt(new Date(t), lat, lon, settings).asc;
    max = Math.max(max, norm360(cur - prev) / (dt / 86_400_000));
    prev = cur;
  }
  return Math.min(Math.max(max * 1.5, 360), 40000);
}

export function search(q: FinderQuery, onProgress?: (t: number) => void): FinderResult {
  const c = compile(q.rows, q.settings, q.relations ?? []);
  if (!c.ok) throw new Error(c.errors[0] || Object.values(c.rowErrors)[0] || "Invalid query");
  const nodeRate = q.settings.node === "true" ? TRUE_NODE_RATE : RATE.Ra;
  const pRate = (p: PlanetId) => (p === "Ra" || p === "Ke" ? nodeRate : RATE[p]) * 1.02;
  const t0 = Math.floor(q.startMs / 1000) * 1000;
  const t1 = Math.floor(q.endMs / 1000) * 1000;
  const cr = c.needsHouses ? cuspRates(q.lat, q.lon, q.settings, t0) : [];
  const needsAsc = c.relations.some(relNeedsAsc);
  const ascRate = needsAsc ? ascendantRate(q.lat, q.lon, q.settings, t0) : 0;

  const conds: Cond[] = [];
  const bodies = new Set<PlanetId>();
  for (const [s, arcs] of c.points) {
    if (isCusp(s)) conds.push({ kind: "point", subject: s, arcs, rate: cr[cuspNo(s) - 1] });
    else { conds.push({ kind: "point", subject: s, arcs, rate: pRate(s as PlanetId) }); bodies.add(s as PlanetId); }
  }
  for (const [p, h] of c.bhavas) { conds.push({ kind: "bhava", planet: p, house: h, rate: pRate(p) + Math.max(cr[h - 1], cr[h % 12]) }); bodies.add(p); }
  for (const rel of c.relations) {
    const rb = relBodies(rel);
    rb.forEach((b) => bodies.add(b));
    conds.push({ kind: "rel", rel, asc: relNeedsAsc(rel), bodies: rb, width: rel.vargas.includes(9) ? 10 / 3 : 30 });
  }
  // fail fast: slow conditions first doesn't change correctness, only readability
  let evaluations = 0;

  const evalAt = (t: number): { ok: boolean; stepMs: number } => {
    evaluations++;
    const d = new Date(t);
    const lon: Partial<Record<PlanetId, number>> = {};
    for (const b of bodies) lon[b] = bodyLongitude(b, d, q.settings);
    const hs = c.needsHouses || needsAsc ? housesAt(d, q.lat, q.lon, q.settings) : null;
    const cusps = hs?.cusps ?? [];
    let allOk = true, okStep = Infinity, failStep = 0;
    for (const k of conds) {
      let ok: boolean, dist: number;
      if (k.kind === "rel") {
        // Planets: the relation can only change when one of them crosses a sign (or navamsha) line.
        let pDays = Infinity;
        for (const b of k.bodies) pDays = Math.min(pDays, toBoundary(lon[b]!, k.width) / pRate(b));
        let days: number;
        if (!k.asc) { ok = relationHolds(k.rel, null, lon); days = pDays; }
        else {
          // Lagna: find the slots (sign or navamsha pada) where the relation holds with planets as they are.
          const asc = hs!.asc;
          const { width, good } = goodSlots(k.rel, lon);
          const n = good.length, cur = Math.floor(norm360(asc) / width) % n;
          ok = good[cur];
          let ahead = Infinity; // the Lagna only moves forward through the zodiac
          if (ok) ahead = (cur + 1) * width - norm360(asc);
          else for (let i = 1; i <= n; i++) if (good[(cur + i) % n]) { ahead = (cur + i) * width - norm360(asc); break; }
          days = Math.min(pDays, ahead / ascRate);
        }
        if (ok) okStep = Math.min(okStep, days);
        else { allOk = false; failStep = Math.max(failStep, days); }
        continue;
      }
      if (k.kind === "point") {
        const x = isCusp(k.subject) ? cusps[cuspNo(k.subject) - 1] : lon[k.subject as PlanetId]!;
        ok = contains(k.arcs, x);
        dist = ok ? exitDist(k.arcs, x) : distTo(k.arcs, x);
      } else {
        const x = lon[k.planet]!;
        const c1 = cusps[k.house - 1], c2 = cusps[k.house % 12];
        const span = norm360(c2 - c1), pos = norm360(x - c1);
        ok = houseFromCusps(x, cusps) === k.house;
        dist = ok ? Math.min(pos, span - pos) : Math.min(norm360(c1 - x), norm360(x - c2));
      }
      const days = dist / k.rate;
      if (ok) okStep = Math.min(okStep, days);
      else { allOk = false; failStep = Math.max(failStep, days); }
    }
    const step = (allOk ? okStep : failStep) * 86_400_000;
    return { ok: allOk, stepMs: Math.min(Math.max(Number.isFinite(step) ? step : 30 * 86_400_000, 1000), 366 * 86_400_000) };
  };

  const started = Date.now();
  const budget = q.budgetMs ?? 45_000;
  let lastPost = 0;
  const windows: FoundWindow[] = [];
  let t = t0;
  let e = evalAt(t);
  let open: number | null = e.ok ? t0 : null;
  let openClipped = e.ok;
  const finish = (stoppedBy: FinderResult["stoppedBy"], resumeAt: number): FinderResult => ({ windows, searchedUntil: Math.min(t, t1), stoppedBy, resumeAt, evaluations });

  while (t < t1) {
    const now = Date.now();
    if (now - started > budget) {
      if (open !== null) windows.push({ start: open, end: t, clipStart: openClipped, clipEnd: true });
      return finish("budget", t + 1000);
    }
    if (onProgress && now - lastPost > 200) { lastPost = now; onProgress(t); }
    const next = Math.min(t1, t + Math.round(e.stepMs / 1000) * 1000 || 1000);
    const en = evalAt(next);
    if (en.ok !== e.ok) {
      let lo = t, hi = next;
      while (hi - lo > 1000) {
        const mid = lo + Math.floor((hi - lo) / 2000) * 1000;
        if (evalAt(mid).ok === e.ok) lo = mid; else hi = mid;
      }
      if (en.ok) { open = hi; openClipped = false; }
      else {
        windows.push({ start: open ?? t0, end: lo, clipStart: openClipped, clipEnd: false });
        open = null;
        if (windows.length >= q.limit) { t = hi; return finish("limit", hi + 1000); }
      }
    }
    t = next;
    e = en;
  }
  if (open !== null) windows.push({ start: open, end: t1, clipStart: openClipped, clipEnd: true });
  return finish("end", t1);
}

// ---------- verification against a cast chart ----------
export interface CheckItem { label: string; want: string; got: string; ok: boolean }
export function verifyRow(r: Row, c: ChartData): CheckItem[] {
  const lon = isCusp(r.subject) ? c.cusps[cuspNo(r.subject) - 1] : c.planets.find((p) => p.id === r.subject)!.lon;
  const kp = kpLords(lon);
  const actual: Record<PointAttr, number | string> = { sign: signOf(lon), nav: vargaSign(lon, 9), nak: Math.floor(norm360(lon) / (40 / 3)), star: kp.starLord, sub: kp.subLord, subsub: kp.subSubLord };
  const items: CheckItem[] = [];
  for (const a of POINT_ATTRS) {
    const w = r[a];
    if (w === null) continue;
    items.push({ label: ATTR_LABEL[a], want: valueLabel(a, w), got: valueLabel(a, actual[a]), ok: actual[a] === w });
  }
  if (!isCusp(r.subject) && r.bhava !== null) {
    const got = c.houseOf[r.subject];
    items.push({ label: ATTR_LABEL.bhava, want: String(r.bhava), got: String(got), ok: got === r.bhava });
  }
  return items;
}
export const positionOf = (r: Row, c: ChartData) => fmtPoint(isCusp(r.subject) ? c.cusps[cuspNo(r.subject) - 1] : c.planets.find((p) => p.id === r.subject)!.lon);
export const ALL_SUBJECTS: Subject[] = [...VEDIC_PLANETS, ...Array.from({ length: 12 }, (_, i) => `C${i + 1}` as Subject)];
