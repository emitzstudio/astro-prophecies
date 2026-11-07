// Extended numerology: core numbers, karmic numbers, pinnacles and challenges,
// cycles, Chaldean compound themes, name / business correction, Lo Shu analysis,
// number checks and compatibility. All descriptions are original summaries of
// traditional associations — reflective, never certain predictions.
import { reduce, PYTH, CHALDEAN, VOWELS, letters, NUMBER_THEMES } from "./numerology";

const digitSum = (n: number) => String(n).split("").reduce((a, d) => a + Number(d), 0);
const sumL = (L: string[], t: Record<string, number>) => L.reduce((a, c) => a + (t[c] || 0), 0);
export const single = (n: number) => reduce(n, false);
export const KARMIC_DEBTS = [13, 14, 16, 19] as const;
/** First karmic debt number met while reducing a total (13, 14, 16 or 19), if any. */
function debtIn(n: number): number | null {
  let x = n;
  for (;;) { if ((KARMIC_DEBTS as readonly number[]).includes(x)) return x; if (x <= 9) return null; x = digitSum(x); }
}

export function parseYMD(date: string) { const [y, m, d] = date.split("-").map(Number); return { y, m, d }; }
export const validDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date));

/* ───────── Core numbers ───────── */

export interface Core {
  lifePath: number; expression: number; soulUrge: number; personality: number; birthday: number; maturity: number; attitude: number;
  balance: number; hiddenPassion: number[]; karmicLessons: number[]; subconscious: number; counts: number[];
  debts: { where: string; n: number }[]; driver: number; conductor: number;
  chaldeanTotal: number; chaldean: number; firstChaldean: number; cornerstone: string; capstone: string; firstVowel: string;
  raw: { lp: number; expr: number; soul: number; pers: number };
}

export function coreNumbers(name: string, date: string): Core {
  const L = letters(name);
  const vowels = L.filter((c) => VOWELS.has(c)), cons = L.filter((c) => !VOWELS.has(c));
  const { y, m, d } = parseYMD(date);
  const lpRaw = reduce(y) + reduce(m) + reduce(d);
  const exprRaw = sumL(L, PYTH), soulRaw = sumL(vowels, PYTH), persRaw = sumL(cons, PYTH);
  const lifePath = reduce(lpRaw), expression = reduce(exprRaw);
  const counts = Array(10).fill(0) as number[];
  L.forEach((c) => counts[PYTH[c]]++);
  const max = Math.max(...counts.slice(1));
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = letters(words[0] ?? "");
  const debts: { where: string; n: number }[] = [];
  ([["Life path", lpRaw], ["Expression", exprRaw], ["Soul urge", soulRaw], ["Personality", persRaw], ["Birthday", d]] as const).forEach(([where, n]) => { const x = debtIn(n); if (x) debts.push({ where, n: x }); });
  const karmicLessons = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => counts[n] === 0);
  const chaldeanTotal = sumL(L, CHALDEAN);
  return {
    lifePath, expression, soulUrge: reduce(soulRaw), personality: reduce(persRaw), birthday: reduce(d),
    maturity: reduce(single(lifePath) + single(expression)), attitude: reduce(m + d),
    balance: single(words.reduce((a, w) => a + (PYTH[letters(w)[0] ?? ""] || 0), 0)),
    hiddenPassion: max > 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => counts[n] === max) : [],
    karmicLessons, subconscious: 9 - karmicLessons.length, counts, debts,
    driver: single(d), conductor: single(lpRaw),
    chaldeanTotal, chaldean: single(chaldeanTotal), firstChaldean: sumL(first, CHALDEAN),
    cornerstone: first[0] ?? "", capstone: first[first.length - 1] ?? "", firstVowel: first.find((c) => VOWELS.has(c)) ?? "",
    raw: { lp: lpRaw, expr: exprRaw, soul: soulRaw, pers: persRaw },
  };
}

export const CORE_INFO: Record<string, string> = {
  lifePath: "From the full birth date. The main road of the life — the lessons and strengths that keep returning.",
  expression: "All letters of the birth name. Natural talents and the way you tend to get things done.",
  soulUrge: "Vowels of the name. What you privately want and what feels fulfilling.",
  personality: "Consonants of the name. The first impression you give before people know you.",
  birthday: "Day of the month. A specific gift you carry and can rely on.",
  maturity: "Life path + expression. A theme that grows stronger after about age 35–40.",
  attitude: "Month + day. Your typical first reaction and the attitude others see.",
  balance: "Initials of each name. How you tend to steady yourself under pressure.",
  subconscious: "9 minus the number of missing digits in the name. How resourceful you feel in a crisis.",
};

export const KARMIC_DEBT_TEXT: Record<number, string> = {
  13: "Associated with work and patience: progress comes through steady effort rather than shortcuts.",
  14: "Associated with freedom and moderation: balance change and excitement with commitment.",
  16: "Associated with ego and renewal: humility after setbacks opens a deeper path.",
  19: "Associated with independence and help: learning to accept support as well as lead.",
};

export const KARMIC_LESSON_TEXT: Record<number, string> = {
  1: "Confidence and initiative — practise speaking first and backing your own ideas.",
  2: "Patience and cooperation — practise listening and sharing credit.",
  3: "Self-expression — write, speak or create something regularly.",
  4: "Order and routine — build simple daily systems and keep them.",
  5: "Adaptability — welcome small changes and new experiences.",
  6: "Responsibility to others — show up reliably for family and community.",
  7: "Reflection — set aside quiet time to study and think things through.",
  8: "Money and authority — learn budgeting and take charge of practical matters.",
  9: "Compassion and letting go — give generously and release old grievances.",
};

/* ───────── Pinnacles, challenges and cycles ───────── */

export function pinnacles(date: string, lifePathN: number) {
  const { y, m, d } = parseYMD(date);
  const M = single(m), D = single(d), Y = single(y);
  const p1 = reduce(M + D), p2 = reduce(D + Y), p3 = reduce(single(p1) + single(p2)), p4 = reduce(M + Y);
  const c1 = Math.abs(M - D), c2 = Math.abs(D - Y), c3 = Math.abs(c1 - c2), c4 = Math.abs(M - Y);
  const end1 = 36 - single(lifePathN);
  const spans: [number, number | null][] = [[0, end1], [end1 + 1, end1 + 9], [end1 + 10, end1 + 18], [end1 + 19, null]];
  return [p1, p2, p3, p4].map((p, i) => ({ n: i + 1, pinnacle: p, challenge: [c1, c2, c3, c4][i], from: spans[i][0], to: spans[i][1], startYear: y + spans[i][0] }));
}

export const CHALLENGE_TEXT: Record<number, string> = {
  0: "The 'choice' challenge — no single obstacle; every lesson is open, so direction must be chosen consciously.",
  1: "Asserting yourself without overpowering others.",
  2: "Oversensitivity — learning not to take everything personally.",
  3: "Scattered energy or self-doubt in expressing yourself.",
  4: "Rigidity versus discipline — finding steady, flexible order.",
  5: "Restlessness — using freedom wisely rather than escaping.",
  6: "Perfectionism and over-responsibility in relationships.",
  7: "Isolation or distrust — opening up while keeping depth.",
  8: "Attitudes to money and power — neither fearing nor chasing them.",
};

export const YEAR_TEXT: Record<number, { title: string; text: string }> = {
  1: { title: "Beginnings", text: "Plant seeds: start projects, take initiative and set the tone for a nine-year cycle." },
  2: { title: "Patience", text: "Growth below the surface: partnerships, details and diplomacy matter more than speed." },
  3: { title: "Expression", text: "Social and creative energy: share ideas, enjoy people, avoid scattering effort." },
  4: { title: "Foundations", text: "Work, structure and health routines: steady effort builds something lasting." },
  5: { title: "Change", text: "Movement, travel and new options: stay flexible but keep commitments in view." },
  6: { title: "Home & care", text: "Family, responsibility and relationships take centre stage; good for nurturing." },
  7: { title: "Reflection", text: "Study, rest and inner work: a quieter year for understanding rather than pushing." },
  8: { title: "Harvest & power", text: "Career, finances and authority: effort meets recognition when handled ethically." },
  9: { title: "Completion", text: "Finish, forgive and clear space: endings make room for the next cycle." },
  11: { title: "Inspiration", text: "A heightened 2 year: intuition and insight, with sensitivity to manage." },
  22: { title: "Master building", text: "A heightened 4 year: large practical plans can take shape." },
};

export function cycles(date: string, at = new Date()) {
  const { m, d } = parseYMD(date);
  const Y = at.getFullYear(), M = at.getMonth() + 1, D = at.getDate();
  const py = single(single(m) + single(d) + single(Y));
  const pm = single(py + single(M));
  const pd = single(pm + single(D));
  const uy = single(Y);
  const upcoming = Array.from({ length: 9 }, (_, i) => ({ year: Y + i, n: single(single(m) + single(d) + single(Y + i)) }));
  const months = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, n: single(py + single(i + 1)) }));
  return { py, pm, pd, uy, upcoming, months };
}

/* ───────── Chaldean compounds ───────── */

type Tone = "good" | "bad" | "mixed";
const C: Record<number, [string, Tone]> = {
  10: ["Wheel turning — renewal and recognition earned through your own effort", "good"],
  11: ["Tests of trust — stay alert to hidden rivalry and divided loyalties", "mixed"],
  12: ["Giving too much — guard against anxiety from overextending for others", "bad"],
  13: ["Upheaval and reinvention — change that clears the way if embraced", "mixed"],
  14: ["Movement and trade — opportunity with risk; be careful with speculation", "mixed"],
  15: ["Charm and magnetism — help and gifts arrive through others", "good"],
  16: ["Sudden falls of pride — plans need humility and backup", "bad"],
  17: ["Star of hope — reputation that outlasts difficulties", "good"],
  18: ["Conflict and confusion — vigilance in dealings and paperwork", "bad"],
  19: ["Sunrise — vitality, honour and visible success", "good"],
  20: ["Awakening — a new calling or purpose comes into view", "good"],
  21: ["The crown — reward after persistence", "good"],
  22: ["Illusion — over-trusting and judging hastily", "bad"],
  23: ["Royal favour — help from seniors and success in plans", "good"],
  24: ["Love and favour — support from partners and those in power", "good"],
  25: ["Strength through trials — wisdom gathered from experience", "good"],
  26: ["Draining partnerships — caution with guarantees and joint money", "bad"],
  27: ["Authority and command — a productive, creative mind", "good"],
  28: ["Gains then losses — trust carefully and secure what you build", "bad"],
  29: ["Unreliable friends — emotional tests and uncertainty", "bad"],
  30: ["Thoughtful retreat — mental strength over material push", "mixed"],
  31: ["Self-contained — independent but can become isolated", "mixed"],
  32: ["Communication and crowds — success when you trust your own judgement", "good"],
  37: ["Friendship and good partnerships — warmth and steady support", "good"],
  43: ["Revolution and opposition — struggle against resistance", "bad"],
  51: ["The warrior — sudden advancement, but it can stir rivals", "mixed"],
};
const SAME: Record<number, number> = { 33: 24, 34: 25, 35: 26, 36: 27, 38: 29, 39: 30, 40: 31, 41: 32, 42: 24, 44: 26, 45: 27, 46: 37, 47: 29, 48: 30, 49: 31, 50: 32, 52: 43 };

export function compound(n: number): { n: number; text: string; tone: Tone; via?: number } {
  let x = n;
  while (x > 52) x = digitSum(x);
  if (x < 10) {
    const t = NUMBER_THEMES[x];
    return { n: x, text: t ? `${t.title} — ${t.keywords.toLowerCase()}` : "", tone: [4, 8].includes(x) ? "mixed" : "good", via: x !== n ? n : undefined };
  }
  const base = SAME[x] ?? x;
  const [text, tone] = C[base];
  return { n: x, text, tone, via: x !== n ? n : undefined };
}
export const COMPOUND_LIST = Array.from({ length: 43 }, (_, i) => compound(i + 10));

/* ───────── Friendly numbers, name and business correction ───────── */

/** One widely used Chaldean–Vedic friendship table. Schools differ. */
export const FRIENDLY: Record<number, { good: number[]; avoid: number[] }> = {
  1: { good: [1, 3, 5, 9], avoid: [8] },
  2: { good: [1, 2, 3, 5], avoid: [4, 8, 9] },
  3: { good: [1, 2, 3, 5, 9], avoid: [6] },
  4: { good: [1, 5, 6, 7], avoid: [2, 8, 9] },
  5: { good: [1, 3, 5, 6], avoid: [] },
  6: { good: [5, 6, 9], avoid: [3] },
  7: { good: [1, 5, 6], avoid: [9] },
  8: { good: [5, 6], avoid: [1, 2, 4, 8] },
  9: { good: [1, 3, 5, 9], avoid: [8] },
};

export function luckyFor(driver: number, conductor: number) {
  const a = FRIENDLY[driver], b = FRIENDLY[conductor];
  const avoid = [...new Set([...a.avoid, ...b.avoid])];
  let good = a.good.filter((n) => b.good.includes(n) && !avoid.includes(n));
  if (!good.length) good = [...new Set([...a.good, ...b.good])].filter((n) => !avoid.includes(n));
  if (!good.length) good = [5];
  return { good, avoid };
}

export interface NameCheck { total: number; reduced: number; comp: ReturnType<typeof compound>; verdict: Tone; why: string }
export function checkName(fullName: string, good: number[], avoid: number[]): NameCheck {
  const total = sumL(letters(fullName), CHALDEAN);
  const reduced = single(total);
  const comp = compound(total);
  const inGood = good.includes(reduced), bad = avoid.includes(reduced);
  const verdict: Tone = bad || comp.tone === "bad" ? (inGood ? "mixed" : "bad") : inGood && comp.tone === "good" ? "good" : "mixed";
  const why = `${total} → ${reduced}. ${inGood ? `${reduced} is friendly to your numbers` : bad ? `${reduced} is listed as unfriendly to your numbers` : `${reduced} is neutral for your numbers`}; compound ${comp.n} is ${comp.tone === "good" ? "favourable" : comp.tone === "bad" ? "considered challenging" : "mixed"}.`;
  return { total, reduced, comp, verdict, why };
}

export interface Variant { word: string; full: string; change: string; check: NameCheck; cost: number }

function spellings(word: string): { w: string; change: string; cost: number }[] {
  const out: { w: string; change: string; cost: number }[] = [];
  const lower = word.toLowerCase();
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const add = (w: string, change: string, cost: number) => { if (w && w.toLowerCase() !== lower) out.push({ w: cap(w.toLowerCase()), change, cost }); };
  for (let i = 1; i < lower.length; i++) add(lower.slice(0, i + 1) + lower[i] + lower.slice(i + 1), `double the “${lower[i]}”`, 1);
  ["a", "e", "h", "i", "y"].forEach((ch) => add(lower + ch, `add “${ch}” at the end`, 1));
  for (let i = 1; i < lower.length; i++) if (!"aeiouh".includes(lower[i - 1]) && "aeiou".includes(lower[i])) add(lower.slice(0, i) + "h" + lower.slice(i), `add “h” after “${lower[i - 1]}”`, 2);
  for (let i = 1; i < lower.length; i++) if (lower[i] === lower[i - 1]) add(lower.slice(0, i) + lower.slice(i + 1), `drop one “${lower[i]}”`, 1);
  const swaps: [string, string][] = [["i", "ee"], ["ee", "i"], ["y", "i"], ["i", "y"], ["c", "k"], ["k", "c"], ["u", "oo"], ["oo", "u"], ["s", "z"], ["ph", "f"], ["f", "ph"], ["v", "w"], ["w", "v"], ["a", "aa"], ["aa", "a"]];
  swaps.forEach(([a, b]) => { const i = lower.indexOf(a, 1); if (i > 0) add(lower.slice(0, i) + b + lower.slice(i + a.length), `“${a}” → “${b}”`, 2); });
  for (let i = 1; i < lower.length; i++) if (i === lower.length - 1 && "aeiou".includes(lower[i])) add(lower.slice(0, i), `drop the final “${lower[i]}”`, 2);
  return out;
}

/** Spelling variants of one word of a name whose Chaldean totals suit the given numbers. */
export function nameVariants(fullName: string, wordIndex: number, good: number[], avoid: number[], limit = 18): Variant[] {
  const words = fullName.trim().split(/\s+/);
  const target = words[wordIndex];
  if (!target) return [];
  const seen = new Set<string>();
  const res: Variant[] = [];
  for (const s of spellings(target)) {
    const w2 = [...words]; w2[wordIndex] = s.w;
    const full = w2.join(" ");
    if (seen.has(full)) continue; seen.add(full);
    const check = checkName(full, good, avoid);
    if (check.verdict === "good") res.push({ word: s.w, full, change: s.change, check, cost: s.cost });
  }
  return res.sort((a, b) => a.cost - b.cost || a.full.length - b.full.length).slice(0, limit);
}

export const BUSINESS_SUFFIXES = ["", "Co", "& Co", "Group", "Studio", "Labs", "Ventures", "Global", "Solutions", "Enterprises", "Works", "House", "Pvt Ltd", "Ltd", "LLP", "Inc", "Trading", "Partners"];
export function businessVariants(base: string, good: number[], avoid: number[]) {
  const out: { full: string; change: string; check: NameCheck }[] = [];
  const clean = base.trim();
  BUSINESS_SUFFIXES.forEach((sfx) => {
    const full = sfx ? `${clean} ${sfx}` : clean;
    const check = checkName(full, good, avoid);
    if (sfx && check.verdict === "good") out.push({ full, change: `add “${sfx}”`, check });
  });
  const words = clean.split(/\s+/);
  words.forEach((_, i) => nameVariants(clean, i, good, avoid, 8).forEach((v) => out.push({ full: v.full, change: v.change, check: v.check })));
  const seen = new Set<string>();
  return out.filter((o) => (seen.has(o.full) ? false : (seen.add(o.full), true))).slice(0, 24);
}

export const INDUSTRY: Record<number, string> = {
  1: "Leadership brands, government work, energy, start-ups, personal brands",
  2: "Hospitality, counselling, dairy and beverages, partnerships, care services",
  3: "Education, publishing, advisory, consulting, finance guidance",
  4: "Technology, engineering, logistics, unconventional products",
  5: "Trade, travel, media, marketing, communication, retail",
  6: "Beauty, fashion, hotels, home, arts, luxury, wellness",
  7: "Research, healing, analytics, spiritual or specialist services",
  8: "Manufacturing, real estate, mining, law, long-horizon industries",
  9: "Sports, construction, defence, surgery and medicine, energy",
};

/* ───────── Number associations (Vedic numerology) ───────── */

export const NUMBER_PLANET: Record<number, { planet: string; day: string; colours: string; direction: string; gem: string; free: string }> = {
  1: { planet: "Sun", day: "Sunday", colours: "Gold, orange, copper", direction: "East", gem: "Ruby", free: "Watch the sunrise, offer water to the Sun, keep promises to your father or mentors." },
  2: { planet: "Moon", day: "Monday", colours: "White, cream, silver", direction: "North-west", gem: "Pearl", free: "Drink enough water, rest well, spend time near water, respect your mother." },
  3: { planet: "Jupiter", day: "Thursday", colours: "Yellow, saffron", direction: "North-east", gem: "Yellow sapphire", free: "Teach or share knowledge, respect teachers, give food on Thursdays." },
  4: { planet: "Rahu", day: "Saturday", colours: "Smoky grey, khaki", direction: "South-west", gem: "Hessonite", free: "Keep routines, avoid shortcuts, clear clutter, practise honesty in small things." },
  5: { planet: "Mercury", day: "Wednesday", colours: "Green, light shades", direction: "North", gem: "Emerald", free: "Read, write and learn; keep your word in business; feed birds." },
  6: { planet: "Venus", day: "Friday", colours: "White, pink, pastel", direction: "South-east", gem: "Diamond or white sapphire", free: "Keep your space clean and beautiful, respect partners, support the arts." },
  7: { planet: "Ketu", day: "Tuesday / Thursday", colours: "Smoky, multicolour", direction: "North-west", gem: "Cat's eye", free: "Meditate, volunteer quietly, care for dogs or strays." },
  8: { planet: "Saturn", day: "Saturday", colours: "Black, dark grey, deep purple", direction: "West", gem: "Blue sapphire (only after careful advice)", free: "Serve elders and workers, be punctual, keep finances disciplined." },
  9: { planet: "Mars", day: "Tuesday", colours: "Red, coral, maroon", direction: "South", gem: "Red coral", free: "Exercise, channel anger into effort, help siblings, donate blood if healthy." },
};

/* ───────── Lo Shu grid ───────── */

export const LOSHU_LAYOUT = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
export const LOSHU_TEXT: Record<number, { area: string; one: string; two: string; many: string; missing: string; fix: string }> = {
  1: { area: "Communication & career", one: "Expresses inner feelings with some effort; dependable at work.", two: "Clear, balanced communicator; good at explaining.", many: "Talkative or easily misunderstood; may over-explain.", missing: "May struggle to voice feelings; career direction can take longer to settle.", fix: "Keep a journal, practise speaking up in small groups, water-related décor in the North." },
  2: { area: "Sensitivity & intuition", one: "Sensitive and intuitive; reads moods well.", two: "Strong intuition, warm but can be hurt easily.", many: "Very sensitive; needs boundaries to avoid overwhelm.", missing: "Can seem impatient or miss subtle cues.", fix: "Practise active listening, keep pairs of objects in the South-west, spend time in nature." },
  3: { area: "Memory & imagination", one: "Good memory and creative thinking.", two: "Imaginative, quick learner, sharp mind.", many: "Lives in the head; can become detached or critical.", missing: "May need notes and structure to remember details; creativity grows with practice.", fix: "Use lists and reminders, learn a creative skill, add plants in the East." },
  4: { area: "Order & practicality", one: "Organised and methodical.", two: "Very practical, strong with hands-on tasks.", many: "Can become rigid or materialistic; schedule rest.", missing: "Discipline and orderliness need deliberate effort.", fix: "Use a simple daily planner, tidy one area daily, add greenery in the South-east." },
  5: { area: "Balance & stability", one: "Emotionally centred and adaptable.", two: "Determined and confident; strong willpower.", many: "Can push too hard or seek constant change.", missing: "Can feel unsettled; stability in plans takes work.", fix: "Keep the centre of home uncluttered, regular routines, grounding walks." },
  6: { area: "Home & responsibility", one: "Caring towards family, creative at home.", two: "Strong sense of duty; can worry about loved ones.", many: "Over-anxious about family; learn to let go.", missing: "May feel less tied to home; family bonds need conscious care.", fix: "Share family meals, keep the North-west clean, offer help to elders." },
  7: { area: "Learning through experience", one: "Learns from setbacks; spiritual interest.", two: "Deep thinker; may face losses that teach detachment.", many: "Repeated tests; avoid isolation and pessimism.", missing: "Can repeat the same mistakes; reflection helps.", fix: "Meditate, review lessons after each project, keep the West bright and tidy." },
  8: { area: "Detail & finance", one: "Methodical with money and details.", two: "Strong judgement, sometimes stubborn.", many: "Restless or materially focused; needs flexibility.", missing: "Money management may need deliberate habits.", fix: "Keep a budget, finish tasks fully, add earthy tones in the North-east." },
  9: { area: "Ambition & idealism", one: "Idealistic, ambitious and humane.", two: "Intelligent but can be critical of others.", many: "Can drift into daydreams or impatience.", missing: "May underestimate own ambition; start small goals.", fix: "Volunteer, set yearly goals, keep the South well lit." },
};

export const PLANE_TEXT: Record<string, { full: string; empty: string }> = {
  "Mental plane": { full: "Strong thinking and planning ability; quick to grasp ideas.", empty: "Arrow of weak memory — rely on notes and repetition." },
  "Emotional plane": { full: "Emotionally balanced, spiritually inclined and empathetic.", empty: "Arrow of hypersensitivity — learn to process feelings without retreating." },
  "Practical plane": { full: "Hands-on, organised and materially capable.", empty: "Arrow of disorder — practical routines need conscious building." },
  "Thought plane": { full: "Good planners who think things through before acting.", empty: "Arrow of confusion — break goals into small steps." },
  "Will plane": { full: "Determination and persistence; finishes what is started.", empty: "Arrow of frustration — keep commitments small and visible." },
  "Action plane": { full: "Turns ideas into action readily.", empty: "Arrow of passivity — schedule action, not only planning." },
  "Golden Yoga (diagonal)": { full: "Success through consistent effort and prosperity potential.", empty: "Arrow of scepticism — trust needs time; verify, then commit." },
  "Silver Yoga (diagonal)": { full: "Property, comfort and spiritual growth are supported.", empty: "Arrow of indecision — set deadlines for choices." },
};
export const PLANES = [
  { name: "Mental plane", nums: [4, 9, 2] }, { name: "Emotional plane", nums: [3, 5, 7] }, { name: "Practical plane", nums: [8, 1, 6] },
  { name: "Thought plane", nums: [4, 3, 8] }, { name: "Will plane", nums: [9, 5, 1] }, { name: "Action plane", nums: [2, 7, 6] },
  { name: "Golden Yoga (diagonal)", nums: [4, 5, 6] }, { name: "Silver Yoga (diagonal)", nums: [2, 5, 8] },
];

export function loShuGrid(date: string, opts: { driver: boolean; conductor: boolean }) {
  const digits = date.replace(/\D/g, "").split("").map(Number).filter((n) => n > 0);
  const { d } = parseYMD(date);
  const core = coreNumbers("", date);
  const extra: number[] = [];
  if (opts.driver && d > 9) extra.push(single(d));
  if (opts.conductor) extra.push(core.conductor);
  const counts = Array(10).fill(0) as number[];
  [...digits, ...extra].forEach((n) => counts[n]++);
  const planes = PLANES.map((p) => ({ ...p, state: p.nums.every((n) => counts[n] > 0) ? "full" as const : p.nums.every((n) => counts[n] === 0) ? "empty" as const : "partial" as const }));
  return { counts, planes, extra, missing: [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => counts[n] === 0), repeated: [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => counts[n] >= 3) };
}

/* ───────── Number checks ───────── */

export function checkDigits(value: string, driver: number, conductor: number) {
  const digits = value.replace(/\D/g, "").split("").map(Number);
  const letterSum = sumL(letters(value), CHALDEAN);
  const total = digits.reduce((a, b) => a + b, 0) + letterSum;
  const n = single(total);
  const { good, avoid } = luckyFor(driver, conductor);
  const freq = Array(10).fill(0) as number[];
  digits.forEach((x) => freq[x]++);
  const notes: string[] = [];
  if (freq[0] >= 3) notes.push("Several zeros — some traditions say they dilute the number's strength.");
  if (freq[8] >= 3) notes.push("Several 8s — often read as heavier, slower results; balance with friendly totals.");
  if (digits.length && digits[digits.length - 1] === driver) notes.push("Ends with your driver number — a commonly liked pattern.");
  const tone: Tone = avoid.includes(n) ? "bad" : good.includes(n) ? "good" : "mixed";
  return { total, n, comp: compound(total), tone, freq, notes, letterSum, digits };
}

export const HOUSE_TEXT: Record<number, string> = {
  1: "Independent households; good for self-starters and new ventures.",
  2: "Cooperative and peaceful; suits couples and caring families.",
  3: "Lively and social; good for creative work and gatherings.",
  4: "Stable and grounded; suits long-term savings and routines.",
  5: "Busy and changeable; good for travellers and communicators.",
  6: "Warm family home; nurturing, artistic and welcoming.",
  7: "Quiet and reflective; suits study, research and retreat.",
  8: "Ambitious and businesslike; suits building wealth with discipline.",
  9: "Generous and active; good for service, sport and humanitarian work.",
};

/* ───────── Compatibility ───────── */

const FAMILY = [[1, 5, 7], [2, 4, 8], [3, 6, 9]];
export function pairTone(a: number, b: number): { tone: Tone; text: string } {
  const x = single(a), y = single(b);
  if (x === y) return { tone: "good", text: "Same number — easy understanding, though you may share the same blind spots." };
  if (FAMILY.some((f) => f.includes(x) && f.includes(y))) return { tone: "good", text: "Same number family — natural rapport and similar pace." };
  if (FRIENDLY[x]?.avoid.includes(y) || FRIENDLY[y]?.avoid.includes(x)) return { tone: "bad", text: "Traditionally a challenging pair — needs patience and clear agreements." };
  if (FRIENDLY[x]?.good.includes(y) || FRIENDLY[y]?.good.includes(x)) return { tone: "good", text: "Friendly numbers — supportive, complementary energies." };
  return { tone: "mixed", text: "Neutral pairing — works well with conscious effort and communication." };
}

export function letterTable(name: string) {
  return letters(name).map((c) => ({ c, p: PYTH[c], ch: CHALDEAN[c], v: VOWELS.has(c) }));
}
