import type { ChartData } from "@/lib/astro/engine";
import { planet } from "@/lib/astro/engine";
import { PLANET_NAMES, SIGNS, VEDIC_PLANETS, signOf, degInSign, formatDeg, type PlanetId } from "@/lib/astro/constants";
import type { ChartBody } from "@/components/charts/ChartView";
import { vargaChart } from "@/lib/astro/vedic";
import { formatDate } from "@/lib/astro/time";
import type { Block, ReportPage } from "./types";

export const PN = (id: PlanetId) => PLANET_NAMES[id];
export const fd = (d: Date, tz?: string) => formatDate(d, tz);
export const ord = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
export const houseFrom = (first: number, sign: number) => ((sign - first + 12) % 12) + 1;

export function d1Bodies(c: ChartData): ChartBody[] {
  return c.planets.filter((p) => (VEDIC_PLANETS as string[]).includes(p.id)).map((p) => ({ id: p.id, label: p.id, lon: p.lon, retro: p.retro }));
}
export function vargaBodies(c: ChartData, div: number): { asc: number; bodies: ChartBody[]; signs: Record<string, number> } {
  const v = vargaChart(c, div);
  const bodies = VEDIC_PLANETS.map((id) => ({ id, label: id, lon: v.signs[id] * 30 + 15, retro: planet(c, id).retro }));
  return { asc: v.ascSign, bodies, signs: v.signs };
}
export function moonChartBodies(c: ChartData) {
  const asc = planet(c, "Mo").sign;
  return { asc, bodies: d1Bodies(c) };
}
export const deg = (lon: number) => `${formatDeg(degInSign(lon))} ${SIGNS[signOf(lon)].slice(0, 3)}`;

/** Split a long table across pages. */
export function tablePages(title: string, head: string[], rows: (string | number)[][], per: number, o: { kicker?: string; intro?: string; section?: string; before?: Block[]; after?: Block[]; align?: ("l" | "r" | "c")[]; small?: boolean } = {}): ReportPage[] {
  const out: ReportPage[] = [];
  const n = Math.max(1, Math.ceil(rows.length / per));
  for (let i = 0; i < n; i++) {
    const blocks: Block[] = [];
    if (i === 0 && o.intro) blocks.push({ k: "p", text: o.intro });
    if (i === 0 && o.before) blocks.push(...o.before);
    blocks.push({ k: "table", head, rows: rows.slice(i * per, (i + 1) * per), align: o.align, small: o.small });
    if (i === n - 1 && o.after) blocks.push(...o.after);
    out.push({ title: n > 1 ? `${title} (${i + 1} of ${n})` : title, kicker: o.kicker, blocks, section: o.section });
  }
  return out;
}

export const PLANET_GEM: Record<string, { gem: string; metal: string; day: string; mantra: string; grain: string; deity: string }> = {
  Su: { gem: "Ruby", metal: "Gold or copper", day: "Sunday", mantra: "Om Suryaya Namah", grain: "Wheat, jaggery", deity: "Surya" },
  Mo: { gem: "Pearl", metal: "Silver", day: "Monday", mantra: "Om Chandraya Namah", grain: "Rice, milk", deity: "Shiva / Chandra" },
  Ma: { gem: "Red coral", metal: "Copper", day: "Tuesday", mantra: "Om Mangalaya Namah", grain: "Red lentils", deity: "Hanuman / Kartikeya" },
  Me: { gem: "Emerald", metal: "Bronze", day: "Wednesday", mantra: "Om Budhaya Namah", grain: "Green gram", deity: "Vishnu" },
  Ju: { gem: "Yellow sapphire", metal: "Gold", day: "Thursday", mantra: "Om Gurave Namah", grain: "Chickpeas, turmeric", deity: "Brihaspati / Vishnu" },
  Ve: { gem: "Diamond or white sapphire", metal: "Silver or platinum", day: "Friday", mantra: "Om Shukraya Namah", grain: "White rice, sugar", deity: "Lakshmi" },
  Sa: { gem: "Blue sapphire (only after careful advice)", metal: "Iron", day: "Saturday", mantra: "Om Shanaye Namah", grain: "Sesame, black gram", deity: "Hanuman / Shani" },
  Ra: { gem: "Hessonite", metal: "Mixed metal", day: "Saturday", mantra: "Om Rahave Namah", grain: "Black gram", deity: "Durga" },
  Ke: { gem: "Cat's eye", metal: "Mixed metal", day: "Tuesday / Saturday", mantra: "Om Ketave Namah", grain: "Mixed grains", deity: "Ganesha" },
};
export const GEM_NOTE = "Gemstones are a traditional practice only. Wear one only after advice from a qualified person, and never in place of medical, legal or financial advice. Fasting should suit your health: skip it if you are unwell, pregnant or on medication.";

/** Traditional planet colours, softened for print. */
export const PLANET_COLOR: Record<string, string> = {
  Su: "#F26B1D", Mo: "#7D8791", Ma: "#C62828", Me: "#2E9E5B", Ju: "#E0A800", Ve: "#D96FA0", Sa: "#3B4252", Ra: "#6B5B73", Ke: "#8A5A3C",
};
/** Star rating from 1 to 5 in half steps. `neutral` earns 2.5 stars and each `perStar` away moves one star. */
export function starsLinear(v: number, neutral: number, perStar: number): number {
  const r = 2.5 + (v - neutral) / perStar;
  return Math.round(Math.min(5, Math.max(1, r)) * 2) / 2;
}
