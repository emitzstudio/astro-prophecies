// "Beyond the gunas": classical chart-to-chart links between two people.
// Pure facts (house placements, sign relationships); no score is invented.
import type { ChartData } from "./engine";
import { planet } from "./engine";
import { SIGNS, SIGN_LORDS, PLANET_NAMES, type PlanetId } from "./constants";
import { relation } from "./vedic";

export const ELEMENTS = ["Fire", "Earth", "Air", "Water"];
const elementOf = (sign: number) => sign % 4;

/** The sign counted as house 1: Lagna when the birth time is known, else the Moon sign. */
export const firstSign = (c: ChartData) => (c.timeKnown ? Math.floor(c.ascendant / 30) : planet(c, "Mo").sign);
export const houseFrom = (first: number, sign: number) => ((sign - first + 12) % 12) + 1;

export interface Link { title: string; detail: string; tone: "good" | "mixed" | "neutral" }

const REL_WORD = { same: "the same planet", friend: "friends", neutral: "neutral", enemy: "not friends" } as const;

function lordPair(a: PlanetId, b: PlanetId): { text: string; tone: Link["tone"] } {
  const r1 = relation(a, b), r2 = relation(b, a);
  if (r1 === "same") return { text: `both ruled by ${PLANET_NAMES[a]}`, tone: "good" };
  const tone = r1 === "friend" && r2 === "friend" ? "good" : r1 === "enemy" || r2 === "enemy" ? "mixed" : "neutral";
  return { text: r1 === r2 ? `${PLANET_NAMES[a]} and ${PLANET_NAMES[b]} are ${REL_WORD[r1]}` : `${PLANET_NAMES[a]} counts ${PLANET_NAMES[b]} as ${r1}, ${PLANET_NAMES[b]} counts ${PLANET_NAMES[a]} as ${r2}`, tone };
}

const ELEMENT_NOTE: Record<string, string> = {
  same: "Same element: a similar emotional rhythm.",
  "0-2": "Fire and Air: they feed each other's enthusiasm.",
  "1-3": "Earth and Water: steady and nurturing together.",
  other: "Different elements: emotional needs differ, which asks for patience and talk.",
};

export function matchLinks(A: ChartData, B: ChartData, names: [string, string]): Link[] {
  const out: Link[] = [];
  const moA = planet(A, "Mo"), moB = planet(B, "Mo");

  // Moon elements: emotional temperament
  const ea = elementOf(moA.sign), eb = elementOf(moB.sign);
  const key = ea === eb ? "same" : [ea, eb].sort().join("-");
  out.push({ title: "Moon elements", detail: `${ELEMENTS[ea]} Moon and ${ELEMENTS[eb]} Moon. ${ELEMENT_NOTE[key] ?? ELEMENT_NOTE.other}`, tone: ea === eb || key === "0-2" || key === "1-3" ? "good" : "neutral" });

  // Lagna lords
  if (A.timeKnown && B.timeKnown) {
    const la = SIGN_LORDS[firstSign(A)], lb = SIGN_LORDS[firstSign(B)];
    const p = lordPair(la, lb);
    out.push({ title: "Lagna lords", detail: `${SIGNS[firstSign(A)]} and ${SIGNS[firstSign(B)]} rising: ${p.text}. This shows how the two outlooks on life sit together.`, tone: p.tone });
  }

  // Partner in your 7th
  ([[A, B, 0], [B, A, 1]] as const).forEach(([X, Y, i]) => {
    const seventh = (firstSign(X) + 6) % 12;
    const hits: string[] = [];
    if (Y.timeKnown && Math.floor(Y.ascendant / 30) === seventh) hits.push("Lagna");
    if (planet(Y, "Mo").sign === seventh) hits.push("Moon");
    if (planet(Y, "Ve").sign === seventh) hits.push("Venus");
    if (hits.length) out.push({ title: `${names[1 - i]} in ${names[i]}'s 7th`, detail: `${names[1 - i]}'s ${hits.join(" and ")} fall${hits.length === 1 ? "s" : ""} in ${SIGNS[seventh]}, the 7th sign (partnership) of ${names[i]}'s chart. Traditionally a strong link.`, tone: "good" });
  });

  // Venus–Mars contacts
  ([[A, B, 0], [B, A, 1]] as const).forEach(([X, Y, i]) => {
    const ve = planet(X, "Ve").sign, ma = planet(Y, "Ma").sign;
    const d = houseFrom(ve, ma);
    if (d === 1 || d === 7) out.push({ title: `Venus and Mars`, detail: `${names[i]}'s Venus and ${names[1 - i]}'s Mars are ${d === 1 ? "in the same sign" : "opposite each other"} (${SIGNS[ve]} / ${SIGNS[ma]}): a classic sign of attraction.`, tone: "good" });
  });

  // Moon–Moon opposition or conjunction
  const mm = houseFrom(moA.sign, moB.sign);
  if (mm === 1) out.push({ title: "Same Moon sign", detail: `Both Moons in ${SIGNS[moA.sign]}: easy emotional recognition. If the nakshatra is also the same, many traditions ask for extra care.`, tone: "neutral" });
  if (mm === 7) out.push({ title: "Moons opposite", detail: `Moons in ${SIGNS[moA.sign]} and ${SIGNS[moB.sign]}, 7th from each other: a complementary, mutually attracting pairing (Sama-saptaka).`, tone: "good" });

  // Jupiter blessing the other's Moon
  ([[A, B, 0], [B, A, 1]] as const).forEach(([X, Y, i]) => {
    const h = houseFrom(planet(X, "Ju").sign, planet(Y, "Mo").sign);
    if ([1, 5, 7, 9].includes(h)) out.push({ title: "Jupiter support", detail: `${names[i]}'s Jupiter ${h === 1 ? "sits with" : "aspects"} ${names[1 - i]}'s Moon (${h === 1 ? "same sign" : `${h}th from Jupiter`}): traditionally protective and encouraging.`, tone: "good" });
  });

  // Saturn on the other's Moon
  ([[A, B, 0], [B, A, 1]] as const).forEach(([X, Y, i]) => {
    const h = houseFrom(planet(X, "Sa").sign, planet(Y, "Mo").sign);
    if ([1, 3, 7, 10].includes(h)) out.push({ title: "Saturn contact", detail: `${names[i]}'s Saturn ${h === 1 ? "sits with" : "aspects"} ${names[1 - i]}'s Moon: a serious, duty-minded bond that can feel heavy at times. Patience helps.`, tone: "mixed" });
  });

  return out;
}

const OVERLAY_PLANETS: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];

/** Which house of X's chart each of Y's planets falls in. */
export function overlay(X: ChartData, Y: ChartData) {
  const first = firstSign(X);
  return OVERLAY_PLANETS.map((id) => ({ id, sign: planet(Y, id).sign, house: houseFrom(first, planet(Y, id).sign) }));
}

export const HOUSE_THEME = ["", "self", "family & speech", "courage", "home", "romance & children", "daily routine", "partnership", "shared resources", "beliefs", "career", "gains & friends", "retreat & expense"];
