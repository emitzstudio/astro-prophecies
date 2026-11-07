// Preferences for the Astrology software ("Jyotish Studio"). Saved on this device only.
import { useCallback } from "react";
import { DEFAULT_SETTINGS, type ChartSettings } from "@/lib/astro/engine";
import type { ChartStyle } from "@/components/charts/ChartView";
import { useLocalState } from "@/lib/storage";
import { formatDate } from "@/lib/astro/time";
import type { PlanetId } from "@/lib/astro/constants";
import { VARGAS } from "@/lib/astro/vedic";

/** Pane title with the chart's meaning, e.g. "D2 - Hora (Wealth)". */
export function chartTitle(id: string): string {
  if (id === "Chalit") return "D1-Chalit - Bhava Chalit (Planets by house)";
  const v = VARGAS.find((x) => x.id === id);
  if (!v) return id;
  const theme = v.theme.replace(/ and /g, " & ");
  return `${v.id} - ${v.id === "D1" ? "Natal Chart" : v.name} (${theme})`;
}

export type StudioTheme = "ivory" | "classic" | "maroon" | "forest" | "violet" | "carbon" | "gruvbox" | "solar" | "rose";
export type TextSize = "s" | "m" | "l";
export type ChartSize = "compact" | "standard" | "large";
export type DateFmt = "dmy" | "mdy" | "iso";
export type ChartLine = "theme" | "green" | "gold" | "maroon";
export type PrintPart = "d1" | "d9" | "chalit" | "positions" | "sav" | "dasha";

export interface StudioPrefs {
  settings: ChartSettings;
  karaka: 7 | 8;
  lunar: "amanta" | "purnimanta";
  showOuter: boolean;
  style: ChartStyle;
  /** Style for the smaller charts; "same" follows the main style. */
  style2: ChartStyle | "same";
  labels: "en" | "sa";
  /** Degree and minute under each planet in the charts. */
  degrees: boolean;
  theme: StudioTheme;
  /** Colour of the chart lines; "theme" follows the colour scheme. */
  chartLine: ChartLine;
  textSize: TextSize;
  chartSize: ChartSize;
  /** Window sizes the user saved with "Save current window sizes". */
  savedChartSize: ChartSize | null;
  dateFmt: DateFmt;
  print: Record<PrintPart, boolean>;
  astrologer: { name: string; address: string; phone: string; email: string };
  defaultPlace: { place: string; lat: number; lon: number; tz: string } | null;
}

export const DEFAULT_PREFS: StudioPrefs = {
  settings: DEFAULT_SETTINGS,
  karaka: 8,
  lunar: "amanta",
  showOuter: false,
  style: "north",
  style2: "same",
  labels: "en",
  degrees: true,
  theme: "ivory",
  chartLine: "theme",
  textSize: "m",
  chartSize: "standard",
  savedChartSize: null,
  dateFmt: "dmy",
  print: { d1: true, d9: true, chalit: true, positions: true, sav: true, dasha: true },
  astrologer: { name: "", address: "", phone: "", email: "" },
  defaultPlace: null,
};

export function useStudioPrefs() {
  const [raw, setRaw] = useLocalState<StudioPrefs>("ap.studio.prefs.v2", DEFAULT_PREFS);
  // Merge so prefs saved by an older version still get new keys.
  const prefs: StudioPrefs = { ...DEFAULT_PREFS, ...raw, settings: { ...DEFAULT_SETTINGS, ...raw.settings }, print: { ...DEFAULT_PREFS.print, ...raw.print }, astrologer: { ...DEFAULT_PREFS.astrologer, ...raw.astrologer } };
  const set = useCallback(<K extends keyof StudioPrefs>(k: K, v: StudioPrefs[K]) => setRaw((p) => ({ ...p, [k]: v })), [setRaw]);
  return { prefs, set, replace: setRaw };
}

/** "#RRGGBB" → "h s% l%" for the website's HSL tokens. */
function hsl(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return `${Math.round(((h * 60) + 360) % 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

interface ThemeDef {
  label: string; group: "Signature" | "Light" | "Dark"; line: string; dark?: boolean;
  /** Swatches for the picker: canvas, pane, accent, window header. */
  swatch: [string, string, string, string];
  vars: Record<string, string>;
}

/** Recolours the website tokens too, so cards and text inside the studio follow the theme. */
function site(t: { canvas: string; pane: string; head: string; line: string; ink: string; muted: string; gold: string; goldSoft: string }): Record<string, string> {
  return {
    "--background": hsl(t.canvas), "--foreground": hsl(t.ink), "--card": hsl(t.pane), "--card-foreground": hsl(t.ink),
    "--popover": hsl(t.pane), "--popover-foreground": hsl(t.ink), "--muted": hsl(t.head), "--muted-foreground": hsl(t.muted),
    "--border": hsl(t.line), "--input": hsl(t.line), "--cream": hsl(t.pane), "--plum": hsl(t.ink), "--gold": hsl(t.gold), "--gold-soft": hsl(t.goldSoft),
  };
}

function theme(label: string, group: ThemeDef["group"], c: {
  title: string; titleInk: string; menu: string; canvas: string; pane: string; head: string; line: string; ink: string; muted: string;
  accent: string; tab: string; wh: string; whInk: string; whAccent: string; wb: string; wbInk: string; chart: string; gold: string; goldSoft: string; dark?: boolean;
}): ThemeDef {
  return {
    label, group, line: c.chart, dark: c.dark, swatch: [c.canvas, c.pane, c.accent, c.wh],
    vars: {
      "--st-title": c.title, "--st-title-ink": c.titleInk, "--st-menu": c.menu, "--st-canvas": c.canvas, "--st-pane": c.pane, "--st-head": c.head,
      "--st-line": c.line, "--st-ink": c.ink, "--st-accent": c.accent, "--st-tab": c.tab,
      "--st-wh": c.wh, "--st-wh-ink": c.whInk, "--st-wh-accent": c.whAccent, "--st-wb": c.wb, "--st-wb-ink": c.wbInk,
      ...site(c),
    },
  };
}

const BRAND_WIN = { "--st-wh": "#5C1420", "--st-wh-ink": "#FFF9F0", "--st-wh-accent": "#EBCF8E", "--st-wb": "#073628", "--st-wb-ink": "#EBCF8E" };

/** Colour schemes for the whole program: chrome, windows, tables, cards and charts. */
export const THEMES: Record<StudioTheme, ThemeDef> = {
  ivory: { label: "Ivory & bottle green", group: "Signature", line: "#1F6B4F", swatch: ["#F4E9C6", "#FFFCF0", "#0B5A42", "#06281E"], vars: {
    "--st-title": "#06281E", "--st-title-ink": "#F3DE9E", "--st-menu": "#FFF8E3", "--st-canvas": "#F4E9C6",
    "--st-pane": "#FFFCF0", "--st-head": "#F1E4B8", "--st-line": "#D2B96F", "--st-ink": "#0B3B2C", "--st-accent": "#0B5A42", "--st-tab": "#E8DAA6", "--st-title-img": "linear-gradient(90deg,#031B14 0%,#0B5A42 50%,#06281E 100%)", "--st-canvas-img": "radial-gradient(ellipse 80% 50% at 50% 0%,#FBF0C8 0%,#F4E9C6 55%,#EBD99A 100%)", ...BRAND_WIN,
  } },
  maroon: { label: "Maroon & gold", group: "Signature", line: "#B8913A", swatch: ["#F1E2D3", "#FFFCF7", "#C8341F", "#5C1420"], vars: {
    "--st-title": "#4A0F1A", "--st-title-ink": "#F2D58A", "--st-menu": "#FFF6EC", "--st-canvas": "#F1E2D3",
    "--st-pane": "#FFFCF7", "--st-head": "#F6E3D2", "--st-line": "#D7B48C", "--st-ink": "#5A1420", "--st-accent": "#C8341F", "--st-tab": "#EBD3BD", ...BRAND_WIN,
  } },
  forest: theme("Forest night", "Signature", {
    dark: true, title: "#03100B", titleInk: "#EBCF8E", menu: "#071C14", canvas: "#05150F", pane: "#0A2219", head: "#0F2C21", line: "#1F4636",
    ink: "#F3E7CC", muted: "#BFB295", accent: "#E2A93B", tab: "#0B1F17", wh: "#5C1420", whInk: "#FFF9F0", whAccent: "#EBCF8E", wb: "#073628", wbInk: "#EBCF8E",
    chart: "#C9A34A", gold: "#C9A34A", goldSoft: "#EBCF8E",
  }),
  violet: theme("Midnight violet", "Dark", {
    dark: true, title: "#07070B", titleInk: "#CFC4FF", menu: "#0F0F16", canvas: "#0B0B10", pane: "#121219", head: "#1A1A24", line: "#2A2838",
    ink: "#E6E3F2", muted: "#A39FB8", accent: "#8B6CFF", tab: "#14141C", wh: "#1E1838", whInk: "#E6E3F2", whAccent: "#B9A6FF", wb: "#0C2A26", wbInk: "#8EEAD3",
    chart: "#7C6AE0", gold: "#8B6CFF", goldSoft: "#8EEAD3",
  }),
  carbon: theme("Carbon & amber", "Dark", {
    dark: true, title: "#000000", titleInk: "#F5A524", menu: "#0E0E0E", canvas: "#0A0A0A", pane: "#141414", head: "#1C1C1C", line: "#2C2C2C",
    ink: "#EDEDED", muted: "#A1A1A1", accent: "#F5A524", tab: "#121212", wh: "#202020", whInk: "#EDEDED", whAccent: "#F5A524", wb: "#2A1E08", wbInk: "#F5C26B",
    chart: "#F5A524", gold: "#F5A524", goldSoft: "#F5C26B",
  }),
  gruvbox: theme("Gruvbox ember", "Dark", {
    dark: true, title: "#1D2021", titleInk: "#FABD2F", menu: "#242424", canvas: "#1D2021", pane: "#282828", head: "#32302F", line: "#504945",
    ink: "#EBDBB2", muted: "#BDAE93", accent: "#FE8019", tab: "#232323", wh: "#3C3836", whInk: "#EBDBB2", whAccent: "#FABD2F", wb: "#3A3F1E", wbInk: "#B8BB26",
    chart: "#D79921", gold: "#D79921", goldSoft: "#FABD2F",
  }),
  classic: { label: "Classic grey", group: "Light", line: "#6F6A61", swatch: ["#DEDCD7", "#FFFFFF", "#C8341F", "#5C1420"], vars: {
    "--st-title": "#3B3936", "--st-title-ink": "#F1EEE8", "--st-menu": "#F3F2EF", "--st-canvas": "#DEDCD7",
    "--st-pane": "#FFFFFF", "--st-head": "#ECEAE6", "--st-line": "#B8B4AC", "--st-ink": "#2B2522", "--st-accent": "#C8341F", "--st-tab": "#D2CFC9", ...BRAND_WIN,
  } },
  solar: theme("Solarized sand", "Light", {
    title: "#073642", titleInk: "#EEE8D5", menu: "#F7F0DC", canvas: "#EEE8D5", pane: "#FDF6E3", head: "#F3ECD6", line: "#D9CFAF",
    ink: "#586E75", muted: "#7E8F94", accent: "#CB4B16", tab: "#E4DDC6", wh: "#073642", whInk: "#EEE8D5", whAccent: "#B58900", wb: "#2A4A1A", wbInk: "#E3E9A8",
    chart: "#859900", gold: "#B58900", goldSoft: "#D9B54A",
  }),
  rose: theme("Rosé dawn", "Light", {
    title: "#3B3758", titleInk: "#F6C177", menu: "#FAF4ED", canvas: "#F2E9E1", pane: "#FFFAF3", head: "#F4EDE8", line: "#DFD3CB",
    ink: "#575279", muted: "#797593", accent: "#D7827E", tab: "#EADFD6", wh: "#575279", whInk: "#FFFAF3", whAccent: "#F6C177", wb: "#3E6F78", wbInk: "#EAF4F1",
    chart: "#B4637A", gold: "#D7827E", goldSoft: "#EA9D34",
  }),
};
export const THEME_ORDER: StudioTheme[] = ["ivory", "maroon", "forest", "violet", "carbon", "gruvbox", "classic", "solar", "rose"];
/** Shell variables, plus a dark flag the shell reads. */
export const themeVars = (t: StudioTheme) => THEMES[t]?.vars ?? THEMES.ivory.vars;

export const CHART_LINES: { id: ChartLine; label: string; color?: string }[] = [
  { id: "theme", label: "Follow colour scheme" },
  { id: "green", label: "Bottle green", color: "#1F6B4F" },
  { id: "gold", label: "Antique gold", color: "#B8913A" },
  { id: "maroon", label: "Maroon", color: "#7A2A35" },
];
export const chartLineColor = (p: StudioPrefs) => CHART_LINES.find((l) => l.id === p.chartLine)?.color ?? (THEMES[p.theme] ?? THEMES.ivory).line;

export const TEXT_ZOOM: Record<TextSize, number> = { s: 0.92, m: 1, l: 1.1 };
export const CHART_PX: Record<ChartSize, number> = { compact: 340, standard: 420, large: 520 };
/** Prefix of the saved (dragged) pane layouts of the Main Kundli. */
export const KUNDLI_LAYOUT_ID = "jyotish-kundli";
/** Window arrangement of the Main Kundli (v4: four square charts; Key info and dashas beside Planetary positions). */
export const KUNDLI_BOARD = "Jyotish Studio:kundli:v4";
export function resetKundliLayout() {
  try {
    Object.keys(localStorage).filter((k) => !k.startsWith("ap.layouts") && (k.includes(KUNDLI_LAYOUT_ID) || k.includes(KUNDLI_BOARD))).forEach((k) => localStorage.removeItem(k));
  } catch { /* storage unavailable */ }
}

export const SANSKRIT_SHORT: Record<string, string> = { Su: "Sy", Mo: "Ch", Ma: "Ma", Me: "Bu", Ju: "Gu", Ve: "Sk", Sa: "Sa", Ra: "Ra", Ke: "Ke", Ur: "Ur", Ne: "Ne", Pl: "Pl" };
export const labelFor = (id: string, labels: StudioPrefs["labels"]) => (labels === "sa" ? SANSKRIT_SHORT[id] ?? id : id);
export const relabel = <T extends { id: string; label: string }>(bodies: T[], labels: StudioPrefs["labels"]): T[] =>
  labels === "sa" ? bodies.map((b) => ({ ...b, label: labelFor(b.id as PlanetId, labels) })) : bodies;

/** Date formatter honouring the Display setting. */
export function makeFmt(fmt: DateFmt, tz?: string) {
  return (d: Date) => {
    if (fmt === "dmy") return formatDate(d, tz);
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
    const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    return fmt === "iso" ? `${g("year")}-${g("month")}-${g("day")}` : `${g("month")}/${g("day")}/${g("year")}`;
  };
}
