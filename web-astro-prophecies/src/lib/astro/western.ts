// Western (tropical) aspects and Hellenistic derivations.
import { norm360, signOf, type PlanetId } from "./constants";
import { type ChartData, planet } from "./engine";

export const ASPECTS = [
  { name: "Conjunction", angle: 0, orb: 8, glyph: "☌", tone: "neutral" },
  { name: "Sextile", angle: 60, orb: 4, glyph: "⚹", tone: "soft" },
  { name: "Square", angle: 90, orb: 6, glyph: "□", tone: "hard" },
  { name: "Trine", angle: 120, orb: 6, glyph: "△", tone: "soft" },
  { name: "Opposition", angle: 180, orb: 8, glyph: "☍", tone: "hard" },
] as const;

export interface Aspect { a: PlanetId; b: PlanetId; name: string; glyph: string; orb: number; tone: string }

export function aspects(c: ChartData, ids: PlanetId[]): Aspect[] {
  const out: Aspect[] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const pa = planet(c, ids[i]), pb = planet(c, ids[j]);
    const sep = Math.abs(norm360(pa.lon - pb.lon + 180) - 180);
    for (const asp of ASPECTS) {
      const o = Math.abs(sep - asp.angle);
      if (o <= asp.orb) { out.push({ a: ids[i], b: ids[j], name: asp.name, glyph: asp.glyph, orb: o, tone: asp.tone }); break; }
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

export function hellenistic(c: ChartData, birth: Date, at = new Date()) {
  const sun = planet(c, "Su"), moon = planet(c, "Mo");
  // Day chart if the Sun is above the horizon (between Descendant and Ascendant via the MC)
  const diurnal = norm360(sun.lon - c.ascendant) >= 180;
  const fortune = norm360(diurnal ? c.ascendant + moon.lon - sun.lon : c.ascendant + sun.lon - moon.lon);
  const spirit = norm360(diurnal ? c.ascendant + sun.lon - moon.lon : c.ascendant + moon.lon - sun.lon);
  let age = at.getUTCFullYear() - birth.getUTCFullYear();
  const hadBirthday = at.getUTCMonth() > birth.getUTCMonth() || (at.getUTCMonth() === birth.getUTCMonth() && at.getUTCDate() >= birth.getUTCDate());
  if (!hadBirthday) age -= 1;
  const profectedSign = (signOf(c.ascendant) + Math.max(0, age)) % 12;
  return { diurnal, sectLight: diurnal ? "Sun" : "Moon", fortune, spirit, age, profectedHouse: (Math.max(0, age) % 12) + 1, profectedSign };
}
