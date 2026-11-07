// Calculator desk. Order is ours: the sky tonight, then a birth, then names.
// Do not rearrange this list to match another site's menu.

export type CalcKind = "now" | "birth" | "name" | "date" | "plate" | "names";

export interface Calculator {
  slug: string;
  name: string;
  /** RealmIcon name. Shown in front of the name. */
  icon: string;
  group: "Sky tonight" | "From a birth" | "Names and numbers";
  blurb: string;
  kind: CalcKind;
  /** Optional second birth chart (transit houses). */
  optionalBirth?: boolean;
}

export const CALCULATORS: Calculator[] = [
  { slug: "moon-phase", name: "Moon Phase Calculator", icon: "moon", group: "Sky tonight", kind: "now", blurb: "The Moon's phase and light, for a city, right now." },
  { slug: "transit-chart", name: "Transit Chart Calculator", icon: "orbit", group: "Sky tonight", kind: "now", optionalBirth: true, blurb: "Where the nine planets stand now. Add a birth to count houses from the natal Moon." },
  { slug: "birth-chart", name: "Birth Chart Calculator", icon: "compass", group: "From a birth", kind: "birth", blurb: "A sidereal natal chart: Lagna, planets, nakshatras. Lahiri ayanamsa." },
  { slug: "sun-sign", name: "Sun Sign Calculator", icon: "sun", group: "From a birth", kind: "birth", blurb: "Both the Jyotish Sun and the tropical Sun, so the two zodiacs are not mixed up." },
  { slug: "rising-sign", name: "Rising Sign Calculator", icon: "sunrise", group: "From a birth", kind: "birth", blurb: "The Lagna. Needs a birth time. Without one, we do not guess." },
  { slug: "rashi", name: "Rashi Calculator", icon: "moon", group: "From a birth", kind: "birth", blurb: "The Moon's sidereal sign. In Jyotish, rashi means the Moon, not the Sun." },
  { slug: "nakshatra", name: "Nakshatra Calculator", icon: "star", group: "From a birth", kind: "birth", blurb: "The Moon's lunar mansion, pada, lord and deity." },
  { slug: "dasha", name: "Dasha Calculator", icon: "hourglass", group: "From a birth", kind: "birth", blurb: "The Vimshottari period running now, and the next three mahadashas." },
  { slug: "sade-sati", name: "Shani Sade Sati Calculator", icon: "ring", group: "From a birth", kind: "birth", blurb: "Saturn's transit over the 12th, 1st and 2nd signs from the natal Moon." },
  { slug: "mangal-dosha", name: "Mangal Dosha Calculator", icon: "flame", group: "From a birth", kind: "birth", blurb: "Mars in the classical houses, counted from Lagna, Moon and Venus, with common cancellations." },
  { slug: "kaal-sarp", name: "Kaal Sarp Calculator", icon: "spline", group: "From a birth", kind: "birth", blurb: "Whether the seven planets sit on one side of the Rahu–Ketu axis. A later idea, not a classical dosha." },
  { slug: "atmakaraka", name: "Atmakaraka & Darakaraka Calculator", icon: "sparkles", group: "From a birth", kind: "birth", blurb: "Jaimini chara karakas, ranked by degree in the sign." },
  { slug: "ishta-devata", name: "Ishta Devata Calculator", icon: "flower", group: "From a birth", kind: "birth", blurb: "The 12th from the Atmakaraka's navamsa, and one traditional deity correspondence." },
  { slug: "numerology", name: "Numerology Calculator", icon: "hash", group: "Names and numbers", kind: "name", blurb: "Pythagorean expression, soul urge and personality. Birth date adds the life path." },
  { slug: "mulank", name: "Mulank Calculator", icon: "moon", group: "Names and numbers", kind: "date", blurb: "The birth-day number, reduced to one digit. Also called the driver." },
  { slug: "destiny-number", name: "Destiny Number Calculator", icon: "star", group: "Names and numbers", kind: "date", blurb: "Every digit of the birth date, reduced to one digit. Also called the conductor." },
  { slug: "age", name: "Age Calculator", icon: "calendar", group: "Names and numbers", kind: "date", blurb: "Years, months and days from a birth date to today, or to a date you choose." },
  { slug: "mobile-number", name: "Mobile Number Calculator", icon: "phone", group: "Names and numbers", kind: "plate", blurb: "The digits of a phone number, reduced. A birth date compares them with mulank and destiny." },
  { slug: "lucky-name", name: "Lucky Name Calculator", icon: "sparkles", group: "Names and numbers", kind: "name", blurb: "A name's Chaldean total, set beside the birth-day and destiny numbers." },
  { slug: "lo-shu", name: "Lo Shu Grid Calculator", icon: "grid", group: "Names and numbers", kind: "date", blurb: "The magic square filled from the digits of a birth date." },
  { slug: "vehicle-number", name: "Lucky Vehicle Number Calculator", icon: "car", group: "Names and numbers", kind: "plate", blurb: "The plate reduced to a digit, and whether it matches a birthday number." },
  { slug: "name-compatibility", name: "Name Compatibility Calculator", icon: "users", group: "Names and numbers", kind: "names", blurb: "The three Pythagorean numbers of two names, side by side." },
  { slug: "love", name: "Love Calculator", icon: "heart", group: "Names and numbers", kind: "names", blurb: "A name-number count. For a chart comparison, use Match Making." },
  { slug: "friendship", name: "Friendship Calculator", icon: "handshake", group: "Names and numbers", kind: "names", blurb: "How many distinct letters two names share. A counting game." },
  { slug: "flames", name: "FLAMES Calculator", icon: "dices", group: "Names and numbers", kind: "names", blurb: "The old letter-cancellation game. A game, not a reading." },
];

export const CALC_BY_SLUG = Object.fromEntries(CALCULATORS.map((c) => [c.slug, c])) as Record<string, Calculator>;

export const CALC_GROUPS = ["Sky tonight", "From a birth", "Names and numbers"] as const;
