import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { ChakraIcon } from "@/components/studio/ChakraIcon";
import { BrandWatermark } from "@/components/BrandWatermark";
import { useLocation, useNavigate } from "react-router-dom";
import { RotateCcw, X } from "lucide-react";
import { decodeBirth } from "@/lib/astro/time";
import { askUrl, type AskTarget } from "@/lib/ask";
import { SIGNS, SIGN_GLYPHS, norm360, signOf, degInSign } from "@/lib/astro/constants";
import { cn } from "@/lib/utils";

export type ChartStyle = "north" | "south" | "east" | "west" | "wheel";
export const CHART_STYLES: { id: ChartStyle; label: string }[] = [
  { id: "north", label: "North Indian" },
  { id: "south", label: "South Indian" },
  { id: "east", label: "East Indian" },
  { id: "west", label: "West Indian" },
  { id: "wheel", label: "Circular wheel" },
];

export interface ChartBody { id: string; label: string; lon: number; retro?: boolean }

export interface ChartViewProps {
  bodies: ChartBody[];
  /** Sign treated as the 1st house (Lagna, or Moon sign for Chandra Lagna). */
  ascSign: number;
  /** Exact ascendant longitude; null hides the Ascendant marker. */
  ascLon?: number | null;
  /** House cusps for the wheel; null draws whole-sign houses or none. */
  cusps?: number[] | null;
  style: ChartStyle;
  dark?: boolean;
  firstLabel?: string; // "Lagna" | "Chandra Lagna"
  centerTitle?: string;
  aspects?: { a: number; b: number; tone: string }[];
  className?: string;
  /** Small-chart mode: larger planet and sign type so the chart stays legible at ~1/2 size. */
  compact?: boolean;
  /** Disable click-to-rotate (e.g. decorative charts). */
  static?: boolean;
  /**
   * Chart name ("D1", "D9", "Chalit"…) to enable Ask-the-AI: double-click / double-tap a
   * house or planet, or switch on Ask mode. Needs birth details in the page URL.
   */
  ask?: string;
}

/** Chart interactions: single click rotates; double click (or Ask mode) asks the AI. */
interface Interact {
  aiMode: boolean;
  canAsk: boolean;
  click: (sign: number, e: MouseEvent) => void;
  dbl: (sign: number) => void;
  key: (sign: number) => void;
  body: (id: string, e: MouseEvent, double: boolean) => void;
}
/** Internal props: the sign currently shown as house 1, and the interaction handlers. */
interface Inner { view: number; ix?: Interact }

/**
 * Optional surroundings set by a host program (Jyotish Studio): chart line colour, a tiny
 * brand emblem in the centre for screenshots, and an inline Ask handler that replaces the
 * jump to the /ask page.
 */
export interface ChartEnvValue {
  line?: string;
  logo?: boolean;
  /** Faint brand emblem behind every chart (sized to the chart). */
  watermark?: boolean;
  onAsk?: (a: { chart: string; target: AskTarget; ascSign: number; bodies: ChartBody[]; firstLabel?: string }) => void;
  /** Text colour of the host window (window colours or a theme). */
  ink?: string;
  /** Background of the host window; charts fill with it. */
  paper?: string;
  /** Host theme is dark. */
  dark?: boolean;
  /** Show each planet's degree within its sign under its label (default on). */
  degrees?: boolean;
}

/** Relative luminance 0..1 of "#RRGGBB" (other formats count as light). */
export function luma(hex?: string): number {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return 1;
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}
const isDarkEnv = (env: ChartEnvValue) => (env.paper ? luma(env.paper) < 0.35 : !!env.dark);
/** Default: every chart on the site carries the Astro Prophecies emblem in the centre and as a faint watermark. */
export const ChartEnv = createContext<ChartEnvValue>({ logo: true, watermark: true });

const EMBLEM = "/brand/core-96.webp";
/** Small centred brand emblem (about 7% of the chart). */
function Emblem({ x, y, size = 28 }: { x: number; y: number; size?: number }) {
  const { logo, paper } = useContext(ChartEnv);
  if (!logo) return null;
  return (
    <g pointerEvents="none" aria-hidden>
      <circle cx={x} cy={y} r={size / 2 + 2} fill={paper ?? "#FFFDF8"} />
      <image href={EMBLEM} x={x - size / 2} y={y - size / 2} width={size} height={size} />
    </g>
  );
}

export const LIGHT_TONES: Record<string, string> = {
  Su: "#B4430F", Mo: "#2A1D5C", Ma: "#B42318", Me: "#17703A", Ju: "#9A6510", Ve: "#B0156E",
  Sa: "#24407E", Ra: "#5B4B6B", Ke: "#7A5A1E", Ur: "#1F7A74", Ne: "#2F5E9E", Pl: "#6B2D5C",
  Asc: "#B0156E", Fo: "#9A6510", Sp: "#9A6510",
};

function useColors(dark?: boolean) {
  const env = useContext(ChartEnv);
  const line = env.line ?? "#C9A24B";
  const ink = env.ink;
  if (dark || isDarkEnv(env)) {
    const text = ink ?? "#FFF9EF";
    return { line, fill: env.paper ?? "transparent", text, muted: `color-mix(in srgb, ${text} 55%, transparent)`, accent: "#F2C14E", tone: () => text, hl: "rgba(201,162,75,0.16)" };
  }
  return ink
    ? { line, fill: env.paper ?? "#FFFDF8", text: ink, muted: `color-mix(in srgb, ${ink} 55%, transparent)`, accent: "#C8361D", tone: () => ink, hl: "rgba(242,107,29,0.09)" }
    : { line, fill: env.paper ?? "#FFFDF8", text: "#5A1420", muted: "rgba(90,20,32,0.5)", accent: "#C8361D", tone: (id: string) => LIGHT_TONES[id] ?? "#5A1420", hl: "rgba(242,107,29,0.09)" };
}

/** Short marker for the first house: "Asc" for Lagna; "Moon Asc" when the Moon stands in for it (Chandra Lagna, birth time unknown). */
function ascMark(firstLabel?: string) {
  if (!firstLabel || firstLabel === "Lagna" || firstLabel === "Asc" || firstLabel === "Ascendant") return "Asc";
  if (firstLabel === "Chandra Lagna") return "Moon Asc";
  return firstLabel;
}

/** Props that make an SVG group act as a button: rotate on click, ask the AI on double click. */
function pickable(sign: number, ix?: Interact) {
  if (!ix) return {};
  return {
    role: "button", tabIndex: 0, className: "group cursor-pointer outline-none",
    "aria-label": ix.aiMode ? `Ask the AI about the house holding ${SIGNS[sign]}` : `Show ${SIGNS[sign]} (${sign + 1}) as the first house${ix.canAsk ? ". Double-click to ask the AI about this house" : ""}`,
    onClick: (e: MouseEvent) => ix.click(sign, e),
    onDoubleClick: () => ix.dbl(sign),
    onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ix.key(sign); } },
  } as const;
}
/** Planet labels: in Ask mode a tap, otherwise a double tap, asks about that planet. */
function bodyHandlers(id: string, ix?: Interact) {
  if (!ix?.canAsk || id === "Asc") return {};
  return {
    onClick: (e: MouseEvent) => ix.body(id, e, false),
    onDoubleClick: (e: MouseEvent) => ix.body(id, e, true),
    style: { cursor: "pointer" },
  };
}
const HOVER = "transition-[fill] duration-150 group-hover:fill-[rgba(242,107,29,0.14)] group-focus-visible:fill-[rgba(242,107,29,0.22)]";

function bodiesBySign(bodies: ChartBody[]) {
  const m: ChartBody[][] = Array.from({ length: 12 }, () => []);
  bodies.forEach((b) => m[signOf(b.lon)].push(b));
  m.forEach((list) => list.sort((a, b) => degInSign(a.lon) - degInSign(b.lon)));
  return m;
}

function describe(bodies: ChartBody[], ascSign: number, firstLabel: string) {
  const parts = bodies.map((b) => `${b.label} in ${SIGNS[signOf(b.lon)]} ${Math.floor(degInSign(b.lon))}°${b.retro ? " retrograde" : ""}`);
  return `${firstLabel} ${SIGNS[ascSign]}. ${parts.join("; ")}.`;
}

/** Stacked planet labels around a point. */
function PlanetStack({ list, x, y, perRow: perRowIn, colors, size: sizeIn = 15, ix, box }: { list: ChartBody[]; x: number; y: number; perRow: number; colors: ReturnType<typeof useColors>; size?: number; ix?: Interact;
  /** Space available in the house (chart units). When set, the row count and type size shrink so every planet fits inside. */
  box?: { w: number; h: number } }) {
  const degPref = useContext(ChartEnv).degrees !== false;
  let perRow = perRowIn, size = sizeIn, showDeg = degPref;
  if (box && list.length) {
    const fitFor = (lhK: number, slot: number) => {
      let best = { per: perRowIn, size: 0 };
      for (let per = 1; per <= list.length; per++) {
        const rowsN = Math.ceil(list.length / per);
        const fit = Math.min(sizeIn, box.w / (per * slot), (box.h - 2) / (rowsN * lhK));
        if (fit > best.size + 0.01) best = { per, size: fit };
      }
      return best;
    };
    let best = fitFor(degPref ? 1.6 : 1.3, degPref ? 2.05 : 1.6);
    // Crowded house (e.g. D2 Hora, where every planet sits in Cancer or Leo): drop the degree line
    // so the planet names stay readable; the degree stays in the hover tooltip and the planet table.
    if (degPref && best.size < sizeIn * 0.72) { const alt = fitFor(1.3, 1.6); if (alt.size > best.size * 1.12) { best = alt; showDeg = false; } }
    perRow = best.per; size = Math.max(8, best.size);
  }
  const rows: ChartBody[][] = [];
  for (let i = 0; i < list.length; i += perRow) rows.push(list.slice(i, i + perRow));
  const ds = size * 0.56;
  const lh = showDeg ? size + ds + 1 : size + 4;
  const top = y - ((rows.length - 1) * lh) / 2;
  return (
    <g>
      {rows.map((row, ri) => {
        const w = size * (box ? (showDeg ? 2.05 : 1.6) : 2.3);
        const left = x - ((row.length - 1) * w) / 2;
        return row.map((b, i) => {
          const ty = top + ri * lh - (showDeg ? ds / 2 : 0);
          return (
            <g key={b.id} {...bodyHandlers(b.id, ix)}
              className={ix?.aiMode && b.id !== "Asc" ? "transition-[filter] hover:[filter:drop-shadow(0_0_4px_rgba(242,193,78,0.95))]" : undefined}>
              <text x={left + i * w} y={ty} textAnchor="middle" dominantBaseline="central"
                fill={colors.tone(b.id)} fontSize={size} fontWeight={600} fontFamily="'Source Sans 3', sans-serif">
                {!showDeg && <title>{`${b.label} ${Math.floor(degInSign(b.lon))}°${String(Math.floor((degInSign(b.lon) % 1) * 60)).padStart(2, "0")}′`}</title>}{b.label}{b.retro ? <tspan fontSize={size * 0.62} dy={-size * 0.35}>R</tspan> : null}
              </text>
              {showDeg && (
                <text x={left + i * w} y={ty + size * 0.5 + ds * 0.55} textAnchor="middle" dominantBaseline="central"
                  fill={colors.tone(b.id)} opacity={0.72} fontSize={ds} fontWeight={500} fontFamily="'Source Sans 3', sans-serif" style={{ fontVariantNumeric: "tabular-nums" }}>
                  {Math.floor(degInSign(b.lon))}°{String(Math.floor((degInSign(b.lon) % 1) * 60)).padStart(2, "0")}′
                </text>
              )}
            </g>
          );
        });
      })}
    </g>
  );
}

// ---------- North Indian (houses fixed, signs move) ----------
const S = 400;
const P = { TL: [0, 0], TR: [S, 0], BR: [S, S], BL: [0, S], T: [S / 2, 0], R: [S, S / 2], B: [S / 2, S], L: [0, S / 2], C: [S / 2, S / 2], P1: [S / 4, S / 4], P2: [(3 * S) / 4, S / 4], P3: [(3 * S) / 4, (3 * S) / 4], P4: [S / 4, (3 * S) / 4] } as const;
type PK = keyof typeof P;
const NORTH_HOUSES: { pts: PK[]; inner: PK; perRow: number }[] = [
  { pts: ["T", "P2", "C", "P1"], inner: "C", perRow: 3 },
  { pts: ["TL", "T", "P1"], inner: "P1", perRow: 3 },
  { pts: ["TL", "P1", "L"], inner: "P1", perRow: 1 },
  { pts: ["L", "P1", "C", "P4"], inner: "C", perRow: 3 },
  { pts: ["L", "P4", "BL"], inner: "P4", perRow: 1 },
  { pts: ["BL", "P4", "B"], inner: "P4", perRow: 3 },
  { pts: ["B", "P4", "C", "P3"], inner: "C", perRow: 3 },
  { pts: ["B", "P3", "BR"], inner: "P3", perRow: 3 },
  { pts: ["BR", "P3", "R"], inner: "P3", perRow: 1 },
  { pts: ["R", "P3", "C", "P2"], inner: "C", perRow: 3 },
  { pts: ["R", "P2", "TR"], inner: "P2", perRow: 1 },
  { pts: ["TR", "P2", "T"], inner: "P2", perRow: 3 },
];

function NorthIndian({ bodies, ascSign, dark, firstLabel, variant, compact, view, ix: act }: ChartViewProps & Inner & { variant: "north" | "west" }) {
  const colors = useColors(dark);
  const z = compact ? 1.9 : 1;
  const bySign = bodiesBySign(bodies);
  return (
    <svg viewBox={`-6 -6 ${S + 12} ${S + 12}`} className="h-full w-full" role="img" aria-label={`${variant === "north" ? "North" : "West"} Indian chart. ${describe(bodies, ascSign, firstLabel ?? "Lagna")}`}>
      <rect x={0} y={0} width={S} height={S} fill={colors.fill} stroke={colors.line} strokeWidth={2} />
      {variant === "west" && <rect x={-4} y={-4} width={S + 8} height={S + 8} fill="none" stroke={colors.line} strokeWidth={0.8} />}
      {NORTH_HOUSES.map((h, i) => {
        const pts = h.pts.map((k) => P[k]);
        const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
        const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        const [ix, iy] = P[h.inner];
        const sign = (view + i) % 12;
        const isAsc = sign === ascSign;
        const k = i === 0 ? 0.62 : h.pts.length === 4 ? 0.62 : 0.6;
        const nx = cx + (ix - cx) * k, ny = cy + (iy - cy) * k;
        const ax = cx + (ix - cx) * 0.36, ay = cy + (iy - cy) * 0.36;
        // Planet block: kept clear of the house number / Asc mark (near the inner point) and of the outer edge.
        const kendra = h.pts.length === 4;
        const pull = kendra ? (isAsc ? 0.18 : 0.12) : 0.06;
        const stack = {
          x: cx - (ix - cx) * pull, y: cy - (iy - cy) * pull,
          box: kendra ? (isAsc ? { w: 104, h: 84 } : { w: 104, h: 96 }) : h.perRow === 1 ? { w: 48, h: 120 } : { w: 120, h: 48 },
        };
        return (
          <g key={i} {...pickable(sign, act)}>
            <polygon points={pts.map((p) => p.join(",")).join(" ")} fill={i === 0 ? colors.hl : "transparent"} stroke={colors.line} strokeWidth={1.4} className={act ? HOVER : undefined} />
            <text x={nx} y={ny} textAnchor="middle" dominantBaseline="central" fill={isAsc ? colors.accent : colors.muted} fontWeight={isAsc ? 700 : 500} fontSize={14 * z} fontFamily="'Source Sans 3', sans-serif">{sign + 1}</text>
            {isAsc && <text x={ax} y={ay} textAnchor="middle" dominantBaseline="central" fill={colors.accent} fontSize={(h.pts.length === 4 ? 11 : 9.5) * (compact ? 1.7 : 1)} fontWeight={700} letterSpacing={1} fontFamily="'Source Sans 3', sans-serif">{ascMark(firstLabel)}</text>}
            <PlanetStack list={bySign[sign]} x={stack.x} y={stack.y} perRow={compact ? Math.min(2, h.perRow) : h.perRow} colors={colors} size={15 * (compact ? 2.1 : 1)} ix={act} box={stack.box} />
          </g>
        );
      })}
      <Emblem x={S / 2} y={S / 2} size={compact ? 34 : 26} />
    </svg>
  );
}

/** North-Indian grid with one number per house (e.g. Ashtakavarga bindus). values are indexed by sign 0-11. */
export function NorthValueChart({ ascSign, values, good = 4, label }: { ascSign: number; values: number[]; good?: number; label: string }) {
  const colors = useColors(false);
  return (
    <svg viewBox={`-4 -4 ${S + 8} ${S + 8}`} className="h-full w-full" role="img" aria-label={`${label}. ${values.map((v, s) => `${SIGNS[s]} ${v}`).join(", ")}`}>
      <rect x={0} y={0} width={S} height={S} fill={colors.fill} stroke={colors.line} strokeWidth={2} />
      {NORTH_HOUSES.map((h, i) => {
        const pts = h.pts.map((k) => P[k]);
        const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
        const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        const [ix, iy] = P[h.inner];
        const sign = (ascSign + i) % 12;
        const v = values[sign];
        const nx = cx + (ix - cx) * 0.62, ny = cy + (iy - cy) * 0.62;
        const px = cx - (ix - cx) * 0.1, py = cy - (iy - cy) * 0.1;
        return (
          <g key={i}>
            <polygon points={pts.map((p) => p.join(",")).join(" ")} fill={i === 0 ? colors.hl : "transparent"} stroke={colors.line} strokeWidth={1.4} />
            <text x={nx} y={ny} textAnchor="middle" dominantBaseline="central" fill={colors.muted} fontSize={13} fontFamily="'Source Sans 3', sans-serif">{sign + 1}</text>
            <text x={px} y={py} textAnchor="middle" dominantBaseline="central" fill={v >= good ? "#17703A" : "#B42318"} fontSize={h.pts.length === 4 ? 34 : 28} fontWeight={700} fontFamily="'Cormorant Garamond', serif">{v}</text>
          </g>
        );
      })}
      <Emblem x={S / 2} y={S / 2} size={34} />
    </svg>
  );
}

// ---------- South Indian (signs fixed) ----------
const SOUTH_CELLS: [number, number][] = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];

function SouthIndian({ bodies, ascSign, dark, firstLabel, centerTitle, compact, view, ix }: ChartViewProps & Inner) {
  const colors = useColors(dark);
  const z = compact ? 1.95 : 1;
  const bySign = bodiesBySign(bodies);
  const c = S / 4;
  return (
    <svg viewBox={`-6 -6 ${S + 12} ${S + 12}`} className="h-full w-full" role="img" aria-label={`South Indian chart. ${describe(bodies, ascSign, firstLabel ?? "Lagna")}`}>
      <rect x={0} y={0} width={S} height={S} fill={colors.fill} stroke={colors.line} strokeWidth={2} />
      {SOUTH_CELLS.map(([col, row], sign) => {
        const x = col * c, y = row * c;
        const isAsc = sign === ascSign;
        const isFirst = sign === view;
        return (
          <g key={sign} {...pickable(sign, ix)}>
            <rect x={x} y={y} width={c} height={c} fill={isFirst ? colors.hl : "transparent"} stroke={colors.line} strokeWidth={1.4} className={ix ? HOVER : undefined} />
            {isFirst && <line x1={x} y1={y + 22} x2={x + 22} y2={y} stroke={colors.accent} strokeWidth={1.6} />}
            <text x={x + c - 6} y={y + 14 * z} textAnchor="end" fill={isAsc ? colors.accent : colors.muted} fontWeight={isAsc ? 700 : 500} fontSize={12 * z} fontFamily="'Source Sans 3', sans-serif">{sign + 1}</text>
            {isAsc && <text x={x + 6} y={y + c - 8} fill={colors.accent} fontSize={9.5 * z} fontWeight={700} letterSpacing={1} fontFamily="'Source Sans 3', sans-serif">{ascMark(firstLabel)}</text>}
            {(() => {
              // Clear of the sign number (top) and, in the Lagna sign, of the "Asc" mark (bottom-left).
              const top = y + 14 * z + 4, bottom = y + c - (isAsc ? 10 + 9.5 * z : 4);
              return <PlanetStack list={bySign[sign]} x={x + c / 2} y={(top + bottom) / 2} perRow={2} colors={colors} size={14 * z} ix={ix} box={{ w: c - 8, h: bottom - top }} />;
            })()}
          </g>
        );
      })}
      <text x={S / 2} y={S / 2 - (compact ? -10 : 8)} textAnchor="middle" fill={colors.text} fontSize={22 * (compact ? 1.5 : 1)} fontFamily="'Cormorant Garamond', serif" fontWeight={600}>{centerTitle ?? "Rasi"}</text>
      {!compact && <text x={S / 2} y={S / 2 + 16} textAnchor="middle" fill={colors.muted} fontSize={11} letterSpacing={2} fontFamily="'Source Sans 3', sans-serif">{view === ascSign ? `${(firstLabel ?? "Lagna").toUpperCase()} · ${SIGNS[ascSign].toUpperCase()}` : `1ST HOUSE · ${SIGNS[view].toUpperCase()}`}</text>}
      <Emblem x={S / 2} y={S / 2 + (compact ? 50 : 52)} size={compact ? 40 : 30} />
    </svg>
  );
}

// ---------- East Indian (signs fixed, corners split) ----------
function EastIndian({ bodies, ascSign, dark, firstLabel, centerTitle, compact, view, ix }: ChartViewProps & Inner) {
  const colors = useColors(dark);
  const z = compact ? 1.8 : 1;
  const bySign = bodiesBySign(bodies);
  const c = S / 3;
  // polygons for each sign (Aries top-centre, counter-clockwise)
  const polys: { pts: number[][]; at: [number, number]; per: number }[] = [
    { pts: [[c, 0], [2 * c, 0], [2 * c, c], [c, c]], at: [1.5 * c, 0.55 * c], per: 3 }, // Ar
    { pts: [[0, 0], [c, 0], [c, c]], at: [0.68 * c, 0.3 * c], per: 2 }, // Ta
    { pts: [[0, 0], [c, c], [0, c]], at: [0.3 * c, 0.7 * c], per: 1 }, // Ge
    { pts: [[0, c], [c, c], [c, 2 * c], [0, 2 * c]], at: [0.5 * c, 1.55 * c], per: 3 }, // Cn
    { pts: [[0, 2 * c], [c, 2 * c], [0, S]], at: [0.3 * c, 2.3 * c], per: 1 }, // Le
    { pts: [[c, 2 * c], [c, S], [0, S]], at: [0.68 * c, 2.7 * c], per: 2 }, // Vi
    { pts: [[c, 2 * c], [2 * c, 2 * c], [2 * c, S], [c, S]], at: [1.5 * c, 2.55 * c], per: 3 }, // Li
    { pts: [[2 * c, 2 * c], [S, S], [2 * c, S]], at: [2.32 * c, 2.7 * c], per: 2 }, // Sc
    { pts: [[2 * c, 2 * c], [S, 2 * c], [S, S]], at: [2.7 * c, 2.3 * c], per: 1 }, // Sg
    { pts: [[2 * c, c], [S, c], [S, 2 * c], [2 * c, 2 * c]], at: [2.5 * c, 1.55 * c], per: 3 }, // Cp
    { pts: [[2 * c, c], [S, 0], [S, c]], at: [2.7 * c, 0.7 * c], per: 1 }, // Aq
    { pts: [[2 * c, 0], [S, 0], [2 * c, c]], at: [2.32 * c, 0.3 * c], per: 2 }, // Pi
  ];
  return (
    <svg viewBox={`-6 -6 ${S + 12} ${S + 12}`} className="h-full w-full" role="img" aria-label={`East Indian chart. ${describe(bodies, ascSign, firstLabel ?? "Lagna")}`}>
      <rect x={0} y={0} width={S} height={S} fill={colors.fill} stroke={colors.line} strokeWidth={2} />
      {polys.map((p, sign) => {
        const isAsc = sign === ascSign;
        const cx = p.pts.reduce((a, q) => a + q[0], 0) / p.pts.length;
        const cy = p.pts.reduce((a, q) => a + q[1], 0) / p.pts.length;
        return (
          <g key={sign} {...pickable(sign, ix)}>
            <polygon points={p.pts.map((q) => q.join(",")).join(" ")} fill={sign === view ? colors.hl : "transparent"} stroke={colors.line} strokeWidth={1.4} className={ix ? HOVER : undefined} />
            <text x={p.pts.length === 4 ? cx : p.at[0]} y={p.pts.length === 4 ? cy - c * 0.32 : p.at[1] + (p.at[1] < cy ? -18 * z : 18 * z)} textAnchor="middle" fill={isAsc ? colors.accent : colors.muted} fontSize={12 * z} fontWeight={isAsc ? 700 : 500} fontFamily="'Source Sans 3', sans-serif">
              {sign + 1}{isAsc ? ` · ${ascMark(firstLabel)}` : ""}
            </text>
            <PlanetStack list={bySign[sign]} x={p.at[0]} y={p.pts.length === 4 ? p.at[1] : p.at[1] + (p.at[1] < cy ? 5 * z : -5 * z)} perRow={p.per} colors={colors} size={14 * z} ix={ix}
              box={p.pts.length === 4 ? { w: c - 12, h: c * 0.6 } : p.per === 1 ? { w: c * 0.34, h: c * 0.55 } : { w: c * 0.55, h: c * 0.34 }} />
          </g>
        );
      })}
      <text x={S / 2} y={S / 2 + 6} textAnchor="middle" fill={colors.text} fontSize={20 * z} fontFamily="'Cormorant Garamond', serif" fontWeight={600}>{centerTitle ?? "Rasi"}</text>
      <Emblem x={S / 2} y={S / 2 - (compact ? 34 : 26)} size={compact ? 32 : 24} />
    </svg>
  );
}

// ---------- Circular wheel ----------
const WHEEL_GLYPH: Record<string, string> = { Su: "☉", Mo: "☽", Ma: "♂", Me: "☿", Ju: "♃", Ve: "♀", Sa: "♄", Ra: "☊", Ke: "☋", Ur: "♅", Ne: "♆", Pl: "♇" };

function Wheel({ bodies, ascSign, ascLon, cusps, dark, aspects, firstLabel, compact, view, ix }: ChartViewProps & Inner) {
  const colors = useColors(dark);
  const env = useContext(ChartEnv);
  const z = compact ? 1.6 : 1;
  const R = 200, rSign = 170, rHouse = 140, rPlanet = 118, rInner = 92;
  // rotate so the ascendant (or the start of the 1st sign) sits on the left
  const rotated = view !== ascSign;
  const ref = rotated ? view * 30 : ascLon ?? ascSign * 30;
  const ang = (lon: number) => ((180 + (lon - ref)) * Math.PI) / 180; // counter-clockwise from left
  const xy = (lon: number, r: number) => [Math.cos(ang(lon)) * r, -Math.sin(ang(lon)) * r] as const;

  // spread bodies to avoid overlap
  const sorted = [...bodies].sort((a, b) => norm360(a.lon - ref) - norm360(b.lon - ref));
  const placed: { b: ChartBody; at: number }[] = [];
  sorted.forEach((b) => {
    let at = norm360(b.lon - ref);
    const prev = placed[placed.length - 1];
    if (prev && at - prev.at < 9 * z) at = prev.at + 9 * z;
    placed.push({ b, at });
  });

  const houseLines = rotated ? Array.from({ length: 12 }, (_, i) => (view + i) * 30) : cusps ?? (ascLon != null ? Array.from({ length: 12 }, (_, i) => (ascSign + i) * 30) : null);
  return (
    <svg viewBox={`${-R - 6} ${-R - 6} ${2 * R + 12} ${2 * R + 12}`} className="h-full w-full" role="img" aria-label={`Circular chart. ${describe(bodies, ascSign, firstLabel ?? "Ascendant")}`}>
      <circle r={R} fill={colors.fill} stroke={colors.line} strokeWidth={2} />
      <circle r={rSign} fill="none" stroke={colors.line} strokeWidth={1.2} />
      <circle r={rHouse} fill="none" stroke={colors.line} strokeWidth={0.8} />
      <circle r={rInner} fill="none" stroke={colors.line} strokeWidth={0.8} />
      {Array.from({ length: 12 }, (_, s) => {
        const [x1, y1] = xy(s * 30, rSign), [x2, y2] = xy(s * 30, R);
        const [gx, gy] = xy(s * 30 + 15, (R + rSign) / 2);
        const a0 = ang(s * 30), a1 = ang(s * 30 + 30);
        const seg = `M ${Math.cos(a0) * rSign} ${-Math.sin(a0) * rSign} L ${Math.cos(a0) * R} ${-Math.sin(a0) * R} A ${R} ${R} 0 0 0 ${Math.cos(a1) * R} ${-Math.sin(a1) * R} L ${Math.cos(a1) * rSign} ${-Math.sin(a1) * rSign} A ${rSign} ${rSign} 0 0 1 ${Math.cos(a0) * rSign} ${-Math.sin(a0) * rSign} Z`;
        return (
          <g key={s} {...pickable(s, ix)}>
            <path d={seg} fill={s === view && rotated ? colors.hl : "transparent"} className={ix ? HOVER : undefined} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colors.line} strokeWidth={1} />
            <text x={gx} y={gy} textAnchor="middle" dominantBaseline="central" fill={s === ascSign ? colors.accent : colors.text} fontSize={17 * z} fontFamily="serif">{SIGN_GLYPHS[s]}{"\uFE0E"}</text>
          </g>
        );
      })}
      {Array.from({ length: 72 }, (_, i) => {
        const [x1, y1] = xy(i * 5, rSign), [x2, y2] = xy(i * 5, rSign - (i % 2 ? 4 : 7));
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={colors.line} strokeWidth={0.6} />;
      })}
      {houseLines?.map((cl, i) => {
        const [x1, y1] = xy(cl, rInner), [x2, y2] = xy(cl, rSign);
        const next = houseLines[(i + 1) % 12];
        const mid = cl + norm360(next - cl) / 2;
        const [hx, hy] = xy(mid, rInner + 10);
        const axis = i === 0 || i === 3 || i === 6 || i === 9;
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={axis && ascLon != null && !rotated ? colors.accent : colors.line} strokeWidth={axis ? 1.6 : 0.7} />
            <text x={hx} y={hy} textAnchor="middle" dominantBaseline="central" fill={colors.muted} fontSize={9} fontFamily="'Source Sans 3', sans-serif">{i + 1}</text>
          </g>
        );
      })}
      {aspects?.map((a, i) => {
        const [x1, y1] = xy(a.a, rInner - 4), [x2, y2] = xy(a.b, rInner - 4);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={a.tone === "hard" ? "#C8361D" : a.tone === "soft" ? "#1E7A5C" : colors.line} strokeWidth={0.9} opacity={0.75} />;
      })}
      {placed.map(({ b, at }) => {
        const [x, y] = xy(at + ref, rPlanet);
        const [tx, ty] = xy(b.lon, rHouse);
        const [tx2, ty2] = xy(b.lon, rHouse - 6);
        return (
          <g key={b.id} {...bodyHandlers(b.id, ix)}>
            <line x1={tx} y1={ty} x2={tx2} y2={ty2} stroke={colors.tone(b.id)} strokeWidth={1.4} />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill={colors.tone(b.id)} fontSize={17 * z} fontFamily="serif">{WHEEL_GLYPH[b.id] ?? b.label}{"\uFE0E"}</text>
            {(!compact || env.degrees !== false) && <text x={x} y={y + 13 * z} textAnchor="middle" fill={colors.muted} fontSize={8.5 * (compact ? 1.5 : 1)} fontFamily="'Source Sans 3', sans-serif">{Math.floor(degInSign(b.lon))}°{b.retro ? "R" : ""}</text>}
          </g>
        );
      })}
      {(() => {
        const at = ascLon ?? (rotated ? ascSign * 30 + 15 : null);
        if (at == null) return null;
        const [x, y] = xy(at, rInner - 16);
        return <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill={colors.accent} fontSize={10 * (compact ? 1.5 : 1)} fontWeight={700} letterSpacing={1} fontFamily="'Source Sans 3', sans-serif">{ascMark(firstLabel)}</text>;
      })()}
      <Emblem x={0} y={0} size={compact ? 34 : 28} />
    </svg>
  );
}

/**
 * Any chart style. Tapping a sign (house) rotates the chart so that sign becomes the 1st house
 * (bhavat bhavam view); the real Lagna keeps its "Asc" marker and a reset button restores it.
 * With `ask`, double-clicking a house or planet (or tapping it in Ask mode) opens the AI page;
 * the single click is delayed briefly so a double click never rotates the chart.
 */
export function ChartView(props: ChartViewProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [prevAsc, setPrevAsc] = useState(props.ascSign);
  if (prevAsc !== props.ascSign) { setPrevAsc(props.ascSign); setPicked(null); }
  const view = picked ?? props.ascSign;
  const rotated = view !== props.ascSign;
  const { search } = useLocation();
  const navigate = useNavigate();
  const env = useContext(ChartEnv);
  const canAsk = !!props.ask && !props.static && !!decodeBirth(search);
  const [aiMode, setAiMode] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const first = useRef<{ sign: number; at: number } | null>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!aiMode) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") setAiMode(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aiMode]);

  const pick = (s: number) => setPicked(s === props.ascSign ? null : s);
  const go = (t: AskTarget) => {
    if (env.onAsk) { setAiMode(false); env.onAsk({ chart: props.ask ?? "D1", target: t, ascSign: props.ascSign, bodies: props.bodies, firstLabel: props.firstLabel }); return; }
    navigate(askUrl(search, props.ask ?? "D1", t, props.ascSign, props.bodies, props.firstLabel));
  };
  const ix: Interact | undefined = props.static ? undefined : {
    aiMode, canAsk,
    click: (s, e) => {
      if (aiMode) return go({ kind: "house", sign: s });
      if (!canAsk) return pick(s);
      if (e.detail > 1) return; // second click of a double click
      first.current = { sign: s, at: Date.now() };
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => pick(s), 320);
    },
    dbl: (s) => {
      if (!canAsk) return;
      window.clearTimeout(timer.current);
      // On North/West charts the house under the pointer may have rotated already; use the first click's sign.
      const f = first.current;
      go({ kind: "house", sign: f && Date.now() - f.at < 900 ? f.sign : s });
    },
    key: (s) => (aiMode ? go({ kind: "house", sign: s }) : pick(s)),
    body: (id, e, double) => {
      if (!canAsk) return;
      if (aiMode || double) {
        e.stopPropagation();
        window.clearTimeout(timer.current);
        go({ kind: "planet", id });
      }
    },
  };
  const inner = { ...props, view, ix };
  return (
    <div className={cn("relative touch-manipulation select-none", props.className ?? "aspect-square w-full", aiMode && "rounded-md ring-2 ring-saffron/80 ring-offset-2 ring-offset-transparent")}>
      {props.style === "north" && <NorthIndian {...inner} variant="north" />}
      {props.style === "west" && <NorthIndian {...inner} variant="west" />}
      {props.style === "south" && <SouthIndian {...inner} />}
      {props.style === "east" && <EastIndian {...inner} />}
      {props.style === "wheel" && <Wheel {...inner} />}
      {env.watermark && <BrandWatermark dark={props.dark || isDarkEnv(env)} size={props.style === "wheel" ? 44 : 58} />}
      {rotated && (
        <button type="button" onClick={() => setPicked(null)} title="Reset to the original chart"
          aria-label={`Reset chart. Currently showing ${SIGNS[view]} (${view + 1}) as the first house`}
          className={cn("absolute right-1 top-1 z-10 inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold shadow-md transition-transform hover:scale-105",
            props.dark ? "border-gold/60 bg-cosmic-deep/95 text-gold-soft" : "border-gold/60 bg-white text-plum")}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          {!props.compact && <span>{view + 1} as 1st · Reset</span>}
        </button>
      )}
      {canAsk && !env.onAsk && (
        <button type="button" onClick={() => setAiMode((m) => !m)} aria-pressed={aiMode}
          title={aiMode ? "Leave Ask mode" : "Ask the AI: then tap any house or planet (or double-click one any time)"}
          className={cn("absolute left-1 top-1 z-10 inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold shadow-md transition-all hover:scale-105",
            aiMode ? "border-saffron bg-saffron text-cosmic-deep" : props.dark ? "border-gold/60 bg-cosmic-deep/95 text-gold-soft" : "border-gold/60 bg-white text-plum")}>
          {aiMode ? <X className="h-3.5 w-3.5" aria-hidden /> : <ChakraIcon className="h-3.5 w-3.5"  />}
          {!props.compact && <span>{aiMode ? "Done" : "Ask AI"}</span>}
          {props.compact && <span className="sr-only">{aiMode ? "Leave Ask mode" : "Ask AI"}</span>}
        </button>
      )}
      {aiMode && (
        <p className="pointer-events-none absolute inset-x-0 bottom-1 z-10 mx-auto w-fit max-w-[92%] rounded-full bg-cosmic-deep/90 px-3 py-1 text-center text-[11px] font-semibold text-gold-soft shadow-lg">
          Tap a house or planet to ask the AI
        </p>
      )}
      <span className="sr-only" aria-live="polite">{aiMode ? "Ask mode on. Choose a house or planet to ask the AI about it." : rotated ? `Chart rotated: ${SIGNS[view]} is now the first house.` : ""}</span>
    </div>
  );
}
