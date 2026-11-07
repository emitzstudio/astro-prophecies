// Static reference tables used by the deterministic calculation engine.
// Every table here is classical, public-domain knowledge.

export const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
] as const;

export const SIGNS_SANSKRIT = [
  "Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
  "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena",
] as const;

export const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

export const SIGN_SHORT = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];

export type PlanetId = "Su" | "Mo" | "Ma" | "Me" | "Ju" | "Ve" | "Sa" | "Ra" | "Ke" | "Ur" | "Ne" | "Pl";

export const PLANET_NAMES: Record<PlanetId, string> = {
  Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus",
  Sa: "Saturn", Ra: "Rahu", Ke: "Ketu", Ur: "Uranus", Ne: "Neptune", Pl: "Pluto",
};

export const PLANET_SANSKRIT: Record<PlanetId, string> = {
  Su: "Surya", Mo: "Chandra", Ma: "Mangala", Me: "Budha", Ju: "Guru", Ve: "Shukra",
  Sa: "Shani", Ra: "Rahu", Ke: "Ketu", Ur: "Uranus", Ne: "Neptune", Pl: "Pluto",
};

export const PLANET_GLYPHS: Record<PlanetId, string> = {
  Su: "☉", Mo: "☽", Ma: "♂", Me: "☿", Ju: "♃", Ve: "♀", Sa: "♄", Ra: "☊", Ke: "☋", Ur: "♅", Ne: "♆", Pl: "♇",
};

export const VEDIC_PLANETS: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];
export const SEVEN_PLANETS: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];

/** Sign rulership (0 = Aries). */
export const SIGN_LORDS: PlanetId[] = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"];

/** Exaltation sign and deep-exaltation degree (sidereal, classical). */
export const EXALTATION: Partial<Record<PlanetId, { sign: number; deg: number }>> = {
  Su: { sign: 0, deg: 10 }, Mo: { sign: 1, deg: 3 }, Ma: { sign: 9, deg: 28 }, Me: { sign: 5, deg: 15 },
  Ju: { sign: 3, deg: 5 }, Ve: { sign: 11, deg: 27 }, Sa: { sign: 6, deg: 20 },
};

export const OWN_SIGNS: Partial<Record<PlanetId, number[]>> = {
  Su: [4], Mo: [3], Ma: [0, 7], Me: [2, 5], Ju: [8, 11], Ve: [1, 6], Sa: [9, 10],
};

/** Naisargika (natural) relationships between planets. */
export const NATURAL_FRIENDS: Record<string, { friends: PlanetId[]; enemies: PlanetId[] }> = {
  Su: { friends: ["Mo", "Ma", "Ju"], enemies: ["Ve", "Sa"] },
  Mo: { friends: ["Su", "Me"], enemies: [] },
  Ma: { friends: ["Su", "Mo", "Ju"], enemies: ["Me"] },
  Me: { friends: ["Su", "Ve"], enemies: ["Mo"] },
  Ju: { friends: ["Su", "Mo", "Ma"], enemies: ["Me", "Ve"] },
  Ve: { friends: ["Me", "Sa"], enemies: ["Su", "Mo"] },
  Sa: { friends: ["Me", "Ve"], enemies: ["Su", "Mo", "Ma"] },
};

export const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
  "Uttara Bhadrapada", "Revati",
] as const;

/** Vimshottari order and years. */
export const DASHA_ORDER: PlanetId[] = ["Ke", "Ve", "Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me"];
export const DASHA_YEARS: Record<string, number> = { Ke: 7, Ve: 20, Su: 6, Mo: 10, Ma: 7, Ra: 18, Ju: 16, Sa: 19, Me: 17 };

export const nakshatraLord = (index: number): PlanetId => DASHA_ORDER[index % 9];

export const NAKSHATRA_DEITIES = [
  "Ashwini Kumaras", "Yama", "Agni", "Brahma", "Soma", "Rudra", "Aditi", "Brihaspati", "Nagas",
  "Pitris", "Bhaga", "Aryaman", "Savitar", "Tvashtar", "Vayu", "Indra-Agni", "Mitra", "Indra",
  "Nirriti", "Apas", "Vishvadevas", "Vishnu", "Vasus", "Varuna", "Aja Ekapada", "Ahir Budhnya", "Pushan",
];

export const TITHIS = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami",
  "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi",
];

export const YOGAS_PANCHANG = [
  "Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula",
  "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana",
  "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti",
];

export const VARAS = ["Ravivara (Sunday)", "Somavara (Monday)", "Mangalavara (Tuesday)", "Budhavara (Wednesday)", "Guruvara (Thursday)", "Shukravara (Friday)", "Shanivara (Saturday)"];
export const WEEKDAY_LORDS: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];

export const norm360 = (x: number) => ((x % 360) + 360) % 360;
export const signOf = (lon: number) => Math.floor(norm360(lon) / 30);
export const degInSign = (lon: number) => norm360(lon) % 30;

export function formatDeg(deg: number, withSeconds = false): string {
  const d = Math.floor(deg);
  const mFloat = (deg - d) * 60;
  const m = Math.floor(mFloat);
  const s = Math.floor((mFloat - m) * 60);
  return withSeconds ? `${d}°${String(m).padStart(2, "0")}′${String(s).padStart(2, "0")}″` : `${d}°${String(m).padStart(2, "0")}′`;
}

export function formatLon(lon: number): string {
  return `${formatDeg(degInSign(lon))} ${SIGN_SHORT[signOf(lon)]}`;
}
