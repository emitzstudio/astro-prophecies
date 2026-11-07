// Puja & Homam catalogue. All descriptions are our own summaries of widely known tradition;
// prices are indicative launch placeholders, confirmed by our team before any payment.

export type PujaKind = "Puja" | "Homam" | "Abhishek" | "Jaap" | "Path";
export type Goal = "wealth" | "health" | "marriage" | "career" | "education" | "peace" | "protection" | "ancestors" | "planets" | "children";
export type ArtSymbol =
  | "om" | "trishul" | "lotus" | "kalash" | "flame" | "navagraha" | "gada" | "sun" | "chakra" | "flute"
  | "crescent" | "modak" | "yantra" | "serpent" | "crow" | "damaru" | "book" | "diya";
export type Tone = "ember" | "sindoor" | "turmeric" | "tulsi" | "ash" | "lotus";
/**
 * When a puja is held: on given tithis (0–29, Shukla Pratipada = 0), on weekdays (Sun = 0), or on a date the devotee picks.
 * Tithis are read at sunrise by default; `at` dates evening (pradosh) or midnight (nishita) rites by the tithi in force then.
 */
export type Rule = { tithi: number[]; at?: TithiAt } | { weekday: number[] } | { choose: true };
export type TithiAt = "sunrise" | "evening" | "midnight";

export interface Venue { id: string; city: string; region: string; line: string }

export const VENUES: Record<string, Venue> = {
  kashi: { id: "kashi", city: "Varanasi", region: "Uttar Pradesh", line: "Kashi, the city of Shiva on the Ganga, where rites on the ghats have been offered for millennia." },
  ujjain: { id: "ujjain", city: "Ujjain", region: "Madhya Pradesh", line: "Avantika on the Shipra, home of Mahakala and the old meridian of Indian astronomy." },
  haridwar: { id: "haridwar", city: "Haridwar", region: "Uttarakhand", line: "The gateway where the Ganga leaves the hills, known for its evening lamps on the river." },
  trimbak: { id: "trimbak", city: "Trimbak, Nashik", region: "Maharashtra", line: "At the source of the Godavari in the Brahmagiri hills, long associated with shanti rites." },
  gaya: { id: "gaya", city: "Gaya", region: "Bihar", line: "On the Phalgu river, the place tradition holds most sacred for rites to the ancestors." },
  kanchi: { id: "kanchi", city: "Kanchipuram", region: "Tamil Nadu", line: "The southern temple city of a thousand shrines, a seat of Vishnu and Devi worship." },
  pune: { id: "pune", city: "Pune", region: "Maharashtra", line: "A Ganapati heartland where Chaturthi worship is woven into the city's year." },
  prayag: { id: "prayag", city: "Prayagraj", region: "Uttar Pradesh", line: "Triveni, the meeting of the Ganga, the Yamuna and the hidden Saraswati." },
  ayodhya: { id: "ayodhya", city: "Ayodhya", region: "Uttar Pradesh", line: "On the Sarayu, the city of Shri Rama and a centre of Hanuman devotion." },
  mathura: { id: "mathura", city: "Mathura–Vrindavan", region: "Uttar Pradesh", line: "Braj, the land of Krishna's childhood, alive with kirtan and Yamuna aarti." },
};

export interface Puja {
  slug: string; name: string; kind: PujaKind; deity: string; symbol: ArtSymbol; tone: Tone;
  goals: Goal[]; venue: keyof typeof VENUES; rule: Rule; occasion: string; line: string;
  about: string[]; benefits: { t: string; d: string }[]; main: string;
  mantra?: { dev: string; roman: string; meaning: string };
  priests: number; duration: string; count?: string; price: number; popular?: boolean;
}

export const GOALS: { id: Goal; name: string; line: string }[] = [
  { id: "wealth", name: "Wealth & business", line: "Prosperity, steady income, new ventures" },
  { id: "health", name: "Health & long life", line: "Recovery, vitality, a long life" },
  { id: "marriage", name: "Marriage & family", line: "Finding a partner, harmony at home" },
  { id: "career", name: "Career & success", line: "Work, promotion, courage to act" },
  { id: "education", name: "Studies & wisdom", line: "Learning, exams, clear thinking" },
  { id: "peace", name: "Peace of mind", line: "Calm, devotion, letting go of worry" },
  { id: "protection", name: "Protection", line: "Shelter from obstacles and harm" },
  { id: "planets", name: "Graha shanti", line: "Pacifying planets and doshas" },
  { id: "ancestors", name: "Ancestors", line: "Tarpan and rites for the departed" },
  { id: "children", name: "Children", line: "Blessings for children and their growth" },
];

export const KINDS: { id: PujaKind; line: string }[] = [
  { id: "Puja", line: "Worship of a deity with offerings, mantras and aarti." },
  { id: "Homam", line: "Offerings into a consecrated fire, with mantras for each oblation." },
  { id: "Abhishek", line: "Ritual bathing of the deity with water, milk, honey and more." },
  { id: "Jaap", line: "A mantra repeated a set number of times, counted on a mala." },
  { id: "Path", line: "Recitation of a sacred text from beginning to end." },
];

export const PUJAS: Puja[] = [
  {
    slug: "rudrabhishek", name: "Rudrabhishek", kind: "Abhishek", deity: "Shiva", symbol: "trishul", tone: "ash",
    goals: ["peace", "health", "planets"], venue: "kashi", rule: { weekday: [1] }, occasion: "Every Monday · Somvar",
    line: "The Shiva lingam bathed to the chant of Sri Rudram, for calm and a steady mind.",
    about: [
      "Rudrabhishek is one of the best loved forms of Shiva worship. While priests chant the Rudram and Chamakam from the Yajurveda, the lingam is bathed in turn with water, milk, curd, ghee, honey, sugarcane juice and sacred water.",
      "Monday is Shiva's day in the weekly cycle, so this abhishek is held every Somvar. Many families keep it as a monthly practice for the household's well-being.",
    ],
    benefits: [
      { t: "A quieter mind", d: "Devotees traditionally turn to Rudra in times of anxiety, grief or restlessness." },
      { t: "Health and vitality", d: "The Rudram asks for strength, healing and freedom from disease." },
      { t: "Moon and Saturn", d: "Shiva worship on Mondays is a classic remedy when the Moon or Saturn is under strain." },
    ],
    main: "The lingam is bathed with eleven substances in sequence while the full Rudram and Chamakam are chanted.",
    mantra: { dev: "ॐ नमः शिवाय", roman: "Om Namah Shivaya", meaning: "I bow to Shiva, the auspicious one." },
    priests: 3, duration: "About 2 hours", count: "11 rounds of Rudram", price: 1101, popular: true,
  },
  {
    slug: "pradosh-shiva-puja", name: "Pradosh Shiva Puja", kind: "Puja", deity: "Shiva", symbol: "damaru", tone: "ash",
    goals: ["peace", "protection"], venue: "ujjain", rule: { tithi: [12, 27], at: "evening" }, occasion: "Pradosh · Trayodashi",
    line: "Twilight worship on the thirteenth lunar day, when Shiva is said to dance.",
    about: [
      "Pradosh falls on Trayodashi, the thirteenth day of each lunar fortnight, and the puja is timed for the twilight window around sunset. Stories tell of Shiva dancing in joy at this hour with all the gods in attendance.",
      "The puja includes worship of Nandi, abhishek with milk and bilva leaves, and lamps lit as the sun goes down.",
    ],
    benefits: [
      { t: "Release from past mistakes", d: "Pradosh is traditionally kept to ask forgiveness and make a fresh start." },
      { t: "Family harmony", d: "Couples often keep the Pradosh fast together." },
      { t: "Strength in difficult times", d: "Shiva as protector is called on when life feels heavy." },
    ],
    main: "Nandi is worshipped first, then the lingam receives milk, water and 108 bilva leaves as the sun sets.",
    mantra: { dev: "ॐ नमः शिवाय", roman: "Om Namah Shivaya", meaning: "I bow to Shiva, the auspicious one." },
    priests: 2, duration: "About 1½ hours", count: "108 bilva leaves", price: 751,
  },
  {
    slug: "maha-mrityunjaya-homam", name: "Maha Mrityunjaya Jaap & Homam", kind: "Homam", deity: "Shiva", symbol: "flame", tone: "ember",
    goals: ["health", "protection"], venue: "ujjain", rule: { tithi: [28], at: "midnight" }, occasion: "Masik Shivaratri · Krishna Chaturdashi",
    line: "The great mantra of victory over death, chanted and offered into the sacred fire.",
    about: [
      "The Maha Mrityunjaya mantra from the Rigveda asks Shiva, the three-eyed one, to free us from bondage as easily as a ripe cucumber slips from its vine. It is chanted for health, recovery and a long life.",
      "Our priests complete a counted jaap of the mantra and then offer oblations into the fire, ending with the purnahuti. It is held on Masik Shivaratri, the monthly night of Shiva.",
    ],
    benefits: [
      { t: "Recovery and health", d: "Chanted for those who are ill, recovering or facing surgery, alongside proper medical care." },
      { t: "Long life", d: "Families book it for elders' birthdays and milestone years." },
      { t: "Freedom from fear", d: "The mantra is a prayer to be released from the fear of death itself." },
    ],
    main: "11,000 counted repetitions of the mantra, followed by 1,008 oblations of ghee and herbs into the fire.",
    mantra: { dev: "ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्", roman: "Om Tryambakam Yajamahe Sugandhim Pushtivardhanam", meaning: "We worship the three-eyed one, fragrant, who nourishes all beings." },
    priests: 5, duration: "About 4 hours", count: "11,000 jaap · 1,008 ahutis", price: 2101, popular: true,
  },
  {
    slug: "lakshmi-kubera-homam", name: "Lakshmi–Kubera Homam", kind: "Homam", deity: "Lakshmi & Kubera", symbol: "lotus", tone: "lotus",
    goals: ["wealth", "career"], venue: "kanchi", rule: { weekday: [5] }, occasion: "Every Friday · Shukravar",
    line: "Fire offerings to the goddess of prosperity and the keeper of the treasury.",
    about: [
      "Lakshmi brings prosperity and Kubera guards and grows it. This homam invokes both: the Sri Suktam is recited for Lakshmi and Kubera's mantra for steady, well-kept wealth.",
      "Friday belongs to Lakshmi and Venus, so the homam is offered every Shukravar. Business owners often book it before opening a shop or signing a deal.",
    ],
    benefits: [
      { t: "Steady income", d: "Prayed for when money comes in but does not stay." },
      { t: "New ventures", d: "A traditional start for a business, a shop or a new role." },
      { t: "Clearing debts", d: "Kubera is called on to bring order to finances." },
    ],
    main: "The Sri Suktam is recited sixteen times and lotus seeds, ghee and kheer are offered into the fire.",
    mantra: { dev: "ॐ श्रीं ह्रीं श्रीं कमले कमलालये प्रसीद", roman: "Om Shreem Hreem Shreem Kamale Kamalalaye Praseeda", meaning: "O lotus-dwelling Lakshmi, be gracious to us." },
    priests: 4, duration: "About 3 hours", count: "16 Sri Suktam · 108 ahutis", price: 1801, popular: true,
  },
  {
    slug: "sankashti-ganesh-puja", name: "Sankashti Ganesh Puja", kind: "Puja", deity: "Ganesha", symbol: "modak", tone: "turmeric",
    goals: ["protection", "career", "education"], venue: "pune", rule: { tithi: [18] }, occasion: "Sankashti · Krishna Chaturthi",
    line: "Worship of the remover of obstacles on the fourth night after the full moon.",
    about: [
      "Sankashti means release from difficulty. On the fourth day after every full moon devotees fast until moonrise and then worship Ganesha, offering durva grass and modaks.",
      "Our priests perform the puja with 21 durva bundles and 21 modaks, recite the Ganapati Atharvashirsha and close with aarti at moonrise.",
    ],
    benefits: [
      { t: "Obstacles removed", d: "Ganesha is worshipped before any new beginning to clear the path." },
      { t: "Clear thinking", d: "Students and professionals pray to him for focus and good judgement." },
      { t: "Peace at home", d: "A regular Sankashti is a gentle household practice." },
    ],
    main: "21 durva bundles and 21 modaks are offered and the Atharvashirsha is recited; aarti follows at moonrise.",
    mantra: { dev: "ॐ गं गणपतये नमः", roman: "Om Gam Ganapataye Namah", meaning: "I bow to Ganapati, lord of beginnings." },
    priests: 2, duration: "About 1½ hours", count: "21 modaks · 21 durva", price: 601,
  },
  {
    slug: "satyanarayan-katha", name: "Satyanarayan Katha & Puja", kind: "Puja", deity: "Vishnu", symbol: "kalash", tone: "turmeric",
    goals: ["wealth", "peace", "marriage"], venue: "haridwar", rule: { tithi: [14] }, occasion: "Purnima · Full moon",
    line: "The full-moon worship of Vishnu as Truth, with the five-part katha and sheera prasad.",
    about: [
      "Satyanarayan is Vishnu worshipped as the embodiment of truth. Families hold this puja to give thanks: after a wedding, a new home, a new job or simply on the full moon.",
      "The priest tells the five chapters of the katha, the kalash and image are worshipped, and sheera made of semolina, ghee, banana and sugar is offered and shared.",
    ],
    benefits: [
      { t: "Gratitude", d: "A thanksgiving puja for good news and new beginnings." },
      { t: "Household harmony", d: "Traditionally kept by couples and families together." },
      { t: "Keeping promises", d: "The katha's theme is honouring one's word to God and to people." },
    ],
    main: "The five chapters of the katha are read and the kalash, Shaligram and image of Satyanarayan are worshipped.",
    mantra: { dev: "ॐ नमो भगवते वासुदेवाय", roman: "Om Namo Bhagavate Vasudevaya", meaning: "I bow to the Lord who dwells in all beings." },
    priests: 2, duration: "About 2 hours", count: "5 chapters of katha", price: 1101, popular: true,
  },
  {
    slug: "navagraha-shanti-homam", name: "Navagraha Shanti Homam", kind: "Homam", deity: "The nine planets", symbol: "navagraha", tone: "ember",
    goals: ["planets", "career", "peace"], venue: "ujjain", rule: { weekday: [0] }, occasion: "Every Sunday · Ravivar",
    line: "One fire, nine planets: each graha honoured with its own wood, grain and mantra.",
    about: [
      "The Navagraha Shanti Homam honours all nine grahas together: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu and Ketu. Each receives its own mantra, sacred wood and grain in the fire.",
      "It is a general shanti rite, often chosen at the start of a difficult dasha, before a big decision, or simply once a year.",
    ],
    benefits: [
      { t: "Balance across the chart", d: "Rather than focus on one planet, it seeks harmony among all nine." },
      { t: "Support in a hard period", d: "Commonly done at the start of a Saturn or Rahu dasha." },
      { t: "Clarity for decisions", d: "Booked before a move, a marriage or a career change." },
    ],
    main: "Each of the nine grahas is invoked on its own coloured grain with its samidha (sacred wood) and 108 oblations.",
    mantra: { dev: "ॐ नवग्रहाय नमः", roman: "Om Navagrahaya Namah", meaning: "Salutations to the nine planets." },
    priests: 5, duration: "About 3½ hours", count: "9 × 108 ahutis", price: 2501,
  },
  {
    slug: "shani-tailabhishek", name: "Shani Tailabhishek & Shanti Puja", kind: "Abhishek", deity: "Shani", symbol: "crow", tone: "ash",
    goals: ["planets", "career", "protection"], venue: "trimbak", rule: { weekday: [6] }, occasion: "Every Saturday · Shanivar",
    line: "Sesame oil poured over Shani's image on his own day, with his 23,000-fold mantra.",
    about: [
      "Saturn is the planet of time, discipline and karma. On Saturdays devotees pour sesame oil over his image, offer black sesame and blue-black cloth, and feed crows, which are his vehicle.",
      "Our priests perform the tailabhishek, chant Shani's beej mantra and give food in charity in your name, as tradition recommends.",
    ],
    benefits: [
      { t: "Sade Sati and dhaiya", d: "Traditionally kept during Saturn's 7½-year transit over the Moon." },
      { t: "Patience and endurance", d: "Shani rewards steady effort; the puja asks for strength to keep going." },
      { t: "Justice and fairness", d: "Prayed for in disputes and delays." },
    ],
    main: "Sesame oil abhishek, black sesame and iron offerings, followed by the Shani beej mantra and anna daan.",
    mantra: { dev: "ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः", roman: "Om Praam Preem Praum Sah Shanaishcharaya Namah", meaning: "Salutations to Shanaishchara, the slow-moving one." },
    priests: 2, duration: "About 1½ hours", count: "1,100 beej mantra", price: 851,
  },
  {
    slug: "hanuman-sundarkand", name: "Sundarkand Path & Hanuman Chola", kind: "Path", deity: "Hanuman", symbol: "gada", tone: "sindoor",
    goals: ["protection", "health", "career"], venue: "ayodhya", rule: { weekday: [2] }, occasion: "Every Tuesday · Mangalvar",
    line: "The chapter of Hanuman's leap to Lanka, sung in full, with sindoor offered to him.",
    about: [
      "Sundarkand is the fifth book of the Ramayana, telling how Hanuman crossed the ocean, found Sita and gave her Rama's ring. Reciting it is one of the most popular devotions in North India.",
      "On Tuesdays our priests sing the Sundarkand in full and offer Hanuman a chola of sindoor and jasmine oil, with boondi as bhog.",
    ],
    benefits: [
      { t: "Courage", d: "Hanuman is called on for fearlessness and strength." },
      { t: "Protection", d: "Kept by those facing threats, travel or difficult tasks." },
      { t: "Mars balanced", d: "Tuesday worship of Hanuman is a classic remedy for Mars." },
    ],
    main: "The full Sundarkand is sung, Hanuman Chalisa recited eleven times and the sindoor chola offered.",
    mantra: { dev: "ॐ हं हनुमते नमः", roman: "Om Ham Hanumate Namah", meaning: "Salutations to Hanuman." },
    priests: 3, duration: "About 3 hours", count: "Full path · 11 Chalisa", price: 1101,
  },
  {
    slug: "kaal-sarp-shanti", name: "Kaal Sarp Dosh Shanti", kind: "Puja", deity: "Shiva & the Nagas", symbol: "serpent", tone: "tulsi",
    goals: ["planets", "peace"], venue: "trimbak", rule: { tithi: [29] }, occasion: "Amavasya · New moon",
    line: "A shanti rite for when all planets fall between Rahu and Ketu, done calmly and without fear.",
    about: [
      "Some astrologers describe a kaal sarp yoga when all seven planets lie on one side of the Rahu–Ketu axis. Classical texts say little about it, and many charts with it belong to happy, successful people. We offer this rite for those who wish to perform it, never as a requirement.",
      "The puja worships Shiva and the Naga devatas with silver serpent images, milk and the Sarpa Suktam, and is traditionally held at Trimbak on the new moon.",
    ],
    benefits: [
      { t: "Peace of mind", d: "For those who have been told about this yoga and want closure." },
      { t: "Rahu and Ketu honoured", d: "The nodes receive their own mantras and offerings." },
      { t: "Ancestral gratitude", d: "Naga worship is linked in tradition to family lineage." },
    ],
    main: "Naga images are worshipped with milk and the Sarpa Suktam, followed by Rahu and Ketu mantras and a shanti homa.",
    priests: 3, duration: "About 3 hours", count: "Rahu & Ketu 1,008 each", price: 3101,
  },
  {
    slug: "pitru-tarpan-gaya", name: "Pitru Tarpan & Pind Daan", kind: "Puja", deity: "The ancestors", symbol: "diya", tone: "ember",
    goals: ["ancestors", "peace"], venue: "gaya", rule: { tithi: [29] }, occasion: "Amavasya · New moon",
    line: "Water, sesame and rice-ball offerings for departed parents and grandparents.",
    about: [
      "Tarpan is the offering of water mixed with black sesame to the ancestors, and pind daan is the offering of rice balls. Tradition holds Gaya on the Phalgu as the most sacred place for these rites.",
      "Amavasya, the new moon, is the monthly day for the ancestors. You give us the names of those you wish to remember, and the priest names each of them in the rite.",
    ],
    benefits: [
      { t: "Remembrance", d: "A dignified way to honour parents and grandparents who have passed." },
      { t: "Family blessings", d: "Tradition says satisfied ancestors bless the family line." },
      { t: "Closure", d: "Often done in the first year after a loss or when a rite was missed." },
    ],
    main: "Three generations on both sides are named, and tarpan with sesame water and pind daan are offered on the river bank.",
    priests: 2, duration: "About 2 hours", count: "3 generations named", price: 2101,
  },
  {
    slug: "chandi-homam", name: "Durga Saptashati Path & Chandi Homam", kind: "Homam", deity: "Durga", symbol: "yantra", tone: "sindoor",
    goals: ["protection", "health", "career"], venue: "kashi", rule: { tithi: [7] }, occasion: "Durga Ashtami · Shukla Ashtami",
    line: "The 700 verses of the Devi Mahatmya, recited and offered into the fire on Ashtami.",
    about: [
      "The Durga Saptashati, also called the Devi Mahatmya, tells of the Goddess defeating forces of chaos in 700 verses. In the Chandi Homam each chapter is recited and offerings are made into the fire.",
      "It is held on Shukla Ashtami, the eighth day of the bright fortnight, which is sacred to Durga.",
    ],
    benefits: [
      { t: "Protection", d: "The Goddess is called on to shield the family from harm." },
      { t: "Victory over obstacles", d: "Prayed for in disputes, competition and long struggles." },
      { t: "Inner strength", d: "Devotees seek the courage of Durga in their own lives." },
    ],
    main: "All 13 chapters of the Saptashati are recited and 700 oblations offered, ending with kumari puja and purnahuti.",
    mantra: { dev: "ॐ दुं दुर्गायै नमः", roman: "Om Dum Durgayai Namah", meaning: "Salutations to Durga." },
    priests: 5, duration: "About 5 hours", count: "700 verses · 700 ahutis", price: 2501,
  },
  {
    slug: "sudarshana-homam", name: "Sudarshana Homam", kind: "Homam", deity: "Vishnu", symbol: "chakra", tone: "turmeric",
    goals: ["protection", "health", "peace"], venue: "kanchi", rule: { tithi: [10, 25] }, occasion: "Ekadashi",
    line: "Fire worship of Vishnu's discus, the wheel of right vision that cuts through negativity.",
    about: [
      "Sudarshana, the radiant discus of Vishnu, stands for clear sight and the protection of dharma. The homam is popular in South India for clearing negativity and bringing a fresh start.",
      "It is held on Ekadashi, the eleventh lunar day, which is sacred to Vishnu.",
    ],
    benefits: [
      { t: "A fresh start", d: "Often done before moving into a home or opening a business." },
      { t: "Protection", d: "Traditionally believed to shield against negative influences." },
      { t: "Health", d: "Prayed for during long illness, alongside medical care." },
    ],
    main: "The Sudarshana mantra is chanted and 1,008 oblations offered, with the Sudarshana yantra worshipped beside the fire.",
    mantra: { dev: "ॐ सुदर्शनाय विद्महे", roman: "Om Sudarshanaya Vidmahe", meaning: "We meditate on Sudarshana, the auspicious vision." },
    priests: 4, duration: "About 3 hours", count: "1,008 ahutis", price: 2101,
  },
  {
    slug: "saraswati-puja", name: "Saraswati Puja for Learning", kind: "Puja", deity: "Saraswati", symbol: "book", tone: "turmeric",
    goals: ["education", "children", "career"], venue: "prayag", rule: { tithi: [4] }, occasion: "Shukla Panchami",
    line: "Worship of the goddess of learning, with your books and pens placed before her.",
    about: [
      "Saraswati is the goddess of speech, music and knowledge, and Prayagraj is where her hidden river is said to meet the Ganga and Yamuna. Students pray to her before exams and new courses.",
      "Held on the fifth day of the bright fortnight, the puja includes the Saraswati Vandana, offerings of white flowers and yellow sweets, and blessing of study materials if you send their names.",
    ],
    benefits: [
      { t: "Focus and memory", d: "A traditional prayer before exams and interviews." },
      { t: "A good start", d: "Families book it before a child begins school or a new course." },
      { t: "Creative work", d: "Musicians, writers and artists honour her as their patron." },
    ],
    main: "Saraswati Vandana, 108 names and offerings of white flowers, with the student's name read in the sankalp.",
    mantra: { dev: "ॐ ऐं सरस्वत्यै नमः", roman: "Om Aim Saraswatyai Namah", meaning: "Salutations to Saraswati." },
    priests: 2, duration: "About 1½ hours", count: "108 names", price: 751,
  },
  {
    slug: "vishnu-sahasranama", name: "Vishnu Sahasranama Path", kind: "Path", deity: "Vishnu", symbol: "flute", tone: "tulsi",
    goals: ["peace", "health", "marriage"], venue: "mathura", rule: { weekday: [4] }, occasion: "Every Thursday · Guruvar",
    line: "The thousand names of Vishnu, chanted with tulsi offered at each round.",
    about: [
      "The Vishnu Sahasranama, from the Mahabharata, lists a thousand names of Vishnu, each a short meditation on one of his qualities. Chanting it is a simple and complete devotion.",
      "On Thursdays, the day of Jupiter and the guru, our priests chant it eleven times in Braj and offer tulsi leaves and butter-sugar bhog.",
    ],
    benefits: [
      { t: "Peace", d: "Regular chanting is valued for a calm, devoted mind." },
      { t: "Jupiter strengthened", d: "Thursday worship of Vishnu is a gentle remedy for Jupiter." },
      { t: "Family well-being", d: "A gift for parents and grandparents." },
    ],
    main: "Eleven complete recitations of the thousand names, with tulsi offered at each, ending in aarti.",
    mantra: { dev: "ॐ नमो नारायणाय", roman: "Om Namo Narayanaya", meaning: "Salutations to Narayana." },
    priests: 3, duration: "About 3 hours", count: "11 recitations", price: 701,
  },
  {
    slug: "mangal-shanti", name: "Mangal Shanti Puja", kind: "Puja", deity: "Mangal (Mars)", symbol: "sun", tone: "sindoor",
    goals: ["marriage", "planets"], venue: "ujjain", rule: { weekday: [2] }, occasion: "Every Tuesday · Mangalvar",
    line: "Worship of Mars on his own day, with red flowers, red lentils and his mantra.",
    about: [
      "Ujjain is held in tradition to be the birthplace of Mangal. This puja honours Mars with red flowers, red lentils and jaggery, and a bhat puja of cooked rice offered to his image.",
      "It is often chosen by those told they are manglik. Being manglik is very common and is only one factor among many; we offer this rite as a choice, never a condition.",
    ],
    benefits: [
      { t: "Marriage concerns", d: "Kept by those worried about Mars in matching." },
      { t: "Energy channelled", d: "Prayed for when anger, accidents or haste are a pattern." },
      { t: "Property and siblings", d: "Mars signifies land and brothers in jyotisha." },
    ],
    main: "Mangal is worshipped with red flowers and a bhat puja of cooked rice, followed by 1,100 repetitions of his mantra.",
    mantra: { dev: "ॐ क्रां क्रीं क्रौं सः भौमाय नमः", roman: "Om Kraam Kreem Kraum Sah Bhaumaya Namah", meaning: "Salutations to Bhauma, son of the Earth." },
    priests: 2, duration: "About 2 hours", count: "1,100 mantra", price: 1501,
  },
  {
    slug: "ganapati-homam", name: "Maha Ganapati Homam", kind: "Homam", deity: "Ganesha", symbol: "om", tone: "turmeric",
    goals: ["career", "wealth", "education"], venue: "pune", rule: { tithi: [3] }, occasion: "Vinayaka Chaturthi · Shukla Chaturthi",
    line: "The fire rite that begins all others, offering modaks and durva into the flames.",
    about: [
      "Ganapati is worshipped before every undertaking, and the Ganapati Homam is the classic way to begin anything important: a business, a home, a marriage or a year.",
      "It is held on Vinayaka Chaturthi, the fourth day of the bright fortnight, with eight offerings including modak, sugarcane, coconut and durva.",
    ],
    benefits: [
      { t: "Good beginnings", d: "Booked before launches, moves and new jobs." },
      { t: "Obstacles cleared", d: "Ganapati as Vighnaharta, the remover of hindrances." },
      { t: "Wisdom", d: "He is also the lord of intellect and learning." },
    ],
    main: "The eight traditional offerings (ashta dravya) are made into the fire with the Ganapati moola mantra.",
    mantra: { dev: "ॐ गं गणपतये नमः", roman: "Om Gam Ganapataye Namah", meaning: "I bow to Ganapati, lord of beginnings." },
    priests: 4, duration: "About 2½ hours", count: "1,008 ahutis", price: 1501,
  },
  {
    slug: "kalabhairav-puja", name: "Kalabhairav Puja", kind: "Puja", deity: "Kalabhairav", symbol: "crescent", tone: "ash",
    goals: ["protection", "career"], venue: "kashi", rule: { tithi: [22] }, occasion: "Kalashtami · Krishna Ashtami",
    line: "Worship of Kashi's guardian on the dark eighth, with mustard-oil lamps and his Ashtakam.",
    about: [
      "Kalabhairav is the fierce form of Shiva who guards Kashi; pilgrims traditionally visit him first. He is the lord of time and discipline.",
      "On Kalashtami, the eighth day of the dark fortnight, our priests light mustard-oil lamps, offer him his favourite bhog and recite the Kalabhairav Ashtakam.",
    ],
    benefits: [
      { t: "Protection", d: "As the city's guardian, he is called on to protect home and family." },
      { t: "Time well used", d: "Prayed to for punctuality, discipline and the end of procrastination." },
      { t: "Courage", d: "Kept by those facing fear or intimidation." },
    ],
    main: "Mustard-oil lamps are lit, the Ashtakam is recited eight times and bhog is offered and then given to dogs, his companions.",
    mantra: { dev: "ॐ कालभैरवाय नमः", roman: "Om Kalabhairavaya Namah", meaning: "Salutations to Kalabhairav." },
    priests: 2, duration: "About 1½ hours", count: "8 Ashtakam", price: 851,
  },
  {
    slug: "ayushya-homam", name: "Ayushya Homam", kind: "Homam", deity: "Ayur Devata", symbol: "flame", tone: "ember",
    goals: ["health", "children"], venue: "kanchi", rule: { choose: true }, occasion: "On a date you choose",
    line: "A birthday homam for long life, timed to the birth star of the person you name.",
    about: [
      "Ayushya Homam is a South Indian birthday rite. It is traditionally done on the day the Moon returns to the person's birth nakshatra, for a child's first birthday or for any birthday at all.",
      "You choose the date (we can suggest the nakshatra day for you), and our priests offer the homam with the Ayushya Suktam and Mrityunjaya mantra.",
    ],
    benefits: [
      { t: "Long life", d: "The heart of the rite is a prayer for health and a long life." },
      { t: "A child's first birthday", d: "A favourite first-year rite in many families." },
      { t: "Milestones", d: "Booked for 60th, 70th and 80th birthdays too." },
    ],
    main: "The Ayur Devata is invoked and the Ayushya Suktam recited, with 108 oblations of durva dipped in ghee.",
    priests: 3, duration: "About 2½ hours", count: "108 ahutis", price: 2501,
  },
];

export const PUJA_BY_SLUG = new Map(PUJAS.map((p) => [p.slug, p]));

/** Standard steps for each kind, around the puja's own main step. */
export function processSteps(p: Puja): { t: string; d: string }[] {
  const open = [
    { t: "Purification", d: "The priests purify the space, themselves and the materials with water and mantras." },
    { t: "Sankalp", d: "Your names, gotra and wish are read aloud: the formal statement of why the rite is being done." },
    { t: "Ganapati puja", d: "Ganesha is worshipped first so the rite proceeds without obstacles." },
  ];
  const middle: Record<PujaKind, { t: string; d: string }[]> = {
    Puja: [{ t: "Invocation", d: `${p.deity} is invited into the image or kalash and offered a seat.` }, { t: "Main worship", d: p.main }],
    Homam: [{ t: "Kindling the fire", d: "Agni is established in the kund and worshipped as the messenger to the gods." }, { t: "Oblations", d: p.main }, { t: "Purnahuti", d: "A final full offering of coconut, cloth and ghee completes the homam." }],
    Abhishek: [{ t: "Invocation", d: `${p.deity} is invoked and offered water to wash and drink.` }, { t: "Abhishek", d: p.main }],
    Jaap: [{ t: "Counted jaap", d: p.main }],
    Path: [{ t: "Invocation", d: `${p.deity} is invoked and the text is worshipped before reading.` }, { t: "Recitation", d: p.main }],
  };
  const close = [
    { t: "Aarti", d: "Lamps are waved before the deity with song and bells." },
    { t: "Blessing and prasad", d: "Prasad is offered and blessed, and the priests pray for the people named in the sankalp." },
  ];
  return [...open, ...middle[p.kind], ...close];
}

export interface Package { id: string; name: string; people: number; mult: number; extra: string }
export const PACKAGES: Package[] = [
  { id: "single", name: "Single", people: 1, mult: 1, extra: "One name and gotra in the sankalp" },
  { id: "couple", name: "Couple", people: 2, mult: 1.5, extra: "Two names, for husband and wife or any pair" },
  { id: "family", name: "Family", people: 4, mult: 2.3, extra: "Up to four names, plus bhog offered for the family" },
  { id: "kul", name: "Extended family", people: 8, mult: 3.4, extra: "Up to eight names, bhog and a 21-lamp deep daan" },
];
/** Round to an auspicious amount ending in 01 or 51. */
export const auspicious = (n: number) => Math.round(n / 50) * 50 + 1;
export const packagePrice = (p: Puja, pkg: Package) => (pkg.mult === 1 ? p.price : auspicious(p.price * pkg.mult));

export const INCLUDED = [
  "Your names and gotra read aloud in the sankalp",
  "Performed by Vedic priests at a temple or ghat in the venue city",
  "A recording of your sankalp and the aarti, sent on WhatsApp",
  "The mantra and a short practice to keep at home",
  "A written receipt with the priest's and temple's names",
];

export interface Addon { id: string; name: string; line: string; price: number }
export const ADDONS: Addon[] = [
  { id: "prasad", name: "Prasad box to your door", line: "Dry prasad, sacred thread and kumkum. India only, 7–10 days.", price: 251 },
  { id: "deep", name: "Deep daan · 21 lamps", line: "Ghee lamps lit and floated in your name.", price: 151 },
  { id: "gau", name: "Gau seva", line: "Fodder and jaggery for cows at a gaushala.", price: 201 },
  { id: "anna", name: "Anna daan · 11 meals", line: "Fresh meals served to people in need.", price: 551 },
  { id: "vastra", name: "Vastra daan", line: "New clothes given in charity.", price: 501 },
  { id: "jaap", name: "Extra 1,008 jaap", line: "The puja's mantra chanted 1,008 more times.", price: 351 },
];

/* ───────── Chadhava: single offerings ───────── */

export interface Offering { id: string; name: string; deity: string; day: string; symbol: ArtSymbol; tone: Tone; line: string; price: number; unit: string }
export const OFFERINGS: Offering[] = [
  { id: "bilva", name: "Bilva leaves & Ganga jal", deity: "Shiva", day: "Mondays", symbol: "trishul", tone: "ash", line: "108 bilva leaves and holy water offered on the lingam.", price: 151, unit: "offering" },
  { id: "til-oil", name: "Sesame oil & black til", deity: "Shani", day: "Saturdays", symbol: "crow", tone: "ash", line: "Poured over Shani's image, with a lamp lit in your name.", price: 201, unit: "offering" },
  { id: "chola", name: "Sindoor chola", deity: "Hanuman", day: "Tuesdays", symbol: "gada", tone: "sindoor", line: "Sindoor and jasmine oil offered to Hanuman, with boondi bhog.", price: 251, unit: "offering" },
  { id: "modak", name: "21 modaks & durva", deity: "Ganesha", day: "Chaturthi", symbol: "modak", tone: "turmeric", line: "Steamed modaks and durva grass offered at a Ganapati shrine.", price: 201, unit: "plate" },
  { id: "kamal", name: "Lotus & kheer", deity: "Lakshmi", day: "Fridays", symbol: "lotus", tone: "lotus", line: "Fresh lotuses and rice kheer offered to Lakshmi.", price: 301, unit: "offering" },
  { id: "chunari", name: "Red chunari & shringar", deity: "Devi", day: "Ashtami", symbol: "yantra", tone: "sindoor", line: "A red chunari, bangles and kumkum offered to the Goddess.", price: 351, unit: "set" },
  { id: "tulsi", name: "Tulsi archana", deity: "Vishnu", day: "Ekadashi", symbol: "flute", tone: "tulsi", line: "108 tulsi leaves offered with the names of Vishnu.", price: 151, unit: "offering" },
  { id: "deep-108", name: "108-lamp deep daan", deity: "Ganga", day: "Any evening", symbol: "diya", tone: "ember", line: "108 ghee lamps lit on the ghat at evening aarti.", price: 501, unit: "set" },
  { id: "gau-seva", name: "Gau seva", deity: "Kamadhenu", day: "Daily", symbol: "kalash", tone: "tulsi", line: "A day's green fodder and jaggery for cows at a gaushala.", price: 251, unit: "day" },
  { id: "anna-daan", name: "Anna daan", deity: "Annapurna", day: "Daily", symbol: "kalash", tone: "turmeric", line: "Fresh meals served at a temple kitchen, in your name.", price: 551, unit: "11 meals" },
];

/* ───────── Pandit at home ───────── */

export interface HomeRite { id: string; name: string; line: string; hours: string; pandits: number; from: number; symbol: ArtSymbol; tone: Tone; group: "Sanskar" | "Home & work" | "Worship" | "Remembrance" }
export const HOME_RITES: HomeRite[] = [
  { id: "griha-pravesh", name: "Griha Pravesh", line: "Entering a new home: Vastu puja, Ganapati and Navagraha worship, homam.", hours: "3–4 h", pandits: 2, from: 5101, symbol: "kalash", tone: "turmeric", group: "Home & work" },
  { id: "vastu-shanti", name: "Vastu Shanti", line: "Pacifying the home's directions and the Vastu Purusha.", hours: "3 h", pandits: 2, from: 4101, symbol: "yantra", tone: "ember", group: "Home & work" },
  { id: "bhoomi", name: "Bhoomi Pujan", line: "Worship of the earth before construction begins.", hours: "2 h", pandits: 1, from: 3101, symbol: "lotus", tone: "tulsi", group: "Home & work" },
  { id: "vyapar", name: "Shop or office opening", line: "Ganesh–Lakshmi puja and kalash for a new business.", hours: "2 h", pandits: 1, from: 3101, symbol: "lotus", tone: "lotus", group: "Home & work" },
  { id: "satyanarayan", name: "Satyanarayan Katha", line: "The full-moon thanksgiving puja with katha and sheera prasad.", hours: "2 h", pandits: 1, from: 2501, symbol: "kalash", tone: "turmeric", group: "Worship" },
  { id: "rudrabhishek-home", name: "Rudrabhishek at home", line: "Abhishek of a Shiva lingam with the Rudram.", hours: "2–3 h", pandits: 2, from: 4101, symbol: "trishul", tone: "ash", group: "Worship" },
  { id: "lakshmi-ganesh", name: "Lakshmi–Ganesh Puja", line: "For Diwali, Dhanteras or any Friday.", hours: "1½ h", pandits: 1, from: 2101, symbol: "lotus", tone: "lotus", group: "Worship" },
  { id: "sundarkand-home", name: "Sundarkand Path", line: "Sung with harmonium and dholak by a small group.", hours: "3 h", pandits: 3, from: 5101, symbol: "gada", tone: "sindoor", group: "Worship" },
  { id: "navagraha-home", name: "Navagraha Shanti", line: "Worship and homam for the nine planets.", hours: "3 h", pandits: 2, from: 5101, symbol: "navagraha", tone: "ember", group: "Worship" },
  { id: "namkaran", name: "Namkaran", line: "Naming ceremony for a newborn, with the name chosen from the birth star.", hours: "1½ h", pandits: 1, from: 2101, symbol: "om", tone: "turmeric", group: "Sanskar" },
  { id: "annaprashan", name: "Annaprashan", line: "A baby's first solid food, with Ganapati and family blessings.", hours: "1½ h", pandits: 1, from: 2101, symbol: "kalash", tone: "turmeric", group: "Sanskar" },
  { id: "mundan", name: "Mundan", line: "The first haircut, a childhood sanskar.", hours: "1½ h", pandits: 1, from: 2501, symbol: "om", tone: "tulsi", group: "Sanskar" },
  { id: "upanayana", name: "Upanayana", line: "The sacred-thread ceremony and the start of study.", hours: "4–5 h", pandits: 2, from: 11001, symbol: "book", tone: "turmeric", group: "Sanskar" },
  { id: "vivah", name: "Vivah (wedding)", line: "Full Vedic wedding with saptapadi; muhurat guidance included.", hours: "4–6 h", pandits: 2, from: 21001, symbol: "flame", tone: "sindoor", group: "Sanskar" },
  { id: "shraddha", name: "Shraddha", line: "Annual rite for a departed parent on their tithi.", hours: "2 h", pandits: 1, from: 3101, symbol: "diya", tone: "ember", group: "Remembrance" },
  { id: "pitru-home", name: "Pitru Paksha tarpan", line: "Tarpan for the ancestors during the fortnight of the ancestors.", hours: "1½ h", pandits: 1, from: 2501, symbol: "diya", tone: "ember", group: "Remembrance" },
];

export const CITIES = ["Delhi NCR", "Mumbai", "Pune", "Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad", "Jaipur", "Lucknow", "Varanasi", "Online (video call)"];
export const LANGUAGES = ["Hindi", "Sanskrit only", "Marathi", "Gujarati", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi", "Odia", "English explanations"];

/* ───────── Festivals (amanta month + udaya tithi) ───────── */

export interface Festival { id: string; name: string; month: string; tithi: number; at?: TithiAt; line: string; puja?: string }
export const FESTIVALS: Festival[] = [
  { id: "ram-navami", name: "Ram Navami", month: "Chaitra", tithi: 8, line: "Birth of Shri Rama at midday.", puja: "hanuman-sundarkand" },
  { id: "hanuman-jayanti", name: "Hanuman Jayanti", month: "Chaitra", tithi: 14, line: "Birth of Hanuman, celebrated at dawn.", puja: "hanuman-sundarkand" },
  { id: "akshaya-tritiya", name: "Akshaya Tritiya", month: "Vaishakha", tithi: 2, line: "The day whose merit never diminishes; a favourite for new beginnings.", puja: "lakshmi-kubera-homam" },
  { id: "guru-purnima", name: "Guru Purnima", month: "Ashadha", tithi: 14, line: "Honouring one's teachers and Vyasa.", puja: "vishnu-sahasranama" },
  { id: "nag-panchami", name: "Nag Panchami", month: "Shravana", tithi: 4, line: "Worship of the serpent deities.", puja: "kaal-sarp-shanti" },
  { id: "raksha-bandhan", name: "Raksha Bandhan", month: "Shravana", tithi: 14, line: "The thread of protection between siblings." },
  { id: "janmashtami", name: "Krishna Janmashtami", month: "Shravana", tithi: 22, at: "midnight", line: "Birth of Krishna at midnight.", puja: "vishnu-sahasranama" },
  { id: "ganesh-chaturthi", name: "Ganesh Chaturthi", month: "Bhadrapada", tithi: 3, line: "Ganesha's festival, ten days of worship.", puja: "ganapati-homam" },
  { id: "mahalaya", name: "Mahalaya Amavasya", month: "Bhadrapada", tithi: 29, line: "Closing day of Pitru Paksha, for all ancestors.", puja: "pitru-tarpan-gaya" },
  { id: "navratri", name: "Sharad Navratri begins", month: "Ashwin", tithi: 0, line: "Nine nights of the Goddess.", puja: "chandi-homam" },
  { id: "durga-ashtami", name: "Durga Ashtami", month: "Ashwin", tithi: 7, line: "The great eighth of Navratri.", puja: "chandi-homam" },
  { id: "dussehra", name: "Vijayadashami", month: "Ashwin", tithi: 9, line: "Victory of good over evil.", puja: "chandi-homam" },
  { id: "dhanteras", name: "Dhanteras", month: "Ashwin", tithi: 27, at: "evening", line: "Worship of Dhanvantari and Kubera before Diwali.", puja: "lakshmi-kubera-homam" },
  { id: "diwali", name: "Diwali · Lakshmi Puja", month: "Ashwin", tithi: 29, at: "evening", line: "The festival of lamps; Lakshmi is worshipped in the evening.", puja: "lakshmi-kubera-homam" },
  { id: "govardhan", name: "Govardhan Puja", month: "Kartika", tithi: 0, line: "Krishna lifting the Govardhan hill.", puja: "vishnu-sahasranama" },
  { id: "bhai-dooj", name: "Bhai Dooj", month: "Kartika", tithi: 1, line: "Sisters pray for their brothers." },
  { id: "chhath", name: "Chhath", month: "Kartika", tithi: 5, line: "Offerings to the setting and rising Sun." },
  { id: "dev-uthani", name: "Dev Uthani Ekadashi", month: "Kartika", tithi: 10, line: "Vishnu wakes; the wedding season opens.", puja: "sudarshana-homam" },
  { id: "dev-deepawali", name: "Kartik Purnima · Dev Deepawali", month: "Kartika", tithi: 14, line: "Lamps on every ghat of Kashi.", puja: "satyanarayan-katha" },
  { id: "kalabhairav-jayanti", name: "Kalabhairav Jayanti", month: "Kartika", tithi: 22, line: "Appearance day of Kashi's guardian.", puja: "kalabhairav-puja" },
  { id: "gita-jayanti", name: "Gita Jayanti", month: "Margashirsha", tithi: 10, line: "The day the Bhagavad Gita was spoken.", puja: "vishnu-sahasranama" },
  { id: "datta-jayanti", name: "Datta Jayanti", month: "Margashirsha", tithi: 14, line: "Birth of Dattatreya." },
  { id: "vasant-panchami", name: "Vasant Panchami", month: "Magha", tithi: 4, line: "Saraswati's day and the herald of spring.", puja: "saraswati-puja" },
  { id: "maha-shivaratri", name: "Maha Shivaratri", month: "Magha", tithi: 28, at: "midnight", line: "The great night of Shiva.", puja: "rudrabhishek" },
  { id: "holika", name: "Holika Dahan", month: "Phalguna", tithi: 14, at: "evening", line: "The bonfire on the eve of Holi." },
];

/** Monthly observances shown in the calendar. */
export const VRATS: { tithi: number[]; name: string; puja: string }[] = [
  { tithi: [10, 25], name: "Ekadashi", puja: "sudarshana-homam" },
  { tithi: [12, 27], name: "Pradosh", puja: "pradosh-shiva-puja" },
  { tithi: [14], name: "Purnima", puja: "satyanarayan-katha" },
  { tithi: [29], name: "Amavasya", puja: "pitru-tarpan-gaya" },
  { tithi: [18], name: "Sankashti Chaturthi", puja: "sankashti-ganesh-puja" },
  { tithi: [3], name: "Vinayaka Chaturthi", puja: "ganapati-homam" },
  { tithi: [28], name: "Masik Shivaratri", puja: "maha-mrityunjaya-homam" },
  { tithi: [22], name: "Kalashtami", puja: "kalabhairav-puja" },
  { tithi: [7], name: "Durga Ashtami", puja: "chandi-homam" },
];

/* ───────── Guide ───────── */

export const UPACHARAS: { n: string; d: string }[] = [
  { n: "Dhyana & Avahana", d: "Meditating on the deity and inviting their presence." },
  { n: "Asana", d: "Offering a seat." },
  { n: "Padya", d: "Water to wash the feet." },
  { n: "Arghya", d: "Water offered to the hands as to an honoured guest." },
  { n: "Achamana", d: "Water to sip." },
  { n: "Snana", d: "Bathing, which becomes abhishek when done elaborately." },
  { n: "Vastra", d: "Clothing." },
  { n: "Yajnopavita", d: "The sacred thread or ornaments." },
  { n: "Gandha", d: "Sandal paste and fragrance." },
  { n: "Pushpa", d: "Flowers and leaves." },
  { n: "Dhupa", d: "Incense." },
  { n: "Dipa", d: "A lamp." },
  { n: "Naivedya", d: "Food offered, which becomes prasad." },
  { n: "Tambula", d: "Betel leaf and nut, a closing courtesy." },
  { n: "Pradakshina & Namaskara", d: "Walking around the deity and bowing." },
  { n: "Pushpanjali & Aarti", d: "A final offering of flowers and the waving of lamps." },
];

export const SAMAGRI: { group: string; items: string[] }[] = [
  { group: "For the altar", items: ["A clean cloth (red or yellow)", "Image or idol of the deity", "Kalash (copper or brass pot)", "Mango leaves and a coconut", "Rice (akshata) mixed with turmeric"] },
  { group: "Offerings", items: ["Flowers and a garland", "Sandal paste, kumkum and turmeric", "Incense sticks and camphor", "A ghee or oil lamp with cotton wicks", "Fruits and a sweet for naivedya", "Betel leaves and supari"] },
  { group: "For a homam", items: ["Havan kund (copper or brick)", "Mango or peepal wood (samidha)", "Ghee and a long-handled spoon", "Havan samagri mix", "Navadhanya (nine grains)", "Matchbox and dry coconut for purnahuti"] },
];

export const GLOSSARY: [string, string][] = [
  ["Sankalp", "The formal vow at the start of a rite: who is doing it, where, when and why."],
  ["Gotra", "A family lineage traced to a Vedic sage, passed down the father's line."],
  ["Homam / Havan", "Worship through offerings into a consecrated fire."],
  ["Ahuti", "A single oblation into the fire, usually with 'svaha'."],
  ["Purnahuti", "The final, complete offering that closes a homam."],
  ["Abhishek", "Ritual bathing of a deity's image."],
  ["Jaap", "Repetition of a mantra, counted on a mala of 108 beads."],
  ["Path", "Recitation of a sacred text."],
  ["Chadhava", "A single offering made at a temple in your name."],
  ["Prasad", "Food or items offered to the deity and then shared as blessing."],
  ["Dakshina", "The honorarium given to the priest."],
  ["Muhurat", "An auspicious time window chosen from the Panchang."],
  ["Tithi", "A lunar day: the time the Moon takes to gain 12° on the Sun."],
  ["Udaya tithi", "The tithi running at sunrise, which names the whole day."],
];

export const FAQS: [string, string][] = [
  ["How do I take part if I cannot travel?", "You book online and give us the names and gotra to include. The priests read them aloud in the sankalp, and we send you a recording of the sankalp and aarti on WhatsApp so you can join in from home."],
  ["I don't know my gotra. What should I do?", "Many families don't. Tradition allows Kashyap gotra to be used, since the sage Kashyap is regarded as an ancestor of all beings. Just tick 'I don't know' and we will use it."],
  ["Can I book for someone else?", "Yes. Choose 'For someone else' and enter their names. You can send the recording and prasad to them and add a short message."],
  ["How are the dates chosen?", "Each puja is tied to a tithi or weekday. We calculate the dates from the Panchang for sunrise at Ujjain, so the day shown is the udaya tithi. Our priests confirm the exact muhurat for each venue."],
  ["When do I pay?", "Bookings open as requests. Our team calls or messages within a day to confirm the venue temple, the priest and the final price; only then do you pay by UPI or bank transfer. If anything changes, you can cancel at no cost."],
  ["Is this a guarantee of results?", "No. A puja is an act of faith and gratitude. We describe what tradition says about each rite, but we never promise outcomes and we never use fear to sell a ritual. Please keep up medical, legal and financial care."],
  ["What is the difference between a puja and a homam?", "A puja offers the deity flowers, food, light and song before an image. A homam makes offerings into a consecrated fire, with Agni carrying them to the gods. Many rites combine both."],
  ["Can a pandit come to my home?", "Yes, in the cities listed on the Pandit at home page and by video call anywhere. Tell us the ceremony, date and preferred language and we will match a pandit and send the samagri list."],
];

export const PROMISES = [
  { t: "Real dates", d: "Every date is calculated from the Panchang, not picked for marketing." },
  { t: "Written price", d: "The full price is confirmed in writing before you pay anything." },
  { t: "Names read aloud", d: "Your names and gotra are read in the sankalp, and you get the recording." },
  { t: "No fear selling", d: "We never threaten curses, doshas or disaster to sell a ritual." },
  { t: "Never to harm", d: "We will not perform any rite meant to harm or control another person." },
  { t: "Cancel freely", d: "Cancel a request at any time before you pay." },
];
