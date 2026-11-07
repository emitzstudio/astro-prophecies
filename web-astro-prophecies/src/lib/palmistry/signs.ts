/**
 * Palmistry readings built from the measured lines and mounts.
 * Wording is deliberately gentle and tentative ("indicates", "traditionally linked with"), never alarming.
 * Time windows are approximate and follow a 70-year scale along each line, as popularised by Cheiro.
 */
import type { AreaDef } from "../graphology/scoring";
import type { Indicator } from "../graphology/symbols";
import { LINES, MOUNTS } from "./template";
import type { HandFit, LineFit } from "./measure";

export type HandId = "left" | "right";
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** 0..1 strength of a line: how clearly marked and how continuous. */
export const lineValue = (f: LineFit) => clamp(0.2 + 0.8 * (0.6 * clamp(f.depth / 0.55, 0, 1) + 0.4 * f.cont), 0, 1);
export const mountValue = (d: number) => (d < 0.06 ? 0.45 : d < 0.22 ? 0.85 : 0.65);

interface LineText { role: string; strong: string; mid: string; soft: string; src: string; fix: string }
export const LINE_TEXT: Record<string, LineText> = {
  life: { role: "Vitality, energy and the rhythm of life's chapters. It does not measure how long a life is.", strong: "A well-marked life line is traditionally linked with good stamina, a warm hold on life and steady recovery after busy spells.", mid: "A moderately marked life line is traditionally linked with a balanced energy that does best with regular rest and routine.", soft: "A lightly marked life line is traditionally linked with a gentle, adaptable energy that flourishes with pacing, sleep and outdoor time.", src: "Cheiro, Language of the Hand (life line)", fix: "Walks, steady sleep and unhurried routines are the classical advice for nourishing this line." },
  head: { role: "Thinking style: how you reason, plan and express ideas.", strong: "A clear head line is traditionally linked with focused thinking, good judgement and the ability to see a plan through.", mid: "A moderately marked head line is traditionally linked with practical, flexible thinking that benefits from writing ideas down.", soft: "A softly marked head line is traditionally linked with an intuitive, feeling-led way of thinking that shines when given quiet time.", src: "Benham, The Laws of Scientific Hand Reading (head line)", fix: "Journaling, reading and one calm hour a day are the classical suggestions for clear thinking." },
  heart: { role: "Emotional style: how you give and receive affection.", strong: "A clear heart line is traditionally linked with sincere, expressive affection and loyal bonds.", mid: "A moderately marked heart line is traditionally linked with a warm but private way of caring.", soft: "A softly marked heart line is traditionally linked with a gentle, reserved heart that opens with trust and time.", src: "Cheiro, Language of the Hand (heart line)", fix: "Shared meals, kind words and time with loved ones are the classical advice to nourish this line." },
  fate: { role: "Direction in work and life: how much you follow a set path or build your own.", strong: "A clear fate line is traditionally linked with a strong sense of purpose and a steady path in work.", mid: "A moderately marked fate line is traditionally linked with a path that grows through effort and well-timed choices.", soft: "A faint or absent fate line is traditionally read as a self-made path: flexible, open to many directions and free of a fixed track.", src: "Cheiro, Language of the Hand (line of Saturn / fate)", fix: "Writing down a one-year goal is the classical suggestion for steadying this line." },
  sun: { role: "Recognition, creativity and the joy that comes with your work.", strong: "A clear Sun line is traditionally linked with talent being noticed and a warm, creative public presence.", mid: "A moderately marked Sun line is traditionally linked with recognition that builds gradually through consistent work.", soft: "A faint Sun line is traditionally read as quiet, private talent that grows when shared a little at a time.", src: "Cheiro, Language of the Hand (line of Apollo)", fix: "Sharing creative work with others is the classical suggestion for brightening this line." },
  merc: { role: "Wellbeing habits and business sense (the Mercury line). It is not a medical reading.", strong: "A clear Mercury line is traditionally linked with good habits, quick wit and a head for trade.", mid: "A moderately marked Mercury line is traditionally linked with practical wellbeing habits and steady business instincts.", soft: "A faint or absent Mercury line is very common and is traditionally read as an easygoing constitution.", src: "Benham, The Laws of Scientific Hand Reading (line of Mercury)", fix: "Balanced meals and regular movement are the classical advice here." },
};

const MOUNT_TEXT: Record<string, { low: string; mid: string; high: string }> = {
  jup: { low: "A softly raised mount is traditionally linked with a modest, easygoing approach to leading.", mid: "A well-developed mount is traditionally linked with healthy ambition and natural confidence.", high: "A very busy mount is traditionally linked with a strong, energetic drive to lead." },
  sat: { low: "A softly raised mount is traditionally linked with a light, spontaneous outlook.", mid: "A well-developed mount is traditionally linked with patience, responsibility and steadiness.", high: "A very busy mount is traditionally linked with a thoughtful, serious-minded nature." },
  apo: { low: "A softly raised mount is traditionally linked with a quiet creative life.", mid: "A well-developed mount is traditionally linked with charm, creativity and a gift for being appreciated.", high: "A very busy mount is traditionally linked with a vivid, expressive personality." },
  mer: { low: "A softly raised mount is traditionally linked with a thoughtful, listening style.", mid: "A well-developed mount is traditionally linked with good communication and business sense.", high: "A very busy mount is traditionally linked with quick wit and lively conversation." },
  marsU: { low: "A softly raised area is traditionally linked with a gentle, peaceable temperament.", mid: "A well-developed area is traditionally linked with calm courage and resilience.", high: "A very busy area is traditionally linked with spirited determination." },
  marsL: { low: "A softly raised area is traditionally linked with a mild, accommodating nature.", mid: "A well-developed area is traditionally linked with healthy, confident assertiveness.", high: "A very busy area is traditionally linked with vigorous, energetic action." },
  luna: { low: "A softly raised mount is traditionally linked with a practical, grounded outlook.", mid: "A well-developed mount is traditionally linked with imagination and intuition.", high: "A very busy mount is traditionally linked with a rich inner life and creative dreaming." },
  ven: { low: "A softly raised mount is traditionally linked with a calm, self-contained warmth.", mid: "A well-developed mount is traditionally linked with affection, vitality and love of life.", high: "A very busy mount is traditionally linked with a passionate, generous heart." },
};
export const mountText = (id: string, d: number) => { const t = MOUNT_TEXT[id]; return d < 0.06 ? t.low : d < 0.22 ? t.mid : t.high; };
export const mountLabel = (d: number) => (d < 0.06 ? "Smooth" : d < 0.22 ? "Well marked" : "Richly marked");

export interface HandSet { left?: HandFit; right?: HandFit }
const SIGN_AREA: Record<string, Indicator["area"]> = {
  life: "Energy & Drive", head: "Mind & Communication", heart: "Relationships & Emotions", fate: "Career & Leadership", sun: "Confidence & Public Image", merc: "Money & Prosperity",
  jup: "Career & Leadership", sat: "Energy & Drive", apo: "Confidence & Public Image", mer: "Mind & Communication", marsU: "Energy & Drive", marsL: "Energy & Drive", luna: "Mind & Communication", ven: "Relationships & Emotions",
};

/** One sign per line or mount, averaged over the hands that were measured. */
export function palmSigns(h: HandSet): Indicator[] {
  const hands = ([["right", h.right], ["left", h.left]] as [HandId, HandFit | undefined][]).filter((x): x is [HandId, HandFit] => !!x[1]);
  const out: Indicator[] = [];
  for (const ln of LINES) {
    const fits = hands.map(([id, f]) => ({ id, f: f.lines.find((l) => l.id === ln.id)! })).filter((x) => x.f.conf >= 0.1);
    const t = LINE_TEXT[ln.id];
    if (!fits.length) { out.push({ id: ln.id, area: SIGN_AREA[ln.id], name: ln.name, status: "Not assessed", lean: "neutral", evidence: "The photo was too soft or light for this line to be traced.", meaning: t.role }); continue; }
    const v = fits.reduce((a, x) => a + lineValue(x.f), 0) / fits.length;
    const ev = fits.map((x) => `${x.id === "right" ? "Right" : "Left"} hand: ${x.f.depth > 0.45 ? "clearly marked" : x.f.depth > 0.28 ? "moderately marked" : "softly marked"}, ${x.f.cont > 0.85 ? "flowing without breaks" : x.f.cont > 0.55 ? "with a few gentle breaks" : "with several lighter stretches"}`).join("; ");
    out.push({ id: ln.id, area: SIGN_AREA[ln.id], name: ln.name, status: v >= 0.62 ? "Identified" : "Partially present", lean: v >= 0.5 ? "good" : "neutral", val: v >= 0.5 ? 0.35 + v * 0.65 : 0.1 + v * 0.5, evidence: ev + ".", meaning: v >= 0.62 ? t.strong : v >= 0.42 ? t.mid : t.soft, fix: t.fix, src: t.src });
  }
  for (const m of MOUNTS) {
    const fits = hands.map(([, f]) => f.mounts.find((x) => x.id === m.id)!);
    const d = fits.reduce((a, x) => a + x.density, 0) / fits.length;
    out.push({ id: m.id, area: SIGN_AREA[m.id], name: m.name, status: "Identified", lean: "good", val: mountValue(d), evidence: `${mountLabel(d)} surface; traditionally tied to ${m.quality}.`, meaning: mountText(m.id, d), src: "Benham, The Laws of Scientific Hand Reading (mounts)" });
  }
  return out;
}

const band = (a: string, b: string, c: string, d: string, e: string): AreaDef["bands"] => [a, b, c, d, e];
/** The same nine life areas as Graphology, weighted by palm signs. */
export const PALM_AREAS: AreaDef[] = [
  { id: "money", label: "Money & Wealth", short: "Money", asks: "Earning, saving and the way resources are used.", w: { sun: 2, apo: 1.5, mer: 1.5, fate: 1.5, merc: 1, sat: 0.5, jup: 0.5 },
    bands: band("Strongly supported. The palm shows many traditional markers of earning and growing resources.", "Supported. Good markers for earning and steady saving.", "Balanced. Resources tend to grow with planning and patience.", "Room to grow. A simple savings habit may bring extra steadiness.", "Gentle focus. Small, regular saving habits may bring a calm sense of security.") },
  { id: "career", label: "Career & Leadership", short: "Career", asks: "Direction, ambition and standing in work.", w: { fate: 2.5, jup: 2, sun: 1.5, head: 1, sat: 1 },
    bands: band("Strongly supported. A clear sense of direction and leadership is indicated.", "Supported. Purpose and drive are well marked.", "Balanced. Direction grows through effort and well-timed choices.", "Room to grow. A written one-year goal may sharpen direction.", "Gentle focus. A self-made, flexible path is indicated; small steps may build momentum.") },
  { id: "property", label: "Property & Assets", short: "Property", asks: "Stability, holding on to assets and long-term security.", w: { sat: 2, fate: 1.5, life: 1, jup: 0.5, ven: 0.5 },
    bands: band("Strongly supported. Steadiness and a builder's patience are indicated.", "Supported. A settled, patient approach to assets is indicated.", "Balanced. Security grows through steady habits.", "Room to grow. Unhurried decisions may help assets feel more secure.", "Gentle focus. Keeping records and taking advice may bring a feeling of security.") },
  { id: "marriage", label: "Marriage & Partnership", short: "Marriage", asks: "Warmth, loyalty and closeness with a partner.", w: { heart: 3, ven: 2, mer: 1, life: 0.5 },
    bands: band("Strongly supported. Warmth and loyalty are clearly indicated.", "Supported. An affectionate, sincere nature is indicated.", "Balanced. A caring nature that grows in closeness with time.", "Room to grow. A little more openness may deepen closeness.", "Gentle focus. A private heart is indicated; trust and time may help it open.") },
  { id: "relations", label: "Family & Friends", short: "Family", asks: "Ease with people and the strength of bonds.", w: { heart: 2, ven: 1.5, mer: 1, life: 1, luna: 0.5 },
    bands: band("Strongly supported. Easy, warm bonds with others are indicated.", "Supported. Friendly and trusting with people.", "Balanced. Good bonds that deepen with shared time.", "Room to grow. Reaching out first may widen your circle.", "Gentle focus. Small, regular gestures may strengthen your bonds.") },
  { id: "health", label: "Vitality & Stamina", short: "Vitality", asks: "Energy, routine and resilience. This is not a medical reading.", w: { life: 3, merc: 2, ven: 1, marsU: 1 },
    bands: band("Strongly supported. Good stamina and resilience are indicated.", "Supported. Healthy energy and routine are indicated.", "Balanced. Energy does best with regular rest and routine.", "Room to grow. Steady sleep and movement may add vitality.", "Gentle focus. A calm routine and gentle exercise may restore energy; for any health concern, please see a doctor.") },
  { id: "legal", label: "Disputes & Legal Matters", short: "Disputes", asks: "How smoothly differences and paperwork tend to go. Higher means smoother.", w: { head: 1.5, marsU: 1.5, marsL: 1, heart: 0.5, sat: 1, mer: 1 },
    bands: band("Strongly supported. A calm, clear approach that tends to keep matters smooth.", "Supported. A fair, steady temperament is indicated.", "Balanced. Matters tend to go well with clear, written agreements.", "Room to grow. A calm tone and tidy paperwork may help.", "Gentle focus. Taking good advice before signing may keep matters smooth.") },
  { id: "image", label: "Reputation & Confidence", short: "Image", asks: "The face shown to the world and the respect it earns.", w: { sun: 2, apo: 2, jup: 1.5, fate: 1 },
    bands: band("Strongly supported. A bright, respected presence is indicated.", "Supported. Confidence and charm are indicated.", "Balanced. Recognition builds gradually with consistent work.", "Room to grow. Sharing your work may help others see your worth.", "Gentle focus. Quiet talent is indicated; sharing a little at a time may let it shine.") },
  { id: "mind", label: "Mind & Communication", short: "Mind", asks: "Thinking, imagination and how clearly ideas are shared.", w: { head: 3, luna: 1.5, mer: 1.5, apo: 0.5 },
    bands: band("Strongly supported. Clear, imaginative thinking is indicated.", "Supported. A clear thinker who expresses ideas well.", "Balanced. Practical thinking that grows with reading and reflection.", "Room to grow. Writing ideas down may bring clarity.", "Gentle focus. An intuitive thinker is indicated; quiet time may help ideas settle.") },
];

export const PALM_TRAITS: { id: string; label: string; w: Record<string, number> }[] = [
  { id: "confidence", label: "Confidence", w: { jup: 2, sun: 1.5, life: 1.5 } },
  { id: "warmth", label: "Emotional warmth", w: { heart: 3, ven: 2 } },
  { id: "ambition", label: "Ambition", w: { fate: 2, jup: 2, sun: 1 } },
  { id: "security", label: "Saving & security", w: { sat: 2, fate: 1, life: 1 } },
  { id: "clarity", label: "Clarity of mind", w: { head: 3, mer: 1.5 } },
  { id: "stability", label: "Steadiness", w: { life: 2, sat: 2, fate: 1 } },
  { id: "energy", label: "Energy & drive", w: { life: 2.5, marsU: 1, ven: 1 } },
  { id: "imagination", label: "Imagination", w: { luna: 2, apo: 1.5, head: 1 } },
];
export function palmTraits(values: Map<string, number>) {
  return PALM_TRAITS.map((t) => {
    let num = 0, den = 0;
    for (const [id, w] of Object.entries(t.w)) { const v = values.get(id); if (v == null) continue; num += w * v; den += w; }
    return { id: t.id, label: t.label, pct: den ? Math.round(clamp(25 + 70 * (num / den), 8, 96)) : 50 };
  });
}

/** Left and right differ: classical reading is left = inherited gifts, right = what life has shaped. */
export function compareNotes(h: HandSet): { name: string; text: string }[] {
  if (!h.left || !h.right) return [];
  const out: { name: string; text: string }[] = [];
  for (const ln of LINES) {
    const l = h.left.lines.find((x) => x.id === ln.id)!, r = h.right.lines.find((x) => x.id === ln.id)!;
    if (l.conf < 0.1 || r.conf < 0.1) continue;
    const d = lineValue(r) - lineValue(l);
    if (d > 0.18) out.push({ name: ln.name, text: "Marked more clearly on the right hand than the left. In the classical view this is a quality developed through experience and effort." });
    else if (d < -0.18) out.push({ name: ln.name, text: "Marked more clearly on the left hand than the right. In the classical view this is a natural gift with room to be used even more." });
  }
  return out;
}

export interface Window { line: string; from: number; to: number; kind: "change" | "strong"; text: string }
const AGE = 70;
const WIN: Record<string, { change: string; strong: string }> = {
  life: { change: "A window of change in routine, place or pace; traditionally a chapter of fresh direction.", strong: "A period of strong vitality and energy; traditionally a good time to start healthy habits." },
  fate: { change: "A window of change or new direction in work; traditionally linked with a new role, field or way of working.", strong: "A period of steady focus in work; traditionally a time of purposeful progress." },
  sun: { change: "A window where recognition may come in a new form or through a different route.", strong: "A period when talent is traditionally more likely to be noticed and appreciated." },
};
/** Approximate windows (about plus or minus five years) from faint stretches and strongest stretches. */
export function eventWindows(h: HandSet): Window[] {
  const hand = h.right ?? h.left;
  if (!hand) return [];
  const out: Window[] = [];
  for (const ln of LINES.filter((l) => l.timed)) {
    const f = hand.lines.find((x) => x.id === ln.id)!;
    if (f.conf < 0.12) continue;
    for (const w of f.weak.slice(0, 2)) out.push({ line: ln.name, from: Math.round(w.from * AGE), to: Math.round(w.to * AGE), kind: "change", text: WIN[ln.id].change });
    if (f.strong) out.push({ line: ln.name, from: Math.round(f.strong.from * AGE), to: Math.round(f.strong.to * AGE), kind: "strong", text: WIN[ln.id].strong });
  }
  return out.sort((a, b) => a.from - b.from);
}
