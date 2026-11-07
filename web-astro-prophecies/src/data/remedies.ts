import type { PlanetId } from "@/lib/astro/constants";

export interface LadderStep { step: number; name: string; line: string; note: string }
export const LADDER: LadderStep[] = [
  { step: 1, name: "Conduct", line: "Right actions in daily life", note: "Honesty, discipline, respect for elders and teachers. Free, and the foundation of every other remedy." },
  { step: 2, name: "Mantra & Japa", line: "Sound, repetition, attention", note: "Repeating a mantra with steady attention. Free; a mala helps with counting." },
  { step: 3, name: "Daana", line: "Giving without expectation", note: "Charity matched to your means. A small sincere gift counts as much as a large one." },
  { step: 4, name: "Upavasa", line: "Mindful fasting", note: "A light or partial fast. Skip it if you are pregnant, unwell, diabetic or on medication — ask your doctor." },
  { step: 5, name: "Yantra & Rudraksha", line: "Objects for focus", note: "Optional supports for practice. Never necessary, never urgent." },
  { step: 6, name: "Yagya, Puja & Homam", line: "Ritual worship", note: "Can be done simply at home. Paid ceremonies are optional, never required." },
  { step: 7, name: "Gemstones", line: "Last, with caution", note: "Only after careful chart study by a qualified person. Unsuitable stones are believed to harm; never buy under pressure." },
];

export type Cost = "Free" | "Low cost" | "Optional paid";
export interface Remedy {
  id: string;
  title: string;
  planets: PlanetId[];
  concerns: string[];
  step: number;
  cost: Cost;
  minutes: number;
  summary: string;
  how: string[];
  mantra?: string;
  caution?: string;
  source: string;
}

const T = "Traditional practice (widely followed in Jyotish)";

export const REMEDIES: Remedy[] = [
  { id: "honour-parents", title: "Honour parents and elders", planets: ["Su", "Mo"], concerns: ["Weak Sun", "Weak Moon", "Pitru Dosha"], step: 1, cost: "Free", minutes: 10, summary: "Traditionally linked with the Sun (father) and the Moon (mother). Call, visit or help them, and act with respect.", how: ["Speak with a parent or elder each day", "Offer practical help without being asked", "Remember ancestors with gratitude"], source: T },
  { id: "keep-word", title: "Keep your word", planets: ["Ju", "Me"], concerns: ["Weak Jupiter", "Weak Mercury"], step: 1, cost: "Free", minutes: 5, summary: "Truthfulness and clear speech are traditionally associated with Jupiter and Mercury.", how: ["Make fewer promises and keep them all", "Avoid gossip for a whole week", "Speak kindly about absent people"], source: T },
  { id: "serve-workers", title: "Respect workers and the elderly", planets: ["Sa"], concerns: ["Sade Sati", "Weak Saturn", "Saturn period"], step: 1, cost: "Free", minutes: 15, summary: "Saturn is associated with labour, service and old age. Fair dealing with workers is the classic Saturn remedy.", how: ["Pay helpers on time and fairly", "Spend time with an elderly person", "Do one humble chore yourself"], source: T },
  { id: "sunrise-water", title: "Water offering at sunrise (Arghya)", planets: ["Su"], concerns: ["Weak Sun"], step: 1, cost: "Free", minutes: 10, summary: "Offer water towards the rising Sun with a short prayer. Do not look directly at the Sun.", how: ["Wake before sunrise", "Pour water from a copper or any clean vessel", "Recite Om Suryaya Namah"], mantra: "Om Suryaya Namah", source: T },
  { id: "chandra-beej", title: "Chandra Beej Mantra", planets: ["Mo"], concerns: ["Weak Moon", "Emotional unrest"], step: 2, cost: "Free", minutes: 10, summary: "The seed mantra of the Moon, traditionally chanted on Mondays.", how: ["Sit facing north-west or east", "Chant 108 times with a mala", "Keep a calm, unhurried pace"], mantra: "Om Shraam Shreem Shraum Sah Chandraya Namah", source: T },
  { id: "som-mantra", title: "Om Som Somaya Namah", planets: ["Mo"], concerns: ["Weak Moon"], step: 2, cost: "Free", minutes: 10, summary: "A short, gentle Moon mantra suitable for beginners.", how: ["Chant 108 times on Monday evenings", "Optionally look at the Moon while chanting"], mantra: "Om Som Somaya Namah", source: T },
  { id: "surya-beej", title: "Surya Beej Mantra", planets: ["Su"], concerns: ["Weak Sun"], step: 2, cost: "Free", minutes: 10, summary: "Seed mantra of the Sun, traditionally chanted on Sundays at sunrise.", how: ["Chant 108 times", "Face east"], mantra: "Om Hraam Hreem Hraum Sah Suryaya Namah", source: T },
  { id: "mangal-beej", title: "Mangal Beej Mantra", planets: ["Ma"], concerns: ["Mangal Dosha", "Weak Mars"], step: 2, cost: "Free", minutes: 10, summary: "Seed mantra of Mars, traditionally chanted on Tuesdays.", how: ["Chant 108 times", "Channel restlessness into physical exercise"], mantra: "Om Kraam Kreem Kraum Sah Bhaumaya Namah", source: T },
  { id: "budh-beej", title: "Budh Beej Mantra", planets: ["Me"], concerns: ["Weak Mercury"], step: 2, cost: "Free", minutes: 10, summary: "Seed mantra of Mercury, traditionally chanted on Wednesdays.", how: ["Chant 108 times", "Read or study something new on Wednesdays"], mantra: "Om Braam Breem Braum Sah Budhaya Namah", source: T },
  { id: "guru-beej", title: "Guru Beej Mantra", planets: ["Ju"], concerns: ["Weak Jupiter"], step: 2, cost: "Free", minutes: 10, summary: "Seed mantra of Jupiter, traditionally chanted on Thursdays.", how: ["Chant 108 times", "Honour a teacher on Thursdays"], mantra: "Om Graam Greem Graum Sah Gurave Namah", source: T },
  { id: "shukra-beej", title: "Shukra Beej Mantra", planets: ["Ve"], concerns: ["Weak Venus"], step: 2, cost: "Free", minutes: 10, summary: "Seed mantra of Venus, traditionally chanted on Fridays.", how: ["Chant 108 times", "Keep your surroundings clean and beautiful"], mantra: "Om Draam Dreem Draum Sah Shukraya Namah", source: T },
  { id: "shani-beej", title: "Shani Beej Mantra", planets: ["Sa"], concerns: ["Sade Sati", "Weak Saturn", "Saturn period"], step: 2, cost: "Free", minutes: 10, summary: "Seed mantra of Saturn, traditionally chanted on Saturdays.", how: ["Chant 108 times", "Practise patience in one specific situation"], mantra: "Om Praam Preem Praum Sah Shanaye Namah", source: T },
  { id: "rahu-beej", title: "Rahu Beej Mantra", planets: ["Ra"], concerns: ["Rahu period", "Kaal Sarp"], step: 2, cost: "Free", minutes: 10, summary: "Seed mantra of Rahu.", how: ["Chant 108 times, often on Saturdays", "Reduce screen time and intoxicants"], mantra: "Om Bhraam Bhreem Bhraum Sah Rahave Namah", source: T },
  { id: "ketu-beej", title: "Ketu Beej Mantra", planets: ["Ke"], concerns: ["Ketu period", "Kaal Sarp"], step: 2, cost: "Free", minutes: 10, summary: "Seed mantra of Ketu.", how: ["Chant 108 times", "Spend quiet time in meditation"], mantra: "Om Sraam Sreem Sraum Sah Ketave Namah", source: T },
  { id: "gayatri", title: "Gayatri Mantra", planets: ["Su"], concerns: ["General wellbeing", "Weak Sun"], step: 2, cost: "Free", minutes: 15, summary: "One of the most widely recited Vedic mantras (Rigveda 3.62.10), traditionally chanted at dawn and dusk.", how: ["Learn the correct pronunciation from a teacher or reliable recording", "Chant 11, 27 or 108 times"], source: "Rigveda 3.62.10" },
  { id: "white-daana", title: "Give white foods on Mondays", planets: ["Mo"], concerns: ["Weak Moon"], step: 3, cost: "Low cost", minutes: 15, summary: "Rice, milk or curd given to someone in need on Monday.", how: ["Give within your means", "Give quietly, without seeking thanks"], source: T },
  { id: "feed-birds", title: "Feed birds and animals", planets: ["Me", "Sa", "Ra"], concerns: ["Weak Mercury", "Weak Saturn", "Rahu period"], step: 3, cost: "Low cost", minutes: 10, summary: "Grains for birds, food for stray animals. Associated with several planets in folk practice.", how: ["Use food that is safe for the animal", "Keep a small water bowl outside in summer"], source: T },
  { id: "saturday-daana", title: "Saturday giving", planets: ["Sa"], concerns: ["Sade Sati", "Weak Saturn"], step: 3, cost: "Low cost", minutes: 15, summary: "Black sesame, mustard oil, blankets or footwear given to those who need them.", how: ["Give to labourers or the elderly", "Match the gift to real need"], source: T },
  { id: "monday-fast", title: "Light Monday fast", planets: ["Mo"], concerns: ["Weak Moon"], step: 4, cost: "Free", minutes: 0, summary: "Fruit and milk only, or one simple meal, on Mondays.", how: ["Drink enough water", "Break the fast after moonrise or in the evening"], caution: "Not for pregnancy, illness, diabetes or if on medication — ask your doctor first.", source: T },
  { id: "saturday-fast", title: "Light Saturday fast", planets: ["Sa"], concerns: ["Sade Sati", "Weak Saturn"], step: 4, cost: "Free", minutes: 0, summary: "One simple meal after sunset on Saturdays.", how: ["Keep it gentle", "Combine with Saturday giving"], caution: "Not for pregnancy, illness, diabetes or if on medication — ask your doctor first.", source: T },
  { id: "ekadashi", title: "Ekadashi observance", planets: ["Ju", "Mo"], concerns: ["General wellbeing"], step: 4, cost: "Free", minutes: 0, summary: "Abstaining from grains on the 11th lunar day. See the Panchang for upcoming Ekadashis.", how: ["Check the date in the Panchang", "Spend time in reading or prayer"], caution: "Adapt or skip if your health does not allow fasting.", source: T },
  { id: "rudraksha", title: "Wear a five-faced Rudraksha", planets: ["Ju"], concerns: ["General wellbeing"], step: 5, cost: "Optional paid", minutes: 0, summary: "The five-faced (panchamukhi) bead is the most common and inexpensive. Rare beads are often counterfeit.", how: ["Buy only with a lab certificate if buying at all", "Treat it as an aid to japa, not a guarantee"], caution: "Never pay high prices under pressure. No bead is required for any remedy.", source: T },
  { id: "home-puja", title: "Simple home puja", planets: ["Ju", "Ve"], concerns: ["General wellbeing"], step: 6, cost: "Free", minutes: 20, summary: "A lamp, a flower, water and a few minutes of prayer in your own words.", how: ["Choose a clean corner", "Light a lamp at dawn or dusk", "Sit quietly for a few minutes"], source: T },
  { id: "navagraha-shanti", title: "Navagraha Shanti (optional)", planets: ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"], concerns: ["General wellbeing"], step: 6, cost: "Optional paid", minutes: 120, summary: "A traditional ceremony for the nine planets, done at a temple or by a priest.", how: ["Ask for a written price before booking", "You may attend or simply pray at home"], caution: "Entirely optional. Steps 1–4 come first.", source: T },
  { id: "gem-guidance", title: "Gemstone guidance", planets: ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"], concerns: ["Weak Sun", "Weak Moon", "Weak Jupiter", "Weak Saturn"], step: 7, cost: "Optional paid", minutes: 0, summary: "Traditional pairings: Ruby–Sun, Pearl–Moon, Red Coral–Mars, Emerald–Mercury, Yellow Sapphire–Jupiter, Diamond–Venus, Blue Sapphire–Saturn, Hessonite–Rahu, Cat's Eye–Ketu.", how: ["Only after a full chart study", "Insist on a lab certificate", "Try every free step first"], caution: "Blue Sapphire and Cat's Eye are traditionally considered the riskiest. Never buy under pressure or fear.", source: T },
];

export const CONCERNS = ["Weak Sun", "Weak Moon", "Weak Mars", "Weak Mercury", "Weak Jupiter", "Weak Venus", "Weak Saturn", "Mangal Dosha", "Sade Sati", "Kaal Sarp", "Pitru Dosha", "Rahu period", "Ketu period", "Saturn period", "Emotional unrest", "General wellbeing"];

export const JAPA_MANTRAS = [
  "Om Namah Shivaya",
  "Om Som Somaya Namah",
  "Om Shraam Shreem Shraum Sah Chandraya Namah",
  "Om Suryaya Namah",
  "Om Graam Greem Graum Sah Gurave Namah",
  "Om Praam Preem Praum Sah Shanaye Namah",
  "Om Gam Ganapataye Namah",
  "Free count (no mantra)",
];

/** Free-first remedy suggestions derived from a chart's weak points. */
export function remediesForPlanets(ids: PlanetId[]): Remedy[] {
  const out = REMEDIES.filter((r) => r.step <= 3 && r.planets.some((p) => ids.includes(p)));
  return out.sort((a, b) => a.step - b.step || (a.cost === "Free" ? -1 : 1));
}
