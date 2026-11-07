// The "realms": each tradition or service is a sub-site with its own landing page.
export type Tone = "purple" | "saffron" | "magenta";
export interface Realm {
  id: string;
  name: string;
  sub: string;
  path: string;
  icon: string; // lucide icon name, resolved in RealmIcon
  tone: Tone;
  group: "Traditions" | "Daily & Tools" | "Services" | "Knowledge";
}

export const REALMS: Realm[] = [
  { id: "vedic", name: "Vedic Jyotish", sub: "Sidereal · Parashari", path: "/vedic", icon: "flower", tone: "purple", group: "Traditions" },
  { id: "kp", name: "KP", sub: "Krishnamurti Paddhati", path: "/software/kp", icon: "grid", tone: "saffron", group: "Traditions" },
  { id: "western", name: "Western", sub: "Tropical · Psychological", path: "/software/western", icon: "sun", tone: "magenta", group: "Traditions" },
  { id: "chinese", name: "Chinese BaZi", sub: "Four Pillars of Destiny", path: "/software/chinese", icon: "yin", tone: "purple", group: "Traditions" },
  { id: "hellenistic", name: "Hellenistic", sub: "Lots · Sect · Profections", path: "/software/hellenistic", icon: "column", tone: "magenta", group: "Traditions" },
  { id: "nadi", name: "Nadi", sub: "Palm-leaf tradition", path: "/software/nadi", icon: "leaf", tone: "purple", group: "Traditions" },
  { id: "numerology", name: "Numerology", sub: "Pythagorean · Chaldean · Lo Shu", path: "/software/numerology", icon: "hash", tone: "saffron", group: "Traditions" },
  { id: "vastu", name: "Vastu", sub: "Directions and dwellings", path: "/software/vastu", icon: "home", tone: "magenta", group: "Traditions" },
  { id: "tarot", name: "Tarot", sub: "78 cards · fair shuffle", path: "/tarot", icon: "cards", tone: "purple", group: "Traditions" },
  { id: "prashna", name: "Prashna", sub: "Tajik & KP horary", path: "/software/prashna", icon: "help", tone: "saffron", group: "Traditions" },
  { id: "panchang", name: "Panchang & Muhurta", sub: "Tithi · Nakshatra · Choghadiya", path: "/panchang", icon: "moon", tone: "magenta", group: "Daily & Tools" },
  { id: "matching", name: "Kundli Matching", sub: "Ashtakoota · 36 gunas", path: "/software/matching", icon: "heart", tone: "purple", group: "Daily & Tools" },
  { id: "famous", name: "Famous Charts", sub: "Historical figures · facts only", path: "/famous", icon: "star", tone: "saffron", group: "Knowledge" },
  { id: "software", name: "Jyotish Studio", sub: "Desktop-style astrology software online", path: "/software/astrology", icon: "monitor", tone: "saffron", group: "Daily & Tools" },
  { id: "research", name: "Combination Finder", sub: "Jyotish Studio · exact moments", path: "/software/astrology?tab=finder", icon: "telescope", tone: "purple", group: "Daily & Tools" },
  { id: "remedies", name: "Remedies Centre", sub: "Free remedies first", path: "/remedies", icon: "sparkles", tone: "magenta", group: "Daily & Tools" },
  { id: "learn", name: "Student's Corner", sub: "University of Astro Prophecies · weekend courses", path: "/university", icon: "cap", tone: "purple", group: "Knowledge" },
  { id: "consult", name: "Consult", sub: "Digital & human astrologers", path: "/consult", icon: "users", tone: "saffron", group: "Services" },
  { id: "puja-homam", name: "Puja & Homam", sub: "Temple pujas · homams · pandit at home", path: "/puja-homam", icon: "flame", tone: "magenta", group: "Services" },
  { id: "shop", name: "Shop", sub: "Gems · rudraksha · puja · yantras", path: "/shop", icon: "bag", tone: "purple", group: "Services" },
  { id: "business", name: "Business (B2B)", sub: "Wholesale · temples · retailers", path: "/business", icon: "building", tone: "saffron", group: "Services" },
  { id: "enroll", name: "Enroll as an Astrologer", sub: "Join our consultant panel", path: "/astrologers/enroll", icon: "badge", tone: "magenta", group: "Services" },
];

export const NAV_LINKS = [
  { label: "Vedic", key: "nav.vedic", path: "/vedic" },
  { label: "Western", key: "nav.western", path: "/software/western" },
  { label: "Chinese", key: "nav.chinese", path: "/software/chinese" },
  { label: "Numerology", key: "nav.numerology", path: "/software/numerology" },
  { label: "Vastu", key: "nav.vastu", path: "/software/vastu" },
  { label: "Tarot", key: "nav.tarot", path: "/tarot" },
  { label: "Panchang", key: "nav.panchang", path: "/panchang" },
  { label: "Famous Charts", key: "nav.famous", path: "/famous" },
] as const;

export const SHORT_DISCLAIMER =
  "Astro Prophecies offers guidance based on traditional belief systems for reflection and education. Knowledge here comes from the shastras and classic books of the sages and gurus and is directional information only; we do not claim any event will happen as written. Readings are interpretive, not guaranteed, and are not a substitute for medical, legal, financial or psychological advice.";
