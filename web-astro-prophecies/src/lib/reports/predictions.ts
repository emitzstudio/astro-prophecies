import { planet } from "@/lib/astro/engine";
import { SIGN_LORDS, signOf, type PlanetId } from "@/lib/astro/constants";
import type { ChartData } from "@/lib/astro/engine";

/** Plain-language predictions. Text states outcomes only, never the rule behind them. */
export const SUBJ = [
  "Your sense of self and vitality", "Your wealth and family life", "Your efforts and courage", "Your home and peace of mind",
  "Your creativity and children", "Your daily work and health routines", "Your marriage and partnerships", "Your hidden resources and life changes",
  "Your fortune and beliefs", "Your career and standing", "Your income and ambitions", "Your expenses and inner life",
];
export const FLAV = [
  "", "your own initiative and personal effort", "family, speech and savings", "courage, self-effort, siblings and communication",
  "home, property and a settled base", "creativity, learning, children and good judgement", "service, daily discipline and overcoming rivals",
  "partnerships, clients and dealing with the public", "sudden turns, research and shared or hidden resources", "fortune, higher learning, mentors and long journeys",
  "public standing, profession and visible responsibility", "networks, friends and steady gains", "foreign lands, distant places, retreat and generous spending",
];
/** Hand-written outcomes for the most telling combinations: key is "house-of-lord/house-where-it-sits". */
const OVR: Record<string, string> = {
  "10/12": "Your career may bring connections with foreign lands, overseas employers or work far from your birthplace.",
  "10/9": "Your career is helped by luck, mentors and teaching, advising or travel-linked work.",
  "10/1": "You are likely to build a career on your own name and personal effort, often in a leading role.",
  "10/7": "Your career grows through partnerships, clients and dealing directly with people.",
  "10/6": "Your career runs well in service, healthcare, law, analysis or competitive fields.",
  "10/4": "Your career may be linked to property, education, vehicles or work close to home.",
  "10/11": "Your career brings good income, a wide network and recognition for results.",
  "10/8": "Your career may see sudden changes, research-type work or a late, hard-won rise.",
  "2/12": "Money flows out as easily as it comes in, and savings need conscious discipline. Income may also be linked with foreign places.",
  "2/11": "Your income grows steadily and savings build through friends and networks.",
  "2/10": "Your earnings are closely tied to your profession and reputation.",
  "2/9": "Wealth comes through fortune, higher knowledge and good advice.",
  "4/12": "You may live away from your birthplace or settle abroad, and your peace of mind comes through retreat and quiet.",
  "4/10": "Your home life and career support each other, and property or a vehicle may come through work.",
  "4/8": "Peace at home may be disturbed by sudden changes, and an inheritance or property change is possible.",
  "7/12": "A partner may come from afar, or you may spend time apart from your partner for work or study.",
  "7/9": "Your partner is likely to be fortunate, educated or from a different background, and marriage brings growth.",
  "7/1": "Partnership is central to who you are, and you are happiest in a close, equal bond.",
  "7/8": "Marriage may bring sudden turns and deep changes, and patience in the bond is rewarded.",
  "9/12": "Your fortune is linked with distant places, and pilgrimage or time abroad may mark your life.",
  "9/10": "Your luck is tied to your work, and your profession brings status and good fortune.",
  "9/1": "You are guided by strong personal beliefs, and fortune follows your own efforts.",
  "5/12": "Your children or creative work may be linked to foreign places, and your spiritual life is private and deep.",
  "5/9": "Children and learning bring pride, and good judgement brings fortune.",
  "5/11": "Creative work and investment bring good gains, and children bring joy.",
  "11/12": "Gains may be uneven and leak away through expenses, but income can come from abroad.",
  "11/10": "Your ambitions are fulfilled through your profession and recognition.",
  "11/1": "You gain through your own effort and enjoy a strong network of friends.",
  "1/12": "You are drawn to quiet, retreat and distant places, and your energy needs care.",
  "1/10": "You are career-driven, and your identity is tied to what you achieve.",
  "1/9": "You are fortunate, optimistic and drawn to higher learning and travel.",
  "6/12": "Rivals and troubles tend to fade, and health or work may involve foreign or institutional settings.",
  "8/12": "Hidden worries ease through retreat, and life changes may take place far from home.",
  "3/12": "Your efforts reach far from home, and communication or travel may bring spending.",
  "12/12": "You spend freely, and your inner life is rich, with time in solitude or abroad likely.",
  "12/2": "Expenses go towards family, food and comforts, and careful budgeting helps.",
};

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const STRONG = ["Exalted", "Own sign", "Moolatrikona"];

export interface HousePred { house: number; matter: string; text: string }

/** Sentence for a house whose lord sits in `where`, without the closing tone line. */
export function predCore(house: number, where: number): string {
  return OVR[`${house}/${where}`] ?? `${SUBJ[house - 1]} find expression through ${FLAV[where]}.`;
}
export function tone(where: number, dignity: string): string {
  if (STRONG.includes(dignity)) return "Results here come with relative ease.";
  if (dignity === "Debilitated") return "Results here come after patience and steady effort.";
  if ([6, 8, 12].includes(where)) return "Progress here tends to need extra effort and patience.";
  if ([1, 4, 5, 7, 9, 10, 11].includes(where)) return "Progress here is generally steady.";
  return "Results here are mixed and improve with consistency.";
}

/** Twelve life predictions for the chart's houses. Needs a known ascendant. */
export function housePredictions(c: ChartData, asc: number, withTone = true): HousePred[] {
  return Array.from({ length: 12 }, (_, i) => {
    const lord = SIGN_LORDS[(asc + i) % 12];
    const p = planet(c, lord);
    const where = ((p.sign - asc + 12) % 12) + 1;
    return { house: i + 1, matter: SUBJ[i].replace(/^Your /, ""), text: `${predCore(i + 1, where)}${withTone ? " " + tone(where, p.dignity) : ""}` };
  });
}

/** What a planet's period tends to bring: the houses it rules, or where it sits for the nodes. */
export function periodPrediction(c: ChartData, asc: number, lord: PlanetId): string {
  const owned = Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => SIGN_LORDS[(asc + h - 1) % 12] === lord);
  const p = planet(c, lord);
  const where = ((p.sign - asc + 12) % 12) + 1;
  if (!owned.length) return `${SUBJ[where - 1]} come into focus with unexpected turns, new experiences and a break from routine.`;
  return owned.map((h) => predCore(h, where)).join(" ") + " " + tone(where, p.dignity);
}

export const ascSign = (c: ChartData) => signOf(c.ascendant);

