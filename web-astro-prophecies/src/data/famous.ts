import { disclaim } from "@/config/disclaimer";
// Famous Charts: historical (deceased) figures only, factual data only.
// No predictions or character judgements about any real person are made.
// Birth times are shown only when a cited source establishes them (with the
// source and its rating); otherwise the chart is calculated for local noon and
// Lagna/houses are withheld unless the reader enters an exploratory time.

export interface Source { label: string; url?: string }
export interface FamousPerson {
  slug: string;
  name: string;
  role: string;
  category: "Leaders" | "Thinkers & Scientists" | "Spiritual Teachers" | "Arts & Letters" | "Film Stars";
  born: string; // YYYY-MM-DD (Gregorian)
  /** Local clock time HH:MM, only when a cited source establishes it. */
  time?: string;
  /** How the clock time is to be read: "lmt" local mean time, "zone" the IANA zone, "offset" a fixed historic offset. */
  timeStd?: "lmt" | "zone" | "offset";
  offsetMinutes?: number;
  birthPlace: string;
  lat: number;
  lon: number;
  tz: string;
  died: string;
  deathPlace: string;
  timeNote: string;
  reliability: "A" | "B" | "C";
  events: { date: string; label: string }[];
  sources: Source[];
}

const wiki = (slug: string): Source => ({ label: `Wikipedia — ${slug.replace(/_/g, " ")}`, url: `https://en.wikipedia.org/wiki/${slug}` });
const NOTIME = "Birth time not established in the cited sources. Positions are calculated for local noon; Lagna and houses are withheld.";

export const FAMOUS: FamousPerson[] = [
  {
    slug: "mahatma-gandhi", name: "Mahatma Gandhi", role: "Political leader and reformer", category: "Leaders",
    born: "1869-10-02", birthPlace: "Porbandar, Gujarat, India", lat: 21.6417, lon: 69.6293, tz: "Asia/Kolkata",
    died: "1948-01-30", deathPlace: "New Delhi, India", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1888", label: "Sailed to London to study law" },
      { date: "1893", label: "Arrived in South Africa" },
      { date: "1915-01-09", label: "Returned to India" },
      { date: "1930-03-12", label: "Began the Salt March from Sabarmati" },
      { date: "1942-08-08", label: "Quit India resolution adopted" },
    ],
    sources: [
      { label: "M. K. Gandhi, An Autobiography: The Story of My Experiments with Truth, Part I, Ch. 1 (date and place of birth)" },
      wiki("Mahatma_Gandhi"),
    ],
  },
  {
    slug: "swami-vivekananda", name: "Swami Vivekananda", role: "Monk and philosopher", category: "Spiritual Teachers",
    born: "1863-01-12", time: "06:33", timeStd: "lmt", birthPlace: "Calcutta (Kolkata), India", lat: 22.5726, lon: 88.3639, tz: "Asia/Kolkata",
    died: "1902-07-04", deathPlace: "Belur Math, India", timeNote: "06:33 local mean time, a few minutes before sunrise, as recorded in the Ramakrishna Order's biographical accounts and listed by Astro-Databank.", reliability: "B",
    events: [
      { date: "1893-09-11", label: "Addressed the Parliament of the World's Religions, Chicago" },
      { date: "1897-05-01", label: "Founded the Ramakrishna Mission" },
    ],
    sources: [
      { label: "Astro-Databank — Vivekananda, Swami", url: "https://www.astro.com/astro-databank/Vivekananda,_Swami" },
      wiki("Swami_Vivekananda")],
  },
  {
    slug: "rabindranath-tagore", name: "Rabindranath Tagore", role: "Poet, composer and educator", category: "Arts & Letters",
    born: "1861-05-07", birthPlace: "Calcutta (Kolkata), India", lat: 22.5726, lon: 88.3639, tz: "Asia/Kolkata",
    died: "1941-08-07", deathPlace: "Calcutta (Kolkata), India", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1913", label: "Awarded the Nobel Prize in Literature" },
      { date: "1921", label: "Founded Visva-Bharati" },
    ],
    sources: [wiki("Rabindranath_Tagore"), { label: "NobelPrize.org — Nobel Prize in Literature 1913", url: "https://www.nobelprize.org/prizes/literature/1913/summary/" }],
  },
  {
    slug: "srinivasa-ramanujan", name: "Srinivasa Ramanujan", role: "Mathematician", category: "Thinkers & Scientists",
    born: "1887-12-22", birthPlace: "Erode, Tamil Nadu, India", lat: 11.341, lon: 77.7172, tz: "Asia/Kolkata",
    died: "1920-04-26", deathPlace: "Kumbakonam, India", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1913", label: "Wrote to G. H. Hardy at Cambridge" },
      { date: "1914", label: "Travelled to Cambridge" },
      { date: "1918", label: "Elected Fellow of the Royal Society" },
    ],
    sources: [wiki("Srinivasa_Ramanujan")],
  },
  {
    slug: "jawaharlal-nehru", name: "Jawaharlal Nehru", role: "First Prime Minister of India", category: "Leaders",
    born: "1889-11-14", time: "23:30", timeStd: "offset", offsetMinutes: 321, birthPlace: "Allahabad (Prayagraj), India", lat: 25.4358, lon: 81.8463, tz: "Asia/Kolkata",
    died: "1964-05-27", deathPlace: "New Delhi, India", timeNote: "23:30 Madras time (UTC+5:21), from a 1962 letter by Nehru's secretary, as listed by Astro-Databank.", reliability: "B",
    events: [{ date: "1947-08-15", label: "Became the first Prime Minister of India" }],
    sources: [
      { label: "Astro-Databank — Nehru, Jawaharlal", url: "https://www.astro.com/astro-databank/Nehru,_Jawaharlal" },
      wiki("Jawaharlal_Nehru")],
  },
  {
    slug: "br-ambedkar", name: "B. R. Ambedkar", role: "Jurist, economist and social reformer", category: "Leaders",
    born: "1891-04-14", birthPlace: "Mhow, Madhya Pradesh, India", lat: 22.5524, lon: 75.7564, tz: "Asia/Kolkata",
    died: "1956-12-06", deathPlace: "Delhi, India", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1947-08-29", label: "Appointed chair of the Constitution Drafting Committee" },
      { date: "1956-10-14", label: "Embraced Buddhism at Nagpur" },
    ],
    sources: [wiki("B._R._Ambedkar")],
  },
  {
    slug: "sri-aurobindo", name: "Sri Aurobindo", role: "Philosopher, yogi and poet", category: "Spiritual Teachers",
    born: "1872-08-15", time: "05:15", timeStd: "lmt", birthPlace: "Calcutta (Kolkata), India", lat: 22.5726, lon: 88.3639, tz: "Asia/Kolkata",
    died: "1950-12-05", deathPlace: "Pondicherry, India", timeNote: "About 05:15 local mean time — \"24 minutes before sunrise\" — from Sri Aurobindo Ashram records, as listed by Astro-Databank.", reliability: "B",
    events: [{ date: "1910", label: "Moved to Pondicherry" }],
    sources: [
      { label: "Astro-Databank — Aurobindo, Sri", url: "https://www.astro.com/astro-databank/Aurobindo,_Sri" },
      wiki("Sri_Aurobindo")],
  },
  {
    slug: "paramahansa-yogananda", name: "Paramahansa Yogananda", role: "Monk and teacher of Kriya Yoga", category: "Spiritual Teachers",
    born: "1893-01-05", birthPlace: "Gorakhpur, India", lat: 26.7606, lon: 83.3732, tz: "Asia/Kolkata",
    died: "1952-03-07", deathPlace: "Los Angeles, United States", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1920", label: "Arrived in the United States" },
      { date: "1946", label: "Autobiography of a Yogi published" },
    ],
    sources: [wiki("Paramahansa_Yogananda")],
  },
  {
    slug: "mother-teresa", name: "Mother Teresa", role: "Missionary and humanitarian", category: "Spiritual Teachers",
    born: "1910-08-26", birthPlace: "Skopje (then Ottoman Empire)", lat: 41.9981, lon: 21.4254, tz: "Europe/Skopje",
    died: "1997-09-05", deathPlace: "Kolkata, India", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1950", label: "Founded the Missionaries of Charity" },
      { date: "1979", label: "Awarded the Nobel Peace Prize" },
    ],
    sources: [wiki("Mother_Teresa"), { label: "NobelPrize.org — Nobel Peace Prize 1979", url: "https://www.nobelprize.org/prizes/peace/1979/summary/" }],
  },
  {
    slug: "apj-abdul-kalam", name: "A. P. J. Abdul Kalam", role: "Aerospace scientist and 11th President of India", category: "Thinkers & Scientists",
    born: "1931-10-15", birthPlace: "Rameswaram, Tamil Nadu, India", lat: 9.2876, lon: 79.3129, tz: "Asia/Kolkata",
    died: "2015-07-27", deathPlace: "Shillong, India", timeNote: NOTIME, reliability: "C",
    events: [{ date: "2002-07-25", label: "Took office as the 11th President of India" }],
    sources: [wiki("A._P._J._Abdul_Kalam")],
  },
  {
    slug: "albert-einstein", name: "Albert Einstein", role: "Theoretical physicist", category: "Thinkers & Scientists",
    born: "1879-03-14", time: "11:30", timeStd: "lmt", birthPlace: "Ulm, Germany", lat: 48.4011, lon: 9.9876, tz: "Europe/Berlin",
    died: "1955-04-18", deathPlace: "Princeton, United States", timeNote: "11:30 local mean time, from the civil birth record as reported by Astro-Databank (Rodden rating AA).", reliability: "A",
    events: [
      { date: "1905", label: "Published his 'miracle year' papers" },
      { date: "1915", label: "Presented the general theory of relativity" },
      { date: "1921", label: "Nobel Prize in Physics (awarded in 1922)" },
    ],
    sources: [
      { label: "Astro-Databank — Einstein, Albert (Rodden AA, birth record)", url: "https://www.astro.com/astro-databank/Einstein,_Albert" },
      wiki("Albert_Einstein"), { label: "NobelPrize.org — Nobel Prize in Physics 1921", url: "https://www.nobelprize.org/prizes/physics/1921/summary/" }],
  },
  {
    slug: "marie-curie", name: "Marie Curie", role: "Physicist and chemist", category: "Thinkers & Scientists",
    born: "1867-11-07", birthPlace: "Warsaw, Poland", lat: 52.2297, lon: 21.0122, tz: "Europe/Warsaw",
    died: "1934-07-04", deathPlace: "Passy, Haute-Savoie, France", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1903", label: "Nobel Prize in Physics (shared)" },
      { date: "1911", label: "Nobel Prize in Chemistry" },
    ],
    sources: [wiki("Marie_Curie")],
  },
  {
    slug: "nikola-tesla", name: "Nikola Tesla", role: "Inventor and electrical engineer", category: "Thinkers & Scientists",
    born: "1856-07-10", birthPlace: "Smiljan (present-day Croatia)", lat: 44.5653, lon: 15.3133, tz: "Europe/Zagreb",
    died: "1943-01-07", deathPlace: "New York, United States", timeNote: NOTIME, reliability: "C",
    events: [{ date: "1884", label: "Arrived in New York" }],
    sources: [wiki("Nikola_Tesla")],
  },
  {
    slug: "charles-darwin", name: "Charles Darwin", role: "Naturalist", category: "Thinkers & Scientists",
    born: "1809-02-12", birthPlace: "Shrewsbury, England", lat: 52.7073, lon: -2.7553, tz: "Europe/London",
    died: "1882-04-19", deathPlace: "Downe, Kent, England", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1831-12-27", label: "Departed on the voyage of HMS Beagle" },
      { date: "1859", label: "Published On the Origin of Species" },
    ],
    sources: [wiki("Charles_Darwin")],
  },
  {
    slug: "abraham-lincoln", name: "Abraham Lincoln", role: "16th President of the United States", category: "Leaders",
    born: "1809-02-12", birthPlace: "near Hodgenville, Kentucky, United States", lat: 37.5737, lon: -85.7397, tz: "America/New_York",
    died: "1865-04-15", deathPlace: "Washington, D.C., United States", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1861-03-04", label: "Inaugurated as the 16th President" },
      { date: "1863-01-01", label: "Issued the Emancipation Proclamation" },
    ],
    sources: [wiki("Abraham_Lincoln")],
  },
  {
    slug: "martin-luther-king-jr", name: "Martin Luther King Jr.", role: "Civil rights leader", category: "Leaders",
    born: "1929-01-15", birthPlace: "Atlanta, Georgia, United States", lat: 33.749, lon: -84.388, tz: "America/New_York",
    died: "1968-04-04", deathPlace: "Memphis, United States", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1963-08-28", label: "Delivered the 'I Have a Dream' speech" },
      { date: "1964", label: "Awarded the Nobel Peace Prize" },
    ],
    sources: [wiki("Martin_Luther_King_Jr."), { label: "NobelPrize.org — Nobel Peace Prize 1964", url: "https://www.nobelprize.org/prizes/peace/1964/summary/" }],
  },
  // ── Film stars (deceased; date-only unless a time is documented in a cited source) ──
  {
    slug: "raj-kapoor", name: "Raj Kapoor", role: "Hindi film actor, director and producer", category: "Film Stars",
    born: "1924-12-14", birthPlace: "Peshawar, British India (now Pakistan)", lat: 34.0151, lon: 71.5249, tz: "Asia/Karachi",
    died: "1988-06-02", deathPlace: "New Delhi, India", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1948", label: "Founded R. K. Films" },
      { date: "1988", label: "Received the Dadasaheb Phalke Award (for 1987)" },
    ],
    sources: [wiki("Raj_Kapoor")],
  },
  {
    slug: "dilip-kumar", name: "Dilip Kumar", role: "Hindi film actor", category: "Film Stars",
    born: "1922-12-11", birthPlace: "Peshawar, British India (now Pakistan)", lat: 34.0151, lon: 71.5249, tz: "Asia/Karachi",
    died: "2021-07-07", deathPlace: "Mumbai, India", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1944", label: "Film debut in Jwar Bhata" },
      { date: "1994", label: "Received the Dadasaheb Phalke Award" },
    ],
    sources: [wiki("Dilip_Kumar")],
  },
  {
    slug: "madhubala", name: "Madhubala", role: "Hindi film actress", category: "Film Stars",
    born: "1933-02-14", birthPlace: "Delhi, British India", lat: 28.6139, lon: 77.209, tz: "Asia/Kolkata",
    died: "1969-02-23", deathPlace: "Bombay (Mumbai), India", timeNote: NOTIME, reliability: "C",
    events: [{ date: "1960", label: "Mughal-e-Azam released" }],
    sources: [wiki("Madhubala")],
  },
  {
    slug: "meena-kumari", name: "Meena Kumari", role: "Hindi film actress and poet", category: "Film Stars",
    born: "1933-08-01", birthPlace: "Bombay (Mumbai), British India", lat: 19.076, lon: 72.8777, tz: "Asia/Kolkata",
    died: "1972-03-31", deathPlace: "Bombay (Mumbai), India", timeNote: NOTIME, reliability: "C",
    events: [{ date: "1972", label: "Pakeezah released" }],
    sources: [wiki("Meena_Kumari")],
  },
  {
    slug: "dev-anand", name: "Dev Anand", role: "Hindi film actor, director and producer", category: "Film Stars",
    born: "1923-09-26", birthPlace: "Shakargarh, Punjab, British India (now Pakistan)", lat: 32.2628, lon: 75.1583, tz: "Asia/Karachi",
    died: "2011-12-03", deathPlace: "London, United Kingdom", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1949", label: "Co-founded Navketan Films" },
      { date: "2002", label: "Received the Dadasaheb Phalke Award (for 2001)" },
    ],
    sources: [wiki("Dev_Anand")],
  },
  {
    slug: "rajesh-khanna", name: "Rajesh Khanna", role: "Hindi film actor", category: "Film Stars",
    born: "1942-12-29", birthPlace: "Amritsar, Punjab, British India", lat: 31.634, lon: 74.8723, tz: "Asia/Kolkata",
    died: "2012-07-18", deathPlace: "Mumbai, India", timeNote: NOTIME, reliability: "C",
    events: [{ date: "1969", label: "Aradhana released" }],
    sources: [wiki("Rajesh_Khanna")],
  },
  {
    slug: "charlie-chaplin", name: "Charlie Chaplin", role: "Actor, filmmaker and composer", category: "Film Stars",
    born: "1889-04-16", time: "20:00", timeStd: "zone", birthPlace: "East Lane, Walworth, London, England", lat: 51.4886, lon: -0.0925, tz: "Europe/London",
    died: "1977-12-25", deathPlace: "Corsier-sur-Vevey, Switzerland",
    timeNote: "\"Eight o'clock at night\", in his own autobiography. No birth registration has been found, so the time and place rest on his account (Astro-Databank rates it C).", reliability: "B",
    events: [
      { date: "1972", label: "Received an Honorary Academy Award" },
      { date: "1975", label: "Knighted" },
    ],
    sources: [
      { label: "Charles Chaplin, My Autobiography (1964), chapter 1 (date, time and place)" },
      wiki("Charlie_Chaplin")],
  },
  {
    slug: "audrey-hepburn", name: "Audrey Hepburn", role: "Actress and humanitarian", category: "Film Stars",
    born: "1929-05-04", time: "03:00", timeStd: "zone", birthPlace: "Ixelles, Brussels, Belgium", lat: 50.8333, lon: 4.3667, tz: "Europe/Brussels",
    died: "1993-01-20", deathPlace: "Tolochenaz, Switzerland", timeNote: "03:00 local clock time, from the birth record as reported by Astro-Databank (Rodden rating AA).", reliability: "A",
    events: [
      { date: "1954", label: "Won the Academy Award for Best Actress (Roman Holiday)" },
      { date: "1988", label: "Appointed UNICEF Goodwill Ambassador" },
    ],
    sources: [
      { label: "Astro-Databank — Hepburn, Audrey (Rodden AA, birth record)", url: "https://www.astro.com/astro-databank/Hepburn,_Audrey" },
      wiki("Audrey_Hepburn")],
  },
  {
    slug: "marlon-brando", name: "Marlon Brando", role: "Actor", category: "Film Stars",
    born: "1924-04-03", birthPlace: "Omaha, Nebraska, USA", lat: 41.2565, lon: -95.9345, tz: "America/Chicago",
    died: "2004-07-01", deathPlace: "Los Angeles, California, USA", timeNote: NOTIME, reliability: "C",
    events: [
      { date: "1955", label: "Won the Academy Award for Best Actor (On the Waterfront)" },
      { date: "1973", label: "Won the Academy Award for Best Actor (The Godfather)" },
    ],
    sources: [wiki("Marlon_Brando")],
  },
];

export const RELIABILITY: Record<string, { label: string; meaning: string }> = {
  A: { label: "A — Recorded", meaning: "Birth time from a birth record or certificate, cited." },
  B: { label: "B — Reported", meaning: "Birth time from a biography, autobiography, family or institutional account, cited." },
  C: { label: "C — Date only", meaning: "Date and place cited; birth time not established." },
};

export const FAMOUS_DISCLAIMER =
  disclaim("Charts of public figures are shown for education only, using publicly documented birth data. We make no predictions or judgements about any real person. Astro Prophecies is not affiliated with, endorsed by, or connected to the person shown, their family, estate or any organisation associated with them.");
