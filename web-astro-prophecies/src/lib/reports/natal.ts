import { planet, dignityOf, bodyLongitude } from "@/lib/astro/engine";
import { NAKSHATRAS, SIGNS, SIGN_LORDS, SEVEN_PLANETS, VEDIC_PLANETS, signOf, degInSign, nakshatraLord, type PlanetId } from "@/lib/astro/constants";
import { VARGAS, vimshottari, currentDasha, ashtakavarga, partialShadbala, detectYogas, charaKarakas, KARAKA_NAMES, relation, type DashaPeriod } from "@/lib/astro/vedic";
import { gochara, sadeSati, doshas, arudhaPadas, bhavaBala, GOCHARA_GOOD } from "@/lib/astro/analysis";
import { extendedYogas } from "@/lib/astro/yogas-extra";
import { ishtaDevata } from "@/lib/astro/calculators";
import { computePanchang } from "@/lib/astro/panchang";
import { formatLonDMS } from "@/lib/astro/special";
import { HOUSE_TIPS, HOUSE_THEMES } from "@/lib/astro/lalkitab";
import { predCore, tone, periodPrediction, housePredictions, SUBJ, FLAV } from "./predictions";
import { PLANET_IN_HOUSE, PLANET_NATURE, PLANET_AREA, SIGN_TRAIT, SIGN_ELEMENT, DIGNITY_LINE, MD_NATURE, REL_LINE, yogaRule, LIFE_AREAS } from "./library";
import type { ReportCtx, ReportPage, TierId, Block, ChartSpec } from "./types";
import { PN, fd, ord, houseFrom, d1Bodies, vargaBodies, moonChartBodies, tablePages, PLANET_GEM, GEM_NOTE, PLANET_COLOR, starsLinear } from "./util";

export interface Section { title: string; pages: ReportPage[] }
const YR = 365.2425 * 86400000;

/* ───── Avakahada tables ───── */
const GANA = ["Deva", "Manushya", "Rakshasa", "Manushya", "Deva", "Manushya", "Deva", "Deva", "Rakshasa", "Rakshasa", "Manushya", "Manushya", "Deva", "Rakshasa", "Deva", "Rakshasa", "Deva", "Rakshasa", "Rakshasa", "Manushya", "Manushya", "Deva", "Rakshasa", "Rakshasa", "Manushya", "Manushya", "Deva"];
const YONI = ["Horse", "Elephant", "Sheep", "Serpent", "Serpent", "Dog", "Cat", "Sheep", "Cat", "Rat", "Rat", "Cow", "Buffalo", "Tiger", "Buffalo", "Tiger", "Deer", "Deer", "Dog", "Monkey", "Mongoose", "Monkey", "Lion", "Horse", "Lion", "Cow", "Elephant"];
const NADI = ["Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi"];
const VARNA = ["Kshatriya", "Vaishya", "Shudra", "Brahmin", "Kshatriya", "Vaishya", "Shudra", "Brahmin", "Kshatriya", "Vaishya", "Shudra", "Brahmin"];
const TATVA = { Fire: "Agni (fire)", Earth: "Prithvi (earth)", Air: "Vayu (air)", Water: "Jala (water)" } as Record<string, string>;
function vashya(sign: number, deg: number) {
  if (sign === 8) return deg < 15 ? "Manava" : "Chatushpada";
  if (sign === 9) return deg < 15 ? "Chatushpada" : "Jalachara";
  return ["Chatushpada", "Chatushpada", "Manava", "Jalachara", "Vanachara", "Manava", "Manava", "Keeta", "", "", "Manava", "Jalachara"][sign];
}

function planetRows(c: ReportCtx["chart"]) {
  return VEDIC_PLANETS.map((id) => {
    const p = planet(c, id);
    return [PN(id), SIGNS[p.sign], formatLonDMS(degInSign(p.lon)), `${NAKSHATRAS[p.nakshatra]} ${p.pada}`, c.timeKnown ? c.signHouseOf[id] : "–", p.dignity || "–", p.retro ? "R" : ""];
  });
}
const PLANET_HEAD = ["Planet", "Sign", "Degree", "Nakshatra / pada", "House", "State", "Retro"];

function baladi(lon: number) {
  const odd = signOf(lon) % 2 === 0;
  const idx = Math.min(4, Math.floor(degInSign(lon) / 6));
  return ["Bala (infant)", "Kumara (youth)", "Yuva (prime)", "Vriddha (aged)", "Mrita (spent)"][odd ? idx : 4 - idx];
}
function jagrat(id: PlanetId, sign: number, dig: string) {
  if (dig === "Exalted" || dig === "Own sign" || dig === "Moolatrikona") return "Jagrat (awake)";
  const r = relation(id, SIGN_LORDS[sign]);
  return r === "enemy" || dig === "Debilitated" ? "Sushupti (asleep)" : "Swapna (dreaming)";
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pair = (title: string, sub: string, asc: number, bodies: ChartSpec["bodies"]): ChartSpec[] => [
  { title: `${title}, North Indian`, sub, asc, bodies, first: "Lagna", style: "north" },
  { title: `${title}, South Indian`, asc, bodies, first: "Lagna", style: "south" },
];

export function buildNatalSections(x: ReportCtx, tier: TierId): Section[] {
  const { chart: c, now, birth } = x;
  const tz = birth.tzMode === "zone" ? birth.tz : undefined;
  const asc = c.timeKnown ? signOf(c.ascendant) : planet(c, "Mo").sign;
  const lagnaLord = SIGN_LORDS[asc];
  const vim = vimshottari(c);
  const cur = currentDasha(vim.periods, now);
  const ab = ashtakavarga(c);
  const ss = sadeSati(c, now);
  const ds = doshas(c, ss);
  const hp = housePredictions(c, asc);
  const age = Math.floor((now.getTime() - c.date.getTime()) / YR);
  const guess: Block[] = c.timeKnown ? [] : [{ k: "note", text: "Your birth time is unknown, so the Moon sign is used as the first house. House-based readings are broad; use them as a general guide." }];
  const hOf = (id: PlanetId) => houseFrom(asc, planet(c, id).sign);
  const occ = (h: number) => VEDIC_PLANETS.filter((id) => houseFrom(asc, planet(c, id).sign) === h);
  const sb = partialShadbala(c);
  const bb = bhavaBala(c);
  const out: Section[] = [];
  const sec = (title: string, ...pages: ReportPage[]) => { const s = out.find((q) => q.title === title); if (s) s.pages.push(...pages); else out.push({ title, pages }); };
  const P = (title: string, kicker: string | undefined, ...blocks: Block[]): ReportPage => ({ title, kicker, blocks });
  const tagRows = (items: { tag: string; text: string }[]): Block => ({ k: "tags", items });
  let pan: ReturnType<typeof computePanchang> | null = null;
  try { pan = computePanchang(c.date, c.lat, c.lon, birth.tzMode === "zone" ? birth.tz : "UTC"); } catch { pan = null; }
  const moon = planet(c, "Mo");
  const moonH = houseFrom(asc, moon.sign);

  /* ───── Introduction (common) ───── */
  sec("Introduction",
    P("Birth details", "The data behind this report", { k: "kv", rows: [
      ["Name", birth.name || "Guest"],
      ["Date of birth", `${fd(c.date, tz)}`],
      ["Time of birth", birth.timeUnknown ? "Not known" : birth.time],
      ["Place of birth", birth.place],
      ["Latitude and longitude", `${c.lat.toFixed(3)}°, ${c.lon.toFixed(3)}°`],
      ["Time zone", birth.tzMode === "zone" ? birth.tz : `UTC offset ${(birth.offsetMinutes ?? 0) / 60} h`],
      ["Zodiac and houses", "Sidereal, Lahiri ayanamsa, whole-sign houses, mean nodes"],
      ["Weekday", pan?.vara ?? "–"],
      ["Tithi at birth", pan ? `${pan.tithi.paksha} ${pan.tithi.name}` : "–"],
      ["Birth nakshatra", `${NAKSHATRAS[moon.nakshatra]}, pada ${moon.pada}`],
    ] }, ...guess, { k: "p", text: "Every figure in this report is calculated from the details above. If any of them is wrong, especially the birth time or place, the charts and periods will change, so please check them before you rely on the report.", small: true }),
    P("About this report", "Introduction and method", { k: "p", text: "This is your natal chart report in the Vedic (Jyotish) tradition. It reads the sky at the moment and place of your birth: where each planet stood, in which sign and house, and how the planetary periods unfold through your life." },
      { k: "h", text: "How the chart is calculated" },
      { k: "list", items: ["Positions are sidereal, using the Lahiri ayanamsa, and houses are whole signs from the Lagna (rising sign).", "Rahu and Ketu are the mean lunar nodes.", "The Vimshottari Dasha system (120-year cycle from the Moon's nakshatra) is used for periods.", "Divisional charts (vargas) are drawn by the standard Parashari rules."] },
      { k: "h", text: "How to read it" },
      { k: "list", items: ["Charts come first, then the tables of positions and strengths, then the readings.", "A reading describes tendencies. It is not a fixed fate, and your choices matter.", `This is the ${tier === 1 ? "Basic" : tier === 2 ? "Intermediate" : "Advanced"} edition.${tier === 3 ? " Where a combination is described in a classical text, the text is named. Chapters and verses are not quoted." : ""}`] },
      { k: "note", text: "Guidance, not a guarantee. This report is made by software from your birth details and is not a replacement for medical, legal or financial advice." }),
  );

  /* ───── Charts ───── */
  const nav = vargaBodies(c, 9), mc = moonChartBodies(c);
  sec("Your Charts",
    P("Your chart at a glance", "Natal snapshot", ...guess, { k: "kv", rows: [
      ["Lagna (ascendant)", c.timeKnown ? `${SIGNS[asc]} · ${formatLonDMS(degInSign(c.ascendant))}` : "Unknown (Moon sign used)"],
      ["Lagna lord", `${PN(lagnaLord)} in ${SIGNS[planet(c, lagnaLord).sign]}, house ${hOf(lagnaLord)}`],
      ["Moon sign (Rashi)", SIGNS[moon.sign]],
      ["Birth nakshatra", `${NAKSHATRAS[moon.nakshatra]}, pada ${moon.pada}`],
      ["Sun sign (sidereal)", SIGNS[planet(c, "Su").sign]],
      ["Birth Mahadasha", `${PN(vim.balance.lord)} (balance ${vim.balance.years.toFixed(1)} years at birth)`],
      ["Running now", cur.md ? `${PN(cur.md.lord)} / ${cur.ad ? PN(cur.ad.lord) : "–"}, age ${age}` : "–"],
    ] }, { k: "table", head: PLANET_HEAD, rows: planetRows(c), small: true }),
    P("Lagna chart (D-1, Rasi)", "The whole life", { k: "charts", items: pair("Rasi D-1", "Signs fixed, house 1 is the Lagna", asc, d1Bodies(c)) },
      { k: "p", text: "The Rasi chart is the main map of your life: body, mind, family, work and fortune. Each box is a house, and the planets inside show where each energy is placed." , small: true }),
    P("Navamsha chart (D-9)", "Spouse, dharma and inner promise", { k: "charts", items: pair("Navamsha D-9", "The ninth-part chart", nav.asc, nav.bodies) },
      { k: "table", head: ["Planet", "Navamsha sign", "Rasi sign", "Same sign (Vargottama)"], small: true, rows: VEDIC_PLANETS.map((id) => [PN(id), SIGNS[nav.signs[id]], SIGNS[planet(c, id).sign], nav.signs[id] === planet(c, id).sign ? "Yes" : "–"]) },
      { k: "p", text: "The Navamsha shows the deeper strength of each planet and is read closely for marriage. A planet that holds the same sign in both charts (Vargottama) tends to be reliable.", small: true }),
    P("Moon chart (Chandra Lagna)", "The mind and emotions", { k: "charts", items: pair("Moon chart", "Moon's sign as the first house", mc.asc, mc.bodies) },
      { k: "table", head: ["Planet", "Sign", "House from Moon"], small: true, rows: VEDIC_PLANETS.map((id) => [PN(id), SIGNS[planet(c, id).sign], houseFrom(moon.sign, planet(c, id).sign)]) }),
  );

  /* Varga pages (Intermediate and up) */
  const vigRows = (div: number) => {
    const b = vargaBodies(c, div);
    return { b, rows: VEDIC_PLANETS.map((id) => { const s = b.signs[id]; return [PN(id), SIGNS[s], dignityOf(id, s * 30 + 15) || "–"]; }) };
  };
  if (tier >= 2) {
    for (let i = 0; i < VARGAS.length; i += 8) {
      const grp = VARGAS.slice(i, i + 8).map((v) => ({ v, b: vargaBodies(c, v.division) }));
      sec("Your Charts", P(`All 16 divisional charts (${i / 8 + 1} of 2)`, "Shodashvarga", { k: "charts", items: grp.map((p) => ({ title: `${p.v.id} ${p.v.name}`, sub: p.v.theme, asc: p.b.asc, bodies: p.b.bodies, first: "Lagna" })) },
        { k: "table", head: ["Sign of", ...grp.map((p) => p.v.id)], small: true, align: ["l", ...Array(grp.length).fill("c")] as ("l" | "c")[], rows: [["Lagna", ...grp.map((p) => SIGNS[p.b.asc].slice(0, 3))], ...VEDIC_PLANETS.map((id) => [PN(id), ...grp.map((p) => SIGNS[p.b.signs[id]].slice(0, 3))])] }));
    }
  }
  const KEYV: { id: string; div: number; area: string; key: PlanetId[] }[] = [
    { id: "D-2", div: 2, area: "wealth and savings", key: ["Ju", "Ve"] }, { id: "D-3", div: 3, area: "siblings, courage and effort", key: ["Ma"] },
    { id: "D-4", div: 4, area: "home, property and fixed assets", key: ["Ma", "Mo"] }, { id: "D-7", div: 7, area: "children and creativity", key: ["Ju"] },
    { id: "D-9", div: 9, area: "marriage and inner strength", key: ["Ve", "Ju"] }, { id: "D-10", div: 10, area: "career and public life", key: ["Su", "Sa"] },
    { id: "D-12", div: 12, area: "parents and family roots", key: ["Su", "Mo"] }, { id: "D-24", div: 24, area: "education and learning", key: ["Me", "Ju"] },
    { id: "D-30", div: 30, area: "health and resilience", key: ["Sa", "Ma"] },
  ];
  const vText = (k: (typeof KEYV)[number], full: boolean) => {
    const { b } = vigRows(k.div);
    const strong = VEDIC_PLANETS.filter((id) => ["Exalted", "Own sign", "Moolatrikona"].includes(dignityOf(id, b.signs[id] * 30 + 15) || ""));
    const weak = VEDIC_PLANETS.filter((id) => dignityOf(id, b.signs[id] * 30 + 15) === "Debilitated");
    const keyStrong = k.key.filter((id) => strong.includes(id)), keyWeak = k.key.filter((id) => weak.includes(id));
    const verdict = keyStrong.length ? `This is a strong area for you: expect good support in ${k.area}.` : keyWeak.length ? `This area needs care and steady effort: ${k.area} improve with patience.` : `Results in ${k.area} are balanced, improving with consistent effort.`;
    const lagnaFlavour = `The tone here is ${SIGN_TRAIT[b.asc]}.`;
    const same = VEDIC_PLANETS.filter((id) => b.signs[id] === planet(c, id).sign);
    const extra = full ? ` ${strong.length ? `Planets strongly placed in this chart: ${strong.map(PN).join(", ")}.` : "No planet is in its own or exalted sign here."}${weak.length ? ` Planets weakly placed: ${weak.map(PN).join(", ")}.` : ""}${same.length ? ` Planets repeating their Rasi sign (Vargottama): ${same.map(PN).join(", ")}.` : ""}` : "";
    return `${verdict} ${lagnaFlavour}${extra}`;
  };
  if (tier >= 2) {
    for (let i = 0; i < KEYV.length; i += 3) {
      sec("Your Charts", P(`Divisional chart readings (${i / 3 + 1} of 3)`, "What the key vargas say", tagRows(KEYV.slice(i, i + 3).map((k) => ({ tag: `${k.id} · ${VARGAS.find((v) => v.division === k.div)?.name ?? ""} · ${cap(k.area)}`, text: vText(k, false) }))),
        { k: "note", text: "Only the main divisional charts are read here. The tone of each chart reflects its rising sign, and the verdict reflects how well its key planets are placed." }));
    }
  }
  if (tier >= 3) {
    VARGAS.forEach((v) => {
      const { b, rows } = vigRows(v.division);
      const k = KEYV.find((q) => q.div === v.division);
      sec("Divisional Charts in Depth", P(`${v.id} ${v.name}`, v.theme, { k: "charts", items: [{ title: `${v.id} ${v.name}`, sub: v.theme, asc: b.asc, bodies: b.bodies, first: "Lagna", style: "north" }] },
        { k: "table", head: ["Planet", `Sign in ${v.id}`, "State there"], rows, small: true },
        { k: "p", text: k ? vText(k, true) : `Rising sign ${SIGNS[b.asc]}: the tone here is ${SIGN_TRAIT[b.asc]}. ${v.theme}. ${rows.filter((r) => r[2] !== "–").length ? "Planets in own, exalted or weak signs: " + rows.filter((r) => r[2] !== "–").map((r) => `${r[0]} (${String(r[2]).toLowerCase()})`).join(", ") + "." : "No planet is in an own, exalted or debilitated sign here."}` , small: true }));
    });
  }

  /* ───── Planets ───── */
  const nkRows = VEDIC_PLANETS.map((id) => { const p = planet(c, id); return [PN(id), SIGNS[p.sign], PN(SIGN_LORDS[p.sign]), NAKSHATRAS[p.nakshatra], p.pada, PN(nakshatraLord(p.nakshatra))]; });
  sec("Planets and Strengths",
    P("Planetary positions and nakshatras", "Where each planet stands",
      { k: "table", head: PLANET_HEAD, rows: [["Lagna", SIGNS[asc], c.timeKnown ? formatLonDMS(degInSign(c.ascendant)) : "–", c.timeKnown ? `${NAKSHATRAS[Math.floor(c.ascendant / (360 / 27)) % 27]}` : "–", "–", "–", ""], ...planetRows(c)], small: true },
      { k: "h", text: "Nakshatra table" }, { k: "table", head: ["Planet", "Sign", "Sign lord", "Nakshatra", "Pada", "Nakshatra lord"], rows: nkRows, small: true }),
  );
  const mp = Math.floor(degInSign(moon.lon));
  const avRows: [string, string][] = [
    ["Varna", VARNA[moon.sign]], ["Vashya", vashya(moon.sign, degInSign(moon.lon))], ["Yoni", YONI[moon.nakshatra]], ["Gana", GANA[moon.nakshatra]],
    ["Nadi", NADI[moon.nakshatra % 6]], ["Tatva (element)", TATVA[SIGN_ELEMENT[moon.sign]]], ["Moon sign", SIGNS[moon.sign]], ["Sign lord", PN(SIGN_LORDS[moon.sign])],
    ["Nakshatra and pada", `${NAKSHATRAS[moon.nakshatra]}, pada ${moon.pada}`], ["Nakshatra lord", PN(nakshatraLord(moon.nakshatra))],
    ["Tithi", pan ? `${pan.tithi.paksha} ${pan.tithi.name}` : "–"], ["Yoga", pan?.yoga.name ?? "–"], ["Karana", pan?.karana.name ?? "–"], ["Weekday", pan?.vara ?? "–"],
  ];
  void mp;
  sec("Planets and Strengths", P("Avakahada Chakra", "Birth particulars from the Moon", { k: "kv", rows: avRows },
    { k: "p", text: "The Avakahada Chakra lists the classical particulars taken from the Moon's sign and nakshatra and the lunar day at birth. They are used mainly in matching charts for marriage, and they describe temperament in a general way.", small: true },
    { k: "note", text: "The Paya (metal) of the Moon is not given here." }));
  if (tier >= 2) {
    const sun = planet(c, "Su").lon;
    sec("Planets and Strengths", P("Planet states", "Dignity, age and wakefulness", { k: "table", head: ["Planet", "Dignity", "Age state", "Wakefulness", "Retro / combust", "House"], small: true,
      rows: [...SEVEN_PLANETS, "Ra", "Ke"].map((id) => { const p = planet(c, id as PlanetId); const dist = Math.abs(((p.lon - sun + 540) % 360) - 180); const lim: Partial<Record<PlanetId, number>> = { Mo: 12, Ma: 17, Me: 14, Ju: 11, Ve: 10, Sa: 15 }; const comb = lim[id as PlanetId] !== undefined && dist < lim[id as PlanetId]!; return [PN(id as PlanetId), p.dignity || "Ordinary", baladi(p.lon), jagrat(id as PlanetId, p.sign, p.dignity), [p.retro ? "Retro" : "", comb ? "Combust" : ""].filter(Boolean).join(", ") || "–", c.timeKnown ? c.signHouseOf[id as PlanetId] : "–"]; }) },
      { k: "note", text: "A planet that is awake, in its prime and in good dignity gives its results more fully. Combust and retrograde planets deliver in a quieter or more delayed way." }));
  }
  const bestP = [...sb].sort((a, b) => b.uchcha + (b.dig ?? 0) + b.naisargika - (a.uchcha + (a.dig ?? 0) + a.naisargika))[0];
  sec("Planets and Strengths", P("Shadbala and Bhava Bala summary", "Strength of planets and houses",
    { k: "bars", title: "Planetary strength (three of six Shadbala parts, higher is stronger)", labels: sb.map((s) => PN(s.id).slice(0, 3)), values: sb.map((s) => Math.round(s.uchcha + (s.dig ?? 0) + s.naisargika)), max: 180, colors: sb.map((s) => PLANET_COLOR[s.id] ?? "#5A1420"), stars: sb.map((s) => starsLinear(s.uchcha + (s.dig ?? 0) + s.naisargika, 67.5, 27)) },
    bb ? { k: "table", head: ["House", "Bhava Bala", "Rank"], small: true, rows: bb.map((r) => [ord(r.house), r.total.toFixed(1), r.rank]) } : { k: "note", text: "Bhava Bala needs an exact birth time, so it is not shown." },
    { k: "p", text: `${PN(bestP.id)} is the most strongly placed of the seven planets in this chart.${bb ? ` The ${ord([...bb].sort((a, b) => a.rank - b.rank)[0].house)} house ranks strongest among the twelve.` : ""}`, small: true },
    { k: "note", text: "Only three of the six Shadbala components are computed here (Uchcha, Dig and Naisargika). The full Shadbala in rupas and Vimshopaka Bala are not included. Stars: 1 is weakest, 2.5 is neutral, 5 is strongest." }));
  if (tier >= 2) {
    const sav = ab.sav;
    const bavAll = ab.bav as Record<string, number[]>;
    const AVG: Record<string, number> = { Su: 48, Mo: 49, Ma: 39, Me: 54, Ju: 56, Ve: 52, Sa: 39 };
    const tot = (id: PlanetId) => bavAll[id].reduce((a, b) => a + b, 0);
    const kundliFor = (id: PlanetId) => ({ title: PN(id), sub: `${tot(id)} bindus in all`, asc, values: bavAll[id], stars: bavAll[id].map((v) => starsLinear(v, 4, 1.6)), color: PLANET_COLOR[id], high: 5, low: 2 });
    const bestTags = SEVEN_PLANETS.map((id) => { const row = bavAll[id]; const best = Array.from({ length: 12 }, (_, i) => i).sort((a, b) => row[(asc + b) % 12] - row[(asc + a) % 12]).slice(0, 3); return { tag: `${PN(id)}: strongest in houses ${best.map((h) => h + 1).sort((a, b) => a - b).join(", ")}`, text: `${PN(id)} gives its best support to ${best.map((h) => HOUSE_THEMES[h].toLowerCase()).join(", ")}.` }; });
    const ST = "Stars: 1 is lowest, 2.5 is neutral, 5 is best.";
    sec("Ashtakavarga",
      P("Sarvashtakavarga", "Strength of each sign",
        { k: "bars", title: "Bindus (points) by sign from the Lagna", labels: Array.from({ length: 12 }, (_, i) => SIGNS[(asc + i) % 12].slice(0, 3)), values: Array.from({ length: 12 }, (_, i) => sav[(asc + i) % 12]), max: 40, colors: Array.from({ length: 12 }, () => "#B8860B"), stars: Array.from({ length: 12 }, (_, i) => starsLinear(sav[(asc + i) % 12], 28, 3.2)) },
        { k: "kundli", items: [{ title: "Sarvashtakavarga chart", sub: `Total ${sav.reduce((a, b) => a + b, 0)} bindus`, asc, values: sav, stars: sav.map((v) => starsLinear(v, 28, 3.2)), color: "#B8860B", high: 30, low: 24 }] },
        { k: "p", text: `Houses above about 28 bindus are supportive, and below 25 they ask for effort. Green houses are strong (30 or more) and orange ones are weak (24 or less). ${ST}`, small: true }),
      P("Bhinnashtakavarga totals", "Planet by planet", { k: "table", head: ["Planet", ...Array.from({ length: 12 }, (_, i) => SIGNS[(asc + i) % 12].slice(0, 3)), "Total"], small: true, align: ["l", ...Array(13).fill("c")] as ("l" | "c")[],
        rows: SEVEN_PLANETS.map((id) => { const row = bavAll[id]; return [PN(id), ...Array.from({ length: 12 }, (_, i) => row[(asc + i) % 12]), tot(id)]; }) },
        { k: "p", text: "Columns run from house 1 to house 12. Each planet gives its best results in signs where its own count is 4 or more (out of 8).", small: true },
        { k: "bars", title: "Total bindus of each planet", labels: SEVEN_PLANETS.map((id) => PN(id).slice(0, 3)), values: SEVEN_PLANETS.map(tot), max: 60, colors: SEVEN_PLANETS.map((id) => PLANET_COLOR[id]), stars: SEVEN_PLANETS.map((id) => starsLinear(tot(id), AVG[id], AVG[id] / 10)) },
        { k: "note", text: `Each planet's total is judged against its own usual average. ${ST}` }),
      P("Bhinnashtakavarga charts (1 of 2)", "One chart for each planet", { k: "kundli", items: SEVEN_PLANETS.slice(0, 4).map(kundliFor) },
        { k: "note", text: "Large number: bindus in that sign. Small number: sign number. Green is 5 or more, orange is 2 or less. Stars show strength for that planet in the sign." }),
      P("Bhinnashtakavarga charts (2 of 2)", "One chart for each planet", { k: "kundli", items: SEVEN_PLANETS.slice(4).map(kundliFor) },
        { k: "tags", items: bestTags }));
  }
  if (tier >= 3) {
    const kar = charaKarakas(c);
    const akId = kar[0].id;
    const pads = arudhaPadas(c);
    const KM: Record<string, string> = { Atmakaraka: "the soul, your core nature", Amatyakaraka: "career and advisers", Bhratrikaraka: "siblings and courage", Matrikaraka: "mother and home", Putrakaraka: "children and creativity", Gnatikaraka: "rivals, health and obstacles", Darakaraka: "spouse and partnerships" };
    const km = nav.signs[akId];
    sec("Planets and Strengths",
      P("Jaimini karakas", "Soul-level significators", { k: "table", head: ["Karaka", "Planet", "Degree in sign", "Signifies"], small: true, rows: kar.map((k) => [k.karaka, PN(k.id), k.deg.toFixed(2), KM[k.karaka] ?? ""]) },
        { k: "p", text: `Your Atmakaraka is ${PN(akId)}, the planet with the highest degree in its sign. It shows the lesson your soul keeps meeting: ${PLANET_NATURE[akId].toLowerCase()} Its Navamsha sign, the Karakamsha, is ${SIGNS[km]}, which gives your inner life a ${SIGN_TRAIT[km]} tone.` },
        { k: "p", text: `The Darakaraka is ${PN(kar[6].id)}: it describes the partner you are drawn to and the style of your close partnerships.`, small: true },
        { k: "note", text: "Jaimini karakas are used here with the seven-planet scheme. The classical texts are the Jaimini Sutras; no chapter is cited." }),
      P("Arudha padas", "The image the world sees", pads ? { k: "table", head: ["Pada", "House", "Sign"], small: true, rows: pads.map((p) => [p.name, ord(p.house), SIGNS[p.sign]]) } : { k: "note", text: "Arudha padas need an exact birth time." },
        { k: "p", text: pads ? `The Arudha Lagna (AL) is in ${SIGNS[pads[0].sign]}: this is how others tend to perceive you, which may differ from your real nature. The Upapada (UL, the pada of the 12th) shows the style of your marriage as it appears from outside.` : "", small: true }),
    );
    const ish = ishtaDevata(c);
    sec("Planets and Strengths", P("Ishta Devata", "Your chosen deity", { k: "kv", rows: [["Atmakaraka", PN(ish.atmakaraka)], ["Karakamsha (Navamsha sign)", SIGNS[ish.karakamsa]], ["12th from Karakamsha", SIGNS[ish.twelfth]], ["Deity indicated", ish.deities.map((d) => d.deity).join(", ")]] },
      { k: "p", text: `By the Jaimini method, the Ishta Devata is read from the 12th sign from the Karakamsha. In your chart that points to ${ish.deities.map((d) => d.deity).join(" and ")}. Regular remembrance, a short daily prayer or mantra to this deity is said to bring steadiness.` },
      { k: "note", text: "Schools name the deities of the planets a little differently. Treat this as a devotional pointer, not a rule." }));
  }

  /* ───── Yogas and Doshas ───── */
  const yogas = detectYogas(c).filter((y) => y.present && !y.name.startsWith("Kaal") && !y.name.startsWith("Mangal")), ext = extendedYogas(c).filter((y) => y.present);
  const allY = [...yogas, ...ext];
  const yogaLine = (y: { name: string; category: string }, src: boolean) => { const r = yogaRule(y.name, y.category); return { tag: y.name, text: r.text + (src && r.source ? ` Source texts: ${r.source}.` : "") }; };
  const rank = (y: { name: string }) => (/Raja|Mahapurusha|Gaja|Dhana|Lakshmi|Saraswati|Adhi|Neecha/.test(y.name) ? 0 : 1);
  const sorted = [...allY].sort((a, b) => rank(a) - rank(b));
  sec("Yogas and Doshas",
    P("Key yogas", "Special combinations in your chart", { k: "p", text: allY.length ? `${allY.length} yoga${allY.length > 1 ? "s" : ""} found in your chart. The most telling are listed here.` : "No major yoga was found. That is common: most charts carry few, and life is shaped as much by effort." }, ...(c.timeKnown ? [] : [{ k: "note", text: "Some yogas need an exact birth time and may not appear." } as Block]),
      tagRows(sorted.slice(0, 7).map((y) => yogaLine(y, false)))),
    P("Doshas and Sade Sati", "Manglik, Kaal Sarp, Sade Sati", { k: "table", head: ["Check", "Status"], small: true, rows: [
      ...ds.filter((d) => ["mangal", "kaalsarp", "kaal"].some((k) => d.key.toLowerCase().includes(k) || d.name.toLowerCase().includes("kaal") || d.name.toLowerCase().includes("mangal"))).map((d) => [d.name, d.present ? "Present" : "Not present"]),
      ["Sade Sati", ss.phase ?? "Not running now"],
    ] }, ...(ds.filter((d) => d.present && (d.key.includes("mangal") || d.name.includes("Kaal"))).map((d) => ({ k: "p", text: d.name.includes("Kaal") ? "Kaal Sarp: all planets lie on one side of the Rahu-Ketu axis. Life tends to bring intense phases and a rise that comes later, with steady effort." : "Mangal Dosha: Mars can bring intensity or friction into marriage. Patience, calm talk and a well-matched partner are the traditional answer.", small: true } as Block))),
      { k: "p", text: ss.next ? `Next Sade Sati: about ${fd(ss.next.start, tz)} to ${fd(ss.next.end, tz)}.` : "", small: true },
      { k: "note", text: "A dosha is a pointer to take care in one area, not a verdict. Many ease with time, good conduct and a supportive partner." }),
  );
  if (tier >= 2) {
    const per = tier >= 3 ? 8 : 9;
    for (let i = 0; i < Math.max(1, Math.ceil(sorted.length / per)); i++)
      sec("Yogas and Doshas", P(`Yogas in detail${sorted.length > per ? ` (${i + 1} of ${Math.ceil(sorted.length / per)})` : ""}`, "All yogas found", tagRows(sorted.slice(i * per, (i + 1) * per).map((y) => ({ ...yogaLine(y, tier >= 3), tag: `${y.name} · ${y.category}` }))),
        ...(i === 0 && tier >= 3 ? [{ k: "note", text: "Source texts are named only where the combination is described in them. Chapters and verses are not cited; an astrologer should check them against the printed texts before they are quoted." } as Block] : [])));
  }

  /* ───── Predictions ───── */
  const asp = (h: number) => {
    const j = hOf("Ju"), d = ((h - j + 12) % 12) + 1;
    return [5, 7, 9].includes(d) && j !== h ? " Good fortune and wise advice support this area." : "";
  };
  const occLines = (h: number) => occ(h).map((id) => PLANET_IN_HOUSE[id][h - 1]).join(" ");
  const pers = `${SIGN_TRAIT[asc]}`;
  sec("Predictions",
    P("Your Lagna and Moon profile", "Who you are", ...guess,
      { k: "tags", items: [
        { tag: `Rising sign: ${SIGNS[asc]}`, text: `You come across as ${pers}. ${predCore(1, hOf(lagnaLord))} ${tone(hOf(lagnaLord), planet(c, lagnaLord).dignity)}` },
        { tag: `Moon sign: ${SIGNS[moon.sign]}`, text: `Inside, you are ${SIGN_TRAIT[moon.sign]}. ${PLANET_IN_HOUSE.Mo[moonH - 1]}` },
        { tag: `Sun sign: ${SIGNS[planet(c, "Su").sign]}`, text: `Your core drive is ${SIGN_TRAIT[planet(c, "Su").sign]}. ${PLANET_IN_HOUSE.Su[hOf("Su") - 1]}` },
        { tag: `Born in ${PN(vim.balance.lord)} Mahadasha`, text: `Your early years carried this tone. ${MD_NATURE[vim.balance.lord]}` },
      ] }),
    P("Life predictions (1 of 2)", "Personality, career, wealth", ...guess, tagRows([
      { tag: "Personality", text: `${pers.charAt(0).toUpperCase() + pers.slice(1)}. ${hp[0].text}` },
      { tag: "Career", text: `${hp[9].text} ${occLines(10)}` },
      { tag: "Wealth", text: `${hp[1].text} ${hp[10].text}` },
    ])),
    P("Life predictions (2 of 2)", "Marriage and health", tagRows([
      { tag: "Marriage", text: `${hp[6].text} ${PLANET_IN_HOUSE.Ve[hOf("Ve") - 1]}` },
      { tag: "Health", text: `${hp[5].text} ${hp[0].text.split(". ")[0]}.${asp(1)} Keep regular routines, and consult a doctor for any concern.` },
      { tag: "Home and family", text: `${hp[3].text}` },
    ]), { k: "note", text: "Guidance for reflection, not a guarantee." }),
  );
  if (tier >= 2) {
    for (let i = 0; i < 12; i += 3)
      sec("Predictions", P(`House by house (${i / 3 + 1} of 4)`, "The twelve departments of life", tagRows([0, 1, 2].map((j) => { const h = i + j + 1; return { tag: `${ord(h)} house · ${HOUSE_THEMES[h - 1]}`, text: `${hp[h - 1].text}${asp(h)} ${occLines(h)}`.trim() }; }))));
    const pl: PlanetId[] = VEDIC_PLANETS as PlanetId[];
    for (let i = 0; i < 9; i += 3)
      sec("Predictions", P(`Planets in houses (${i / 3 + 1} of 3)`, "What each planet brings where it sits", tagRows(pl.slice(i, i + 3).map((id) => { const h = hOf(id), p = planet(c, id); return { tag: `${PN(id)} in the ${ord(h)} house (${SIGNS[p.sign]})`, text: `${PLANET_IN_HOUSE[id][h - 1]} ${DIGNITY_LINE[p.dignity] ?? ""}`.trim() }; }))));
    for (let i = 0; i < 9; i += 3)
      sec("Predictions", P(`Planets in signs (${i / 3 + 1} of 3)`, "How each planet expresses itself", tagRows(pl.slice(i, i + 3).map((id) => { const p = planet(c, id), lord = SIGN_LORDS[p.sign]; return { tag: `${PN(id)} in ${SIGNS[p.sign]}, ${NAKSHATRAS[p.nakshatra]} pada ${p.pada}`, text: `${PLANET_AREA[id]} work in a ${SIGN_TRAIT[p.sign]} way. ${DIGNITY_LINE[p.dignity] ?? ""} ${p.retro ? "It is retrograde, so results turn inward and often come after a second look. " : ""}${id !== lord ? `The sign is ruled by ${PN(lord)}, which links this to ${FLAV[hOf(lord)]}.` : ""}`.replace(/\s+/g, " ").trim() }; }))));
  }
  if (tier >= 3) {
    for (let i = 0; i < 12; i += 3)
      sec("House Lords in Depth", P(`Deep house-lord analysis (${i / 3 + 1} of 4)`, "Where each house's energy goes", tagRows([0, 1, 2].map((j) => {
        const h = i + j + 1, s = (asc + h - 1) % 12, lord = SIGN_LORDS[s], p = planet(c, lord), wh = hOf(lord);
        const with_ = VEDIC_PLANETS.filter((q) => q !== lord && planet(c, q).sign === p.sign).map(PN);
        const rel = relation(lord, SIGN_LORDS[p.sign]);
        return { tag: `${ord(h)} house (${SIGNS[s]}) · lord ${PN(lord)}`, text: [
          `${PN(lord)}, lord of the ${ord(h)} house, sits in the ${ord(wh)} house in ${SIGNS[p.sign]}${p.dignity ? ` (${p.dignity.toLowerCase()})` : ""}${p.retro ? ", retrograde" : ""}.`,
          predCore(h, wh), tone(wh, p.dignity),
          with_.length ? `It is joined by ${with_.join(" and ")}, so the results blend with their themes.` : "It sits alone in its sign.",
          rel === "friend" || rel === "same" ? "It stands in a friendly sign, which helps delivery." : rel === "enemy" ? "It stands in an unfriendly sign, which slows delivery." : "",
          occ(h).length ? `Planets in the house itself: ${occ(h).map(PN).join(", ")}.` : "No planet sits in the house itself, so its lord carries the results.",
          asp(h).trim(),
        ].filter(Boolean).join(" ") };
      }))));
    const win = (houses: number[], karakas: PlanetId[]) => {
      const rows: (string | number)[][] = [];
      const to = new Date(now.getTime() + 30 * YR);
      for (const md of vim.periods) {
        if (md.end < now || md.start > to) continue;
        for (const ad of md.sub ?? []) {
          if (ad.end < now || ad.start > to) continue;
          const owns = houses.filter((h) => SIGN_LORDS[(asc + h - 1) % 12] === ad.lord), sits = houses.includes(hOf(ad.lord));
          const ownsMd = houses.filter((h) => SIGN_LORDS[(asc + h - 1) % 12] === md.lord);
          const score = owns.length * 2 + (sits ? 1 : 0) + (karakas.includes(ad.lord) ? 1 : 0) + (ownsMd.length ? 1 : 0);
          if (score >= 3 || (owns.length && ownsMd.length)) rows.push([`${PN(md.lord)} / ${PN(ad.lord)}`, fd(ad.start, tz), fd(ad.end, tz), [owns.length ? `rules the ${owns.map(ord).join(" and ")}` : "", sits ? `sits in the ${ord(hOf(ad.lord))}` : "", karakas.includes(ad.lord) ? "natural significator" : ""].filter(Boolean).join("; ")]);
        }
      }
      return rows.slice(0, 22);
    };
    LIFE_AREAS.forEach((a) => {
      const rowsH = a.houses.map((h) => { const s = (asc + h - 1) % 12, lord = SIGN_LORDS[s], p = planet(c, lord); return [ord(h), SIGNS[s], PN(lord), `${ord(hOf(lord))} house`, p.dignity || "Ordinary", occ(h).map(PN).join(", ") || "–"]; });
      const good = a.houses.filter((h) => { const lord = SIGN_LORDS[(asc + h - 1) % 12]; return [1, 4, 5, 7, 9, 10, 11].includes(hOf(lord)) || ["Exalted", "Own sign", "Moolatrikona"].includes(planet(c, lord).dignity); }).length;
      const verdict = good >= Math.ceil(a.houses.length * 0.75) ? "strongly supported" : good >= 2 ? "moderately supported, with some effort needed" : "a place for steady effort and patience";
      sec("Life-Area Chapters",
        P(a.title, "Chapter · the chart", ...guess, { k: "p", text: `This area is read from the ${a.houses.map(ord).join(", ")} houses and the planets ${a.karakas.map(PN).join(" and ")}. In your chart it is ${verdict}.` },
          { k: "table", head: ["House", "Sign", "Lord", "Lord sits in", "Lord's state", "Planets in house"], small: true, rows: rowsH },
          tagRows(a.houses.slice(0, 3).map((h) => ({ tag: `${ord(h)} house: ${HOUSE_THEMES[h - 1]}`, text: `${hp[h - 1].text}${asp(h)} ${occLines(h)}`.trim() }))),
          { k: "table", head: ["Significator", "Sign", "House", "State"], small: true, rows: a.karakas.map((k) => { const p = planet(c, k); return [PN(k), SIGNS[p.sign], hOf(k), p.dignity || "Ordinary"]; }) }),
        P(`${a.title}: timing and guidance`, "Chapter · windows and advice", { k: "p", text: "These Antardasha windows over the next 30 years are the ones where a planet tied to this area is active. Results are strongest in the periods listed first in each decade." },
          { k: "table", head: ["Mahadasha / Antardasha", "From", "To", "Why it matters"], small: true, rows: win(a.houses, a.karakas).length ? win(a.houses, a.karakas) : [["No clear window", "", "", "Steady effort matters more than timing here"]] },
          { k: "h", text: "Guidance" }, { k: "list", items: a.guidance }, { k: "note", text: "Guidance for reflection, not a guarantee." }));
    });
  }

  /* ───── Dashas and Transits ───── */
  const ageAt = (d: Date) => Math.max(0, Math.round((d.getTime() - c.date.getTime()) / YR));
  sec("Periods and Transits",
    P("Vimshottari Mahadasha timeline", "The planetary periods of life", { k: "table", head: ["Mahadasha", "From", "To", "Age at start", "Note"], rows: vim.periods.map((p) => [PN(p.lord), fd(p.start, tz), fd(p.end, tz), ageAt(p.start), cur.md?.lord === p.lord && cur.md.start === p.start ? "Running now" : ""]), small: true },
      { k: "p", text: `You were born in ${PN(vim.balance.lord)} Mahadasha with ${vim.balance.years.toFixed(1)} years remaining. Each period colours life with the themes of its planet.`, small: true }),
  );
  if (cur.md) {
    const nextAd = cur.md.sub?.find((a) => a.start >= (cur.ad?.end ?? now));
    sec("Periods and Transits", P("Your running period", "Outlook for now", { k: "tags", items: [
      { tag: `${PN(cur.md.lord)} Mahadasha, until ${cur.md.end.getUTCFullYear()}`, text: tier === 1 ? periodPrediction(c, asc, cur.md.lord) : `${MD_NATURE[cur.md.lord]} ${periodPrediction(c, asc, cur.md.lord)}` },
      ...(cur.ad ? [{ tag: `${PN(cur.ad.lord)} Antardasha, until ${fd(cur.ad.end, tz)}`, text: periodPrediction(c, asc, cur.ad.lord) }] : []),
      ...(nextAd ? [{ tag: `Next: ${PN(nextAd.lord)} Antardasha from ${fd(nextAd.start, tz)}`, text: periodPrediction(c, asc, nextAd.lord) }] : []),
    ] }, { k: "note", text: "Guidance for reflection, not a guarantee." }));
  }
  const adLine = (md: DashaPeriod, ad: DashaPeriod) => {
    const r = relation(md.lord, ad.lord);
    const own = Array.from({ length: 12 }, (_, i) => i + 1).find((h) => SIGN_LORDS[(asc + h - 1) % 12] === ad.lord);
    const rel = r === "same" ? REL_LINE.friend : REL_LINE[r];
    return `${rel} ${own ? predCore(own, hOf(ad.lord)) : `${SUBJ[hOf(ad.lord) - 1]} come into focus.`}`;
  };
  const adPage = (md: DashaPeriod, n?: string) => P(`${PN(md.lord)} Mahadasha: the Antardashas${n ?? ""}`, `${md.start.getUTCFullYear()} to ${md.end.getUTCFullYear()}`, { k: "p", text: `${MD_NATURE[md.lord]}`, small: true },
    tagRows((md.sub ?? []).map((ad) => ({ tag: `${PN(md.lord)} / ${PN(ad.lord)} · ${fd(ad.start, tz)} to ${fd(ad.end, tz)}`, text: adLine(md, ad) }))));
  const mdIdx = cur.md ? vim.periods.findIndex((p) => p.start === cur.md!.start) : -1;
  if (tier >= 2) {
    const nine = vim.periods.slice(0, 9);
    for (let i = 0; i < nine.length; i += 3)
      sec("Periods and Transits", P(`Mahadasha predictions (${i / 3 + 1} of ${Math.ceil(nine.length / 3)})`, "Phases of life", tagRows(nine.slice(i, i + 3).map((md) => ({ tag: `${PN(md.lord)} · ${md.start.getUTCFullYear()} to ${md.end.getUTCFullYear()} · age ${ageAt(md.start)} to ${ageAt(md.end)}${cur.md?.start === md.start ? " (running now)" : ""}`, text: `${MD_NATURE[md.lord]} ${periodPrediction(c, asc, md.lord)}` })))));
    const two = mdIdx >= 0 ? vim.periods.slice(mdIdx, mdIdx + 2) : vim.periods.slice(2, 4);
    two.forEach((md) => sec("Periods and Transits", adPage(md)));
    const allAd = vim.periods.flatMap((md) => (md.sub ?? []).map((ad) => [`${PN(md.lord)} / ${PN(ad.lord)}`, fd(ad.start, tz), fd(ad.end, tz), ageAt(ad.start)]));
    sec("Periods and Transits", ...tablePages("Antardasha timeline, birth to 120 years", ["Mahadasha / Antardasha", "From", "To", "Age at start"], allAd, 30, { kicker: "All sub-periods", small: true, intro: "Every Antardasha of the 120-year Vimshottari cycle." }));
    const rows: (string | number)[][] = [];
    const to5 = new Date(now.getTime() + 5 * YR);
    for (const md of vim.periods) for (const ad of md.sub ?? []) for (const pd of ad.sub ?? []) if (pd.end > now && pd.start < to5) rows.push([`${PN(md.lord)} / ${PN(ad.lord)} / ${PN(pd.lord)}`, fd(pd.start, tz), fd(pd.end, tz)]);
    sec("Periods and Transits", ...tablePages("Pratyantardasha for the next 5 years", ["Mahadasha / Antardasha / Pratyantar", "From", "To"], rows, 32, { kicker: "Micro-periods", small: true }));
    const g = gochara(c, now);
    sec("Periods and Transits", P("Major transits now", `Gochara on ${fd(now, tz)}`, { k: "table", head: ["Planet", "Now in", "From Moon", "From Lagna", "Result", "Own bindus"], small: true,
      rows: g.rows.map((r) => [PN(r.id), `${SIGNS[r.sign]}${r.retro ? " (R)" : ""}`, ord(r.fromMoon), r.fromLagna ? ord(r.fromLagna) : "–", r.good ? (r.vedhaBy.length ? "Good, partly blocked" : "Good") : "Ordinary or testing", r.bav ?? "–"]) },
      { k: "h", text: "Saturn: Sade Sati" }, { k: "p", text: ss.phase ?? `Not running now. Saturn is in the ${ord(ss.house)} sign from your Moon.` },
      ...(ss.next ? [{ k: "p", text: `Next Sade Sati: about ${fd(ss.next.start, tz)} to ${fd(ss.next.end, tz)}.`, small: true } as Block] : [])));
  }
  if (tier >= 3) {
    const start = mdIdx >= 0 ? mdIdx + 2 : 4;
    vim.periods.slice(start, start + 4).forEach((md) => sec("Periods and Transits", adPage(md)));
    const span = (id: PlanetId, node?: boolean) => {
      const spans: { sign: number; from: Date; to: Date }[] = [];
      let last = -1;
      const end = now.getTime() + 5 * YR;
      for (let t = now.getTime(); t <= end; t += 7 * 86400000) {
        const lon = bodyLongitude(id, new Date(t), c.settings);
        const s = signOf(node ? lon : lon);
        if (s !== last) { if (spans.length) spans[spans.length - 1].to = new Date(t); spans.push({ sign: s, from: new Date(t), to: new Date(end) }); last = s; }
      }
      spans[0].from = now;
      return spans;
    };
    const MODE: Record<string, string> = { Sa: "A phase of discipline, duty and slow, lasting work.", Ju: "A phase of growth, support and good counsel.", Ra: "A phase of restless ambition and unusual turns.", Ke: "A phase of detachment, inner search and letting go." };
    const m = moon.sign;
    const tpage = (id: PlanetId, title: string, node?: boolean) => {
      const sp = span(id, node);
      const rows = sp.map((s) => [SIGNS[s.sign], fd(s.from, tz), fd(s.to, tz), ord(houseFrom(m, s.sign)), ord(houseFrom(asc, s.sign))]);
      const note = (GOCHARA_GOOD[id] ?? []);
      return P(title, "Transits for the next five years", { k: "table", head: ["Sign", "From", "To", "House from Moon", "House from Lagna"], small: true, rows },
        tagRows(sp.map((s) => { const hm = houseFrom(m, s.sign), hl = houseFrom(asc, s.sign); return { tag: `${SIGNS[s.sign]}: ${fd(s.from, tz)} to ${fd(s.to, tz)}`, text: `${MODE[id]} ${(s.to.getTime() - s.from.getTime()) < 150 * 86400000 ? "This is a short stay, often from retrograde motion, so its effect is brief. " : ""}Attention goes to ${FLAV[hl]}. ${note.length ? (note.includes(hm) ? "Counted from the Moon, this is a supportive position." : "Counted from the Moon, this is an ordinary or testing position and rewards patience.") : ""}` }; })),
        { k: "note", text: "Transit readings are general. They work together with the dasha running at the time." });
    };
    sec("Periods and Transits", tpage("Sa", "Saturn transit, 5 years"), tpage("Ju", "Jupiter transit, 5 years"),
      P("Rahu and Ketu transit, 5 years", "The lunar nodes", { k: "table", head: ["Rahu in", "From", "To", "Ketu in", "Rahu from Moon", "Rahu from Lagna"], small: true, rows: span("Ra").map((s) => [SIGNS[s.sign], fd(s.from, tz), fd(s.to, tz), SIGNS[(s.sign + 6) % 12], ord(houseFrom(m, s.sign)), ord(houseFrom(asc, s.sign))]) },
        tagRows(span("Ra").map((s) => ({ tag: `Rahu in ${SIGNS[s.sign]}, Ketu in ${SIGNS[(s.sign + 6) % 12]}`, text: `${MODE.Ra} Ambition and change gather around ${FLAV[houseFrom(asc, s.sign)]}. ${MODE.Ke} It touches ${FLAV[houseFrom(asc, (s.sign + 6) % 12)]}.` }))),
        { k: "note", text: "The nodes always move backward and sit opposite each other." }));
  }

  /* ───── Remedies ───── */
  const prio = [...new Set<PlanetId>([lagnaLord, cur.md?.lord ?? "Su", cur.ad?.lord ?? "Mo", "Mo"])];
  if (tier >= 2) {
    sec("Remedies",
      P("Gemstone, metal and fasting", "Traditional practice", { k: "table", head: ["Planet", "Gemstone", "Metal", "Fast on", "Grains to share"], small: true, rows: VEDIC_PLANETS.map((id) => [PN(id) + (prio.includes(id) ? " *" : ""), PLANET_GEM[id].gem, PLANET_GEM[id].metal, PLANET_GEM[id].day, PLANET_GEM[id].grain]) },
        { k: "p", text: `* Priority planets for you now: ${prio.map(PN).join(", ")}.`, small: true }, { k: "note", text: GEM_NOTE }),
      P("Lifestyle remedies by house", "Simple, low cost", { k: "tags", items: HOUSE_TIPS.flatMap((t, i) => t.slice(0, 2).map((r) => ({ tag: `${ord(i + 1)} house · ${r.kind === "free" ? "Free" : "Paid"}`, text: r.text }))) }, { k: "note", text: "Free and Paid describe the remedy, not a charge by us." }),
    );
  }
  if (tier >= 3) {
    const EXTRA: Record<string, { color: string; give: string; conduct: string }> = {
      Su: { color: "Orange or gold", give: "Wheat, jaggery or copper on Sunday", conduct: "Rise at sunrise, offer water to the Sun, respect your father and elders." },
      Mo: { color: "White or cream", give: "Rice, milk or white sweets on Monday", conduct: "Keep a calm routine, care for your mother, spend time near water." },
      Ma: { color: "Red or coral", give: "Red lentils or sweets on Tuesday", conduct: "Exercise, control anger, keep promises to siblings." },
      Me: { color: "Green", give: "Green gram or books on Wednesday", conduct: "Speak truthfully, study daily, keep accounts clear." },
      Ju: { color: "Yellow", give: "Chickpeas, turmeric or books on Thursday", conduct: "Respect teachers, share knowledge, keep your word." },
      Ve: { color: "White or pastel", give: "Rice, sugar or flowers on Friday", conduct: "Honour your partner, keep home clean, support women in need." },
      Sa: { color: "Dark blue-grey or black", give: "Sesame, black gram or blankets on Saturday", conduct: "Be punctual, serve workers fairly, keep patient discipline." },
      Ra: { color: "Smoky grey", give: "Black gram or warm cloth on Saturday", conduct: "Avoid shortcuts, keep promises, spend time in quiet reflection." },
      Ke: { color: "Brown or multicolour", give: "Mixed grains or a blanket for the needy on Tuesday", conduct: "Practise detachment, meditate, care for dogs and animals." },
    };
    const order = [...prio, ...VEDIC_PLANETS.filter((p) => !prio.includes(p))] as PlanetId[];
    for (let i = 0; i < 9; i += 3)
      sec("Remedies", P(`Detailed planet remedies (${i / 3 + 1} of 3)`, i === 0 ? "Priority planets first" : "Further planets", tagRows(order.slice(i, i + 3).map((id) => ({ tag: `${PN(id)}${prio.includes(id) ? " · priority" : ""}`, text: `Mantra (Free): ${PLANET_GEM[id].mantra}, 108 times on ${PLANET_GEM[id].day}. Colour (Free): ${EXTRA[id].color}. Giving (Paid, small): ${EXTRA[id].give}. Conduct (Free): ${EXTRA[id].conduct} Deity: ${PLANET_GEM[id].deity}. Gemstone (Paid): ${PLANET_GEM[id].gem}, only after advice.` }))),
        ...(i === 6 ? [{ k: "note", text: GEM_NOTE } as Block] : [])));
  }

  /* ───── Closing ───── */
  const top = [...hp].map((h, i) => ({ h, i, bind: ab.sav[(asc + i) % 12] })).sort((a, b) => b.bind - a.bind);
  sec("Closing",
    P("Summary", "Your chart in short", { k: "tags", items: [
      { tag: "Your nature", text: `${SIGNS[asc]} rising and ${SIGNS[moon.sign]} Moon: ${SIGN_TRAIT[asc]} outside, ${SIGN_TRAIT[moon.sign]} within.` },
      { tag: "Strongest areas", text: `Life areas best supported: ${top.slice(0, 3).map((t) => HOUSE_THEMES[t.i].toLowerCase()).join(", ")}.` },
      { tag: "Areas needing effort", text: `Steady effort pays most in: ${top.slice(-2).map((t) => HOUSE_THEMES[t.i].toLowerCase()).join(" and ")}.` },
      { tag: "Running period", text: cur.md ? `${PN(cur.md.lord)} Mahadasha and ${cur.ad ? PN(cur.ad.lord) : ""} Antardasha are active now. ${periodPrediction(c, asc, cur.md.lord)}` : "–" },
      { tag: "Special combinations", text: allY.length ? `${allY.length} yoga${allY.length > 1 ? "s" : ""} found, including ${sorted.slice(0, 3).map((y) => y.name).join(", ")}.` : "No major yoga was found." },
    ] }),
    P("Notes and disclaimer", "Please read", { k: "list", items: [
      "This report is guidance for reflection. It is not a guarantee, and it is not medical, legal or financial advice.",
      "Every figure is calculated from your birth details. If the birth time or place is wrong, the report changes.",
      "Remedies marked Free cost nothing. Remedies marked Paid involve a small purchase or donation. These labels are not charges by us.",
      "Human consultation is opening soon. This report is generated by software and not written by a person.",
      "Traditions differ. Another astrologer may use other rules and reach other readings.",
      "Not included: full Shadbala, Vimshopaka Bala, Ishta and Kashta Phala, and the Paya of the Moon.",
      ...(tier >= 3 ? ["Classical text names are given only where a rule is described in them. Chapter and verse numbers are not quoted, and should be checked by a qualified astrologer before being relied on."] : []),
    ] }),
  );
  return out;
}

/** Index of the D-1 chart page, used by the free sample. */
export const SAMPLE_PAGE_TITLE = "Lagna chart (D-1, Rasi)";
