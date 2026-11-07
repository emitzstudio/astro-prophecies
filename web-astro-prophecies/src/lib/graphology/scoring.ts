/**
 * Turns the measured signs into star ratings and percentages for each life area.
 * This is a transparent weighted model: every sign has a value from -1 (caution) to +1 (favourable)
 * and every life area lists how much each sign counts. Nothing here is validated science;
 * it is a way to summarise the traditional readings, never a forecast.
 */
import type { Metrics } from "./measure";
import type { Indicator } from "./symbols";

export interface AreaDef { id: string; label: string; short: string; asks: string; bands: [string, string, string, string, string]; w: Record<string, number> }

/** Bands from most to least favourable: 5, 4, 3, 2, 1. Wording is original and uses "indicates", not "will". */
export const PREDICT: AreaDef[] = [
  { id: "money", label: "Money & Wealth", short: "Money", asks: "How well earnings are held, saved and grown.",
    w: { bag: 3, triangle: 1.5, umbrella: 1, mountain: 1, runway: 2, underline: 0.5, lower: 0.5, cancel: 1, steady: 0.5 },
    bands: ["Strongly favourable. The signs of holding and growing money are clear: expect savings to build when you stay consistent.", "Favourable. Good instincts for saving and planning; steady growth is indicated with sensible habits.", "Balanced. Money comes and goes in similar measure; a written budget would help the good signs show.", "Room to grow. A little extra planning around spending and promises may help money stay with you.", "Gentle focus. Building small reserves and unhurried choices may help money feel steadier; the corrections below can support this."] },
  { id: "career", label: "Career & Leadership", short: "Career", asks: "Drive, authority and how far the work can climb.",
    w: { underline: 2, initial: 1.5, mountain: 1.5, runway: 2, size: 1, weight: 1, connect: 1, upper: 1, closing: 1, cancel: 1, steady: 1, legible: 0.5 },
    bands: ["Strongly favourable. A leader's signature: firm, rising and self-assured, suggesting recognition and advancement.", "Favourable. Drive and self-belief are present; growth in position is indicated with steady effort.", "Balanced. Capable and steady, but no strong push; clearer goals would lift the picture.", "Room to grow. Confidence and steady focus may be worth nurturing; progress tends to follow.", "Gentle focus. Small, visible wins may help rebuild confidence at work; the corrections below can help."] },
  { id: "property", label: "Property & Assets", short: "Property", asks: "Security, holding on to assets and long-term stability.",
    w: { bag: 2, umbrella: 2, triangle: 1.5, steady: 1.5, slant: 0.5, cocoon: 0.5, spacing: 0.5, runway: 1 },
    bands: ["Strongly favourable. A saver's, builder's signature: strong instincts for owning and keeping assets.", "Favourable. Security-minded and orderly; holding property and assets is well supported.", "Balanced. Neutral on assets: neither a hoarder nor a spender. Planning would help.", "Room to grow. Unhurried decisions and tidy paperwork may suit property matters well.", "Gentle focus. Going slowly, keeping records and seeking good advice may help assets feel more secure."] },
  { id: "marriage", label: "Marriage & Partnership", short: "Marriage", asks: "Warmth, closeness and steadiness with a life partner.",
    w: { slant: 2.5, closing: 1.5, spacing: 1.5, cocoon: 1.5, cancel: 1, lower: 1, connect: 0.5, legible: 0.5, steady: 1, embellish: 1, dotAfter: 0.5 },
    bands: ["Strongly favourable. Warm, open and steady: the signs suggest a loyal, expressive partner.", "Favourable. Affectionate and balanced; a good base for a lasting bond.", "Balanced. Caring but measured; sharing feelings out loud would strengthen the bond.", "Room to grow. A little more openness may bring closeness; make space for honest talks.", "Gentle focus. A protective style shows; patience and open, kind words may help warmth flow."] },
  { id: "relations", label: "Family & Friends", short: "Family", asks: "Ease with people, openness and trust.",
    w: { slant: 2, spacing: 2, style: 0.5, legible: 1.5, closing: 1, size: 0.5, connect: 0.5, embellish: 1, rhythm: 0.5, cocoon: 1 },
    bands: ["Strongly favourable. Open, easy to know and easy to like; relationships are likely to feel supportive.", "Favourable. Friendly and trusting; people are likely to feel comfortable around you.", "Balanced. Pleasant but selective; closeness grows with time.", "Room to grow. Some reserve is visible; reaching out first may ease it.", "Gentle focus. A private nature shows; a few trusted people and clear words may help."] },
  { id: "health", label: "Vitality & Stamina", short: "Vitality", asks: "Energy, routine and stress. This is not a medical reading.",
    w: { lower: 2, weight: 1.5, runway: 1.5, closing: 1.5, steady: 2, rhythm: 1.5, speed: 0.5, cancel: 1, cocoon: 0.5 },
    bands: ["Strongly favourable. Energy and steadiness show well: good drive and resilience are indicated.", "Favourable. Healthy energy and routine; stamina looks dependable.", "Balanced. Energy is average; regular sleep and rest keep the good signs showing.", "Room to grow. Energy may feel uneven at times; a steady pace and good rest may help.", "Gentle focus. A calmer routine and good rest may restore energy. This is not a medical reading; for any health concern, see a doctor."] },
  { id: "legal", label: "Disputes & Legal Matters", short: "Disputes", asks: "How smoothly conflicts and paperwork tend to go. Higher means smoother.",
    w: { cancel: 1.5, cocoon: 1.5, embellish: 1.5, legible: 1.5, dotAfter: 1, steady: 1.5, underline: 0.5, spacing: 0.5, runway: 1 },
    bands: ["Strongly favourable. Clear, open and careful: disputes are unlikely to find a foothold, and paperwork stays tidy.", "Favourable. A straightforward style that tends to avoid conflict.", "Balanced. Average; read what you sign and keep copies.", "Room to grow. Staying calm and putting things in writing may help conversations go smoothly.", "Gentle focus. A calm tone and good advice before signing may help matters stay smooth."] },
  { id: "image", label: "Reputation & Confidence", short: "Image", asks: "The face shown to the world and the respect it earns.",
    w: { size: 2, initial: 1.5, underline: 1.5, place: 0.5, legible: 1, closing: 1, embellish: 1, runway: 1, slant: 0.5 },
    bands: ["Strongly favourable. A confident, recognisable public image that tends to earn respect.", "Favourable. Self-assured without overdoing it; people notice you in a good way.", "Balanced. A modest image; a firmer first letter or underline would add presence.", "Room to grow. A quiet image shows; clearer strokes may help others see your worth.", "Gentle focus. Self-doubt may be present; visible small wins may lift how you are seen."] },
  { id: "mind", label: "Mind & Communication", short: "Mind", asks: "Thinking, imagination and how clearly you express yourself.",
    w: { legible: 2, connect: 1.5, style: 1, upper: 2, rhythm: 1.5, steady: 1, triangle: 1, mountain: 0.5, cancel: 0.5, spacing: 0.5 },
    bands: ["Strongly favourable. Quick, clear and imaginative, with good flow between ideas.", "Favourable. A clear thinker who can express ideas well.", "Balanced. Practical thinking; add one creative habit to widen the picture.", "Room to grow. Slowing down and writing ideas out may bring clarity.", "Gentle focus. Simplifying, speaking plainly and resting the mind may help."] },
];

export interface Contribution { id: string; name: string; value: number; weight: number; c: number; ind: Indicator }
export interface AreaScore { def: AreaDef; r: number; stars: number; pct: number; band: number; label: string; text: string; up: Contribution[]; down: Contribution[]; matrix: Contribution[] }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const half = (v: number) => Math.round(v * 2) / 2;
const LABELS = ["Very favourable", "Favourable", "Balanced", "Room to grow", "Gentle focus"];

/** Value of each sign from -1 (caution) to +1 (favourable), or null when it was not measured. */
export function signValue(i: Indicator, m: Metrics): number | null {
  if (i.status === "Not assessed") return null;
  if (i.val != null) return i.val;
  const part = i.status === "Partially present";
  if (i.status === "Absent") return 0;
  if (i.lean === "good") return part ? 0.5 : 1;
  if (i.lean === "watch") return part ? -0.6 : -1;
  switch (i.id) {
    case "umbrella": return part ? 0.15 : 0.3;
    case "mountain": return part ? 0.1 : 0.4;
    case "size": return m.midRel > 0.22 ? 0.7 : m.midRel >= 0.1 ? 0.4 : -0.1;
    case "weight": return i.evidence.startsWith("Heavy") ? 0.6 : i.evidence.startsWith("Light") ? -0.3 : 0.3;
    case "slant": return -0.2;
    case "spacing": return -0.2;
    case "connect": return 0.1;
    case "closing": return 0.1;
    case "dotAfter": return 0.3;
    case "embellish": return 0.1;
    case "rhythm": return 0;
    case "style": return 0.2;
    case "speed": return 0.1;
    default: return 0;
  }
}

export function scoreAreas(list: Indicator[], m: Metrics, over?: Record<string, number>, defs: AreaDef[] = PREDICT): { areas: AreaScore[]; overall: AreaScore; values: Map<string, number> } {
  const values = new Map<string, number>();
  for (const i of list) {
    let v = signValue(i, m);
    const o = over?.[i.id];
    if (o != null) v = Math.max(v ?? -2, o);
    if (v != null) values.set(i.id, v);
  }
  const byId = new Map(list.map((i) => [i.id, i]));
  const areas: AreaScore[] = defs.map((def) => {
    let num = 0, den = 0;
    const matrix: Contribution[] = [];
    for (const [id, w] of Object.entries(def.w)) {
      const ind = byId.get(id), v = values.get(id);
      if (!ind || v == null) continue;
      num += w * v; den += w;
      matrix.push({ id, name: ind.name, value: v, weight: w, c: w * v, ind });
    }
    const r = num / (den + 1.5);
    return finish(def, r, matrix);
  });
  const avgR = areas.reduce((a, s) => a + s.r, 0) / areas.length;
  const oDef: AreaDef = { id: "overall", label: "Overall Signature", short: "Overall", asks: "All life areas together.", w: {},
    bands: ["Strongly favourable overall. The signature reads as confident, balanced and well-aimed.", "Favourable overall. More strengths than cautions, with a few strokes worth polishing.", "Balanced overall. Strengths and cautions are in similar measure; small changes can tip it.", "Room to grow overall. A few strokes can be polished; the corrections below are worth a try.", "Gentle focus overall. Start with the corrections below, one small step at a time, and be kind to yourself."] };
  const all = areas.flatMap((a) => a.matrix);
  const agg = new Map<string, Contribution>();
  for (const c of all) { const p = agg.get(c.id); if (p) p.c += c.c; else agg.set(c.id, { ...c }); }
  const overall = finish(oDef, avgR, [...agg.values()]);
  return { areas, overall, values };
}

function finish(def: AreaDef, r: number, matrix: Contribution[]): AreaScore {
  const stars = half(clamp(3 + 2.4 * r, 1, 5));
  const band = stars >= 4.5 ? 0 : stars >= 3.5 ? 1 : stars >= 2.5 ? 2 : stars >= 1.5 ? 3 : 4;
  const up = matrix.filter((c) => c.c > 0.05).sort((a, b) => b.c - a.c).slice(0, 3);
  const down = matrix.filter((c) => c.c < -0.05).sort((a, b) => a.c - b.c).slice(0, 2);
  return { def, r, stars, pct: Math.round((stars / 5) * 100), band, label: LABELS[band], text: def.bands[band], up, down, matrix };
}

/** Personality-style percentage meters. 50 is neutral. */
export const TRAITS: { id: string; label: string; w: Record<string, number> }[] = [
  { id: "confidence", label: "Confidence", w: { size: 2, initial: 1.5, underline: 1.5, closing: 1, cancel: 1.5, runway: 1 } },
  { id: "warmth", label: "Emotional warmth", w: { slant: 3, spacing: 1, closing: 1, cocoon: 1.5, lower: 0.5 } },
  { id: "ambition", label: "Ambition", w: { runway: 2, mountain: 1.5, initial: 1, underline: 1, upper: 1, size: 0.5 } },
  { id: "security", label: "Saving & security", w: { bag: 3, umbrella: 1.5, triangle: 1.5, cocoon: 0.5 } },
  { id: "clarity", label: "Clarity & honesty", w: { legible: 2.5, embellish: 1.5, connect: 1, rhythm: 1 } },
  { id: "stability", label: "Steadiness", w: { steady: 3, rhythm: 1.5, runway: 1, weight: 0.5 } },
  { id: "energy", label: "Energy & drive", w: { lower: 2, weight: 1.5, speed: 0.5, runway: 1, closing: 1 } },
  { id: "imagination", label: "Imagination", w: { upper: 3, connect: 1, rhythm: 0.5 } },
];

export function traitScores(values: Map<string, number>): { id: string; label: string; pct: number }[] {
  return TRAITS.map((t) => {
    let num = 0, den = 0;
    for (const [id, w] of Object.entries(t.w)) { const v = values.get(id); if (v == null) continue; num += w * v; den += w; }
    const r = num / (den + 1);
    return { id: t.id, label: t.label, pct: Math.round(clamp(50 + 55 * r * 1.4, 4, 98)) };
  });
}
