// Lal Kitab: fixed-house chart (Aries is always house 1), planet-in-house results, debts, sleeping planets,
// maturity ages and a free / paid remedy plan. Simplified from the common Lal Kitab sources; sources differ.
import { planet, type ChartData } from "./engine";
import type { PlanetId } from "./constants";

export type LkPlanet = "Su" | "Mo" | "Ma" | "Me" | "Ju" | "Ve" | "Sa" | "Ra" | "Ke";
export const LK_PLANETS: LkPlanet[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];
export type Grade = "good" | "mixed" | "hard";

/** Result of each planet in houses 1..12. First character: + good, ~ mixed, - hard. */
const RESULTS: Record<LkPlanet, string[]> = {
  Su: [
    "+Strong will and authority; fame and vitality, but ego can strain family peace.",
    "~Wealth through effort and the father's side; harsh speech may cost money.",
    "+Courageous, with brave siblings; success through own effort and travel.",
    "~Comfort wavers; mother's health and property need care; pride at home.",
    "+Bright mind, good for education and children; honour through intellect.",
    "+Defeats enemies and debts; good for service and government work.",
    "-Strain in partnership; ego clashes with the spouse; delays in marriage.",
    "-Health and vitality fluctuate; sudden changes; patience needed with father.",
    "+Fortune and respect from teachers; the father's blessing supports your rise.",
    "+Strong career, authority and public standing.",
    "+Gains through influential people; steady income and fulfilled wishes.",
    "-Expenses and loss of energy; sleep and eye care matter; foreign ties.",
  ],
  Mo: [
    "~Sensitive, popular mind; moods swing; the mother's support is strong.",
    "+Money flows with family; soothing speech; savings grow slowly.",
    "~Restless travels; close with siblings; the mind keeps wandering.",
    "+Peace, home and the mother's blessings at their best; the Moon is at home.",
    "+Creative mind; good for children and learning.",
    "-The mind and chest need care; small worries and debts.",
    "+Caring partner and public popularity; emotional bonding in marriage.",
    "-Anxiety and hidden worries; mother's health; the mind needs calming.",
    "+Faith, fortune and pilgrimages; kind teachers.",
    "~Career with the public; ups and downs in status.",
    "+Gains from women and the public; wishes fulfilled.",
    "-Sleep trouble and expenses; the mind turns inward or abroad.",
  ],
  Ma: [
    "~Energetic and bold; anger and accidents need control.",
    "-Sharp tongue and money pressure in the family; save with discipline.",
    "+Courage, strength and good siblings; Mars is at home here.",
    "-Home unrest, property disputes, the mother's peace disturbed.",
    "~Passionate mind; care with children, speculation and temper.",
    "+Wins over rivals and debts; strong stamina.",
    "-Friction in marriage; pressure in partnerships.",
    "~Strong in a crisis but prone to injury or sudden events.",
    "~Fortune through effort; arguments with teachers or father.",
    "+Powerful career drive; success in action, engineering, police or sport.",
    "+Gains through effort and brothers; strong ambition.",
    "-Hidden enemies and expenses; control anger.",
  ],
  Me: [
    "+Quick mind, skilled in speech and trade.",
    "+Earnings from speech, trade or writing; good family conversation.",
    "+Writing, communication and bold initiatives; supportive siblings.",
    "~Learning at home; restless; the mother's side needs attention.",
    "+Sharp intellect; good for study and children's learning.",
    "~Gains through service; nervous worries, skin and debt risk.",
    "+Business partnerships and a clever spouse; Mercury is at home here.",
    "~Research mind; sudden speech problems; be careful with contracts.",
    "+Learning, writing and long journeys bring luck.",
    "+Business and profession through skill and communication.",
    "+Gains from trade, friends and networks.",
    "-Overthinking and lost money; sleep and nerves need care; Mercury is weak here.",
  ],
  Ju: [
    "+Wise, respected and optimistic; good health and teachers' blessings.",
    "+Family wealth and learned speech; Jupiter is at home here.",
    "~Effort brings slow rewards; supportive siblings but tiring travel.",
    "+Peace at home, property and the mother's blessings; Jupiter is exalted.",
    "+Children, learning and wisdom; very supportive.",
    "~Enemies are defeated, but health and debts need care.",
    "+Good partner and marriage; wise dealings.",
    "~Spiritual depth and long life; hidden obstacles and delays.",
    "+Fortune, dharma and guidance; the strongest house for Jupiter.",
    "-Jupiter is weak here: the profession tests honesty; guard your reputation.",
    "+Gains, elders' support and fulfilled wishes.",
    "~Spiritual and charitable; expenses and foreign links.",
  ],
  Ve: [
    "+Charming and comfort-loving; good relationships.",
    "+Wealth, comfort and sweet speech.",
    "~Artistic effort; relations with siblings need care.",
    "+Home comforts, vehicles and peace.",
    "+Romance, art and joy with children.",
    "-Venus is weak here: strained relationships, kidney and debt care.",
    "+Home of Venus: strong marriage, partnership and comfort; keep conduct clean.",
    "~Hidden gains and secrets; relationships have ups and downs.",
    "+Fortune through spouse or art; harmonious beliefs.",
    "+Name in arts or luxury trades.",
    "+Gains through women and trade.",
    "+Venus is exalted: bed comfort, foreign pleasure and generous spending.",
  ],
  Sa: [
    "-Saturn is weak here: a heavy early life and delays; patience brings strength.",
    "-Slow money and family burdens; speech must be careful.",
    "~Hard work pays off; courage arrives after delays.",
    "-Home and mother worries; peace comes through discipline.",
    "-Delays with children and learning; discipline helps.",
    "+Wins over enemies through steady work.",
    "+Saturn is exalted: a disciplined partner, late but stable marriage and business.",
    "+Home of Saturn: long life and resilience; sudden changes.",
    "-Delayed luck; strained dealings with father or teachers.",
    "+Home of Saturn: strong career through hard work and fairness.",
    "+Steady gains and loyal friends; late-life prosperity.",
    "~Hidden expenses and withdrawal; spiritual detachment.",
  ],
  Ra: [
    "-Confused self-image and bold risks; focus is needed.",
    "-Money swings; speech troubles in the family.",
    "+Courage and boldness; sudden gains from effort; Rahu is exalted.",
    "-Domestic unrest and restlessness; mother's health.",
    "-Worries around children and education; fear.",
    "+Defeats rivals and ailments; unusual strength.",
    "-Confusion in partnership; an unusual or foreign partner.",
    "-Sudden jolts and health fears; unexplained delays.",
    "-Rahu is weak here: faith wavers; tension with father or teachers.",
    "~Ambition and an unusual career; sudden rise or fall.",
    "+Gains through networks and technology.",
    "+Home of Rahu: foreign settlement and hidden gains; spending.",
  ],
  Ke: [
    "~Detached and spiritual; health and confidence vary.",
    "-Reserved speech; family money needs care.",
    "-Ketu is weak here: courage dips; siblings need support.",
    "-Mother and home peace need care; inner restlessness.",
    "~Spiritual mind; children matters need patience.",
    "+Home of Ketu: wins over enemies and healing talent.",
    "-Distance or strain in partnership.",
    "~Occult interest; sudden insights or health shocks.",
    "+Ketu is exalted: spiritual faith and teachers' blessings.",
    "~Detached about career; sudden shifts in work.",
    "+Gains through wisdom; quiet success.",
    "+Spiritual liberation; foreign and secret gains.",
  ],
};

export interface Remedy { id: string; kind: "free" | "paid"; text: string }
const R = (id: string, kind: "free" | "paid", text: string): Remedy => ({ id, kind, text });

export const PLANET_REMEDIES: Record<LkPlanet, Remedy[]> = {
  Su: [
    R("su1", "free", "Offer water to the rising Sun every morning and wake before sunrise."),
    R("su2", "free", "Respect your father and elders; avoid arguing with them."),
    R("su3", "paid", "On Sunday donate wheat or jaggery to someone in need."),
    R("su4", "paid", "Carry a small piece of copper with you, or donate a copper item at a temple."),
  ],
  Mo: [
    R("mo1", "free", "Serve your mother and take her blessing before important work."),
    R("mo2", "free", "Keep a glass of water by the bed at night and pour it on a plant in the morning."),
    R("mo3", "paid", "On Monday donate rice, milk or white sweets."),
    R("mo4", "paid", "Keep a small piece of silver with you."),
  ],
  Ma: [
    R("ma1", "free", "Look after younger brothers and sisters; speak gently and control anger."),
    R("ma2", "free", "Visit a Hanuman temple on Tuesday and say a short prayer."),
    R("ma3", "paid", "On Tuesday donate masoor dal or sweets made with jaggery."),
    R("ma4", "paid", "Distribute sweets to the needy on Tuesday evening."),
  ],
  Me: [
    R("me1", "free", "Speak the truth; avoid gossip and half-promises."),
    R("me2", "free", "Water a green plant daily; respect sisters, daughters and aunts."),
    R("me3", "paid", "On Wednesday donate whole green moong."),
    R("me4", "paid", "Feed green fodder to a cow on Wednesday."),
  ],
  Ju: [
    R("ju1", "free", "Respect teachers, elders and your father; apply a saffron or turmeric tilak."),
    R("ju2", "free", "Visit a temple on Thursday and keep your word."),
    R("ju3", "paid", "On Thursday donate chana dal, turmeric or yellow cloth."),
    R("ju4", "paid", "Feed a cow with chana dal and jaggery on Thursday."),
  ],
  Ve: [
    R("ve1", "free", "Respect your wife or the women around you; keep the home clean and fragrant."),
    R("ve2", "free", "Keep conduct clean in relationships; avoid cheating and flattery."),
    R("ve3", "paid", "On Friday donate rice, curd or white clothes."),
    R("ve4", "paid", "Feed a cow fodder or roti on Friday."),
  ],
  Sa: [
    R("sa1", "free", "Serve the poor and the workers who help you; stay honest at work."),
    R("sa2", "free", "Avoid alcohol and meat on Saturdays; light a mustard-oil lamp at a peepal tree."),
    R("sa3", "paid", "On Saturday donate black urad dal, mustard oil or a blanket."),
    R("sa4", "paid", "Pay a fair wage and gift something useful to the person who cleans for you."),
  ],
  Ra: [
    R("ra1", "free", "Keep drains and bathrooms clean; avoid lies and shortcuts."),
    R("ra2", "free", "Keep silent for a few minutes every day; avoid quarrels with in-laws."),
    R("ra3", "paid", "On Saturday donate a blanket, barley or a coconut to someone in need."),
    R("ra4", "paid", "Feed birds and stray animals regularly."),
  ],
  Ke: [
    R("ke1", "free", "Feed stray dogs; respect your maternal uncle and nephews."),
    R("ke2", "free", "Visit a Ganesh temple on Tuesday or Saturday."),
    R("ke3", "paid", "Donate a blanket or sesame to someone in need."),
    R("ke4", "paid", "Offer food to a sage, a temple kitchen or the hungry."),
  ],
};

export const HOUSE_TIPS: Remedy[][] = [
  [R("h1f", "free", "Wake before sunrise, face the Sun and take a minute of silence."), R("h1p", "paid", "Donate a set of clothes to someone in need.")],
  [R("h2f", "free", "Do not accept free money from people you do not trust; keep your speech sweet."), R("h2p", "paid", "Set aside a small saving each week and donate a little to a family in need.")],
  [R("h3f", "free", "Look after younger siblings and neighbours; keep the entrance of your home clean."), R("h3p", "paid", "Donate stationery for a needy child.")],
  [R("h4f", "free", "Serve your mother; keep the home calm and its water area clean."), R("h4p", "paid", "On Monday donate milk or white sweets.")],
  [R("h5f", "free", "Be kind to children; study or teach something regularly."), R("h5p", "paid", "Donate books or school fees for a child.")],
  [R("h6f", "free", "Keep a steady daily routine, avoid arguments and treat those who work for you well."), R("h6p", "paid", "On Saturday donate a meal to the hungry.")],
  [R("h7f", "free", "Respect your partner; keep dealings honest and avoid third-party gossip."), R("h7p", "paid", "On Friday support a cause that helps women.")],
  [R("h8f", "free", "Stay calm, avoid risky shortcuts and keep your promises."), R("h8p", "paid", "On Saturday donate food, or help with a medical bill.")],
  [R("h9f", "free", "Touch the feet of elders and teachers; visit a holy place."), R("h9p", "paid", "Support a teacher, or a temple kitchen.")],
  [R("h10f", "free", "Keep your workplace clean and be honest at work."), R("h10p", "paid", "Donate tools or food to those who work with their hands.")],
  [R("h11f", "free", "Keep faith with friends; do not envy others' gains."), R("h11p", "paid", "Give a thoughtful gift to an elder friend.")],
  [R("h12f", "free", "Sleep on time, keep the bedroom clean and practise quiet."), R("h12p", "paid", "Donate blankets to those who need them.")],
];

/** Planets' fixed houses and strength houses (common Lal Kitab lists; sources differ). */
export const PAKKA: Record<LkPlanet, number[]> = { Su: [1], Mo: [4], Ma: [3, 8], Me: [7], Ju: [2, 5, 9, 12], Ve: [7], Sa: [8, 10], Ra: [12], Ke: [6] };
export const EXALT_HOUSE: Record<LkPlanet, number> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7, Ra: 3, Ke: 9 };
export const DEBIL_HOUSE: Record<LkPlanet, number> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1, Ra: 9, Ke: 3 };
/** Houses a planet looks at, counted from its own house. */
export const LOOKS: Record<LkPlanet, number[]> = { Su: [7], Mo: [7], Ma: [4, 8], Me: [7], Ju: [5, 9, 12], Ve: [7], Sa: [3, 7, 10], Ra: [5, 9, 12], Ke: [6] };
/** Age at which each planet's results are said to mature. */
export const MATURITY: Record<LkPlanet, number> = { Ju: 16, Su: 22, Mo: 24, Ve: 25, Ma: 28, Me: 32, Sa: 36, Ra: 42, Ke: 48 };
export const HOUSE_THEMES = ["Self and body", "Family and money", "Courage and siblings", "Home and mother", "Children and learning", "Enemies, debts, health", "Marriage and partners", "Sudden change, longevity", "Luck and father", "Career and status", "Gains and friends", "Expenses, sleep, abroad"];

export interface LkPos {
  id: LkPlanet; house: number; sign: number; grade: Grade; result: string;
  pakka: boolean; exalted: boolean; debilitated: boolean; sleeping: boolean; looks: number[]; retro: boolean;
}

export interface Debt { name: string; why: string; remedies: Remedy[] }
export interface Issue { id: string; title: string; why: string; tone: Grade; remedies: Remedy[] }
export interface LkReport { pos: LkPos[]; byHouse: LkPos[][]; debts: Debt[]; issues: Issue[]; sleepingHouses: number[] }

const houseOfSign = (sign: number) => sign + 1; // Lal Kitab: Aries is always house 1
const wrap = (h: number) => ((h - 1 + 12) % 12) + 1;

export function lalKitab(c: ChartData): LkReport {
  const base = LK_PLANETS.map((id) => {
    const p = planet(c, id as PlanetId);
    const house = houseOfSign(p.sign);
    const r = RESULTS[id][house - 1];
    return { id, house, sign: p.sign, grade: (r[0] === "+" ? "good" : r[0] === "~" ? "mixed" : "hard") as Grade, result: r.slice(1), retro: p.retro && id !== "Ra" && id !== "Ke" };
  });
  const occupied = new Set(base.map((b) => b.house));
  const pos: LkPos[] = base.map((b) => {
    const looks = LOOKS[b.id].map((o) => wrap(b.house + o - 1));
    return {
      ...b, pakka: PAKKA[b.id].includes(b.house), exalted: EXALT_HOUSE[b.id] === b.house, debilitated: DEBIL_HOUSE[b.id] === b.house,
      sleeping: !looks.some((h) => occupied.has(h)), looks,
    };
  });
  const byHouse: LkPos[][] = Array.from({ length: 12 }, (_, i) => pos.filter((p) => p.house === i + 1));
  const at = (id: LkPlanet) => pos.find((p) => p.id === id)!.house;
  const debts: Debt[] = [];
  if ([at("Ve"), at("Me"), at("Ra")].some((h) => [2, 5, 9, 12].includes(h)))
    debts.push({ name: "Pitri Rin (debt of ancestors)", why: "Venus, Mercury or Rahu sits in house 2, 5, 9 or 12.", remedies: [R("d1f", "free", "Honour ancestors with a simple prayer on Amavasya and respect the elders of the family."), R("d1f2", "free", "Water a peepal or banyan tree on Saturdays."), R("d1p", "paid", "On Amavasya, offer a meal to the needy in your ancestors' name.")] });
  if (at("Ke") === 4)
    debts.push({ name: "Matri Rin (debt of the mother)", why: "Ketu sits in house 4.", remedies: [R("d2f", "free", "Serve your mother, or elder women of the family, with real care."), R("d2p", "paid", "On Monday donate milk or rice.")] });
  if ([at("Su"), at("Ra"), at("Ke")].some((h) => h === 2 || h === 7))
    debts.push({ name: "Stri Rin (debt towards women)", why: "Sun, Rahu or Ketu sits in house 2 or 7.", remedies: [R("d3f", "free", "Respect women; never insult or cheat a partner."), R("d3p", "paid", "On Friday feed a cow or support a girl's education.")] });

  const issues: Issue[] = [];
  const add = (i: Issue) => issues.push(i);
  for (const p of pos) {
    const name = nameOf(p.id);
    const rem = PLANET_REMEDIES[p.id];
    if (p.grade === "hard" || p.debilitated)
      add({ id: `p-${p.id}`, title: `${name} in house ${p.house}${p.debilitated ? " (weak house)" : ""}`, why: p.result, tone: "hard", remedies: [...rem, ...HOUSE_TIPS[p.house - 1]] });
    else if (p.sleeping)
      add({ id: `s-${p.id}`, title: `${name} is sleeping (house ${p.house})`, why: `The houses ${name} looks at (${p.looks.join(", ")}) are empty, so its results sit idle until it is awakened.`, tone: "mixed", remedies: rem.slice(0, 3) });
    else if (p.grade === "mixed")
      add({ id: `m-${p.id}`, title: `${name} in house ${p.house}`, why: p.result, tone: "mixed", remedies: [rem[0], rem[2], HOUSE_TIPS[p.house - 1][0]] });
  }
  for (const d of debts) add({ id: `d-${d.name.slice(0, 5)}`, title: d.name, why: d.why, tone: "hard", remedies: d.remedies });
  const order = { hard: 0, mixed: 1, good: 2 } as const;
  issues.sort((a, b) => order[a.tone] - order[b.tone]);
  return { pos, byHouse, debts, issues, sleepingHouses: pos.filter((p) => p.sleeping).map((p) => p.house) };
}

export const nameOf = (id: LkPlanet) => ({ Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu", Ke: "Ketu" }[id]);

export const LIFE_AREAS: { id: string; label: string; houses: number[]; planets: LkPlanet[]; note: string }[] = [
  { id: "career", label: "Career and status", houses: [10, 6], planets: ["Sa", "Su"], note: "Houses 10 and 6, with Saturn and the Sun." },
  { id: "marriage", label: "Marriage and partnership", houses: [7, 2], planets: ["Ve", "Ju"], note: "House 7 and 2, with Venus and Jupiter." },
  { id: "wealth", label: "Money and savings", houses: [2, 11], planets: ["Ju", "Me"], note: "Houses 2 and 11, with Jupiter and Mercury." },
  { id: "health", label: "Health and energy", houses: [1, 6, 8], planets: ["Su", "Mo"], note: "Houses 1, 6 and 8, with the Sun and Moon." },
  { id: "children", label: "Children and education", houses: [5], planets: ["Ju", "Me"], note: "House 5, with Jupiter and Mercury." },
  { id: "home", label: "Home, mother and peace", houses: [4], planets: ["Mo", "Ma"], note: "House 4, with the Moon and Mars." },
  { id: "luck", label: "Luck and father", houses: [9], planets: ["Ju", "Su"], note: "House 9, with Jupiter and the Sun." },
  { id: "foreign", label: "Foreign matters and expenses", houses: [12, 3], planets: ["Ra", "Ve"], note: "Houses 12 and 3, with Rahu and Venus." },
];

export const LK_NOTES = [
  "Lal Kitab fixes the chart: Aries is always house 1, Taurus house 2 and so on, whatever the Lagna. This studio uses the sidereal zodiac of your chosen ayanamsa.",
  "Planet-in-house results, the sleeping-planet test, maturity ages and the list of debts follow commonly quoted Lal Kitab tables. Printed editions and teachers differ on several of them.",
  "A planet is called sleeping when none of the houses it looks at holds a planet. Its looks are: Sun, Moon, Mercury, Venus house 7; Mars 4 and 8; Jupiter and Rahu 5, 9 and 12; Saturn 3, 7 and 10; Ketu 6.",
  "Remedies are marked Free (cost nothing: habits, service, respect) or Paid (a small purchase or donation). Nobody pays Astro Prophecies for them; the label only tells you what the remedy costs you.",
  "Remedies are traditional and for reflection and good conduct. They are not a guarantee, and never replace medical, legal or financial advice. Do not stop treatment or take on debt for a remedy.",
];
