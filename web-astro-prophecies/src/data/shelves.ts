/**
 * The Library's eight subject menus. Titles and authors are listed by name only, as supplied.
 * `link` is left empty on purpose: add each book's link here when it is ready.
 * No publication years or publishers are recorded because none were supplied.
 */
import { EXTRA_A } from "./shelvesA";
import { EXTRA_B } from "./shelvesB";
import { EXTRA_C } from "./shelvesC";

export type Era = "Classic" | "Modern" | "Latest";
export interface ShelfBook { title: string; author: string; era: Era; note?: string; link?: string }
export interface ShelfSystem { id: string; name: string; books: ShelfBook[] }
export interface Subject { slug: string; name: string; covers: string; systems: ShelfSystem[] }

const b = (title: string, author: string, era: Era, note?: string): ShelfBook => ({ title, author, era, note });
const sys = (name: string, books: ShelfBook[]): ShelfSystem => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), name, books });

export const ERA_RANK: Record<Era, number> = { Classic: 0, Modern: 1, Latest: 2 };

export const SUBJECTS: Subject[] = [
  { slug: "jyotish", name: "Astrology (Jyotish)", covers: "Parashari, Jaimini, Tajika, Bhrigu & Nadi, KP Astrology, Prashna, Muhurtha, and Medical/Financial", systems: [
    sys("Parashari System", [
      b("Brihat Parashara Hora Shastra (BPHS)", "Maharishi Parasara", "Classic"),
      b("Phaladeepika", "Mantreshwara", "Classic"),
      b("Uttara Kalamrita", "Kalidasa", "Classic"),
      b("Jataka Parijata", "Lord Vaidyanatha", "Classic"),
      b("Core Vedic Astrology Concepts", "K.N. Rao", "Modern"),
    ]),
    sys("Jaimini System", [
      b("Jaimini Sutras", "Maharishi Jaimini", "Classic"),
      b("Studies in Jaimini Astrology", "B.V. Raman", "Modern"),
      b("Jaimini Jyotish", "Iranganti Rangacharya", "Modern"),
    ]),
    sys("Tajika (Varshaphal)", [
      b("Neelakanthi (Tajika Neelakantha)", "Neelakantha Daivajna", "Classic"),
      b("Varshaphal: The Annual Horoscope", "B.V. Raman", "Modern"),
      b("Tajika Shastra", "Gopesh Kumar Ojha", "Modern"),
    ]),
    sys("Bhrigu & Nadi Astrology", [
      b("Bhrigu Nadi Astrology", "R.G. Rao", "Modern"),
      b("Meena Nadi", "K.S. Krishnamurti", "Modern"),
      b("Dhruva Nadi (Translated Manuscripts)", "Translated manuscripts", "Classic"),
    ]),
    sys("Krishnamurti Paddhati (KP Astrology)", [
      b("Reader 1 to 6", "K.S. Krishnamurti", "Classic"),
      b("KP Astrology: The Hidden Secrets", "Sunil Gondhalekar", "Modern"),
      b("Advanced KP Astrology", "K. Subramaniam", "Latest"),
    ]),
    sys("Prashna (Horary Astrology)", [
      b("Prashna Marga", "Narayana", "Classic", "Translated by B.V. Raman"),
      b("Prashna Tantra", "Neelakantha Daivajna", "Classic"),
      b("Horary Astrology", "K.N. Rao", "Modern"),
    ]),
    sys("Muhurtha (Electional Astrology)", [
      b("Muhurtha (Electional Astrology)", "B.V. Raman", "Classic"),
      b("Kaal Prakashika", "Anonymous / Traditional", "Classic"),
    ]),
    sys("Medical & Financial Astrology", [
      b("Medical Astrology", "Dr. Jagannath Rao", "Modern"),
      b("Financial Astrology", "David Williams", "Classic"),
      b("Astro-Economics and Market Timing", "Arch Crawford", "Latest"),
    ]),
  ] },
  { slug: "western-hellenistic", name: "Western & Hellenistic Astrology", covers: "Hellenistic, Traditional & Medieval, and Psychological/Evolutionary", systems: [
    sys("Hellenistic Astrology", [
      b("Anthology (Books I-IX)", "Vettius Valens", "Classic"),
      b("Carmen Astrologicum", "Dorotheus of Sidon", "Classic"),
      b("Hellenistic Astrology: The Study of Fate and Fortune", "Demetra George", "Modern"),
    ]),
    sys("Traditional & Medieval Astrology", [
      b("The Introduction to Astrology", "William Lilly", "Classic"),
      b("Liber Astronomiae (The Book of Astronomy)", "Guido Bonatti", "Classic"),
    ]),
    sys("Modern Psychological & Evolutionary Astrology", [
      b("Astrology, Psychology and the Four Elements", "Liz Greene", "Modern"),
      b("Evolutionary Astrology: The Journey of the Soul Through States of Consciousness", "Steven Forrest", "Modern"),
    ]),
  ] },
  { slug: "numerology-nameology", name: "Numerology & Nameology", covers: "Chaldean, Pythagorean/Western, Tamil/Vedic, and Kabbalah/Gematria", systems: [
    sys("Chaldean Numerology", [
      b("The Book of Numbers", "Cheiro", "Classic"),
      b("Chaldean Numerology and the Name", "Linda Goodman", "Modern"),
    ]),
    sys("Pythagorean & Western Numerology", [
      b("The Romance of Numbers", "L. Dow Balliett", "Classic"),
      b("The Complete Book of Numerology", "David A. Phillips", "Modern"),
    ]),
    sys("Tamil / Vedic Numerology (Indian)", [
      b("Science of Fortune", "Pandit Sethuraman", "Classic"),
      b("Advanced Vedic Numerology", "M.K. Viswanath", "Latest"),
    ]),
    sys("Kabbalah & Gematria", [
      b("The Kabbalah of Numbers", "Sepharial", "Classic"),
      b("Sefer Yetzirah: The Book of Creation", "Aryeh Kaplan (translator)", "Classic", "Translated by Aryeh Kaplan"),
    ]),
  ] },
  { slug: "chinese", name: "Chinese Astrology & Metaphysics", covers: "BaZi, Zi Wei Dou Shu, I Ching, and Tung Shing Almanac", systems: [
    sys("BaZi (Four Pillars of Destiny)", [
      b("The BaZi Ten Gods", "Joey Yap", "Modern"),
      b("Destiny Code: Your Guide to the Four Pillars of Destiny", "Joey Yap", "Modern"),
    ]),
    sys("Zi Wei Dou Shu (Purple Star Astrology)", [
      b("Zi Wei Dou Shu (Purple Star Astrology)", "Raymond Lo", "Modern"),
      b("The Astrological Chart of Purple Star", "Traditional Masters", "Classic"),
    ]),
    sys("I Ching (Book of Changes)", [
      b("I Ching: Book of Changes", "Wilhelm / Baynes (translators)", "Classic", "Wilhelm/Baynes Translation"),
      b("The Complete I Ching", "Taoist Master Alfred Huang", "Modern"),
    ]),
    sys("Chinese Almanac (Tung Shing)", [
      b("Tung Shing: The Chinese Auspicious Almanac", "Annual editions", "Latest", "Annual Editions"),
    ]),
  ] },
  { slug: "vastu", name: "Vastu Shastra & Spatial Architecture", covers: "Traditional/Historical, Residential/Commercial, and Astro-Vastu", systems: [
    sys("Traditional & Historical Texts", [
      b("Mayamata: An Indian Treatise on Housing, Architecture and Iconography", "Bruno Dagens", "Classic"),
      b("Viswakarma Prakash", "Acharya Viswakarma", "Classic"),
      b("Samarangana Sutradhara", "King Bhoja", "Classic"),
    ]),
    sys("Residential & Commercial Vastu (Manusha Vastu)", [
      b("Vastu: The Indian Art of Placement", "Hareesh Johari", "Modern"),
      b("Vastu Shastra: Hindu Science of Architecture", "Surender Sahai", "Modern"),
    ]),
    sys("Astro-Vastu & Modern Applications", [
      b("Astro Vastu", "Khushdeep Bansal", "Modern"),
      b("Scientific Vastu and Energy Balancing", "Contemporary architects", "Latest"),
    ]),
  ] },
  { slug: "palmistry-physiognomy", name: "Palmistry & Physiognomy (Samudrika Shastra)", covers: "Hastarekha Shastra and Face Reading/Mian Xiang", systems: [
    sys("Palmistry (Hastarekha Shastra)", [
      b("Language of the Hand", "Cheiro", "Classic"),
      b("Laws of Scientific Hand Reading", "William G. Benham", "Classic"),
      b("The Human Hand: A Manual of Palmistry", "Dr. Charlotte Wolff", "Modern"),
    ]),
    sys("Face Reading (Mian Xiang / Samudrika Lakshan)", [
      b("The Wisdom of the Face", "Jean Haner", "Modern"),
      b("Samudrika Shastra: Face and Body Reading", "Traditional texts", "Classic"),
    ]),
  ] },
  { slug: "divination-cartomancy", name: "Divination & Cartomancy", covers: "Tarot Reading and Runes/Scrying", systems: [
    sys("Tarot Reading", [
      b("The Pictorial Key to the Tarot", "Arthur Edward Waite", "Classic"),
      b("Seventy-Eight Degrees of Wisdom", "Rachel Pollack", "Modern"),
      b("Tarot for Troubled Times", "Shaheen Miro and Theresa Reed", "Latest"),
    ]),
    sys("Runes & Scrying", [
      b("The Book of Runes", "Ralph H. Blum", "Modern"),
      b("Teutonic Magic: The Magical & Divinatory Aspects of the Runes", "Kveldulf Gundarsson", "Modern"),
    ]),
  ] },
  { slug: "mantra-tantra-yantra", name: "Mantra, Tantra, Yantra & Remedial Sciences", covers: "Mantra Shastra, Sacred Geometry/Yantras, and Ratna Shastra/Gemmology", systems: [
    sys("Mantra Shastra & Japa Yoga", [
      b("Mantra Mahodadhi", "Mahidhara", "Classic"),
      b("Japa Yoga: A Comprehensive Treatise on Mantra-Shastra", "Swami Sivananda", "Modern"),
    ]),
    sys("Yantra, Mandala & Sacred Geometry", [
      b("Yantra: The Tantric Symbol of Cosmic Unity", "Madhu Khanna", "Modern"),
      b("The Tantric Tradition", "Sir John Woodroffe (Arthur Avalon)", "Classic"),
    ]),
    sys("Gemmology & Remedial Measures (Ratna Shastra)", [
      b("Gems and Astrology", "Dr. S.P. Bhagat", "Modern"),
      b("Astrological Gemstones", "Richard S. Brown", "Modern"),
    ]),
  ] },
];

// Merge the extra titles (names only; no links) into each system, skipping any title already listed.
const ERA_CODE = { C: "Classic", M: "Modern", L: "Latest" } as const;
for (const extra of [EXTRA_A, EXTRA_B, EXTRA_C]) {
  for (const [slug, bySystem] of Object.entries(extra)) {
    const subject = SUBJECTS.find((x) => x.slug === slug);
    if (!subject) continue;
    const seen = new Set(subject.systems.flatMap((x) => x.books.map((bk) => bk.title.toLowerCase())));
    for (const [systemName, list] of Object.entries(bySystem)) {
      const system = subject.systems.find((x) => x.name === systemName);
      if (!system) continue;
      for (const [title, author, code, note] of list) {
        if (seen.has(title.toLowerCase())) continue;
        seen.add(title.toLowerCase());
        system.books.push({ title, author, era: ERA_CODE[code], note });
      }
    }
  }
}

export const subjectBySlug = (slug: string) => SUBJECTS.find((s) => s.slug === slug);
export const subjectCount = (s: Subject) => s.systems.reduce((n, x) => n + x.books.length, 0);
export const subjectHref = (s: Subject) => `/library/subject/${s.slug}`;
