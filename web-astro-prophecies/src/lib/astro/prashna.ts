// Horary (Prashna) judgement — deterministic rules only.
// KP: Krishnamurti's cuspal sub-lord theory with the 1–249 horary number.
// Tajik: Lagna lord / karya lord relationships via Tajik aspects, deeptamsha orbs
// and the classical Tajik yogas (Ithasala, Ishrafa, Nakta, Yamaya, Manau, Kamboola …).
// These are rule applications for study and reflection, not certainties.

import { ascendantAt, composeChart, computeChart, planet, type ChartData, type ChartSettings } from "./engine";
import { DASHA_ORDER, DASHA_YEARS, SIGN_LORDS, PLANET_NAMES, SIGNS, nakshatraLord, norm360, signOf, degInSign, type PlanetId } from "./constants";
import { kpLords, rulingPlanets } from "./vedic";
import type { HoraryQuestion } from "@/data/horary";

/* ─────────────────────────── KP ─────────────────────────── */

export const KP_SETTINGS: ChartSettings = { ayanamsa: "kp", houses: "placidus", node: "mean" };

export interface KpSegment { n: number; start: number; end: number; sign: number; star: PlanetId; sub: PlanetId }

/** The 249 KP horary divisions: 27 stars × 9 subs, split again where a sub crosses a sign boundary. */
export const KP_249: KpSegment[] = (() => {
  const out: KpSegment[] = [];
  const span = 360 / 27;
  for (let nk = 0; nk < 27; nk++) {
    const star = nakshatraLord(nk);
    let start = nk * span;
    const i0 = DASHA_ORDER.indexOf(star);
    for (let i = 0; i < 9; i++) {
      const sub = DASHA_ORDER[(i0 + i) % 9];
      const end = start + (span * DASHA_YEARS[sub]) / 120;
      const boundary = Math.floor(start / 30 + 1e-9) * 30 + 30;
      if (end > boundary + 1e-9 && boundary - start > 1e-9) {
        out.push({ n: 0, start, end: boundary, sign: signOf(start + 1e-9), star, sub });
        out.push({ n: 0, start: boundary, end, sign: signOf(boundary + 1e-9), star, sub });
      } else out.push({ n: 0, start, end, sign: signOf(start + 1e-9), star, sub });
      start = end;
    }
  }
  return out.map((s, i) => ({ ...s, n: i + 1 }));
})();

/** Finds the moment nearest `at` when the KP ascendant equals `target` at this place. */
function timeForAscendant(at: Date, lat: number, lon: number, target: number): Date {
  const STEP = 4 * 60000;
  const diff = (d: Date) => norm360(ascendantAt(d, lat, lon, KP_SETTINGS) - target + 180) - 180;
  let best: Date | null = null;
  const t0 = at.getTime() - 12 * 3600000;
  let prev = diff(new Date(t0));
  for (let t = t0 + STEP; t <= t0 + 24 * 3600000; t += STEP) {
    const cur = diff(new Date(t));
    if (prev < 0 && cur >= 0 && cur - prev < 90) {
      let lo = t - STEP, hi = t;
      for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (diff(new Date(mid)) < 0) lo = mid; else hi = mid; }
      const found = new Date((lo + hi) / 2);
      if (!best || Math.abs(found.getTime() - at.getTime()) < Math.abs(best.getTime() - at.getTime())) best = found;
    }
    prev = cur;
  }
  return best ?? at;
}

/** KP horary chart: planets at the moment of judgement; cusps from the querent's number (1–249), if given. */
export function kpPrashnaChart(at: Date, lat: number, lon: number, number?: number | null): ChartData {
  const planets = computeChart(at, lat, lon, KP_SETTINGS, true);
  if (!number || number < 1 || number > 249) return planets;
  const seg = KP_249[number - 1];
  const target = seg.start + 0.0001;
  const houses = computeChart(timeForAscendant(at, lat, lon, target), lat, lon, KP_SETTINGS, true);
  return composeChart(planets, houses);
}

const KP_BODIES: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];

/** Houses a planet signifies in KP: through its star lord (strong) and by itself (supporting). */
export function kpSignifies(c: ChartData, id: PlanetId) {
  const owned = (p: PlanetId) => c.cusps.map((cu, i) => (SIGN_LORDS[signOf(cu)] === p ? i + 1 : 0)).filter(Boolean);
  const pos = planet(c, id);
  const star = nakshatraLord(pos.nakshatra);
  const strong = new Set<number>([c.houseOf[star], ...owned(star)]);
  const weak = new Set<number>([c.houseOf[id], ...owned(id)]);
  if (id === "Ra" || id === "Ke") {
    // Nodes also act as agents of their sign lord.
    const sl = SIGN_LORDS[pos.sign];
    [c.houseOf[sl], ...owned(sl)].forEach((h) => weak.add(h));
  }
  return { star, strong: [...strong].sort((a, b) => a - b), weak: [...weak].filter((h) => !strong.has(h)).sort((a, b) => a - b) };
}

export type Verdict = "yes" | "likely" | "mixed" | "unlikely" | "unclear";
export const VERDICT_LABEL: Record<Verdict, string> = {
  yes: "Favourable — the matter is promised",
  likely: "Leaning favourable",
  mixed: "Mixed — possible with obstacles or delay",
  unlikely: "Unfavourable — not promised now",
  unclear: "Not clearly indicated",
};

export interface KpJudgement {
  cusp: number;
  csl: PlanetId;
  cslStar: PlanetId;
  strong: number[];
  weak: number[];
  favHits: number[];
  negHits: number[];
  verdict: Verdict;
  reasons: string[];
  moonRelevant: boolean;
  fruitful: PlanetId[];
  rp: PlanetId[];
}

export function judgeKp(c: ChartData, q: HoraryQuestion, tz: string): KpJudgement {
  const { cusp, fav, neg } = q.kp;
  const csl = kpLords(c.cusps[cusp - 1]).subLord;
  const s = kpSignifies(c, csl);
  const all = new Set([...s.strong, ...s.weak]);
  const favHits = fav.filter((h) => all.has(h));
  const negHits = neg.filter((h) => all.has(h));
  const favStrong = fav.filter((h) => s.strong.includes(h)).length;
  const negStrong = neg.filter((h) => s.strong.includes(h)).length;
  const score = favStrong * 2 + (favHits.length - favStrong) - (negStrong * 2 + (negHits.length - negStrong));
  let verdict: Verdict;
  if (!favHits.length && !negHits.length) verdict = "unclear";
  else if (favHits.length && !negHits.length) verdict = favStrong ? "yes" : "likely";
  else if (score >= 2) verdict = "likely";
  else if (score >= -1 && favHits.length) verdict = "mixed";
  else verdict = "unlikely";

  const name = (p: PlanetId) => PLANET_NAMES[p];
  const reasons: string[] = [
    `Cusp ${cusp} falls in ${SIGNS[signOf(c.cusps[cusp - 1])]}; its sub lord is ${name(csl)}, in the star of ${name(s.star)}.`,
    `${name(csl)} signifies houses ${s.strong.join(", ") || "—"} through its star lord${s.weak.length ? `, and ${s.weak.join(", ")} by its own position or ownership` : ""}.`,
    favHits.length ? `It connects to the fulfilling houses ${favHits.join(", ")} (needed: ${fav.join(", ")}).` : `It does not connect to the fulfilling houses ${fav.join(", ")}.`,
    negHits.length ? `It also touches the denying houses ${negHits.join(", ")}, which brings obstacles, delay or partial results.` : `It does not touch the denying houses ${neg.join(", ")}.`,
  ];
  if (planet(c, s.star).retro && s.star !== "Ra" && s.star !== "Ke") reasons.push(`Its star lord ${name(s.star)} is retrograde — KP reads this as delay or a need to retry.`);

  const moon = kpSignifies(c, "Mo");
  const moonRelevant = [...moon.strong, ...moon.weak].some((h) => h === cusp || fav.includes(h));
  const rpObj = rulingPlanets(c, tz);
  const rp = Array.from(new Set([rpObj.day, rpObj.moonSign, rpObj.moonStar, rpObj.moonSub, rpObj.lagnaSign, rpObj.lagnaStar, rpObj.lagnaSub]));
  const fruitful = KP_BODIES.filter((p) => {
    const sg = kpSignifies(c, p);
    return fav.some((h) => sg.strong.includes(h)) && !neg.some((h) => sg.strong.includes(h));
  });
  return { cusp, csl, cslStar: s.star, strong: s.strong, weak: s.weak, favHits, negHits, verdict, reasons, moonRelevant, fruitful, rp };
}

/* ─────────────────────────── Tajik ─────────────────────────── */

export const TAJIK_PLANETS: PlanetId[] = ["Mo", "Me", "Ve", "Su", "Ma", "Ju", "Sa"]; // fastest → slowest (mean motion)
export const DEEPTAMSHA: Record<string, number> = { Su: 15, Mo: 12, Ma: 8, Me: 7, Ju: 9, Ve: 7, Sa: 9 };
const COMBUST: Record<string, number> = { Mo: 12, Ma: 17, Me: 14, Ju: 11, Ve: 10, Sa: 15 };
const faster = (a: PlanetId, b: PlanetId) => TAJIK_PLANETS.indexOf(a) < TAJIK_PLANETS.indexOf(b);

export type TajikAspectKind = "conjunction" | "sextile" | "square" | "trine" | "opposition";
export interface TajikAspect { kind: TajikAspectKind; friendly: boolean | null; label: string }

/** Tajik sign aspects: 3/11 and 5/9 friendly; 4/10 and 7 inimical; 2/12 and 6/8 none. */
export function tajikAspect(signA: number, signB: number): TajikAspect | null {
  const d = (signB - signA + 12) % 12;
  if (d === 0) return { kind: "conjunction", friendly: null, label: "Conjunction (same sign)" };
  if (d === 2 || d === 10) return { kind: "sextile", friendly: true, label: "3/11 — hidden friendship (sextile)" };
  if (d === 4 || d === 8) return { kind: "trine", friendly: true, label: "5/9 — open friendship (trine)" };
  if (d === 3 || d === 9) return { kind: "square", friendly: false, label: "4/10 — hidden enmity (square)" };
  if (d === 6) return { kind: "opposition", friendly: false, label: "7 — open enmity (opposition)" };
  return null;
}

const orbOf = (a: PlanetId, b: PlanetId) => (DEEPTAMSHA[a] + DEEPTAMSHA[b]) / 2;

export interface PairRelation {
  fast: PlanetId; slow: PlanetId; aspect: TajikAspect | null; gap: number; orb: number;
  ithasala: boolean; purna: boolean; ishrafa: boolean; future: boolean;
}

/** Relationship between two of the seven planets by Tajik rules. */
export function tajikPair(c: ChartData, a: PlanetId, b: PlanetId): PairRelation {
  const [fast, slow] = faster(a, b) ? [a, b] : [b, a];
  const F = planet(c, fast), S = planet(c, slow);
  const aspect = tajikAspect(F.sign, S.sign);
  const orb = orbOf(fast, slow);
  const gap = degInSign(S.lon) - degInSign(F.lon); // >0: faster still behind (applying)
  const ithasala = Boolean(aspect) && gap >= 0 && gap <= orb && !F.retro;
  const ishrafa = Boolean(aspect) && gap < 0 && -gap <= orb;
  // Bhavishyat / Tambira-type: faster in last degrees, will aspect the slower after changing sign.
  const nextAspect = tajikAspect((F.sign + 1) % 12, S.sign);
  const toEnd = 30 - degInSign(F.lon);
  const future = !ithasala && Boolean(nextAspect) && toEnd <= orb && toEnd + degInSign(S.lon) <= orb + 1;
  return { fast, slow, aspect, gap, orb, ithasala, purna: ithasala && gap <= 1, ishrafa, future };
}

function combust(c: ChartData, id: PlanetId) {
  if (id === "Su") return false;
  const sun = planet(c, "Su").lon;
  const d = Math.abs(norm360(planet(c, id).lon - sun + 180) - 180);
  return d <= (COMBUST[id] ?? 0);
}
const strong = (c: ChartData, id: PlanetId) => ["Exalted", "Own sign", "Moolatrikona"].includes(planet(c, id).dignity);
const weak = (c: ChartData, id: PlanetId) => planet(c, id).dignity === "Debilitated" || combust(c, id) || planet(c, id).retro || [6, 8, 12].includes(c.signHouseOf[id]);
const isNode = (id: PlanetId) => id === "Ra" || id === "Ke";

export interface TajikYoga { name: string; present: boolean; effect: "good" | "bad" | "neutral"; detail: string; rule: string }
export interface TajikJudgement {
  lagnaLord: PlanetId; karyaLord: PlanetId; karyaHouse: number; karyaSign: number;
  pair: PairRelation | null; yogas: TajikYoga[]; verdict: Verdict; reasons: string[]; score: number;
}

export function judgeTajik(c: ChartData, house: number): TajikJudgement {
  const ascSign = signOf(c.ascendant);
  const karyaSign = (ascSign + house - 1) % 12;
  const LL = SIGN_LORDS[ascSign];
  const KL = SIGN_LORDS[karyaSign];
  const n = (p: PlanetId) => PLANET_NAMES[p];
  const same = LL === KL;
  const pair = same ? null : tajikPair(c, LL, KL);
  const yogas: TajikYoga[] = [];
  const reasons: string[] = [];
  let score = 0;
  const add = (y: TajikYoga, pts: number) => { yogas.push(y); if (y.present) score += pts; };

  // Ikkabala / Induvara — overall disposition of the seven planets.
  const houses = TAJIK_PLANETS.map((p) => c.signHouseOf[p]);
  const ikka = houses.every((h) => [1, 2, 4, 5, 7, 8, 10, 11].includes(h));
  const indu = houses.every((h) => [3, 6, 9, 12].includes(h));
  add({ name: "Ikkabala", present: ikka, effect: "good", rule: "All seven planets in angles (1, 4, 7, 10) or succedent houses (2, 5, 8, 11).", detail: ikka ? "All seven planets are in angles or succedent houses — a supportive moment." : "Not all seven planets are in angles or succedent houses." }, 1);
  add({ name: "Induvara", present: indu, effect: "bad", rule: "All seven planets in cadent houses (3, 6, 9, 12).", detail: indu ? "All seven planets are cadent — weak support for the matter." : "Not formed." }, -1);

  if (same) {
    reasons.push(`${n(LL)} rules both the Lagna and house ${house}, so the querent and the matter share one significator — read its strength directly.`);
    score += strong(c, LL) ? 2 : weak(c, LL) ? -1 : 1;
  }

  // Ithasala / Ishrafa between Lagna lord and karya lord.
  if (pair) {
    const asp = pair.aspect ? pair.aspect.label : "no Tajik aspect (2/12 or 6/8 relationship)";
    add({ name: "Ithasala", present: pair.ithasala, effect: "good", rule: "Lagna lord and karya lord in aspect; the faster planet is behind the slower one in degrees, within half their combined orbs (deeptamsha).", detail: pair.ithasala ? `${n(pair.fast)} (faster, ${degInSign(planet(c, pair.fast).lon).toFixed(1)}°) applies to ${n(pair.slow)} (${degInSign(planet(c, pair.slow).lon).toFixed(1)}°) by ${asp}; ${pair.gap.toFixed(1)}° to go within an orb of ${pair.orb}°${pair.purna ? " — Purna (complete) Ithasala" : ""}.` : `Not formed — ${asp}${pair.aspect ? `; gap ${pair.gap.toFixed(1)}°, orb ${pair.orb}°` : ""}.` }, pair.ithasala ? (pair.aspect?.friendly === false ? 2 : 3) : 0);
    add({ name: "Ishrafa", present: pair.ishrafa, effect: "bad", rule: "The faster planet has already passed the slower one in degrees — a separating aspect.", detail: pair.ishrafa ? `${n(pair.fast)} has moved ${(-pair.gap).toFixed(1)}° past ${n(pair.slow)} — the opportunity may have passed or efforts so far have not borne fruit.` : "Not formed." }, -2);
    add({ name: "Tambira (future Ithasala)", present: pair.future, effect: "good", rule: "The faster planet is in the last degrees of its sign and will form Ithasala on entering the next sign.", detail: pair.future ? `${n(pair.fast)} will reach a Tajik aspect with ${n(pair.slow)} after changing sign — success later, after a change of circumstances.` : "Not formed." }, 1);
    if (pair.ithasala && pair.aspect?.friendly === false) reasons.push("The Ithasala is through an inimical aspect — success comes with effort or friction.");
  }

  const linked = Boolean(pair?.ithasala) || same;

  // Nakta and Yamaya — transfer and collection of light.
  if (pair && !pair.ithasala) {
    const nakta = TAJIK_PLANETS.find((p) => p !== LL && p !== KL && faster(p, LL) && faster(p, KL) && tajikPair(c, p, LL).ithasala && tajikPair(c, p, KL).ithasala);
    add({ name: "Nakta", present: Boolean(nakta), effect: "good", rule: "No direct Ithasala, but a faster planet forms Ithasala with both lords and carries the light between them.", detail: nakta ? `${n(nakta)} links ${n(LL)} and ${n(KL)} — success through an intermediary person.` : "Not formed." }, 2);
    const yamaya = TAJIK_PLANETS.find((p) => p !== LL && p !== KL && faster(LL, p) && faster(KL, p) && tajikPair(c, LL, p).ithasala && tajikPair(c, KL, p).ithasala);
    add({ name: "Yamaya", present: Boolean(yamaya), effect: "good", rule: "No direct Ithasala, but both lords apply to a slower planet that collects their light.", detail: yamaya ? `${n(yamaya)} collects the light of ${n(LL)} and ${n(KL)} — success through a senior or influential person.` : "Not formed." }, 2);
  }

  // Manau — malefic obstruction.
  if (pair?.ithasala) {
    const spoiler = (["Ma", "Sa"] as PlanetId[]).find((m) => m !== LL && m !== KL && [LL, KL].some((x) => {
      const asp = tajikAspect(planet(c, m).sign, planet(c, x).sign);
      return asp && asp.friendly === false && Math.abs(degInSign(planet(c, m).lon) - degInSign(planet(c, x).lon)) <= orbOf(m, x);
    }));
    add({ name: "Manau", present: Boolean(spoiler), effect: "bad", rule: "Mars or Saturn casts an inimical aspect within orb on either lord while Ithasala is forming.", detail: spoiler ? `${n(spoiler)} obstructs the Ithasala — expect opposition or a spoiler.` : "Not formed." }, -2);

    // Kamboola / Khallasara — the Moon's role.
    const moonLink = [LL, KL].filter((x) => x !== "Mo" && tajikPair(c, "Mo", x).ithasala);
    const moonInvolved = LL === "Mo" || KL === "Mo";
    if (!moonInvolved) {
      add({ name: "Kamboola", present: moonLink.length > 0, effect: "good", rule: "The Moon also forms Ithasala with the Lagna lord or karya lord while they are in Ithasala.", detail: moonLink.length ? `The Moon applies to ${moonLink.map(n).join(" and ")} — the result is strengthened.` : "Not formed." }, 1);
      add({ name: "Khallasara", present: moonLink.length === 0 && !TAJIK_PLANETS.some((p) => p !== "Mo" && tajikPair(c, "Mo", p).ithasala), effect: "bad", rule: "The Moon forms no Ithasala with any planet (void of course) while the lords are in Ithasala.", detail: "The Moon is void of applying aspects — the matter may lose momentum." }, -1);
    }

    // Radda — a lord is retrograde, combust or debilitated.
    const broken = [LL, KL].filter((x) => !isNode(x) && (planet(c, x).retro || combust(c, x) || planet(c, x).dignity === "Debilitated"));
    add({ name: "Radda", present: broken.length > 0, effect: "bad", rule: "A lord in Ithasala is retrograde, combust or debilitated, so it cannot deliver.", detail: broken.length ? `${broken.map((x) => `${n(x)} (${[planet(c, x).retro && "retrograde", combust(c, x) && "combust", planet(c, x).dignity === "Debilitated" && "debilitated"].filter(Boolean).join(", ")})`).join(" and ")} — promised, but blocked or reversed.` : "Not formed." }, -2);

    // Duphali-kuttha — slower planet strong, faster weak.
    const dk = pair && strong(c, pair.slow) && weak(c, pair.fast);
    add({ name: "Duphali-kuttha", present: Boolean(dk), effect: "good", rule: "In Ithasala, the slower planet is strong (own, exalted or moolatrikona) and the faster one weak.", detail: dk ? `${n(pair!.slow)} is strong enough to carry the weaker ${n(pair!.fast)} — success with help.` : "Not formed." }, 1);
  }

  // Kuttha / Durapha — strength of the two lords.
  const kut = [LL, KL].filter((x) => [1, 4, 7, 10].includes(c.signHouseOf[x]) && !weak(c, x));
  add({ name: "Kuttha", present: kut.length > 0, effect: "good", rule: "A lord is in an angle and not afflicted.", detail: kut.length ? `${kut.map(n).join(" and ")} in an angle — strength to act.` : "Neither lord is unafflicted in an angle." }, 1);
  const dur = [LL, KL].filter((x) => weak(c, x));
  add({ name: "Durapha", present: dur.length > 0, effect: "bad", rule: "A lord is in the 6th, 8th or 12th, debilitated, combust or retrograde.", detail: dur.length ? `${dur.map(n).join(" and ")} afflicted — weakness or loss of control over the matter.` : "Neither lord is afflicted." }, -1);

  // Karya lord placement and the Moon.
  const klHouse = c.signHouseOf[KL];
  if ([1, 4, 5, 7, 9, 10, 11].includes(klHouse)) { score += 1; reasons.push(`The karya lord ${n(KL)} is well placed in house ${klHouse} from the Prashna Lagna.`); }
  if ([6, 8, 12].includes(klHouse)) { score -= 1; reasons.push(`The karya lord ${n(KL)} sits in house ${klHouse}, a difficult house.`); }
  const moonAsp = tajikAspect(planet(c, "Mo").sign, planet(c, KL).sign);
  if (KL !== "Mo" && moonAsp?.friendly) { score += 1; reasons.push(`The Moon aspects the karya lord in friendship (${moonAsp.label.split(" — ")[0]}).`); }

  let verdict: Verdict;
  if (!linked && !yogas.some((y) => y.present && (y.name === "Nakta" || y.name === "Yamaya" || y.name.startsWith("Tambira")))) verdict = score >= 2 ? "mixed" : "unlikely";
  else if (score >= 4) verdict = "yes";
  else if (score >= 2) verdict = "likely";
  else if (score >= 0) verdict = "mixed";
  else verdict = "unlikely";
  const helper = yogas.some((y) => y.present && (y.name === "Nakta" || y.name === "Yamaya" || y.name.startsWith("Tambira")));
  if (!linked) reasons.unshift(helper
    ? `${n(LL)} (Lagna lord) and ${n(KL)} (lord of house ${house}) form no direct Ithasala, but another yoga links them.`
    : `${n(LL)} (Lagna lord) and ${n(KL)} (lord of house ${house}) form no Ithasala, and no planet transfers or collects their light.`);
  else if (pair?.ithasala) reasons.unshift(`${n(LL)} (Lagna lord) and ${n(KL)} (lord of house ${house}) are in Ithasala — the classical sign that the matter can be accomplished.`);
  for (const y of yogas) if (y.present && y.name !== "Ithasala") reasons.push(`${y.name}: ${y.detail}`);
  return { lagnaLord: LL, karyaLord: KL, karyaHouse: house, karyaSign, pair, yogas, verdict, reasons, score };
}

/** All Tajik aspects between the seven planets, for the aspect grid. */
export function tajikAspectList(c: ChartData) {
  const out: PairRelation[] = [];
  for (let i = 0; i < TAJIK_PLANETS.length; i++)
    for (let j = i + 1; j < TAJIK_PLANETS.length; j++) {
      const r = tajikPair(c, TAJIK_PLANETS[i], TAJIK_PLANETS[j]);
      if (r.aspect) out.push(r);
    }
  return out;
}
