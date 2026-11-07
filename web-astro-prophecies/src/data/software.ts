import type { BirthInput } from "@/lib/astro/time";

/** The software modules shown in the Software menu, hub and home page. */
export interface SoftwareModule { id: string; name: string; sub: string; path: string; icon: string; studio: boolean; blurb: string }
export const SOFTWARE_MODULES: SoftwareModule[] = [
  { id: "astrology", name: "Astrology", sub: "Jyotish Studio", path: "/software/astrology", icon: "monitor", studio: true, blurb: "Kundli, divisional charts, dashas, chakras, yogas and full calculation settings in a desktop-style window." },
  { id: "varshaphal", name: "Varshaphal", sub: "Varshaphal Studio · annual chart", path: "/software/varshaphal", icon: "sun", studio: true, blurb: "Annual solar-return Kundli for any year with year arrows: Varsha Lagna, Muntha, year lord, Mudda dasha, Tajik yogas, Sahams and month-by-month charts." },
  { id: "lalkitab", name: "Lal Kitab", sub: "Lal Kitab Studio · remedies", path: "/software/lalkitab", icon: "leaf", studio: true, blurb: "Lal Kitab Kundli with fixed houses, planet-in-house results, debts, sleeping planets, maturity ages and a free and paid remedy plan for every matter in your chart." },
  { id: "matching", name: "Match Making", sub: "Match Making Studio", path: "/software/matching", icon: "heart", studio: true, blurb: "Ashtakoota Guna Milan, South Indian Dashakoota (Porutham), Mangal, Nadi and Bhakoot doshas with cancellations, chart-to-chart links beyond the gunas, a shortlist from your saved charts, saved matches and a printable report." },
  { id: "prashna", name: "Prashna", sub: "Prashna Studio · Tajik & KP", path: "/software/prashna", icon: "help", studio: true, blurb: "Cast a chart for the question: Tajik yogas and Ithasala, KP cuspal sub lord with the 1–249 number, ruling planets and a question log." },
  { id: "kp", name: "KP System", sub: "KP Studio", path: "/software/kp", icon: "grid", studio: true, blurb: "Placidus cusps with star, sub and sub-sub lords, four-level significators, matter checks, ruling planets and the 249 table." },
  { id: "nadi", name: "Nadi", sub: "Nadi Studio · planet links", path: "/software/nadi", icon: "leaf", studio: true, blurb: "Bhrigu Nandi Nadi style planet links, karakas, Jupiter year-by-year progression, Jupiter and Saturn transit links and the Bhrigu Bindu." },
  { id: "numerology", name: "Numerology", sub: "Numerology Studio", path: "/software/numerology", icon: "hash", studio: true, blurb: "Core numbers, name correction, business names, Lo Shu grid with predictions, forecasts, compatibility and compound numbers." },
  { id: "vastu", name: "Vastu & Feng Shui", sub: "Vastu & Feng Shui Studio", path: "/software/vastu", icon: "home", studio: true, blurb: "16-zone wheel, room checker with home score, Kua directions, flying stars, Bagua, plot analysis, compass and a remedy plan." },
  { id: "tarot", name: "Tarot", sub: "Tarot Studio · for reflection", path: "/software/tarot", icon: "cards", studio: true, blurb: "Reading table with a fanned deck, 10 spreads, daily card, 78-card library, journal, birth cards and a quiz." },
  { id: "western", name: "Western", sub: "Western Astrology Studio", path: "/software/western", icon: "sun", studio: true, blurb: "Tropical natal wheel, aspect grid, transits, progressions, solar return, synastry and chart balance." },
  { id: "chinese", name: "Chinese BaZi", sub: "BaZi Four Pillars", path: "/software/chinese", icon: "yin", studio: true, blurb: "Pillars with hidden stems and Ten Gods, Day Master strength, luck pillars, yearly forecast and compatibility." },
  { id: "graphology", name: "Graphology", sub: "Graphology Studio · signature", path: "/software/graphology", icon: "pen", studio: true, blurb: "Upload a signature and see its strokes, slant, baseline and symbols read against the traditional signature-symbolism catalogue, with a gentle life-area scorecard." },
  { id: "palmistry", name: "Palmistry", sub: "Palmistry Studio · both hands", path: "/software/palmistry", icon: "hand", studio: true, blurb: "Upload both palms, mark four points, and see the classical lines and mounts overlaid with a gentle reading, life-area scorecard and approximate timing windows. Photos never leave your device." },
  { id: "hellenistic", name: "Hellenistic", sub: "Hellenistic Studio", path: "/software/hellenistic", icon: "column", studio: true, blurb: "Sect, seven Lots, essential dignities, whole-sign places, profections, zodiacal releasing and firdaria." },
];

export type BuildState = "ready" | "partial" | "building";
/** Studio tabs and their honest build state. */
export const STUDIO_FEATURES: { tab: string; title: string; state: BuildState; badge: string; points: string[] }[] = [
  { tab: "kundli", title: "Main Kundli", state: "ready", badge: "", points: ["D1 Rasi, D9 Navamsa and D1-Chalit side by side", "Planet positions in degrees, minutes and seconds with nakshatra, pada, dignity and karakas", "Sarvashtakavarga chart and per-sign totals", "Past, running and upcoming Mahadashas with dates", "Running MD / AD / PD / Sookshma / Prana with progress"] },
  { tab: "divisional", title: "All divisional charts", state: "ready", badge: "", points: ["All 16 Shodashavarga charts plus Bhava Chalit on one screen", "Click any sign to rotate; double-click to ask the AI"] },
  { tab: "dasha", title: "Dasha", state: "ready", badge: "13 systems", points: ["Five levels deep: click a period to open its sub-periods", "Vimshottari, Ashtottari, Yogini, Kalachakra, Chara, Narayana, Drig, Sudarshana and more"] },
  { tab: "chakras", title: "Chakras", state: "ready", badge: "10 chakras", points: ["Sarvatobhadra, Kota, Sudarshana, Shatapada, Trinadi and Sapta Nadi", "Chandra Kalanala, Kurma, Kakshya and Nakshatra Dik, each with its classical method note"] },
  { tab: "yogas", title: "Yogas", state: "ready", badge: "Vedic & Tajik", points: ["Vedic yogas detected from the chart with their classical conditions and predictions", "Tajik yogas with their meaning for the question"] },
  { tab: "settings", title: "Settings", state: "ready", badge: "", points: ["Ayanamsa, house system, nodes, 7 or 8 karakas, lunar month", "Chart styles, planet labels, colour schemes, text size, printouts"] },
];

/** A birth record for this very moment at a place, in that place's clock. */
export function nowBirth(place: { place: string; lat: number; lon: number; tz: string }): BirthInput {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: place.tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { name: "Chart for now", date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}`, timeUnknown: false, place: place.place, lat: place.lat, lon: place.lon, tz: place.tz, tzMode: "zone" };
}
