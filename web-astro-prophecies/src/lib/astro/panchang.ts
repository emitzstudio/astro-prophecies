// Daily Panchang for a place: tithi, nakshatra, yoga, karana, vara, sunrise-based
// periods (Rahu Kalam, Yamaganda, Gulika, Abhijit), Choghadiya and Hora.
import * as A from "astronomy-engine";
import { norm360, TITHIS, NAKSHATRAS, YOGAS_PANCHANG, VARAS, WEEKDAY_LORDS, type PlanetId, nakshatraLord } from "./constants";
import { siderealMoonSun, type Ayanamsa } from "./engine";
import { zoneOffsetMinutes } from "./time";

const KARANA_MOVABLE = ["Bava", "Balava", "Kaulava", "Taitila", "Garaja", "Vanija", "Vishti (Bhadra)"];
export function karanaName(halfIndex: number): string {
  // halfIndex 0..59 across the lunar month
  if (halfIndex === 0) return "Kimstughna";
  if (halfIndex >= 57) return ["Shakuni", "Chatushpada", "Naga"][halfIndex - 57];
  return KARANA_MOVABLE[(halfIndex - 1) % 7];
}

type AngleFn = (d: Date) => number;
/** Find when angle function next reaches `target` (deg), searching forward up to `hours`. */
function nextCrossing(fn: AngleFn, from: Date, target: number, hours = 36): Date | null {
  const step = 3600000;
  let t0 = from.getTime();
  let d0 = norm360(fn(new Date(t0)) - target + 180) - 180;
  for (let i = 1; i <= hours; i++) {
    const t1 = from.getTime() + i * step;
    const d1 = norm360(fn(new Date(t1)) - target + 180) - 180;
    if (d0 < 0 && d1 >= 0) {
      let lo = t0, hi = t1;
      for (let k = 0; k < 30; k++) {
        const mid = (lo + hi) / 2;
        const dm = norm360(fn(new Date(mid)) - target + 180) - 180;
        if (dm < 0) lo = mid; else hi = mid;
      }
      return new Date(hi);
    }
    t0 = t1; d0 = d1;
  }
  return null;
}

export interface Period { name: string; start: Date; end: Date; quality?: string }

export interface Panchang {
  at: Date;
  tithi: { index: number; name: string; paksha: "Shukla" | "Krishna"; ends: Date | null };
  nakshatra: { index: number; name: string; pada: number; lord: PlanetId; ends: Date | null };
  yoga: { index: number; name: string; ends: Date | null };
  karana: { name: string; ends: Date | null };
  vara: string;
  weekday: number;
  sunrise: Date | null;
  sunset: Date | null;
  moonrise: Date | null;
  moonset: Date | null;
  moonIllumination: number;
  moonPhaseAngle: number;
  rahuKalam: Period | null;
  yamaganda: Period | null;
  gulika: Period | null;
  abhijit: Period | null;
  brahmaMuhurta: Period | null;
  choghadiya: Period[];
  hora: (Period & { lord: PlanetId })[];
}

const RAHU_PART = [8, 2, 7, 5, 6, 4, 3];
const YAMA_PART = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_PART = [7, 6, 5, 4, 3, 2, 1];
const CHOG_CYCLE = ["Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog"];
const CHOG_QUALITY: Record<string, string> = { Udveg: "Inauspicious", Char: "Neutral", Labh: "Good", Amrit: "Best", Kaal: "Inauspicious", Shubh: "Good", Rog: "Inauspicious" };
const CHOG_DAY_START = ["Udveg", "Amrit", "Rog", "Labh", "Shubh", "Char", "Kaal"];
const CHOG_NIGHT_START = ["Shubh", "Char", "Kaal", "Udveg", "Amrit", "Rog", "Labh"];
const HORA_ORDER: PlanetId[] = ["Su", "Ve", "Me", "Mo", "Sa", "Ju", "Ma"];

function localWeekday(d: Date, tz: string): number {
  const off = zoneOffsetMinutes(tz, d.getTime());
  return new Date(d.getTime() + off * 60000).getUTCDay();
}

function localMidnight(d: Date, tz: string): Date {
  const off = zoneOffsetMinutes(tz, d.getTime());
  const local = new Date(d.getTime() + off * 60000);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - off * 60000);
}

function parts(start: Date, end: Date, n: number): [Date, Date][] {
  const len = (end.getTime() - start.getTime()) / n;
  return Array.from({ length: n }, (_, i) => [new Date(start.getTime() + i * len), new Date(start.getTime() + (i + 1) * len)]);
}

export function computePanchang(at: Date, lat: number, lon: number, tz: string, ayan: Ayanamsa = "lahiri"): Panchang {
  const obs = new A.Observer(lat, lon, 0);
  const { sun, moon } = siderealMoonSun(at, ayan);
  const elong = norm360(moon - sun);
  const tithiIdx = Math.floor(elong / 12); // 0..29
  const nkIdx = Math.floor(moon / (360 / 27));
  const pada = Math.floor((moon % (360 / 27)) / (360 / 108)) + 1;
  const yogaIdx = Math.floor(norm360(sun + moon) / (360 / 27));
  const karIdx = Math.floor(elong / 6);

  const elongFn: AngleFn = (d) => { const s = siderealMoonSun(d, ayan); return norm360(s.moon - s.sun); };
  const moonFn: AngleFn = (d) => siderealMoonSun(d, ayan).moon;
  const yogaFn: AngleFn = (d) => { const s = siderealMoonSun(d, ayan); return norm360(s.moon + s.sun); };

  const midnight = localMidnight(at, tz);
  const sunrise = A.SearchRiseSet(A.Body.Sun, obs, +1, midnight, 1)?.date ?? null;
  const sunset = sunrise ? A.SearchRiseSet(A.Body.Sun, obs, -1, sunrise, 1)?.date ?? null : null;
  const nextSunrise = sunset ? A.SearchRiseSet(A.Body.Sun, obs, +1, sunset, 1)?.date ?? null : null;
  const moonrise = A.SearchRiseSet(A.Body.Moon, obs, +1, midnight, 1)?.date ?? null;
  const moonset = A.SearchRiseSet(A.Body.Moon, obs, -1, midnight, 1)?.date ?? null;
  const weekday = localWeekday(sunrise ?? at, tz);

  let rahu: Period | null = null, yama: Period | null = null, gulika: Period | null = null, abhijit: Period | null = null, brahma: Period | null = null;
  const chog: Period[] = [];
  const hora: (Period & { lord: PlanetId })[] = [];
  if (sunrise && sunset) {
    const day8 = parts(sunrise, sunset, 8);
    const pick = (arr: number[], name: string): Period => { const [s, e] = day8[arr[weekday] - 1]; return { name, start: s, end: e }; };
    rahu = pick(RAHU_PART, "Rahu Kalam");
    yama = pick(YAMA_PART, "Yamaganda");
    gulika = pick(GULIKA_PART, "Gulika Kalam");
    const m15 = parts(sunrise, sunset, 15)[7];
    abhijit = { name: "Abhijit Muhurta", start: m15[0], end: m15[1] };
    brahma = { name: "Brahma Muhurta", start: new Date(sunrise.getTime() - 96 * 60000), end: new Date(sunrise.getTime() - 48 * 60000) };
    let ci = CHOG_CYCLE.indexOf(CHOG_DAY_START[weekday]);
    day8.forEach(([s, e], i) => { const n = CHOG_CYCLE[(ci + i) % 7]; chog.push({ name: n, start: s, end: e, quality: `Day · ${CHOG_QUALITY[n]}` }); });
    if (nextSunrise) {
      ci = CHOG_CYCLE.indexOf(CHOG_NIGHT_START[weekday]);
      parts(sunset, nextSunrise, 8).forEach(([s, e], i) => { const n = CHOG_CYCLE[(ci + i) % 7]; chog.push({ name: n, start: s, end: e, quality: `Night · ${CHOG_QUALITY[n]}` }); });
      const hi = HORA_ORDER.indexOf(WEEKDAY_LORDS[weekday]);
      const hrs = [...parts(sunrise, sunset, 12), ...parts(sunset, nextSunrise, 12)];
      hrs.forEach(([s, e], i) => { const l = HORA_ORDER[(hi + i) % 7]; hora.push({ name: `Hora ${i + 1}`, start: s, end: e, lord: l }); });
    }
  }

  const illum = A.Illumination(A.Body.Moon, at);
  return {
    at,
    tithi: { index: tithiIdx, name: tithiIdx === 14 ? "Purnima" : tithiIdx === 29 ? "Amavasya" : TITHIS[tithiIdx % 15], paksha: tithiIdx < 15 ? "Shukla" : "Krishna", ends: nextCrossing(elongFn, at, ((tithiIdx + 1) * 12) % 360) },
    nakshatra: { index: nkIdx, name: NAKSHATRAS[nkIdx], pada, lord: nakshatraLord(nkIdx), ends: nextCrossing(moonFn, at, ((nkIdx + 1) * 360) / 27 % 360) },
    yoga: { index: yogaIdx, name: YOGAS_PANCHANG[yogaIdx], ends: nextCrossing(yogaFn, at, (((yogaIdx + 1) * 360) / 27) % 360) },
    karana: { name: karanaName(karIdx), ends: nextCrossing(elongFn, at, ((karIdx + 1) * 6) % 360, 20) },
    vara: VARAS[weekday],
    weekday,
    sunrise, sunset, moonrise, moonset,
    moonIllumination: illum.phase_fraction,
    moonPhaseAngle: A.MoonPhase(at),
    rahuKalam: rahu, yamaganda: yama, gulika, abhijit, brahmaMuhurta: brahma,
    choghadiya: chog, hora,
  };
}

export function moonPhaseName(angle: number): string {
  const a = norm360(angle);
  if (a < 10 || a >= 350) return "New Moon";
  if (a < 80) return "Waxing Crescent";
  if (a < 100) return "First Quarter";
  if (a < 170) return "Waxing Gibbous";
  if (a < 190) return "Full Moon";
  if (a < 260) return "Waning Gibbous";
  if (a < 280) return "Last Quarter";
  return "Waning Crescent";
}
