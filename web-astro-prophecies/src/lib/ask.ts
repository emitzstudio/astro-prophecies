// "Ask the AI" from a chart: which house or planet the user picked, the top
// questions we suggest for it, and the exact chart facts sent to the AI.
// Every fact here comes from the deterministic engine; the AI only interprets.

import type { ChartBody } from "@/components/charts/ChartView";
import { computeChart, DEFAULT_SETTINGS, planet, type ChartData } from "@/lib/astro/engine";
import { resolveBirthTime, type BirthInput } from "@/lib/astro/time";
import { NAKSHATRAS, PLANET_NAMES, SIGNS, SIGN_LORDS, VEDIC_PLANETS, signOf, degInSign, type PlanetId } from "@/lib/astro/constants";
import { HOUSE_THEMES, PLANET_THEMES } from "@/data/interp";

export type AskTarget = { kind: "house"; sign: number } | { kind: "planet"; id: string };

/** Birth keys used in URLs (see encodeBirth). */
const BIRTH_KEYS = ["n", "d", "t", "u", "p", "la", "lo", "z", "zm", "o"];

export const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

/** Builds the /ask URL for a tap on a chart. `chart` is "D1", "D9", "Chalit"… */
export function askUrl(search: string, chart: string, t: AskTarget, ascSign: number, bodies: ChartBody[], firstLabel = "Lagna"): string {
  const from = new URLSearchParams(search);
  const p = new URLSearchParams();
  BIRTH_KEYS.forEach((k) => { const v = from.get(k); if (v !== null) p.set(k, v); });
  p.set("ch", chart);
  const houseOf = (sign: number) => ((sign - ascSign + 12) % 12) + 1;
  if (t.kind === "house") p.set("h", String(houseOf(t.sign)));
  else p.set("pl", t.id);
  if (chart !== "D1") {
    // Divisional and Chalit placements differ from D1, so send what the user actually saw.
    const lines = [`${chart} chart as shown on screen (houses counted from its ${firstLabel}, ${SIGNS[ascSign]}):`];
    for (let s = 0; s < 12; s++) {
      const occ = bodies.filter((b) => signOf(b.lon) === s && b.id !== "Asc").map((b) => PLANET_NAMES[b.id as PlanetId] ?? b.label);
      if (occ.length) lines.push(`house ${houseOf(s)} (${SIGNS[s]}): ${occ.join(", ")}`);
    }
    p.set("ctx", lines.join("; "));
  }
  return `/ask?${p.toString()}`;
}

// Parashari full aspects, counted inclusively from the planet's house.
const SPECIAL: Partial<Record<PlanetId, number[]>> = { Ma: [4, 8], Ju: [5, 9], Sa: [3, 10], Ra: [5, 9], Ke: [5, 9] };
const aspectsFrom = (id: PlanetId, house: number) => [7, ...(SPECIAL[id] ?? [])].map((n) => ((house - 1 + n - 1) % 12) + 1);

export interface AskContext {
  chart: ChartData;
  lagnaSign: number;
  fromMoon: boolean;
}

export function askContext(b: BirthInput): AskContext {
  const r = resolveBirthTime(b);
  const chart = computeChart(r.utc, b.lat, b.lon, DEFAULT_SETTINGS, !b.timeUnknown);
  const fromMoon = !chart.timeKnown;
  const lagnaSign = fromMoon ? planet(chart, "Mo").sign : signOf(chart.ascendant);
  return { chart, lagnaSign, fromMoon };
}

const houseOfSign = (ctx: AskContext, sign: number) => ((sign - ctx.lagnaSign + 12) % 12) + 1;
const fmt = (lon: number) => `${Math.floor(degInSign(lon))}°`;

export interface Topic {
  title: string;
  eyebrow: string;
  facts: string[];
  theme: string;
  /** Lines added to the chart summary for the AI. */
  focus: string;
  prompts: string[];
  category: string;
}

export function topicFor(ctx: AskContext, params: URLSearchParams): Topic {
  const ch = params.get("ch") || "D1";
  const chartName = ch === "D1" ? "D1 · Rasi" : ch;
  const extra = params.get("ctx")?.slice(0, 1200);
  const ref = ctx.fromMoon ? "Chandra Lagna (Moon sign, birth time unknown)" : "Lagna";
  const h = Number(params.get("h"));
  const pl = params.get("pl") as PlanetId | null;
  const c = ctx.chart;

  if (h >= 1 && h <= 12) {
    const sign = (ctx.lagnaSign + h - 1) % 12;
    const lord = SIGN_LORDS[sign];
    const lp = planet(c, lord);
    const occ = VEDIC_PLANETS.filter((id) => planet(c, id).sign === sign);
    const asp = VEDIC_PLANETS.filter((id) => aspectsFrom(id, houseOfSign(ctx, planet(c, id).sign)).includes(h));
    const facts = [
      `${SIGNS[sign]} on the ${ordinal(h)}`,
      `Lord ${PLANET_NAMES[lord]} in ${SIGNS[lp.sign]}, ${ordinal(houseOfSign(ctx, lp.sign))} house`,
      occ.length ? `Holds ${occ.map((id) => PLANET_NAMES[id]).join(", ")}` : "No planets inside",
    ];
    const focus = [
      `Topic: the ${ordinal(h)} house${ch !== "D1" ? ` in the ${ch} chart` : ""}, counted from the ${ref}. Traditional themes: ${HOUSE_THEMES[h - 1]}.`,
      `D1 facts: sign ${SIGNS[sign]}; lord ${PLANET_NAMES[lord]} in ${SIGNS[lp.sign]} ${fmt(lp.lon)}, house ${houseOfSign(ctx, lp.sign)}${lp.dignity ? ` (${lp.dignity})` : ""}.`,
      `Occupants: ${occ.length ? occ.map((id) => `${PLANET_NAMES[id]} ${fmt(planet(c, id).lon)}`).join(", ") : "none"}.`,
      `Planets aspecting it (Parashari full aspects): ${asp.length ? asp.map((id) => PLANET_NAMES[id]).join(", ") : "none"}.`,
      extra ? `Chart the user tapped: ${extra}` : "",
    ].filter(Boolean).join("\n");
    return {
      title: `Your ${ordinal(h)} house`, eyebrow: `AI prediction · ${chartName}`, facts, theme: HOUSE_THEMES[h - 1], focus,
      prompts: [...HOUSE_PROMPTS[h - 1], `What does ${PLANET_NAMES[lord]}, my ${ordinal(h)} lord, show in my chart?`],
      category: `${ordinal(h)} house (${HOUSE_THEMES[h - 1]})`.slice(0, 60),
    };
  }

  if (pl && (VEDIC_PLANETS as string[]).includes(pl)) {
    const p = planet(c, pl);
    const house = houseOfSign(ctx, p.sign);
    const rules = SIGN_LORDS.map((l, s) => (l === pl ? houseOfSign(ctx, s) : 0)).filter(Boolean).sort((a, b) => a - b);
    const asp = aspectsFrom(pl, house);
    const facts = [
      `${SIGNS[p.sign]} ${fmt(p.lon)}${p.retro && pl !== "Ra" && pl !== "Ke" ? " · retrograde" : ""}${p.dignity ? ` · ${p.dignity}` : ""}`,
      `${ordinal(house)} house · ${NAKSHATRAS[p.nakshatra]} pada ${p.pada}`,
      rules.length ? `Rules house ${rules.join(" & ")}` : "Shadow planet — no sign rulership",
    ];
    const focus = [
      `Topic: ${PLANET_NAMES[pl]}${ch !== "D1" ? ` (tapped in the ${ch} chart)` : ""}. Traditional significations: ${PLANET_THEMES[pl]}.`,
      `D1 facts: ${SIGNS[p.sign]} ${fmt(p.lon)}, house ${house} from the ${ref}, ${NAKSHATRAS[p.nakshatra]} pada ${p.pada}${p.dignity ? `, ${p.dignity}` : ""}${p.retro && pl !== "Ra" && pl !== "Ke" ? ", retrograde" : ""}.`,
      rules.length ? `Rules houses: ${rules.join(", ")}.` : "",
      `Aspects houses (Parashari full aspects): ${asp.join(", ")}.`,
      extra ? `Chart the user tapped: ${extra}` : "",
    ].filter(Boolean).join("\n");
    return {
      title: PLANET_NAMES[pl], eyebrow: `AI prediction · ${chartName}`, facts, theme: PLANET_THEMES[pl], focus,
      prompts: PLANET_PROMPTS[pl] ?? GENERAL_PROMPTS, category: `${PLANET_NAMES[pl]} (${PLANET_THEMES[pl]})`.slice(0, 60),
    };
  }

  return {
    title: "Ask about your chart", eyebrow: "AI prediction", theme: "Career, love, money, health and timing",
    facts: [`${ctx.fromMoon ? "Chandra Lagna" : "Lagna"} ${SIGNS[ctx.lagnaSign]}`, `Moon in ${SIGNS[planet(c, "Mo").sign]}`, `Sun in ${SIGNS[planet(c, "Su").sign]}`],
    focus: "", prompts: GENERAL_PROMPTS, category: "General guidance",
  };
}

const HOUSE_PROMPTS: string[][] = [
  ["What does my 1st house say about my personality and health?", "How do others see me, according to my Lagna?", "Which planets most shape my body and temperament?", "What strengths should I lean on this year?", "Is my current dasha good for self-growth?"],
  ["What does my chart say about saving and building wealth?", "How is my relationship with my family shown?", "What does my 2nd house say about my speech and food habits?", "When could my finances improve?", "Which remedies support steady income?"],
  ["Am I suited to my own business or self-employment?", "What does my chart say about my siblings?", "How can I build more courage and initiative?", "Is this a good time for short travel or a new skill?", "What does my 3rd house say about writing and media?"],
  ["When could I buy a house or property?", "What does my chart say about my mother?", "How can I find more peace at home?", "Is a home move or vehicle purchase favoured soon?", "What does my 4th house say about my education?"],
  ["What does my chart say about having children?", "Am I likely to do well in studies and exams?", "Is speculation or the stock market right for me?", "What does my 5th house say about love affairs?", "Which creative path suits me?"],
  ["What does my chart say about my health risks?", "Will I overcome my current competition or debts?", "Is government or service work good for me?", "How can I handle conflict at work?", "Which daily habits does my 6th house favour?"],
  ["When is marriage indicated in my chart?", "What kind of partner suits me?", "How is my married life likely to be?", "Is a business partnership good for me now?", "Are there any doshas affecting my marriage?"],
  ["What does my 8th house say about sudden changes?", "Is there any inheritance or hidden money shown?", "How long-lived and resilient is my health?", "What does my chart say about research or occult study?", "How can I move through difficult transitions?"],
  ["How strong is my luck (bhagya) in this chart?", "What does my chart say about my father and teachers?", "Is long-distance travel or study abroad favoured?", "Which spiritual path suits me?", "When does my fortune rise?"],
  ["Which career suits me best?", "Will I get a promotion or new job soon?", "Is a job change favoured in my current dasha?", "Am I better in a job or in business?", "What does my 10th house say about reputation?"],
  ["When will my income increase?", "Will my wishes and goals be fulfilled?", "What does my chart say about my friends and network?", "Which sources of gain suit me?", "Is this a good year for big gains?"],
  ["Is settling abroad shown in my chart?", "How can I reduce expenses and losses?", "What does my chart say about sleep and rest?", "What does my 12th house say about spirituality and moksha?", "Are foreign travel or overseas jobs favoured?"],
];

const PLANET_PROMPTS: Partial<Record<PlanetId, string[]>> = {
  Su: ["How strong is the Sun in my chart?", "What does my Sun say about my career and authority?", "What does my chart say about my father?", "How can I build confidence?", "Which remedies strengthen my Sun?"],
  Mo: ["What does my Moon say about my mind and emotions?", "How is my relationship with my mother?", "Why do I feel anxious, according to my chart?", "What does my Moon nakshatra say about me?", "How can I bring more emotional balance?"],
  Ma: ["Am I Manglik, and what does it really mean?", "What does Mars say about my energy and courage?", "Is property or land favoured for me?", "How can I manage anger better?", "Which careers does my Mars support?"],
  Me: ["What does Mercury say about my intelligence and studies?", "Am I suited to business or trade?", "How can I communicate better?", "Which skills should I build?", "Does my Mercury support writing or analysis?"],
  Ju: ["How strong is Jupiter in my chart?", "What does Jupiter say about my children and teachers?", "When does Jupiter bring growth for me?", "What does Jupiter say about marriage?", "Which spiritual practices suit my Jupiter?"],
  Ve: ["What does Venus say about my love life?", "When will I find the right partner?", "What does Venus show about luxury and comfort?", "Are the arts or design good for me?", "Which remedies strengthen Venus?"],
  Sa: ["Am I in Sade Sati now?", "What does Saturn say about my career?", "Why do I face delays, according to my chart?", "When does Saturn's pressure ease for me?", "Which remedies help with Saturn?"],
  Ra: ["What does Rahu say about my ambitions?", "Is going abroad shown by my Rahu?", "How will my Rahu period go?", "What illusions should I watch for?", "Which remedies calm Rahu?"],
  Ke: ["What does Ketu say about my spiritual path?", "Why do I feel detached from some areas of life?", "How will my Ketu period go?", "What past-life skills does Ketu show?", "Which remedies help with Ketu?"],
};

export const GENERAL_PROMPTS = [
  "What does my chart say about my career?", "When will I get married?", "How will this year go for me?",
  "What does my current dasha bring?", "What are my biggest strengths?", "Which free remedies suit my chart?",
];

/** Slow-planet positions today, so "when" questions have real transit data to work from. */
export function transitLine(ctx: AskContext, b: BirthInput): string {
  try {
    const now = computeChart(new Date(), b.lat, b.lon, DEFAULT_SETTINGS, false);
    const moon = planet(ctx.chart, "Mo").sign;
    const parts = (["Sa", "Ju", "Ra", "Ke"] as PlanetId[]).map((id) => {
      const s = planet(now, id).sign;
      return `${PLANET_NAMES[id]} in ${SIGNS[s]} (house ${houseOfSign(ctx, s)} from ${ctx.fromMoon ? "Moon" : "Lagna"}, ${((s - moon + 12) % 12) + 1} from natal Moon)`;
    });
    return `Transits today (${new Date().toISOString().slice(0, 10)}, sidereal): ${parts.join("; ")}.`;
  } catch {
    return "";
  }
}
