/**
 * Money and Persona signs: a modern signature-symbolism catalogue (not a classical school).
 * Every sign is detected with a simple shape test on the ink mask, and reported as
 * Identified / Partially present / Absent / Not assessed with honest wording.
 * Meanings are symbolic traditions for reflection. They are not financial advice or predictions.
 */
import type { Metrics } from "./measure";

export type Status = "Identified" | "Partially present" | "Absent" | "Not assessed";
export type Lean = "good" | "watch" | "neutral";

export const AREAS = [
  { id: "Money & Prosperity", blurb: "How you hold, spend and grow what you earn." },
  { id: "Career & Leadership", blurb: "How you lead, push ahead and carry authority." },
  { id: "Confidence & Public Image", blurb: "The face you show the world." },
  { id: "Relationships & Emotions", blurb: "How you warm to people and let them near." },
  { id: "Mind & Communication", blurb: "How you think, speak and imagine." },
  { id: "Energy & Drive", blurb: "How much push you bring, and how hard you press." },
  { id: "Strokes to Refine", blurb: "Strokes this tradition links with stress or self-doubt, each with a gentle stroke to try instead." },
] as const;
export type Area = (typeof AREAS)[number]["id"];

export interface Rect { x: number; y: number; w: number; h: number }
export interface Line { x1: number; y1: number; x2: number; y2: number }

export interface Indicator {
  id: string;
  area: Area;
  name: string;
  status: Status;
  lean: Lean;
  evidence: string;
  meaning: string;
  /** Optional ready-made value (-1..1) for readings that grade a sign directly (used by Palmistry). */
  val?: number;
  /** Only for signs that lean "watch". */
  fix?: string;
  /** Where this reading comes from. */
  src?: string;
  /** Where on the picture the sign was found (picture pixels). */
  at?: Rect;
  line?: Line;
}

export interface SymbolInput {
  legibility: "auto" | "easy" | "partly" | "scribble";
  /** Real height of the signature's capital letters in cm, if the user knows it. */
  capCm: number | null;
}

interface Hole { area: number; x0: number; x1: number; y0: number; y1: number; cy: number }

function findHoles(m: Metrics): Hole[] {
  const { box, mask, frameW: fw } = m;
  const bw = box.w + 2, bh = box.h + 2;
  const g = new Uint8Array(bw * bh);
  for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) g[(y + 1) * bw + x + 1] = mask[(box.y + y) * fw + box.x + x];
  const seen = new Uint8Array(bw * bh);
  const fill = (s: number, out: number[]) => {
    const st = [s]; seen[s] = 1;
    while (st.length) {
      const p = st.pop() as number; out.push(p);
      const x = p % bw, y = (p - x) / bw;
      const nb = [x > 0 ? p - 1 : -1, x < bw - 1 ? p + 1 : -1, y > 0 ? p - bw : -1, y < bh - 1 ? p + bw : -1];
      for (const q of nb) if (q >= 0 && !g[q] && !seen[q]) { seen[q] = 1; st.push(q); }
    }
  };
  fill(0, []);
  const minArea = Math.max(20, (0.12 * (m.zones.m2 - m.zones.m1 + 1)) ** 2);
  const holes: Hole[] = [];
  for (let s = 0; s < g.length; s++) {
    if (g[s] || seen[s]) continue;
    const pts: number[] = [];
    fill(s, pts);
    if (pts.length < minArea) continue;
    let x0 = bw, x1 = 0, y0 = bh, y1 = 0, sy = 0;
    for (const p of pts) { const x = p % bw, y = (p - x) / bw; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; sy += y; }
    holes.push({ area: pts.length, x0: x0 - 1 + box.x, x1: x1 - 1 + box.x, y0: y0 - 1 + box.y, y1: y1 - 1 + box.y, cy: sy / pts.length - 1 + box.y });
  }
  return holes;
}

/** Longest ink runs per row between two rows. */
function rowRuns(m: Metrics, from: number, to: number) {
  const { box, mask, frameW: fw } = m;
  const out: { y: number; len: number; s: number; e: number }[] = [];
  for (let y = Math.max(from, box.y); y <= Math.min(to, box.y + box.h - 1); y++) {
    let r = 0, best = 0, bs = 0, be = 0;
    for (let x = box.x; x < box.x + box.w; x++) {
      if (mask[y * fw + x]) { r++; if (r > best) { best = r; bs = x - r + 1; be = x; } } else r = 0;
    }
    out.push({ y, len: best, s: bs, e: be });
  }
  return out;
}

function bands(runs: { y: number; len: number; s: number; e: number }[], minLen: number) {
  const bs: { s: number; e: number; y: number }[] = [];
  let last = -9;
  for (const r of runs) {
    if (r.len < minLen) continue;
    if (r.y - last > 2) bs.push({ s: r.s, e: r.e, y: r.y });
    last = r.y;
  }
  return bs;
}

function peaks(m: Metrics) {
  const { box, mask, frameW: fw } = m;
  const midH = m.zones.m2 - m.zones.m1 + 1;
  const top = new Array<number>(box.w).fill(box.h);
  for (let x = 0; x < box.w; x++) for (let y = 0; y < box.h; y++) if (mask[(box.y + y) * fw + box.x + x]) { top[x] = y; break; }
  const r = Math.max(3, Math.round(0.3 * midH));
  const found: { x: number; prom: number; width: number }[] = [];
  for (let x = r; x < box.w - r; x++) {
    if (top[x] >= box.h) continue;
    let ok = true, lMax = top[x], rMax = top[x];
    for (let d = 1; d <= 2 * r && ok; d++) {
      const l = top[Math.max(0, x - d)], rr = top[Math.min(box.w - 1, x + d)];
      if (d <= r && (l < top[x] || rr < top[x])) ok = false;
      lMax = Math.max(lMax, Math.min(l, box.h - 1)); rMax = Math.max(rMax, Math.min(rr, box.h - 1));
    }
    if (!ok) continue;
    const prom = Math.min(lMax, rMax) - top[x];
    if (prom < 0.3 * midH) continue;
    if (found.length && x - found[found.length - 1].x < r) continue;
    let w = 1;
    for (let d = 1; x - d >= 0 && top[x - d] <= top[x] + prom / 2; d++) w++;
    for (let d = 1; x + d < box.w && top[x + d] <= top[x] + prom / 2; d++) w++;
    found.push({ x, prom, width: w });
  }
  return found;
}

const mk = (area: Area, id: string, name: string, status: Status, lean: Lean, evidence: string, meaning: string, x: { fix?: string; at?: Rect; line?: Line } = {}): Indicator => ({ area, id, name, status, lean, evidence, meaning, ...x });
const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
const holeRect = (h: Hole) => R(h.x0, h.y0, h.x1 - h.x0 + 1, h.y1 - h.y0 + 1);

function inkBounds(m: Metrics, x0: number, x1: number) {
  const { box, mask, frameW: fw } = m;
  let y0 = Infinity, y1 = -1;
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = x0; x <= x1; x++) if (mask[y * fw + x]) { if (y < y0) y0 = y; if (y > y1) y1 = y; break; }
  }
  return y1 < 0 ? null : { y0, y1 };
}

export function indicators(m: Metrics, inp: SymbolInput): Indicator[] {
  const out: Indicator[] = [];
  const { box, zones } = m;
  const midH = zones.m2 - zones.m1 + 1;
  const holes = findHoles(m);
  const lowerHoles = holes.filter((h) => h.cy > zones.m2 && h.area >= (0.25 * midH) ** 2);
  const roundish = (h: Hole) => h.area / ((h.x1 - h.x0 + 1) * (h.y1 - h.y0 + 1));
  const bellies = holes.filter((h) => h.x1 < box.x + box.w * 0.35 && h.y1 - h.y0 >= box.h * 0.45 && h.area >= (0.3 * midH) ** 2);
  const bags = [...lowerHoles, ...bellies].filter((h) => roundish(h) >= 0.55);
  const lowerRect = R(box.x, zones.m2, box.w, Math.max(4, box.y + box.h - zones.m2));
  const upperRect = R(box.x, box.y, box.w, Math.max(4, zones.m1 - box.y));
  const MP: Area = "Money & Prosperity";

  // Money bag
  if (bags.length) {
    out.push(mk(MP, "bag", "The Money Bag", "Identified", "good",
      `${bags.length} large, rounded, fully closed loop${bags.length > 1 ? "s" : ""} found in the ${lowerHoles.length ? "lower zone" : "opening letter"}.`,
      "A sealed, generous loop stands for holding on to what you earn: a saver's instinct and good follow-through.", { at: holeRect(bags[0]) }));
  } else if (m.lowerRatio > 0.15) {
    out.push(mk(MP, "bag", "The Money Bag", "Partially present", "watch",
      "There are lower-zone strokes, but no large, closed, rounded loop was found: they look flat or open at the bottom.",
      "An open or flat loop is traditionally read as money slipping through: spending on impulse, or giving more than you keep.",
      { fix: "When your name has a g, j, y or z (or a round capital like S, B or O), draw the loop full, round and fully closed, ending where it began. Practise ten slow signatures a day for 21 days.", at: lowerRect }));
  } else if (holes.length === 0) {
    out.push(mk(MP, "bag", "The Money Bag", "Absent", "neutral", "No lower-zone loops or large closed belly were found, so this sign cannot be read.", "With no lower loops there is little to read for this sign. It does not mean anything negative."));
  } else {
    out.push(mk(MP, "bag", "The Money Bag", "Partially present", "neutral", "Closed loops exist but they are small or not round.", "A modest holding instinct. Larger, rounder loops would make this sign stronger.", { at: holeRect(holes[0]) }));
  }

  // Umbrella
  const topRuns = rowRuns(m, box.y, box.y + Math.floor(box.h * 0.3));
  const topBest = topRuns.reduce((a, r) => (r.len > a.len ? r : a), { y: box.y, len: 0, s: box.x, e: box.x });
  const um = topBest.len / box.w;
  const umbrellaOk = m.upperRatio > 0.1 || box.h > 1.5 * midH;
  const umAt = R(topBest.s, topBest.y - 4, topBest.len, 9);
  if (um >= 0.6 && umbrellaOk) out.push(mk(MP, "umbrella", "The Money Umbrella", "Identified", "neutral", `A long stroke over the top spans about ${Math.round(um * 100)}% of the signature's width.`, "Read as a strong need for financial security: careful with risk, and shielding yourself from criticism.", { at: umAt }));
  else if (um >= 0.4 && umbrellaOk) out.push(mk(MP, "umbrella", "The Money Umbrella", "Partially present", "neutral", `A stroke over part of the top spans about ${Math.round(um * 100)}% of the width.`, "A mild leaning toward security-seeking and caution.", { at: umAt }));
  else out.push(mk(MP, "umbrella", "The Money Umbrella", "Absent", "neutral", "No canopy stroke over the name.", "Read as open, a little exposed, or strongly self-reliant: you do not hide behind cover."));

  // Triangle
  const tris = holes.filter((h) => { const r = roundish(h), a = (h.x1 - h.x0 + 1) / (h.y1 - h.y0 + 1); return r >= 0.36 && r <= 0.64 && a >= 0.5 && a <= 3; });
  const tight = tris.filter((h) => roundish(h) >= 0.42 && roundish(h) <= 0.58);
  if (tight.length) out.push(mk(MP, "triangle", "The Money Triangle", "Identified", "good", `${tight.length} enclosed three-sided space${tight.length > 1 ? "s" : ""} found.`, "Read as analytical planning, a strategic eye for investment, and orderly accumulation.", { at: holeRect(tight[0]) }));
  else if (tris.length) out.push(mk(MP, "triangle", "The Money Triangle", "Partially present", "neutral", "An enclosed space that is roughly triangular was found; the shape is not clean.", "A hint of analytical, planned thinking about money.", { at: holeRect(tris[0]) }));
  else out.push(mk(MP, "triangle", "The Money Triangle", "Absent", "neutral", "No enclosed triangular space found.", "Nothing to read here. Many signatures have no triangle."));

  // Mountain
  const pk = peaks(m);
  if (pk.length >= 2) {
    const sharp = pk.filter((p) => p.width / p.prom < 0.7).length;
    const pointed = sharp > pk.length / 2;
    out.push(mk(MP, "mountain", "The Money Mountain", "Identified", "neutral", `${pk.length} rising peaks in the top outline; most look ${pointed ? "pointed" : "rounded"}.`,
      pointed ? "Pointed peaks are read as professional ambition, competitive drive and a climb in earnings." : "Rounded arches are read as a collaborative, methodical way of working.",
      { at: R(box.x + pk[0].x - 6, box.y, pk[pk.length - 1].x - pk[0].x + 12, Math.round(box.h * 0.5)) }));
  } else if (pk.length === 1) {
    out.push(mk(MP, "mountain", "The Money Mountain", "Partially present", "neutral", "Only one clear peak in the top outline.", "Not enough peaks to read ambition or working style from this sign.", { at: R(box.x + pk[0].x - 8, box.y, 16, Math.round(box.h * 0.5)) }));
  } else out.push(mk(MP, "mountain", "The Money Mountain", "Absent", "neutral", "No clear M, N or W peaks found in the top outline.", "Not enough peaks to read ambition or working style from this sign."));

  // Runway
  const b = m.baseline;
  const runLine = (v: number): Line => {
    const cy = (zones.m1 + zones.m2) / 2, dy = Math.tan((v * Math.PI) / 180) * (box.w / 2);
    return { x1: box.x, y1: cy + dy, x2: box.x + box.w, y2: cy - dy };
  };
  if (b == null) out.push(mk(MP, "runway", "The Rising Runway", "Not assessed", "neutral", "The signature is too short to fit a line through.", "A longer sample is needed to measure the slope."));
  else if (b > 35) out.push(mk(MP, "runway", "The Rising Runway", "Identified", "watch", `Rises about ${Math.round(b)}° to the right, steeper than 35°.`, "Read as over-ambition: goals set higher than the ground beneath them.", { fix: "Ease the finishing stroke so the whole signature climbs about 15° to 25° from first letter to last, in one relaxed motion.", line: runLine(b) }));
  else if (b >= 10 && b <= 30) out.push(mk(MP, "runway", "The Rising Runway", "Identified", "good", `A steady rise of about ${Math.round(b)}°.`, "Read as optimism, drive and growth.", { line: runLine(b) }));
  else if (b > 30) out.push(mk(MP, "runway", "The Rising Runway", "Partially present", "neutral", `Rises about ${Math.round(b)}°, near the upper edge.`, "Strong drive; keep an eye on pace.", { line: runLine(b) }));
  else if (b >= 3) out.push(mk(MP, "runway", "The Rising Runway", "Partially present", "neutral", `A gentle rise of about ${b.toFixed(1)}°.`, "Quiet optimism. A little more lift would read as stronger drive.", { line: runLine(b) }));
  else if (b < -3) out.push(mk(MP, "runway", "The Rising Runway", "Identified", "watch", `Slopes down about ${Math.abs(Math.round(b))}° to the right.`, "Read as tiredness, pessimism or passing stress. Mood and the day affect this a lot.", { fix: "Sign on a level desk with the paper straightened, and lift the last letter slightly so the end sits a touch higher than the start, about 10° to 15°.", line: runLine(b) }));
  else out.push(mk(MP, "runway", "The Rising Runway", "Absent", "neutral", "The signature runs almost level.", "Read as steadiness and self-command, without a strong upward push."));

  // ───── Career & Leadership
  const CL: Area = "Career & Leadership";
  const ur = rowRuns(m, box.y + Math.floor(box.h * 0.55), box.y + box.h - 1);
  const ub = bands(ur, box.w * 0.5);
  if (ub.length >= 2) out.push(mk(CL, "underline", "The Supporting Underline", "Identified", "watch", "Two long lines under the signature.", "A double underline is read as insecurity or a craving for extra validation.", { fix: "Use one firm, straight line from under your first letter to under your last. One is enough.", at: R(ub[0].s, ub[0].y - 3, ub[0].e - ub[0].s + 1, ub[ub.length - 1].y - ub[0].y + 7) }));
  else if (ub.length === 1) {
    const u = ub[0], firm = u.s <= box.x + box.w * 0.25 && u.e >= box.x + box.w * 0.75;
    out.push(mk(CL, "underline", "The Supporting Underline", firm ? "Identified" : "Partially present", firm ? "good" : "neutral",
      firm ? "One long line runs from near the first letter to near the last." : "One line sits under part of the signature only.",
      firm ? "Read as self-confidence, leadership and self-reliance." : "Read as a wish to underline some part of yourself, without a full commitment.", { at: R(u.s, u.y - 3, u.e - u.s + 1, 8) }));
  } else out.push(mk(CL, "underline", "The Supporting Underline", "Absent", "neutral", "No underline found.", "Nothing to read here."));

  const fx1 = Math.min(box.x + box.w - 1, box.x + Math.max(6, Math.round(box.w * 0.18)));
  const ini = inkBounds(m, box.x, fx1);
  if (ini) {
    const ih = ini.y1 - ini.y0 + 1;
    const rect = R(box.x, ini.y0, fx1 - box.x + 1, ih);
    if (ih >= 0.85 * box.h && ih >= 1.7 * midH) out.push(mk(CL, "initial", "The Dominant Initial", "Identified", "good", "The first letter is far taller than the rest of the name.", "Read as pride in your name, a leader's presence and a wish to be recognised for who you are.", { at: rect }));
    else if (ih >= 1.3 * midH) out.push(mk(CL, "initial", "The Dominant Initial", "Partially present", "neutral", "The first letter stands somewhat taller than the rest.", "A mild sense of self-importance in the healthy sense: you like to lead off.", { at: rect }));
    else out.push(mk(CL, "initial", "The Dominant Initial", "Absent", "neutral", "The first letter is about the same size as the rest.", "Read as even and modest: you let the whole name speak, not just the start."));
  }

  // ───── Confidence & Public Image
  const CP: Area = "Confidence & Public Image";
  const cm = inp.capCm;
  const sizeBy = cm != null ? (cm > 2 ? "large" : cm >= 1 ? "medium" : "small") : (m.midRel > 0.22 ? "large" : m.midRel >= 0.1 ? "medium" : "small");
  out.push(mk(CP, "size", "Signature Size", "Identified", "neutral",
    cm != null ? `You gave capitals about ${cm} cm tall: ${sizeBy}.` : `${sizeBy[0].toUpperCase() + sizeBy.slice(1)} compared with its frame (a photo cannot give real centimetres; add your measure above for a closer read).`,
    sizeBy === "large" ? "Read as a strong ego, a wish for recognition and a bold public image." : sizeBy === "small" ? "Read as introverted, concentrated and modest, preferring to stay in the background." : "Read as adaptable, neither shy nor showy."));
  const Lm = m.margins.left, Rm = m.margins.right;
  const pl = Rm < 0.15 && Lm > 0.3 ? "right" : Lm < 0.15 && Rm > 0.3 ? "left" : Math.abs(Lm - Rm) < 0.15 ? "centre" : "other";
  out.push(mk(CP, "place", "Placement", pl === "other" ? "Partially present" : "Identified", "neutral",
    `Left margin ${Math.round(Lm * 100)}%, right margin ${Math.round(Rm * 100)}% of the picture. This depends on how you cropped it, so for a true read use your signature as it sits on a real page.`,
    pl === "right" ? "Far right is read as forward-looking and socially eager." : pl === "left" ? "Far left is read as tied to the past, cautious about moving on." : pl === "centre" ? "Centre is read as wanting the spotlight, for better or worse." : "Not clearly left, right or centre."));

  // ───── Relationships & Emotions
  const RE: Area = "Relationships & Emotions";
  const t = Math.tan((m.slant * Math.PI) / 180), sx = box.x + box.w / 2;
  const slantLine: Line = { x1: sx + (box.h / 2) * t, y1: box.y, x2: sx - (box.h / 2) * t, y2: box.y + box.h };
  if (m.slant > 4) out.push(mk(RE, "slant", "Slant of the Writing", "Identified", "good", `Leans right by about ${m.slant}°.`, "Read as warm, expressive and quick to reach toward people. Feeling leads, and you are easy to connect with.", { line: slantLine }));
  else if (m.slant < -4) out.push(mk(RE, "slant", "Slant of the Writing", "Identified", "neutral", `Leans left by about ${Math.abs(m.slant)}°.`, "Read as private and self-reliant: you weigh things quietly before opening up. Trust comes slowly and then lasts.", { line: slantLine }));
  else out.push(mk(RE, "slant", "Slant of the Writing", "Identified", "good", "Close to upright.", "Read as even-tempered: head and heart are kept in conversation, and you are steady in relationships.", { line: slantLine }));

  if (m.gapRel == null) out.push(mk(RE, "spacing", "Spacing", "Not assessed", "neutral", "Not enough gaps to measure.", "A longer sample is needed."));
  else if (m.gapRel < 0.3) out.push(mk(RE, "spacing", "Spacing", "Identified", "neutral", "Letters are tightly packed.", "Read as a need for closeness and a full, busy energy. Give others a little room."));
  else if (m.gapRel <= 0.9) out.push(mk(RE, "spacing", "Spacing", "Identified", "good", "Comfortable gaps between pieces.", "Read as a good sense of personal space, both yours and other people's."));
  else out.push(mk(RE, "spacing", "Spacing", "Identified", "neutral", "Wide gaps between pieces.", "Read as independent and in need of room to think. Check in with the people who matter."));

  const tx0 = Math.max(box.x, box.x + Math.round(box.w * 0.8));
  const tail = inkBounds(m, tx0, box.x + box.w - 1);
  const tailRect = tail ? R(tx0, tail.y0, box.x + box.w - tx0, tail.y1 - tail.y0 + 1) : undefined;
  const e = m.ending;
  if (e == null) out.push(mk(RE, "closing", "The Closing Stroke", "Not assessed", "neutral", "The signature is too short to compare its ending.", "A longer sample is needed."));
  else if (e > 0.25) out.push(mk(RE, "closing", "The Closing Stroke", "Identified", "good", "The writing ends lifting upward.", "Read as finishing on a hopeful note, with an eye on the next step and the next person.", { at: tailRect }));
  else if (e < -0.25) out.push(mk(RE, "closing", "The Closing Stroke", "Identified", "watch", "The writing ends drooping downward.", "Read as tiredness, a winding-down mood, or a held-back feeling. It may only reflect the day.",
    { fix: "Finish the last letter with a small upward flick, about 10° to 15° above the line, so the signature ends on a lift.", at: tailRect }));
  else out.push(mk(RE, "closing", "The Closing Stroke", "Partially present", "neutral", "The ending stays level.", "Read as steady and measured, neither reaching out nor pulling back.", { at: tailRect }));

  // ───── Mind & Communication
  const MC: Area = "Mind & Communication";
  const L = inp.legibility;
  if (L === "auto") out.push(mk(MC, "legible", "Legibility Index", "Not assessed", "neutral", `Software cannot reliably tell if a stranger could read this (${m.components} separate pieces found). Choose an answer in "Optional details" above.`, "Legibility is judged by a human reader."));
  else if (L === "easy") out.push(mk(MC, "legible", "Legibility Index", "Identified", "good", "You say the letters are easy to read.", "Read as straightforward, transparent communication and comfort in your own skin."));
  else if (L === "partly") out.push(mk(MC, "legible", "Legibility Index", "Partially present", "neutral", "You say it is partly readable.", "Read as a mix: open where it matters, private elsewhere."));
  else out.push(mk(MC, "legible", "Legibility Index", "Identified", "watch", "You say it is a scribble.", "Read as guarded, private or rushed.", { fix: "Keep your style but make the first letter of your name clear and clean, and let the rest flow." }));

  const b2 = m.breaks;
  if (b2 < 1.3) out.push(mk(MC, "connect", "Joined or Separate", "Identified", "good", "The letters are mostly joined.", "Read as flowing thought, step-by-step logic and persistence."));
  else if (b2 <= 3) out.push(mk(MC, "connect", "Joined or Separate", "Identified", "good", "A mix of joined and separate letters.", "Read as a useful mix of logic and intuition, using each as needed."));
  else out.push(mk(MC, "connect", "Joined or Separate", "Identified", "neutral", "Mostly separate pieces.", "Read as intuitive, independent and original. Give others the bridge between your leaps."));

  if (m.upperRatio > 0.3 && m.upperRatio >= m.lowerRatio) out.push(mk(MC, "upper", "The Upper Zone", "Identified", "good", `Tall upper strokes: ${Math.round(m.upperRatio * 100)}% of the height.`, "Read as imagination, ideals and a reaching mind. Turn big ideas into small dated steps.", { at: upperRect }));
  else if (m.upperRatio < 0.1) out.push(mk(MC, "upper", "The Upper Zone", "Absent", "neutral", "Very little rises above the main band.", "Read as practical and here-and-now, with less pull toward abstract ideals."));
  else out.push(mk(MC, "upper", "The Upper Zone", "Partially present", "neutral", `Upper strokes make up ${Math.round(m.upperRatio * 100)}% of the height.`, "Read as a balance between ideas and everyday matters.", { at: upperRect }));

  // Writing style: cursive or print, angular or rounded (Forensic Expert Investigation; Smith 1922 "Style")
  {
    const pk2 = peaks(m);
    const sharp2 = pk2.filter((p) => p.width / p.prom < 0.7).length;
    const form = m.breaks < 1.3 ? "cursive (mostly joined)" : m.breaks > 3 ? "print-like (mostly separate)" : "a mix of joined and separate";
    const wide = R(box.x, box.y, box.w, box.h);
    if (pk2.length >= 2) {
      const ang = sharp2 > pk2.length / 2;
      out.push(mk(MC, "style", "Writing Style", "Identified", ang ? "neutral" : "good", `${ang ? "Angular, pointed" : "Rounded, curved"} strokes, ${form}.`,
        ang ? "Angular strokes are read as a firm, analytical, decisive mind that holds its ground." : "Rounded strokes are read as an adaptable, friendly, easy-going nature.", { at: wide }));
    } else out.push(mk(MC, "style", "Writing Style", "Partially present", "neutral", `Not enough peaks to tell angular from rounded; the writing looks ${form}.`, "Cursive is read as flowing and sociable thinking, print as clear and independent thinking.", { at: wide }));
  }

  // ───── Energy & Drive
  const ED: Area = "Energy & Drive";
  if (m.lowerRatio > 0.3 && m.lowerRatio > m.upperRatio) out.push(mk(ED, "lower", "The Lower Zone", "Identified", "good", `Deep lower strokes: ${Math.round(m.lowerRatio * 100)}% of the height.`, "Read as strong drive, appetite for action and a hands-on streak. Pause before big spending or big promises.", { at: lowerRect }));
  else if (m.lowerRatio < 0.08) out.push(mk(ED, "lower", "The Lower Zone", "Absent", "neutral", "Very little drops below the main band.", "Read as drive kept in check: restrained, with energy held in reserve."));
  else out.push(mk(ED, "lower", "The Lower Zone", "Partially present", "neutral", `Lower strokes make up ${Math.round(m.lowerRatio * 100)}% of the height.`, "Read as a measured drive, neither forced nor faint.", { at: lowerRect }));

  const pp = m.extra.penPressure;
  let level: "light" | "medium" | "heavy";
  let src = "estimated from the image";
  if (pp != null) { level = pp < 0.35 ? "light" : pp > 0.65 ? "heavy" : "medium"; src = "from your pen's pressure"; }
  else { let sc = m.strokeRel; if (m.darkness != null) sc = (sc + m.darkness * 0.18) / 2; level = sc < 0.075 ? "light" : sc > 0.14 ? "heavy" : "medium"; }
  out.push(mk(ED, "weight", "Stroke Weight", "Identified", "neutral", `${level[0].toUpperCase() + level.slice(1)} strokes (${src}).`,
    level === "heavy" ? "Read as intensity, determination and strong commitment. Build in release." : level === "light" ? "Read as sensitivity and tact, a fine feel for atmosphere. Protect your reserves." : "Read as balanced vitality, neither forcing nor fading."));
  const sp = m.extra.speed;
  if (sp != null) out.push(mk(ED, "speed", "Writing Speed", "Identified", "neutral", `Pen speed about ${sp.toFixed(2)} px/ms (drawing pad).`, sp > 1.6 ? "Read as quick thinking and little patience for dead time." : sp < 0.5 ? "Read as deliberate, careful and thorough." : "Read as a workable balance of care and pace."));

  // ───── Added from the classical texts: steadiness, rhythm, flourish, closing mark
  const cols = new Array<number>(box.w).fill(0);
  for (let y = box.y; y < box.y + box.h; y++) for (let x = 0; x < box.w; x++) if (m.mask[y * m.frameW + box.x + x]) cols[x]++;
  const midRect = R(box.x, zones.m1, box.w, Math.max(4, midH));
  {
    const N = 8, ys: { x: number; y: number }[] = [];
    for (let k = 0; k < N; k++) {
      const x0 = Math.floor((k * box.w) / N), x1 = Math.floor(((k + 1) * box.w) / N);
      let sy = 0, c = 0;
      for (let y = zones.m1; y <= zones.m2; y++) for (let x = x0; x < x1; x++) if (m.mask[y * m.frameW + box.x + x]) { sy += y; c++; }
      if (c > midH * 0.5) ys.push({ x: (x0 + x1) / 2, y: sy / c });
    }
    if (ys.length >= 5 && box.w > 2 * midH) {
      const n = ys.length, mx = ys.reduce((a, p) => a + p.x, 0) / n, my = ys.reduce((a, p) => a + p.y, 0) / n;
      let num = 0, den = 0;
      for (const p of ys) { num += (p.x - mx) * (p.y - my); den += (p.x - mx) ** 2; }
      const k = den ? num / den : 0;
      const rms = Math.sqrt(ys.reduce((a, p) => a + (p.y - (my + k * (p.x - mx))) ** 2, 0) / n) / midH;
      const pct = Math.round(rms * 100);
      if (rms < 0.14) out.push(mk(ED, "steady", "Baseline Steadiness", "Identified", "good", `The middle of the letters stays close to one line (wobble about ${pct}% of letter height).`, "Read as an even temper and steady habits. Moods do not swing much from day to day.", { at: midRect }));
      else if (rms < 0.3) out.push(mk(ED, "steady", "Baseline Steadiness", "Partially present", "neutral", `A gentle wave along the line (wobble about ${pct}% of letter height).`, "A slight wave is common. Read as mild mood movement, which is normal.", { at: midRect }));
      else out.push(mk(ED, "steady", "Baseline Steadiness", "Identified", "watch", `A clear up-and-down wave along the line (wobble about ${pct}% of letter height).`, "Read as changing moods or energy, active on up days and quiet on down days.", { fix: "Sign on a plain page with a faint ruled line under it, and keep the base of the letters touching that line for 21 days.", at: midRect }));
    } else out.push(mk(ED, "steady", "Baseline Steadiness", "Not assessed", "neutral", "Too short or too joined to measure a wave along the line.", "A longer sample is needed."));
  }
  {
    const N = 10, tot: number[] = [];
    for (let k = 0; k < N; k++) { let c = 0; for (let x = Math.floor((k * box.w) / N); x < Math.floor(((k + 1) * box.w) / N); x++) c += cols[x]; tot.push(c); }
    const mean = tot.reduce((a, b) => a + b, 0) / N, sd = Math.sqrt(tot.reduce((a, b) => a + (b - mean) ** 2, 0) / N), cv = mean ? sd / mean : 0;
    if (cv < 0.55) out.push(mk(MC, "rhythm", "Rhythm", "Identified", "good", `Ink is spread evenly along the signature (variation ${Math.round(cv * 100)}%).`, "Read as a steady inner rhythm: balanced pace, orderly work and clear thinking."));
    else if (cv < 0.85) out.push(mk(MC, "rhythm", "Rhythm", "Partially present", "neutral", `Some parts are denser than others (variation ${Math.round(cv * 100)}%).`, "Read as a natural mix of busy and quiet stretches."));
    else out.push(mk(MC, "rhythm", "Rhythm", "Identified", "neutral", `Ink is very uneven: some parts heavy, some nearly empty (variation ${Math.round(cv * 100)}%).`, "Read as bursts of energy and attention with gaps between."));
  }
  {
    const ext = box.h / Math.max(1, midH);
    if (ext >= 3.2 && m.breaks <= 3) out.push(mk(CP, "embellish", "Flourish", "Identified", "watch", "The signature is wrapped in a lot of extra stroke above and below the name.", "A complicated flourish is read as subtlety or guardedness, and an elaborate one as love of display.", { fix: "Trim the flourish to a single clean stroke. Clear lines read as confident and trustworthy.", at: R(box.x, box.y, box.w, box.h) }));
    else if (ext >= 2.2) out.push(mk(CP, "embellish", "Flourish", "Partially present", "neutral", "Some extra strokes above or below the name.", "Read as a touch of style and a wish to be remembered, without overdoing it.", { at: R(box.x, box.y, box.w, box.h) }));
    else out.push(mk(CP, "embellish", "Flourish", "Identified", "good", "A plain signature with little decoration.", "Read as unshowy and sincere: dignity without display."));
  }
  {
    const CH: Area = "Strokes to Refine";
    let end = box.w - 1; while (end > 0 && !cols[end]) end--;
    const gapMin = Math.max(4, Math.round(0.45 * midH));
    let st = end; while (st > 0 && cols[st - 1] > 0) st--;
    const w = end - st + 1;
    let g = 0, p = st - 1; while (p >= 0 && !cols[p]) { g++; p--; }
    if (p >= 0 && g >= gapMin && w <= 1.3 * midH) {
      const bd = inkBounds(m, box.x + st, box.x + end);
      const hh = bd ? bd.y1 - bd.y0 + 1 : 0;
      if (bd && hh <= 0.7 * midH) out.push(mk(CH, "dotAfter", "Closing Dot or Dash", "Identified", "neutral", `A small separate mark ${hh < 0.3 * midH && w > 0.6 * midH ? "(a dash)" : "(a dot)"} sits after the name.`, "Read as caution and prudence: closing the signature off, careful about reputation and commitments.", { at: R(box.x + st, bd.y0, w, hh) }));
      else out.push(mk(CH, "dotAfter", "Closing Dot or Dash", "Absent", "neutral", "Nothing is placed after the name.", "Nothing to read here."));
    } else out.push(mk(CH, "dotAfter", "Closing Dot or Dash", "Absent", "neutral", "Nothing is placed after the name.", "Nothing to read here."));
  }

  // ───── Strokes to Refine
  const CH: Area = "Strokes to Refine";
  const cr = rowRuns(m, zones.m1 + Math.round(0.25 * midH), zones.m2 - Math.round(0.25 * midH));
  const crBest = cr.reduce((a, r) => (r.len > a.len ? r : a), { y: zones.m1, len: 0, s: box.x, e: box.x });
  const cx = crBest.len / box.w;
  const crAt = R(crBest.s, crBest.y - 4, crBest.len, 9);
  if (cx >= 0.65 && midH < box.w) out.push(mk(CH, "cancel", "The Striking Self-Cancel", "Identified", "watch", "A long straight stroke runs through the middle of the name.", "Read as self-criticism, self-sabotage or inner guilt. It could also be a decorative strike, so look at it yourself.",
    { fix: "Move any long stroke out from the body of the name. If you want emphasis, put it under the signature as one underline instead of through it.", at: crAt }));
  else if (cx >= 0.45 && midH < box.w) out.push(mk(CH, "cancel", "The Striking Self-Cancel", "Partially present", "neutral", "A fairly long stroke crosses part of the name. It may also be just a joined stroke.", "A mild hint of self-criticism; not firm enough to call.", { at: crAt }));
  else out.push(mk(CH, "cancel", "The Striking Self-Cancel", "Absent", "neutral", "No stroke crosses back through the name.", "Nothing to read here."));

  const big = holes.filter((h) => (h.x1 - h.x0 + 1) >= box.w * 0.7 && (h.y1 - h.y0 + 1) >= box.h * 0.55);
  const mid = holes.filter((h) => (h.x1 - h.x0 + 1) >= box.w * 0.5 && (h.y1 - h.y0 + 1) >= box.h * 0.45);
  if (big.length) out.push(mk(CH, "cocoon", "The Enclosing Cocoon", "Identified", "watch", "A large closed loop wraps most of the signature.", "Read as very defensive: fear of blame and a hyper-protective inner life.",
    { fix: "Leave the last stroke open and let it travel outward to the right instead of curling back round the name.", at: holeRect(big[0]) }));
  else if (mid.length) out.push(mk(CH, "cocoon", "The Enclosing Cocoon", "Partially present", "neutral", "A large loop surrounds a good part of the name.", "A protective streak; mild.", { at: holeRect(mid[0]) }));
  else out.push(mk(CH, "cocoon", "The Enclosing Cocoon", "Absent", "neutral", "No outer loop around the name.", "Nothing to read here."));

  const SRC: Record<string, string> = {
    underline: "Smith 1922; WriteChoice", initial: "Smith 1922", size: "Smith 1922; WriteChoice; Handwriting Insights; Forensic Expert Investigation", place: "Handwriting Insights margins",
    slant: "Smith 1922; WriteChoice", spacing: "Smith 1922; Handwriting Insights", closing: "Smith 1922 terminals", legible: "Smith 1922; WriteChoice",
    connect: "Smith 1922", upper: "Handwriting Insights zones", lower: "Handwriting Insights zones", weight: "Smith 1922 stroke; Forensic Expert Investigation pressure", runway: "Smith 1922 lines",
    cancel: "WriteChoice; modern symbolism", cocoon: "Smith 1922 enclosing stroke", steady: "Handwriting Insights baseline; Forensic Expert Investigation", style: "Forensic Expert Investigation; Smith 1922 style", rhythm: "Klages rhythm (Graphic Insight)",
    embellish: "Smith 1922 flourish", dotAfter: "Smith 1922 punctuation",
  };
  for (const i of out) i.src = SRC[i.id] ?? "Modern signature symbolism";
  return out;
}
