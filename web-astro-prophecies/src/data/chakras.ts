/** Free Tools › Chakras. Names and spellings are the user's, in their order. */
export interface ChakraLink {
  /** User's name, without the word Chakra. */
  name: string;
  slug: string;
  /** Jyotish Studio key, only when a figure is already drawn. */
  studio?: string;
}

export const CHAKRAS: ChakraLink[] = [
  { name: "Sarvatobhadra", slug: "sarvatobhadra", studio: "Sarvatobhadra" },
  { name: "Kota", slug: "kota", studio: "Kota" },
  { name: "Tripataka", slug: "tripataka" },
  { name: "Sudarshana", slug: "sudarshana", studio: "Sudarshana" },
  { name: "Kurma", slug: "kurma", studio: "Kurma" },
  { name: "Rahu Kalanala", slug: "rahu-kalanala" },
  { name: "Surya Kalanala", slug: "surya-kalanala" },
  { name: "Chandra Kalanala", slug: "chandra-kalanala", studio: "Chandra Kalanala" },
  { name: "Sankranti", slug: "sankranti" },
  { name: "Goodha", slug: "goodha" },
  { name: "Ghora", slug: "ghora" },
  { name: "Gaja", slug: "gaja" },
  { name: "Nakshatra Dik", slug: "nakshatra-dik", studio: "Nakshatra Dik" },
  { name: "Kalasha Vastu Purusha", slug: "kalasha-vastu-purusha" },
  { name: "Simhasan", slug: "simhasan" },
  { name: "Chhatra", slug: "chhatra" },
  { name: "Sangatha", slug: "sangatha" },
  { name: "Purushakar Graha", slug: "purushakar-graha" },
  { name: "Dimba", slug: "dimba" },
  { name: "Shatapada", slug: "shatapada", studio: "Shatapada" },
  { name: "Ansha", slug: "ansha" },
  { name: "Sapta Nadi", slug: "sapta-nadi", studio: "Sapta Nadi" },
  { name: "Trinadi", slug: "trinadi", studio: "Trinadi" },
  { name: "Samundra", slug: "samundra" },
  { name: "Pataki Arishta", slug: "pataki-arishta" },
  { name: "Shoola", slug: "shoola" },
  { name: "Panchaswara", slug: "panchaswara" },
  { name: "Disha", slug: "disha" },
  { name: "Kakshya", slug: "kakshya", studio: "Kakshya" },
];

export const chakraLabel = (c: ChakraLink) => `${c.name} Chakra`;

export function chakraHref(c: ChakraLink) {
  return c.studio
    ? `/software/astrology?tab=chakras&chakra=${encodeURIComponent(c.studio)}`
    : `/chakras#${c.slug}`;
}
