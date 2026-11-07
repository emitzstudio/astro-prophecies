// Tarot engine: a 78-card deck with original interpretations, reading definitions and
// position-aware interpretation. Shuffles use the browser's cryptographic randomness.
// Card art: the 1909 Rider-Waite-Smith "Roses & Lilies" printing by Pamela Colman Smith
// (public domain), stored locally under /tarot/rws/.
import { MAJOR_TEXT, type MajorText, type YesNo } from "@/data/tarot-majors";
import { MINOR_TEXT, type MinorText } from "@/data/tarot-minors";

export type Suit = "Wands" | "Cups" | "Swords" | "Pentacles";
export type { YesNo };

export interface TarotCard {
  id: string; slug: string; name: string; arcana: "Major" | "Minor"; suit?: Suit; number: number;
  upright: string; reversed: string; kw: string[]; rkw: string[]; love: string; work: string; advice: string; yn: YesNo;
  major?: MajorText; image: string;
}

export const MAJOR_NAMES = ["The Fool", "The Magician", "The High Priestess", "The Empress", "The Emperor", "The Hierophant", "The Lovers", "The Chariot", "Strength", "The Hermit", "Wheel of Fortune", "Justice", "The Hanged Man", "Death", "Temperance", "The Devil", "The Tower", "The Star", "The Moon", "The Sun", "Judgement", "The World"];
export const RANK_NAMES = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];
export const SUITS: { id: Suit; element: string; domain: string; blurb: string }[] = [
  { id: "Wands", element: "Fire", domain: "drive, creativity and ambition", blurb: "The suit of fire: energy, passion, projects and the will to act." },
  { id: "Cups", element: "Water", domain: "feelings, relationships and intuition", blurb: "The suit of water: love, emotion, friendship and the inner life." },
  { id: "Swords", element: "Air", domain: "thoughts, decisions and communication", blurb: "The suit of air: the mind, truth, conflict and clear decisions." },
  { id: "Pentacles", element: "Earth", domain: "work, money, body and the material world", blurb: "The suit of earth: money, work, health, home and practical life." },
];
export const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

const slugify = (s: string) => s.toLowerCase().replace(/^the /, "").replace(/[^a-z0-9]+/g, "-");

export const DECK: TarotCard[] = [
  ...MAJOR_TEXT.map((t, i): TarotCard => ({
    id: `M${i}`, slug: slugify(MAJOR_NAMES[i]), name: MAJOR_NAMES[i], arcana: "Major", number: i,
    upright: t.up, reversed: t.rev, kw: t.kw, rkw: t.rkw, love: t.love, work: t.work, advice: t.advice, yn: t.yn,
    major: t, image: `/tarot/rws/M${i}.webp`,
  })),
  ...SUITS.flatMap((s) => MINOR_TEXT[s.id].map((t: MinorText, i): TarotCard => {
    const name = `${RANK_NAMES[i]} of ${s.id}`;
    return {
      id: `${s.id}${i + 1}`, slug: slugify(name), name, arcana: "Minor", suit: s.id, number: i + 1,
      upright: t.up, reversed: t.rev, kw: t.kw, rkw: t.rkw, love: t.love, work: t.work, advice: t.advice, yn: t.yn,
      image: `/tarot/rws/${s.id}${i + 1}.webp`,
    };
  })),
];
export const CARD_BY_ID = new Map(DECK.map((c) => [c.id, c]));
export const CARD_BY_SLUG = new Map(DECK.map((c) => [c.slug, c]));

function secureRandomInt(max: number): number {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  let x: number;
  do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= limit);
  return x % max;
}

/** Fisher-Yates shuffle repeated `times` times over the chosen pool. */
export function shuffleCards(pool: TarotCard[], times = 1): TarotCard[] {
  const d = [...pool];
  for (let t = 0; t < Math.max(1, times); t++) {
    for (let i = d.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      [d[i], d[j]] = [d[j], d[i]];
    }
  }
  return d;
}
export const coinFlip = () => secureRandomInt(2) === 1;
export const randomInt = secureRandomInt;

/** Kept for older callers: full deck, shuffled, random orientation. */
export function shuffleDeck(): { card: TarotCard; reversed: boolean }[] {
  return shuffleCards(DECK).map((card) => ({ card, reversed: coinFlip() }));
}

/* ───────────── Readings ───────────── */

export type Facet = "self" | "want" | "fear" | "help" | "hinder" | "outcome" | "daily" | "past" | "present" | "future" | "love" | "them" | "bond" | "work" | "advice" | "yesno" | "root" | "others" | "pathA" | "pathB" | "mind" | "body" | "spirit";
export type Topic = "general" | "love" | "decisions" | "daily" | "work" | "wellbeing";
export interface Position { label: string; facet: Facet; hint: string }
export interface Reading {
  id: string; name: string; tagline: string; topic: Topic; pool: "major" | "full";
  about: string[]; positions: Position[]; layout: "row" | "cross" | "love" | "single";
}

const P = (label: string, facet: Facet, hint: string): Position => ({ label, facet, hint });

export const READINGS: Reading[] = [
  {
    id: "snapshot", name: "Six-Card Snapshot", tagline: "A clear look at where you stand right now", topic: "general", pool: "major", layout: "row",
    about: [
      "Our everyday reading: six cards from the 22 Major Arcana, each answering one plain question about you and your situation.",
      "Use it with no question at all for a general check-in, or hold a specific question in mind while you choose.",
    ],
    positions: [
      P("How you see yourself now", "self", "Your mood and self-image at this moment."),
      P("What you want most", "want", "The wish or need driving you."),
      P("What you are afraid of", "fear", "The worry sitting in the background."),
      P("What is working for you", "help", "Strengths and support on your side."),
      P("What is working against you", "hinder", "The obstacle to understand."),
      P("Where this is heading", "outcome", "The likely result if nothing changes."),
    ],
  },
  {
    id: "daily", name: "Card of the Day", tagline: "One Major Arcana card for life, love and work today", topic: "daily", pool: "major", layout: "single",
    about: ["Draw a single Major Arcana card each morning as a theme for the day, with a short note for life, love and work.", "Your card is remembered for the rest of the day on this device, so you are not tempted to keep redrawing."],
    positions: [P("Your theme for today", "daily", "The energy to work with today.")],
  },
  {
    id: "yes-no", name: "Yes or No", tagline: "A quick lean for a simple question", topic: "decisions", pool: "full", layout: "single",
    about: ["Ask one clear question that can be answered yes or no, then pick a single card from the full deck.", "Each card leans yes, no or 'not yet', and the meaning explains why. Treat it as a nudge for reflection, not a verdict."],
    positions: [P("The answer leans", "yesno", "Yes, no, or not yet, and why.")],
  },
  {
    id: "three-card", name: "Past, Present, Future", tagline: "The classic three-card story of a situation", topic: "general", pool: "full", layout: "row",
    about: ["Three cards from the full 78-card deck tell a short story: what led here, where things are now, and where they are moving."],
    positions: [P("The past", "past", "What shaped the situation."), P("The present", "present", "Where things stand."), P("The future", "future", "The direction things are moving.")],
  },
  {
    id: "two-hearts", name: "Between Two Hearts", tagline: "What lies between you and someone else", topic: "love", pool: "full", layout: "love",
    about: ["A five-card relationship reading. Think of the person, or of the relationship you hope for, as you choose.", "It looks at each of you, the bond itself, the main challenge, and where the connection is heading."],
    positions: [
      P("You in this relationship", "self", "How you are showing up."),
      P("The other person", "them", "How they are showing up."),
      P("The bond between you", "bond", "What connects you."),
      P("The challenge", "hinder", "What needs care or honesty."),
      P("Where it is heading", "outcome", "The likely direction."),
    ],
  },
  {
    id: "two-paths", name: "Two Paths", tagline: "Weigh up a decision between two options", topic: "decisions", pool: "full", layout: "row",
    about: ["Facing a choice? Name option A and option B to yourself, then choose four cards.", "The reading looks at the situation, each path, and the advice that ties them together."],
    positions: [P("The situation", "present", "The heart of the decision."), P("If you choose path A", "pathA", "How option A tends to unfold."), P("If you choose path B", "pathB", "How option B tends to unfold."), P("What to keep in mind", "advice", "Guidance for choosing well.")],
  },
  {
    id: "work-money", name: "Work & Money", tagline: "Career, projects and finances", topic: "work", pool: "full", layout: "row",
    about: ["Four cards for your working life: where you stand, what is helping, what is in the way, and the next sensible step.", "Please do not make financial or legal decisions from a card reading alone."],
    positions: [P("Where you stand at work", "work", "Your current position."), P("What helps you", "help", "Assets and allies."), P("What holds you back", "hinder", "The obstacle."), P("Your next step", "advice", "A practical move.")],
  },
  {
    id: "mind-body-spirit", name: "Mind, Body, Spirit", tagline: "A gentle wellbeing check-in", topic: "wellbeing", pool: "full", layout: "row",
    about: ["Three cards for balance: your thoughts, your everyday physical life and routines, and your inner spirit.", "This is a reflection exercise, not health advice. Please see a qualified professional for medical concerns."],
    positions: [P("Mind", "mind", "Thoughts and mental energy."), P("Body", "body", "Routines, rest and the physical."), P("Spirit", "spirit", "Inner life and meaning.")],
  },
  {
    id: "celtic-cross", name: "Celtic Cross", tagline: "The full ten-card reading for a big question", topic: "general", pool: "full", layout: "cross",
    about: ["The best-known tarot layout: ten cards from the full deck forming a cross and a staff.", "Take your time with it. It covers the heart of the matter, the challenge, roots, recent past, hopes, near future, yourself, others, your hopes and fears, and the overall direction."],
    positions: [
      P("The heart of the matter", "present", "The core situation."),
      P("What crosses you", "hinder", "The immediate challenge."),
      P("The root", "root", "The foundation beneath it all."),
      P("The recent past", "past", "What is passing away."),
      P("What you aim for", "want", "Your conscious goal."),
      P("The near future", "future", "What is approaching."),
      P("Yourself", "self", "Your attitude and role."),
      P("Others around you", "others", "Outside influences."),
      P("Hopes and fears", "fear", "What you hope for and dread."),
      P("The overall direction", "outcome", "Where it leads."),
    ],
  },
];
export const READING_BY_ID = new Map(READINGS.map((r) => [r.id, r]));
export const TOPICS: { id: Topic | "all"; label: string }[] = [
  { id: "all", label: "All readings" }, { id: "general", label: "General" }, { id: "love", label: "Love" },
  { id: "decisions", label: "Decisions" }, { id: "work", label: "Work & money" }, { id: "daily", label: "Daily" }, { id: "wellbeing", label: "Wellbeing" },
];

export const poolFor = (r: Reading) => (r.pool === "major" ? DECK.slice(0, 22) : DECK);

/* ───────────── Interpretation ───────────── */

const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const list = (a: string[]) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

export interface Interpretation { lead?: string; paras: string[]; verdict?: YesNo }

/** Text for one card in one position. Major Arcana use their written position texts;
 *  Minor Arcana combine the card's own meanings with a short frame for the position. */
export function interpret(card: TarotCard, reversed: boolean, facet: Facet): Interpretation {
  const core = reversed ? card.reversed : card.upright;
  const kws = reversed ? card.rkw : card.kw;
  const M = card.major;
  const revNote = reversed ? [`Reversed, the card adds: ${lc(card.reversed)}`] : [];
  if (M && !reversed) {
    switch (facet) {
      case "self": case "want": case "fear": case "help": case "hinder": case "outcome":
        return { paras: [M[facet], M.up] };
      case "daily": return { paras: [M.daily, M.up], lead: `Love: ${M.love} Work: ${M.work}` };
      case "future": return { paras: [M.outcome, M.up] };
    }
  }
  if (M && reversed) {
    switch (facet) {
      case "self": case "want": case "fear": case "help": case "hinder": case "outcome":
        return { paras: [M[facet], ...revNote] };
      case "daily": return { paras: [M.daily, ...revNote], lead: `Love: ${M.love} Work: ${M.work}` };
    }
  }
  switch (facet) {
    case "past": return { paras: [`Behind you is a period of ${list(kws)}.`, core] };
    case "present": case "self": case "daily":
      return { paras: [facet === "self" ? `You are living out the theme of ${list(kws)}.` : `The theme now is ${list(kws)}.`, core, ...(facet === "daily" ? [card.advice] : [])] };
    case "future": case "outcome": return { paras: [`${facet === "outcome" ? "If things continue as they are" : "Coming up"}: ${list(kws)}.`, core] };
    case "want": return { paras: [`What you are reaching for is tied to ${list(kws.slice(0, 2))}.`, core] };
    case "fear": return { paras: [`The worry underneath is about ${list(card.rkw.slice(0, 2))}.`, reversed ? core : card.reversed] };
    case "help": return { paras: [`In your favour: ${list(kws)}.`, core] };
    case "hinder": return { paras: [`In your way: ${list(reversed ? kws : card.rkw)}.`, reversed ? core : `${core} Watch that this does not tip into ${card.rkw[0]}.`] };
    case "love": case "bond": return { paras: [card.love, core] };
    case "them": return { paras: [`They seem to be bringing ${list(kws)}.`, card.love] };
    case "work": return { paras: [card.work, core] };
    case "advice": return { paras: [card.advice, core] };
    case "root": return { paras: [`Underneath it all lies ${list(kws)}.`, core] };
    case "others": return { paras: [`People around you bring ${list(kws)}.`, core] };
    case "pathA": case "pathB": return { paras: [`This path brings ${list(kws)}.`, core] };
    case "mind": return { paras: [`Your thoughts are shaped by ${list(kws)}.`, core] };
    case "body": return { paras: [`In daily life and routines: ${list(kws)}.`, card.arcana === "Minor" && card.suit === "Pentacles" ? card.work : core] };
    case "spirit": return { paras: [`Your inner life is touched by ${list(kws)}.`, core] };
    case "yesno": {
      const v: YesNo = reversed ? (card.yn === "yes" ? "maybe" : card.yn === "maybe" ? "no" : "no") : card.yn;
      const lead = v === "yes" ? "Yes" : v === "no" ? "No" : "Not yet";
      return { verdict: v, lead, paras: [v === "maybe" ? "The answer is not settled. Conditions still need to change, or more is needed from you." : v === "yes" ? `${card.name} leans toward yes.` : `${card.name} leans toward no, at least for now.`, core, card.advice] };
    }
  }
  return { paras: [core] };
}

/* ───────────── Encoding (URL-safe, no personal data) ───────────── */

export interface Drawn { card: TarotCard; reversed: boolean }
export const encodeDraw = (d: Drawn[]) => d.map((x) => x.card.id + (x.reversed ? "r" : "")).join(",");
export function decodeDraw(s: string | null): Drawn[] | null {
  if (!s) return null;
  const out: Drawn[] = [];
  for (const part of s.split(",")) {
    const rev = part.endsWith("r");
    const card = CARD_BY_ID.get(rev ? part.slice(0, -1) : part);
    if (!card) return null;
    out.push({ card, reversed: rev });
  }
  return out;
}

export const TIPS: { title: string; body: string[] }[] = [
  { title: "Breathe first", body: ["Before you start, take three slow breaths.", "Let your shoulders drop and your thoughts settle. A calm mind chooses more thoughtfully."] },
  { title: "Phrase your question well", body: ["Open questions work best: 'What do I need to understand about…?' rather than 'Will X happen?'.", "For the Yes or No reading, keep it short and specific."] },
  { title: "Choose slowly", body: ["Clicking cards at random without attention gives you a random answer.", "Let your eye rest on the spread and pick the cards that seem to stand out."] },
  { title: "Read the whole picture", body: ["Each card speaks to its position, but the cards also talk to one another.", "Look for repeated themes, suits or numbers across the reading."] },
  { title: "Take the first reading", body: ["It is tempting to redraw when you dislike the answer.", "Instead, sit with the first reading. If you want more detail, try a different spread later."] },
  { title: "Do not over-ask", body: ["Asking the same question again and again only muddies the water.", "Wait until something has actually changed before asking again. The Card of the Day is the exception."] },
  { title: "Use it as a mirror", body: ["A reading reflects your situation back to you so you can think about it differently.", "It is not a replacement for professional medical, legal or financial advice."] },
  { title: "Challenging cards are not doom", body: ["Death, The Tower and the Ten of Swords are about change, endings and release, not literal harm.", "Read them as invitations to let go of something."] },
];
