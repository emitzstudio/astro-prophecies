// Original short guides written for Astro Prophecies. Plain explanations of
// how each tradition works and how this site calculates it — no predictions.
export interface Article {
  slug: string;
  title: string;
  realm: string;
  minutes: number;
  intro: string;
  sections: { heading: string; body: string[] }[];
}

export const ARTICLES: Article[] = [
  {
    slug: "what-is-a-kundli", title: "What is a Kundli?", realm: "Vedic", minutes: 4,
    intro: "A Kundli (also Janam Kundli or Rasi chart) is a map of where the Sun, Moon and planets stood against the sidereal zodiac at the moment and place of birth.",
    sections: [
      { heading: "The twelve houses", body: ["The chart is divided into twelve houses, counted from the Lagna (the zodiac sign rising on the eastern horizon). Each house is traditionally linked with areas of life — the 1st with the self, the 4th with home, the 7th with partnership, the 10th with work.", "Because the Lagna changes roughly every two hours, an accurate birth time matters. Without it, the houses cannot be fixed and we show a Moon-based chart instead."] },
      { heading: "Why sidereal?", body: ["Vedic astrology measures positions against the fixed stars. The difference from the tropical (Western) zodiac is the ayanamsa, currently about 24°. Different schools use slightly different ayanamsas; Lahiri is the Indian government standard."] },
      { heading: "Chart styles", body: ["North Indian charts fix the houses and move the signs; South Indian charts fix the signs and move the houses. East and West Indian styles are regional variants. All show the same data — choose the one you can read most easily."] },
    ],
  },
  {
    slug: "nakshatras", title: "The 27 Nakshatras", realm: "Vedic", minutes: 3,
    intro: "The ecliptic is divided into 27 lunar mansions of 13°20′ each. The Moon spends about a day in each.",
    sections: [
      { heading: "Padas", body: ["Each nakshatra has four quarters (padas) of 3°20′. The pada of the Moon is used for naming syllables and in Navamsa."] },
      { heading: "Nakshatra lords and dashas", body: ["Every nakshatra is ruled by one of nine grahas in a repeating sequence. The Moon's nakshatra at birth sets the starting point of the Vimshottari dasha, a 120-year cycle of planetary periods."] },
    ],
  },
  {
    slug: "vimshottari-dasha", title: "Reading Vimshottari Dasha", realm: "Vedic", minutes: 4,
    intro: "Vimshottari divides a 120-year life span into nine major periods (mahadashas), each subdivided into antardashas and pratyantardashas.",
    sections: [
      { heading: "How the balance is found", body: ["The portion of the birth nakshatra the Moon has yet to cross sets how much of the first mahadasha remains at birth. A small error in birth time shifts every date that follows by days or weeks."] },
      { heading: "Lengths", body: ["Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19 and Mercury 17 years. We use a 365.25-day year; some software uses 360 days, so dates can differ."] },
    ],
  },
  {
    slug: "kp-system", title: "KP in Brief", realm: "KP", minutes: 3,
    intro: "Krishnamurti Paddhati, developed by K. S. Krishnamurti in the 20th century, refines the nakshatra into 249 unequal sub-divisions.",
    sections: [
      { heading: "Star lord and sub lord", body: ["Each planet and cusp has a sign lord, a star (nakshatra) lord and a sub lord. KP practitioners give special weight to the sub lord of a house cusp."] },
      { heading: "Our settings", body: ["The KP view uses Placidus cusps and the KP ayanamsa. Our KP ayanamsa is an approximation to within a few arc-minutes of published KP tables."] },
    ],
  },
  {
    slug: "western-basics", title: "Western Astrology Basics", realm: "Western", minutes: 3,
    intro: "Western astrology uses the tropical zodiac, tied to the seasons: 0° Aries is the March equinox.",
    sections: [
      { heading: "Aspects", body: ["Angles between planets — conjunction, sextile, square, trine and opposition — are read as relationships between parts of the psyche. We list each with its orb."] },
      { heading: "Outer planets", body: ["Uranus, Neptune and Pluto are included in Western and Hellenistic views for reference; Hellenistic tradition itself used only the seven visible planets."] },
    ],
  },
  {
    slug: "bazi-four-pillars", title: "Four Pillars (BaZi)", realm: "Chinese", minutes: 3,
    intro: "BaZi expresses a birth moment as four pairs of characters — one Heavenly Stem and one Earthly Branch each for year, month, day and hour.",
    sections: [
      { heading: "Solar, not lunar", body: ["The BaZi year begins at Lichun (around 4 February), when the Sun reaches 315° of tropical longitude, and each month begins at a solar term. This is why a January birthday often belongs to the previous animal year."] },
      { heading: "The Day Master", body: ["The stem of the day pillar is called the Day Master and is read as the self. The balance of the five elements across all eight characters is the starting point of interpretation."] },
    ],
  },
  {
    slug: "numerology-methods", title: "Pythagorean vs Chaldean", realm: "Numerology", minutes: 2,
    intro: "Both systems turn letters into numbers, but they assign them differently.",
    sections: [
      { heading: "Pythagorean", body: ["Letters A–Z map to 1–9 in order. Life Path comes from the full birth date; Expression from the full name; Soul Urge from vowels; Personality from consonants."] },
      { heading: "Chaldean", body: ["Letters map to 1–8 by sound; 9 is held sacred and not assigned. Practitioners usually use the name in daily use."] },
    ],
  },
  {
    slug: "panchang-five-limbs", title: "The Five Limbs of Panchang", realm: "Panchang", minutes: 3,
    intro: "Panchang means 'five limbs': tithi, vara, nakshatra, yoga and karana.",
    sections: [
      { heading: "Tithi", body: ["A lunar day: each 12° the Moon gains on the Sun. Thirty tithis make a lunar month, split into the bright (Shukla) and dark (Krishna) halves."] },
      { heading: "Daily periods", body: ["Rahu Kalam, Yamaganda and Gulika Kalam are one-eighth portions of daytime, fixed by weekday. Choghadiya splits day and night into eight parts each. All depend on local sunrise and sunset, so they change with your city."] },
    ],
  },
  {
    slug: "matching", title: "How Guna Milan Works", realm: "Vedic", minutes: 3,
    intro: "Ashtakoota matching compares the Moon positions of two charts across eight factors (kootas), worth 36 points in total.",
    sections: [
      { heading: "The eight kootas", body: ["Varna (1), Vashya (2), Tara (3), Yoni (4), Graha Maitri (5), Gana (6), Bhakoot (7) and Nadi (8). Each compares the Moon's sign or nakshatra in one chart with the other.", "Customarily 18 points is treated as the minimum, though many families weigh other factors as well, including Mangal Dosha and the full charts."] },
      { heading: "What it cannot tell you", body: ["A score is a traditional heuristic computed from two numbers. It says nothing reliable about character, kindness or a shared future. We show it for cultural and educational interest, and ask that no one be rejected or pressured because of it."] },
    ],
  },
  {
    slug: "methodology", title: "How We Calculate", realm: "Trust", minutes: 4,
    intro: "Every number on Astro Prophecies is computed in your browser by a deterministic astronomical engine. No AI is used to calculate or invent chart data.",
    sections: [
      { heading: "Ephemeris", body: ["Planetary positions come from the open-source Astronomy Engine library (MIT licence), based on VSOP87 and other published theories. Accuracy is about one arc-minute for the Sun, Moon and planets — sufficient for natal astrology but not for scientific use."] },
      { heading: "Time zones", body: ["Modern births use the historical time-zone database built into your browser. Births before 1900 default to Local Mean Time computed from longitude. You can always override with a manual UTC offset."] },
      { heading: "Approximations we disclose", body: ["KP and Raman ayanamsas are approximations to within a few arc-minutes. Shadbala is partial (positional, directional and natural strength only). Yoni and Vashya kootas use the full classical tables. These are labelled where they appear."] },
      { heading: "Unknown birth time", body: ["If you do not know your birth time we compute for local noon, withhold Lagna and houses, show a Moon-based (Chandra Lagna) chart and state the Moon's range across the day."] },
    ],
  },
];
