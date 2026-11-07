// Extended Vedic yogas with original, tentative prediction notes. Conditions follow the
// commonly taught classical definitions; where a text gives several variants we use the
// simplest and say so in the rule.
import { planet, type ChartData } from "./engine";
import { EXALTATION, PLANET_NAMES, SIGNS, SIGN_LORDS, signOf, type PlanetId } from "./constants";

export interface ExtYoga { name: string; category: string; present: boolean; rule: string; detail: string; prediction: string; tone: "good" | "mixed" | "hard"; needsTime?: boolean }

const SEVEN: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];
const NINE: PlanetId[] = [...SEVEN, "Ra", "Ke"];
const BENEFICS: PlanetId[] = ["Ju", "Ve", "Me"];
const MALEFICS: PlanetId[] = ["Su", "Ma", "Sa", "Ra", "Ke"];
const n = (p: PlanetId) => PLANET_NAMES[p];
const ord = (h: number) => `${h}${h === 1 ? "st" : h === 2 ? "nd" : h === 3 ? "rd" : "th"}`;

/** Sign-houses a planet aspects (Parashari full aspects). */
function aspectsFrom(id: PlanetId): number[] {
  if (id === "Ma") return [4, 7, 8];
  if (id === "Ju") return [5, 7, 9];
  if (id === "Sa") return [3, 7, 10];
  if (id === "Ra" || id === "Ke") return [5, 7, 9];
  return [7];
}

export function extendedYogas(c: ChartData): ExtYoga[] {
  const asc = c.timeKnown ? signOf(c.ascendant) : planet(c, "Mo").sign;
  const S = (id: PlanetId) => planet(c, id).sign;
  const H = (id: PlanetId) => ((S(id) - asc + 12) % 12) + 1;
  const lordOfHouse = (h: number) => SIGN_LORDS[(asc + h - 1) % 12];
  const hFrom = (from: number, to: number) => ((to - from + 12) % 12) + 1;
  const aspects = (a: PlanetId, b: PlanetId) => aspectsFrom(a).includes(hFrom(S(a), S(b)));
  const conj = (a: PlanetId, b: PlanetId) => a !== b && S(a) === S(b);
  const exch = (a: PlanetId, b: PlanetId) => a !== b && SIGN_LORDS[S(a)] === b && SIGN_LORDS[S(b)] === a;
  const linked = (a: PlanetId, b: PlanetId) => conj(a, b) || exch(a, b) || (aspects(a, b) && aspects(b, a));
  const how = (a: PlanetId, b: PlanetId) => (conj(a, b) ? "conjunct" : exch(a, b) ? "in sign exchange" : "in mutual aspect");
  const dig = (id: PlanetId) => planet(c, id).dignity;
  const strong = (id: PlanetId) => ["Exalted", "Own sign", "Moolatrikona"].includes(dig(id));
  const out: ExtYoga[] = [];
  const t = !c.timeKnown;

  // Raja yogas: kendra lord + trikona lord.
  const kendraL = [1, 4, 7, 10].map((h) => ({ h, l: lordOfHouse(h) }));
  const trikL = [1, 5, 9].map((h) => ({ h, l: lordOfHouse(h) }));
  const raja: string[] = [];
  for (const k of kendraL) for (const tr of trikL) {
    if (k.h === 1 && tr.h === 1) continue;
    if (k.l !== tr.l && linked(k.l, tr.l)) raja.push(`${ord(k.h)} lord ${n(k.l)} and ${ord(tr.h)} lord ${n(tr.l)} are ${how(k.l, tr.l)}`);
  }
  const rajaU = [...new Set(raja)];
  out.push({ name: "Raja Yoga (Kendra–Trikona)", category: "Raja", present: rajaU.length > 0, needsTime: t, tone: "good",
    rule: "A lord of a kendra (1, 4, 7, 10) joins, exchanges with or mutually aspects a lord of a trikona (1, 5, 9).",
    detail: rajaU.length ? rajaU.slice(0, 4).join("; ") + "." : "No kendra lord is linked with a trikona lord.",
    prediction: "Points to recognition and rising responsibility, most visibly in the dashas of the planets involved. Effort and timing still decide how far it goes." });

  const yk = SEVEN.filter((p) => [4, 7, 10].some((h) => lordOfHouse(h) === p) && [5, 9].some((h) => lordOfHouse(h) === p));
  out.push({ name: "Yogakaraka planet", category: "Raja", present: yk.length > 0, needsTime: t, tone: "good",
    rule: "One planet rules both a kendra (4, 7, 10) and a trikona (5, 9) — e.g. Saturn for Taurus and Libra Lagna, Mars for Cancer and Leo, Venus for Capricorn and Aquarius.",
    detail: yk.length ? `${yk.map(n).join(", ")} rules both a kendra and a trikona; it sits in house ${H(yk[0])}.` : "No single planet rules both a kendra and a trikona for this Lagna.",
    prediction: "This planet is the chart's natural ally: its periods and the houses it occupies tend to bring progress and support." });

  // Dhana yoga.
  const dhana: string[] = [];
  for (const w of [2, 11]) for (const tr of [1, 5, 9]) {
    const a = lordOfHouse(w), b = lordOfHouse(tr);
    if (a !== b && linked(a, b)) dhana.push(`${ord(w)} lord ${n(a)} with ${ord(tr)} lord ${n(b)} (${how(a, b)})`);
  }
  out.push({ name: "Dhana Yoga", category: "Wealth", present: dhana.length > 0, needsTime: t, tone: "good",
    rule: "Lords of wealth houses (2nd, 11th) join, exchange with or mutually aspect lords of the 1st, 5th or 9th.",
    detail: dhana.length ? [...new Set(dhana)].slice(0, 4).join("; ") + "." : "No wealth-house lord is linked with a trikona lord.",
    prediction: "Suggests a capacity to earn and accumulate, especially when the linked planets run their dashas. Savings habits matter as much as the yoga." });

  // Vipareeta Raja yogas.
  for (const [h, nm] of [[6, "Harsha"], [8, "Sarala"], [12, "Vimala"]] as const) {
    const l = lordOfHouse(h);
    const ok = [6, 8, 12].includes(H(l));
    out.push({ name: `${nm} Yoga (Vipareeta Raja)`, category: "Vipareeta", present: ok, needsTime: t, tone: "good",
      rule: `The ${ord(h)} lord is placed in the 6th, 8th or 12th house.`,
      detail: `${ord(h)} lord ${n(l)} is in house ${H(l)}.`,
      prediction: nm === "Harsha" ? "Difficulties with rivals or health tend to resolve in your favour; resilience grows through pressure." : nm === "Sarala" ? "Steadiness in crises and an ability to recover from setbacks; often linked with long-term persistence." : "Expenses and losses can turn into wise spending, independence or spiritual progress." });
  }

  // Parivartana.
  const pv: { a: PlanetId; b: PlanetId }[] = [];
  for (let i = 0; i < SEVEN.length; i++) for (let j = i + 1; j < SEVEN.length; j++) if (exch(SEVEN[i], SEVEN[j])) pv.push({ a: SEVEN[i], b: SEVEN[j] });
  const pvKind = (x: { a: PlanetId; b: PlanetId }) => {
    const hs = [H(x.a), H(x.b)];
    return hs.some((h) => [6, 8, 12].includes(h)) ? "Dainya" : hs.includes(3) ? "Khala" : "Maha";
  };
  out.push({ name: "Parivartana Yoga (sign exchange)", category: "Exchange", present: pv.length > 0, needsTime: t, tone: pv.some((x) => pvKind(x) === "Dainya") ? "mixed" : "good",
    rule: "Two planets occupy each other's signs. Maha: between good houses; Khala: involves the 3rd; Dainya: involves the 6th, 8th or 12th.",
    detail: pv.length ? pv.map((x) => `${n(x.a)} (house ${H(x.a)}) ⇄ ${n(x.b)} (house ${H(x.b)}) — ${pvKind(x)} Parivartana`).join("; ") + "." : "No two planets exchange signs.",
    prediction: "The two houses involved become closely tied: events in one area pull on the other. Maha exchanges support growth, Dainya exchanges ask for patience first." });

  // Neecha Bhanga.
  const nb: string[] = [];
  for (const p of SEVEN) {
    if (dig(p) !== "Debilitated") continue;
    const disp = SIGN_LORDS[S(p)];
    const exaltIn = SEVEN.find((q) => EXALTATION[q]?.sign === S(p));
    const kFrom = (x: PlanetId) => [1, 4, 7, 10].includes(H(x)) || [1, 4, 7, 10].includes(hFrom(S("Mo"), S(x)));
    const why = [kFrom(disp) && `its dispositor ${n(disp)} is in a kendra from Lagna or Moon`, exaltIn && kFrom(exaltIn) && `${n(exaltIn)}, exalted in that sign, is in a kendra from Lagna or Moon`].filter(Boolean);
    if (why.length) nb.push(`${n(p)} debilitated in ${SIGNS[S(p)]}: ${why.join("; ")}`);
  }
  out.push({ name: "Neecha Bhanga (cancelled debility)", category: "Raja", present: nb.length > 0, tone: "good",
    rule: "A debilitated planet's dispositor, or the planet exalted in that sign, sits in a kendra from the Lagna or the Moon.",
    detail: nb.length ? nb.join(". ") + "." : SEVEN.some((p) => dig(p) === "Debilitated") ? "A planet is debilitated, but no cancellation condition is met." : "No planet is debilitated.",
    prediction: "A slow or difficult start in the planet's area that improves with time and effort; many traditions read it as rising from modest beginnings." });

  // Lakshmi.
  const l9 = lordOfHouse(9), l1 = lordOfHouse(1);
  const lak = strong(l9) && [1, 4, 5, 7, 9, 10].includes(H(l9)) && dig(l1) !== "Debilitated";
  out.push({ name: "Lakshmi Yoga", category: "Wealth", present: lak, needsTime: t, tone: "good",
    rule: "The 9th lord is in its own or exaltation sign in a kendra or trikona, and the Lagna lord is not debilitated.",
    detail: `9th lord ${n(l9)} is ${dig(l9) || "without special dignity"} in house ${H(l9)}; Lagna lord ${n(l1)} is ${dig(l1) || "of ordinary dignity"}.`,
    prediction: "Associated with grace, good fortune and comfortable means, often supported by ethical conduct and generosity." });

  // Saraswati.
  const sar = (["Ju", "Ve", "Me"] as PlanetId[]).every((p) => [1, 2, 4, 5, 7, 9, 10].includes(H(p))) && dig("Ju") !== "Debilitated";
  out.push({ name: "Saraswati Yoga", category: "Learning", present: sar, needsTime: t, tone: "good",
    rule: "Jupiter, Venus and Mercury all in kendras, trikonas or the 2nd house, with Jupiter not debilitated.",
    detail: `Jupiter in house ${H("Ju")}, Venus in ${H("Ve")}, Mercury in ${H("Me")}.`,
    prediction: "Favours learning, writing, music and eloquence; skills grow quickly with practice." });

  // Amala.
  const am = BENEFICS.filter((p) => H(p) === 10 || hFrom(S("Mo"), S(p)) === 10);
  out.push({ name: "Amala Yoga", category: "Character", present: am.length > 0, tone: "good",
    rule: "A natural benefic (Jupiter, Venus or Mercury) occupies the 10th from the Lagna or the Moon.",
    detail: am.length ? `${am.map(n).join(", ")} in the 10th from Lagna or Moon.` : "No benefic in the 10th from Lagna or Moon.",
    prediction: "A reputation for fair dealing and helpful work; career tends to rest on goodwill." });

  // Shakata.
  const sk = [6, 8, 12].includes(hFrom(S("Mo"), S("Ju")));
  const skCancel = sk && [1, 4, 7, 10].includes(H("Ju"));
  out.push({ name: "Shakata Yoga", category: "Lunar", present: sk && !skCancel, tone: "hard",
    rule: "Jupiter in the 6th, 8th or 12th from the Moon (cancelled when Jupiter is in a kendra from the Lagna).",
    detail: sk ? `Jupiter is in house ${hFrom(S("Mo"), S("Ju"))} from the Moon${skCancel ? `, but in house ${H("Ju")} from Lagna, which cancels it` : ""}.` : `Jupiter is in house ${hFrom(S("Mo"), S("Ju"))} from the Moon.`,
    prediction: "Fortunes move like a cart wheel — ups and downs in turn. Steady routines and savings smooth the ride." });

  // Kahala.
  const l4 = lordOfHouse(4);
  const kah = [1, 4, 7, 10].includes(hFrom(S(l4), S(l9))) && dig(l1) !== "Debilitated" && l4 !== l9;
  out.push({ name: "Kahala Yoga", category: "Courage", present: kah, needsTime: t, tone: "good",
    rule: "The 4th and 9th lords are in kendras from each other and the Lagna lord is not debilitated.",
    detail: `4th lord ${n(l4)} and 9th lord ${n(l9)} are ${hFrom(S(l4), S(l9))} houses apart.`,
    prediction: "Boldness and drive; a willingness to take charge and lead groups." });

  // Parvata.
  const kendraPlanets = NINE.filter((p) => [1, 4, 7, 10].includes(H(p)));
  const par = kendraPlanets.some((p) => BENEFICS.includes(p)) && !kendraPlanets.some((p) => MALEFICS.includes(p)) && !NINE.some((p) => [6, 8].includes(H(p)) && MALEFICS.includes(p));
  out.push({ name: "Parvata Yoga", category: "Character", present: par, needsTime: t, tone: "good",
    rule: "Benefics in kendras with no malefics in kendras, and the 6th and 8th free of malefics (one common version).",
    detail: `Kendra occupants: ${kendraPlanets.map(n).join(", ") || "none"}.`,
    prediction: "Steadiness, generosity and a respected standing in the community." });

  // Vesi / Vasi / Ubhayachari.
  const ok = (p: PlanetId) => !["Su", "Mo", "Ra", "Ke"].includes(p);
  const v2 = SEVEN.filter((p) => ok(p) && hFrom(S("Su"), S(p)) === 2);
  const v12 = SEVEN.filter((p) => ok(p) && hFrom(S("Su"), S(p)) === 12);
  out.push({ name: v2.length && v12.length ? "Ubhayachari Yoga" : v2.length ? "Vesi Yoga" : v12.length ? "Vasi Yoga" : "Vesi / Vasi / Ubhayachari", category: "Solar", present: v2.length + v12.length > 0, tone: "good",
    rule: "A planet other than the Moon or nodes in the 2nd from the Sun (Vesi), the 12th (Vasi) or both (Ubhayachari).",
    detail: `2nd from Sun: ${v2.map(n).join(", ") || "empty"}; 12th from Sun: ${v12.map(n).join(", ") || "empty"}.`,
    prediction: "Supports confidence and the ability to follow through; the nature of the flanking planets colours how." });

  // Nabhasa sankhya yogas.
  const signs = new Set(SEVEN.map(S)).size;
  const nab = { 7: "Veena (Vallaki)", 6: "Daama", 5: "Paasha", 4: "Kedara", 3: "Shoola", 2: "Yuga", 1: "Gola" }[signs as 1 | 2 | 3 | 4 | 5 | 6 | 7];
  const nabText: Record<number, string> = {
    7: "Wide interests and a love of arts and company.", 6: "Generous and well connected; helps many people.", 5: "Busy, resourceful and tied to many responsibilities.",
    4: "Practical and productive; a grounded worker.", 3: "Sharp, intense and direct; does best with clear goals.", 2: "Focused on a few things; benefits from partners.", 1: "Concentrated energy; one area of life dominates.",
  };
  out.push({ name: `${nab} Yoga (Nabhasa)`, category: "Nabhasa", present: true, tone: signs >= 4 ? "good" : "mixed",
    rule: "Sankhya Nabhasa yogas count how many signs the seven planets occupy: 7 Veena, 6 Daama, 5 Paasha, 4 Kedara, 3 Shoola, 2 Yuga, 1 Gola.",
    detail: `The seven planets occupy ${signs} signs.`, prediction: nabText[signs] });

  // Shubha / Papa Kartari on Lagna.
  const in2 = NINE.filter((p) => H(p) === 2), in12 = NINE.filter((p) => H(p) === 12);
  const shK = in2.some((p) => BENEFICS.includes(p)) && in12.some((p) => BENEFICS.includes(p));
  const paK = in2.some((p) => MALEFICS.includes(p)) && in12.some((p) => MALEFICS.includes(p));
  out.push({ name: "Shubha Kartari (Lagna)", category: "Lagna", present: shK, needsTime: t, tone: "good", rule: "Benefics on both sides of the Lagna (2nd and 12th).", detail: `2nd: ${in2.map(n).join(", ") || "empty"}; 12th: ${in12.map(n).join(", ") || "empty"}.`, prediction: "Protective support around the self; help tends to arrive when needed." });
  out.push({ name: "Papa Kartari (Lagna)", category: "Lagna", present: paK, needsTime: t, tone: "hard", rule: "Malefics on both sides of the Lagna (2nd and 12th).", detail: `2nd: ${in2.map(n).join(", ") || "empty"}; 12th: ${in12.map(n).join(", ") || "empty"}.`, prediction: "Can feel hemmed in by pressures; good routines, health care and clear boundaries help." });

  // Daridra (one common definition).
  const l11 = lordOfHouse(11);
  out.push({ name: "Daridra Yoga", category: "Wealth", present: [6, 8, 12].includes(H(l11)), needsTime: t, tone: "hard",
    rule: "The 11th lord in the 6th, 8th or 12th house (one common definition).", detail: `11th lord ${n(l11)} is in house ${H(l11)}.`,
    prediction: "Gains may come with delays or extra expense. Budgeting and avoiding debt are the classic remedies." });

  // Node conjunctions.
  const nodeConj = (a: PlanetId) => (["Ra", "Ke"] as PlanetId[]).filter((x) => conj(a, x));
  const gc = nodeConj("Ju");
  out.push({ name: "Guru-Chandala Yoga", category: "Dosha", present: gc.length > 0, tone: "hard", rule: "Jupiter conjunct Rahu (some include Ketu).", detail: gc.length ? `Jupiter with ${gc.map(n).join(" and ")} in ${SIGNS[S("Ju")]}.` : "Jupiter is not with a node.", prediction: "Unconventional views on teachers and tradition; choose mentors carefully and check advice." });
  const gr = (["Su", "Mo"] as PlanetId[]).flatMap((l) => nodeConj(l).map((x) => `${n(l)} with ${n(x)}`));
  out.push({ name: "Grahana Yoga", category: "Dosha", present: gr.length > 0, tone: "hard", rule: "The Sun or Moon conjunct Rahu or Ketu.", detail: gr.length ? gr.join("; ") + "." : "Neither luminary is with a node.", prediction: "Periods of doubt about confidence (Sun) or peace of mind (Moon); rest, routine and simple practices steady it." });
  const ang = conj("Ma", "Ra");
  out.push({ name: "Angaraka Yoga", category: "Dosha", present: ang, tone: "hard", rule: "Mars conjunct Rahu.", detail: ang ? `Mars and Rahu together in ${SIGNS[S("Ma")]}.` : "Mars is not with Rahu.", prediction: "Strong drive that can tip into impatience or accidents; channel it into sport, discipline and careful driving." });

  return out;
}
