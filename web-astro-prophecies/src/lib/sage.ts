// "Sudarshan Chakra": the studio's in-house assistant. It runs entirely in the browser: no network,
// no cloud model, no cost. Questions are matched to intents and answered from the
// deterministic chart engine with classical Parashari rules, plus a guide to the software.
// It never invents rules: every statement maps to a placement, a dasha or a stated rule.

import { bodyLongitude, computeChart, planet, type ChartData, type PlanetPosition } from "@/lib/astro/engine";
import { NAKSHATRAS, PLANET_NAMES, SIGNS, SIGN_LORDS, VEDIC_PLANETS, SEVEN_PLANETS, signOf, degInSign, type PlanetId } from "@/lib/astro/constants";
import { VARGAS, ashtakavarga, charaKarakas, currentDasha, detectYogas, partialShadbala, vimshottari, type DashaPeriod } from "@/lib/astro/vedic";
import { extendedYogas } from "@/lib/astro/yogas-extra";
import { HOUSE_THEMES, PLANET_THEMES, SIGN_TRAITS } from "@/data/interp";
import { SOFTWARE_MODULES } from "@/data/software";
import { remediesForPlanets } from "@/data/remedies";

export interface SageContext {
  /** Null when no chart is open: only software help is available. */
  c: ChartData | null;
  name: string;
  fmt: (d: Date) => string;
}
export interface SageAction { label: string; tab?: string; set?: string; href?: string; cmd?: "save-layout" | "theme" }
export interface SageReply { text: string; actions?: SageAction[]; follow?: string[] }

const ord = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], DUSTHANA = [6, 8, 12], UPACHAYA = [3, 6, 10, 11];
const BENEFICS: PlanetId[] = ["Ju", "Ve", "Me", "Mo"];
const MALEFICS: PlanetId[] = ["Sa", "Ma", "Ra", "Ke", "Su"];
const SPECIAL: Partial<Record<PlanetId, number[]>> = { Ma: [4, 8], Ju: [5, 9], Sa: [3, 10], Ra: [5, 9], Ke: [5, 9] };
const aspects = (id: PlanetId, house: number) => [7, ...(SPECIAL[id] ?? [])].map((n) => ((house - 1 + n - 1) % 12) + 1);
const list = (a: string[]) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
const P = (id: PlanetId) => PLANET_NAMES[id];
const DISCLAIMER = "_Classical indications from your chart, not certainties. For big decisions, speak with an astrologer._";

/* ───────── Chart helpers ───────── */

function chartFacts(c: ChartData) {
  const moon = planet(c, "Mo");
  const lagna = c.timeKnown ? signOf(c.ascendant) : moon.sign;
  const houseOf = (p: PlanetPosition) => ((p.sign - lagna + 12) % 12) + 1;
  const signOfHouse = (h: number) => (lagna + h - 1) % 12;
  const lordOf = (h: number) => SIGN_LORDS[signOfHouse(h)];
  const housesRuled = (id: PlanetId) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((h) => lordOf(h) === id);
  const pls = VEDIC_PLANETS.map((id) => planet(c, id));
  const occupants = (h: number) => pls.filter((p) => houseOf(p) === h).map((p) => p.id);
  const aspecting = (h: number) => pls.filter((p) => aspects(p.id, houseOf(p)).includes(h)).map((p) => p.id);
  const vim = vimshottari(c);
  return { moon, lagna, houseOf, signOfHouse, lordOf, housesRuled, occupants, aspecting, vim, ref: c.timeKnown ? "Lagna" : "Moon (birth time unknown, so Chandra Lagna is used)" };
}
type Facts = ReturnType<typeof chartFacts>;

function dignityWord(p: PlanetPosition) {
  return p.dignity ? p.dignity.toLowerCase() : "";
}

function placeWord(h: number) {
  const tags: string[] = [];
  if (KENDRA.includes(h)) tags.push("a kendra (angle)");
  if (TRIKONA.includes(h)) tags.push("a trikona (trine)");
  if (DUSTHANA.includes(h)) tags.push("a dusthana (difficult house)");
  if (UPACHAYA.includes(h) && !DUSTHANA.includes(h)) tags.push("an upachaya (house of growth)");
  return tags.length ? tags.join(" and ") : "a neutral house";
}

/** Upcoming Vimshottari sub-periods whose MD or AD lord is one of `lords`. */
function timing(F: Facts, lords: PlanetId[], fmt: (d: Date) => string, max = 3) {
  const now = new Date();
  const horizon = now.getTime() + 20 * 365.25 * 86400000;
  const out: string[] = [];
  for (const md of F.vim.periods) {
    if (md.end <= now) continue;
    for (const ad of md.sub ?? []) {
      if (ad.end <= now || ad.start.getTime() > horizon) continue;
      if (lords.includes(ad.lord) || (lords.includes(md.lord) && ad.lord === md.lord)) {
        out.push(`${P(md.lord)}–${P(ad.lord)}: ${fmt(ad.start < now ? now : ad.start)} to ${fmt(ad.end)}${ad.start < now ? " (running now)" : ""}`);
        if (out.length >= max) return out;
      }
    }
  }
  return out;
}

function runningLine(F: Facts, fmt: (d: Date) => string) {
  const cur = currentDasha(F.vim.periods);
  if (!cur.md || !cur.ad) return null;
  return { md: cur.md, ad: cur.ad, pd: cur.pd, text: `${P(cur.md.lord)} Mahadasha, ${P(cur.ad.lord)} Antardasha (until ${fmt(cur.ad.end)})` };
}

/** Classical reading of one house: lord placement, dignity, occupants, aspects, SAV and timing. */
function readHouse(c: ChartData, F: Facts, h: number, fmt: (d: Date) => string, label?: string, karakas: PlanetId[] = []): SageReply {
  const sign = F.signOfHouse(h);
  const lord = F.lordOf(h);
  const lp = planet(c, lord);
  const lh = F.houseOf(lp);
  const occ = F.occupants(h);
  const asp = F.aspecting(h).filter((id) => !occ.includes(id));
  const { sav } = ashtakavarga(c);
  const bindus = sav[sign];
  let score = 0;
  const pts: string[] = [];

  let lordNote = `Its lord **${P(lord)}** sits in your ${ord(lh)} house, ${placeWord(lh)}`;
  if (KENDRA.includes(lh) || TRIKONA.includes(lh)) { score += 1; lordNote += " — a supportive placement."; }
  else if (DUSTHANA.includes(lh)) {
    if (DUSTHANA.includes(h)) { score += 0.5; lordNote += " — a dusthana lord in a dusthana, which the texts call Viparita (troubles cancelling troubles)."; }
    else { score -= 1; lordNote += " — this asks for patience; results come through effort and setbacks."; }
  } else lordNote += ".";
  pts.push(lordNote);
  const dig = dignityWord(lp);
  if (dig) {
    const good = lp.dignity !== "Debilitated";
    score += good ? 1 : -1;
    pts.push(`${P(lord)} is **${dig}** in ${SIGNS[lp.sign]} — ${good ? "a strong lord delivers the house's matters well." : "a weak lord; the house's matters need conscious care."}`);
  }
  if (lp.retro && lord !== "Ra" && lord !== "Ke") pts.push(`${P(lord)} is retrograde: results often come after a review or a second attempt.`);
  if (occ.length) {
    const b = occ.filter((id) => BENEFICS.includes(id)), m = occ.filter((id) => MALEFICS.includes(id));
    score += b.length * 0.75 - m.length * 0.5 * (UPACHAYA.includes(h) ? -1 : 1);
    pts.push(`In the house: ${list(occ.map(P))}.${b.length ? ` ${list(b.map(P))} ${b.length > 1 ? "are" : "is a"} natural benefic${b.length > 1 ? "s" : ""}.` : ""}${m.length ? ` ${list(m.map(P))} ${UPACHAYA.includes(h) ? "is a malefic in a house of growth, which classically helps" : "adds pressure here"}.` : ""}`);
  } else pts.push("No planet occupies this house, so its lord and aspects decide most of the result.");
  if (asp.length) {
    const b = asp.filter((id) => BENEFICS.includes(id)), m = asp.filter((id) => MALEFICS.includes(id));
    score += b.length * 0.5 - m.length * 0.25;
    pts.push(`Aspected by ${list(asp.map(P))}${b.includes("Ju") ? " — Jupiter's aspect is classically protective" : ""}.`);
  }
  {
    const tag = bindus >= 30 ? "strong" : bindus >= 28 ? "above average" : bindus >= 25 ? "average" : "below average";
    score += bindus >= 28 ? 0.75 : bindus < 25 ? -0.75 : 0;
    pts.push(`Sarvashtakavarga: **${bindus} bindus** in ${SIGNS[sign]} (${tag}; 28 is the classical average).`);
  }
  karakas.forEach((k) => {
    const kp = planet(c, k);
    const kh = F.houseOf(kp);
    pts.push(`Significator ${P(k)}: ${ord(kh)} house in ${SIGNS[kp.sign]}${kp.dignity ? `, ${kp.dignity.toLowerCase()}` : ""}${DUSTHANA.includes(kh) ? " (in a dusthana, so it works harder)" : ""}.`);
    if (kp.dignity === "Debilitated") score -= 0.5;
    else if (kp.dignity) score += 0.5;
  });

  const verdict = score >= 2.5 ? "Overall this area is **well supported** in your chart." : score >= 0.75 ? "Overall the picture is **mixed but workable** — strengths to lean on, with some effort needed." : "Overall this area **asks for patience and steady effort**; the remedies below can help.";
  const links = Array.from(new Set<PlanetId>([lord, ...occ, ...karakas]));
  const when = timing(F, links, fmt);
  const run = runningLine(F, fmt);
  const active = run && (links.includes(run.md.lord) || links.includes(run.ad.lord));
  const title = label ? `**${label}** — your ${ord(h)} house (${SIGNS[sign]})` : `**Your ${ord(h)} house** in ${SIGNS[sign]}`;
  const text = [
    `${title}, counted from the ${F.ref}. Themes: ${HOUSE_THEMES[h - 1].toLowerCase()}.`,
    ...pts.map((p) => `• ${p}`),
    verdict,
    run ? `**Now:** ${run.text}${active ? " — this period is directly linked to this house, so its matters are active." : "."}` : "",
    when.length ? `**Periods that activate it:**\n${when.map((w) => `• ${w}`).join("\n")}` : "",
    DISCLAIMER,
  ].filter(Boolean).join("\n");
  return { text, actions: [{ label: "Open Dasha tab", tab: "dasha" }], follow: [`Remedies for ${label?.toLowerCase() ?? `house ${h}`}`, `When is ${P(lord)} active?`, "What are my yogas?"] };
}

function readPlanet(c: ChartData, F: Facts, id: PlanetId, fmt: (d: Date) => string): SageReply {
  const p = planet(c, id);
  const h = F.houseOf(p);
  const rules = F.housesRuled(id);
  const asp = aspects(id, h);
  const when = timing(F, [id], fmt, 2);
  const text = [
    `**${P(id)}** — ${PLANET_THEMES[id].toLowerCase()}.`,
    `• In **${SIGNS[p.sign]}** at ${Math.floor(degInSign(p.lon))}°, your ${ord(h)} house (${placeWord(h)}), counted from the ${F.ref}.`,
    `• Nakshatra **${NAKSHATRAS[p.nakshatra]}** pada ${p.pada}, ruled by ${P(p.nakLord)}.`,
    p.dignity ? `• Dignity: **${p.dignity.toLowerCase()}** — ${p.dignity === "Debilitated" ? "weak by sign; its significations need care (check for cancellation in the Yogas tab)." : "strong by sign; it gives its results readily."}` : "• No special dignity: results follow its house, lord and aspects.",
    p.retro && id !== "Ra" && id !== "Ke" ? "• Retrograde: its themes turn inward and often repeat until resolved." : "",
    rules.length ? `• Rules your ${list(rules.map(ord))} house${rules.length > 1 ? "s" : ""} (${rules.map((r) => HOUSE_THEMES[r - 1].split(",")[0].toLowerCase()).join("; ")}).` : "",
    `• Casts full aspect on your ${list(asp.map(ord))} house${asp.length > 1 ? "s" : ""}.`,
    `• Sign note: ${SIGN_TRAITS[p.sign]}`,
    when.length ? `**When it is active:**\n${when.map((w) => `• ${w}`).join("\n")}` : "",
    DISCLAIMER,
  ].filter(Boolean).join("\n");
  return { text, follow: [`Remedies for ${P(id)}`, `My ${ord(h)} house`, "Current dasha"] };
}

/* ───────── Intents ───────── */

const TOPICS: { re: RegExp; label: string; houses: number[]; karakas: PlanetId[] }[] = [
  { re: /career|job|work|profession|business|promotion|boss|office/, label: "Career", houses: [10], karakas: ["Sa", "Su", "Me"] },
  { re: /marri|spouse|wife|husband|partner|relationship|love|wedding|shaadi|vivah/, label: "Marriage", houses: [7], karakas: ["Ve"] },
  { re: /money|wealth|finance|income|rich|savings|dhan|gain/, label: "Wealth", houses: [2, 11], karakas: ["Ju"] },
  { re: /health|disease|illness|body|fitness|sick/, label: "Health", houses: [1, 6], karakas: ["Su"] },
  { re: /child|kids|son|daughter|progeny|pregnan/, label: "Children", houses: [5], karakas: ["Ju"] },
  { re: /educat|study|studies|exam|college|degree|learning/, label: "Education", houses: [4, 5], karakas: ["Me", "Ju"] },
  { re: /property|house purchase|home loan|land|real estate|vehicle|car/, label: "Property", houses: [4], karakas: ["Ma"] },
  { re: /travel|abroad|foreign|overseas|visa|settle outside/, label: "Foreign travel", houses: [12, 9], karakas: ["Ra"] },
  { re: /mother|mom|maa/, label: "Mother", houses: [4], karakas: ["Mo"] },
  { re: /father|dad|papa/, label: "Father", houses: [9], karakas: ["Su"] },
  { re: /sibling|brother|sister/, label: "Siblings", houses: [3], karakas: ["Ma"] },
  { re: /spiritual|moksha|meditat|liberation|god/, label: "Spiritual life", houses: [12], karakas: ["Ke"] },
];

const PLANET_WORDS: [RegExp, PlanetId][] = [
  [/\b(sun|surya)\b/, "Su"], [/\b(moon|chandra)\b/, "Mo"], [/\b(mars|mangal|mangala)\b/, "Ma"], [/\b(mercury|budh|budha)\b/, "Me"],
  [/\b(jupiter|guru|brihaspati)\b/, "Ju"], [/\b(venus|shukra)\b/, "Ve"], [/\b(saturn|shani)\b/, "Sa"], [/\brahu\b/, "Ra"], [/\bketu\b/, "Ke"],
];

const HOWTO: { re: RegExp; text: string; actions?: SageAction[] }[] = [
  { re: /save.*layout|layout.*save|my layouts?|load.*layout|saved layout/, text: "**Save your own layout**\n• Arrange the windows the way you like.\n• Choose **Layout › Save layout as…** in the menu bar (or right-click blank space).\n• Give it a name. Open it any time from **Layout › My layouts**; the bin icon deletes one.\nLayouts keep window positions, sizes, extra windows and window colours, saved in this browser.", actions: [{ label: "Save this layout now", cmd: "save-layout" }] },
  { re: /(add|show|open).*(window|chart|table)|catalogue|catalog|right.?click/, text: "**Add windows**\n• Right-click any blank space on the Main Kundli for the catalogue: every chart and table in groups, with tick boxes.\n• Or right-click a window's title (or a chart) › **Add windows**.\n• Tick as many as you like; untick to remove." },
  { re: /replace|swap|change (this|a) (window|chart)/, text: "**Replace a window**\nRight-click its title strip or the chart itself › **Replace with** › pick any chart or table. The new one takes exactly the same place and size. If it is already on screen, the two swap places." },
  { re: /remove|close.*window|delete.*window|hide/, text: "**Remove a window**\nClick **×** on its title, or right-click the title › **Remove this window**. Add it back from the right-click catalogue." },
  { re: /move|drag|rearrange|arrange/, text: "**Move windows**\nDrag a window by its title onto blank space. Windows never overlap: a dashed box shows where it will land (green fits, amber fits a little smaller, red goes back)." },
  { re: /resize|bigger|smaller|size of/, text: "**Resize**\nDrag the small corner at the bottom-right of any window. Settings › Window sizes changes the default chart size." },
  { re: /colou?r.*(window|font|text|background)|font colou?r|background colou?r/, text: "**Window colours**\nRight-click a window's title (or a chart) › **Window colours**: pick a font colour and a background, or the **+** for any colour. **Reset colours** returns to the theme. Saved layouts remember these." },
  { re: /theme|dark mode|colou?r scheme|appearance|night mode/, text: "**Themes**\nUse the **Theme** drop-down in the toolbar (or Settings › Colours). Nine schemes, from Ivory & bottle green to dark ones like Midnight violet, Carbon & amber and Forest night. The whole program recolours, charts included.", actions: [{ label: "Open colour settings", tab: "settings", set: "disp-colours" }] },
  { re: /print|pdf|report/, text: "**Print or PDF**\nToolbar **Print** (or File › Print Main Kundli…). Choose what goes on the page in Settings › Printouts, and add your name and contact in Settings › Astrologer details.", actions: [{ label: "Printout settings", tab: "settings", set: "disp-print" }] },
  { re: /share|link|send.*(client|chart)|copy link/, text: "**Share a chart**\nFile › **Copy chart link**. The link carries the birth details, so it opens the same chart on any device. Nothing is stored on a server, so the link is the way to send a chart." },
  { re: /new chart|open.*chart|save.*chart|saved charts?|edit birth|birth details|change (time|date|place)/, text: "**Charts**\n• **New** opens a blank birth form; **Now** casts the present moment.\n• **Save** keeps the chart in this browser; **Open** lists saved charts (shared by every program).\n• **Edit birth** fixes the name, date, time or place in place." },
  { re: /ayanamsa|house system|node|karaka setting|settings|preferences/, text: "**Settings**\nPreferences › Related to calculations (ayanamsa, houses, true/mean node, 7 or 8 karakas, lunar month) and Related to display (chart style, labels, colours, text size, printouts). The toolbar has quick Style and Ayanamsa pickers.", actions: [{ label: "Open settings", tab: "settings" }] },
  { re: /style|north indian|south indian|east indian|wheel/, text: "**Chart style**\nToolbar **Style**: North Indian, South Indian, East Indian, West Indian or Wheel. Settings › Chart style can give the smaller charts a different style." },
  { re: /(this|the) (ai|assistant|bubble|chat)|how do you work|are you (an? )?(ai|bot|cloud)|privacy|offline/, text: "**About me**\nI'm Sudarshan Chakra, the studio's built-in assistant. I run **entirely in your browser** — no cloud, no account, no cost. I read your chart with the same engine as the windows and answer with classical rules, and I can explain any part of the software.\n• Drag my bubble anywhere. **–** minimises me to the bubble; **×** sends me back to the toolbar." },
  { re: /rotate|first house|click (a )?sign/, text: "**Rotate a chart**\nClick any sign to make it the 1st house (Bhavat Bhavam); the **Reset** pill restores it. Double-click a house or planet to ask me about it." },
  { re: /tab|divisional|dasha tab|chakra|yogas tab|analysis|varshaphal|bhava bala|gochar|muhurt|upapada|report/, text: "**Tabs**\nMain Kundli · Divisional Charts (all 16 vargas + Chalit) · Dasha (13 systems incl. Kalachakra, five levels) · Chakras (Sarvatobhadra, Kota, Sudarshana, Shatapada, Trinadi, Sapta Nadi, Chandra Kalanala, Kurma, Kakshya, Nakshatra Dik) · Yogas (Vedic and Tajik) · Analysis (Bhava Bala, Gochara, Varshaphala, Panchang & Muhurtha, Doshas, Upapada, Remedies, Report) · Combination Finder · Settings.", actions: [{ label: "Divisional charts", tab: "divisional" }, { label: "Dasha", tab: "dasha" }, { label: "Analysis", tab: "analysis" }] },
  { re: /combination|finder|research|find (a |the )?(moment|time|date)|lord.*(trine|kendra|1.?5.?9)|search.*(time|moment)/, text: "**Combination Finder**\nBuild a recipe — placements (sign, navamsha, nakshatra, KP star/sub lords, bhava) and relationships between planets or house lords (conjunct, trine, kendra, opposite, 2/12, 3/11, 6/8, graha drishti, mutual aspect) in D1 and/or D9 — and it scans time for the exact windows when everything holds. Tap a window to see its charts with each condition ticked.", actions: [{ label: "Combination Finder", tab: "finder" }] },
];

const GLOSSARY: [RegExp, string][] = [
  [/antardasha|bhukti/, "**Antardasha** (bhukti) is the sub-period inside a Mahadasha. Each Mahadasha splits into nine, in the Vimshottari order, in proportion to each planet's years."],
  [/mahadasha|dasha/, "**Dasha** is a planetary period. In Vimshottari (120 years) the sequence starts from the lord of the Moon's birth nakshatra: Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17 years."],
  [/nakshatra/, "**Nakshatra**: one of 27 lunar mansions of 13°20′, each with four padas of 3°20′ and a ruling planet. The Moon's nakshatra starts the Vimshottari dasha."],
  [/ayanamsa/, "**Ayanamsa** is the gap between the tropical and sidereal zodiacs (about 24° today). Lahiri (Chitrapaksha) is the Indian government standard; KP and Raman differ slightly."],
  [/lagna|ascendant/, "**Lagna** (ascendant) is the sign rising in the east at birth. It is the 1st house and the reference for all houses. Without a birth time we use the Moon's sign (Chandra Lagna)."],
  [/navamsa|d9/, "**Navamsa (D9)** divides each sign into nine parts of 3°20′. It is read for marriage, dharma and the inner strength of planets: a planet in the same sign in D1 and D9 is Vargottama, a classical strength."],
  [/chalit/, "**Bhava Chalit** places planets by house cusps (Sripati) rather than whole signs. A planet near a sign's edge may shift into the next or previous house."],
  [/ashtakavarga|bindu|sav/, "**Ashtakavarga** scores each sign by benefic points (bindus) from the seven planets and the Lagna. The Sarvashtakavarga totals 337; 28 per sign is average, above means support, below asks for effort."],
  [/shadbala|strength/, "**Shadbala** is the sixfold strength of a planet (positional, directional, temporal, motional, natural and aspectual). The studio shows the parts that are computed exactly."],
  [/karaka/, "**Chara karakas** (Jaimini) rank planets by degree within their sign: the highest is the Atmakaraka (soul), then Amatyakaraka (career), down to Darakaraka (spouse)."],
  [/retrograde|vakri/, "**Retrograde** (vakri) planets appear to move backwards from Earth. Classically they are strong but act in an unusual, delayed or inward way."],
  [/yoga/, "**Yoga**: a defined combination of planets (for example Gaja Kesari: Jupiter in a kendra from the Moon). The Yogas tab lists each with its classical condition."],
  [/kp|krishnamurti|sub lord/, "**KP (Krishnamurti Paddhati)** divides each nakshatra into nine unequal sub-parts. The sub lord of a house cusp decides whether that house's matter is promised. Open KP Studio for the full system."],
  [/kendra|trikona|dusthana|upachaya/, "**House groups**: kendras 1, 4, 7, 10 (pillars); trikonas 1, 5, 9 (fortune); dusthanas 6, 8, 12 (difficulty); upachayas 3, 6, 10, 11 (growth over time)."],
];

/* ───────── Specific readings ───────── */

function sadeSati(c: ChartData, F: Facts, fmt: (d: Date) => string): SageReply {
  const now = new Date();
  const satSign = (d: Date) => signOf(bodyLongitude("Sa", d, c.settings));
  const m = F.moon.sign;
  const phase = (s: number) => (s - m + 12) % 12;
  const cur = phase(satSign(now));
  const names: Record<number, string> = { 11: "rising phase (Saturn in the 12th from your Moon)", 0: "peak phase (Saturn over your Moon sign)", 1: "setting phase (Saturn in the 2nd from your Moon)" };
  // Next entry into the 12th from the Moon, scanned month by month.
  let next: Date | null = null, end: Date | null = null;
  const inSS = (d: Date) => [11, 0, 1].includes(phase(satSign(d)));
  if (inSS(now)) {
    for (let i = 1; i < 120; i++) { const d = new Date(now.getTime() + i * 30.44 * 86400000); if (!inSS(d)) { end = d; break; } }
  } else {
    for (let i = 1; i < 400; i++) { const d = new Date(now.getTime() + i * 30.44 * 86400000); if (inSS(d)) { next = d; break; } }
  }
  const dhaiya = cur === 3 ? "Saturn is transiting the 4th from your Moon (Kantaka Shani / small Dhaiya)." : cur === 7 ? "Saturn is transiting the 8th from your Moon (Ashtama Shani / Dhaiya)." : "";
  const text = [
    `**Sade Sati** is Saturn's 7½-year transit over the 12th, 1st and 2nd signs from your natal Moon (${SIGNS[m]}).`,
    names[cur] ? `• You are **in Sade Sati now** — ${names[cur]}.${end ? ` It ends around **${fmt(end)}**.` : ""}` : `• You are **not in Sade Sati** now. Saturn is in ${SIGNS[satSign(now)]}, the ${ord(cur + 1)} from your Moon.`,
    dhaiya ? `• ${dhaiya}` : "",
    next ? `• Next Sade Sati begins around **${fmt(next)}**.` : "",
    "• Classically it brings responsibility, slower results and lessons in patience; it is not uniformly bad, especially when Saturn is a yogakaraka or well placed for your Lagna.",
    "Dates are from monthly transit steps and can be off by a few weeks around Saturn's retrograde re-entries.",
    DISCLAIMER,
  ].filter(Boolean).join("\n");
  return { text, follow: ["Remedies for Saturn", "My Saturn", "Current dasha"] };
}

function manglik(c: ChartData, F: Facts): SageReply {
  const ma = planet(c, "Ma");
  const MH = [1, 2, 4, 7, 8, 12];
  const fromL = F.houseOf(ma);
  const fromM = ((ma.sign - F.moon.sign + 12) % 12) + 1;
  const a = MH.includes(fromL), b = MH.includes(fromM);
  const strong = ma.dignity === "Own sign" || ma.dignity === "Exalted" || ma.dignity === "Moolatrikona";
  const text = [
    "**Mangal Dosha** (Manglik) is counted when Mars is in the 1st, 2nd, 4th, 7th, 8th or 12th house.",
    `• From ${c.timeKnown ? "Lagna" : "Lagna (Moon used, time unknown)"}: Mars in the **${ord(fromL)}** — ${a ? "**dosha present**" : "no dosha"}.`,
    `• From the Moon: Mars in the **${ord(fromM)}** — ${b ? "**dosha present**" : "no dosha"}.`,
    strong ? `• Mars is ${ma.dignity.toLowerCase()} in ${SIGNS[ma.sign]}; many texts treat this as a cancellation.` : "",
    a || b ? "• It is classically matched with a partner who has a similar Mars, and many cancellations exist. Match Making Studio checks both charts with the cancellation rules." : "• No Mangal Dosha by these two counts.",
    DISCLAIMER,
  ].filter(Boolean).join("\n");
  return { text, actions: [{ label: "Open Match Making", href: "/software/matching" }], follow: ["My Mars", "Marriage", "Remedies for Mars"] };
}

function kaalSarp(c: ChartData): SageReply {
  const ra = planet(c, "Ra").lon;
  const side = SEVEN_PLANETS.map((id) => ((planet(c, id).lon - ra + 360) % 360) < 180);
  const all = side.every(Boolean) || side.every((s) => !s);
  return { text: [
    "**Kaal Sarp** is described when all seven planets fall on one side of the Rahu–Ketu axis.",
    all ? "• In your chart **all seven planets are on one side** — the pattern is present." : "• In your chart the planets are on **both sides** of the axis — the pattern is **not** present.",
    "• Note: Kaal Sarp is not in the classical texts of Parashara or Varahamihira; it is a later, popular idea. Treat it with caution and never as a reason for fear.",
    DISCLAIMER,
  ].join("\n"), follow: ["My Rahu", "My Ketu", "What are my yogas?"] };
}

function yogas(c: ChartData): SageReply {
  const v = detectYogas(c).filter((y) => y.present);
  const x = extendedYogas(c).filter((y) => y.present && (c.timeKnown || !y.needsTime));
  const names = Array.from(new Set([...v.map((y) => y.name), ...x.map((y) => y.name)]));
  const top = x.slice(0, 5).map((y) => `• **${y.name}** — ${y.prediction}`);
  const restV = v.filter((y) => !x.some((e) => e.name === y.name)).slice(0, 4).map((y) => `• **${y.name}** — ${y.detail}`);
  return { text: [
    names.length ? `I found **${names.length} yogas** in your chart.` : "No major yogas are formed by the rules the studio checks.",
    ...top, ...restV,
    names.length > 9 ? `…and ${names.length - 9} more in the Yogas tab.` : "",
    DISCLAIMER,
  ].filter(Boolean).join("\n"), actions: [{ label: "Open Yogas tab", tab: "yogas" }] };
}

function dasha(c: ChartData, F: Facts, fmt: (d: Date) => string): SageReply {
  const cur = currentDasha(F.vim.periods);
  if (!cur.md || !cur.ad) return { text: "The current date is outside the computed 120-year Vimshottari cycle." };
  const nextAd = (cur.md.sub ?? []).find((p) => p.start >= cur.ad!.end);
  const nextMd = F.vim.periods.find((p) => p.start >= cur.md!.end);
  const h = (id: PlanetId) => F.houseOf(planet(c, id));
  const ruled = (id: PlanetId) => F.housesRuled(id);
  const line = (p: DashaPeriod, lvl: string) => `• **${lvl}: ${P(p.lord)}** (${fmt(p.start)} – ${fmt(p.end)}) — in your ${ord(h(p.lord))} house${ruled(p.lord).length ? `, lord of ${list(ruled(p.lord).map(ord))}` : ""}.`;
  return { text: [
    "**Your running Vimshottari dasha**",
    line(cur.md, "Mahadasha"), line(cur.ad, "Antardasha"), cur.pd ? line(cur.pd, "Pratyantar") : "",
    `Classically a period gives results of the houses its lord occupies and rules: now ${list(Array.from(new Set([h(cur.md.lord), ...ruled(cur.md.lord), h(cur.ad.lord), ...ruled(cur.ad.lord)])).sort((a, b) => a - b).map((n) => `${ord(n)} (${HOUSE_THEMES[n - 1].split(",")[0].toLowerCase()})`))}.`,
    nextAd ? `• Next antardasha: **${P(nextAd.lord)}** from ${fmt(nextAd.start)}.` : "",
    nextMd ? `• Next mahadasha: **${P(nextMd.lord)}** from ${fmt(nextMd.start)}.` : "",
    DISCLAIMER,
  ].filter(Boolean).join("\n"), actions: [{ label: "Open Dasha tab", tab: "dasha" }], follow: [`My ${P(cur.md.lord)}`, `My ${P(cur.ad.lord)}`, "Career"] };
}

function overview(c: ChartData, F: Facts, name: string, fmt: (d: Date) => string): SageReply {
  const run = runningLine(F, fmt);
  const strong = VEDIC_PLANETS.map((id) => planet(c, id)).filter((p) => p.dignity && p.dignity !== "Debilitated").map((p) => `${P(p.id)} (${p.dignity.toLowerCase()})`);
  const weak = VEDIC_PLANETS.map((id) => planet(c, id)).filter((p) => p.dignity === "Debilitated").map((p) => P(p.id));
  return { text: [
    `**${name || "This chart"} at a glance**`,
    `• ${c.timeKnown ? "Lagna" : "Chandra Lagna"}: **${SIGNS[F.lagna]}** — ${SIGN_TRAITS[F.lagna]}`,
    `• Moon: **${SIGNS[F.moon.sign]}**, ${NAKSHATRAS[F.moon.nakshatra]} pada ${F.moon.pada}.`,
    `• Sun: **${SIGNS[planet(c, "Su").sign]}**.`,
    strong.length ? `• Strong by sign: ${list(strong)}.` : "",
    weak.length ? `• Debilitated: ${list(weak)} (check the Yogas tab for Neecha Bhanga).` : "",
    run ? `• Running: ${run.text}.` : "",
    "Ask me about a life area (career, marriage, money, health), a house (\"10th house\"), a planet, Sade Sati, Manglik, yogas, or anything in the software.",
  ].filter(Boolean).join("\n"), follow: ["Career", "Marriage", "Current dasha", "Am I in Sade Sati?"] };
}

function remedies(c: ChartData, F: Facts, about?: PlanetId[]): SageReply {
  let ids = about ?? [];
  if (!ids.length) {
    ids = VEDIC_PLANETS.filter((id) => planet(c, id).dignity === "Debilitated");
    const run = currentDasha(F.vim.periods);
    if (run.md) ids.push(run.md.lord);
    if (run.ad) ids.push(run.ad.lord);
  }
  ids = Array.from(new Set(ids));
  const rs = remediesForPlanets(ids).slice(0, 4);
  return { text: [
    `**Free-first remedies** for ${list(ids.map(P))}`,
    ...rs.map((r) => `• **${r.title}** (${r.cost}, ~${r.minutes} min) — ${r.summary}${r.mantra ? ` Mantra: _${r.mantra}_.` : ""}`),
    rs.length ? "" : "• Start with the basics: honest speech, respect for elders and steady routine are the classical first remedies.",
    "Remedies are traditional practices for reflection and discipline. No paid ritual is ever required.",
  ].filter(Boolean).join("\n"), actions: [{ label: "All remedies", href: "/remedies" }] };
}

function strength(c: ChartData, F: Facts): SageReply {
  const { sav } = ashtakavarga(c);
  const byHouse = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => ({ h, b: sav[F.signOfHouse(h)] })).sort((a, b) => b.b - a.b);
  const sb = partialShadbala(c).sort((a, b) => b.uchcha - a.uchcha);
  return { text: [
    "**Strengths in your chart**",
    `• Strongest houses by Sarvashtakavarga: ${byHouse.slice(0, 3).map((x) => `${ord(x.h)} (${x.b}, ${HOUSE_THEMES[x.h - 1].split(",")[0].toLowerCase()})`).join(", ")}.`,
    `• Houses needing effort: ${byHouse.slice(-3).reverse().map((x) => `${ord(x.h)} (${x.b})`).join(", ")}.`,
    `• Highest exaltation strength (Uchcha bala): ${sb.slice(0, 3).map((x) => `${P(x.id)} ${x.uchcha.toFixed(0)}/60`).join(", ")}.`,
    `• Lowest: ${sb.slice(-2).map((x) => `${P(x.id)} ${x.uchcha.toFixed(0)}/60`).join(", ")}.`,
    DISCLAIMER,
  ].join("\n") };
}

function karakas(c: ChartData): SageReply {
  const k = charaKarakas(c);
  return { text: ["**Chara karakas** (Jaimini, 7-karaka scheme, by degree in sign)", ...k.map((x) => `• **${x.karaka}**: ${P(x.id)} (${x.deg.toFixed(1)}°)`), "The Atmakaraka is read as the soul's main lesson; its sign in the Navamsa is the Karakamsa."].join("\n") };
}

function transits(c: ChartData, F: Facts): SageReply {
  const now = computeChart(new Date(), c.lat, c.lon, c.settings, false);
  const rows = (["Ju", "Sa", "Ra", "Ke"] as PlanetId[]).map((id) => {
    const p = planet(now, id);
    const fromMoon = ((p.sign - F.moon.sign + 12) % 12) + 1;
    const fromL = ((p.sign - F.lagna + 12) % 12) + 1;
    return `• **${P(id)}** in ${SIGNS[p.sign]}${p.retro && id !== "Ra" && id !== "Ke" ? " (retrograde)" : ""}: ${ord(fromL)} from your ${c.timeKnown ? "Lagna" : "Chandra Lagna"}, ${ord(fromMoon)} from your Moon.`;
  });
  const ju = ((planet(now, "Ju").sign - F.moon.sign + 12) % 12) + 1;
  return { text: ["**Major transits today**", ...rows, `Jupiter in the ${ord(ju)} from the Moon is ${[2, 5, 7, 9, 11].includes(ju) ? "classically favourable (gochara)" : "classically less favourable"} by the Moon-based transit rule.`, DISCLAIMER].join("\n"), follow: ["Am I in Sade Sati?", "Current dasha"] };
}

/* ───────── Router ───────── */

const NO_CHART: SageReply = { text: "Open a chart first (toolbar **New**, or **Now** for this moment) and I can read it. Meanwhile, ask me anything about using the software.", follow: ["How do I save a layout?", "How do I change the theme?", "What can this software do?"] };

export const SAGE_STARTERS = ["Give me an overview", "Career", "Marriage", "Am I in Sade Sati?", "Current dasha", "How do I save a layout?"];

export function askSage(raw: string, ctx: SageContext): SageReply {
  const q = raw.toLowerCase().replace(/[’']/g, "'").trim();
  const { c, fmt, name } = ctx;
  if (!q) return { text: "Ask me anything." };

  if (/^(hi|hello|hey|namaste|namaskar|pranam|good (morning|evening|afternoon))\b/.test(q) || /^(help|what can you do|\?)$/.test(q)) {
    return { text: `Namaste ${name ? `**${name}** Ji, I have your chart open` : "Ji"}. I'm **Sudarshan Chakra**, running entirely in your browser.\n• Ask about a life area: career, marriage, money, health, children, travel.\n• A house or planet: "7th house", "my Saturn".\n• Sade Sati, Manglik, yogas, dasha, transits, remedies.\n• Or how to use anything in the software.`, follow: SAGE_STARTERS };
  }

  // Software how-to.
  const how = /how|where|can i|way to|steps|option|button|menu|setting/.test(q) || /layout|theme|window|print|bubble|right.?click/.test(q);
  if (how) {
    const hit = HOWTO.find((h) => h.re.test(q));
    if (hit) return { text: hit.text, actions: hit.actions };
  }

  // Other programs in the software.
  if (/what can (this|the) software|all software|other (programs|studios|software)|which studios|modules/.test(q)) {
    return { text: `**Astro Prophecies software** — ${SOFTWARE_MODULES.length} programs, all in your browser:\n${SOFTWARE_MODULES.map((m) => `• **${m.sub}** — ${m.blurb}`).join("\n")}`, actions: [{ label: "All software", href: "/software" }] };
  }
  const mod = SOFTWARE_MODULES.find((m) => m.id !== "astrology" && (q.includes(m.id) || q.includes(m.name.toLowerCase().split(" ")[0])) && /studio|software|open|program|tool|what is|use/.test(q));
  if (mod) return { text: `**${mod.sub}** — ${mod.blurb}`, actions: [{ label: `Open ${mod.sub.split(" ·")[0]}`, href: mod.path }] };

  // Divisional charts.
  const dv = q.match(/\bd-?(\d{1,2})\b/);
  if (dv) {
    const v = VARGAS.find((x) => x.id === `D${dv[1]}`);
    if (v) return { text: `**${v.id} · ${v.name}** divides each sign into ${v.division} part${v.division > 1 ? "s" : ""} and is read for **${v.theme.toLowerCase()}**. Open it from the Divisional Charts tab, or right-click the Main Kundli › Divisional charts › ${v.id} to add it as a window.`, actions: [{ label: "Divisional charts", tab: "divisional" }] };
  }

  const define = /^(what('s| is| are| does)|meaning of|define|explain)\b/.test(q) && !/\bmy\b/.test(q);
  if (define) {
    const g = GLOSSARY.find(([re]) => re.test(q));
    if (g) return { text: g[1] };
    if (/sade ?sati/.test(q)) return { text: "**Sade Sati** is Saturn's roughly 7½-year transit through the 12th, 1st and 2nd signs from your natal Moon. Ask \"Am I in Sade Sati?\" for your dates." };
    if (/mangal|manglik/.test(q)) return { text: "**Mangal Dosha** is counted when Mars is in the 1st, 2nd, 4th, 7th, 8th or 12th from the Lagna (and often the Moon and Venus). Many cancellations apply. Ask \"Am I Manglik?\" for your chart." };
  }

  // Any how-to keyword, even without "how".
  const hit2 = HOWTO.find((h) => h.re.test(q));
  if (hit2 && !c) return { text: hit2.text, actions: hit2.actions };

  if (!c) {
    const g = GLOSSARY.find(([re]) => re.test(q));
    return g ? { text: g[1] } : NO_CHART;
  }
  const F = chartFacts(c);

  if (/sade ?sati|saade|shani transit|7.?5 years|dhaiya|dhaiyya|ashtama shani/.test(q)) return sadeSati(c, F, fmt);
  if (/mangal ?dosh|manglik|mangalik|kuja dosh/.test(q)) return manglik(c, F);
  if (/kaal ?sarp|kala ?sarpa/.test(q)) return kaalSarp(c);
  if (/remed|upay|upaya|mantra|gem|fix|solution/.test(q)) {
    const pl = PLANET_WORDS.filter(([re]) => re.test(q)).map(([, id]) => id);
    const topic = TOPICS.find((t) => t.re.test(q));
    return remedies(c, F, pl.length ? pl : topic ? [...topic.karakas, ...topic.houses.map((h) => F.lordOf(h))] : undefined);
  }
  if (/yoga/.test(q)) return yogas(c);
  if (/dasha|period|mahadasha|antardasha|running|bhukti/.test(q) && !/when is/.test(q)) return dasha(c, F, fmt);
  if (/transit|gochar|right now|today|this year/.test(q)) return transits(c, F);
  if (/karaka|atmakaraka|darakaraka|amatyakaraka/.test(q)) return karakas(c);
  if (/strength|strong|weak|ashtakavarga|bindu|shadbala|sav\b/.test(q)) return strength(c, F);
  if (/nakshatra|birth star|janma nakshatra/.test(q)) {
    const m = F.moon;
    return { text: `Your birth nakshatra is **${NAKSHATRAS[m.nakshatra]}**, pada ${m.pada}, ruled by **${P(m.nakLord)}** — so your Vimshottari dasha began with ${P(m.nakLord)}. The Moon is at ${Math.floor(degInSign(m.lon))}° ${SIGNS[m.sign]}.` };
  }
  if (/lagna|ascendant|rising/.test(q)) return { text: c.timeKnown ? `Your **Lagna is ${SIGNS[F.lagna]}** (${degInSign(c.ascendant).toFixed(1)}°), ruled by ${P(SIGN_LORDS[F.lagna])}, which sits in your ${ord(F.houseOf(planet(c, SIGN_LORDS[F.lagna])))} house. ${SIGN_TRAITS[F.lagna]}` : `The birth time is unknown, so there is no exact Lagna. I use the Moon's sign, **${SIGNS[F.lagna]}**, as Chandra Lagna.`, follow: ["My 1st house", `My ${P(SIGN_LORDS[F.lagna])}`] };
  if (/moon sign|rashi|rasi\b/.test(q)) return { text: `Your **Moon sign (Rashi) is ${SIGNS[F.moon.sign]}**. ${SIGN_TRAITS[F.moon.sign]}`, follow: ["My Moon", "My nakshatra"] };
  if (/sun sign/.test(q)) { const s = planet(c, "Su"); return { text: `Your sidereal **Sun sign is ${SIGNS[s.sign]}** (Vedic zodiac). In the tropical zodiac used in Western astrology it is usually one sign later.` }; }

  const hm = q.match(/\b(1[0-2]|[1-9])(st|nd|rd|th)?\s*(house|bhava)\b/) ?? q.match(/\b(house|bhava)\s*(1[0-2]|[1-9])\b/);
  if (hm) { const h = Number(hm[1].match(/\d+/) ? hm[1] : hm[2]); return readHouse(c, F, h, fmt); }

  const whenIs = q.match(/when is (\w+) active/);
  const pl = PLANET_WORDS.find(([re]) => re.test(q));
  const topic = TOPICS.find((t) => t.re.test(q));
  if (pl && (!topic || /\bmy (sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)\b/.test(q) || whenIs)) return readPlanet(c, F, pl[1], fmt);
  if (topic) {
    const r = readHouse(c, F, topic.houses[0], fmt, topic.label, topic.karakas);
    if (topic.houses[1]) {
      const h2 = topic.houses[1];
      const l2 = F.lordOf(h2);
      r.text = r.text.replace(DISCLAIMER, `**Also the ${ord(h2)} house** (${SIGNS[F.signOfHouse(h2)]}): lord ${P(l2)} in your ${ord(F.houseOf(planet(c, l2)))}${F.occupants(h2).length ? `, with ${list(F.occupants(h2).map(P))}` : ""}.\n${DISCLAIMER}`);
    }
    return r;
  }
  if (/overview|summary|about me|my chart|read my|tell me|personality/.test(q)) return overview(c, F, name, fmt);
  const g = GLOSSARY.find(([re]) => re.test(q));
  if (g) return { text: g[1] };
  if (hit2) return { text: hit2.text, actions: hit2.actions };
  const base = overview(c, F, name, fmt);
  return { ...base, text: `I don't have a rule for that yet, so here is what I can tell you reliably.\n${base.text}` };
}

/** Question for a double-click on a chart. */
export function sageQuestionFor(t: { kind: "house"; sign: number } | { kind: "planet"; id: string }, ascSign: number, chart: string) {
  if (t.kind === "planet") return `My ${PLANET_NAMES[t.id as PlanetId] ?? t.id}`;
  const h = ((t.sign - ascSign + 12) % 12) + 1;
  return chart === "D1" || chart === "Chalit" ? `${ord(h)} house` : `${ord(h)} house (as counted in the birth chart)`;
}
