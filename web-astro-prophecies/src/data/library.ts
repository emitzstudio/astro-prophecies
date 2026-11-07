// The Library: the classic texts students ask for, grouped by realm.
// Only public-domain works are published in full here. Works still under copyright
// are listed for reference only — their text is never reproduced on this site.

export type LibraryStatus = "full" | "scan" | "copyright";

export interface LibraryLink { label: string; url: string }

export interface LibraryBook {
  slug: string;
  category: LibraryCategoryId;
  title: string;
  author: string;
  /** Only given where the date is well established. */
  year?: string;
  status: LibraryStatus;
  /** Our own one-line note on what the book is (never publisher copy). */
  note: string;
  /** Why the text is or is not on the site. */
  rights: string;
  /** Path of the bundled reader edition (status "full"). */
  edition?: string;
  links?: LibraryLink[];
  /** A related page on this site. */
  related?: { label: string; to: string };
}

export type LibraryCategoryId = "classics" | "numerology" | "kp" | "horary" | "vastu" | "chinese" | "tarot" | "ephemeris" | "panchang";

export const LIBRARY_CATEGORIES: { id: LibraryCategoryId; name: string; realm: string }[] = [
  { id: "classics", name: "Astrology Classics", realm: "Vedic & Western" },
  { id: "numerology", name: "Numerology & Lo Shu Grid", realm: "Numbers" },
  { id: "kp", name: "KP System (Krishnamurti Paddhati)", realm: "Stellar astrology" },
  { id: "horary", name: "Horary Astrology", realm: "Prashna" },
  { id: "vastu", name: "Vastu Shastra", realm: "Space & dwelling" },
  { id: "chinese", name: "Chinese Astrology", realm: "BaZi & zodiac" },
  { id: "tarot", name: "Tarot", realm: "Reflection" },
  { id: "ephemeris", name: "Ephemerides", realm: "Planet positions" },
  { id: "panchang", name: "Panchangs & Almanacs", realm: "The Hindu calendar" },
];

const COPYRIGHT = "This book is still under copyright, so we can't publish its text. Please read it in a licensed edition from the publisher, a bookshop or your library.";
const SANSKRIT = "The original Sanskrit text is ancient and in the public domain, but the English translations in print are under copyright. We'll add the original once we can bundle a clean, verified edition.";
const ALMANAC = "A yearly almanac still in print and under copyright, so we don't reproduce its tables. Buy the current year's edition from the publisher or a bookshop. For today's tithi, nakshatra, yoga and muhurtas, use our own Panchang, calculated live for your city.";
const webSearch = (q: string): LibraryLink => ({ label: "Search for this year's edition", url: `https://duckduckgo.com/?q=${encodeURIComponent(q)}` });
const OUR_PANCHANG = { label: "Today's Panchang on this site", to: "/panchang" };
const openLibrary = (q: string): LibraryLink => ({ label: "Find editions on Open Library", url: `https://openlibrary.org/search?q=${encodeURIComponent(q)}` });

export const LIBRARY: LibraryBook[] = [
  // ---- Astrology Classics
  { slug: "brihat-parashara-hora-shastra", category: "classics", title: "Brihat Parashara Hora Shastra", author: "Sage Parashara", status: "copyright",
    note: "The foundational compendium of Parashari jyotisha: signs, houses, vargas, yogas and dashas.", rights: SANSKRIT, links: [openLibrary("Brihat Parashara Hora Shastra")] },
  { slug: "bhavartha-ratnakara", category: "classics", title: "Bhavartha Ratnakara", author: "Shri Ramanuja", status: "copyright",
    note: "A short classic of yoga combinations, arranged house by house from each ascendant.", rights: SANSKRIT, links: [openLibrary("Bhavartha Ratnakara")] },
  { slug: "light-on-life", category: "classics", title: "Light on Life: An Introduction to the Astrology of India", author: "Hart de Fouw & Dr. Robert Svoboda", status: "copyright",
    note: "A modern English introduction to Indian astrology.", rights: COPYRIGHT, links: [openLibrary("Light on Life de Fouw Svoboda")] },
  { slug: "christian-astrology", category: "classics", title: "Christian Astrology", author: "William Lilly", year: "1647", status: "scan",
    note: "Lilly's three books on the elements of astrology, horary questions and nativities — the backbone of traditional Western horary.",
    rights: "Public domain. We haven't found a clean, freely licensed transcription yet, so for now you can read a scan of the 1647 printing online.",
    links: [{ label: "Read the 1647 scan (Internet Archive)", url: "https://archive.org/details/b30338724" }] },
  { slug: "the-astrological-houses", category: "classics", title: "The Astrological Houses", author: "Dane Rudhyar", status: "copyright",
    note: "A psychological reading of the twelve houses.", rights: COPYRIGHT, links: [openLibrary("The Astrological Houses Rudhyar")] },

  // ---- Numerology
  { slug: "cheiros-book-of-numbers", category: "numerology", title: "Cheiro's Book of Numbers", author: "Cheiro (Count Louis Hamon)", year: "1926", status: "scan",
    note: "Cheiro's system of single and compound numbers and their planetary links.",
    rights: "Public domain. The only free copy we've found is a machine-read scan with many errors in the numbers, so we link to the scan instead of publishing a version that could mislead you.",
    links: [{ label: "Read the scan (Internet Archive)", url: "https://archive.org/details/in.ernet.dli.2015.70770" }] },
  { slug: "complete-book-of-numerology", category: "numerology", title: "The Complete Book of Numerology", author: "David A. Phillips", status: "copyright",
    note: "A modern guide to Pythagorean name and birth numbers.", rights: COPYRIGHT, links: [openLibrary("The Complete Book of Numerology David Phillips")] },
  { slug: "numerology-lo-shu-grid", category: "numerology", title: "Numerology and The Lo Shu Grid", author: "Harish Johari", status: "copyright",
    note: "Numbers read through the Lo Shu magic square (title as listed).", rights: COPYRIGHT, links: [openLibrary("Harish Johari numerology")] },
  { slug: "ultimate-guide-to-numerology", category: "numerology", title: "The Ultimate Guide to Numerology", author: "Tania Gabrielle", status: "copyright",
    note: "A contemporary numerology handbook.", rights: COPYRIGHT, links: [openLibrary("The Ultimate Guide to Numerology Tania Gabrielle")] },

  // ---- KP
  { slug: "kp-reader", category: "kp", title: "KP Astrology Reader, Vol. 1–6", author: "K. S. Krishnamurti", status: "copyright",
    note: "The six-volume course in which Krishnamurti set out the KP method.", rights: COPYRIGHT, links: [openLibrary("Krishnamurti Padhdhati Reader")] },
  { slug: "casting-the-horoscope-kp", category: "kp", title: "Casting the Horoscope: KP System", author: "K. Hariharan", status: "copyright",
    note: "How to erect a KP chart: cusps, stars, subs.", rights: COPYRIGHT, links: [openLibrary("Casting the Horoscope Krishnamurti")] },
  { slug: "predictive-stellar-astrology", category: "kp", title: "Predictive Stellar Astrology", author: "K. S. Krishnamurti", status: "copyright",
    note: "Prediction with star lords and sub lords.", rights: COPYRIGHT, links: [openLibrary("Predictive Stellar Astrology Krishnamurti")] },

  // ---- Horary
  { slug: "prashna-marga", category: "horary", title: "Prashna Marga", author: "Harihara (tr. B. V. Raman)", status: "copyright",
    note: "The great Kerala manual of horary astrology.", rights: SANSKRIT, links: [openLibrary("Prasna Marga Raman")] },
  { slug: "horary-astrology-plain-and-simple", category: "horary", title: "Horary Astrology: Plain and Simple", author: "Anthony Louis", status: "copyright",
    note: "A modern workbook of traditional Western horary.", rights: COPYRIGHT, links: [openLibrary("Horary Astrology Plain and Simple Anthony Louis")] },
  { slug: "the-horary-textbook", category: "horary", title: "The Horary Textbook", author: "John Frawley", status: "copyright",
    note: "A complete course in traditional horary judgement.", rights: COPYRIGHT, links: [openLibrary("The Horary Textbook John Frawley")] },

  // ---- Vastu
  { slug: "brihat-samhita-vastu", category: "vastu", title: "Brihat Samhita (Vastu chapters)", author: "Varahamihira", status: "scan",
    note: "Varahamihira's encyclopedia; its chapters on house sites and building are a classical Vastu source.",
    rights: "Public domain. N. Chidambaram Iyer's 1884 English translation can be read as a scan; a clean text edition is still to come.",
    links: [{ label: "Read Iyer's 1884 translation (scan)", url: "https://archive.org/details/brihatsamhitaenglishtranslationchidambaramiyerpart121884_478_p" }, { label: "H. Kern's 1865 edition (scan)", url: "https://archive.org/details/wg1077" }] },
  { slug: "mayamatam", category: "vastu", title: "Mayamatam: Treatise of Housing, Architecture and Iconography", author: "Bruno Dagens / Mayasura", status: "copyright",
    note: "A classical South Indian treatise on architecture, here in Dagens' translation.", rights: SANSKRIT, links: [openLibrary("Mayamatam Dagens")] },
  { slug: "vastu-shastra-jayshree-om", category: "vastu", title: "Vastu Shastra: Ancient Science of Indian Architecture", author: "Dr. Jayshree Om", status: "copyright",
    note: "A modern introduction to Vastu principles.", rights: COPYRIGHT, links: [openLibrary("Vastu Shastra Jayshree Om")] },

  // ---- Chinese
  { slug: "handbook-of-chinese-horoscopes", category: "chinese", title: "The Handbook of Chinese Horoscopes", author: "Theodora Lau & Laura Lau", status: "copyright",
    note: "The twelve animal signs and their combinations.", rights: COPYRIGHT, links: [openLibrary("Handbook of Chinese Horoscopes Theodora Lau")] },
  { slug: "complete-guide-to-chinese-astrology", category: "chinese", title: "The Complete Guide to Chinese Astrology", author: "Derek Walters", status: "copyright",
    note: "Chinese astrology from its calendar foundations.", rights: COPYRIGHT, links: [openLibrary("Complete Guide to Chinese Astrology Derek Walters")] },

  // ---- Tarot
  { slug: "pictorial-key-to-the-tarot", category: "tarot", title: "The Pictorial Key to the Tarot", author: "Arthur Edward Waite", year: "1910", status: "full",
    note: "Waite's guide to the Rider–Waite–Smith deck, illustrated with Pamela Colman Smith's original card designs.",
    rights: "Public domain. The full text is reproduced as published, from the proofread Wikisource transcription; only page numbers were removed.",
    edition: "/library/pictorial-key-to-the-tarot.v1.json",
    links: [{ label: "Source transcription (Wikisource)", url: "https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot" }] },
  { slug: "seventy-eight-degrees-of-wisdom", category: "tarot", title: "Seventy-Eight Degrees of Wisdom", author: "Rachel Pollack", status: "copyright",
    note: "A modern, card-by-card study of the tarot as a path of reflection.", rights: COPYRIGHT, links: [openLibrary("Seventy-Eight Degrees of Wisdom Rachel Pollack")] },

  // ---- Ephemerides
  { slug: "lahiris-indian-ephemeris", category: "ephemeris", title: "Lahiri's Indian Ephemeris of Planets' Positions", author: "N. C. Lahiri (Astro-Research Bureau, Kolkata)", status: "copyright",
    note: "The standard yearly sidereal ephemeris for Indian astrologers, giving daily positions with the Lahiri (Chitrapaksha) ayanamsa — the same ayanamsa this site uses by default.",
    rights: "Published every year and under copyright, so we don't reproduce its tables. Our charts compute the same positions live with an open-source ephemeris.", links: [openLibrary("Lahiri Indian Ephemeris")], related: { label: "How we calculate positions", to: "/learn/methodology" } },
  { slug: "lahiris-tables-of-ascendants", category: "ephemeris", title: "Lahiri's Tables of Ascendants", author: "N. C. Lahiri", status: "copyright",
    note: "Tables for working out the Lagna and house cusps by latitude and sidereal time — the hand-calculation companion to the ephemeris, long used by KP students.",
    rights: COPYRIGHT, links: [openLibrary("Lahiri Tables of Ascendants")] },
  { slug: "raphaels-ephemeris", category: "ephemeris", title: "Raphael's Astronomical Ephemeris of the Planets' Places", author: "\"Raphael\" (London)", status: "scan",
    note: "The classic yearly Western (tropical) ephemeris, printed in London since the 19th century and still published today.",
    rights: "Old volumes are in the public domain and can be read as scans; recent years are under copyright. Here is the 1883 volume.",
    links: [{ label: "Read the 1883 volume (scan)", url: "https://archive.org/details/raphaelsastrono00raphgoog" }] },
  { slug: "american-ephemeris-21st-century", category: "ephemeris", title: "The American Ephemeris for the 21st Century", author: "Neil F. Michelsen & Rique Pottenger", status: "copyright",
    note: "A widely used tropical ephemeris giving midnight positions of the planets for a whole century, page by month.", rights: COPYRIGHT, links: [openLibrary("American Ephemeris 21st Century Michelsen")] },
  { slug: "american-ephemeris-nautical-almanac", category: "ephemeris", title: "The American Ephemeris and Nautical Almanac", author: "U.S. Naval Observatory, Nautical Almanac Office", year: "1855", status: "scan",
    note: "The official astronomical almanac of the United States, compiled for navigators and astronomers.",
    rights: "A U.S. government publication and in the public domain. Here is the 1855 volume as a scan.",
    links: [{ label: "Read the 1855 volume (scan)", url: "https://archive.org/details/americanephemer00unkngoog" }] },
  { slug: "surya-siddhanta", category: "ephemeris", title: "Surya Siddhanta", author: "Classical Sanskrit text (tr. Rev. Ebenezer Burgess)", year: "1860", status: "scan",
    note: "The classical Indian astronomical treatise on planetary motion, eclipses and time — the source of the traditional rules behind many panchangs.",
    rights: "The Sanskrit text and Burgess's 1860 translation are both in the public domain. We link to a scan until a clean text edition can be verified.",
    links: [{ label: "Read Burgess's 1860 translation (scan)", url: "https://archive.org/details/in.ernet.dli.2015.96668" }] },

  // ---- Panchangs
  { slug: "rashtriya-panchang", category: "panchang", title: "Rashtriya Panchang", author: "Positional Astronomy Centre, India Meteorological Department", status: "copyright",
    note: "India's national almanac, published by the Government of India each year in many languages, with tithi, nakshatra, festivals and the national (Saka) calendar.",
    rights: ALMANAC, links: [webSearch("Rashtriya Panchang Positional Astronomy Centre")], related: OUR_PANCHANG },
  { slug: "vishuddha-siddhanta-panjika", category: "panchang", title: "Vishuddha Siddhanta Panjika", author: "Bengali almanac, Kolkata", status: "copyright",
    note: "A Bengali panjika calculated with modern astronomical (drik) methods; widely followed for festivals and muhurtas in Bengal.",
    rights: ALMANAC, links: [webSearch("Vishuddha Siddhanta Panjika")], related: OUR_PANCHANG },
  { slug: "gupta-press-panjika", category: "panchang", title: "Gupta Press Directory Panjika", author: "Gupta Press, Kolkata", status: "copyright",
    note: "One of the best-known traditional Bengali panjikas, found in many homes for dates of pujas and fasts.",
    rights: ALMANAC, links: [webSearch("Gupta Press Directory Panjika")], related: OUR_PANCHANG },
  { slug: "thakur-prasad-panchang", category: "panchang", title: "Thakur Prasad Panchang", author: "Varanasi (Hindi)", status: "copyright",
    note: "A popular Hindi panchang and calendar from Varanasi, used across North India for vrat, festivals and muhurta.",
    rights: ALMANAC, links: [webSearch("Thakur Prasad Panchang")], related: OUR_PANCHANG },
  { slug: "hrishikesh-panchang", category: "panchang", title: "Shri Hrishikesh Panchang", author: "Varanasi (Hindi)", status: "copyright",
    note: "A traditional Varanasi panchang consulted by priests and astrologers for festival dates and auspicious times.",
    rights: ALMANAC, links: [webSearch("Hrishikesh Panchang Varanasi")], related: OUR_PANCHANG },
  { slug: "kalnirnay", category: "panchang", title: "Kalnirnay", author: "Marathi calendar-almanac (also in other languages)", status: "copyright",
    note: "The familiar wall calendar of Maharashtra, combining the Gregorian month with tithis, festivals and muhurtas.",
    rights: ALMANAC, links: [webSearch("Kalnirnay panchang")], related: OUR_PANCHANG },
  { slug: "date-panchang", category: "panchang", title: "Date Panchang", author: "Solapur (Marathi)", status: "copyright",
    note: "A long-established Marathi panchang, a standard reference for religious dates in Maharashtra.",
    rights: ALMANAC, links: [webSearch("Date Panchang Solapur")], related: OUR_PANCHANG },
  { slug: "pambu-panchangam", category: "panchang", title: "Pambu Panchangam", author: "Tamil almanac", status: "copyright",
    note: "The Tamil \"snake\" almanac, named for the serpent on its cover; used in Tamil homes for the year's festivals and good times.",
    rights: ALMANAC, links: [webSearch("Pambu Panchangam")], related: OUR_PANCHANG },
];

export const bookBySlug = (slug: string) => LIBRARY.find((b) => b.slug === slug);

export const STATUS_LABEL: Record<LibraryStatus, string> = {
  full: "Read the full text",
  scan: "Public domain · scan",
  copyright: "Reference only",
};

// ---- bundled reader editions
export type EditionBlock = { t: "p" | "c" | "h"; x: string } | { t: "img"; x: string; src: string };
export interface EditionChapter { id: string; title: string; blocks: EditionBlock[] }
export interface Edition { slug: string; title: string; subtitle?: string; author: string; illustrator?: string; year: string; source: string; sourceUrl: string; chapters: EditionChapter[] }
