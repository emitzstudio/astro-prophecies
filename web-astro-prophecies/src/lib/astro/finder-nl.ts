// Turns a sentence typed in plain English into a logic tree for the Combination Finder.
// This is a small rule-based reader that runs in the browser: no network, no AI service, no cost.
// It understands planets, house lords, the Lagna, divisional charts (D1, D9 …), signs, houses,
// degrees, nakshatras, dignity, "same sign", trines, kendras, aspects, "not", "and" and "or".
import { NAKSHATRAS, SIGNS, SIGNS_SANSKRIT, type PlanetId } from "./constants";
import { exprErrors, SUPPORTED_VARGAS, describeExpr, type Atom, type Dignity, type Expr } from "./finder-expr";
import { REL_KINDS, memberName, type Member, type RelKind } from "./finder-relations";

export interface ParsedLine { text: string; join: "and" | "or" }
export interface ParsedQuery { expr: Expr | null; lines: ParsedLine[]; ignored: string[]; problems: string[] }

export const NL_EXAMPLES: { label: string; text: string }[] = [
  { label: "Moon, Sun and Rahu together in D1 and D9", text: "Moon, Sun and Rahu all are in the same sign in D1 as well as in D9" },
  { label: "Lords aspecting in D9, away from 8 and 12", text: "1st lord, 5th lord, 8th lord and 11th lord are aspecting (by 1,5,9 aspects) each other in D9 and in D1 they are not in 8 and 12 houses and they have degrees between 6 to 24 degrees" },
  { label: "Jupiter in Cancer and Saturn in Libra", text: "Jupiter in Cancer and Saturn in Libra in D1" },
  { label: "Venus or Mars in the 10th house", text: "Venus or Mars in the 10th house in D1, Moon in Taurus" },
];

const ORD_WORDS: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12 };
const NUM = "(?:\\d{1,2}(?:st|nd|rd|th)?|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)";
const NUMLIST = `${NUM}(?:\\s*(?:,|and|or)\\s*${NUM})*`;
const toNum = (t: string) => ORD_WORDS[t] ?? parseInt(t, 10);
const numsIn = (s: string) => (s.match(new RegExp(NUM, "g")) ?? []).map(toNum).filter((n) => n >= 1 && n <= 12);

const PLANET_WORDS: Record<string, PlanetId> = {
  sun: "Su", surya: "Su", ravi: "Su", moon: "Mo", chandra: "Mo", mars: "Ma", mangal: "Ma", mangala: "Ma", kuja: "Ma",
  mercury: "Me", budh: "Me", budha: "Me", jupiter: "Ju", guru: "Ju", brihaspati: "Ju", venus: "Ve", shukra: "Ve",
  saturn: "Sa", shani: "Sa", rahu: "Ra", ketu: "Ke",
};
const SIGN_WORDS: Record<string, number> = {};
SIGNS.forEach((n, i) => { SIGN_WORDS[n.toLowerCase()] = i; });
SIGNS_SANSKRIT.forEach((n, i) => { SIGN_WORDS[n.toLowerCase()] = i; });
Object.entries({ mesh: 0, vrishabh: 1, vrishab: 1, vrish: 1, mithun: 2, kark: 3, karak: 3, singh: 4, vrischik: 7, vrishchik: 7, dhanus: 8, makar: 9, kumbh: 10, meen: 11, sagittarious: 8 }).forEach(([k, v]) => { SIGN_WORDS[k] = v; });
const ELEMENTS: Record<string, number[]> = { fire: [0, 4, 8], earth: [1, 5, 9], air: [2, 6, 10], water: [3, 7, 11], movable: [0, 3, 6, 9], chara: [0, 3, 6, 9], fixed: [1, 4, 7, 10], sthira: [1, 4, 7, 10], dual: [2, 5, 8, 11], dwiswabhava: [2, 5, 8, 11], mutable: [2, 5, 8, 11] };
const HOUSE_SETS: Record<string, number[]> = {
  kendra: [1, 4, 7, 10], kendras: [1, 4, 7, 10], angular: [1, 4, 7, 10], trikona: [1, 5, 9], trikonas: [1, 5, 9], kona: [1, 5, 9], trine: [1, 5, 9], trines: [1, 5, 9],
  dusthana: [6, 8, 12], dusthanas: [6, 8, 12], upachaya: [3, 6, 10, 11], upachayas: [3, 6, 10, 11], maraka: [2, 7], marakas: [2, 7],
};
const NAK_WORDS: Record<string, number> = {};
NAKSHATRAS.forEach((n, i) => { NAK_WORDS[n.toLowerCase()] = i; });
Object.entries({
  ashwani: 0, aswini: 0, ashvini: 0, krithika: 2, kritika: 2, mrigasira: 4, mrigashirsha: 4, mrigasheersha: 4, aardra: 5, arudra: 5, punarvasu: 6, pushyami: 7, pooshya: 7, aslesha: 8, ashlesa: 8,
  "purvaphalguni": 10, "poorva phalguni": 10, "purva phalguni": 10, "purvaphalguni ": 10, "uttaraphalguni": 11, "uttara phalguni": 11, "uttara phalguni ": 11, "poorvaashadha": 19, "purva shadha": 19, "purvashadha": 19,
  "poorva ashadha": 19, "uttarashadha": 20, "uttara shadha": 20, shravan: 21, sravana: 21, shravana: 21, dhanishtha: 22, dhanista: 22, satabhisha: 23, shatabisha: 23, shatataraka: 23, "purvabhadrapada": 24, "poorva bhadrapada": 24, "purva bhadra": 24,
  "uttarabhadrapada": 25, "uttara bhadrapada": 25, "uttara bhadra": 25, jyeshta: 17, jyestha: 17, jyeshtha: 17, moola: 18, mool: 18, revathi: 26, swati: 14, svati: 14, chitta: 13, vishaka: 15, visakha: 15,
}).forEach(([k, v]) => { NAK_WORDS[k.trim()] = v; });
// Only the first "pushya"-style spellings above that are real keys matter; sort long names first when matching.
const alt = (keys: string[]) => keys.sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+")).join("|");
const PL_ALT = alt(Object.keys(PLANET_WORDS));
const SIGN_ALT = alt(Object.keys(SIGN_WORDS));
const NAK_ALT = alt(Object.keys(NAK_WORDS));

const STOP = new Set(("give me the chart charts day days date dates time times when all are is was were they them their theirs of and or each other to in at by then if have has having there with from for show find search want need see get where that this these those be being been both as well will which whenever should must can could also any either one only same sign signs house houses degree degrees deg aspect aspects aspecting a an it its i my you please planet planets lord lords between no not never nor but what how many together position positions placed placement sitting situated falling lies lie occupy occupying occupies like such exactly simultaneously moment moments period periods year years next on do does did us we our out up down over under above below than more less least most is so very just who whose while during within through").split(/\s+/));

function normalize(raw: string): string {
  let s = ` ${raw.toLowerCase()} `;
  s = s.replace(/[“”"]/g, "").replace(/[&+]/g, " and ");
  s = s.replace(/\(([^)]*)\)/g, " $1 ");
  s = s.replace(/\b(?:navamsha|navamsa|navamsh|navmansh|navansh)\b(?:\s+chart)?/g, "d9");
  s = s.replace(/\b(?:rashi|rasi)\s+chart\b|\bbirth\s+chart\b|\blagna\s+chart\b/g, "d1");
  s = s.replace(/\bdasamsha\b|\bdashamsha\b|\bdasamsa\b/g, "d10").replace(/\bsaptamsha\b|\bsaptamsa\b/g, "d7").replace(/\bdrekkana\b/g, "d3").replace(/\bdwadashamsha\b|\bdwadasamsa\b/g, "d12").replace(/\bshashtiamsha\b/g, "d60").replace(/\bhora\b/g, "d2");
  s = s.replace(/\bd[\s-]?(\d{1,2})\b/g, "d$1");
  s = s.replace(/(\d)\s*,\s*(?=\d)/g, "$1 and ");
  s = s.replace(/[’']/g, "'").replace(/\s+/g, " ");
  return ` ${s.trim()} `;
}

interface Clause { text: string; or: boolean }
function splitClauses(s: string): Clause[] {
  const out: Clause[] = [];
  const sentences = s.split(/[.;\n!?]+/).map((x) => x.trim()).filter(Boolean);
  const SPLIT = /\s+(and|but|also|or|plus)\s+(?=(?:in\s+d\d|they\b|their\b|them\b|these\b|all\s+of\s+them|not\b|also\b|then\b|having\b|with\s+degrees?|degrees?\b|the\s+degrees?|the\s+houses?))/;
  for (const sent of sentences) {
    let or = /^or\s/.test(sent);
    const text = sent.replace(/^(?:or|and|also|plus|then)\s+/, "");
    const parts = text.split(new RegExp(SPLIT.source, "g"));
    // parts: text, conj, text, conj, text …
    for (let i = 0; i < parts.length; i += 2) {
      const t = parts[i].trim();
      if (t) out.push({ text: t, or: i === 0 ? or : parts[i - 1] === "or" });
      or = false;
    }
  }
  return out;
}

// "Jupiter in Cancer and Saturn in Libra" is two statements: split where a new subject starts after a finished predicate.
function splitSubjects(c: Clause): Clause[] {
  const MS = `(?:(?:lagna|ascendant|asc)\\s+lords?|${NUM}\\s+(?:house\\s+)?lords?|${PL_ALT})`;
  const re = new RegExp(`(?:\\s*,\\s*(?:(and|or)\\s+)?|\\s+(and|or)\\s+)(?=${MS}(?:\\s*(?:,|and|or)\\s*${MS})*\\s+(?:in|at|is|are|exalted|debilitated|aspect\\w*|conjunct\\w*|not|with|between)\\b)`, "g");
  const out: Clause[] = [];
  let cut = 0, or = c.or;
  for (let m = re.exec(c.text); m; m = re.exec(c.text)) {
    const left = c.text.slice(cut, m.index);
    if (!/\b(?:in|at|exalted|debilitated|aspect\w*|conjunct\w*|own)\b/.test(left)) continue;
    out.push({ text: left.trim(), or });
    or = (m[1] ?? m[2]) === "or";
    cut = m.index + m[0].length;
  }
  out.push({ text: c.text.slice(cut).trim(), or });
  return out.filter((x) => x.text);
}

interface Hit { start: number; end: number; key: string; build: (ctx: { members: Member[]; mode: "all" | "any"; vargas: number[]; neg: boolean }) => Expr | null; groupRel?: boolean }
const blank = (s: string, a: number, b: number) => s.slice(0, a) + " ".repeat(b - a) + s.slice(b);

function distKinds(nums: number[]): RelKind | null {
  const k = [...new Set(nums)].sort((a, b) => a - b).join(",");
  const M: Record<string, RelKind> = { "1,5,9": "trine", "5,9": "trine", "1,4,7,10": "kendra", "4,7,10": "kendra", "7": "opp", "1,7": "opp", "1": "conj", "2,12": "2-12", "1,2,12": "2-12", "3,11": "3-11", "6,8": "6-8" };
  return M[k] ?? null;
}

function parseClause(text: string, prevMembers: Member[], problems: string[]): { expr: Expr | null; members: Member[]; used: string } {
  let work = text;
  const mask = (a: number, b: number) => { work = blank(work, a, b); };

  // ----- who -----
  const members: Member[] = [];
  const spans: [number, number][] = [];
  const MEM = new RegExp(
    `\\blord\\s+of\\s+(?:the\\s+)?(${NUM})(?:\\s*house)?\\b|(${NUMLIST})\\s+(?:house\\s+)?lords?\\b|\\b(?:lagna|ascendant|ascendent|asc)\\s+lords?\\b|\\blagnesh(?:a)?\\b|\\b(lagna|ascendant|ascendent|rising\\s+sign|rising)\\b|\\b(${PL_ALT})\\b`, "g");
  for (let m = MEM.exec(work); m; m = MEM.exec(work)) {
    const push = (x: Member) => { if (!members.includes(x)) members.push(x); };
    if (m[1]) push(`L${toNum(m[1])}` as Member);
    else if (m[2]) numsIn(m[2]).forEach((n) => push(`L${n}` as Member));
    else if (m[3]) push("As");
    else if (m[4]) push(PLANET_WORDS[m[4].replace(/\s+/g, " ")]);
    else push("L1");
    spans.push([m.index, m.index + m[0].length]);
  }
  const memberSpanText = spans.length ? text.slice(spans[0][0], spans[spans.length - 1][1]) : "";
  spans.forEach(([a, b]) => mask(a, b));
  let mode: "all" | "any" = /\bor\b/.test(memberSpanText) && !/\band\b|,/.test(memberSpanText) ? "any" : "all";
  if (/\b(?:any\s+of|either|at\s+least\s+one|one\s+of|any\s+one)\b/.test(text)) mode = "any";
  if (/\b(?:all|each|both|every)\b/.test(text) && !/\bany\b/.test(text)) mode = "all";
  const who = members.length ? members : prevMembers;

  // ----- which charts -----
  const phrases: { start: number; vargas: number[] }[] = [];
  const VP = /\b(?:in|of|from|on|for|at|under)\s+(?:both\s+|all\s+)?(?:the\s+)?d\d{1,2}(?:\s*(?:,|and|or|as\s+well\s+as|plus|along\s+with)\s*(?:in\s+|of\s+)?(?:the\s+)?d\d{1,2})*(?:\s+chart)?/g;
  for (let m = VP.exec(work); m; m = VP.exec(work)) {
    phrases.push({ start: m.index, vargas: [...m[0].matchAll(/d(\d{1,2})/g)].map((x) => Number(x[1])) });
    mask(m.index, m.index + m[0].length);
  }
  if (!phrases.length) {
    const bare = /\bd(\d{1,2})\b/g;
    const hits = [...work.matchAll(bare)];
    if (hits.length) { phrases.push({ start: 0, vargas: hits.map((x) => Number(x[1])) }); hits.forEach((h) => mask(h.index!, h.index! + h[0].length)); }
  }
  for (const p of phrases) {
    const bad = p.vargas.filter((v) => !SUPPORTED_VARGAS.includes(v));
    if (bad.length) problems.push(`D${bad.join(", D")} is not available. Use D${SUPPORTED_VARGAS.join(", D")}.`);
    p.vargas = [...new Set(p.vargas.filter((v) => SUPPORTED_VARGAS.includes(v)))];
  }
  const vargasFor = (pos: number): number[] => {
    const after = phrases.find((p) => p.start >= pos && p.vargas.length);
    if (after) return after.vargas;
    const before = [...phrases].reverse().find((p) => p.start < pos && p.vargas.length);
    return before ? before.vargas : [1];
  };

  // ----- what -----
  const hits: Hit[] = [];
  const add = (re: RegExp, make: (m: RegExpExecArray) => Hit["build"] | null, groupRel = false) => {
    const r = new RegExp(re.source, "g");
    for (let m = r.exec(work); m; m = r.exec(work)) {
      const build = make(m);
      if (build) { hits.push({ start: m.index, end: m.index + m[0].length, key: m[0], build, groupRel }); mask(m.index, m.index + m[0].length); r.lastIndex = m.index + m[0].length; }
    }
  };
  const relBuild = (kinds: RelKind[]): Hit["build"] => ({ members, mode, vargas, neg }) => {
    const ms = members;
    if (ms.length < 2) { problems.push(`"${text.trim()}": a relationship needs at least two planets, lords or the Lagna.`); return null; }
    const per = vargas.map((v): Expr => {
      if (mode === "any" && ms.length > 2) {
        const pairs: Expr[] = [];
        for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) pairs.push({ op: "atom", atom: { t: "rel", members: [ms[i], ms[j]], kinds, varga: v } });
        return { op: "or", kids: pairs };
      }
      return { op: "atom", atom: { t: "rel", members: ms, kinds, varga: v } };
    });
    const e: Expr = per.length === 1 ? per[0] : { op: "and", kids: per };
    return neg ? { op: "not", kid: e } : e;
  };
  const single = (mk: (m: Member, v: number) => Atom, usesVarga = true): Hit["build"] => ({ members, mode, vargas, neg }) => {
    if (!members.length) { problems.push(`"${text.trim()}": say which planet, lord or Lagna this is about.`); return null; }
    const perV = (usesVarga ? vargas : [1]).map((v): Expr => {
      const atoms: Expr[] = members.map((m) => { const a: Expr = { op: "atom", atom: mk(m, v) }; return neg ? { op: "not", kid: a } : a; });
      return atoms.length === 1 ? atoms[0] : { op: mode === "any" ? "or" : "and", kids: atoms };
    });
    return perV.length === 1 ? perV[0] : { op: "and", kids: perV };
  };
  // vargas / members / neg are filled when the hit is built; wrap so `add` callbacks can stay short.
  let vargas: number[] = [1], neg = false;
  void vargas; void neg;

  // numeric aspects first ("by 1, 5 and 9 aspects")
  add(/(?:aspect(?:s|ing|ed)?\s+)?(?:by|with|through|via|of)?\s*(\d{1,2}(?:th|st|nd|rd)?(?:\s+(?:and|or)\s+\d{1,2}(?:th|st|nd|rd)?)*)\s+aspects?\b/, (m) => {
    const k = distKinds(numsIn(m[1]));
    if (!k) { problems.push(`I can't turn aspects at distances ${numsIn(m[1]).join(", ")} into a relationship. Try 1, 5, 9 (trine) or 4, 7, 10 (kendra).`); return null; }
    return relBuild([k]);
  }, true);
  add(/\b(?:in\s+)?(?:the\s+)?same\s+(?:sign|rashi|house|bhava)\b|\btogether\b|\bconjunct(?:ion|ing|s)?\b|\bconjoin(?:ed|ing)?\b|\bjoin(?:ed|ing)?\b/, () => relBuild(["conj"]), true);
  add(/\b(?:in\s+)?trine\s+(?:to|from|with)\b|\btrikona\s+(?:to|from|with)\b|\bin\s+trine\b|\bmutual\s+trines?\b/, () => relBuild(["trine"]), true);
  add(/\bkendras?\s+(?:to|from|with)\b|\bmutual\s+kendras?\b/, () => relBuild(["kendra"]), true);
  add(/\bopposite\b|\bopposing\b|\bfacing\s+each\s+other\b|\bsamsaptak\w*/, () => relBuild(["opp"]), true);
  add(/\bshadashtak\w*|\b6(?:th)?\s+(?:and|or)\s+8(?:th)?\s+from\s+each\s+other\b/, () => relBuild(["6-8"]), true);
  add(/\bdwirdwadash\w*|\bdwi?r?dwadas\w*/, () => relBuild(["2-12"]), true);
  const each = /\beach\s+other\b|\bmutual(?:ly)?\b|\bone\s+another\b/.test(text);
  add(/\bmutual(?:ly)?\s+aspect\w*|\baspect(?:s|ing|ed)?\b|\bdrishti\b|\bdrishta\b|\blook(?:s|ing)?\s+at\b|\bcasting\s+aspect\b/, () => relBuild([each ? "mutual" : "drishti"]), true);

  // degrees inside the sign
  const D = "(\\d{1,2}(?:\\.\\d+)?)";
  const degAtom = (min: number, max: number) => single((m) => ({ t: "deg", member: m, min, max }), false);
  add(new RegExp(`(?:between|from)?\\s*${D}\\s*(?:°|degrees?|deg)?\\s*(?:to|and|-|–|till|until|through)\\s*${D}\\s*(?:°|degrees?|deg)\\b`), (m) => degAtom(Math.min(+m[1], +m[2]), Math.max(+m[1], +m[2])));
  add(new RegExp(`\\b(?:degrees?|deg)\\s+(?:between|from|of|in)?\\s*${D}\\s*(?:to|and|-|–|till|until)\\s*${D}\\b`), (m) => degAtom(Math.min(+m[1], +m[2]), Math.max(+m[1], +m[2])));
  add(new RegExp(`\\b(?:above|over|more\\s+than|greater\\s+than|beyond|after)\\s*${D}\\s*(?:°|degrees?|deg)\\b`), (m) => degAtom(+m[1], 30));
  add(new RegExp(`\\b(?:below|under|less\\s+than|before|up\\s+to|within|at\\s+most)\\s*${D}\\s*(?:°|degrees?|deg)\\b`), (m) => degAtom(0, +m[1]));

  // dignity
  const dig = (k: Dignity) => single((m, v) => ({ t: "dignity", member: m, varga: v, kind: k }));
  add(/\b(?:exalted|exaltation|uchcha|uccha)\b/, () => dig("exalted"));
  add(/\b(?:debilitated|debilitation|neecha|neech)\b/, () => dig("debilitated"));
  add(/\b(?:in\s+)?(?:its\s+|their\s+)?own\s+(?:sign|house|rashi)s?\b|\bswa?kshetra\b|\bswarashi\b/, () => dig("own"));

  // nakshatra
  add(new RegExp(`\\b(?:in|at)\\s+(?:the\\s+)?((?:${NAK_ALT})(?:\\s*(?:,|and|or)\\s*(?:${NAK_ALT}))*)(?:\\s+nakshatra)?\\b`), (m) => {
    const naks = [...new Set([...m[1].matchAll(new RegExp(`(${NAK_ALT})`, "g"))].map((x) => NAK_WORDS[x[1].replace(/\s+/g, " ")]).filter((x) => x !== undefined))];
    return naks.length ? single((mm) => ({ t: "nak", member: mm, naks }), false) : null;
  });

  // houses
  const houseBuild = (houses: number[]) => single((m, v) => ({ t: "house", member: m, varga: v, houses }));
  add(new RegExp(`\\b(?:in|at)\\s+(?:the\\s+)?(${NUMLIST})\\s+(?:houses?|bhavas?)\\b`), (m) => { const h = [...new Set(numsIn(m[1]))]; return h.length ? houseBuild(h) : null; });
  add(new RegExp(`\\b(?:in|at)\\s+(?:the\\s+)?(?:houses?|bhavas?)\\s+(?:no\\.?\\s*)?(${NUMLIST})\\b`), (m) => { const h = [...new Set(numsIn(m[1]))]; return h.length ? houseBuild(h) : null; });
  add(/\b(?:in|at)\s+(?:a\s+|the\s+)?(kendras?|trikonas?|kona|trines?|dusthanas?|upachayas?|marakas?|angular)\b(?:\s+houses?)?/, (m) => houseBuild(HOUSE_SETS[m[1]]));

  // signs
  add(/\b(?:in|at)\s+(?:a\s+|the\s+)?(fire|earth|air|water|movable|chara|fixed|sthira|dual|mutable|dwiswabhava)\s+signs?\b/, (m) => { const s = ELEMENTS[m[1]]; return single((mm, v) => ({ t: "sign", member: mm, varga: v, signs: s })); });
  add(new RegExp(`\\b(?:in|at)\\s+(?:the\\s+)?(?:sign\\s+(?:of\\s+)?)?((?:${SIGN_ALT})(?:\\s*(?:,|and|or)\\s*(?:${SIGN_ALT}))*)(?:\\s+sign)?\\b`), (m) => {
    const signs = [...new Set([...m[1].matchAll(new RegExp(`(${SIGN_ALT})`, "g"))].map((x) => SIGN_WORDS[x[1]]))];
    return signs.length ? single((mm, v) => ({ t: "sign", member: mm, varga: v, signs })) : null;
  });

  // ----- put the pieces together -----
  hits.sort((a, b) => a.start - b.start);
  if (!hits.length) return { expr: null, members: who, used: work };
  const exprs: { e: Expr; joinOr: boolean }[] = [];
  let prevEnd = 0, prevJoinText = "";
  for (const h of hits) {
    const between = text.slice(prevEnd, h.start);
    neg = /\b(?:not|never|nor|without|none|neither|isn't|aren't|don't|doesn't|won't)\b|n't\b/.test(between);
    vargas = vargasFor(h.start);
    const e = h.build({ members: who, mode, vargas, neg });
    if (e) exprs.push({ e, joinOr: exprs.length > 0 && /\bor\b/.test(prevJoinText) && !/\band\b/.test(prevJoinText) });
    prevJoinText = between;
    prevEnd = h.end;
  }
  // AND binds tighter than OR
  const groups: Expr[][] = [];
  for (const x of exprs) { if (!groups.length || x.joinOr) groups.push([x.e]); else groups[groups.length - 1].push(x.e); }
  const andOf = (xs: Expr[]): Expr => (xs.length === 1 ? xs[0] : { op: "and", kids: xs });
  const expr: Expr | null = !groups.length ? null : groups.length === 1 ? andOf(groups[0]) : { op: "or", kids: groups.map(andOf) };
  return { expr, members: who, used: work };
}

export function parseQuery(raw: string): ParsedQuery {
  const problems: string[] = [];
  const text = normalize(raw).trim();
  if (!text) return { expr: null, lines: [], ignored: [], problems: [] };
  // a clause that only names a chart ("and in D9") belongs to the one before it
  const clauses: Clause[] = [];
  for (const c of splitClauses(text).flatMap(splitSubjects)) {
    const onlyVarga = /^(?:in\s+|of\s+)?(?:both\s+)?(?:the\s+)?d\d{1,2}(?:\s*(?:,|and|or|as\s+well\s+as)\s*(?:in\s+)?d\d{1,2})*(?:\s+chart)?$/.test(c.text);
    if (onlyVarga && clauses.length) clauses[clauses.length - 1].text += ` as well as ${c.text.replace(/^(?:in|of)\s+/, "in ")}`;
    else clauses.push(c);
  }
  let members: Member[] = [];
  const parts: { e: Expr; or: boolean; text: string }[] = [];
  const leftovers: string[] = [];
  for (const c of clauses) {
    const r = parseClause(c.text, members, problems);
    if (r.members.length) members = r.members;
    leftovers.push(r.used);
    if (r.expr) parts.push({ e: r.expr, or: c.or, text: c.text });
    else if (r.members.length && !/^\s*$/.test(c.text)) problems.push(`I found ${r.members.map(memberName).join(", ")} but no condition to check in: "${c.text.trim()}".`);
    else problems.push(`I could not find a condition in: "${c.text.trim()}".`);
  }
  const groups: Expr[][] = [];
  const lines: ParsedLine[] = [];
  parts.forEach((p, i) => {
    lines.push({ text: describeExpr(p.e), join: i > 0 && p.or ? "or" : "and" });
    if (!groups.length || (i > 0 && p.or)) groups.push([p.e]); else groups[groups.length - 1].push(p.e);
  });
  const andOf = (xs: Expr[]): Expr => (xs.length === 1 ? xs[0] : { op: "and", kids: xs });
  const expr: Expr | null = !groups.length ? null : groups.length === 1 ? andOf(groups[0]) : { op: "or", kids: groups.map(andOf) };
  if (expr) problems.push(...exprErrors(expr));
  const ignored = [...new Set(leftovers.join(" ").replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w)))].slice(0, 8);
  void REL_KINDS;
  return { expr, lines, ignored, problems: [...new Set(problems)] };
}
