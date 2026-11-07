// Drik-style Panchang extras: Hindu month and samvat, more muhurtas, Lagna table,
// Tarabalam / Chandrabalam, a month calendar, yearly vrat/festival-day lists,
// eclipses, sign ingresses and retrograde stations. All deterministic.
import * as A from "astronomy-engine";
import { norm360, NAKSHATRAS, SIGNS, TITHIS, type PlanetId } from "./constants";
import { siderealMoonSun, tropicalLongitude, ascendantAt, type Ayanamsa } from "./engine";
import { zoneOffsetMinutes } from "./time";
import type { Period } from "./panchang";

export const LUNAR_MONTHS = ["Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada", "Ashwin", "Kartika", "Margashirsha", "Pausha", "Magha", "Phalguna"];
const RITU = ["Vasanta", "Grishma", "Varsha", "Sharad", "Hemanta", "Shishira"];
const SAMVATSARA = ["Prabhava", "Vibhava", "Shukla", "Pramoda", "Prajapati", "Angirasa", "Shrimukha", "Bhava", "Yuva", "Dhatri", "Ishvara", "Bahudhanya", "Pramathi", "Vikrama", "Vrisha", "Chitrabhanu", "Svabhanu", "Tarana", "Parthiva", "Vyaya", "Sarvajit", "Sarvadhari", "Virodhi", "Vikriti", "Khara", "Nandana", "Vijaya", "Jaya", "Manmatha", "Durmukhi", "Hevilambi", "Vilambi", "Vikari", "Sharvari", "Plava", "Shubhakrit", "Shobhakrit", "Krodhi", "Vishvavasu", "Parabhava", "Plavanga", "Kilaka", "Saumya", "Sadharana", "Virodhikrit", "Paridhavi", "Pramadi", "Ananda", "Rakshasa", "Nala", "Pingala", "Kalayukti", "Siddharthi", "Raudra", "Durmati", "Dundubhi", "Rudhirodgari", "Raktakshi", "Krodhana", "Akshaya"];

const DAY = 86400000;
const ayanOff = (d: Date, ayan: Ayanamsa) => norm360(tropicalLongitude(A.Body.Sun, d) - siderealMoonSun(d, ayan).sun);
export const siderealLon = (body: A.Body, d: Date, ayan: Ayanamsa = "lahiri") => norm360(tropicalLongitude(body, d) - ayanOff(d, ayan));
const sunSid = (d: Date) => siderealMoonSun(d).sun;

/* ───── Calendar: month, samvat, ritu, ayana ───── */

export interface HinduDate {
  amanta: string; purnimanta: string; adhika: boolean; paksha: "Shukla" | "Krishna";
  vikram: number; shaka: number; samvatsara: string; ritu: string; ayana: string;
  sunSign: number; moonSign: number;
}

export function hinduDate(at: Date): HinduDate {
  const phase = A.MoonPhase(at);
  const nm = A.SearchMoonPhase(0, new Date(at.getTime() - (phase / 360) * 29.53 * DAY - 2 * DAY), 5)?.date ?? A.SearchMoonPhase(0, new Date(at.getTime() - 31 * DAY), 31)!.date;
  const nextNew = A.SearchMoonPhase(0, new Date(nm.getTime() + DAY), 32)!.date;
  const s0 = Math.floor(sunSid(nm) / 30), s1 = Math.floor(sunSid(nextNew) / 30);
  const idx = (s0 + 1) % 12;
  const adhika = s0 === s1;
  const paksha = phase < 180 ? "Shukla" : "Krishna";
  const purn = paksha === "Krishna" && !adhika ? (idx + 1) % 12 : idx;
  const gy = new Date(at.getTime()).getUTCFullYear();
  const gm = new Date(at.getTime()).getUTCMonth() + 1;
  const vikram = gm <= 4 && idx >= 9 ? gy + 56 : gy + 57;
  const shaka = vikram - 135;
  const trop = tropicalLongitude(A.Body.Sun, at);
  return {
    amanta: LUNAR_MONTHS[idx], purnimanta: LUNAR_MONTHS[purn], adhika, paksha, vikram, shaka,
    samvatsara: SAMVATSARA[((shaka + 11) % 60 + 60) % 60],
    ritu: RITU[Math.floor(idx / 2)],
    ayana: trop >= 270 || trop < 90 ? "Uttarayana" : "Dakshinayana",
    sunSign: Math.floor(sunSid(at) / 30), moonSign: Math.floor(siderealMoonSun(at).moon / 30),
  };
}

/* ───── More muhurtas ───── */

// Dur Muhurtam: [day muhurtas (1–15), night muhurtas (1–15)] by weekday (Sun = 0).
const DUR: [number[], number[]][] = [[[14], []], [[9, 12], []], [[4], [7]], [[8], []], [[6, 12], []], [[4, 9], []], [[1, 2], []]];

export function extraMuhurtas(sunrise: Date, sunset: Date, nextSunrise: Date, weekday: number): { good: Period[]; bad: Period[] } {
  const dayM = (sunset.getTime() - sunrise.getTime()) / 15;
  const nightM = (nextSunrise.getTime() - sunset.getTime()) / 15;
  const dm = (n: number, name: string): Period => ({ name, start: new Date(sunrise.getTime() + (n - 1) * dayM), end: new Date(sunrise.getTime() + n * dayM) });
  const nmu = (n: number, name: string): Period => ({ name, start: new Date(sunset.getTime() + (n - 1) * nightM), end: new Date(sunset.getTime() + n * nightM) });
  const [d, n] = DUR[weekday];
  const bad = [...d.map((k) => dm(k, "Dur Muhurtam")), ...n.map((k) => nmu(k, "Dur Muhurtam (night)"))];
  const good: Period[] = [
    { name: "Pratah Sandhya", start: new Date(sunrise.getTime() - 72 * 60000), end: sunrise },
    dm(11, "Vijaya Muhurta"),
    { name: "Godhuli Muhurta", start: new Date(sunset.getTime() - 12 * 60000), end: new Date(sunset.getTime() + 12 * 60000) },
    { name: "Sayahna Sandhya", start: sunset, end: new Date(sunset.getTime() + 72 * 60000) },
    nmu(8, "Nishita Muhurta"),
  ];
  return { good, bad };
}

/* ───── Lagna table ───── */

export function lagnaTable(sunrise: Date, nextSunrise: Date, lat: number, lon: number): { sign: number; start: Date; end: Date }[] {
  const asc = (t: number) => Math.floor(ascendantAt(new Date(t), lat, lon) / 30);
  const out: { sign: number; start: Date; end: Date }[] = [];
  const end = nextSunrise.getTime();
  let t = sunrise.getTime();
  let cur = asc(t);
  let start = t;
  const step = 5 * 60000;
  while (t < end) {
    const t1 = Math.min(t + step, end);
    const s1 = asc(t1);
    if (s1 !== cur) {
      let lo = t, hi = t1;
      for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (asc(m) === cur) lo = m; else hi = m; }
      out.push({ sign: cur, start: new Date(start), end: new Date(hi) });
      cur = s1; start = hi;
    }
    t = t1;
  }
  out.push({ sign: cur, start: new Date(start), end: new Date(end) });
  return out;
}

/* ───── Tarabalam & Chandrabalam ───── */

export const TARAS = [
  { name: "Janma", good: null }, { name: "Sampat", good: true }, { name: "Vipat", good: false },
  { name: "Kshema", good: true }, { name: "Pratyari", good: false }, { name: "Sadhana", good: true },
  { name: "Naidhana", good: false }, { name: "Mitra", good: true }, { name: "Param Mitra", good: true },
] as const;

export function tarabalam(dayNak: number) {
  return NAKSHATRAS.map((name, birth) => {
    const tara = (((dayNak - birth) % 27) + 27) % 27 % 9;
    return { birth, name, tara: TARAS[tara].name, good: TARAS[tara].good };
  });
}

/** Moon in 1, 3, 6, 7, 10 or 11 from the birth rashi gives Chandrabalam. */
export function chandrabalam(moonSign: number) {
  return SIGNS.map((name, birth) => {
    const h = (((moonSign - birth) % 12) + 12) % 12 + 1;
    return { birth, name, house: h, good: [1, 3, 6, 7, 10, 11].includes(h) };
  });
}

/* ───── Month calendar ───── */

export function sunriseOn(y: number, m: number, d: number, lat: number, lon: number, tz: string): Date {
  const guess = Date.UTC(y, m, d, 0);
  const midnight = new Date(guess - zoneOffsetMinutes(tz, guess) * 60000);
  return A.SearchRiseSet(A.Body.Sun, new A.Observer(lat, lon, 0), +1, midnight, 1)?.date ?? new Date(midnight.getTime() + 6 * 3600000);
}

export interface CalDay { day: number; weekday: number; tithi: number; tithiName: string; paksha: "Shukla" | "Krishna"; nak: number; tags: string[] }

const tithiAt = (d: Date) => Math.floor(norm360(A.MoonPhase(d)) / 12);
export const tithiLabel = (i: number) => (i === 14 ? "Purnima" : i === 29 ? "Amavasya" : TITHIS[i % 15]);

export function monthCalendar(y: number, m: number, lat: number, lon: number, tz: string, events: YearEvent[]): CalDay[] {
  const n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const days: CalDay[] = [];
  for (let d = 1; d <= n; d++) {
    const sr = sunriseOn(y, m, d, lat, lon, tz);
    const ti = tithiAt(sr);
    const nak = Math.floor(siderealMoonSun(sr).moon / (360 / 27));
    const key = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    days.push({ day: d, weekday: new Date(Date.UTC(y, m, d)).getUTCDay(), tithi: ti, tithiName: tithiLabel(ti), paksha: ti < 15 ? "Shukla" : "Krishna", nak, tags: events.filter((e) => e.date === key).map((e) => e.short) });
  }
  return days;
}

/* ───── Yearly lists ───── */

export interface YearEvent { kind: "ekadashi" | "purnima" | "amavasya" | "sankranti"; date: string; title: string; short: string; at: Date; month: string }

function localKey(d: Date, tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Calendar date whose sunrise falls inside the tithi (udaya tithi); a skipped (kshaya) tithi takes its start day. */
function udayaDate(start: Date, end: Date, lat: number, lon: number, tz: string): string {
  const obs = new A.Observer(lat, lon, 0);
  const sr = A.SearchRiseSet(A.Body.Sun, obs, +1, start, 2)?.date;
  if (sr && sr.getTime() < end.getTime()) return localKey(sr, tz);
  return localKey(start, tz);
}

export function yearEvents(year: number, lat: number, lon: number, tz: string): YearEvent[] {
  const from = new Date(Date.UTC(year, 0, 1) - 20 * DAY);
  const to = new Date(Date.UTC(year + 1, 0, 1) + 2 * DAY);
  const out: YearEvent[] = [];
  const tithiEvents: [number, YearEvent["kind"], string, string][] = [
    [120, "ekadashi", "Shukla Ekadashi", "Ekadashi"], [300, "ekadashi", "Krishna Ekadashi", "Ekadashi"],
    [168, "purnima", "Purnima", "Purnima"], [348, "amavasya", "Amavasya", "Amavasya"],
  ];
  for (const [ang, kind, title, short] of tithiEvents) {
    let t = from;
    for (;;) {
      const s = A.SearchMoonPhase(ang, t, 40);
      if (!s || s.date.getTime() > to.getTime()) break;
      const e = A.SearchMoonPhase((ang + 12) % 360, s.date, 3)!.date;
      const date = udayaDate(s.date, e, lat, lon, tz);
      if (date.startsWith(String(year))) out.push({ kind, date, title, short, at: s.date, month: hinduDate(s.date).amanta });
      t = new Date(s.date.getTime() + 20 * DAY);
    }
  }
  for (const s of ingresses(A.Body.Sun, from, to)) {
    const date = localKey(s.at, tz);
    if (date.startsWith(String(year))) out.push({ kind: "sankranti", date, title: `${SANKRANTI[s.to]} Sankranti`, short: "Sankranti", at: s.at, month: SIGNS[s.to] });
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

const SANKRANTI = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];

/* ───── Ingresses & retrograde stations ───── */

const BODY: Record<string, A.Body> = { Su: A.Body.Sun, Mo: A.Body.Moon, Ma: A.Body.Mars, Me: A.Body.Mercury, Ju: A.Body.Jupiter, Ve: A.Body.Venus, Sa: A.Body.Saturn };

function ingresses(body: A.Body, from: Date, to: Date, stepDays = 1) {
  const out: { at: Date; from: number; to: number }[] = [];
  let t = from.getTime();
  let s = Math.floor(siderealLon(body, from) / 30);
  while (t < to.getTime()) {
    const t1 = t + stepDays * DAY;
    const s1 = Math.floor(siderealLon(body, new Date(t1)) / 30);
    if (s1 !== s) {
      let lo = t, hi = t1;
      for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (Math.floor(siderealLon(body, new Date(m)) / 30) === s) lo = m; else hi = m; }
      out.push({ at: new Date(hi), from: s, to: s1 });
      s = s1;
    }
    t = t1;
  }
  return out;
}

export interface TransitEvent { planet: PlanetId; at: Date; text: string; kind: "ingress" | "retro" | "direct" }

export function yearTransits(year: number): TransitEvent[] {
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));
  const out: TransitEvent[] = [];
  for (const id of ["Su", "Ma", "Me", "Ju", "Ve", "Sa"] as PlanetId[]) {
    for (const g of ingresses(BODY[id], from, to)) out.push({ planet: id, at: g.at, kind: "ingress", text: `enters ${SIGNS[g.to]}${(g.to - g.from + 12) % 12 === 11 ? " (retrograde)" : ""}` });
    if (id === "Su") continue;
    const speed = (t: number) => norm360(tropicalLongitude(BODY[id], new Date(t + DAY / 2)) - tropicalLongitude(BODY[id], new Date(t - DAY / 2)) + 180) - 180;
    let t = from.getTime(), v = speed(t);
    while (t < to.getTime()) {
      const t1 = t + DAY, v1 = speed(t1);
      if ((v < 0) !== (v1 < 0)) {
        let lo = t, hi = t1;
        for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if ((speed(m) < 0) === (v < 0)) lo = m; else hi = m; }
        const at = new Date(hi);
        out.push({ planet: id, at, kind: v1 < 0 ? "retro" : "direct", text: `${v1 < 0 ? "turns retrograde" : "turns direct"} in ${SIGNS[Math.floor(siderealLon(BODY[id], at) / 30)]}` });
      }
      t = t1; v = v1;
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/* ───── Eclipses ───── */

export interface EclipseEvent { kind: "Solar" | "Lunar"; type: string; peak: Date; visible: boolean | null; note: string }

export function yearEclipses(year: number, lat: number, lon: number): EclipseEvent[] {
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));
  const obs = new A.Observer(lat, lon, 0);
  const out: EclipseEvent[] = [];
  let l = A.SearchLunarEclipse(from);
  while (l.peak.date.getTime() < to.getTime()) {
    const alt = A.Horizon(l.peak, obs, ...radec(A.Body.Moon, l.peak, obs), "normal").altitude;
    const type = l.kind.charAt(0).toUpperCase() + l.kind.slice(1);
    out.push({ kind: "Lunar", type, peak: l.peak.date, visible: alt > 0, note: alt > 0 ? "Moon above the horizon at mid-eclipse" : "Moon below the horizon at mid-eclipse" });
    l = A.NextLunarEclipse(l.peak);
  }
  let s = A.SearchGlobalSolarEclipse(from);
  while (s.peak.date.getTime() < to.getTime()) {
    let visible = false, note = "Not visible from this city";
    try {
      const loc = A.SearchLocalSolarEclipse(new Date(s.peak.date.getTime() - 2 * DAY), obs);
      if (Math.abs(loc.peak.time.date.getTime() - s.peak.date.getTime()) < 2 * DAY && loc.peak.altitude > 0) {
        visible = true;
        note = `Seen as ${loc.kind} from this city, ${Math.round(loc.obscuration * 100)}% of the Sun covered`;
      }
    } catch { /* no local eclipse */ }
    const type = s.kind.charAt(0).toUpperCase() + s.kind.slice(1);
    out.push({ kind: "Solar", type, peak: s.peak.date, visible, note });
    s = A.NextGlobalSolarEclipse(s.peak);
  }
  return out.sort((a, b) => a.peak.getTime() - b.peak.getTime());
}

function radec(body: A.Body, t: A.AstroTime, obs: A.Observer): [number, number] {
  const eq = A.Equator(body, t, obs, true, true);
  return [eq.ra, eq.dec];
}
