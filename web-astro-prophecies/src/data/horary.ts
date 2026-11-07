// Horary (Prashna) question library shared by the Tajik and KP tabs.
// House assignments follow the standard bhava meanings used in both schools:
//  - tajik: the karya bhava (house of the matter) whose lord is compared with the Lagna lord.
//  - kp: the cusp whose sub lord is judged, the houses that fulfil the matter (fav),
//        and the houses that deny it (neg, usually the 12th from each favourable house).
// No questions about death, lifespan or harming anyone are offered or judged.

export interface HoraryQuestion {
  id: string;
  q: string;
  cat: string;
  tajik: number;
  kp: { cusp: number; fav: number[]; neg: number[] };
  kw: string[];
  care?: string;
}

const Q = (id: string, cat: string, q: string, tajik: number, cusp: number, fav: number[], neg: number[], kw: string, care?: string): HoraryQuestion =>
  ({ id, cat, q, tajik, kp: { cusp, fav, neg }, kw: kw.split(" "), care });

const HEALTH_CARE = "Not medical advice. Please follow your doctor's guidance whatever the chart shows.";
const LEGAL_CARE = "Not legal advice. Please rely on your lawyer for decisions.";
const MONEY_CARE = "Not financial advice. Never risk money you cannot afford to lose.";

export const HORARY_CATEGORIES = [
  "Self & wellbeing", "Money & assets", "Communication & short travel", "Home, property & vehicles",
  "Love, children & learning", "Job, debts & disputes", "Marriage & partnerships", "Travel, abroad & fortune",
  "Career & status", "Gains & friends",
] as const;

export const HORARY_QUESTIONS: HoraryQuestion[] = [
  // Self & wellbeing — 1st house
  Q("wish", "Self & wellbeing", "Will my present wish be fulfilled?", 11, 11, [2, 6, 11], [5, 8, 12], "wish desire fulfil fulfilled hope want"),
  Q("health", "Self & wellbeing", "Will my health improve soon?", 1, 1, [1, 5, 11], [6, 8, 12], "health illness ill sick recover recovery disease better improve cure", HEALTH_CARE),
  Q("worry", "Self & wellbeing", "Will this worry or stress lift soon?", 1, 1, [1, 5, 11], [6, 8, 12], "worry stress anxiety tension peace mind relief"),
  Q("start", "Self & wellbeing", "Is this a good time to begin what I have in mind?", 1, 1, [1, 10, 11], [8, 12], "begin start new beginning launch time right"),
  Q("decision", "Self & wellbeing", "Will the decision I am about to take work out well?", 1, 1, [1, 10, 11], [5, 8, 12], "decision decide choose choice option"),
  // Money & assets — 2nd
  Q("finance", "Money & assets", "Will my financial position improve?", 2, 2, [2, 6, 11], [5, 8, 12], "money finance financial wealth rich income savings", MONEY_CARE),
  Q("lent", "Money & assets", "Will I get back the money I lent?", 2, 6, [2, 6, 11], [5, 8, 12], "lent lend borrowed repay owe owed back"),
  Q("loan", "Money & assets", "Will my loan be sanctioned?", 6, 6, [2, 6, 11], [5, 8, 12], "loan bank sanction credit mortgage finance", MONEY_CARE),
  Q("invest", "Money & assets", "Will this investment give a profit?", 5, 5, [2, 5, 11], [6, 8, 12], "investment invest shares stock profit trading speculation market crypto", MONEY_CARE),
  Q("lost", "Money & assets", "Will I find the lost or stolen item?", 2, 2, [2, 6, 11], [5, 8, 12], "lost missing item stolen theft find ring phone wallet key"),
  Q("inherit", "Money & assets", "Will I receive the inheritance or insurance claim?", 8, 8, [2, 8, 11], [7, 12], "inheritance insurance claim legacy testament ancestral"),
  // Communication & short travel — 3rd
  Q("short-trip", "Communication & short travel", "Will my short journey be successful?", 3, 3, [3, 9, 11], [4, 8, 12], "journey trip short travel visit tour"),
  Q("news", "Communication & short travel", "Will I receive the news or reply I am waiting for?", 3, 3, [3, 9, 11], [4, 8, 12], "news reply message letter call email result response hear"),
  Q("sibling", "Communication & short travel", "Will relations with my sibling improve?", 3, 3, [3, 11], [6, 8, 12], "brother sister sibling siblings cousin"),
  Q("agreement", "Communication & short travel", "Will the agreement or document be signed?", 3, 3, [3, 9, 11], [4, 8, 12], "agreement document sign signed paper contract papers"),
  Q("writing", "Communication & short travel", "Will my writing, media or publishing effort succeed?", 3, 3, [3, 10, 11], [4, 8, 12], "writing book publish media article blog content youtube"),
  // Home, property & vehicles — 4th
  Q("buy-house", "Home, property & vehicles", "Will I be able to buy a house or land?", 4, 4, [4, 11, 12], [3, 5, 10], "buy house home land plot flat apartment property purchase"),
  Q("sell-property", "Home, property & vehicles", "Will I sell my property at a good price?", 4, 4, [3, 5, 10, 11], [4, 12], "sell sale selling property house land price"),
  Q("vehicle", "Home, property & vehicles", "Will I be able to buy a vehicle?", 4, 4, [4, 11], [3, 8, 12], "vehicle car bike scooter buy"),
  Q("relocate", "Home, property & vehicles", "Will I shift to a new home soon?", 4, 3, [3, 10, 12], [4, 11], "shift move relocate residence new home change"),
  Q("rent", "Home, property & vehicles", "Will I find a suitable house on rent?", 4, 4, [4, 11], [3, 8, 12], "rent rental tenant lease accommodation"),
  // Love, children & learning — 5th, 4th, 9th
  Q("child", "Love, children & learning", "Will I be blessed with a child?", 5, 5, [2, 5, 11], [1, 4, 10], "child baby pregnancy pregnant conceive children progeny son daughter", HEALTH_CARE),
  Q("love", "Love, children & learning", "Will my relationship lead to commitment?", 5, 5, [5, 7, 11], [6, 10, 12], "love relationship boyfriend girlfriend romance crush commitment partner"),
  Q("exam", "Love, children & learning", "Will I pass my exam?", 4, 4, [4, 9, 11], [3, 8, 12], "exam pass test result marks board university"),
  Q("admission", "Love, children & learning", "Will I get admission to the course or college?", 4, 4, [4, 9, 11], [3, 8, 12], "admission college course school seat university"),
  Q("higher-study", "Love, children & learning", "Will I succeed in higher studies or research?", 9, 9, [4, 9, 11], [3, 8, 12], "phd research masters higher study studies degree"),
  Q("creative", "Love, children & learning", "Will my creative project succeed?", 5, 5, [5, 10, 11], [4, 8, 12], "creative art music film project performance design"),
  // Job, debts & disputes — 6th
  Q("job", "Job, debts & disputes", "Will I get the job I applied for?", 10, 6, [2, 6, 10, 11], [1, 5, 9, 12], "job interview applied offer employment hire hired vacancy"),
  Q("competition", "Job, debts & disputes", "Will I win the competition or contest?", 6, 6, [3, 6, 10, 11], [5, 8, 12], "competition contest win match tournament sports"),
  Q("court", "Job, debts & disputes", "Will I win the court case?", 6, 6, [1, 3, 6, 11], [5, 7, 8, 12], "court case legal lawsuit litigation judge verdict police", LEGAL_CARE),
  Q("debt", "Job, debts & disputes", "Will I be able to clear my debts?", 6, 6, [2, 5, 11], [6, 8, 12], "debt debts repay emi clear loan payoff", MONEY_CARE),
  Q("dispute", "Job, debts & disputes", "Will the dispute with a colleague or neighbour settle?", 7, 7, [3, 11], [6, 8, 12], "dispute quarrel fight conflict colleague neighbour neighbor argument"),
  // Marriage & partnerships — 7th
  Q("marriage", "Marriage & partnerships", "Will I get married?", 7, 7, [2, 7, 11], [1, 6, 10], "marriage married marry wedding spouse"),
  Q("proposal", "Marriage & partnerships", "Will this marriage proposal go through?", 7, 7, [2, 7, 11], [1, 6, 10, 12], "proposal rishta match alliance engagement"),
  Q("reconcile", "Marriage & partnerships", "Will my spouse and I reconcile?", 7, 7, [2, 7, 11], [1, 6, 10, 12], "reconcile husband wife spouse separation divorce patch together"),
  Q("partnership", "Marriage & partnerships", "Will this business partnership succeed?", 7, 7, [7, 10, 11], [6, 8, 12], "partnership partner cofounder joint venture"),
  Q("deal", "Marriage & partnerships", "Will the deal be finalised?", 7, 7, [3, 7, 11], [6, 8, 12], "deal client order negotiation finalise finalize customer"),
  Q("missing-person", "Marriage & partnerships", "Will the person I am waiting for come back?", 7, 7, [2, 7, 11], [6, 8, 12], "missing whereabouts traced runaway waiting contact", "If someone is missing or in danger, contact the police or emergency services first."),
  // Travel, abroad & fortune — 9th, 12th
  Q("abroad", "Travel, abroad & fortune", "Will I travel abroad?", 9, 9, [3, 9, 12], [2, 4, 11], "abroad foreign overseas travel international trip"),
  Q("visa", "Travel, abroad & fortune", "Will my visa be approved?", 9, 9, [3, 9, 12], [2, 4, 11], "visa immigration passport permit greencard"),
  Q("settle-abroad", "Travel, abroad & fortune", "Will I settle abroad?", 12, 12, [3, 9, 12], [2, 4, 11], "settle abroad pr citizenship emigrate permanent"),
  Q("pilgrimage", "Travel, abroad & fortune", "Will my pilgrimage or spiritual undertaking be fruitful?", 9, 9, [9, 11, 12], [8, 10], "pilgrimage spiritual temple yatra puja ritual guru"),
  Q("mentor", "Travel, abroad & fortune", "Will I get support from my father, teacher or mentor?", 9, 9, [9, 11], [8, 10, 12], "father teacher mentor guru support blessing"),
  // Career & status — 10th
  Q("promotion", "Career & status", "Will I get a promotion?", 10, 10, [2, 6, 10, 11], [5, 8, 12], "promotion raise hike increment appraisal"),
  Q("transfer", "Career & status", "Will I get the transfer I want?", 10, 10, [3, 10, 12], [4, 11], "transfer posting relocation office branch"),
  Q("business", "Career & status", "Will my business grow?", 10, 10, [2, 7, 10, 11], [5, 8, 12], "business shop company growth sales startup"),
  Q("venture", "Career & status", "Will my new venture start successfully?", 10, 10, [2, 7, 10, 11], [5, 8, 12], "venture launch open opening new business"),
  Q("election", "Career & status", "Will I win the election or gain public recognition?", 10, 10, [6, 10, 11], [5, 9, 12], "election vote win recognition award fame politics"),
  // Gains & friends — 11th
  Q("friend", "Gains & friends", "Will my friend help me in this matter?", 11, 11, [3, 11], [6, 8, 12], "friend friends help support network"),
  Q("payment", "Gains & friends", "Will the pending payment or bonus arrive?", 11, 11, [2, 6, 11], [5, 8, 12], "payment bonus salary dues pending arrears refund"),
];

const SENSITIVE = /\b(die|dies|death|dead|suicide|kill|murder|lifespan|longevity|how long will .* live|harm)\b/i;

const STOP = new Set("will would should could can the and for with from this that what when where which who whom how get got does did doing have has had are was were been being shall may might any some about into over after before soon ever there their them they you your yours mine our ours his her him she its not yes now".split(" "));

export interface FreeTextMatch { question: HoraryQuestion | null; score: number; sensitive: boolean }

/** Maps a typed question to the closest library question by keyword overlap. */
export function matchFreeText(text: string): FreeTextMatch {
  const t = text.toLowerCase();
  if (SENSITIVE.test(t)) return { question: null, score: 0, sensitive: true };
  const words = t.split(/[^a-z]+/).filter((w) => w.length > 2 && !STOP.has(w));
  let best: HoraryQuestion | null = null;
  let bestScore = 0;
  for (const q of HORARY_QUESTIONS) {
    let s = 0;
    for (const k of q.kw) for (const w of words) if (w === k) s += 2; else if (k.length > 3 && (w.startsWith(k) || k.startsWith(w))) s += 1;
    if (s > bestScore) { best = q; bestScore = s; }
  }
  return { question: bestScore >= 2 ? best : null, score: bestScore, sensitive: false };
}
