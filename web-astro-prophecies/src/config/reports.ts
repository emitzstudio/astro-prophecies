// Reports catalogue and pricing. Everything a price page needs lives here, so
// prices, tiers and new report types (for example Lal Kitab) change in one place.
export type TierId = 1 | 2 | 3;
export type ReportId = "natal" | "varshaphal" | "numerology" | "loshu" | "kp" | "dasha" | "match" | "prashna" | "bazi";

export interface TierConfig {
  id: TierId; name: string; pages: number; pdf: number; hard: number;
  /** Plain-language inclusions shown on the comparison. */
  natal: string[];
  /** Whether classical source names appear in the report. */
  references: boolean;
}

export const PRICING = {
  currency: "₹",
  /** "inclusive" | "exclusive" | "none": shown beside every price. */
  gst: "inclusive" as "inclusive" | "exclusive" | "none",
  gstNote: { inclusive: "Prices include GST", exclusive: "GST extra at checkout", none: "" },
  /** Free text: set when international delivery is decided. */
  internationalShipping: "International shipping: to be announced",
  hardCopyNote: "A hard copy always includes the PDF.",
  ordering: false as boolean,
};

export const TIER_LIST: TierConfig[] = [
  { id: 1, name: "Basic", pages: 20, pdf: 188, hard: 1188, references: false,
    natal: ["Lagna, Rashi and Navamsha charts in North and South style", "Planet positions and nakshatra table", "Avakahada Chakra and Vimshottari table", "Shadbala and Bhava Bala summary", "Key yogas, Manglik, Kaal Sarp and Sade Sati status", "Short predictions: personality, career, wealth, marriage, health"] },
  { id: 2, name: "Intermediate", pages: 50, pdf: 388, hard: 2288, references: false,
    natal: ["Everything in Basic", "All 16 divisional charts, with readings for the key ones", "Ashtakavarga: Sarva and Bhinna", "House-by-house, planet-in-house and planet-in-sign predictions", "A paragraph per Mahadasha and lines per Antardasha", "Gemstone, mantra and lifestyle remedies"] },
  { id: 3, name: "Advanced", pages: 100, pdf: 588, hard: 3388, references: true,
    natal: ["Everything in Intermediate", "A full page for each divisional chart", "Deep house-lord analysis and yogas with source texts", "Arudha, Jaimini karakas, Ishta Devata", "Eight life-area chapters: education to spirituality", "Five-year transits of Saturn, Jupiter and Rahu-Ketu", "Detailed remedies"] },
];
export const tierOf = (id: TierId) => TIER_LIST.find((t) => t.id === id)!;
export const inr = (n: number) => `${PRICING.currency}${n.toLocaleString("en-IN")}`;

export interface ReportType { id: ReportId; title: string; blurb: string; icon: "natal" | "year" | "num" | "grid" | "kp" | "dasha" | "match" | "ask" | "bazi"; ready: boolean }
export const REPORT_TYPES: ReportType[] = [
  { id: "natal", title: "Natal Chart Report", blurb: "Your birth chart, planets, periods and predictions in classical Vedic style.", icon: "natal", ready: true },
  { id: "varshaphal", title: "Varshaphal (Annual)", blurb: "A year ahead from your solar-return chart.", icon: "year", ready: false },
  { id: "numerology", title: "Numerology", blurb: "Life path, destiny and name numbers explained.", icon: "num", ready: false },
  { id: "loshu", title: "Lo Shu Grid", blurb: "The 3 by 3 grid of your birth date, with arrows and missing numbers.", icon: "grid", ready: false },
  { id: "kp", title: "KP Natal", blurb: "Krishnamurti Paddhati: cusps, sub-lords and event timing.", icon: "kp", ready: false },
  { id: "dasha", title: "Dasha, Antar and Pratyantar", blurb: "Your planetary periods in detail, down to the days.", icon: "dasha", ready: false },
  { id: "match", title: "Match Making", blurb: "Compatibility of two charts: Guna Milan and more.", icon: "match", ready: false },
  { id: "prashna", title: "Prashna", blurb: "An answer to one question from the moment you ask.", icon: "ask", ready: false },
  { id: "bazi", title: "Chinese BaZi", blurb: "Four Pillars of Destiny from your birth date and time.", icon: "bazi", ready: false },
];
