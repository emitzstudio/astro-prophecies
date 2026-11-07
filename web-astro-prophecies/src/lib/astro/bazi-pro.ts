// BaZi extensions: hidden stems, Ten Gods, Day Master strength, luck pillars, annual pillars,
// branch interactions and zodiac compatibility. Text is original and describes symbolism only.
import * as A from "astronomy-engine";
import { norm360 } from "./constants";
import { ELEMENTS, STEMS, BRANCHES, ANIMALS, type Element, type Pillar } from "./bazi";

export const stemEl = (s: number): Element => ELEMENTS[Math.floor(s / 2)];
const elIdx = (e: Element) => ELEMENTS.indexOf(e);

/** Hidden stems of each branch, main qi first. */
export const HIDDEN: number[][] = [[9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 6, 4], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]];

export type TenGod = "Companion" | "Rob Wealth" | "Eating God" | "Hurting Officer" | "Indirect Wealth" | "Direct Wealth" | "Seven Killings" | "Direct Officer" | "Indirect Resource" | "Direct Resource";
export function tenGod(dm: number, other: number): TenGod {
  const rel = (elIdx(stemEl(other)) - elIdx(stemEl(dm)) + 5) % 5;
  const same = dm % 2 === other % 2;
  return ([["Companion", "Rob Wealth"], ["Eating God", "Hurting Officer"], ["Indirect Wealth", "Direct Wealth"], ["Seven Killings", "Direct Officer"], ["Indirect Resource", "Direct Resource"]] as TenGod[][])[rel][same ? 0 : 1];
}
export const TEN_GOD_TEXT: Record<TenGod, string> = {
  Companion: "Peers, self-reliance and confidence; friends who stand beside you.",
  "Rob Wealth": "Competition and boldness; sharing resources, sometimes too freely.",
  "Eating God": "Enjoyment, talent and gentle self-expression; food, art and ease.",
  "Hurting Officer": "Brilliance and rebellion; strong opinions that challenge rules.",
  "Indirect Wealth": "Opportunity, windfalls, business sense and generosity.",
  "Direct Wealth": "Steady income, careful saving and diligent effort.",
  "Seven Killings": "Pressure and courage; ambition that thrives on challenge.",
  "Direct Officer": "Order, reputation, rules and responsibility; recognised position.",
  "Indirect Resource": "Unusual learning, intuition and specialised knowledge.",
  "Direct Resource": "Support, mentors, study, protection and kindness.",
};

/** Day Master strength from stems and hidden stems; the month branch counts double. */
export function strength(pillars: Pillar[]) {
  const dm = pillars[2].stem;
  const score: Record<Element, number> = { Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0 };
  pillars.forEach((p, i) => {
    if (i !== 2) score[stemEl(p.stem)] += 1;
    HIDDEN[p.branch].forEach((h, j) => { score[stemEl(h)] += (j === 0 ? 1 : 0.3) * (i === 1 ? 2 : 1); });
  });
  const me = stemEl(dm), res = ELEMENTS[(elIdx(me) + 4) % 5];
  const support = score[me] + score[res];
  const total = Object.values(score).reduce((a, b) => a + b, 0);
  const ratio = support / total;
  const strong = ratio >= 0.5;
  const out = ELEMENTS[(elIdx(me) + 1) % 5], wealth = ELEMENTS[(elIdx(me) + 2) % 5], officer = ELEMENTS[(elIdx(me) + 3) % 5];
  return { score, ratio, strong, label: ratio >= 0.62 ? "Strong" : ratio >= 0.5 ? "Slightly strong" : ratio >= 0.38 ? "Slightly weak" : "Weak", useful: strong ? [out, wealth, officer] : [res, me], avoid: strong ? [res, me] : [officer, wealth] };
}

/** Next (forward) or previous Jie solar term from a moment: Sun at 15° + 30k tropical. Returns days between. */
export function daysToJie(utc: Date, forward: boolean): number {
  const sun = (t: number) => norm360(A.SunPosition(new Date(t)).elon);
  const L = sun(utc.getTime());
  const k = forward ? Math.floor((L - 15) / 30) + 1 : Math.floor((L - 15) / 30);
  const target = norm360(15 + 30 * k);
  const f = (t: number) => norm360(sun(t) - target + 180) - 180;
  let lo = forward ? utc.getTime() : utc.getTime() - 35 * 86400000;
  let hi = forward ? utc.getTime() + 35 * 86400000 : utc.getTime();
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
  return Math.abs((lo + hi) / 2 - utc.getTime()) / 86400000;
}

export interface Luck { stem: number; branch: number; age: number; year: number }
export function luckPillars(pillars: Pillar[], utc: Date, male: boolean, birthYear: number) {
  const yangYear = pillars[0].stem % 2 === 0;
  const forward = (yangYear && male) || (!yangYear && !male);
  const days = daysToJie(utc, forward);
  const startAge = days / 3;
  const m = pillars[1], dir = forward ? 1 : -1;
  const list: Luck[] = Array.from({ length: 9 }, (_, i) => ({
    stem: (((m.stem + dir * (i + 1)) % 10) + 10) % 10, branch: (((m.branch + dir * (i + 1)) % 12) + 12) % 12,
    age: Math.round(startAge + i * 10), year: Math.round(birthYear + startAge + i * 10),
  }));
  return { forward, startAge, list };
}

export const yearPillar = (y: number) => ({ stem: (((y - 4) % 10) + 10) % 10, branch: (((y - 4) % 12) + 12) % 12 });
export const sexagenary = (stem: number, branch: number) => `${STEMS[stem]} ${BRANCHES[branch]}`;

const pairKey = (a: number, b: number) => [a, b].sort((x, y) => x - y).join("-");
export const CLASH = new Set([[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]].map(([a, b]) => pairKey(a, b)));
export const HARMONY = new Set([[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]].map(([a, b]) => pairKey(a, b)));
export const HARM = new Set([[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]].map(([a, b]) => pairKey(a, b)));
export const TRINES = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
export const TRINE_EL: Element[] = ["Water", "Wood", "Fire", "Metal"];
export const sameTrine = (a: number, b: number) => a !== b && TRINES.some((t) => t.includes(a) && t.includes(b));

export type Rel = "Clash" | "Six Harmony" | "Harm" | "Trine" | "Same sign" | "Neutral";
export function branchRel(a: number, b: number): Rel {
  if (a === b) return "Same sign";
  const k = pairKey(a, b);
  if (CLASH.has(k)) return "Clash";
  if (HARMONY.has(k)) return "Six Harmony";
  if (sameTrine(a, b)) return "Trine";
  if (HARM.has(k)) return "Harm";
  return "Neutral";
}
export const REL_TEXT: Record<Rel, string> = {
  Clash: "Opposite branches: movement, change and friction between these areas.",
  "Six Harmony": "A natural pairing: cooperation and quiet support.",
  Harm: "A subtle mismatch: small misunderstandings to watch.",
  Trine: "Same element group: easy rapport and shared goals.",
  "Same sign": "Mirror energy: deep familiarity, sometimes too alike.",
  Neutral: "No strong traditional interaction.",
};
export const REL_TONE: Record<Rel, "good" | "bad" | "mixed" | "neutral"> = { Clash: "bad", "Six Harmony": "good", Harm: "mixed", Trine: "good", "Same sign": "mixed", Neutral: "neutral" };

/** Pairwise interactions among natal branches. */
export function natalInteractions(pillars: Pillar[]) {
  const out: { a: string; b: string; rel: Rel }[] = [];
  for (let i = 0; i < pillars.length; i++) for (let j = i + 1; j < pillars.length; j++) {
    const rel = branchRel(pillars[i].branch, pillars[j].branch);
    if (rel !== "Neutral") out.push({ a: pillars[i].label, b: pillars[j].label, rel });
  }
  // Three Harmony (full trine) present?
  const set = new Set(pillars.map((p) => p.branch));
  const full = TRINES.map((t, i) => (t.every((b) => set.has(b)) ? TRINE_EL[i] : null)).filter(Boolean) as Element[];
  return { pairs: out, fullTrines: full };
}

export const ANIMAL_TRAITS = [
  "Quick-witted, resourceful and sociable; good at spotting chances.",
  "Patient, dependable and strong; builds slowly and lasts.",
  "Brave, competitive and magnetic; a natural protector.",
  "Gentle, refined and diplomatic; values peace and beauty.",
  "Confident, ambitious and energetic; thinks big.",
  "Wise, intuitive and composed; strategic and private.",
  "Lively, independent and warm; loves freedom and movement.",
  "Kind, artistic and calm; thoughtful and caring.",
  "Clever, inventive and playful; a quick problem-solver.",
  "Observant, hardworking and honest; proud of precision.",
  "Loyal, fair and protective; a trusted friend.",
  "Generous, easy-going and sincere; enjoys life's comforts.",
];

export const ELEMENT_ADVICE: Record<Element, { colours: string; dirs: string; habits: string }> = {
  Wood: { colours: "greens", dirs: "east", habits: "plants, morning walks, learning something new, planning" },
  Fire: { colours: "reds, oranges, warm pinks", dirs: "south", habits: "sunlight, social time, exercise, sharing your work" },
  Earth: { colours: "yellows, ochres, browns", dirs: "centre, north-east, south-west", habits: "routines, cooking, gardening, keeping promises" },
  Metal: { colours: "whites, golds, greys", dirs: "west, north-west", habits: "decluttering, structure, breathing exercises, clear goals" },
  Water: { colours: "black, deep greens, dark tones", dirs: "north", habits: "rest, reflection, swimming, reading, listening more" },
};

export { ANIMALS };
