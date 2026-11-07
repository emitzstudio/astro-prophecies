/**
 * Reading rules for the Graphology Studio. All wording is original to Astro Prophecies.
 * Every rule is written strengths-first, in the tentative voice of the tradition
 * ("is traditionally linked with"), and none of it is a prediction or a fact about a person.
 */
import type { Metrics } from "./measure";

export interface Statement {
  area: string;
  label: string;
  /** What was measured, in plain words. */
  found: string;
  strength: string;
  edge: string;
}

type Rule = (m: Metrics) => Statement | null;

const deg = (v: number) => `${Math.abs(Math.round(v))}°`;

const slant: Rule = (m) => {
  const s = m.slant;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "slant", label: "Slant", found, strength, edge });
  if (s <= -14) return f(`Leans left (${deg(s)})`, "Traditionally linked with a private, self-reliant temperament: you tend to weigh things quietly before showing your hand.", "Others may read your reserve as distance; a little more spoken warmth can close that gap.");
  if (s < -4) return f(`Leans slightly left (${deg(s)})`, "Linked with a careful, observing nature that does not rush into commitments.", "Can slide into over-thinking before acting.");
  if (s <= 4) return f("Upright", "Linked with an even keel: head and heart are kept in conversation, and decisions tend to be level-headed.", "In moments that call for warmth, being upright can look cool; allow feeling to show.");
  if (s <= 18) return f(`Leans right (${deg(s)})`, "Linked with sociable, responsive energy: you reach toward people and ideas.", "Enthusiasm can outrun patience; pausing before replying helps.");
  return f(`Leans strongly right (${deg(s)})`, "Linked with an expressive, quick-to-engage nature, where feeling leads.", "Strong feeling can colour judgement; a slower second look is a good habit.");
};

const baseline: Rule = (m) => {
  if (m.baseline == null) return null;
  const b = m.baseline;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "baseline", label: "Line direction", found, strength, edge });
  if (b > 3) return f(`Rises to the right (${b.toFixed(1)}°)`, "Linked with optimism and forward momentum: the pen climbs when the mood is hopeful.", "Rising lines can come with over-reaching; build in rest.");
  if (b < -3) return f(`Sinks to the right (${deg(b)})`, "Linked with a sober, realistic outlook that does not overpromise.", "A sinking line often just means tiredness or an unlined page; it says little about character.");
  return f("Close to level", "Linked with steadiness and self-command; you keep a regular pace.", "Steadiness can harden into routine; leave room for the new.");
};

const ending: Rule = (m) => {
  if (m.ending == null) return null;
  const e = m.ending;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "ending", label: "How the writing ends", found, strength, edge });
  if (e > 0.25) return f("Ends lifting upward", "Traditionally linked with finishing on a hopeful note and keeping an eye on the next step.", "Look out for starting more than you can finish.");
  if (e < -0.25) return f("Ends drooping", "Linked with a thoughtful, winding-down manner that closes things off with care.", "May reflect fatigue at the time of writing; try the same sample on a fresh day.");
  return null;
};

const size: Rule = (m) => {
  const r = m.midRel;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "size", label: "Size", found, strength, edge });
  if (r < 0.1) return f("Small compared with the frame", "Linked with focus, concentration and comfort with detail.", "Smallness can go with modesty to a fault; claim your share of the room.");
  if (r <= 0.22) return f("Medium compared with the frame", "Linked with adaptability: you can step forward or step back as the moment asks.", "Easy adaptation can blur what you actually want.");
  return f("Large compared with the frame", "Linked with confidence, visibility and a liking for the big picture.", "Big gestures can overlook small print.");
};

const pressure: Rule = (m) => {
  const p = m.extra.penPressure;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "pressure", label: "Stroke weight", found, strength, edge });
  let level: "light" | "medium" | "heavy";
  let note = "";
  if (p != null) {
    level = p < 0.35 ? "light" : p > 0.65 ? "heavy" : "medium";
    note = " (from your pen's pressure)";
  } else {
    // Weight is estimated from stroke width, and from ink darkness when it is a scan or photo.
    let score = m.strokeRel;
    if (m.darkness != null) score = (score + m.darkness * 0.18) / 2;
    level = score < 0.075 ? "light" : score > 0.14 ? "heavy" : "medium";
    note = " (estimated from the image)";
  }
  if (level === "light") return f(`Light strokes${note}`, "Linked with sensitivity, tact and a fine awareness of atmosphere.", "Delicate energy can tire easily; protect your reserves.");
  if (level === "heavy") return f(`Heavy strokes${note}`, "Linked with intensity, determination and strong commitment.", "Intensity can show as tension; build in release.");
  return f(`Even strokes${note}`, "Linked with balanced vitality, neither forcing nor fading.", "Balance asks you to choose; do not drift between options.");
};

const connect: Rule = (m) => {
  const b = m.breaks;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "connect", label: "Joined or separate", found, strength, edge });
  if (b < 1.3) return f("Mostly joined", "Linked with flowing thought, logic that proceeds step by step, and persistence.", "Can find it hard to stop mid-stream or to switch tracks.");
  if (b <= 3) return f("A mix of joined and separate", "Linked with the useful combination of logic and intuition, using each as needed.", "Switching styles can look inconsistent to others.");
  return f("Mostly separate pieces", "Linked with intuition, independent ideas and original leaps.", "Leaps need a bridge; explain your reasoning to others.");
};

const spacing: Rule = (m) => {
  if (m.gapRel == null) return null;
  const g = m.gapRel;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "spacing", label: "Spacing", found, strength, edge });
  if (g < 0.3) return f("Tightly packed", "Linked with a need for closeness, and with energy that fills the space.", "A crowded line can mean crowding others or yourself; give space.");
  if (g <= 0.9) return f("Comfortable gaps", "Linked with a good sense of personal space, both yours and other people's.", "Comfort with distance can make you slow to reach out.");
  return f("Wide gaps", "Linked with independence and a need for room to think.", "Wide space can read as aloofness; check in with the people who matter.");
};

const zones: Rule = (m) => {
  const u = m.upperRatio, l = m.lowerRatio, d = m.midRatio;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "zones", label: "Upper, middle, lower zones", found, strength, edge });
  const fmt = `Upper ${Math.round(u * 100)}% · middle ${Math.round(d * 100)}% · lower ${Math.round(l * 100)}%`;
  if (u > 0.3 && u >= l) return f(`${fmt}. Tall upper zone`, "The upper zone is traditionally linked with ideas, ideals and aspiration; a tall one points to imagination and a reaching mind.", "Keep one foot on the ground; turn ideals into small dated steps.");
  if (l > 0.3 && l > u) return f(`${fmt}. Deep lower zone`, "The lower zone is traditionally linked with drive, instinct and practical appetite; a deep one points to vitality and a hands-on streak.", "Strong appetite benefits from a pause before choosing.");
  if (d >= 0.6) return f(`${fmt}. Middle zone dominates`, "The middle zone is linked with everyday life and social presence; a dominant one points to a here-and-now focus.", "Make time for the longer view above and the deeper drives below.");
  return f(`${fmt}. Zones in proportion`, "Balanced zones are linked with a rounded personality that gives ideas, daily life and drives their turn.", "Balance is only a starting point; ask which zone you want to grow.");
};

const underline: Rule = (m) => {
  if (!m.underline) return null;
  return {
    area: "underline", label: "Underline", found: "A long line under the writing",
    strength: "Traditionally linked with a wish to stand firmly behind your name and to give emphasis to who you are.",
    edge: "Needing the emphasis can quietly point to wanting recognition; give yourself some.",
  };
};

const placement: Rule = (m) => {
  const L = m.margins.left, R = m.margins.right;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "placement", label: "Placement on the page", found, strength, edge });
  if (L < 0.12 && R > 0.35) return f("Starts near the left edge", "Traditionally linked with anchoring in the past and with loyalty to what is familiar.", "Looking back is a comfort; check you are also stepping forward.");
  if (R < 0.12 && L > 0.35) return f("Runs toward the right edge", "Linked with eagerness toward the future and the people ahead.", "Eagerness may skip over preparation.");
  if (Math.abs(L - R) < 0.15) return f("Sits near the centre", "Linked with balance between past and future, and a measured presence.", "Staying in the middle can avoid commitment; pick a side when it matters.");
  return f("Off to one side", "Placement on the page is a small clue only.", "Do not over-read the position; try the same writing on a few pages.");
};

const tempo: Rule = (m) => {
  const v = m.extra.speed;
  if (v == null) return null;
  const f = (found: string, strength: string, edge: string): Statement => ({ area: "tempo", label: "Writing speed", found, strength, edge });
  if (v > 1.6) return f("Written quickly", "Linked with quick thinking and impatience for dead time.", "Speed can cost accuracy; slow down where details matter.");
  if (v < 0.5) return f("Written slowly", "Linked with deliberation, care and thoroughness.", "Slowness can tip into hesitation; trust your first decent answer.");
  return f("Moderate speed", "Linked with a workable balance of care and pace.", "A middle pace is easy to keep; try a stretch goal.");
};

export const RULES: Record<string, Rule> = { slant, baseline, ending, size, pressure, connect, spacing, zones, underline, placement, tempo };

export interface School {
  id: string;
  name: string;
  tagline: string;
  lineage: string;
  areas: string[];
}

export const SCHOOLS: School[] = [
  {
    id: "trait", name: "Trait-Stroke Method", tagline: "Single features, read one at a time",
    lineage: "Our own method. It rests on an idea shared by many schools: that individual features such as slant, size and weight can be read separately and then put together.",
    areas: ["slant", "baseline", "ending", "size", "pressure", "connect", "spacing"],
  },
  {
    id: "genres", name: "Classical Seven Genres", tagline: "Seven families of writing signs",
    lineage: "The French tradition of Jules Crépieux-Jamin (late 1800s), which sorts writing into seven families (dimension, form, speed, pressure, direction, continuity, order). This studio can only measure some of them.",
    areas: ["size", "spacing", "tempo", "pressure", "baseline", "ending", "slant", "connect", "placement"],
  },
  {
    id: "zonal", name: "Zonal reading", tagline: "Upper, middle and lower",
    lineage: "The Swiss tradition of Max Pulver, who read the page as a symbolic space: above, the mind; the middle, daily life; below, the drives.",
    areas: ["zones", "size", "pressure", "slant", "placement"],
  },
  {
    id: "signature", name: "Signature deep-dive", tagline: "How you present your name",
    lineage: "General signature practice: the signature is read as the face you show the world, set against ordinary writing (the private self).",
    areas: ["size", "slant", "baseline", "ending", "underline", "connect", "placement", "zones", "pressure"],
  },
];

/** The seven families of the classical tradition and which of our measures feed each. */
export const GENRES: { id: string; name: string; areas: string[]; note?: string }[] = [
  { id: "dimension", name: "Dimension", areas: ["size", "spacing"] },
  { id: "form", name: "Form", areas: [], note: "Rounded or angular forms need a trained eye and are not measured here." },
  { id: "speed", name: "Speed", areas: ["tempo"], note: "Speed is only known from the drawing pad; a picture cannot show how fast it was written." },
  { id: "pressure", name: "Pressure", areas: ["pressure"] },
  { id: "direction", name: "Direction", areas: ["baseline", "ending", "slant"] },
  { id: "continuity", name: "Continuity", areas: ["connect"] },
  { id: "order", name: "Order", areas: ["placement"], note: "Order also includes margins and line spacing across a full page." },
];

export function read(areas: string[], m: Metrics): Statement[] {
  return areas.map((a) => RULES[a]?.(m) ?? null).filter((s): s is Statement => !!s);
}

export const SOURCES = [
  { cite: "Crépieux-Jamin, J. (1888). L'écriture et le caractère. Paris.", use: "Origin of the seven families of writing signs." },
  { cite: "Klages, L. (1917). Handschrift und Charakter. Leipzig.", use: "Early German treatment of rhythm and form level in handwriting." },
  { cite: "Pulver, M. (1931). Symbolik der Handschrift. Zürich.", use: "Origin of the upper, middle and lower zone reading." },
  { cite: "Beyerstein, B. L. & Beyerstein, D. F. (eds.) (1992). The Write Stuff: Evaluations of Graphology. Prometheus Books.", use: "Critical evaluations of the evidence for and against graphology." },
  { cite: "Driver, R. W., Buckley, M. R. & Frink, D. D. (1996). Should we write off graphology? International Journal of Selection and Assessment, 4(2), 78-86.", use: "Review of research on graphology in hiring." },
];
