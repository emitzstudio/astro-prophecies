// Combination Finder (formerly the Research page) as a Jyotish Studio tab. Builds a "recipe"
// of placements and relationships with visual pickers — zodiac wheel, nakshatra lattice,
// planet tokens, North-Indian house diamond — and scans time for every moment it holds.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Bookmark, Check, Clock, Copy, ExternalLink, Loader2, MapPin, Plus, Search, Sparkles, Square, Trash2, X, ArrowRightLeft } from "lucide-react";
import { CityPicker } from "@/components/forms/CityPicker";
import { ChartView, type ChartStyle } from "@/components/charts/ChartView";
import { chartFor } from "@/components/kundli/Sections";
import { useHomeCity } from "@/lib/useCity";
import { useLocalState } from "@/lib/storage";
import { cityLabel, type City } from "@/data/cities";
import { computeChart, AYANAMSA_LABELS, HOUSE_LABELS, type ChartSettings, type Ayanamsa, type HouseSystem } from "@/lib/astro/engine";
import { encodeBirth, resolveBirthTime, type BirthInput } from "@/lib/astro/time";
import { SIGNS, SIGN_GLYPHS, SIGN_SHORT, NAKSHATRAS, PLANET_NAMES, PLANET_GLYPHS, VEDIC_PLANETS, DASHA_ORDER, type PlanetId } from "@/lib/astro/constants";
import {
  compile, rowInfo, emptyRow, isCusp, cuspNo, subjectName, verifyRow, positionOf, POINT_ATTRS, ATTR_LABEL, valueLabel,
  type Row, type Subject, type FinderResult, type FoundWindow, type PointAttr,
} from "@/lib/astro/finder";
import {
  REL_KINDS, memberName, isLord, describeRelation, verifyRelation, relationErrors,
  type Relation, type Member, type RelKind, type Varga,
} from "@/lib/astro/finder-relations";
import { verifyExpr, exprHolds, type Part, type UnionQuery } from "@/lib/astro/finder-expr";
import { parseQuery, NL_EXAMPLES } from "@/lib/astro/finder-nl";
import { useVaultList } from "@/hooks/useAccount";
import { Pane } from "./ui";
import { relabel, type StudioPrefs } from "./prefs";
import { cn } from "@/lib/utils";

/* ───────── persistence ───────── */
type Combine = "all" | "any";
interface Saved { rows: Row[]; relations?: Relation[]; start: string; span: number; limit: number; settings: ChartSettings; mode?: "words" | "pick"; text?: string; combine?: Combine }
interface RunQuery { parts: Part[]; settings: ChartSettings; startMs: number; endMs: number }
interface SavedSearch { id: string; name: string; at: number; mode: "words" | "pick"; text: string; rows: Row[]; relations: Relation[]; combine: Combine; span: number; limit: number; settings: ChartSettings }
const DEFAULT_TEXT = "";
const MAX_ALTS = 40;

/** The builder as alternatives: AND = every block holds (cross product), OR = any one block is enough. */
function builderParts(rows: Row[], relations: Relation[], combine: Combine): { parts: Part[]; note: string | null } {
  type Alt = { rows: Row[]; relations: Relation[] };
  const blocks: Alt[][] = [];
  for (const r of relations) {
    if (r.any && r.members.length > 2) {
      const alts: Alt[] = [];
      for (let i = 0; i < r.members.length; i++) for (let j = i + 1; j < r.members.length; j++) alts.push({ rows: [], relations: [{ ...r, uid: `${r.uid}-${i}-${j}`, any: false, members: [r.members[i], r.members[j]] }] });
      blocks.push(alts);
    } else blocks.push([{ rows: [], relations: [{ ...r, any: false }] }]);
  }
  for (const r of rows) blocks.push([{ rows: [r], relations: [] }]);
  let alts: Alt[];
  if (combine === "any" && blocks.length > 1) alts = blocks.flat();
  else alts = blocks.reduce<Alt[]>((acc, b) => acc.flatMap((a) => b.map((x) => ({ rows: [...a.rows, ...x.rows], relations: [...a.relations, ...x.relations] }))), [{ rows: [], relations: [] }]);
  if (alts.length > MAX_ALTS) return { parts: [], note: `That makes ${alts.length} alternatives to check. Narrow it to at most ${MAX_ALTS}.` };
  return { parts: alts.map((a) => ({ kind: "builder" as const, rows: a.rows, relations: a.relations })), note: null };
}
const uid = () => Math.random().toString(36).slice(2, 9);
const INITIAL: Saved = { rows: [], relations: [], start: "", span: 10, limit: 10, settings: { ayanamsa: "lahiri", houses: "whole", node: "mean" } };
const SPANS = [1, 10, 50, 100, 200, 500];
const LIMITS = [5, 10, 20];
const AYANS: Ayanamsa[] = ["lahiri", "kp", "raman"];
const HOUSES: HouseSystem[] = ["whole", "placidus", "equal", "sripati", "porphyry"];
const YEAR_MS = 365.2425 * 86_400_000;

/* ───────── time helpers ───────── */
function partsIn(ms: number, tz: string) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}:${p.second}` };
}
const fmtMoment = (ms: number, tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date(ms));
const fmtDay = (ms: number, tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "numeric", month: "short", year: "numeric" }).format(new Date(ms));
const fmtClock = (ms: number, tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date(ms));
function fmtDuration(ms: number) {
  let s = Math.max(0, Math.round(ms / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  if (d) return `${d}d ${h}h ${m}m`;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s}s`;
  return `${s}s`;
}
function startMsFor(start: string, city: City): number {
  if (!start) return Date.now();
  const [date, time] = start.split("T");
  return resolveBirthTime({ name: "", date, time: time || "00:00", timeUnknown: false, place: "", lat: city.lat, lon: city.lon, tz: city.tz, tzMode: "zone" }).utc.getTime();
}

/* ───────── small visual atoms ───────── */
const ink = "text-[var(--st-ink)]";
const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const ELEMENT = ["#D9480F", "#5C7F2A", "#2B7A9B", "#3D5AA8"]; // fire, earth, air, water

function Token({ glyph, label, sub, active, onClick, disabled, title, size = "md" }: { glyph: ReactNode; label?: string; sub?: string; active?: boolean; onClick?: () => void; disabled?: boolean; title?: string; size?: "sm" | "md" }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={title} aria-pressed={active}
      className={cn("group flex flex-col items-center gap-0.5 rounded-lg px-1 py-1 transition active:scale-95 disabled:pointer-events-none disabled:opacity-25", !active && "hover:bg-[var(--st-head)]")}>
      <span className={cn("grid place-items-center rounded-full border font-serif leading-none transition", size === "sm" ? "h-7 w-7 text-[14px]" : "h-9 w-9 text-[17px]",
        active ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-white shadow-[0_3px_10px_-3px_var(--st-accent)]" : "border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)] group-hover:border-[var(--st-ink)]/50")}>{glyph}</span>
      {label && <span className={cn("text-[10.5px] font-semibold leading-tight", active ? "text-[var(--st-accent)]" : "text-[var(--st-ink)]/75")}>{label}</span>}
      {sub && <span className="text-[9.5px] leading-none text-[var(--st-ink)]/50">{sub}</span>}
    </button>
  );
}
const pGlyph = (p: PlanetId) => <>{PLANET_GLYPHS[p]}{"\uFE0E"}</>;

/** Zodiac wheel picker: Aries at the top, clockwise. Impossible signs fade out. */
function SignWheel({ value, onPick, allowed, label }: { value: number | null; onPick: (v: number | null) => void; allowed: (v: number) => boolean; label: string }) {
  const R = 104, r = 50, C = 110;
  const pt = (deg: number, rad: number) => [C + rad * Math.cos((deg * Math.PI) / 180), C + rad * Math.sin((deg * Math.PI) / 180)];
  return (
    <svg viewBox="0 0 220 220" className="h-[220px] w-[220px] shrink-0 select-none" role="radiogroup" aria-label={label}>
      {SIGNS.map((name, i) => {
        const a0 = -90 - 15 + i * 30, a1 = a0 + 30, mid = a0 + 15;
        const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [x2, y2] = pt(a1, r), [x3, y3] = pt(a0, r);
        const [gx, gy] = pt(mid, 86), [sx, sy] = pt(mid, 64);
        const on = value === i, ok = allowed(i);
        return (
          <g key={name} role="radio" aria-checked={on} aria-label={name} aria-disabled={!ok} tabIndex={ok ? 0 : -1}
            onClick={() => ok && onPick(on ? null : i)} onKeyDown={(e) => { if (ok && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onPick(on ? null : i); } }}
            className={cn("outline-none transition-opacity", ok ? "cursor-pointer" : "cursor-not-allowed opacity-25")}>
            <path d={`M${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 0 0 ${x3},${y3} Z`}
              className={cn("stroke-[var(--st-line)] transition-colors", on ? "fill-[var(--st-accent)]" : "fill-[var(--st-pane)] hover:fill-[var(--st-head)]")} strokeWidth={1} />
            <circle cx={pt(mid, R - 6)[0]} cy={pt(mid, R - 6)[1]} r={2.2} fill={ELEMENT[i % 4]} opacity={on ? 0 : 0.75} />
            <text x={gx} y={gy} textAnchor="middle" dominantBaseline="central" fontSize={17} fontFamily="serif" className={on ? "fill-white" : "fill-[var(--st-ink)]"}>{SIGN_GLYPHS[i]}{"\uFE0E"}</text>
            <text x={sx} y={sy} textAnchor="middle" dominantBaseline="central" fontSize={9.5} fontWeight={700} className={on ? "fill-white" : "fill-[var(--st-ink)] opacity-60"}>{SIGN_SHORT[i]}</text>
          </g>
        );
      })}
      <g role="button" tabIndex={0} aria-label="Any sign" onClick={() => onPick(null)} onKeyDown={(e) => e.key === "Enter" && onPick(null)} className="cursor-pointer outline-none">
        <circle cx={C} cy={C} r={r - 4} className="fill-[var(--st-head)] stroke-[var(--st-line)]" />
        <text x={C} y={C - 6} textAnchor="middle" fontSize={value === null ? 13 : 12} fontWeight={700} className="fill-[var(--st-ink)]">{value === null ? "Any" : SIGNS[value]}</text>
        <text x={C} y={C + 10} textAnchor="middle" fontSize={8.5} className="fill-[var(--st-ink)] opacity-55">{value === null ? "tap a sign" : "tap to clear"}</text>
      </g>
    </svg>
  );
}

/** 27 nakshatras on a 9 × 3 lattice: every column shares its Vimshottari lord. */
function NakLattice({ value, onPick, allowed }: { value: number | null; onPick: (v: number | null) => void; allowed: (v: number) => boolean }) {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[620px] grid-cols-9 gap-1" role="radiogroup" aria-label="Nakshatra">
        {DASHA_ORDER.map((l) => <div key={l} className="flex items-center justify-center gap-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--st-ink)]/55"><span className="font-serif text-[13px] normal-case">{pGlyph(l)}</span>{l}</div>)}
        {NAKSHATRAS.map((n, i) => {
          const on = value === i, ok = allowed(i);
          return (
            <button key={n} type="button" role="radio" aria-checked={on} disabled={!ok} onClick={() => onPick(on ? null : i)}
              className={cn("rounded-md border px-1 py-1.5 text-left transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-25",
                on ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-white" : "border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)] hover:border-[var(--st-ink)]/45 hover:bg-[var(--st-head)]")}>
              <span className={cn("block text-[9.5px] font-bold tabular-nums", on ? "text-white/80" : "opacity-50")}>{i + 1}</span>
              <span className="block truncate text-[11.5px] font-semibold leading-tight">{n}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LordPicker({ value, onPick, allowed }: { value: PlanetId | null; onPick: (v: PlanetId | null) => void; allowed: (v: PlanetId) => boolean }) {
  return (
    <div className="flex flex-wrap gap-1" role="radiogroup">
      {DASHA_ORDER.map((p) => <Token key={p} glyph={pGlyph(p)} label={PLANET_NAMES[p]} active={value === p} disabled={!allowed(p)} onClick={() => onPick(value === p ? null : p)} />)}
    </div>
  );
}

/** North-Indian chart as a house picker: the 1st house is the top diamond, counting anticlockwise. */
const NI: number[][][] = [
  [[50, 0], [75, 25], [50, 50], [25, 25]], [[0, 0], [50, 0], [25, 25]], [[0, 0], [25, 25], [0, 50]], [[0, 50], [25, 25], [50, 50], [25, 75]],
  [[0, 50], [25, 75], [0, 100]], [[0, 100], [25, 75], [50, 100]], [[50, 100], [25, 75], [50, 50], [75, 75]], [[50, 100], [75, 75], [100, 100]],
  [[100, 100], [75, 75], [100, 50]], [[100, 50], [75, 75], [50, 50], [75, 25]], [[100, 50], [75, 25], [100, 0]], [[100, 0], [75, 25], [50, 0]],
];
function HouseDiamond({ value, onPick }: { value: number | null; onPick: (v: number | null) => void }) {
  return (
    <svg viewBox="-2 -2 104 104" className="h-[200px] w-[200px] shrink-0 select-none" role="radiogroup" aria-label="Bhava">
      {NI.map((poly, i) => {
        const h = i + 1, on = value === h;
        const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
        return (
          <g key={h} role="radio" aria-checked={on} aria-label={`Bhava ${h}`} tabIndex={0} className="cursor-pointer outline-none"
            onClick={() => onPick(on ? null : h)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(on ? null : h); } }}>
            <polygon points={poly.map((p) => p.join(",")).join(" ")} strokeWidth={0.8} strokeLinejoin="round"
              className={cn("stroke-[var(--st-line)] transition-colors", on ? "fill-[var(--st-accent)]" : "fill-[var(--st-pane)] hover:fill-[var(--st-head)]")} />
            <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={poly.length === 4 ? 8 : 6.5} fontWeight={700} className={on ? "fill-white" : "fill-[var(--st-ink)]"}>{h}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Tiny 12-sign ring marking which distances a relationship accepts. */
function RelGlyph({ dist, on, arrows }: { dist: number[]; on: boolean; arrows?: "one" | "both" }) {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden>
      <circle cx={20} cy={20} r={14} fill="none" className={on ? "stroke-white/40" : "stroke-[var(--st-line)]"} strokeWidth={1} />
      {dist.length > 0 && dist.map((d) => { const a = (-90 + (d - 1) * 30) * (Math.PI / 180); return <line key={d} x1={20} y1={6} x2={20 + 14 * Math.cos(a)} y2={20 + 14 * Math.sin(a)} className={on ? "stroke-white/70" : "stroke-[var(--st-accent)]/55"} strokeWidth={1} />; })}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (-90 + i * 30) * (Math.PI / 180), hit = dist.includes(i + 1);
        return <circle key={i} cx={20 + 14 * Math.cos(a)} cy={20 + 14 * Math.sin(a)} r={hit ? 3 : 1.6} className={hit ? (on ? "fill-white" : "fill-[var(--st-accent)]") : on ? "fill-white/45" : "fill-[var(--st-ink)]/30"} />;
      })}
      {arrows && <>
        <path d="M12 23 L28 17" className={on ? "stroke-white" : "stroke-[var(--st-accent)]"} strokeWidth={1.6} fill="none" />
        {arrows === "both" && <path d="M28 25 L12 31" className={on ? "stroke-white" : "stroke-[var(--st-accent)]"} strokeWidth={1.6} fill="none" />}
        <circle cx={12} cy={23} r={2.4} className={on ? "fill-white" : "fill-[var(--st-ink)]"} /><circle cx={28} cy={17} r={2.4} className={on ? "fill-white" : "fill-[var(--st-ink)]"} />
      </>}
    </svg>
  );
}

function Chips<T extends string | number>({ value, options, onChange, label, size = "md" }: { value: T; options: { v: T; label: ReactNode }[]; onChange: (v: T) => void; label: string; size?: "sm" | "md" }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)}
          className={cn("rounded-full border font-semibold transition active:scale-95", size === "sm" ? "px-2.5 py-0.5 text-[11.5px]" : "px-3 py-1 text-[12px]",
            value === o.v ? "border-[var(--st-ink)] bg-[var(--st-ink)] text-[var(--st-pane)]" : "border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)] hover:border-[var(--st-ink)]/50")}>{o.label}</button>
      ))}
    </div>
  );
}
const Label = ({ children }: { children: ReactNode }) => <p className="mb-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--st-ink)]/55">{children}</p>;

/* ───────── placement row ───────── */
type Facet = PointAttr | "bhava" | "subject";
const FACETS: (PointAttr | "bhava")[] = ["sign", "nav", "nak", "star", "sub", "subsub", "bhava"];
const FACET_SHORT: Record<PointAttr | "bhava", string> = { sign: "Sign", nav: "Navamsha", nak: "Nakshatra", star: "Star lord", sub: "Sub lord", subsub: "Sub-sub", bhava: "Bhava" };

function subjectGlyph(s: Subject) { return isCusp(s) ? <span className="font-sans text-[12px] font-bold">{cuspNo(s) === 1 ? "As" : `C${cuspNo(s)}`}</span> : pGlyph(s as PlanetId); }

function PlacementRow({ row, index, onChange, onRemove, onCopyAll, canCopy }: { row: Row; index: number; onChange: (r: Row) => void; onRemove: () => void; onCopyAll: () => void; canCopy: boolean }) {
  const info = useMemo(() => rowInfo(row), [row]);
  const [open, setOpen] = useState<Facet | null>(() => (POINT_ATTRS.some((a) => row[a] !== null) || row.bhava !== null ? null : "sign"));
  const cusp = isCusp(row.subject);
  const set = (k: PointAttr | "bhava", v: number | string | null) => onChange({ ...row, [k]: v });
  const allowed = (k: PointAttr) => (v: number | string) => rowInfo({ ...row, [k]: v }).ok;
  const pickAndClose = (k: PointAttr | "bhava") => (v: number | string | null) => { set(k, v); if (v !== null) setOpen(null); };

  let picker: ReactNode = null;
  if (open === "subject") picker = (
    <div className="space-y-2">
      <div><Label>Planet</Label><div className="flex flex-wrap gap-0.5">{VEDIC_PLANETS.map((p) => <Token key={p} glyph={pGlyph(p)} label={PLANET_NAMES[p]} active={row.subject === p} onClick={() => { onChange({ ...row, subject: p }); setOpen(null); }} />)}</div></div>
      <div><Label>House cusp</Label><div className="flex flex-wrap gap-1">{Array.from({ length: 12 }, (_, i) => `C${i + 1}` as Subject).map((s) => (
        <button key={s} type="button" aria-pressed={row.subject === s} onClick={() => { onChange({ ...row, subject: s, bhava: null }); setOpen(null); }}
          className={cn("h-8 min-w-8 rounded-md border px-2 text-[12px] font-bold transition active:scale-95", row.subject === s ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-white" : "border-[var(--st-line)] bg-[var(--st-pane)] hover:bg-[var(--st-head)]")}>{cuspNo(s) === 1 ? "Asc" : cuspNo(s)}</button>
      ))}</div></div>
    </div>
  );
  else if (open === "sign" || open === "nav") picker = <div className="flex flex-wrap items-center gap-4"><SignWheel label={ATTR_LABEL[open]} value={row[open]} allowed={(v) => allowed(open)(v)} onPick={pickAndClose(open)} /><p className="max-w-[16rem] text-[12px] leading-relaxed opacity-70">{open === "sign" ? "The rashi it occupies." : "The navamsha (D9) sign: each sign is cut into nine padas of 3°20′."} Faded signs can't combine with the other conditions on this row.</p></div>;
  else if (open === "nak") picker = <NakLattice value={row.nak} allowed={(v) => allowed("nak")(v)} onPick={pickAndClose("nak")} />;
  else if (open === "star" || open === "sub" || open === "subsub") picker = <div><LordPicker value={row[open]} allowed={(v) => allowed(open)(v)} onPick={pickAndClose(open)} /><p className="mt-1.5 text-[11.5px] opacity-60">KP lords from the Vimshottari division of each nakshatra.</p></div>;
  else if (open === "bhava") picker = <div className="flex flex-wrap items-center gap-4"><HouseDiamond value={row.bhava} onPick={pickAndClose("bhava")} /><p className="max-w-[16rem] text-[12px] leading-relaxed opacity-70">The house by the chosen house system (search settings). Houses depend on the place.</p></div>;

  return (
    <li className={cn("rounded-lg border bg-[var(--st-pane)] transition-shadow", info.ok ? "border-[var(--st-line)]" : "border-[var(--st-accent)]/60", open && "shadow-[0_8px_24px_-14px_rgba(0,0,0,0.4)]")}>
      <div className="flex flex-wrap items-center gap-1.5 p-2">
        <span className="w-4 text-center text-[11px] font-bold tabular-nums opacity-40">{index + 1}</span>
        <button type="button" onClick={() => setOpen(open === "subject" ? null : "subject")} aria-expanded={open === "subject"} title="Change planet or cusp"
          className={cn("flex items-center gap-2 rounded-full border py-0.5 pl-0.5 pr-3 transition active:scale-95", open === "subject" ? "border-[var(--st-accent)] bg-[var(--st-accent)]/10" : "border-[var(--st-ink)]/25 hover:border-[var(--st-ink)]/60")}>
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--st-ink)] font-serif text-[15px] text-[var(--st-pane)]">{subjectGlyph(row.subject)}</span>
          <span className="text-[13px] font-bold">{subjectName(row.subject)}</span>
        </button>
        <span className="px-0.5 text-[12px] opacity-45">in</span>
        {FACETS.filter((f) => !(f === "bhava" && cusp)).map((f) => {
          const v = row[f];
          const on = v !== null, isOpen = open === f;
          return (
            <span key={f} className={cn("inline-flex items-center rounded-full border text-[12px] transition", on ? "border-[var(--st-accent)] bg-[var(--st-accent)]/10" : "border-dashed border-[var(--st-line)]", isOpen && "ring-2 ring-[var(--st-accent)]/40")}>
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : f)} className={cn("flex items-center gap-1 py-0.5", on ? "pl-2.5 pr-1" : "px-2.5 opacity-60 hover:opacity-100")}>
                {on ? <><span className="opacity-60">{FACET_SHORT[f]}</span> <b>{f === "bhava" ? ord(v as number) : valueLabel(f, v as number | string)}</b></> : <><Plus className="h-3 w-3" aria-hidden />{FACET_SHORT[f]}</>}
              </button>
              {on && <button type="button" onClick={() => set(f, null)} aria-label={`Clear ${FACET_SHORT[f]}`} className="mr-1 rounded-full p-0.5 opacity-50 hover:bg-[var(--st-accent)]/15 hover:opacity-100"><X className="h-3 w-3" /></button>}
            </span>
          );
        })}
        <span className="ml-auto flex items-center">
          <button type="button" disabled={!canCopy} onClick={onCopyAll} title="Copy these conditions to every other row" className="rounded-md p-1.5 opacity-50 hover:bg-[var(--st-head)] hover:opacity-100 disabled:opacity-20"><Copy className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={onRemove} aria-label={`Remove row ${index + 1}`} className="rounded-md p-1.5 opacity-50 hover:bg-[var(--st-accent)]/10 hover:text-[var(--st-accent)] hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>
        </span>
      </div>
      {picker && <div className="studio-drop border-t border-[var(--st-line)]/70 bg-[var(--st-head)]/40 px-3 py-3">{picker}</div>}
      <p className={cn("flex items-start gap-1.5 border-t border-[var(--st-line)]/50 px-3 py-1.5 text-[11.5px]", info.ok ? "text-teal" : "text-[var(--st-accent)]")} aria-live="polite">
        {info.ok ? <Check className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden /> : <X className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />}<span>{info.text}</span>
      </p>
    </li>
  );
}

/* ───────── relationship card ───────── */
function MemberChip({ m, onRemove }: { m: Member; onRemove: () => void }) {
  const glyph = m === "As" ? <span className="font-sans text-[11px] font-bold">Lg</span> : isLord(m) ? <span className="font-sans text-[11px] font-bold">{m.slice(1)}</span> : pGlyph(m as PlanetId);
  return (
    <span className="studio-pop inline-flex items-center gap-1.5 rounded-full border border-[var(--st-ink)]/25 bg-[var(--st-pane)] py-0.5 pl-0.5 pr-1">
      <span className={cn("grid h-7 w-7 place-items-center rounded-full font-serif text-[15px]", isLord(m) || m === "As" ? "bg-[var(--st-accent)] text-white" : "bg-[var(--st-ink)] text-[var(--st-pane)]")}>{glyph}</span>
      <span className="text-[12.5px] font-bold">{memberName(m)}</span>
      <button type="button" onClick={onRemove} aria-label={`Remove ${memberName(m)}`} className="rounded-full p-0.5 opacity-50 hover:bg-[var(--st-accent)]/15 hover:opacity-100"><X className="h-3 w-3" /></button>
    </span>
  );
}

function RelationCard({ rel, index, onChange, onRemove }: { rel: Relation; index: number; onChange: (r: Relation) => void; onRemove: () => void }) {
  const [adding, setAdding] = useState(rel.members.length < 2);
  const errs = relationErrors(rel);
  const toggleMember = (m: Member) => onChange({ ...rel, members: rel.members.includes(m) ? rel.members.filter((x) => x !== m) : [...rel.members, m] });
  const toggleKind = (k: RelKind) => onChange({ ...rel, kinds: rel.kinds.includes(k) ? rel.kinds.filter((x) => x !== k) : [...rel.kinds, k] });
  const toggleVarga = (v: Varga) => onChange({ ...rel, vargas: (rel.vargas.includes(v) ? rel.vargas.filter((x) => x !== v) : [...rel.vargas, v]).sort((a, b) => a - b) });
  const usesLords = rel.members.some((m) => isLord(m) || m === "As");
  return (
    <li className={cn("overflow-hidden rounded-lg border bg-[var(--st-pane)]", errs.length ? "border-[var(--st-accent)]/60" : "border-[var(--st-line)]")}>
      <div className="flex items-center gap-2 border-b border-[var(--st-line)]/70 bg-[var(--st-head)]/60 px-3 py-1.5">
        <ArrowRightLeft className="h-3.5 w-3.5 text-[var(--st-accent)]" aria-hidden />
        <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] opacity-60">Relationship {index + 1}</span>
        <button type="button" onClick={onRemove} aria-label={`Remove relationship ${index + 1}`} className="ml-auto rounded-md p-1 opacity-50 hover:bg-[var(--st-accent)]/10 hover:text-[var(--st-accent)] hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>
      </div>
      <div className="space-y-3 p-3">
        {/* WHO */}
        <div className="grid gap-x-3 gap-y-1 sm:grid-cols-[64px_minmax(0,1fr)]">
          <span className="pt-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] opacity-55">Who</span>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {rel.members.map((m) => <MemberChip key={m} m={m} onRemove={() => toggleMember(m)} />)}
              <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding}
                className={cn("inline-flex h-8 items-center gap-1 rounded-full border border-dashed px-3 text-[12px] font-semibold transition", adding ? "border-[var(--st-accent)] text-[var(--st-accent)]" : "border-[var(--st-line)] opacity-70 hover:opacity-100")}>
                <Plus className="h-3.5 w-3.5" aria-hidden /> {adding ? "Done" : "Add"}
              </button>
            </div>
            {adding && (
              <div className="studio-drop mt-2 space-y-2 rounded-lg border border-[var(--st-line)]/70 bg-[var(--st-head)]/40 p-2.5">
                <div>
                  <Label>Lagna & house lords</Label>
                  <div className="flex flex-wrap gap-1">
                    {(["As", ...Array.from({ length: 12 }, (_, i) => `L${i + 1}`)] as Member[]).map((m) => {
                      const on = rel.members.includes(m);
                      return (
                        <button key={m} type="button" aria-pressed={on} onClick={() => toggleMember(m)} title={memberName(m)}
                          className={cn("flex h-11 w-12 flex-col items-center justify-center rounded-md border leading-none transition active:scale-95", on ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-white" : "border-[var(--st-line)] bg-[var(--st-pane)] hover:bg-[var(--st-head)]")}>
                          <span className="text-[14px] font-bold">{m === "As" ? "Lg" : m.slice(1)}</span>
                          <span className={cn("mt-0.5 text-[9px] font-semibold", on ? "text-white/80" : "opacity-55")}>{m === "As" ? "Lagna" : m === "L1" ? "Lagnesh" : "lord"}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div><Label>Planets</Label><div className="flex flex-wrap gap-0.5">{VEDIC_PLANETS.map((p) => <Token key={p} size="sm" glyph={pGlyph(p)} label={PLANET_NAMES[p]} active={rel.members.includes(p)} onClick={() => toggleMember(p)} />)}</div></div>
              </div>
            )}
          </div>
        </div>
        {rel.members.length > 2 && (
          <div className="grid gap-x-3 gap-y-1 sm:grid-cols-[64px_minmax(0,1fr)]">
            <span className="pt-1 text-[10.5px] font-bold uppercase tracking-[0.1em] opacity-55">Pairs</span>
            <div className="flex flex-wrap items-center gap-2">
              <Chips label="Which pairs must be related" size="sm" value={rel.any ? "any" : "all"} onChange={(v) => onChange({ ...rel, any: v === "any" })} options={[{ v: "all", label: "Every pair (AND)" }, { v: "any", label: "Any one pair (OR)" }]} />
              <span className="text-[11px] opacity-55">{rel.any ? "One related pair among them is enough." : "All of them must be related to each other."}</span>
            </div>
          </div>
        )}
        {/* HOW */}
        <div className="grid gap-x-3 gap-y-1 sm:grid-cols-[64px_minmax(0,1fr)]">
          <span className="pt-2 text-[10.5px] font-bold uppercase tracking-[0.1em] opacity-55">How</span>
          <div>
            <div className="grid grid-cols-2 gap-1.5 md:grid-cols-3 2xl:grid-cols-5" role="group" aria-label="Kind of relationship (any of the chosen)">
              {REL_KINDS.map((k) => {
                const on = rel.kinds.includes(k.id);
                return (
                  <button key={k.id} type="button" aria-pressed={on} onClick={() => toggleKind(k.id)} title={k.note}
                    className={cn("flex items-center gap-2 rounded-lg border p-1.5 pr-2 text-left transition active:scale-[0.97]", on ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-white shadow-[0_4px_14px_-6px_var(--st-accent)]" : "border-[var(--st-line)] bg-[var(--st-pane)] hover:border-[var(--st-ink)]/40")}>
                    <RelGlyph dist={k.dist} on={on} arrows={k.id === "mutual" ? "both" : k.id === "drishti" ? "one" : undefined} />
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-bold leading-tight">{k.label}</span>
                      <span className={cn("block truncate text-[10.5px]", on ? "text-white/80" : "opacity-55")}>{k.short}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-[11px] opacity-55">Pick several to accept any of them. Graha drishti uses full Parashari aspects: all planets 7th, Mars 4th & 8th, Jupiter 5th & 9th, Saturn 3rd & 10th; Rahu and Ketu 7th only.</p>
          </div>
        </div>
        {/* WHERE */}
        <div className="grid gap-x-3 gap-y-1 sm:grid-cols-[64px_minmax(0,1fr)]">
          <span className="pt-2 text-[10.5px] font-bold uppercase tracking-[0.1em] opacity-55">Charts</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {([[1, "D1", "Rashi"], [9, "D9", "Navamsha"]] as const).map(([v, id, name]) => {
              const on = rel.vargas.includes(v);
              return (
                <button key={v} type="button" aria-pressed={on} onClick={() => toggleVarga(v)}
                  className={cn("flex items-center gap-2 rounded-lg border py-1.5 pl-1.5 pr-3 transition active:scale-95", on ? "border-[var(--st-ink)] bg-[var(--st-ink)] text-[var(--st-pane)]" : "border-[var(--st-line)] bg-[var(--st-pane)] hover:border-[var(--st-ink)]/40")}>
                  <svg viewBox="0 0 20 20" className="h-6 w-6" aria-hidden><rect x={1} y={1} width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.2} /><path d="M1 1 L19 19 M19 1 L1 19 M10 1 L19 10 L10 19 L1 10 Z" fill="none" stroke="currentColor" strokeWidth={1} opacity={0.7} /></svg>
                  <span className="text-left leading-tight"><b className="block text-[13px]">{id}</b><span className="text-[10.5px] opacity-70">{name}</span></span>
                  {on && <Check className="h-3.5 w-3.5" aria-hidden />}
                </button>
              );
            })}
            <span className="text-[11px] opacity-55">{rel.vargas.length === 2 ? "Must hold in both charts at once." : "Turn both on to require D1 and D9 together."}</span>
          </div>
        </div>
        <div className={cn("flex items-start gap-2 rounded-md px-2.5 py-1.5 text-[12px]", errs.length ? "bg-[var(--st-accent)]/10 text-[var(--st-accent)]" : "bg-teal/10 text-teal")}>
          {errs.length ? <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden /> : <Check className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />}
          <span>{errs.length ? errs[0] : <><b>{describeRelation(rel)}{rel.any && rel.members.length > 2 ? " (any one pair)" : ""}.</b>{usesLords && rel.vargas.includes(9) && " In D9 the lords are counted from the Navamsha Lagna."}</>}</span>
        </div>
      </div>
    </li>
  );
}

/* ───────── results ───────── */
type CastAt = "start" | "middle" | "end";
const castMs = (w: FoundWindow, at: CastAt) => (at === "start" ? w.start : at === "end" ? w.end : Math.round((w.start + w.end) / 2000) * 1000);

function Timeline({ from, to, windows, selected, onPick, tz }: { from: number; to: number; windows: FoundWindow[]; selected: number; onPick: (i: number) => void; tz: string }) {
  const span = Math.max(1, to - from);
  return (
    <div className="mb-2">
      <div className="relative h-6 rounded-md border border-[var(--st-line)] bg-[var(--st-head)]/50">
        {windows.map((w, i) => {
          const l = ((w.start - from) / span) * 100, wd = Math.max(0.6, ((w.end - w.start) / span) * 100);
          return <button key={i} type="button" onClick={() => onPick(i)} aria-label={`Window ${i + 1}`} title={fmtMoment(w.start, tz)} style={{ left: `${l}%`, width: `${wd}%` }}
            className={cn("absolute top-1 bottom-1 min-w-[3px] rounded-sm transition", i === selected ? "bg-[var(--st-accent)] ring-2 ring-[var(--st-accent)]/40" : "bg-[var(--st-ink)]/45 hover:bg-[var(--st-ink)]")} />;
        })}
      </div>
      <div className="mt-0.5 flex justify-between text-[10px] tabular-nums opacity-55"><span>{fmtDay(from, tz)}</span><span>{fmtDay(to, tz)}</span></div>
    </div>
  );
}

function CastPane({ parts, w, city, settings, prefs }: { parts: Part[]; w: FoundWindow; city: City; settings: ChartSettings; prefs: StudioPrefs }) {
  const [at, setAt] = useState<CastAt>("middle");
  const ms = castMs(w, at);
  const c = useMemo(() => computeChart(new Date(ms), city.lat, city.lon, settings, true), [ms, city, settings]);
  const lon = useMemo(() => Object.fromEntries(c.planets.map((p) => [p.id, p.lon])) as Partial<Record<PlanetId, number>>, [c]);
  const style: ChartStyle = (prefs.style2 === "same" ? prefs.style : prefs.style2) === "wheel" ? "north" : (prefs.style2 === "same" ? prefs.style : prefs.style2) as ChartStyle;
  const local = partsIn(ms, city.tz);
  const birth: BirthInput = { name: "Combination moment", date: local.date, time: local.time.slice(0, 5), timeUnknown: false, place: cityLabel(city), lat: city.lat, lon: city.lon, tz: city.tz, tzMode: "zone" };
  const label = `${AYANAMSA_LABELS[settings.ayanamsa]} · ${HOUSE_LABELS[settings.houses]} · ${settings.node === "true" ? "True" : "Mean"} node`;
  const groups = parts.map((p, pi) => {
    const items = p.kind === "tree"
      ? verifyExpr(p.expr, { lon, asc: c.ascendant }).map((it, i) => ({ key: `t${pi}-${i}`, who: "", what: `${it.negated ? "Not: " : ""}${it.label}`, want: it.negated ? "must not hold" : "must hold", got: it.got, ok: it.ok }))
      : [
        ...p.rows.flatMap((r) => verifyRow(r, c).map((it, i) => ({ key: `${pi}-${r.uid}-${i}`, who: i === 0 ? `${subjectName(r.subject)} · ${positionOf(r, c)}` : "", what: it.label, want: it.want, got: it.got, ok: it.ok }))),
        ...p.relations.flatMap((r, ri) => verifyRelation(r, c.ascendant, lon).map((it, i) => ({ key: `${pi}-${r.uid}-${i}`, who: i === 0 ? `Relationship ${ri + 1}` : "", what: `D${it.varga}: ${it.a} ↔ ${it.b}`, want: r.kinds.map((k) => REL_KINDS.find((x) => x.id === k)!.label).join(" / "), got: it.got, ok: it.ok }))),
      ];
    return { items, holds: p.kind === "tree" ? exprHolds(p.expr, { lon, asc: c.ascendant }) : items.every((x) => x.ok) };
  });
  const shown = groups.length > 1 && groups.some((g) => g.holds) ? groups.filter((g) => g.holds).slice(0, 1) : groups;
  const checks = shown.flatMap((g) => g.items);
  const d1 = chartFor(c, "D1"), d9 = chartFor(c, "D9");
  return (
    <Pane title={<>Chart for the moment · {fmtMoment(ms, city.tz)}</>} right={
      <div role="radiogroup" aria-label="Cast moment" className="flex gap-0.5">
        {(["start", "middle", "end"] as CastAt[]).map((a) => <button key={a} type="button" role="radio" aria-checked={at === a} onClick={() => setAt(a)} className={cn("rounded px-2 text-[11px] font-semibold capitalize leading-5", at === a ? "bg-white/25" : "opacity-70 hover:opacity-100")}>{a}</button>)}
      </div>} bodyClass={cn("p-2.5 text-[12.5px]", ink)}>
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)]">
        {[d1, d9].map((d, i) => (
          <figure key={i} className="min-w-0">
            <div className="mx-auto aspect-square w-full max-w-[360px]"><ChartView compact style={style} bodies={relabel(d.bodies, prefs.labels)} ascSign={d.ascSign} ascLon={i === 0 ? c.ascendant : null} firstLabel="Lagna" centerTitle={i === 0 ? "D1 - Rashi" : "D9 - Navamsha"} className="h-full w-full" /></div>
          </figure>
        ))}
        <div className="min-w-0">
          <div className="overflow-x-auto rounded-md border border-[var(--st-line)]">
            <table className="w-full min-w-[420px] text-[12px]">
              <caption className="sr-only">Every condition checked against this chart</caption>
              <thead><tr className="bg-[var(--st-head)] text-left text-[10px] uppercase tracking-wider"><th className="px-2 py-1">Condition</th><th className="px-2 py-1">Wanted</th><th className="px-2 py-1">Here</th><th className="px-1 py-1" /></tr></thead>
              <tbody>
                {checks.map((k, i) => (
                  <tr key={k.key} className={cn("border-t border-[var(--st-line)]/60", i % 2 && "bg-[var(--st-head)]/35")}>
                    <td className="px-2 py-1">{k.who && <b className="block text-[11px]">{k.who}</b>}<span className="opacity-80">{k.what}</span></td>
                    <td className="px-2 py-1">{k.want}</td><td className="px-2 py-1">{k.got}</td>
                    <td className="px-1 py-1 text-center">{k.ok ? <Check className="mx-auto h-3.5 w-3.5 text-teal" aria-label="Holds" /> : <X className="mx-auto h-3.5 w-3.5 text-[var(--st-accent)]" aria-label="Does not hold" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1.5 text-[11px] opacity-60">{groups.length > 1 && "One of the OR alternatives that holds is shown. "}{cityLabel(city)} · {label}. Lasts {fmtDuration(w.end - w.start + 1000)}.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Link to={`/software/astrology?${encodeBirth(birth)}&tab=kundli`} className="inline-flex items-center gap-1.5 rounded-md bg-[var(--st-ink)] px-3 py-1.5 text-[12px] font-semibold text-[var(--st-pane)] hover:opacity-90"><ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open as a chart in the Studio</Link>
            <Link to={`/kp?${encodeBirth(birth)}`} className="inline-flex items-center gap-1.5 rounded-md border border-[var(--st-line)] px-3 py-1.5 text-[12px] font-semibold hover:bg-[var(--st-head)]"><ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open in KP</Link>
          </div>
          <p className="mt-1.5 text-[10.5px] opacity-50">Opened charts use the Studio's own ayanamsa and house settings.</p>
        </div>
      </div>
    </Pane>
  );
}

/* ───────── tab ───────── */
export function FinderTab({ prefs, birth }: { prefs: StudioPrefs; birth: BirthInput | null }) {
  const [saved, setSaved] = useLocalState<Saved>("ap.guhya.v1", INITIAL);
  const [city, setCity] = useHomeCity();
  const { rows, settings } = saved;
  const relations = useMemo(() => saved.relations ?? [], [saved.relations]);
  const patch = (p: Partial<Saved>) => setSaved((s) => ({ ...s, ...p }));
  const setRows = (f: (r: Row[]) => Row[]) => setSaved((s) => ({ ...s, rows: f(s.rows) }));
  const setRels = (f: (r: Relation[]) => Relation[]) => setSaved((s) => ({ ...s, relations: f(s.relations ?? []) }));
  const mode = saved.mode ?? "words";
  const combine: Combine = saved.combine ?? "all";
  const text = saved.text ?? DEFAULT_TEXT;
  const parsed = useMemo(() => parseQuery(text), [text]);
  const built = useMemo(() => builderParts(rows, relations, combine), [rows, relations, combine]);
  const plan = useMemo<{ ok: boolean; errors: string[]; parts: Part[] }>(() => {
    if (mode === "words") {
      if (!parsed.expr) return { ok: false, errors: [], parts: [] };
      const errors = [...parsed.problems];
      return { ok: errors.length === 0, errors, parts: parsed.expr ? [{ kind: "tree", expr: parsed.expr }] : [] };
    }
    if (built.note) return { ok: false, errors: [built.note], parts: [] };
    const errors: string[] = [];
    const parts: Part[] = [];
    let good = 0;
    for (const p of built.parts) {
      if (p.kind !== "builder") continue;
      const c = compile(p.rows, settings, p.relations);
      if (c.ok) { parts.push(p); good++; } else errors.push(...c.errors);
    }
    if (!built.parts.length) errors.push("Add a placement or a relationship.");
    else if (good === 0) return { ok: false, errors: [...new Set(errors)], parts: [] };
    return { ok: true, errors: good < built.parts.length ? [`${built.parts.length - good} impossible alternative(s) skipped.`] : [], parts };
  }, [mode, parsed, built, settings]);
  const [mine, setMine, mineStatus] = useVaultList<SavedSearch>("finder.saved", "Sign in with Google to save searches. They are private to your account and no one else can see them.");
  const [saveName, setSaveName] = useState("");

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [frontier, setFrontier] = useState<number | null>(null);
  const [result, setResult] = useState<(FinderResult & { query: RunQuery; city: City }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState(0);
  const worker = useRef<Worker | null>(null);
  const castRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => worker.current?.terminate(), []);

  const run = (startMs: number, endMs: number, append: boolean) => {
    worker.current?.terminate();
    const q: UnionQuery = { parts: plan.parts, settings, lat: city.lat, lon: city.lon, startMs, endMs, limit: saved.limit };
    const rq: RunQuery = { parts: plan.parts, settings, startMs, endMs };
    const w = new Worker(new URL("../../lib/astro/finder.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    setRunning(true); setError(null); setProgress(0); setFrontier(startMs);
    const prev = append && result ? result.windows : [];
    const cityAt = city;
    w.onmessage = (ev: MessageEvent<{ type: "progress"; t: number } | { type: "done"; result: FinderResult } | { type: "error"; message: string }>) => {
      const m = ev.data;
      if (m.type === "progress") { setFrontier(m.t); setProgress((m.t - startMs) / (endMs - startMs)); return; }
      w.terminate(); worker.current = null; setRunning(false);
      if (m.type === "error") { setError(m.message); return; }
      const fullQuery = append && result ? { ...rq, startMs: result.query.startMs } : rq;
      setResult({ ...m.result, windows: [...prev, ...m.result.windows], query: fullQuery, city: cityAt });
      if (!append) setSelected(0);
    };
    w.onerror = (e) => { w.terminate(); worker.current = null; setRunning(false); setError(e.message || "The search stopped unexpectedly."); };
    w.postMessage(q);
  };
  const calculate = () => { const s = startMsFor(saved.start, city); run(s, s + saved.span * YEAR_MS, false); };
  const cancel = () => { worker.current?.terminate(); worker.current = null; setRunning(false); };
  const findMore = () => { if (result) run(result.resumeAt, result.query.endMs, true); };
  const copyToAll = (src: Row) => setRows((rs) => rs.map((r) => r.uid === src.uid ? r : ({
    ...r, ...Object.fromEntries(POINT_ATTRS.map((a) => [a, src[a]])) as Pick<Row, PointAttr>,
    bhava: isCusp(r.subject) ? null : (isCusp(src.subject) ? r.bhava : src.bhava),
  })));
  const pick = (i: number) => { setSelected(i); setTimeout(() => castRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 30); };

  const usesHouses = mode === "words" ? /lord|lagna|ascendant|house|kendra|trikon|bhava/i.test(text) : rows.some((r) => isCusp(r.subject) || r.bhava !== null) || relations.some((r) => r.members.some((m) => m === "As" || isLord(m)));
  const saveCurrent = () => {
    const name = saveName.trim() || (mode === "words" ? text.trim().slice(0, 40) : "Picker search");
    if (!name) return;
    const item: SavedSearch = { id: uid(), name, at: Date.now(), mode, text, rows, relations, combine, span: saved.span, limit: saved.limit, settings };
    setMine((l) => [item, ...l]);
    if (mineStatus === "ready") setSaveName("");
  };
  const loadSaved = (s: SavedSearch) => { patch({ mode: s.mode, text: s.text, rows: s.rows, relations: s.relations, combine: s.combine, span: s.span, limit: s.limit, settings: s.settings }); setResult(null); };
  const sel = result?.windows[selected];
  const tz = result?.city.tz ?? city.tz;
  const birthCity: City | null = birth ? { name: birth.place.split(",")[0] || "Birth place", region: birth.place.split(",").slice(1, -1).join(",").trim(), country: birth.place.split(",").slice(-1)[0]?.trim() ?? "", lat: birth.lat, lon: birth.lon, tz: birth.tz } : null;
  const nothing = mode === "words" ? !text.trim() : rows.length === 0 && relations.length === 0;

  return (
    <div className={cn("space-y-2.5", ink)}>
      <div className="grid items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_330px]">
        {/* Builder */}
        <Pane title="Combination Finder — what must be true at the same moment" bodyClass="p-3 space-y-4">
          <div role="tablist" aria-label="How to describe it" className="inline-flex rounded-full border border-[var(--st-line)] p-0.5">
            {([["words", "Describe in words"], ["pick", "Build with pickers"]] as const).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => patch({ mode: id })}
                className={cn("rounded-full px-3.5 py-1 text-[12.5px] font-semibold transition", mode === id ? "bg-[var(--st-ink)] text-[var(--st-pane)]" : "opacity-70 hover:opacity-100")}>{label}</button>
            ))}
          </div>
          {mode === "words" && (
            <section className="space-y-2.5">
              <div>
                <label htmlFor="finder-words" className="text-[13px] font-bold">Say what must be true</label>
                <p className="text-[11.5px] opacity-60">Plain English. Planets, lords (1st lord …), the Lagna, D1 / D9 and other charts, signs, houses, degrees, nakshatras, aspects, “not”, “and”, “or”. The search is built here on your device.</p>
              </div>
              <textarea id="finder-words" rows={4} value={text} onChange={(e) => patch({ text: e.target.value })} spellCheck={false}
                placeholder="Moon, Sun and Rahu all in the same sign in D1 as well as D9"
                className="w-full resize-y rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-2.5 text-[13.5px] leading-relaxed text-[var(--st-ink)] outline-none focus:border-[var(--st-accent)]" />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold opacity-55">Try</span>
                {NL_EXAMPLES.map((ex) => <button key={ex.label} type="button" onClick={() => patch({ text: ex.text })} className="rounded-full border border-[var(--st-line)] px-2.5 py-0.5 text-[11.5px] font-semibold hover:border-[var(--st-ink)]/50 hover:bg-[var(--st-head)]">{ex.label}</button>)}
                {text && <button type="button" onClick={() => patch({ text: "" })} className="ml-auto text-[11px] font-semibold underline opacity-55 hover:opacity-100">Clear</button>}
              </div>
              {text.trim() && (
                <div className="rounded-lg border border-[var(--st-line)] bg-[var(--st-head)]/40 p-2.5" aria-live="polite">
                  <Label>Understood as</Label>
                  {parsed.lines.length > 0 ? (
                    <ol className="space-y-1">
                      {parsed.lines.map((l, i) => (
                        <li key={i} className="flex items-start gap-2 text-[12.5px]">
                          <span className={cn("mt-0.5 w-8 shrink-0 text-center text-[9.5px] font-bold uppercase tracking-wider", i === 0 ? "opacity-0" : l.join === "or" ? "text-[var(--st-accent)]" : "opacity-50")}>{i === 0 ? "" : l.join}</span>
                          <span>{l.text}</span>
                        </li>
                      ))}
                    </ol>
                  ) : <p className="text-[12px] opacity-65">Nothing I can search yet.</p>}
                  {parsed.problems.length > 0 && <ul className="mt-2 list-disc pl-4 text-[11.5px] text-[var(--st-accent)]">{parsed.problems.slice(0, 4).map((p) => <li key={p}>{p}</li>)}</ul>}
                  {parsed.ignored.length > 0 && <p className="mt-2 text-[11px] opacity-60">Words I did not use: {parsed.ignored.join(", ")}. If one of them matters, say it another way (for example “Saturn in the 10th house”).</p>}
                </div>
              )}
              <p className="text-[10.5px] leading-relaxed opacity-55">Houses count from the Lagna of the chart named (whole-sign). “Aspecting by 1, 5, 9” is read as trine; 4, 7, 10 as kendra. Degrees mean degrees inside the sign in D1.</p>
            </section>
          )}
          {mode === "pick" && (<>
          {(relations.length + rows.length) > 1 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--st-line)] bg-[var(--st-head)]/40 px-2.5 py-1.5">
              <span className="text-[11.5px] font-semibold">The blocks below must</span>
              <Chips label="Combine the blocks" size="sm" value={combine} onChange={(v) => patch({ combine: v })} options={[{ v: "all", label: "All hold (AND)" }, { v: "any", label: "Any one is enough (OR)" }]} />
            </div>
          )}
          <section>
            <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="text-[13px] font-bold">Relationships</h3>
              <p className="text-[11.5px] opacity-60">Lords, planets or the Lagna standing in trine, kendra, conjunction or aspect — in D1, D9 or both.</p>
            </div>
            {relations.length > 0 && (
              <ol className="mb-2 space-y-2">
                {relations.map((r, i) => <RelationCard key={r.uid} rel={r} index={i} onChange={(n) => setRels((rs) => rs.map((x) => (x.uid === r.uid ? n : x)))} onRemove={() => setRels((rs) => rs.filter((x) => x.uid !== r.uid))} />)}
              </ol>
            )}
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => setRels((rs) => [...rs, { uid: uid(), members: [], kinds: ["trine"], vargas: [1] }])} className="inline-flex items-center gap-1 rounded-full border border-[var(--st-ink)]/30 px-3 py-1 text-[12px] font-semibold hover:border-[var(--st-ink)]"><Plus className="h-3.5 w-3.5" aria-hidden /> New relationship</button>
            </div>
          </section>

          <section>
            <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="text-[13px] font-bold">Placements</h3>
              <p className="text-[11.5px] opacity-60">Where a planet or cusp must be: sign, navamsha, nakshatra, KP lords or bhava. Tap a dashed chip to set it.</p>
            </div>
            {rows.length > 0 && (
              <ol className="mb-2 space-y-2">
                {rows.map((r, i) => (
                  <PlacementRow key={r.uid} row={r} index={i} canCopy={rows.length > 1}
                    onChange={(n) => setRows((rs) => rs.map((x) => (x.uid === r.uid ? n : x)))}
                    onRemove={() => setRows((rs) => rs.filter((x) => x.uid !== r.uid))}
                    onCopyAll={() => copyToAll(r)} />
                ))}
              </ol>
            )}
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-dashed border-[var(--st-line)] p-1.5">
              <span className="px-1.5 text-[11px] font-semibold opacity-60">Add a placement for</span>
              {VEDIC_PLANETS.map((p) => <Token key={p} size="sm" glyph={pGlyph(p)} title={`Add ${PLANET_NAMES[p]}`} label={p} active={rows.some((r) => r.subject === p)} onClick={() => setRows((rs) => [...rs, emptyRow(p, uid())])} />)}
              <button type="button" onClick={() => setRows((rs) => [...rs, emptyRow(`C${[1, 10, 7, 4, 2, 3, 5, 6, 8, 9, 11, 12].find((h) => !rs.some((r) => r.subject === `C${h}`)) ?? 1}` as Subject, uid())])}
                className="ml-1 inline-flex h-7 items-center gap-1 rounded-full border border-[var(--st-line)] px-2.5 text-[11.5px] font-semibold hover:bg-[var(--st-head)]"><Plus className="h-3 w-3" aria-hidden /> Cusp</button>
              {rows.length > 0 && <button type="button" onClick={() => setRows(() => [])} className="ml-auto px-2 text-[11px] font-semibold underline opacity-55 hover:opacity-100">Clear placements</button>}
            </div>
          </section>
          </>)}
        </Pane>

        {/* Search + results */}
        <div className="space-y-2.5 lg:sticky lg:top-0">
          <Pane title="Saved conditions" bodyClass="p-3 space-y-2 text-[12.5px]">
            <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); saveCurrent(); }}>
              <input value={saveName} onChange={(e) => setSaveName(e.target.value)} maxLength={60} aria-label="Name for this search" placeholder="Name this search"
                className="h-8 min-w-0 flex-1 rounded-md border border-[var(--st-line)] bg-[var(--st-pane)] px-2 text-[12.5px] text-[var(--st-ink)]" />
              <button type="submit" disabled={nothing} className="inline-flex h-8 items-center gap-1 rounded-md bg-[var(--st-ink)] px-3 text-[12px] font-semibold text-[var(--st-pane)] disabled:opacity-35"><Bookmark className="h-3.5 w-3.5" aria-hidden /> Save</button>
            </form>
            {mineStatus !== "ready" && <p className="text-[11px] opacity-60">Sign in with Google to keep searches. They stay private to your account.</p>}
            {mineStatus === "ready" && mine.length === 0 && <p className="text-[11px] opacity-60">Nothing saved yet. Only you can see what you save here.</p>}
            {mine.length > 0 && (
              <ul className="max-h-[200px] space-y-1 overflow-y-auto">
                {mine.map((m) => (
                  <li key={m.id} className="flex items-center gap-1 rounded-md border border-[var(--st-line)] pl-2">
                    <button type="button" onClick={() => loadSaved(m)} className="min-w-0 flex-1 py-1.5 text-left" title="Load this search">
                      <b className="block truncate text-[12.5px]">{m.name}</b>
                      <span className="block truncate text-[10.5px] opacity-55">{m.mode === "words" ? m.text : "Built with pickers"}</span>
                    </button>
                    <button type="button" onClick={() => setMine((l) => l.filter((x) => x.id !== m.id))} aria-label={`Delete ${m.name}`} className="rounded-md p-1.5 opacity-50 hover:bg-[var(--st-accent)]/10 hover:text-[var(--st-accent)] hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </Pane>
          <Pane title="Search" bodyClass="p-3 space-y-3 text-[12.5px]">
            <div>
              <Label>Start</Label>
              <div className="flex items-center gap-1.5">
                <input type="datetime-local" aria-label="Search from" value={saved.start} onChange={(e) => patch({ start: e.target.value })} className="h-8 min-w-0 flex-1 rounded-md border border-[var(--st-line)] bg-[var(--st-pane)] px-2 text-[12.5px] text-[var(--st-ink)]" />
                <button type="button" onClick={() => patch({ start: "" })} className={cn("h-8 rounded-md border px-2.5 text-[12px] font-semibold", !saved.start ? "border-[var(--st-ink)] bg-[var(--st-ink)] text-[var(--st-pane)]" : "border-[var(--st-line)] hover:bg-[var(--st-head)]")}>Now</button>
              </div>
              <p className="mt-1 text-[11px] opacity-60">{saved.start ? "Local time at the place below." : "Searching from this moment. Pick a date to start elsewhere."}</p>
            </div>
            <div><Label>Look ahead</Label><Chips label="Look ahead" size="sm" value={saved.span} onChange={(v) => patch({ span: v })} options={SPANS.map((y) => ({ v: y, label: `${y} yr` }))} /></div>
            <div>
              <Label>Place</Label>
              <CityPicker value={cityLabel(city)} onChange={setCity} className="!h-8 !rounded-md !border-[var(--st-line)] !bg-[var(--st-pane)] !py-0 !text-[12.5px] !text-[var(--st-ink)]" />
              {birthCity && (Math.abs(birthCity.lat - city.lat) > 1e-3 || Math.abs(birthCity.lon - city.lon) > 1e-3) && (
                <button type="button" onClick={() => setCity(birthCity)} className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--st-accent)] hover:underline"><MapPin className="h-3 w-3" aria-hidden /> Use the open chart's place ({birthCity.name})</button>
              )}
              <p className="mt-1 text-[11px] opacity-55">{usesHouses ? "The Lagna, lords and houses depend on the place." : "Planet-only conditions happen at the same instant everywhere; the place sets the clock and the chart's houses."}</p>
            </div>
            <div><Label>Ayanamsa</Label><Chips label="Ayanamsa" size="sm" value={settings.ayanamsa} onChange={(v) => patch({ settings: { ...settings, ayanamsa: v } })} options={AYANS.map((a) => ({ v: a, label: a === "kp" ? "KP" : a === "raman" ? "Raman" : AYANAMSA_LABELS[a].split(" ")[0] }))} /></div>
            <div><Label>Houses (for bhava & cusps)</Label><Chips label="Houses" size="sm" value={settings.houses} onChange={(v) => patch({ settings: { ...settings, houses: v } })} options={HOUSES.map((h) => ({ v: h, label: HOUSE_LABELS[h].split(" ")[0] }))} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Nodes</Label><Chips label="Rahu / Ketu" size="sm" value={settings.node} onChange={(v) => patch({ settings: { ...settings, node: v } })} options={[{ v: "mean", label: "Mean" }, { v: "true", label: "True" }]} /></div>
              <div><Label>Results</Label><Chips label="Results per search" size="sm" value={saved.limit} onChange={(v) => patch({ limit: v })} options={LIMITS.map((n) => ({ v: n, label: n }))} /></div>
            </div>

            {plan.errors.length > 0 && !nothing && (
              <div role="alert" className="rounded-md bg-[var(--st-accent)]/10 p-2 text-[11.5px] text-[var(--st-accent)]">
                <p className="flex items-center gap-1 font-bold"><AlertTriangle className="h-3.5 w-3.5" aria-hidden /> {plan.ok ? "Note" : "Can't search yet"}</p>
                <ul className="mt-0.5 list-disc pl-4">{plan.errors.slice(0, 3).map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            )}
            {!running ? (
              <button type="button" onClick={calculate} disabled={!plan.ok}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--st-accent)] py-2.5 text-[13.5px] font-bold text-white shadow-[0_6px_18px_-8px_var(--st-accent)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
                <Search className="h-4 w-4" aria-hidden /> Find the moments
              </button>
            ) : (
              <div aria-live="polite">
                <div className="flex items-center gap-2 text-[12px]"><Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--st-accent)]" aria-hidden /> Searching… {frontier !== null && <span className="tabular-nums opacity-65">{fmtDay(frontier, city.tz)}</span>}
                  <button type="button" onClick={cancel} className="ml-auto inline-flex items-center gap-1 rounded-md border border-[var(--st-line)] px-2 py-0.5 text-[11.5px] font-semibold hover:bg-[var(--st-head)]"><Square className="h-3 w-3" aria-hidden /> Stop</button></div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--st-head)]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Search progress">
                  <div className="h-full rounded-full bg-[var(--st-accent)] transition-[width] duration-200" style={{ width: `${Math.max(2, Math.min(100, progress * 100))}%` }} />
                </div>
              </div>
            )}
            {error && <p role="alert" className="text-[11.5px] text-[var(--st-accent)]">{error}</p>}
          </Pane>

          <Pane title={result ? (result.windows.length ? `${result.windows.length} ${result.windows.length === 1 ? "moment" : "moments"} found` : "Not found in this period") : "Found moments"} bodyClass="p-2.5 text-[12px]">
            {!result && (
              <div className="flex items-start gap-2 py-2 opacity-70"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--st-accent)]" aria-hidden />
                <p className="text-[11.5px] leading-relaxed">Build the combination on the left, then press <b>Find the moments</b>. Each window is timed to the second; pick one to see its D1 and D9 with every condition ticked.</p></div>
            )}
            {result && (
              <>
                {result.windows.length > 0 && <Timeline from={result.query.startMs} to={Math.max(result.searchedUntil, result.windows[result.windows.length - 1].end)} windows={result.windows} selected={selected} onPick={pick} tz={tz} />}
                {result.windows.length === 0 && result.stoppedBy === "end" && saved.span < SPANS[SPANS.length - 1] && (
                  <div className="mb-1.5 flex flex-wrap items-center gap-1"><span className="text-[11px] opacity-60">Look further:</span>
                    {SPANS.filter((y) => y > saved.span).map((y) => <button key={y} type="button" onClick={() => { patch({ span: y }); const s0 = result.query.startMs; run(s0, s0 + y * YEAR_MS, false); }} className="rounded-full border border-[var(--st-line)] px-2.5 py-0.5 text-[11.5px] font-semibold hover:bg-[var(--st-head)]">{y} yr</button>)}
                  </div>
                )}
                {result.windows.length === 0 && (
                  <p className="text-[11.5px] leading-relaxed">{result.stoppedBy === "budget"
                    ? <>The search paused at {fmtMoment(result.searchedUntil, tz)} without a match. Press “Find more” to continue.</>
                    : <>This combination does not occur between {fmtDay(result.query.startMs, tz)} and {fmtDay(result.query.endMs, tz)}. It may be rarer than this period: try a longer look-ahead, or loosen one condition.</>}</p>
                )}
                <ol className="max-h-[360px] space-y-1 overflow-y-auto pr-0.5">
                  {result.windows.map((w, i) => (
                    <li key={`${w.start}-${i}`}>
                      <button type="button" onClick={() => pick(i)} aria-pressed={selected === i}
                        className={cn("flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left transition", selected === i ? "border-[var(--st-accent)] bg-[var(--st-accent)]/10" : "border-transparent hover:border-[var(--st-line)] hover:bg-[var(--st-head)]/60")}>
                        <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold", selected === i ? "bg-[var(--st-accent)] text-white" : "bg-[var(--st-head)]")}>{i + 1}</span>
                        <span className="min-w-0 flex-1 tabular-nums">
                          <span className="block font-semibold">{fmtDay(w.start, tz)} <span className="font-normal opacity-70">{fmtClock(w.start, tz)}</span>{w.clipStart && <em className="ml-1 text-[10px] opacity-60">already on</em>}</span>
                          <span className="block text-[11px] opacity-60">until {fmtDay(w.end, tz) === fmtDay(w.start, tz) ? "" : `${fmtDay(w.end, tz)} `}{fmtClock(w.end, tz)}{w.clipEnd && " (continues)"}</span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-[10.5px] font-semibold text-[var(--st-accent)]"><Clock className="h-3 w-3" aria-hidden />{fmtDuration(w.end - w.start + 1000)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
                {result.stoppedBy !== "end" && !running && <button type="button" onClick={findMore} className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-md border border-[var(--st-line)] py-1.5 text-[12px] font-semibold hover:bg-[var(--st-head)]"><Plus className="h-3.5 w-3.5" aria-hidden /> Find more</button>}
                <p className="mt-2 text-[10.5px] leading-relaxed opacity-55">
                  Times in {result.city.name} ({tz}). {result.stoppedBy === "end" ? `Searched the whole period to ${fmtDay(result.query.endMs, tz)}.` : `Searched up to ${fmtDay(result.searchedUntil, tz)}.`} ΔT makes Lagna timings centuries ahead uncertain by minutes.
                </p>
              </>
            )}
          </Pane>
        </div>
      </div>
      {sel && result && <div ref={castRef} className="scroll-mt-2"><CastPane key={`${sel.start}`} parts={result.query.parts} w={sel} city={result.city} settings={result.query.settings} prefs={prefs} /></div>}
      <p className="px-1 text-[10.5px] leading-relaxed opacity-55">Impossible combinations are caught before searching — Rahu and Ketu always 7th from each other, Mercury and Venus close to the Sun, a sign and navamsha that never share a degree. Relationships count signs (whole-sign), and a single planet ruling two of the chosen houses counts as related to itself. The finder lists moments; it does not judge what they mean.</p>
    </div>
  );
}
