// Western (tropical) tools: transits, progressions, solar return, synastry and text helpers.
// Interpretive text is original and describes traditional symbolism, never a prediction.
import { computeChart, bodyLongitude, planet, type ChartData, type ChartSettings } from "./engine";
import { norm360, type PlanetId } from "./constants";
import { ASPECTS } from "./western";

export const WESTERN_IDS: PlanetId[] = ["Su", "Mo", "Me", "Ve", "Ma", "Ju", "Sa", "Ur", "Ne", "Pl"];
export const TROPICAL = (houses: ChartSettings["houses"] = "placidus"): ChartSettings => ({ ayanamsa: "tropical", houses, node: "true" });

export const W_PLANET: Record<string, { name: string; drive: string }> = {
  Su: { name: "Sun", drive: "identity, purpose and vitality" },
  Mo: { name: "Moon", drive: "feelings, comfort and instinctive needs" },
  Me: { name: "Mercury", drive: "thinking, speaking and learning" },
  Ve: { name: "Venus", drive: "love, pleasure, taste and values" },
  Ma: { name: "Mars", drive: "drive, desire and how you assert yourself" },
  Ju: { name: "Jupiter", drive: "growth, faith, generosity and opportunity" },
  Sa: { name: "Saturn", drive: "structure, responsibility, limits and mastery" },
  Ur: { name: "Uranus", drive: "freedom, change and originality" },
  Ne: { name: "Neptune", drive: "imagination, ideals and sensitivity" },
  Pl: { name: "Pluto", drive: "power, depth and transformation" },
};

export const W_SIGN = [
  { style: "boldly, quickly and with a pioneering spirit", el: "Fire", mode: "Cardinal", ruler: "Ma" },
  { style: "steadily, sensually and with patience", el: "Earth", mode: "Fixed", ruler: "Ve" },
  { style: "curiously, playfully and through ideas and talk", el: "Air", mode: "Mutable", ruler: "Me" },
  { style: "protectively, emotionally and with care for roots", el: "Water", mode: "Cardinal", ruler: "Mo" },
  { style: "warmly, generously and with flair", el: "Fire", mode: "Fixed", ruler: "Su" },
  { style: "carefully, practically and with an eye for detail", el: "Earth", mode: "Mutable", ruler: "Me" },
  { style: "diplomatically, gracefully and in relation to others", el: "Air", mode: "Cardinal", ruler: "Ve" },
  { style: "intensely, privately and with great depth", el: "Water", mode: "Fixed", ruler: "Pl" },
  { style: "optimistically, freely and in search of meaning", el: "Fire", mode: "Mutable", ruler: "Ju" },
  { style: "ambitiously, responsibly and with a long view", el: "Earth", mode: "Cardinal", ruler: "Sa" },
  { style: "independently, inventively and with ideals for the group", el: "Air", mode: "Fixed", ruler: "Ur" },
  { style: "intuitively, compassionately and with imagination", el: "Water", mode: "Mutable", ruler: "Ne" },
];

export const W_HOUSE = [
  "self-image, body and first impressions", "money, possessions and self-worth", "communication, siblings and the local area",
  "home, family and private roots", "creativity, romance, play and children", "daily work, health and routines",
  "partnerships and open agreements", "shared resources, intimacy and change", "travel, study, beliefs and publishing",
  "career, reputation and public direction", "friends, groups and hopes", "solitude, rest, the unconscious and retreat",
];

export const ASPECT_TEXT: Record<string, string> = {
  Conjunction: "blend into one force — strong and focused, for better or worse",
  Sextile: "cooperate easily when you make the effort — an opportunity",
  Square: "create friction that pushes you to act and grow",
  Trine: "flow together naturally — an easy talent",
  Opposition: "pull in opposite directions, asking for balance and awareness of others",
};

export const placementText = (id: PlanetId, sign: number, house?: number) =>
  `${W_PLANET[id].name} shows ${W_PLANET[id].drive}. In this sign it tends to express ${W_SIGN[sign].style}.` +
  (house ? ` In house ${house} the focus falls on ${W_HOUSE[house - 1]}.` : "");

export interface CrossAspect { a: PlanetId; b: PlanetId; name: string; glyph: string; orb: number; tone: string; applying?: boolean }

/** Aspects from chart X planets to chart Y planets (transits, progressions, synastry). */
export function crossAspects(x: ChartData, y: ChartData, xi: PlanetId[], yi: PlanetId[], maxOrb = 3): CrossAspect[] {
  const out: CrossAspect[] = [];
  for (const a of xi) for (const b of yi) {
    const pa = planet(x, a), pb = planet(y, b);
    const sep = Math.abs(norm360(pa.lon - pb.lon + 180) - 180);
    for (const asp of ASPECTS) {
      const o = Math.abs(sep - asp.angle);
      if (o <= Math.min(asp.orb, maxOrb)) {
        const next = Math.abs(norm360(pa.lon + pa.speed * 0.5 - pb.lon + 180) - 180);
        out.push({ a, b, name: asp.name, glyph: asp.glyph, orb: o, tone: asp.tone, applying: Math.abs(next - asp.angle) < o });
        break;
      }
    }
  }
  return out.sort((p, q) => p.orb - q.orb);
}

export const transitChart = (at: Date, natal: ChartData) => computeChart(at, natal.lat, natal.lon, natal.settings, true);

/** Secondary progressions: one day after birth = one year of life. The progressed Ascendant here is simply the chart for that moment (naive). */
export function progressed(natal: ChartData, birthUtc: Date, at: Date) {
  const years = (at.getTime() - birthUtc.getTime()) / (365.2422 * 86400000);
  const d = new Date(birthUtc.getTime() + years * 86400000);
  return { chart: computeChart(d, natal.lat, natal.lon, natal.settings, natal.timeKnown), years };
}

/** Moment the Sun returns to its natal tropical longitude in the given year. */
export function solarReturn(natalSun: number, birthUtc: Date, year: number): Date {
  const s: ChartSettings = TROPICAL();
  let lo = Date.UTC(year, birthUtc.getUTCMonth(), birthUtc.getUTCDate()) - 3 * 86400000;
  let hi = lo + 6 * 86400000;
  const diff = (t: number) => norm360(bodyLongitude("Su", new Date(t), s) - natalSun + 180) - 180;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (diff(mid) < 0) lo = mid; else hi = mid;
  }
  return new Date((lo + hi) / 2);
}

export function balance(c: ChartData) {
  const el: Record<string, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  const mode: Record<string, number> = { Cardinal: 0, Fixed: 0, Mutable: 0 };
  const ids: PlanetId[] = ["Su", "Mo", "Me", "Ve", "Ma", "Ju", "Sa"];
  const add = (sign: number, w: number) => { el[W_SIGN[sign].el] += w; mode[W_SIGN[sign].mode] += w; };
  ids.forEach((id) => add(planet(c, id).sign, id === "Su" || id === "Mo" ? 2 : 1));
  if (c.timeKnown) add(Math.floor(c.ascendant / 30), 2);
  let above = 0, east = 0;
  if (c.timeKnown) ids.forEach((id) => {
    const rel = norm360(planet(c, id).lon - c.ascendant);
    if (rel >= 180) above++;
    if (rel < 90 || rel >= 270) east++;
  });
  return { el, mode, above, east, n: ids.length };
}

export const EL_TEXT: Record<string, [string, string]> = {
  Fire: ["Strong fire: enthusiasm, confidence and a need for action.", "Little fire: motivation may need deliberate sparks — movement, goals, encouragement."],
  Earth: ["Strong earth: practical, patient, good with tangible results.", "Little earth: routines, budgets and the body may need extra attention."],
  Air: ["Strong air: ideas, conversation, perspective and social ease.", "Little air: stepping back to talk things through can help."],
  Water: ["Strong water: empathy, intuition and emotional depth.", "Little water: naming feelings may take practice."],
};
