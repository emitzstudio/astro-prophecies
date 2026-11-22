/**
 * Readings for a page of handwriting. Every sign is a plain, widely used graphology observation,
 * put into our own words. Wording is gentle and tentative ("tends to", "may"), never alarming.
 * Nothing here is scientifically validated; it is for reflection and self-improvement habits only.
 */
import type { AreaDef } from "../graphology/scoring";
import type { Indicator, Lean } from "../graphology/symbols";
import type { HandMetrics } from "./analyze";

type Area = Indicator["area"];
const SRC = "Common graphology observation";
const fmt = (v: number, d = 0) => v.toFixed(d);

function sign(id: string, area: Area, name: string, val: number, evidence: string, meaning: string, fix?: string): Indicator {
  const lean: Lean = val >= 0.3 ? "good" : val <= -0.25 ? "watch" : "neutral";
  return { id, area, name, status: "Identified", lean, evidence, meaning, val, src: SRC, fix: lean === "watch" ? fix : undefined };
}
function skip(id: string, area: Area, name: string, why: string): Indicator {
  return { id, area, name, status: "Not assessed", lean: "neutral", evidence: why, meaning: "", src: SRC };
}

export interface HandInput { wholePage: boolean }

export function handSigns(m: HandMetrics, inp: HandInput): Indicator[] {
  const out: Indicator[] = [];
  const REL: Area = "Relationships & Emotions", MIND: Area = "Mind & Communication", CONF: Area = "Confidence & Public Image";
  const CAR: Area = "Career & Leadership", MON: Area = "Money & Prosperity", ENE: Area = "Energy & Drive";

  /* slant */
  if (m.slant == null) out.push(skip("slant", REL, "Slant of the writing", "Not enough writing to judge the lean."));
  else {
    const s = m.slant, ev = `The writing leans ${s > 0 ? "right" : s < 0 ? "left" : "neither way"}${s ? ` by about ${Math.abs(s)}°` : ""}.`;
    if (s >= 25) out.push(sign("slant", REL, "Slant of the writing", 0.1, ev, "A strong lean to the right is traditionally linked with feelings leading the way: very expressive and quick to respond. Pausing before replying can keep warmth from turning into haste."));
    else if (s >= 8) out.push(sign("slant", REL, "Slant of the writing", 0.65, ev, "A rightward lean is traditionally linked with a warm, sociable nature that reaches toward people and new experiences."));
    else if (s >= 3) out.push(sign("slant", REL, "Slant of the writing", 0.6, ev, "A slight rightward lean is traditionally linked with being friendly yet composed, balancing the heart and the head."));
    else if (s > -3) out.push(sign("slant", REL, "Slant of the writing", 0.35, ev, "Upright writing is traditionally linked with a level-headed, self-reliant style that thinks before it feels."));
    else if (s > -12) out.push(sign("slant", REL, "Slant of the writing", -0.1, ev, "A slight leftward lean is traditionally linked with a private, observant nature that shares feelings selectively."));
    else out.push(sign("slant", REL, "Slant of the writing", -0.35, ev, "A strong leftward lean is traditionally linked with a guarded or fiercely independent style that may hold feelings in.", "Copy a few lines each day leaning very slightly forward, and share one feeling a day with someone you trust."));
  }
  if (m.slantSd == null) out.push(skip("slantSteady", REL, "Steadiness of slant", "Needs at least two lines."));
  else {
    const v = m.slantSd, ev = `The lean changes by about ${fmt(v, 1)}° from line to line.`;
    if (v < 6) out.push(sign("slantSteady", REL, "Steadiness of slant", 0.7, ev, "A steady lean is traditionally linked with consistent moods and dependable emotional responses."));
    else if (v < 11) out.push(sign("slantSteady", REL, "Steadiness of slant", 0.1, ev, "A little variation in lean is traditionally linked with a natural range of moods, calm on most days."));
    else out.push(sign("slantSteady", REL, "Steadiness of slant", -0.5, ev, "A lean that shifts a lot is traditionally linked with feelings that change with the situation.", "Copy a short paragraph slowly, holding every stroke at one angle against a light guide line."));
  }

  /* size */
  if (m.fill == null) out.push(skip("size", CONF, "Size of the letters", "Needs at least two lines to compare letter size with line space."));
  else {
    const f = m.fill, ev = `The letters fill about ${fmt(f * 100)}% of the space each line has.`;
    if (f >= 0.55) out.push(sign("size", CONF, "Size of the letters", 0.35, ev, "Large writing is traditionally linked with an outgoing, confident presence that likes to see the big picture, and may find fine detail tiring."));
    else if (f >= 0.3) out.push(sign("size", CONF, "Size of the letters", 0.5, ev, "Medium writing is traditionally linked with adaptability: comfortable in company and in quiet, with a balance of detail and the bigger view."));
    else out.push(sign("size", CONF, "Size of the letters", 0.2, ev, "Small writing is traditionally linked with focus, modesty and good concentration; it can also go with being hard on oneself."));
  }
  if (m.sizeCv == null) out.push(skip("sizeSteady", CONF, "Evenness of letter size", "Too few letters of similar height."));
  else {
    const v = m.sizeCv, ev = `Letter heights vary by about ${fmt(v * 100)}%.`;
    if (v < 0.2) out.push(sign("sizeSteady", CONF, "Evenness of letter size", 0.6, ev, "Even letters are traditionally linked with a steady self-image and self-control."));
    else if (v < 0.32) out.push(sign("sizeSteady", CONF, "Evenness of letter size", 0.1, ev, "Some variety in size is traditionally linked with a lively, flexible character."));
    else out.push(sign("sizeSteady", CONF, "Evenness of letter size", -0.45, ev, "Letters that swing between big and small are traditionally linked with confidence that rises and falls.", "Write a line where every small letter is the same height as its neighbour, slowly, a few minutes a day."));
  }

  /* baseline */
  if (m.slopeDeg == null) out.push(skip("baseline", CAR, "Direction of the lines", "Not enough pieces on a line to judge direction."));
  else {
    const s = m.slopeDeg, ev = `Lines run ${s > 0.5 ? "upward" : s < -0.5 ? "downward" : "level"}, about ${s > 0 ? "+" : ""}${fmt(s, 1)}° against the picture.`;
    if (s >= 8) out.push(sign("baseline", CAR, "Direction of the lines", 0.1, ev, "Lines that climb steeply are traditionally linked with eager hope and drive, and sometimes with taking on a lot at once."));
    else if (s >= 2) out.push(sign("baseline", CAR, "Direction of the lines", 0.7, ev, "Gently rising lines are traditionally linked with optimism, ambition and a forward-looking mood."));
    else if (s > -2) out.push(sign("baseline", CAR, "Direction of the lines", 0.5, ev, "Level lines are traditionally linked with an even temper and reliable effort."));
    else out.push(sign("baseline", CAR, "Direction of the lines", -0.5, ev, "Lines that sink are traditionally linked with tiredness or a low mood at the time of writing.", "Write on ruled paper earlier in the day, finish each line at the guide, and note one small win before you start."));
  }
  if (m.wobble == null) out.push(skip("baselineSteady", ENE, "Evenness of the baseline", "Not enough pieces to judge."));
  else {
    const v = m.wobble, ev = `Letters sit on the line with a wobble of about ${fmt(v * 100)}% of their height.`;
    if (v < 0.12) out.push(sign("baselineSteady", ENE, "Evenness of the baseline", 0.7, ev, "A very even baseline is traditionally linked with self-discipline and reliable energy."));
    else if (v < 0.25) out.push(sign("baselineSteady", ENE, "Evenness of the baseline", 0.2, ev, "A mostly even baseline is traditionally linked with good control and a little natural liveliness."));
    else out.push(sign("baselineSteady", ENE, "Evenness of the baseline", -0.5, ev, "A bumpy baseline is traditionally linked with moods or energy that vary through the day.", "Keep a regular sleep and meal routine, and practise writing a line with a ruler under it, breathing out slowly as you write."));
  }

  /* spacing between lines */
  if (m.pitchRel == null) out.push(skip("lineGap", MIND, "Space between lines", "Needs at least two lines."));
  else {
    const v = m.pitchRel, ev = `Each line is about ${fmt(v, 1)} letter-heights apart.`;
    if (v < 2.1) out.push(sign("lineGap", MIND, "Space between lines", -0.1, ev, "Close lines are traditionally linked with a practical, economical use of time and space, and sometimes with a crowded mind."));
    else if (v <= 3.8) out.push(sign("lineGap", MIND, "Space between lines", 0.5, ev, "Comfortable line spacing is traditionally linked with clear thinking and good organisation."));
    else out.push(sign("lineGap", MIND, "Space between lines", 0.1, ev, "Wide spacing is traditionally linked with a need for space to think, and a preference for keeping some distance."));
  }
  if (m.pitchCv == null) out.push(skip("lineGapSteady", MIND, "Regular line spacing", "Needs at least three lines."));
  else {
    const v = m.pitchCv, ev = `Line spacing varies by about ${fmt(v * 100)}%.`;
    if (v < 0.15) out.push(sign("lineGapSteady", MIND, "Regular line spacing", 0.6, ev, "Even spacing is traditionally linked with order, planning and a tidy approach to tasks."));
    else if (v < 0.3) out.push(sign("lineGapSteady", MIND, "Regular line spacing", 0.1, ev, "Mostly regular spacing is traditionally linked with reasonable organisation and some flexibility."));
    else out.push(sign("lineGapSteady", MIND, "Regular line spacing", -0.5, ev, "Uneven spacing is traditionally linked with a less structured way of managing time.", "Plan the next day on a ruled page each evening, with the same space between items."));
  }

  /* margins */
  const pageOnly = "Margins mean something only when the whole page is in the picture.";
  if (!inp.wholePage) {
    out.push(skip("marginL", MON, "Left margin", pageOnly));
    out.push(skip("marginR", MON, "Right margin", pageOnly));
  } else {
    const l = m.marginL, ev = `The left margin is about ${fmt(l * 100)}% of the page width.`;
    if (l < 0.04) out.push(sign("marginL", MON, "Left margin", 0.1, ev, "A very narrow left margin is traditionally linked with eagerness to get going, thrift and closeness to the familiar."));
    else if (l <= 0.16) out.push(sign("marginL", MON, "Left margin", 0.45, ev, "A moderate left margin is traditionally linked with balanced spending, good manners and a sense of proportion."));
    else if (l <= 0.3) out.push(sign("marginL", MON, "Left margin", 0.2, ev, "A generous left margin is traditionally linked with taste, formality and generosity."));
    else out.push(sign("marginL", MON, "Left margin", -0.1, ev, "A very wide left margin is traditionally linked with caution and keeping some distance from the past or from others."));
    const r = m.marginR, ev2 = `The right margin is about ${fmt(r * 100)}% of the page width.`;
    if (r < 0.03) out.push(sign("marginR", MON, "Right margin", 0.0, ev2, "Writing that runs to the right edge is traditionally linked with eagerness for what comes next, and sometimes with rushing."));
    else if (r <= 0.14) out.push(sign("marginR", MON, "Right margin", 0.45, ev2, "A moderate right margin is traditionally linked with a balanced attitude to the future."));
    else out.push(sign("marginR", MON, "Right margin", 0.0, ev2, "A wide right margin is traditionally linked with some caution about the future or about meeting new people."));
  }
  if (m.startSd == null) out.push(skip("marginDrift", CAR, "Straightness of the left edge", "Needs at least three lines."));
  else {
    const v = m.startSd, dr = m.drift ?? 0;
    const dirn = Math.abs(dr) > 0.006 ? (dr > 0 ? " Lines tend to start further right as the page goes on." : " Lines tend to start further left as the page goes on.") : "";
    const ev = `Lines begin within about ${fmt(v * 100, 1)}% of page width of each other.${dirn}`;
    if (v < 0.015) out.push(sign("marginDrift", CAR, "Straightness of the left edge", 0.6, ev, "A straight left edge is traditionally linked with orderly habits, reliability and sticking to a plan."));
    else if (v < 0.04) out.push(sign("marginDrift", CAR, "Straightness of the left edge", 0.1, ev, "A gently wandering left edge is traditionally linked with a flexible, easygoing approach."));
    else out.push(sign("marginDrift", CAR, "Straightness of the left edge", -0.35, ev, "An uneven left edge is traditionally linked with spontaneity, and with plans that change along the way.", "Start every line at a pencil margin for a week; it quietly trains planning and follow-through."));
  }

  /* gaps and joins */
  if (m.wordGap == null) out.push(skip("wordGap", REL, "Space between words", "Too few word gaps to judge."));
  else {
    const v = m.wordGap, ev = `Words are about ${fmt(v, 1)} letter-heights apart.`;
    if (v < 1.0) out.push(sign("wordGap", REL, "Space between words", -0.05, ev, "Close words are traditionally linked with liking company and closeness, and sometimes with crowding other people's space."));
    else if (v <= 2.2) out.push(sign("wordGap", REL, "Space between words", 0.5, ev, "Comfortable gaps are traditionally linked with healthy boundaries and ease with people."));
    else out.push(sign("wordGap", REL, "Space between words", 0.05, ev, "Wide gaps are traditionally linked with valuing personal space, and being selective about company."));
  }
  if (m.breaks == null) out.push(skip("connect", MIND, "Joined or separate letters", "Not enough writing."));
  else {
    const v = m.breaks, ev = v < 0.55 ? "Most letters are joined into flowing words." : v <= 1.2 ? "Some letters are joined and some stand apart." : "Most letters stand apart from each other.";
    if (v < 0.55) out.push(sign("connect", MIND, "Joined or separate letters", 0.35, ev, "Flowing, joined writing is traditionally linked with ideas that follow one another smoothly and an easy, sociable way of thinking."));
    else if (v <= 1.2) out.push(sign("connect", MIND, "Joined or separate letters", 0.5, ev, "A mix of joined and separate letters is traditionally linked with a balance of logic and intuition."));
    else out.push(sign("connect", MIND, "Joined or separate letters", 0.25, ev, "Separate letters are traditionally linked with an independent, analytical mind that likes to check each step."));
  }

  /* tall and deep strokes */
  if (m.asc == null) out.push(skip("upper", MIND, "Height of tall letters", "Too few tall letters (like l, h, t, d)."));
  else {
    const v = m.asc, ev = `Tall letters rise about ${fmt(v, 1)} letter-heights above the middle zone.`;
    if (v < 1.2) out.push(sign("upper", MIND, "Height of tall letters", 0.1, ev, "Short tall-letters are traditionally linked with practicality and modest, down-to-earth goals."));
    else if (v <= 2.0) out.push(sign("upper", MIND, "Height of tall letters", 0.45, ev, "Moderate heights are traditionally linked with healthy ideals kept in proportion to daily life."));
    else out.push(sign("upper", MIND, "Height of tall letters", 0.35, ev, "Tall strokes are traditionally linked with high aims, imagination and an interest in bigger ideas."));
  }
  if (m.desc == null) out.push(skip("lower", ENE, "Depth of lower strokes", "Too few letters that drop below the line (like g, y, p)."));
  else {
    const v = m.desc, ev = `Lower strokes drop about ${fmt(v, 1)} letter-heights below the line.`;
    if (v < 0.5) out.push(sign("lower", ENE, "Depth of lower strokes", 0.1, ev, "Short lower strokes are traditionally linked with a preference for the mind over physical activity."));
    else if (v <= 1.1) out.push(sign("lower", ENE, "Depth of lower strokes", 0.5, ev, "Moderate lower strokes are traditionally linked with healthy practical drive and enjoyment of daily life."));
    else out.push(sign("lower", ENE, "Depth of lower strokes", 0.2, ev, "Long lower strokes are traditionally linked with energy, restlessness and a strong interest in the material side of life."));
  }

  /* pressure and width */
  {
    const v = m.stroke, ev = `Strokes are about ${fmt(v * 100)}% as thick as the letters are tall.`;
    if (v > 0.24) out.push(sign("pressure", ENE, "Weight of the strokes", 0.1, ev, "Heavy strokes are traditionally linked with intensity and strong feeling, and sometimes with tension held in the hand.", undefined));
    else if (v >= 0.09) out.push(sign("pressure", ENE, "Weight of the strokes", 0.5, ev, "Medium strokes are traditionally linked with steady energy and a balanced intensity."));
    else out.push(sign("pressure", ENE, "Weight of the strokes", -0.25, ev, "Light strokes are traditionally linked with sensitivity and gentleness, and sometimes with tiring easily.", "Rest well, eat regularly and write with a slightly softer, rounder pen to practise firmer strokes without strain."));
  }
  if (m.widthRatio == null) out.push(skip("width", REL, "Width of the letters", "Too few clear letters."));
  else {
    const v = m.widthRatio, ev = `Letters are about ${fmt(v, 2)} times as wide as they are tall.`;
    if (v < 0.55) out.push(sign("width", REL, "Width of the letters", 0.1, ev, "Narrow letters are traditionally linked with self-restraint, economy and a reserved manner."));
    else if (v <= 1.0) out.push(sign("width", REL, "Width of the letters", 0.4, ev, "Balanced letters are traditionally linked with an open yet measured way of dealing with people."));
    else out.push(sign("width", REL, "Width of the letters", 0.1, ev, "Wide letters are traditionally linked with openness, a love of freedom and spending freely."));
  }

  /* overall rhythm */
  const st = ["slantSteady", "sizeSteady", "baselineSteady", "lineGapSteady", "marginDrift"].map((id) => out.find((i) => i.id === id)).filter((i): i is Indicator => !!i && i.status !== "Not assessed");
  if (st.length < 2) out.push(skip("rhythm", MIND, "Overall regularity", "Needs a few more lines to judge."));
  else {
    const v = st.reduce((a, i) => a + (i.val ?? 0), 0) / st.length;
    const ev = `${st.length} regularity checks averaged ${v >= 0.3 ? "high" : v >= 0 ? "moderate" : "low"}.`;
    if (v >= 0.3) out.push(sign("rhythm", MIND, "Overall regularity", Math.min(0.8, v), ev, "A regular rhythm is traditionally linked with discipline, self-command and dependable habits."));
    else if (v >= 0) out.push(sign("rhythm", MIND, "Overall regularity", v, ev, "A moderate rhythm is traditionally linked with a balance of structure and spontaneity."));
    else out.push(sign("rhythm", MIND, "Overall regularity", v, ev, "A loose rhythm is traditionally linked with a free, changeable style that benefits from a simple routine.", "Choose one daily anchor (a fixed wake-up time, or ten minutes of slow writing) and keep it for thirty days."));
  }
  return out;
}

/** The ten life areas, each with its own weights and five original bands (best first). */
export const HAND_AREAS: AreaDef[] = [
  { id: "mind", label: "Mind & Thinking", short: "Mind", asks: "How you think, plan and take in ideas.",
    w: { connect: 2, rhythm: 2, upper: 1, lineGap: 1, lineGapSteady: 1, sizeSteady: 1, baselineSteady: 0.5, width: 0.5 },
    bands: ["Strongly favourable. The page suggests a clear, organised and curious mind that links ideas well.", "Favourable. Thinking looks orderly and flexible, with good habits of planning.", "Balanced. A mix of structured and free thinking; a simple daily plan would help the clearer parts show.", "Room to grow. Thoughts may crowd at times; writing things down and taking short pauses may help.", "Gentle focus. A busy or scattered mind is indicated. One task at a time and a short daily quiet period may bring clarity."] },
  { id: "emotion", label: "Emotions & Warmth", short: "Emotion", asks: "How feelings are felt and shown.",
    w: { slant: 3, slantSteady: 2, pressure: 1.5, width: 1, baseline: 1, rhythm: 1 },
    bands: ["Strongly favourable. Warm, expressive and emotionally steady: feelings seem to flow in a healthy way.", "Favourable. Caring and balanced, with a good link between heart and head.", "Balanced. Feelings are measured; saying them out loud more often would deepen closeness.", "Room to grow. Moods may swing or be kept inside; calm routines and trusted conversation may help.", "Gentle focus. Strong or guarded feelings are indicated. Gentle self-care and talking with someone you trust may ease the load."] },
  { id: "confidence", label: "Confidence & Self-belief", short: "Confidence", asks: "How secure you feel in yourself.",
    w: { size: 2, baseline: 2, sizeSteady: 1.5, upper: 1, pressure: 1, marginL: 0.5, width: 0.5 },
    bands: ["Strongly favourable. Self-assured and steady: confidence seems well grounded.", "Favourable. A healthy sense of self-worth with a positive outlook.", "Balanced. Confidence is present but varies with the situation; small successes will strengthen it.", "Room to grow. Self-doubt may surface at times; recording small wins may help.", "Gentle focus. Confidence may be low right now. Kind self-talk and small, visible achievements can rebuild it."] },
  { id: "social", label: "Friends & Social Life", short: "Social", asks: "Ease with people and company.",
    w: { wordGap: 2, slant: 2, width: 1.5, marginR: 1, connect: 0.5, lineGap: 0.5 },
    bands: ["Strongly favourable. Open, easy company; relationships are likely to feel supportive.", "Favourable. Friendly with healthy boundaries.", "Balanced. Pleasant but selective; closeness grows with time.", "Room to grow. Some reserve shows; reaching out first may ease it.", "Gentle focus. A private nature is indicated. A few trusted friends and regular small meetings may help."] },
  { id: "love", label: "Love & Partnership", short: "Love", asks: "Warmth and steadiness in close bonds.",
    w: { slant: 2.5, slantSteady: 1, wordGap: 1.5, pressure: 1, width: 1, baseline: 0.5, rhythm: 0.5 },
    bands: ["Strongly favourable. Affectionate, loyal and open: a good base for a lasting bond.", "Favourable. Caring and balanced in close relationships.", "Balanced. Warm but measured; sharing feelings plainly would strengthen the bond.", "Room to grow. A little more openness and patience may bring closeness.", "Gentle focus. A protective style is indicated. Kind, honest words and patience may help warmth flow."] },
  { id: "discipline", label: "Discipline & Work Habits", short: "Discipline", asks: "Organisation, routine and follow-through.",
    w: { rhythm: 2.5, lineGapSteady: 2, marginDrift: 2, baselineSteady: 1.5, sizeSteady: 1, marginL: 0.5 },
    bands: ["Strongly favourable. Orderly and reliable: habits and follow-through look strong.", "Favourable. Good routines with room for flexibility.", "Balanced. Structure comes and goes; a fixed daily anchor would help.", "Room to grow. Plans may shift often; a simple written schedule may help.", "Gentle focus. A free, changeable style is indicated. Start with one small daily routine and build from there."] },
  { id: "career", label: "Career & Ambition", short: "Career", asks: "Drive, direction and growth at work.",
    w: { baseline: 2, size: 1.5, upper: 1.5, rhythm: 1.5, marginDrift: 1, connect: 0.5, marginL: 0.5, lineGapSteady: 1 },
    bands: ["Strongly favourable. Forward-looking and organised: steady progress at work is indicated.", "Favourable. Healthy ambition with good habits.", "Balanced. Capable and steady; clearer goals would lift the picture.", "Room to grow. Direction may feel uncertain; one clear goal at a time may help.", "Gentle focus. Energy for work may be low now. Small, visible wins and enough rest can restore momentum."] },
  { id: "money", label: "Money & Practical Sense", short: "Money", asks: "Handling of spending, saving and planning. Not financial advice.",
    w: { marginL: 1.5, marginR: 1, lineGap: 1.5, rhythm: 1, marginDrift: 1.5, size: 0.5, width: 1 },
    bands: ["Strongly favourable. Orderly and measured: sensible handling of money is indicated.", "Favourable. Good instincts for planning and balance.", "Balanced. Spending and saving in similar measure; a written budget would help.", "Room to grow. A little extra planning around spending may help.", "Gentle focus. Impulsive spending is indicated. A simple monthly budget and a waiting rule for big purchases may help. This is not financial advice."] },
  { id: "vitality", label: "Energy & Vitality", short: "Vitality", asks: "Energy and stamina. This is not a medical reading.",
    w: { pressure: 2, lower: 2, baseline: 2, rhythm: 1, slantSteady: 0.5, baselineSteady: 1 },
    bands: ["Strongly favourable. Energy and drive show well.", "Favourable. Healthy energy and routine.", "Balanced. Energy is average; regular sleep and rest keep it steady.", "Room to grow. Energy may feel uneven; a steady pace and good rest may help.", "Gentle focus. Tiredness is indicated. Rest, regular meals and gentle movement may help. This is not a medical reading; for any health concern, see a doctor."] },
  { id: "stability", label: "Calm & Resilience", short: "Resilience", asks: "How steady you stay under pressure.",
    w: { baselineSteady: 2.5, slantSteady: 2.5, sizeSteady: 2, lineGapSteady: 1, rhythm: 1.5, marginDrift: 1 },
    bands: ["Strongly favourable. Calm and steady: resilience under pressure is indicated.", "Favourable. Composed on most days.", "Balanced. Steady most of the time, with some natural ups and downs.", "Room to grow. Pressure may unsettle you at times; slow breathing and routine may help.", "Gentle focus. Stress may be showing. Rest, routine and talking to someone you trust may help."] },
];

/** Meter table: 50 is neutral. */
export const HAND_TRAITS: { id: string; label: string; w: Record<string, number> }[] = [
  { id: "focus", label: "Focus & order", w: { rhythm: 2, connect: 0.5, sizeSteady: 1.5, lineGapSteady: 1.5, marginDrift: 1 } },
  { id: "creative", label: "Imagination", w: { upper: 2, connect: 1, width: 1, slant: 1 } },
  { id: "warmth", label: "Emotional warmth", w: { slant: 3, wordGap: 1, pressure: 0.5, width: 1 } },
  { id: "control", label: "Self-control", w: { rhythm: 2.5, baselineSteady: 1.5, marginDrift: 1.5, slantSteady: 1.5 } },
  { id: "confident", label: "Confidence", w: { size: 2, baseline: 2, sizeSteady: 1, upper: 0.5 } },
  { id: "social", label: "Sociability", w: { wordGap: 2, slant: 2, width: 1.5 } },
  { id: "practical", label: "Practical sense", w: { marginL: 1, lineGap: 1.5, lower: 1, rhythm: 1 } },
  { id: "energy", label: "Energy", w: { pressure: 2, lower: 2, baseline: 1.5 } },
  { id: "steady", label: "Steadiness", w: { baselineSteady: 2, slantSteady: 2, sizeSteady: 1.5, rhythm: 1.5 } },
];
export function handTraits(values: Map<string, number>): { id: string; label: string; pct: number }[] {
  return HAND_TRAITS.map((t) => {
    let num = 0, den = 0;
    for (const [id, w] of Object.entries(t.w)) { const v = values.get(id); if (v == null) continue; num += w * v; den += w; }
    const r = num / (den + 1);
    return { id: t.id, label: t.label, pct: Math.round(Math.max(4, Math.min(98, 50 + 77 * r))) };
  });
}

/** Everyday habits that go with each life area. */
export const AREA_TIPS: Record<string, string[]> = {
  mind: ["Write tomorrow's top three tasks the night before.", "Read or listen to something new for ten minutes a day.", "Take a short walk without a phone when a problem feels tangled."],
  emotion: ["Name one feeling in a sentence each evening.", "Keep a short gratitude note.", "Try slow breathing for two minutes when emotions rise."],
  confidence: ["Keep a list of small wins and read it weekly.", "Stand tall and write your name with a firm, even stroke.", "Say yes to one small stretch goal each week."],
  social: ["Message one friend each week just to say hello.", "Join one group around a hobby.", "Practise listening fully before replying."],
  love: ["Share one appreciation with your partner daily.", "Plan regular unhurried time together.", "Say the feeling plainly and kindly instead of hinting."],
  discipline: ["Use one fixed morning routine for thirty days.", "Break big tasks into steps of fifteen minutes.", "Review the week every Sunday for ten minutes."],
  career: ["Write one clear goal for the quarter and one step for this week.", "Ask a mentor for feedback.", "Learn one skill that your role will need next."],
  money: ["Write down spending for one month.", "Move a small fixed amount to savings on payday.", "Wait a day before any unplanned purchase."],
  vitality: ["Keep a steady sleep time.", "Add a gentle daily walk or stretch.", "Drink water and eat at regular hours."],
  stability: ["Take three slow breaths before replying under pressure.", "Keep the first hour of the day free of screens.", "Share worries early with someone you trust."],
};

export const PRACTICE: string[] = [
  "Sit upright with both feet on the floor, relax the shoulders and hold the pen lightly. Writing from a calm body is the first exercise.",
  "Use ruled paper. Copy a short paragraph slowly for five to ten minutes a day, keeping the baseline, slant and spacing even.",
  "Write your own short note about the day in your natural hand, and notice how steady it looks when you are rested.",
  "Compare a page from week one with a page from week four. Look for calmer, more even lines, not perfection.",
];
