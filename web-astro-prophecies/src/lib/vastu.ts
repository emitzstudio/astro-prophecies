// Vastu Shastra and Feng Shui reference data and calculators. Descriptions are
// short original summaries of commonly taught guidance; schools differ.

export type Tone = "good" | "ok" | "bad";
export interface Zone { id: string; name: string; from: number; element: string; theme: string; suits: string; colours: string }

const Z = (id: string, name: string, i: number, element: string, theme: string, suits: string, colours: string): Zone => ({ id, name, from: (i * 22.5 - 11.25 + 360) % 360, element, theme, suits, colours });
/** 16 zones of 22.5°, clockwise from North. */
export const ZONES: Zone[] = [
  Z("N", "North", 0, "Water", "Money, new opportunities and career openings", "Living room, home office, safe, entrance", "Light greens, white"),
  Z("NNE", "North-north-east", 1, "Water", "Health, immunity and recovery", "Open space, medicines shelf, living area", "Light greens, white"),
  Z("NE", "North-east", 2, "Water", "Clarity, wisdom and spiritual focus", "Prayer room, meditation corner, water source", "White, pale yellow"),
  Z("ENE", "East-north-east", 3, "Air", "Recreation, play and refreshment", "Family lounge, play area", "Light green, cream"),
  Z("E", "East", 4, "Air", "Social connections and recognition", "Entrance, living room, windows for sunrise", "Green, wood tones"),
  Z("ESE", "East-south-east", 5, "Air", "Churning and anxiety — good for washing and grinding", "Washing machine, mixer, utility area", "Earthy greens"),
  Z("SE", "South-east", 6, "Fire", "Cash flow, cooking and energy", "Kitchen, electrical panels, generators", "Orange, red, pink"),
  Z("SSE", "South-south-east", 7, "Fire", "Strength, confidence and courage", "Kitchen, gym, workroom", "Orange, red"),
  Z("S", "South", 8, "Fire", "Fame, rest and relaxation", "Bedrooms, heavy walls, staircase", "Red, pink, terracotta"),
  Z("SSW", "South-south-west", 9, "Earth", "Disposal and letting go", "Toilet, store for discards", "Earth, ochre"),
  Z("SW", "South-west", 10, "Earth", "Stability, relationships and skills", "Master bedroom, heavy storage, overhead tank", "Yellow, earth tones"),
  Z("WSW", "West-south-west", 11, "Space", "Education, savings and learning", "Study, children's room, library", "White, cream, grey"),
  Z("W", "West", 12, "Space", "Gains and profits from effort", "Dining, children's room, store", "White, grey, metallic"),
  Z("WNW", "West-north-west", 13, "Space", "Release of negativity, detachment", "Toilet, store, laundry", "White, grey"),
  Z("NW", "North-west", 14, "Air", "Support, banking and help from others", "Guest room, garage, finished-goods store", "White, cream, silver"),
  Z("NNW", "North-north-west", 15, "Water", "Attraction, intimacy and pleasure", "Bedroom for couples, lounge", "White, light pink"),
];
export const zoneAt = (deg: number) => ZONES[Math.floor((((deg % 360) + 360) % 360 + 11.25) / 22.5) % 16];

export interface Room { id: string; label: string; good: string[]; ok: string[]; bad: string[]; free: string; low: string }
export const ROOMS: Room[] = [
  { id: "entrance", label: "Main entrance", good: ["N", "NNE", "NE", "E"], ok: ["NW", "NNW", "ENE", "SSE", "WNW", "W"], bad: ["SW", "SSW", "WSW", "ESE", "C"], free: "Keep the door clean, well lit and clutter-free; make sure it opens smoothly inward.", low: "Add a nameplate and a threshold strip; place a doormat in the zone's colour." },
  { id: "kitchen", label: "Kitchen", good: ["SE", "SSE"], ok: ["S", "NW", "E", "ESE"], bad: ["NE", "N", "NNE", "SW", "C"], free: "Cook facing east if you can; keep the stove away from the sink; keep the north-east of the kitchen light.", low: "Move the stove to the south-east corner of the kitchen; add warm tones (orange, red) near it." },
  { id: "master", label: "Master bedroom", good: ["SW"], ok: ["S", "SSW", "W", "WSW", "NNW"], bad: ["NE", "SE", "C"], free: "Sleep with your head to the south or east; keep the room uncluttered and the bed away from beams.", low: "Use earthy tones and a solid headboard; keep a pair of decorative items for harmony." },
  { id: "children", label: "Children's room", good: ["W", "WSW", "NW"], ok: ["N", "E", "S", "ENE"], bad: ["SE", "NE"], free: "Study desk facing north or east; keep screens out of the bed area.", low: "Add a study light and soft greens or creams." },
  { id: "guest", label: "Guest room", good: ["NW"], ok: ["WNW", "N", "W"], bad: ["SW", "NE"], free: "Keep it airy and ready; avoid storing heavy discarded items here.", low: "Light curtains and white or cream bedding." },
  { id: "living", label: "Living room", good: ["N", "E", "NE"], ok: ["NW", "NNE", "ENE", "W"], bad: ["SSW", "WNW"], free: "Keep heavier furniture to the south and west walls; leave the north-east open.", low: "Add a plant in the east and good daylight." },
  { id: "dining", label: "Dining", good: ["W"], ok: ["E", "N", "WSW", "S"], bad: ["SSW"], free: "Face east or north while eating where possible.", low: "A rectangular or square table is commonly preferred." },
  { id: "pooja", label: "Prayer / meditation", good: ["NE"], ok: ["N", "E", "NNE", "ENE"], bad: ["S", "SSW", "SW", "SE", "C"], free: "Keep it clean and quiet; avoid placing it under a staircase or sharing a wall with a toilet.", low: "A simple shelf facing east or west; a lamp lit in the evening." },
  { id: "study", label: "Study / library", good: ["WSW", "E", "NE", "N"], ok: ["W", "NNE"], bad: ["SSW", "SE"], free: "Sit facing north or east; keep the desk tidy and backed by a solid wall.", low: "Add a reading lamp and a bookshelf on the south or west wall." },
  { id: "office", label: "Home office", good: ["N"], ok: ["E", "W", "NE", "NW"], bad: ["SSW", "C"], free: "Face north while working; keep files and heavy cabinets to the south-west.", low: "A small plant or green accent on the north side." },
  { id: "toilet", label: "Toilet / WC", good: ["WNW", "SSW"], ok: ["ESE", "W", "NW", "S"], bad: ["NE", "N", "NNE", "SW", "E", "C"], free: "Keep the lid and door closed, use an exhaust fan and keep it dry and clean.", low: "Use light colours; a small bowl of sea salt (replaced weekly) is a common, inexpensive practice." },
  { id: "stairs", label: "Staircase", good: ["S", "SW", "W"], ok: ["SSW", "WSW", "NW", "SSE"], bad: ["NE", "N", "C"], free: "Keep it well lit and uncluttered; avoid storing junk under it.", low: "Steps turning clockwise when going up are commonly preferred." },
  { id: "store", label: "Heavy storage", good: ["SW"], ok: ["S", "W", "SSW", "WSW"], bad: ["NE", "N", "C"], free: "Move heavy items to the south and west; clear the north-east.", low: "Use closed cabinets in the south-west." },
  { id: "safe", label: "Safe / locker", good: ["N"], ok: ["SW"], bad: ["NE", "SE"], free: "Place it so the door opens towards the north.", low: "Keep it on a stable base; keep accounts organised inside." },
  { id: "ugtank", label: "Underground tank / borewell", good: ["NE", "N"], ok: ["E", "NNE"], bad: ["SW", "SE", "S", "C"], free: "Fix leaks promptly and keep the area clean.", low: "Relocation is costly — consult a qualified professional before any work." },
  { id: "ohtank", label: "Overhead water tank", good: ["SW"], ok: ["W", "S"], bad: ["NE", "SE", "C"], free: "Keep the tank clean and leak-free.", low: "Raise it on a platform in the south-west if being replaced anyway." },
  { id: "septic", label: "Septic tank", good: ["WNW", "NW"], ok: ["SSW"], bad: ["NE", "SW", "C"], free: "Maintain it regularly to avoid leaks and odours.", low: "Relocation is structural work — only during a planned renovation." },
  { id: "garage", label: "Garage / parking", good: ["NW", "SE"], ok: ["N", "S", "E"], bad: ["NE", "SW"], free: "Keep it tidy and avoid storing broken items.", low: "Park facing north or east where possible." },
];
export function rate(room: Room, zone: string): Tone { return room.good.includes(zone) ? "good" : room.bad.includes(zone) ? "bad" : room.ok.includes(zone) ? "ok" : "ok"; }

/* ───────── Kua (Eight Mansions) ───────── */

export const KUA_GROUP = (k: number) => ([1, 3, 4, 9].includes(k) ? "East" : "West");
export const KUA_DIRS: Record<number, [string, string, string, string, string, string, string, string]> = {
  1: ["SE", "E", "S", "N", "W", "NE", "NW", "SW"],
  2: ["NE", "W", "NW", "SW", "E", "SE", "S", "N"],
  3: ["S", "N", "SE", "E", "SW", "NW", "NE", "W"],
  4: ["N", "S", "E", "SE", "NW", "SW", "W", "NE"],
  6: ["W", "NE", "SW", "NW", "SE", "E", "N", "S"],
  7: ["NW", "SW", "NE", "W", "N", "S", "SE", "E"],
  8: ["SW", "NW", "W", "NE", "S", "N", "E", "SE"],
  9: ["E", "SE", "N", "S", "NE", "W", "SW", "NW"],
};
export const KUA_LABELS: { name: string; meaning: string; tone: Tone; use: string }[] = [
  { name: "Sheng Chi", meaning: "Success and prosperity", tone: "good", use: "Face this way at your desk; ideal for the main door." },
  { name: "Tien Yi", meaning: "Health", tone: "good", use: "Good for the bedroom or dining area." },
  { name: "Yen Nien", meaning: "Relationships", tone: "good", use: "Sleep with your head pointing this way." },
  { name: "Fu Wei", meaning: "Personal growth", tone: "good", use: "Good for study and meditation." },
  { name: "Huo Hai", meaning: "Mishaps", tone: "bad", use: "Fine for storage or a bathroom." },
  { name: "Wu Kwei", meaning: "Five ghosts — quarrels", tone: "bad", use: "Avoid facing it for important work." },
  { name: "Lui Sha", meaning: "Six killings — setbacks", tone: "bad", use: "Use for utility rooms." },
  { name: "Chueh Ming", meaning: "Total loss", tone: "bad", use: "Avoid sleeping or working facing it." },
];

/** Kua number. The Chinese solar year starts at Lichun (about 4 February). */
export function kuaNumber(dateISO: string, sex: "male" | "female"): { kua: number; solarYear: number } {
  const [y, m, d] = dateISO.split("-").map(Number);
  const year = m < 2 || (m === 2 && d < 4) ? y - 1 : y;
  const r = year % 9 || 9;
  const red = (n: number) => { let x = n; while (x > 9) x = String(x).split("").reduce((a, c) => a + Number(c), 0); return x === 0 ? 9 : x; };
  let k = sex === "male" ? red(11 - r) : red(r + 4);
  if (k === 5) k = sex === "male" ? 2 : 8;
  return { kua: k, solarYear: year };
}

/* ───────── Annual flying stars ───────── */

/** Lo Shu flight order of palaces after the centre. */
export const FLIGHT = ["C", "NW", "W", "NE", "S", "N", "SW", "E", "SE"];
export const annualCentre = (year: number) => ((((2 - (year - 2025)) % 9) + 9) % 9) || 9;
export function flyingStars(centre: number): Record<string, number> {
  const out: Record<string, number> = {};
  FLIGHT.forEach((p, i) => { out[p] = ((centre - 1 + i) % 9) + 1; });
  return out;
}
export const STAR_INFO: Record<number, { name: string; tone: Tone; theme: string; tip: string }> = {
  1: { name: "1 White", tone: "good", theme: "Career, new opportunities, networking", tip: "Use the area actively; keep it tidy and well lit." },
  2: { name: "2 Black", tone: "bad", theme: "Illness and low energy", tip: "Keep the area calm and less used; avoid renovation; metal objects you already own are a traditional balance." },
  3: { name: "3 Jade", tone: "bad", theme: "Arguments and legal friction", tip: "Keep it quiet; warm red or orange accents are traditionally used to calm it." },
  4: { name: "4 Green", tone: "good", theme: "Study, writing and romance", tip: "Good for a desk or reading corner; a healthy plant suits it." },
  5: { name: "5 Yellow", tone: "bad", theme: "Obstacles and misfortune", tip: "Avoid digging, drilling or renovation here this year; keep it clean and still; metal décor is a traditional balance." },
  6: { name: "6 White", tone: "good", theme: "Authority, mentors and support", tip: "Good for a study or office." },
  7: { name: "7 Red", tone: "bad", theme: "Loss, theft and conflict", tip: "Keep valuables secure; a still bowl of water is a traditional calming practice." },
  8: { name: "8 White", tone: "good", theme: "Wealth and steady growth", tip: "Use and activate this area — keep it bright and lively." },
  9: { name: "9 Purple", tone: "good", theme: "Celebration and future prosperity (ruling star of Period 9, 2024–2043)", tip: "Good for gatherings; warm light suits it." },
};

/* ───────── Bagua ───────── */

export const BAGUA: { dir: string; area: string; element: string; colours: string; enhance: string }[] = [
  { dir: "SE", area: "Wealth & abundance", element: "Wood", colours: "Purple, green", enhance: "A healthy plant, a tidy shelf, items that feel abundant to you." },
  { dir: "S", area: "Fame & reputation", element: "Fire", colours: "Red, orange", enhance: "Good lighting, awards or achievements, candles (safely)." },
  { dir: "SW", area: "Love & partnership", element: "Earth", colours: "Pink, earth tones", enhance: "Pairs of objects, a photo of you together, soft textiles." },
  { dir: "E", area: "Family & health", element: "Wood", colours: "Green", enhance: "Family photos, plants, wooden furniture." },
  { dir: "C", area: "Health & centre", element: "Earth", colours: "Yellow, earth tones", enhance: "Keep it open and uncluttered; a bowl of fruit or a rug." },
  { dir: "W", area: "Children & creativity", element: "Metal", colours: "White, grey, metallic", enhance: "Creative projects, children's art, round metal objects." },
  { dir: "NE", area: "Knowledge & self-cultivation", element: "Earth", colours: "Earth tones, sand", enhance: "Books, a reading chair, a meditation cushion." },
  { dir: "N", area: "Career & life path", element: "Water", colours: "Black, deep tones", enhance: "A clean entrance, a water image, flowing shapes." },
  { dir: "NW", area: "Helpful people & travel", element: "Metal", colours: "Grey, white, silver", enhance: "Photos of mentors or places, metal décor." },
];
export const GRID_ORDER = ["NW", "N", "NE", "W", "C", "E", "SW", "S", "SE"];

/* ───────── Plot and site ───────── */

export const PLOT_SHAPES: { id: string; label: string; tone: Tone; text: string; fix: string }[] = [
  { id: "square", label: "Square", tone: "good", text: "Considered the most balanced plot shape.", fix: "No correction needed." },
  { id: "rect", label: "Rectangle (up to 1:2)", tone: "good", text: "Widely accepted, especially when the longer sides run east–west or north–south evenly.", fix: "No correction needed." },
  { id: "long", label: "Very long rectangle (beyond 1:2)", tone: "ok", text: "Energy is said to be uneven along the length.", fix: "Divide the plot visually with a fence or planting into a squarer usable area." },
  { id: "extNE", label: "Extended north-east", tone: "good", text: "A north-east extension is traditionally welcomed.", fix: "Keep it open and light." },
  { id: "cutNE", label: "Cut north-east corner", tone: "bad", text: "A missing north-east is one of the most discussed defects.", fix: "Keep the remaining north-east clean and open; a mirror on the north or east wall is a common low-cost correction." },
  { id: "extSW", label: "Extended south-west", tone: "bad", text: "Extensions in the south-west are traditionally discouraged.", fix: "Separate the extension with a fence or wall so the main plot is regular." },
  { id: "cutSW", label: "Cut south-west corner", tone: "bad", text: "Associated with instability.", fix: "Heavy planters or stone placed in the remaining south-west." },
  { id: "cutSE", label: "Cut south-east corner", tone: "ok", text: "Associated with fire-element imbalance.", fix: "Place the kitchen or a light source near the remaining south-east." },
  { id: "cutNW", label: "Cut north-west corner", tone: "ok", text: "Associated with less support from others.", fix: "Keep the remaining north-west airy; wind chimes are a common touch." },
  { id: "gaumukhi", label: "Narrow front, wide back (gaumukhi)", tone: "good", text: "Traditionally favoured for homes.", fix: "No correction needed." },
  { id: "shermukhi", label: "Wide front, narrow back (shermukhi)", tone: "ok", text: "Traditionally favoured for shops and commercial use, less for homes.", fix: "Use for business, or square off the back with planting." },
  { id: "triangle", label: "Triangular", tone: "bad", text: "Considered difficult to balance.", fix: "Build on the largest square or rectangle inside it and use the corners as garden." },
  { id: "round", label: "Round or oval", tone: "ok", text: "Uncommon; traditionally seen as better for public buildings.", fix: "Place a square or rectangular building in the centre." },
  { id: "irregular", label: "Irregular", tone: "bad", text: "Uneven zones are hard to assess.", fix: "Mark out the largest regular rectangle and treat the rest as garden." },
];
export const SLOPES: { dir: string; tone: Tone; text: string }[] = [
  { dir: "Slopes down towards north-east", tone: "good", text: "The most favoured slope; water drains towards the north-east." },
  { dir: "Slopes down towards north", tone: "good", text: "Favoured." },
  { dir: "Slopes down towards east", tone: "good", text: "Favoured." },
  { dir: "Slopes down towards west", tone: "ok", text: "Acceptable with care for drainage." },
  { dir: "Slopes down towards south", tone: "bad", text: "Traditionally discouraged; raise the south side when levelling." },
  { dir: "Slopes down towards south-west", tone: "bad", text: "The least favoured slope; consider levelling or raising the south-west." },
  { dir: "Level", tone: "good", text: "A level plot is always acceptable." },
];
export const ROADS: { id: string; label: string; tone: Tone; text: string }[] = [
  { id: "N", label: "Road on the north", tone: "good", text: "Commonly preferred for homes and offices." },
  { id: "E", label: "Road on the east", tone: "good", text: "Commonly preferred; morning light at the front." },
  { id: "W", label: "Road on the west", tone: "ok", text: "Good for business; fine for homes with a well-placed entrance." },
  { id: "S", label: "Road on the south", tone: "ok", text: "Workable with the entrance in the favourable south padas (towards south-east)." },
  { id: "NE", label: "Roads on north and east (corner)", tone: "good", text: "The most favoured corner plot." },
  { id: "SW", label: "Roads on south and west (corner)", tone: "ok", text: "Good for commerce; for homes keep the south-west built heavier." },
  { id: "T", label: "Road ending at the plot (T-junction)", tone: "ok", text: "Called veedhi shoola; its effect depends on direction — those hitting the north-east from east or north are traditionally favourable, those hitting the south-west are not." },
];

/** Generic free-first tips per element when a room sits in a conflicting zone. */
export const ELEMENT_TIPS: Record<string, string> = {
  Water: "Keep this water zone light, clean and uncluttered; avoid heavy, fiery or red items here.",
  Air: "Keep air moving — open windows, keep paths clear, add plants.",
  Fire: "Keep it bright and warm; avoid storing water or heavy dark items here.",
  Earth: "Keep it heavy, stable and closed; avoid pits, water and open voids.",
  Space: "Keep it clean, orderly and spacious; avoid clutter.",
};
