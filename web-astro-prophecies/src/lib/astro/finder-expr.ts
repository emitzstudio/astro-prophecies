// Free-form combination search. A query is a small logic tree (AND / OR / NOT) of atoms:
// relationships between planets, lords or the Lagna in any divisional chart, sign, house,
// degree, nakshatra and dignity conditions. The scan finds every moment the whole tree holds.
// Each atom reports how long it cannot change, so the scan never steps over a window.
// Everything runs in the browser: no network, no paid service.
import { bodyLongitude, housesAt, type ChartSettings } from "./engine";
import { vargaSign } from "./vedic";
import { ascendantRate, RATE, search, type FinderQuery, type FinderResult, type FoundWindow, type Row } from "./finder";
import { holdsIn, isLord, memberName, relNeedsAsc, resolve, toBoundary, verifyRelation, REL_LABEL, type Member, type Relation, type RelKind } from "./finder-relations";
import { EXALTATION, NAKSHATRAS, OWN_SIGNS, PLANET_NAMES, SEVEN_PLANETS, SIGNS, SIGN_LORDS, degInSign, norm360, formatDeg, type PlanetId } from "./constants";

export type Dignity = "exalted" | "debilitated" | "own";
export type Atom =
  | { t: "rel"; members: Member[]; kinds: RelKind[]; varga: number }
  | { t: "sign"; member: Member; varga: number; signs: number[] }
  | { t: "house"; member: Member; varga: number; houses: number[] }
  | { t: "deg"; member: Member; min: number; max: number }
  | { t: "nak"; member: Member; naks: number[] }
  | { t: "dignity"; member: Member; varga: number; kind: Dignity };
export type Expr = { op: "atom"; atom: Atom } | { op: "and" | "or"; kids: Expr[] } | { op: "not"; kid: Expr };

export const SUPPORTED_VARGAS = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60];
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

// ---------- reading an atom against positions ----------
interface Ctx { lon: Partial<Record<PlanetId, number>>; asc: number | null }
const lagnaIn = (c: Ctx, v: number) => vargaSign(c.asc ?? 0, v);
const spIn = (c: Ctx, v: number) => (p: PlanetId) => vargaSign(c.lon[p]!, v);
const where = (m: Member, c: Ctx, v: number) => resolve(m, lagnaIn(c, v), spIn(c, v));
function memberLon(m: Member, c: Ctx): number {
  if (m === "As") return c.asc ?? 0;
  if (isLord(m)) return c.lon[SIGN_LORDS[(lagnaIn(c, 1) + Number(m.slice(1)) - 1) % 12]]!;
  return c.lon[m as PlanetId]!;
}
const dignityHolds = (p: PlanetId | null, sign: number, k: Dignity) => {
  if (!p) return false;
  const ex = EXALTATION[p];
  if (k === "exalted") return !!ex && ex.sign === sign;
  if (k === "debilitated") return !!ex && (ex.sign + 6) % 12 === sign;
  return !!OWN_SIGNS[p]?.includes(sign);
};

export function atomHolds(a: Atom, c: Ctx): boolean {
  switch (a.t) {
    case "rel": return holdsIn({ uid: "", members: a.members, kinds: a.kinds, vargas: [a.varga as 1] }, lagnaIn(c, a.varga), spIn(c, a.varga));
    case "sign": return a.signs.includes(where(a.member, c, a.varga).sign);
    case "house": return a.houses.includes(((where(a.member, c, a.varga).sign - lagnaIn(c, a.varga) + 12) % 12) + 1);
    case "deg": { const d = degInSign(memberLon(a.member, c)); return d >= a.min - 1e-9 && d <= a.max + 1e-9; }
    case "nak": return a.naks.includes(Math.floor(norm360(memberLon(a.member, c)) / (40 / 3)));
    case "dignity": { const w = where(a.member, c, a.varga); return dignityHolds(w.planet, w.sign, a.kind); }
  }
}

/** Planets whose position can matter for this atom. */
export function atomBodies(a: Atom): PlanetId[] {
  const members = a.t === "rel" ? a.members : [a.member];
  const s = new Set<PlanetId>();
  for (const m of members) if (m !== "As" && !isLord(m)) s.add(m as PlanetId);
  if (members.some(isLord)) SEVEN_PLANETS.forEach((p) => s.add(p));
  return [...s];
}
export function atomNeedsAsc(a: Atom): boolean {
  if (a.t === "house") return true;
  return (a.t === "rel" ? a.members : [a.member]).some((m) => m === "As" || isLord(m));
}

// ---------- describing ----------
const joinList = (xs: string[], word = "and") => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${word} ${xs[xs.length - 1]}`);
const vTag = (v: number) => (v === 1 ? "D1" : `D${v}`);
export function describeAtom(a: Atom): string {
  switch (a.t) {
    case "rel": {
      const who = a.members.map(memberName);
      return `${joinList(who)}${who.length > 2 ? " all" : ""} ${a.kinds.map((k) => REL_LABEL[k]).join(" or ")} in ${vTag(a.varga)}`;
    }
    case "sign": return `${memberName(a.member)} in ${a.signs.map((s) => SIGNS[s]).join(" or ")} (${vTag(a.varga)})`;
    case "house": return `${memberName(a.member)} in house ${a.houses.join(" or ")} (${vTag(a.varga)})`;
    case "deg": return `${memberName(a.member)} between ${a.min}° and ${a.max}° of its sign`;
    case "nak": return `${memberName(a.member)} in ${a.naks.map((n) => NAKSHATRAS[n]).join(" or ")} nakshatra`;
    case "dignity": return `${memberName(a.member)} ${a.kind === "own" ? "in its own sign" : a.kind} (${vTag(a.varga)})`;
  }
}
export function describeExpr(e: Expr, top = true): string {
  if (e.op === "atom") return describeAtom(e.atom);
  if (e.op === "not") return `NOT (${describeExpr(e.kid, false)})`;
  const s = e.kids.map((k) => describeExpr(k, false)).join(e.op === "and" ? " AND " : " OR ");
  return top || e.kids.length === 1 ? s : `(${s})`;
}

/** What a chart actually shows for an atom, in words. */
export function explainAtom(a: Atom, c: Ctx): string {
  const nm = (m: Member, v: number) => {
    const w = where(m, c, v);
    return `${memberName(m)}${isLord(m) && w.planet ? ` (${PLANET_NAMES[w.planet]})` : ""} ${SIGNS[w.sign]}`;
  };
  switch (a.t) {
    case "rel": {
      const r: Relation = { uid: "", members: a.members, kinds: a.kinds, vargas: [a.varga as 1] };
      return verifyRelation(r, c.asc ?? 0, c.lon).map((x) => `${x.a.replace(/ in /, " ")} / ${x.b.replace(/ in /, " ")}: ${x.got}`).join("; ");
    }
    case "sign": return nm(a.member, a.varga);
    case "house": return `${nm(a.member, a.varga)}, house ${((where(a.member, c, a.varga).sign - lagnaIn(c, a.varga) + 12) % 12) + 1}`;
    case "deg": return `${formatDeg(degInSign(memberLon(a.member, c)))} in sign`;
    case "nak": return NAKSHATRAS[Math.floor(norm360(memberLon(a.member, c)) / (40 / 3))];
    case "dignity": return nm(a.member, a.varga);
  }
}

export interface ExprCheck { label: string; got: string; ok: boolean; negated: boolean }
export function verifyExpr(e: Expr, c: Ctx, neg = false): ExprCheck[] {
  if (e.op === "atom") { const h = atomHolds(e.atom, c); return [{ label: describeAtom(e.atom), got: explainAtom(e.atom, c), ok: neg ? !h : h, negated: neg }]; }
  if (e.op === "not") return verifyExpr(e.kid, c, !neg);
  return e.kids.flatMap((k) => verifyExpr(k, c, neg));
}
export const exprHolds = (e: Expr, c: Ctx): boolean => (e.op === "atom" ? atomHolds(e.atom, c) : e.op === "not" ? !exprHolds(e.kid, c) : e.op === "and" ? e.kids.every((k) => exprHolds(k, c)) : e.kids.some((k) => exprHolds(k, c)));

/** Problems that make a query unsearchable. */
export function exprErrors(e: Expr): string[] {
  const out: string[] = [];
  const walk = (x: Expr) => {
    if (x.op === "atom") {
      const a = x.atom;
      if (a.t === "rel") {
        if (a.members.length < 2) out.push("A relationship needs at least two planets, lords or the Lagna.");
        if (!a.kinds.length) out.push("A relationship needs a kind (same sign, trine, aspect …).");
      }
      if (a.t === "deg" && !(a.min <= a.max && a.min >= 0 && a.max <= 30)) out.push("Degrees must run from 0 to 30 inside a sign, smaller number first.");
    } else if (x.op === "not") walk(x.kid); else x.kids.forEach(walk);
  };
  walk(e);
  return [...new Set(out)];
}

// ---------- the scan ----------
export interface TreeBase { settings: ChartSettings; lat: number; lon: number; startMs: number; endMs: number; limit: number; budgetMs?: number }
interface Env { pRate: (p: PlanetId) => number; ascRate: number }
interface Out { ok: boolean; days: number }

function atomEval(a: Atom, c: Ctx, env: Env): Out {
  const bodies = a.t === "deg" || a.t === "nak"
    ? (() => { const m = a.member; if (m === "As") return [] as PlanetId[]; if (isLord(m)) return [SIGN_LORDS[(lagnaIn(c, 1) + Number(m.slice(1)) - 1) % 12]]; return [m as PlanetId]; })()
    : atomBodies(a);
  const ok = atomHolds(a, c);
  const w = a.t === "rel" || a.t === "sign" || a.t === "house" || a.t === "dignity" ? 30 / a.varga : 0;
  let days = Infinity;
  for (const p of bodies) {
    const lon = c.lon[p]!, rate = env.pRate(p);
    if (a.t === "deg") { const d = degInSign(lon); days = Math.min(days, Math.min(Math.abs(d - a.min), Math.abs(d - a.max), d, 30 - d) / rate); }
    else if (a.t === "nak") days = Math.min(days, toBoundary(lon, 40 / 3) / rate);
    else days = Math.min(days, toBoundary(lon, w) / rate);
  }
  if (atomNeedsAsc(a) && c.asc !== null) {
    const asc = norm360(c.asc);
    if (a.t === "deg" || a.t === "nak") {
      if (a.member === "As") {
        const d = degInSign(asc);
        const dist = a.t === "deg" ? Math.min(Math.abs(d - a.min), Math.abs(d - a.max), d, 30 - d) : toBoundary(asc, 40 / 3);
        days = Math.min(days, dist / env.ascRate);
      } else days = Math.min(days, toBoundary(asc, 30) / env.ascRate); // the lord only changes with the Lagna sign
    } else {
      const n = 12 * a.varga, width = 360 / n;
      if (n <= 120) {
        // Which Lagna slots satisfy the atom with the planets where they are now?
        const good: boolean[] = [];
        for (let k = 0; k < n; k++) good.push(atomHolds(a, { lon: c.lon, asc: k * width + width / 2 }));
        const cur = Math.floor(asc / width) % n;
        let ahead = Infinity;
        if (good[cur]) ahead = (cur + 1) * width - asc;
        else for (let i = 1; i <= n; i++) if (good[(cur + i) % n]) { ahead = (cur + i) * width - asc; break; }
        days = Math.min(days, ahead / env.ascRate);
      } else days = Math.min(days, toBoundary(asc, width) / env.ascRate);
    }
  }
  return { ok, days };
}

/** Value of a node and a lower bound (days) before that value can change. */
function nodeEval(e: Expr, c: Ctx, env: Env): Out {
  if (e.op === "atom") return atomEval(e.atom, c, env);
  if (e.op === "not") { const r = nodeEval(e.kid, c, env); return { ok: !r.ok, days: r.days }; }
  const rs = e.kids.map((k) => nodeEval(k, c, env));
  if (e.op === "and") {
    const bad = rs.filter((r) => !r.ok);
    return bad.length ? { ok: false, days: Math.max(...bad.map((r) => r.days)) } : { ok: true, days: Math.min(...rs.map((r) => r.days)) };
  }
  const good = rs.filter((r) => r.ok);
  return good.length ? { ok: true, days: Math.max(...good.map((r) => r.days)) } : { ok: false, days: Math.min(...rs.map((r) => r.days)) };
}

function collect(e: Expr, bodies: Set<PlanetId>): boolean {
  if (e.op === "atom") { atomBodies(e.atom).forEach((b) => bodies.add(b)); if (e.atom.t === "deg" || e.atom.t === "nak") { if (isLord(e.atom.member)) SEVEN_PLANETS.forEach((p) => bodies.add(p)); else if (e.atom.member !== "As") bodies.add(e.atom.member as PlanetId); } return atomNeedsAsc(e.atom); }
  if (e.op === "not") return collect(e.kid, bodies);
  return e.kids.map((k) => collect(k, bodies)).some(Boolean);
}

export function searchTree(expr: Expr, q: TreeBase, onProgress?: (t: number) => void): FinderResult {
  const errs = exprErrors(expr);
  if (errs.length) throw new Error(errs[0]);
  const bodies = new Set<PlanetId>();
  const needsAsc = collect(expr, bodies);
  const nodeRate = q.settings.node === "true" ? 0.3 : RATE.Ra;
  const pRate = (p: PlanetId) => (p === "Ra" || p === "Ke" ? nodeRate : RATE[p]) * 1.02;
  const t0 = Math.floor(q.startMs / 1000) * 1000, t1 = Math.floor(q.endMs / 1000) * 1000;
  const env: Env = { pRate, ascRate: needsAsc ? ascendantRate(q.lat, q.lon, q.settings, t0) : 1 };
  let evaluations = 0;
  const evalAt = (t: number) => {
    evaluations++;
    const d = new Date(t);
    const lon: Partial<Record<PlanetId, number>> = {};
    for (const b of bodies) lon[b] = bodyLongitude(b, d, q.settings);
    const asc = needsAsc ? housesAt(d, q.lat, q.lon, q.settings).asc : null;
    const r = nodeEval(expr, { lon, asc }, env);
    const step = r.days * 86_400_000;
    return { ok: r.ok, stepMs: Math.min(Math.max(Number.isFinite(step) ? step : 30 * 86_400_000, 1000), 366 * 86_400_000) };
  };
  return scan(evalAt, t0, t1, q.limit, q.budgetMs ?? 45_000, () => evaluations, onProgress);
}

/** Shared time scan: steps by the safe lower bound, then bisects each flip to the second. */
function scan(evalAt: (t: number) => { ok: boolean; stepMs: number }, t0: number, t1: number, limit: number, budget: number, evals: () => number, onProgress?: (t: number) => void): FinderResult {
  const started = Date.now();
  let lastPost = 0, t = t0;
  const windows: FoundWindow[] = [];
  let e = evalAt(t);
  let open: number | null = e.ok ? t0 : null;
  let openClipped = e.ok;
  const finish = (stoppedBy: FinderResult["stoppedBy"], resumeAt: number): FinderResult => ({ windows, searchedUntil: Math.min(t, t1), stoppedBy, resumeAt, evaluations: evals() });
  while (t < t1) {
    const now = Date.now();
    if (now - started > budget) {
      if (open !== null) windows.push({ start: open, end: t, clipStart: openClipped, clipEnd: true });
      return finish("budget", t + 1000);
    }
    if (onProgress && now - lastPost > 200) { lastPost = now; onProgress(t); }
    const next = Math.min(t1, t + (Math.round(e.stepMs / 1000) * 1000 || 1000));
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
        if (windows.length >= limit) { t = hi; return finish("limit", hi + 1000); }
      }
    }
    t = next;
    e = en;
  }
  if (open !== null) windows.push({ start: open, end: t1, clipStart: openClipped, clipEnd: true });
  return finish("end", t1);
}

// ---------- several alternatives at once: the union of their windows ----------
export type Part = { kind: "builder"; rows: Row[]; relations: Relation[] } | { kind: "tree"; expr: Expr };
export interface UnionQuery { parts: Part[]; settings: ChartSettings; lat: number; lon: number; startMs: number; endMs: number; limit: number; budgetMs?: number }

export function searchUnion(u: UnionQuery, onProgress?: (t: number) => void): FinderResult {
  const total = u.budgetMs ?? 45_000;
  const each = Math.max(2_500, Math.floor(total / u.parts.length));
  const runs: FinderResult[] = u.parts.map((p) => {
    const base = { settings: u.settings, lat: u.lat, lon: u.lon, startMs: u.startMs, endMs: u.endMs, limit: u.limit, budgetMs: each };
    if (p.kind === "tree") return searchTree(p.expr, base, onProgress);
    const q: FinderQuery = { rows: p.rows, relations: p.relations, ...base };
    return search(q, onProgress);
  });
  if (runs.length === 1) return runs[0];
  const frontier = Math.min(...runs.map((r) => r.searchedUntil));
  const all: FoundWindow[] = [];
  for (const r of runs) for (const w of r.windows) {
    if (w.start >= frontier && frontier < Math.floor(u.endMs / 1000) * 1000) continue;
    all.push(w.end > frontier ? { ...w, end: frontier, clipEnd: true } : { ...w });
  }
  all.sort((a, b) => a.start - b.start);
  const merged: FoundWindow[] = [];
  for (const w of all) {
    const last = merged[merged.length - 1];
    if (last && w.start <= last.end + 1000) { last.end = Math.max(last.end, w.end); last.clipEnd = last.clipEnd && w.clipEnd; }
    else merged.push({ ...w });
  }
  const evaluations = runs.reduce((s, r) => s + r.evaluations, 0);
  const finalEnd = Math.floor(u.endMs / 1000) * 1000;
  if (merged.length > u.limit) {
    const kept = merged.slice(0, u.limit);
    const edge = kept[kept.length - 1].end;
    return { windows: kept, searchedUntil: edge, stoppedBy: "limit", resumeAt: edge + 1000, evaluations };
  }
  const done = frontier >= finalEnd;
  const budgetHit = runs.some((r) => r.stoppedBy === "budget");
  return { windows: merged, searchedUntil: frontier, stoppedBy: done ? "end" : budgetHit ? "budget" : "limit", resumeAt: frontier + 1000, evaluations };
}

export { relNeedsAsc };
