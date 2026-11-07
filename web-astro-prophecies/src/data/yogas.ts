// Plain-English summaries of how classical Jyotisha texts describe each yoga.
// These are our own readable renderings of commonly published translations, not
// verbatim quotations. We name a text only where the yoga is clearly described
// there, and we never invent chapter or verse numbers — wording and numbering
// differ between manuscripts and translations.

export type ClassicalText = "Brihat Parashara Hora Shastra" | "Phaladeepika" | "Saravali";

export interface YogaDetail {
  slug: string;
  name: string;
  aka?: string;
  formation: string;
  essence: string;
  classical: { text: ClassicalText; topic: string; wording: string }[];
  cancellations?: string[];
  modern: string;
  care: string;
}

export const yogaSlug = (name: string) =>
  name.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const MAHAPURUSHA_COMMON = {
  cancellations: [
    "Many commentators weaken the yoga when the planet is combust, badly afflicted, or in a weak divisional position.",
    "Some texts note the results are muted when the Moon or Lagna lord is weak.",
  ],
  modern: "Modern practice usually also checks the planet's navamsha and whether it is combust before calling the yoga strong. Since it depends on the Lagna, an accurate birth time is essential.",
  care: "Pancha Mahapurusha yogas describe temperament and potential, not guaranteed status. Read them with the whole chart and the running dasha.",
};

export const YOGA_DETAILS: YogaDetail[] = [
  {
    slug: "gaja-kesari-yoga", name: "Gaja Kesari Yoga", aka: "The elephant-and-lion combination",
    formation: "Jupiter in a kendra (1st, 4th, 7th or 10th) counted from the Moon.",
    essence: "The name pairs the elephant (gaja) and the lion (kesari): steadiness joined with courage. It is one of the most widely quoted lunar combinations.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Discussion of yogas formed with reference to the Moon",
        wording: "When Jupiter stands in an angle from the Moon, the native is said to be splendid, wealthy, intelligent and of good conduct, enjoying a lasting reputation and the favour of rulers." },
      { text: "Phaladeepika", topic: "Chapter on various yogas",
        wording: "Mantreshwara lists Gaja Kesari among auspicious yogas and describes the person as famous, eloquent and long-remembered, adding that Jupiter should be free from debility, combustion and hostile signs for the full result." },
    ],
    cancellations: ["Jupiter debilitated, combust or in an enemy's sign is widely read as weakening the yoga.", "Some authors also look at whether Jupiter aspects or is aspected by benefics."],
    modern: "Because Jupiter is in a kendra from the Moon in roughly one chart in three, modern astrologers treat it as common and read its strength rather than its mere presence.",
    care: "Presence alone does not promise fame or wealth. Look at Jupiter's dignity, house from Lagna and the running dasha.",
  },
  {
    slug: "budha-aditya-yoga", name: "Budha-Aditya Yoga", aka: "Also called Nipuna yoga in modern usage",
    formation: "Sun and Mercury in the same sign.",
    essence: "Mercury (intellect, speech, commerce) joined with the Sun (authority, clarity). Since Mercury never moves more than about 28° from the Sun, the pair share a sign very often.",
    classical: [],
    modern: "Widely taught in modern Jyotisha as a sign of a sharp, articulate mind. Practitioners usually require Mercury not to be deeply combust (very close to the Sun) for good results.",
    care: "We could not confirm a clear, consistent statement of this yoga across the three texts we reference, so we do not cite one. Treat it as a modern teaching convention.",
  },
  {
    slug: "chandra-mangala-yoga", name: "Chandra-Mangala Yoga",
    formation: "Moon and Mars together in a sign, or opposite each other.",
    essence: "The Moon (mind, resources) energised by Mars (drive, enterprise). Popularly linked with earning through effort and bold dealing.",
    classical: [],
    modern: "Commonly taught as a wealth-through-enterprise combination, sometimes with a caution about restlessness or a sharp temper.",
    care: "We do not cite a classical chapter here because we could not verify consistent wording across our three reference texts. Read Mars and the Moon's dignity before concluding anything.",
  },
  {
    slug: "ruchaka-yoga", name: "Ruchaka Yoga", aka: "Pancha Mahapurusha — Mars",
    formation: "Mars in its own sign (Aries, Scorpio) or exaltation (Capricorn), in a kendra from the Lagna.",
    essence: "Mars-type greatness: courage, physical vigour, command and a martial or competitive bent.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Pancha Mahapurusha yogas",
        wording: "The native of Ruchaka is described as strong-bodied, famous, versed in the ways of war and rule, victorious over rivals and a leader of men." },
      { text: "Phaladeepika", topic: "Chapter on various yogas (Mahapurusha yogas)",
        wording: "Ruchaka gives a sturdy frame, boldness, renown through valour and a commanding presence." },
      { text: "Saravali", topic: "Pancha Mahapurusha yogas",
        wording: "Kalyanavarma describes the Ruchaka person as energetic, adventurous and fond of conflict, with a distinctive physique and leadership among warriors." },
    ],
    ...MAHAPURUSHA_COMMON,
  },
  {
    slug: "bhadra-yoga", name: "Bhadra Yoga", aka: "Pancha Mahapurusha — Mercury",
    formation: "Mercury in its own sign (Gemini, Virgo; Virgo is also exaltation), in a kendra from the Lagna.",
    essence: "Mercury-type greatness: intelligence, eloquence, learning and skill in trade or writing.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Pancha Mahapurusha yogas",
        wording: "The Bhadra native is learned, eloquent, of fine features and helpful to relatives, with a long and prosperous life." },
      { text: "Phaladeepika", topic: "Chapter on various yogas (Mahapurusha yogas)",
        wording: "Bhadra gives intelligence, praise from the learned, wealth and a graceful, well-proportioned body." },
      { text: "Saravali", topic: "Pancha Mahapurusha yogas",
        wording: "The person is described as clever, articulate and skilled in many arts, enjoying the company of the cultured." },
    ],
    ...MAHAPURUSHA_COMMON,
  },
  {
    slug: "hamsa-yoga", name: "Hamsa Yoga", aka: "Pancha Mahapurusha — Jupiter",
    formation: "Jupiter in its own sign (Sagittarius, Pisces) or exaltation (Cancer), in a kendra from the Lagna.",
    essence: "Jupiter-type greatness: righteousness, wisdom, generosity and respect from the good.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Pancha Mahapurusha yogas",
        wording: "Hamsa makes the native righteous and pure-minded, honoured by good people, with auspicious marks and a pleasant life." },
      { text: "Phaladeepika", topic: "Chapter on various yogas (Mahapurusha yogas)",
        wording: "The Hamsa native is praised by the virtuous, handsome, of sweet speech and devoted to dharma." },
      { text: "Saravali", topic: "Pancha Mahapurusha yogas",
        wording: "Kalyanavarma describes a person of good character, learning and religious temperament, enjoying the regard of rulers." },
    ],
    ...MAHAPURUSHA_COMMON,
  },
  {
    slug: "malavya-yoga", name: "Malavya Yoga", aka: "Pancha Mahapurusha — Venus",
    formation: "Venus in its own sign (Taurus, Libra) or exaltation (Pisces), in a kendra from the Lagna.",
    essence: "Venus-type greatness: refinement, comfort, artistic taste, vehicles and a happy domestic life.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Pancha Mahapurusha yogas",
        wording: "The Malavya native is strong-minded, wealthy, blessed with spouse, children and vehicles, and enjoys the good things of life." },
      { text: "Phaladeepika", topic: "Chapter on various yogas (Mahapurusha yogas)",
        wording: "Malavya grants comforts, fine possessions, a good spouse and a cultured, pleasure-loving nature." },
      { text: "Saravali", topic: "Pancha Mahapurusha yogas",
        wording: "The person is described as graceful, fond of beauty and the arts, and well provided for." },
    ],
    ...MAHAPURUSHA_COMMON,
  },
  {
    slug: "sasa-yoga", name: "Sasa Yoga", aka: "Pancha Mahapurusha — Saturn",
    formation: "Saturn in its own sign (Capricorn, Aquarius) or exaltation (Libra), in a kendra from the Lagna.",
    essence: "Saturn-type greatness: authority over many people, endurance, organisation and patient ambition.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Pancha Mahapurusha yogas",
        wording: "The Sasa native commands servants and followers, may head a village or town, and is described as powerful though sometimes of questionable conduct." },
      { text: "Phaladeepika", topic: "Chapter on various yogas (Mahapurusha yogas)",
        wording: "Sasa gives command over others, wealth gained through persistence, and an inclination to roam forests and hills." },
      { text: "Saravali", topic: "Pancha Mahapurusha yogas",
        wording: "Kalyanavarma describes an influential person, skilled in managing people and resources, with a firm and sometimes stern temperament." },
    ],
    ...MAHAPURUSHA_COMMON,
  },
  {
    slug: "sunapha-yoga", name: "Sunapha Yoga",
    formation: "A planet other than the Sun (and the nodes) in the 2nd from the Moon, with none in the 12th.",
    essence: "Support arriving 'ahead' of the Moon: self-earned resources and growing reputation.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Yogas formed with reference to the Moon (Sunapha, Anapha, Durudhara, Kemadruma)",
        wording: "Sunapha gives self-acquired wealth, intelligence, fame and a status comparable to a ruler." },
      { text: "Phaladeepika", topic: "Chapter on lunar yogas",
        wording: "The native earns by his own effort, is intelligent, wealthy and well spoken of." },
      { text: "Saravali", topic: "Lunar yogas",
        wording: "Kalyanavarma gives separate results for each planet forming Sunapha — for example Mars making one bold and enterprising, Jupiter learned and honoured." },
    ],
    modern: "Read which planet forms it: the results take that planet's colour.",
    care: "Common in practice. The forming planet's dignity matters more than the label.",
  },
  {
    slug: "anapha-yoga", name: "Anapha Yoga",
    formation: "A planet other than the Sun (and the nodes) in the 12th from the Moon, with none in the 2nd.",
    essence: "Support 'behind' the Moon: personal grace, health and a contented, well-mannered life.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Yogas formed with reference to the Moon",
        wording: "Anapha makes one healthy, of good character, renowned and happy, enjoying fine clothes and comforts." },
      { text: "Phaladeepika", topic: "Chapter on lunar yogas",
        wording: "The native has a well-formed body, good manners and fame, and finds contentment later in life." },
      { text: "Saravali", topic: "Lunar yogas",
        wording: "Results again vary by the planet forming the yoga; benefics give refinement, malefics give a harder edge." },
    ],
    modern: "Read the forming planet and its dignity.",
    care: "A descriptive yoga about temperament; it does not promise specific outcomes.",
  },
  {
    slug: "durudhara-yoga", name: "Durudhara Yoga",
    formation: "Planets other than the Sun (and the nodes) on both sides of the Moon — in the 2nd and 12th.",
    essence: "The Moon held from both sides: support, possessions and generosity.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Yogas formed with reference to the Moon",
        wording: "Durudhara gives wealth, vehicles, servants and comforts, and a generous, well-known person." },
      { text: "Phaladeepika", topic: "Chapter on lunar yogas",
        wording: "The native enjoys wealth and conveyances, is charitable and of good speech." },
      { text: "Saravali", topic: "Lunar yogas",
        wording: "Kalyanavarma lists results for each pair of planets that can form Durudhara." },
    ],
    modern: "Look at which planets flank the Moon; benefics on both sides are read as the most supportive.",
    care: "Descriptive, not a guarantee of wealth.",
  },
  {
    slug: "kemadruma-yoga", name: "Kemadruma Yoga", aka: "The 'unsupported Moon'",
    formation: "No planet (other than the Sun and the nodes) in the 2nd or 12th from the Moon, nor with the Moon.",
    essence: "The Moon — the mind — stands alone, without planetary company on either side. Classical authors describe it as a difficult yoga, and almost all of them immediately list ways it is cancelled.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Yogas formed with reference to the Moon",
        wording: "When no planet occupies the 2nd or 12th from the Moon, Kemadruma is formed; the native may face poverty, sorrow and dependence on others, even if born in a good family." },
      { text: "Phaladeepika", topic: "Chapter on lunar yogas, including the cancellation of Kemadruma",
        wording: "Mantreshwara describes the hardships of Kemadruma but states that it is cancelled when planets occupy kendras from the Lagna or from the Moon, and that the native then enjoys a good life instead." },
      { text: "Saravali", topic: "Lunar yogas and Kemadruma",
        wording: "Kalyanavarma describes the yoga in strong terms but also lists several conditions under which it does not operate, such as the Moon being aspected by all planets or occupying a kendra with strength." },
    ],
    cancellations: [
      "A planet (other than the Sun) in a kendra from the Lagna.",
      "A planet in a kendra from the Moon.",
      "The Moon aspected by Jupiter, or by several planets.",
      "The Moon strong — full, exalted, or in a friendly sign — in many interpretations.",
    ],
    modern: "Because cancellation conditions are broad, a fully uncancelled Kemadruma is rare. Most modern astrologers read it, at most, as a tendency to feel emotionally alone in some periods.",
    care: "Please do not be alarmed. This label is common, usually cancelled, and never a reason to buy expensive remedies. Our free remedies (conduct, mantra, service) are enough for anyone who wishes to act.",
  },
  {
    slug: "mangal-dosha", name: "Mangal Dosha (Kuja Dosha)",
    formation: "Mars in the 1st, 2nd, 4th, 7th, 8th or 12th from the Lagna (variants also count from the Moon and Venus).",
    essence: "A matchmaking convention about Mars' placement and married life.",
    classical: [],
    cancellations: [
      "Both partners having comparable Mars placements (the most widely used cancellation).",
      "Mars in its own or exaltation sign.",
      "Jupiter or Venus in a kendra, or Jupiter aspecting Mars, in many traditions.",
      "Several regional rules exempt specific signs for specific houses.",
    ],
    modern: "Kuja dosha is mainly a matchmaking rule taught in later manuals and regional practice; it is not presented as a 'dosha' in the way modern marketing suggests. Because it can arise in about half of all charts, it should never be used to frighten anyone.",
    care: "We do not cite BPHS, Phaladeepika or Saravali for this, as the modern form of the rule is not clearly stated there. Never pay for fear-based 'dosha removal'.",
  },
  {
    slug: "kaal-sarp-configuration", name: "Kaal Sarp configuration",
    formation: "All seven classical planets lie on one side of the Rahu–Ketu axis.",
    essence: "A modern grouping of the planets between the nodes.",
    classical: [],
    modern: "Kaal Sarp is not described in Brihat Parashara Hora Shastra, Phaladeepika or Saravali. It became popular in the twentieth century and is debated among astrologers.",
    care: "Treat it as a modern talking point, not a classical verdict. Never pay for fear-based rituals; free remedies come first.",
  },
  {
    slug: "adhi-yoga", name: "Adhi Yoga",
    formation: "Mercury, Jupiter and Venus in the 6th, 7th or 8th from the Moon.",
    essence: "The natural benefics gathered opposite the Moon: leadership, comfort and long life.",
    classical: [
      { text: "Brihat Parashara Hora Shastra", topic: "Yogas formed with reference to the Moon",
        wording: "When benefics occupy the 6th, 7th and 8th from the Moon, the native becomes a commander, minister or ruler according to the strength of the planets." },
      { text: "Phaladeepika", topic: "Chapter on various yogas",
        wording: "Adhi yoga makes one courteous, trustworthy, wealthy and victorious over enemies, healthy and long-lived." },
    ],
    cancellations: ["Benefics that are weak, combust or afflicted reduce the result, and many read the yoga by degree rather than all-or-nothing."],
    modern: "Our check requires all three benefics in those houses; some authors accept two.",
    care: "A potential, scaled by the strength of the planets involved.",
  },
];

export const yogaBySlug = (slug: string) => YOGA_DETAILS.find((y) => y.slug === slug);
