// Shop catalogue (B2C retail + B2B supply). Launch catalogue: item list and prices are
// placeholders to be replaced by the merchant before taking real orders.
import type { PlanetId } from "@/lib/astro/constants";

export type Market = "b2c" | "b2b";

/** Where order/application emails go. Empty = no email button (no invented contact details). */
export const ORDER_EMAIL = "";

export interface Category {
  id: string;
  market: Market;
  name: string;
  sub: string;
  blurb: string;
  image: string;
  icon: string; // RealmIcon name
}

export interface Tier { min: number; price: number }

export type Visual =
  | { kind: "gem"; color: string; shade: string }
  | { kind: "bead"; mukhi: number }
  | { kind: "image" };

export interface Product {
  slug: string;
  cat: string;
  market: Market;
  name: string;
  short: string;
  desc: string;
  price: number; // INR per unit (B2B: base price before tiers)
  unit: string;
  visual: Visual;
  details: [string, string][];
  options?: { label: string; values: string[] }[];
  planet?: PlanetId;
  /** Free energisation (prana-pratishta) can be requested. */
  energise?: boolean;
  /** Ships with an independent lab report. */
  labReport?: boolean;
  // B2B only
  moq?: number;
  step?: number;
  tiers?: Tier[];
  lead?: string;
  sample?: boolean;
}

const img = (n: string) => `/shop/${n}.webp`;

export const CATEGORIES: Category[] = [
  { id: "gemstones", market: "b2c", name: "Astrological Gemstones", sub: "Navaratna · lab-reported", blurb: "Natural stones with an independent laboratory report and full treatment disclosure. The last rung of the Remedy Ladder — never the first.", image: img("shop_gemstones"), icon: "gem" },
  { id: "malas", market: "b2c", name: "Sacred Beads & Malas", sub: "Rudraksha · tulsi · sandalwood", blurb: "Japa malas of 108 + 1 beads and single rudraksha by mukhi, strung on cotton or silk.", image: img("shop_malas"), icon: "sparkles" },
  { id: "jewellery", market: "b2c", name: "Energy Healing Jewelry", sub: "Bracelets · pendants · rings", blurb: "Everyday pieces in silver and copper, set with planetary stones and beads.", image: img("shop_jewellery"), icon: "star" },
  { id: "puja", market: "b2c", name: "Puja & Ritual Articles", sub: "Brass · copper · lamps", blurb: "Thalis, diyas, kalash and bells for a simple, beautiful home altar.", image: img("shop_puja"), icon: "flame" },
  { id: "yantras", market: "b2c", name: "Sacred Geometry & Yantras", sub: "Copper · brass · silver", blurb: "Engraved yantras drawn to traditional proportions, with installation guidance.", image: img("shop_yantras"), icon: "grid" },
  { id: "books-tools", market: "b2c", name: "Occult Literature & Tools", sub: "Texts · ephemerides · instruments", blurb: "Classic Jyotish texts in translation, ephemerides and study instruments.", image: img("shop_books_tools"), icon: "book" },
  { id: "divination", market: "b2c", name: "Divination & Scrying Tools", sub: "Tarot · pendulums · bowls", blurb: "Decks, pendulums and scrying tools — offered for reflection, not prediction.", image: img("shop_divination"), icon: "cards" },
  { id: "vastu", market: "b2c", name: "Vastu & Feng Shui Remedies", sub: "Pyramids · compasses · chimes", blurb: "Practical correction items for directions and dwellings, with a placement note.", image: img("shop_vastu"), icon: "home" },
  { id: "aroma", market: "b2c", name: "Aromatherapy & Ritual Herbs", sub: "Agarbatti · dhoop · oils", blurb: "Natural incense, resins, oils and herbs for puja and quiet practice.", image: img("shop_aroma"), icon: "leaf" },
  { id: "bundles", market: "b2c", name: "Ritual & Festival Gift Bundles", sub: "Diwali · Navratri · Griha Pravesh", blurb: "Curated boxes for festivals and housewarmings, gift-wrapped on request.", image: img("shop_bundles"), icon: "heart" },
  // B2B
  { id: "wholesale-gems", market: "b2b", name: "Wholesale Remedial Gemstones", sub: "Parcels · calibrated lots", blurb: "Calibrated parcels for jewellers and astrologers, with per-lot lab reports on request.", image: img("b2b_gemstones"), icon: "gem" },
  { id: "bulk-rudraksha", market: "b2b", name: "Bulk Rudraksha Consignments", sub: "By mukhi · by size", blurb: "Graded rudraksha by mukhi and size, packed in counted lots.", image: img("b2b_rudraksha"), icon: "sparkles" },
  { id: "samagri", market: "b2b", name: "Wholesale Puja & Havan Samagri", sub: "Ghee · samagri · kalawa", blurb: "Havan samagri, ghee, camphor and kalawa for priests, stores and event organisers.", image: img("b2b_samagri"), icon: "flame" },
  { id: "temple", market: "b2b", name: "Temple Supply Orders", sub: "Bells · lamps · vessels", blurb: "Large bells, deepa stands and vessels supplied to temples and trusts.", image: img("b2b_temple"), icon: "column" },
  { id: "crystals", market: "b2b", name: "Bulk Crystals & Raw Minerals", sub: "Clusters · tumbles · rough", blurb: "Tumbled stones, clusters and rough by the kilo for retailers and therapists.", image: img("b2b_crystals"), icon: "gem" },
  { id: "hampers", market: "b2b", name: "Corporate Astro-Gift Hampers", sub: "Diwali · onboarding · events", blurb: "Branded festive hampers in volume, with your card and logo sleeve.", image: img("b2b_hampers"), icon: "heart" },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const gem = (color: string, shade: string): Visual => ({ kind: "gem", color, shade });
const bead = (mukhi: number): Visual => ({ kind: "bead", mukhi });
const pic: Visual = { kind: "image" };
const LAB = "Independent lab report (GIA / IGI / GII or equivalent)";

export const PRODUCTS: Product[] = [
  // ── Gemstones ──
  { slug: "yellow-sapphire-pukhraj", cat: "gemstones", market: "b2c", name: "Yellow Sapphire (Pukhraj)", short: "Jupiter · natural, unheated options", desc: "Traditionally worn for Jupiter (Guru). Natural corundum in a warm lemon-to-golden tone. Heat treatment is disclosed on every stone.", price: 9500, unit: "per carat", visual: gem("#F4C430", "#B8860B"), planet: "Ju", energise: true, labReport: true, options: [{ label: "Weight", values: ["3 ct", "4 ct", "5 ct", "6 ct"] }, { label: "Treatment", values: ["Heated", "Unheated (+40%)"] }], details: [["Planet", "Jupiter (Guru)"], ["Traditional finger", "Index finger"], ["Metal", "Gold"], ["Certification", LAB]] },
  { slug: "ruby-manik", cat: "gemstones", market: "b2c", name: "Ruby (Manik)", short: "Sun · natural corundum", desc: "Traditionally associated with the Sun (Surya). Natural rubies vary widely in tone; glass-filled stones are never sold here.", price: 7800, unit: "per carat", visual: gem("#C2183C", "#6E0B20"), planet: "Su", energise: true, labReport: true, options: [{ label: "Weight", values: ["2 ct", "3 ct", "4 ct", "5 ct"] }], details: [["Planet", "Sun (Surya)"], ["Traditional finger", "Ring finger"], ["Metal", "Gold or copper"], ["Certification", LAB]] },
  { slug: "emerald-panna", cat: "gemstones", market: "b2c", name: "Emerald (Panna)", short: "Mercury · oil disclosure", desc: "Traditionally associated with Mercury (Budha). Most emeralds are oiled; the degree of clarity enhancement is stated on the report.", price: 6500, unit: "per carat", visual: gem("#2E9E5B", "#0E5A32"), planet: "Me", energise: true, labReport: true, options: [{ label: "Weight", values: ["3 ct", "4 ct", "5 ct", "6 ct"] }], details: [["Planet", "Mercury (Budha)"], ["Traditional finger", "Little finger"], ["Metal", "Gold or silver"], ["Certification", LAB]] },
  { slug: "pearl-moti", cat: "gemstones", market: "b2c", name: "Pearl (Moti)", short: "Moon · natural or cultured, labelled", desc: "Traditionally associated with the Moon (Chandra). We label natural and cultured pearls clearly — they are priced very differently.", price: 1800, unit: "per carat", visual: gem("#F5F0E6", "#BFB6A3"), planet: "Mo", energise: true, labReport: true, options: [{ label: "Type", values: ["Cultured South Sea", "Natural (price on request)"] }, { label: "Weight", values: ["5 ct", "7 ct", "9 ct"] }], details: [["Planet", "Moon (Chandra)"], ["Traditional finger", "Little finger"], ["Metal", "Silver"], ["Certification", LAB]] },
  { slug: "red-coral-moonga", cat: "gemstones", market: "b2c", name: "Red Coral (Moonga)", short: "Mars · Italian & Japanese", desc: "Traditionally associated with Mars (Mangal). Organic gem; dyed coral is never sold here.", price: 1400, unit: "per carat", visual: gem("#E0533D", "#8E2B1C"), planet: "Ma", energise: true, labReport: true, options: [{ label: "Weight", values: ["5 ct", "7 ct", "9 ct"] }], details: [["Planet", "Mars (Mangal)"], ["Traditional finger", "Ring finger"], ["Metal", "Gold or copper"], ["Certification", LAB]] },
  { slug: "diamond-opal-shukra", cat: "gemstones", market: "b2c", name: "White Sapphire / Opal (Shukra)", short: "Venus · gentler alternatives", desc: "Diamond is the classical stone for Venus; white sapphire and opal are traditional, more affordable alternatives.", price: 3200, unit: "per carat", visual: gem("#E8F1FF", "#9DB4D6"), planet: "Ve", energise: true, labReport: true, options: [{ label: "Stone", values: ["White Sapphire", "Australian Opal"] }, { label: "Weight", values: ["2 ct", "3 ct", "4 ct"] }], details: [["Planet", "Venus (Shukra)"], ["Traditional finger", "Middle or ring finger"], ["Metal", "Silver or platinum"], ["Certification", LAB]] },
  { slug: "blue-sapphire-neelam", cat: "gemstones", market: "b2c", name: "Blue Sapphire (Neelam)", short: "Saturn · only after a trial and advice", desc: "Traditionally associated with Saturn (Shani) and treated with great caution by the tradition itself. We ask you to consult first, and recommend a trial period.", price: 12500, unit: "per carat", visual: gem("#1F3FA6", "#0B1E5C"), planet: "Sa", energise: true, labReport: true, options: [{ label: "Weight", values: ["3 ct", "4 ct", "5 ct"] }], details: [["Planet", "Saturn (Shani)"], ["Traditional finger", "Middle finger"], ["Metal", "Silver or panchdhatu"], ["Caution", "Consult before wearing"], ["Certification", LAB]] },
  { slug: "hessonite-gomed", cat: "gemstones", market: "b2c", name: "Hessonite (Gomed)", short: "Rahu · use with caution", desc: "Traditionally associated with Rahu. A shadow-planet stone: the tradition advises a qualified consultation first.", price: 1100, unit: "per carat", visual: gem("#B5651D", "#6B3510"), planet: "Ra", energise: true, labReport: true, options: [{ label: "Weight", values: ["5 ct", "7 ct", "9 ct"] }], details: [["Planet", "Rahu"], ["Metal", "Silver or panchdhatu"], ["Caution", "Consult before wearing"], ["Certification", LAB]] },
  { slug: "cats-eye-lehsunia", cat: "gemstones", market: "b2c", name: "Cat's Eye (Lehsunia)", short: "Ketu · use with caution", desc: "Traditionally associated with Ketu. Chrysoberyl cat's eye only; quartz imitations are not sold here.", price: 2400, unit: "per carat", visual: gem("#C9B458", "#6F6420"), planet: "Ke", energise: true, labReport: true, options: [{ label: "Weight", values: ["4 ct", "5 ct", "6 ct"] }], details: [["Planet", "Ketu"], ["Metal", "Silver or panchdhatu"], ["Caution", "Consult before wearing"], ["Certification", LAB]] },

  // ── Malas & rudraksha ──
  { slug: "rudraksha-5-mukhi-mala", cat: "malas", market: "b2c", name: "5 Mukhi Rudraksha Japa Mala", short: "108 + 1 beads · universal", desc: "The common five-faced rudraksha — suitable for everyone and for any mantra practice. Hand-knotted on cotton.", price: 1450, unit: "per mala", visual: bead(5), energise: true, options: [{ label: "Bead size", values: ["6 mm", "8 mm", "10 mm"] }], details: [["Beads", "108 + guru bead"], ["Origin", "Nepal or Indonesia (stated)"], ["Thread", "Cotton, hand-knotted"]] },
  { slug: "rudraksha-single", cat: "malas", market: "b2c", name: "Single Rudraksha by Mukhi", short: "1–14 mukhi · X-ray on request", desc: "Single beads by face count. Rare beads (1, 14 mukhi, Gauri Shankar) are often faked — X-ray verification is offered for high-value beads.", price: 450, unit: "per bead", visual: bead(7), energise: true, options: [{ label: "Mukhi", values: ["2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13"] }, { label: "Capping", values: ["Uncapped", "Silver cap (+₹600)"] }], details: [["Origin", "Nepal (stated per bead)"], ["Verification", "X-ray report on request"]] },
  { slug: "tulsi-mala", cat: "malas", market: "b2c", name: "Tulsi Kanthi Mala", short: "Holy basil · Vaishnava practice", desc: "Hand-turned tulsi wood beads, traditional for Vishnu and Krishna mantras.", price: 380, unit: "per mala", visual: pic, options: [{ label: "Style", values: ["Japa (108)", "Kanthi (neck)"] }], details: [["Material", "Tulsi wood"], ["Beads", "108 + 1"]] },
  { slug: "sandalwood-mala", cat: "malas", market: "b2c", name: "Sandalwood Mala", short: "Fragrant · calming", desc: "Smooth sandalwood beads with a gentle natural fragrance.", price: 690, unit: "per mala", visual: pic, details: [["Material", "Sandalwood"], ["Beads", "108 + 1"]] },

  // ── Jewellery ──
  { slug: "navagraha-bracelet", cat: "jewellery", market: "b2c", name: "Navagraha Bracelet", short: "Nine planetary stones · silver", desc: "Nine small stones set in sterling silver in the traditional navagraha order.", price: 4200, unit: "per piece", visual: pic, energise: true, options: [{ label: "Size", values: ["S", "M", "L"] }], details: [["Metal", "925 silver"], ["Stones", "Nine planetary stones (semi-precious alternatives)"]] },
  { slug: "rudraksha-silver-pendant", cat: "jewellery", market: "b2c", name: "Rudraksha Silver Pendant", short: "5 mukhi · silver capped", desc: "A single five-mukhi bead capped in silver, on a black cord.", price: 1250, unit: "per piece", visual: bead(5), energise: true, details: [["Metal", "925 silver"], ["Cord", "Black silk"]] },
  { slug: "copper-kada", cat: "jewellery", market: "b2c", name: "Pure Copper Kada", short: "Traditional wristband", desc: "Hand-hammered pure copper kada, unlacquered.", price: 560, unit: "per piece", visual: pic, options: [{ label: "Size", values: ["2.4", "2.6", "2.8"] }], details: [["Metal", "Copper"]] },
  { slug: "planet-ring-setting", cat: "jewellery", market: "b2c", name: "Open-back Planet Ring Setting", short: "For your certified stone", desc: "Open-back setting so the stone touches the skin, as tradition prefers. Send your stone or pair with one from our gemstones.", price: 2900, unit: "per setting", visual: pic, options: [{ label: "Metal", values: ["Silver", "Panchdhatu", "Gold (quote)"] }], details: [["Back", "Open"], ["Sizing", "Free resize once"]] },

  // ── Puja ──
  { slug: "brass-puja-thali-set", cat: "puja", market: "b2c", name: "Brass Puja Thali Set", short: "7 pieces · engraved", desc: "Thali, diya, bell, kalash, incense stand, kumkum bowl and spoon.", price: 1650, unit: "per set", visual: pic, details: [["Material", "Brass"], ["Pieces", "7"]] },
  { slug: "akhand-diya", cat: "puja", market: "b2c", name: "Brass Akhand Diya", short: "Covered long-burning lamp", desc: "Glass-chimney lamp for long-burning ghee or oil flame during festivals.", price: 890, unit: "per piece", visual: pic, details: [["Material", "Brass + glass"]] },
  { slug: "copper-kalash", cat: "puja", market: "b2c", name: "Copper Kalash", short: "For water offering", desc: "Plain copper kalash for sthapana and arghya.", price: 720, unit: "per piece", visual: pic, options: [{ label: "Size", values: ["Small", "Medium", "Large"] }], details: [["Material", "Copper"]] },
  { slug: "brass-ghanti", cat: "puja", market: "b2c", name: "Brass Puja Bell (Ghanti)", short: "Clear, long tone", desc: "Hand-cast puja bell with Garuda handle.", price: 640, unit: "per piece", visual: pic, details: [["Material", "Brass"]] },

  // ── Yantras ──
  { slug: "sri-yantra-copper", cat: "yantras", market: "b2c", name: "Sri Yantra — Copper Plate", short: "Engraved · 3 sizes", desc: "Deep-engraved Sri Yantra on a thick copper plate, with a printed installation note.", price: 1100, unit: "per plate", visual: pic, energise: true, options: [{ label: "Size", values: ["3 in", "4 in", "6 in"] }], details: [["Material", "Copper"], ["Finish", "Engraved"]] },
  { slug: "navagraha-yantra", cat: "yantras", market: "b2c", name: "Navagraha Yantra", short: "Nine planets in one", desc: "The nine planetary squares on a single plate.", price: 980, unit: "per plate", visual: pic, energise: true, options: [{ label: "Material", values: ["Copper", "Brass"] }], details: [["Size", "4 in"]] },
  { slug: "kuber-yantra", cat: "yantras", market: "b2c", name: "Kuber Yantra", short: "Traditional for the home locker", desc: "Engraved Kuber yantra; traditionally kept in the north.", price: 850, unit: "per plate", visual: pic, energise: true, details: [["Material", "Brass"], ["Size", "3 in"]] },
  { slug: "planet-yantra", cat: "yantras", market: "b2c", name: "Single Planet Yantra", short: "Choose your planet", desc: "Magic-square yantra for one planet, the gentle alternative to a gemstone.", price: 620, unit: "per plate", visual: pic, energise: true, options: [{ label: "Planet", values: ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"] }], details: [["Material", "Copper"], ["Size", "3 in"]] },

  // ── Books & tools ──
  { slug: "bphs-translation", cat: "books-tools", market: "b2c", name: "Brihat Parashara Hora Shastra (2 vols)", short: "Sanskrit with English translation", desc: "The foundational text of Parashari Jyotish, in a two-volume translation.", price: 1350, unit: "per set", visual: pic, details: [["Format", "Hardback"], ["Language", "Sanskrit + English"]] },
  { slug: "ephemeris-1950-2050", cat: "books-tools", market: "b2c", name: "Sidereal Ephemeris 1950–2050", short: "Lahiri ayanamsa", desc: "Daily planetary positions for a century, for hand calculation and checking.", price: 950, unit: "per book", visual: pic, details: [["Ayanamsa", "Lahiri"]] },
  { slug: "brass-astrolabe", cat: "books-tools", market: "b2c", name: "Brass Study Astrolabe", short: "Desk instrument", desc: "Decorative and working study astrolabe in brass.", price: 2800, unit: "per piece", visual: pic, details: [["Material", "Brass"], ["Diameter", "6 in"]] },
  { slug: "chart-notebook", cat: "books-tools", market: "b2c", name: "Kundli Practice Notebook", short: "100 blank charts", desc: "North, South and wheel blanks with dasha tables — made for students.", price: 290, unit: "per notebook", visual: pic, details: [["Pages", "200"]] },

  // ── Divination ──
  { slug: "tarot-deck-classic", cat: "divination", market: "b2c", name: "Classic 78-card Tarot Deck", short: "With guidebook", desc: "A public-domain-style deck with a reflective guidebook. For reflection, not prediction.", price: 790, unit: "per deck", visual: pic, details: [["Cards", "78"]] },
  { slug: "crystal-pendulum", cat: "divination", market: "b2c", name: "Clear Quartz Pendulum", short: "With chain & pouch", desc: "Faceted quartz pendulum for dowsing practice.", price: 450, unit: "per piece", visual: pic, details: [["Stone", "Clear quartz"]] },
  { slug: "singing-bowl", cat: "divination", market: "b2c", name: "Hand-beaten Singing Bowl", short: "With striker & cushion", desc: "Seven-metal style bowl for meditation and sound.", price: 2300, unit: "per piece", visual: pic, options: [{ label: "Size", values: ["4 in", "5 in", "6 in"] }], details: [["Material", "Bell metal"]] },
  { slug: "obsidian-mirror", cat: "divination", market: "b2c", name: "Obsidian Scrying Mirror", short: "Polished, with stand", desc: "Polished black obsidian disc for contemplative practice.", price: 1700, unit: "per piece", visual: pic, details: [["Diameter", "4 in"]] },

  // ── Vastu ──
  { slug: "vastu-pyramid", cat: "vastu", market: "b2c", name: "Vastu Pyramid Set", short: "9 + 1 pyramids", desc: "Copper-plated pyramids traditionally used as a non-structural Vastu correction.", price: 1150, unit: "per set", visual: pic, details: [["Material", "Copper-plated"]] },
  { slug: "vastu-compass", cat: "vastu", market: "b2c", name: "16-zone Vastu Compass", short: "For mapping your home", desc: "Liquid-filled compass with a 16-zone dial for room mapping.", price: 680, unit: "per piece", visual: pic, details: [["Zones", "16"]] },
  { slug: "wind-chime", cat: "vastu", market: "b2c", name: "Brass Wind Chime (5 rods)", short: "Clear tone", desc: "Five hollow brass rods for the north-west, traditionally.", price: 760, unit: "per piece", visual: pic, details: [["Rods", "5"]] },
  { slug: "rock-salt-lamp", cat: "vastu", market: "b2c", name: "Rock Salt Lamp", short: "Warm glow · natural", desc: "Hand-carved Himalayan rock salt lamp with wooden base.", price: 990, unit: "per piece", visual: pic, details: [["Weight", "2–3 kg"]] },

  // ── Aroma ──
  { slug: "temple-agarbatti", cat: "aroma", market: "b2c", name: "Hand-rolled Temple Agarbatti", short: "Charcoal-free · 6 scents", desc: "Masala incense rolled by hand, without charcoal.", price: 240, unit: "per box", visual: pic, options: [{ label: "Scent", values: ["Sandal", "Rose", "Mogra", "Nag Champa", "Loban", "Guggal"] }], details: [["Sticks", "40"]] },
  { slug: "guggal-dhoop", cat: "aroma", market: "b2c", name: "Guggal Dhoop Cups", short: "Resin · smokeless base", desc: "Traditional guggal resin cups for evening aarti.", price: 210, unit: "per box", visual: pic, details: [["Cups", "12"]] },
  { slug: "camphor-bhimseni", cat: "aroma", market: "b2c", name: "Bhimseni Camphor", short: "Natural crystals", desc: "Natural camphor crystals for aarti and space-clearing.", price: 320, unit: "per 50 g", visual: pic, details: [["Weight", "50 g"]] },
  { slug: "navagraha-samidha", cat: "aroma", market: "b2c", name: "Navagraha Samidha Kit", short: "Nine woods for havan", desc: "The nine traditional woods, one for each planet, bundled and labelled.", price: 480, unit: "per kit", visual: pic, details: [["Woods", "9"]] },

  // ── Bundles ──
  { slug: "diwali-box", cat: "bundles", market: "b2c", name: "Diwali Lakshmi Puja Box", short: "Everything for the evening", desc: "Diyas, kalawa, roli, akshat, camphor, incense, Lakshmi-Ganesh card and a printed vidhi.", price: 1490, unit: "per box", visual: pic, details: [["Items", "14"]] },
  { slug: "griha-pravesh-kit", cat: "bundles", market: "b2c", name: "Griha Pravesh Kit", short: "Housewarming", desc: "Kalash, mango-leaf toran, havan samagri, Vastu note and a copper Sri Yantra.", price: 2390, unit: "per kit", visual: pic, details: [["Items", "18"]] },
  { slug: "navratri-box", cat: "bundles", market: "b2c", name: "Navratri Nine-Day Box", short: "One pouch per day", desc: "Nine labelled pouches with the day's colour, offering and mantra card.", price: 1890, unit: "per box", visual: pic, details: [["Pouches", "9"]] },
  { slug: "new-baby-box", cat: "bundles", market: "b2c", name: "Naamkaran Gift Box", short: "Naming ceremony", desc: "Silver-plated diya, kalawa, sweets box and a blank birth-chart keepsake card.", price: 1650, unit: "per box", visual: pic, details: [["Items", "8"]] },

  // ── B2B ──
  { slug: "b2b-yellow-sapphire-parcel", cat: "wholesale-gems", market: "b2b", name: "Yellow Sapphire Calibrated Parcel", short: "Ceylon & Bangkok · heated", desc: "Calibrated ovals for ring work; per-stone reports on request at cost.", price: 6200, unit: "per carat", visual: gem("#F4C430", "#B8860B"), moq: 25, step: 5, tiers: [{ min: 25, price: 6200 }, { min: 100, price: 5700 }, { min: 250, price: 5300 }], lead: "7–10 days", sample: true, labReport: true, details: [["Sizes", "5×7 to 8×10 mm"], ["Reports", "Lot report included"]] },
  { slug: "b2b-navaratna-lots", cat: "wholesale-gems", market: "b2b", name: "Navaratna Mixed Lots", short: "Nine stones · matched sets", desc: "Matched navaratna sets for jewellers making navagraha pieces.", price: 2600, unit: "per set", visual: gem("#C2183C", "#6E0B20"), moq: 20, step: 10, tiers: [{ min: 20, price: 2600 }, { min: 50, price: 2350 }, { min: 200, price: 2100 }], lead: "10–14 days", sample: true, details: [["Sizes", "3–4 mm"]] },
  { slug: "b2b-blue-sapphire-parcel", cat: "wholesale-gems", market: "b2b", name: "Blue Sapphire Parcel", short: "Graded by tone", desc: "Graded parcels by tone and clarity. Reports per stone above 2 ct.", price: 8800, unit: "per carat", visual: gem("#1F3FA6", "#0B1E5C"), moq: 20, step: 5, tiers: [{ min: 20, price: 8800 }, { min: 80, price: 8200 }, { min: 200, price: 7600 }], lead: "10–14 days", sample: true, labReport: true, details: [["Sizes", "6×8 to 9×11 mm"]] },
  { slug: "b2b-rudraksha-5-mukhi", cat: "bulk-rudraksha", market: "b2b", name: "5 Mukhi Rudraksha — Loose", short: "Graded by mm", desc: "Counted lots of five-faced beads, graded by diameter.", price: 18, unit: "per bead", visual: bead(5), moq: 1000, step: 500, tiers: [{ min: 1000, price: 18 }, { min: 5000, price: 14 }, { min: 20000, price: 11 }], lead: "5–7 days", sample: true, details: [["Sizes", "6–14 mm"], ["Origin", "Nepal / Indonesia (stated)"]] },
  { slug: "b2b-rudraksha-malas", cat: "bulk-rudraksha", market: "b2b", name: "Finished Rudraksha Malas", short: "Retail-ready, tagged", desc: "Knotted 108+1 malas with retail tags and pouches.", price: 620, unit: "per mala", visual: bead(5), moq: 50, step: 25, tiers: [{ min: 50, price: 620 }, { min: 200, price: 540 }, { min: 500, price: 480 }], lead: "10 days", sample: true, details: [["Packing", "Individual pouch"]] },
  { slug: "b2b-mukhi-assortment", cat: "bulk-rudraksha", market: "b2b", name: "2–9 Mukhi Assortment", short: "For counters & astrologers", desc: "Assorted mukhi beads in a labelled display tray.", price: 3900, unit: "per tray", visual: bead(8), moq: 5, step: 5, tiers: [{ min: 5, price: 3900 }, { min: 20, price: 3500 }], lead: "7 days", sample: false, details: [["Beads", "40 per tray"]] },
  { slug: "b2b-havan-samagri", cat: "samagri", market: "b2b", name: "Havan Samagri (Bulk)", short: "21-herb blend", desc: "Traditional 21-ingredient samagri packed in 1 kg and 5 kg bags.", price: 260, unit: "per kg", visual: pic, moq: 50, step: 25, tiers: [{ min: 50, price: 260 }, { min: 250, price: 225 }, { min: 1000, price: 195 }], lead: "3–5 days", sample: true, details: [["Packing", "1 kg / 5 kg"]] },
  { slug: "b2b-kalawa", cat: "samagri", market: "b2b", name: "Kalawa / Mauli Thread", short: "Cotton · cones", desc: "Red-yellow cotton sacred thread on cones.", price: 85, unit: "per cone", visual: pic, moq: 200, step: 100, tiers: [{ min: 200, price: 85 }, { min: 1000, price: 70 }], lead: "3 days", sample: true, details: [["Length", "≈ 100 m per cone"]] },
  { slug: "b2b-cow-ghee-diya", cat: "samagri", market: "b2b", name: "Ghee Diyas (Ready-to-light)", short: "Festival volume", desc: "Pre-filled cotton-wick ghee diyas in trays of 50.", price: 340, unit: "per tray", visual: pic, moq: 40, step: 20, tiers: [{ min: 40, price: 340 }, { min: 200, price: 300 }], lead: "5 days", sample: true, details: [["Per tray", "50 diyas"]] },
  { slug: "b2b-temple-bell", cat: "temple", market: "b2b", name: "Temple Bell (Cast Brass)", short: "5–50 kg · to order", desc: "Sand-cast brass bells with chain and clapper; inscription optional.", price: 1350, unit: "per kg", visual: pic, moq: 1, step: 1, tiers: [{ min: 1, price: 1350 }, { min: 5, price: 1250 }], lead: "3–5 weeks", sample: false, details: [["Weights", "5 to 50 kg"], ["Inscription", "Optional"]] },
  { slug: "b2b-deepa-stand", cat: "temple", market: "b2b", name: "Kuthu Vilakku / Deepa Stand", short: "3–6 ft", desc: "Tall brass lamp stands for temple halls.", price: 9800, unit: "per piece", visual: pic, moq: 2, step: 1, tiers: [{ min: 2, price: 9800 }, { min: 10, price: 9100 }], lead: "3 weeks", sample: false, details: [["Heights", "3, 4, 5, 6 ft"]] },
  { slug: "b2b-abhishek-set", cat: "temple", market: "b2b", name: "Abhishek Vessel Set", short: "Copper · 11 pieces", desc: "Copper abhishek patra, kalash, panchapatra and stands.", price: 7400, unit: "per set", visual: pic, moq: 2, step: 1, tiers: [{ min: 2, price: 7400 }, { min: 10, price: 6900 }], lead: "2 weeks", sample: false, details: [["Pieces", "11"]] },
  { slug: "b2b-tumbled-mix", cat: "crystals", market: "b2b", name: "Tumbled Stones — Mixed", short: "20–30 mm", desc: "Amethyst, rose quartz, citrine-tone, tiger eye and more, by the kilo.", price: 780, unit: "per kg", visual: pic, moq: 10, step: 5, tiers: [{ min: 10, price: 780 }, { min: 50, price: 690 }], lead: "7 days", sample: true, details: [["Size", "20–30 mm"]] },
  { slug: "b2b-amethyst-clusters", cat: "crystals", market: "b2b", name: "Amethyst Clusters", short: "Display grade", desc: "Uruguay/Brazil clusters, display grade, weighed lots.", price: 1450, unit: "per kg", visual: pic, moq: 10, step: 5, tiers: [{ min: 10, price: 1450 }, { min: 40, price: 1300 }], lead: "10 days", sample: true, details: [["Grade", "Display"]] },
  { slug: "b2b-raw-quartz", cat: "crystals", market: "b2b", name: "Raw Clear Quartz", short: "Rough points", desc: "Rough clear quartz points for grids and decor.", price: 520, unit: "per kg", visual: pic, moq: 25, step: 25, tiers: [{ min: 25, price: 520 }, { min: 100, price: 450 }], lead: "7 days", sample: true, details: [["Form", "Rough points"]] },
  { slug: "b2b-diwali-hamper", cat: "hampers", market: "b2b", name: "Corporate Diwali Hamper", short: "Branded sleeve", desc: "Brass diya pair, organic sweets, incense and a card in a branded green box.", price: 1250, unit: "per hamper", visual: pic, moq: 50, step: 25, tiers: [{ min: 50, price: 1250 }, { min: 200, price: 1120 }, { min: 1000, price: 990 }], lead: "2–3 weeks", sample: true, details: [["Branding", "Sleeve + card"]] },
  { slug: "b2b-wellness-hamper", cat: "hampers", market: "b2b", name: "Mindful Wellness Hamper", short: "Year-round", desc: "Singing bowl, incense, journal and herbal tea for onboarding or events.", price: 1850, unit: "per hamper", visual: pic, moq: 30, step: 10, tiers: [{ min: 30, price: 1850 }, { min: 150, price: 1690 }], lead: "2–3 weeks", sample: true, details: [["Branding", "Box + card"]] },
  { slug: "b2b-zodiac-gift", cat: "hampers", market: "b2b", name: "Zodiac Desk Gift", short: "Personalised by sign", desc: "Brass zodiac paperweight with a sign card, packed per employee.", price: 690, unit: "per gift", visual: pic, moq: 50, step: 50, tiers: [{ min: 50, price: 690 }, { min: 300, price: 610 }], lead: "3 weeks", sample: true, details: [["Personalisation", "By sign"]] },
];

export const PRODUCT_BY_SLUG = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]));

export function productImage(p: Product) {
  return CATEGORY_BY_ID[p.cat]?.image ?? "";
}

/** Effective unit price for a B2B quantity (tiered). */
export function tierPrice(p: Product, qty: number) {
  if (!p.tiers?.length) return p.price;
  let price = p.tiers[0].price;
  for (const t of p.tiers) if (qty >= t.min) price = t.price;
  return price;
}

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

// ── Remedy reference tables (traditional correspondences) ──
export const PLANET_REMEDY: Record<string, { gem: string; gemSlug: string; alt: string; mukhi: number; deity: string; mantra: string; day: string; colour: string; metal: string; caution?: string }> = {
  Su: { gem: "Ruby", gemSlug: "ruby-manik", alt: "Red garnet", mukhi: 1, deity: "Surya", mantra: "Om Suryaya Namah", day: "Sunday", colour: "Red / saffron", metal: "Gold, copper" },
  Mo: { gem: "Pearl", gemSlug: "pearl-moti", alt: "Moonstone", mukhi: 2, deity: "Chandra · Shiva", mantra: "Om Chandraya Namah", day: "Monday", colour: "White", metal: "Silver" },
  Ma: { gem: "Red Coral", gemSlug: "red-coral-moonga", alt: "Carnelian", mukhi: 3, deity: "Mangal · Hanuman", mantra: "Om Mangalaya Namah", day: "Tuesday", colour: "Red", metal: "Copper, gold" },
  Me: { gem: "Emerald", gemSlug: "emerald-panna", alt: "Peridot", mukhi: 4, deity: "Budha · Vishnu", mantra: "Om Budhaya Namah", day: "Wednesday", colour: "Green", metal: "Gold, silver" },
  Ju: { gem: "Yellow Sapphire", gemSlug: "yellow-sapphire-pukhraj", alt: "Yellow topaz, citrine", mukhi: 5, deity: "Guru · Brihaspati", mantra: "Om Gurave Namah", day: "Thursday", colour: "Yellow", metal: "Gold" },
  Ve: { gem: "Diamond", gemSlug: "diamond-opal-shukra", alt: "White sapphire, opal", mukhi: 6, deity: "Shukra · Lakshmi", mantra: "Om Shukraya Namah", day: "Friday", colour: "White / pastel", metal: "Silver, platinum" },
  Sa: { gem: "Blue Sapphire", gemSlug: "blue-sapphire-neelam", alt: "Amethyst, iolite", mukhi: 7, deity: "Shani · Hanuman", mantra: "Om Shanaye Namah", day: "Saturday", colour: "Black / dark blue", metal: "Iron, panchdhatu", caution: "Tradition treats Blue Sapphire as fast-acting and risky. Consult first and use a trial period." },
  Ra: { gem: "Hessonite", gemSlug: "hessonite-gomed", alt: "—", mukhi: 8, deity: "Durga", mantra: "Om Rahave Namah", day: "Saturday", colour: "Smoky blue", metal: "Panchdhatu", caution: "A shadow-planet stone. Consult a qualified astrologer before wearing." },
  Ke: { gem: "Cat's Eye", gemSlug: "cats-eye-lehsunia", alt: "—", mukhi: 9, deity: "Ganesha", mantra: "Om Ketave Namah", day: "Tuesday", colour: "Grey / multicolour", metal: "Panchdhatu", caution: "A shadow-planet stone. Consult a qualified astrologer before wearing." },
};

export const MUKHI_INFO: Record<number, { planet: string; deity: string; note: string }> = {
  1: { planet: "Sun", deity: "Shiva", note: "Very rare and often faked. Insist on X-ray verification." },
  2: { planet: "Moon", deity: "Ardhanarishvara", note: "Traditionally for harmony in relationships." },
  3: { planet: "Mars", deity: "Agni", note: "Traditionally for courage and letting go of the past." },
  4: { planet: "Mercury", deity: "Brahma", note: "Traditionally for learning and speech." },
  5: { planet: "Jupiter", deity: "Kalagni Rudra", note: "The common, universal bead — suitable for everyone." },
  6: { planet: "Venus", deity: "Kartikeya", note: "Traditionally for steadiness and the arts." },
  7: { planet: "Saturn", deity: "Mahalakshmi", note: "Traditionally for patience and prosperity." },
  8: { planet: "Rahu", deity: "Ganesha", note: "Traditionally for removing obstacles." },
  9: { planet: "Ketu", deity: "Durga", note: "Traditionally for energy and protection." },
  10: { planet: "All (protective)", deity: "Vishnu", note: "Traditionally worn as a general protective bead." },
  11: { planet: "—", deity: "Hanuman", note: "Traditionally for meditation and fearlessness." },
  12: { planet: "Sun", deity: "Surya", note: "Traditionally for vitality and leadership." },
  13: { planet: "Venus", deity: "Kamadeva", note: "Traditionally for charisma and devotion." },
  14: { planet: "Saturn", deity: "Hanuman / Shiva", note: "Rare and expensive. Insist on X-ray verification." },
};
