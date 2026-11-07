// Deterministic rule library for the natal report. Every sentence is a plain outcome.
// Source names are attached only where a rule is in the classical texts, and they are
// shown in the Advanced tier only. Chapter numbers are intentionally left null until a
// qualified astrologer has verified them against the printed texts.
import type { PlanetId } from "@/lib/astro/constants";

export interface Rule { text: string; source?: string; chapter: null }

/** Planet seated in house 1..12 (index 0 = house 1). */
export const PLANET_IN_HOUSE: Record<string, string[]> = {
  Su: [
    "You carry natural authority and a proud, self-reliant presence; vitality is good but ego needs watching.",
    "Income and family matter strongly to you; speech is confident, and wealth grows through status and authority.",
    "You are brave and self-driven, with success through your own effort, and an edge over competitors.",
    "Your inner peace depends on respect at home; property or a government link may feature, and early comfort can be uneven.",
    "You are intelligent and creative, with strong views; children and learning bring pride, and leadership comes naturally.",
    "You overcome rivals and obstacles; service, health work or administration suits you, and enemies fade over time.",
    "Partnerships bring prestige but ego clashes; a partner with a strong character is likely, and marriage may come a little later.",
    "Life takes sudden turns and you are drawn to research; vitality needs care, and an inheritance or shared funds may feature.",
    "You respect tradition and your father or mentors; fortune comes through principles, teaching and long journeys.",
    "One of the finest placements for career: authority, public standing and recognition arrive through your own work.",
    "Steady gains and an influential circle; ambitions are fulfilled, particularly through authority figures.",
    "Expenses run high and you may live or work away from home; a quiet, spiritual side grows, and recognition comes late.",
  ],
  Mo: [
    "You are sensitive, adaptable and popular; moods shape your days, and you are easily read by others.",
    "Family and food matter; speech is gentle, and wealth fluctuates but is helped by public dealings and women of the family.",
    "You are imaginative and communicative, with close ties to siblings, and your courage depends on your mood.",
    "A very happy placement for home, mother and inner peace; a comfortable house and vehicle are likely.",
    "A creative, caring mind with warm feelings for children; learning is easy and romance runs deep.",
    "Worry and digestion need attention; service and care work suit you, and emotional resilience grows through challenges.",
    "A caring, attractive partner is likely, and you do well in public-facing partnerships; emotional ties shape marriage.",
    "Your emotions run deep and moods swing; sudden life changes and an interest in the hidden or occult are likely.",
    "You are devout, kind and fortunate in advisors; travel and learning feed the heart.",
    "Your career involves the public, care or nourishment, and your reputation rises and falls with the mood of the times.",
    "Gains come through many people and friends; wishes are fulfilled, and women help your income.",
    "You need solitude and are drawn to foreign places; sleep and expenses need care, and spiritual peace grows.",
  ],
  Ma: [
    "You are energetic, courageous and quick to act; a strong body, but temper and accidents need care.",
    "Speech is blunt and money is earned by effort; family disagreements are possible, and savings need discipline.",
    "A strong placement for courage and enterprise; you win by effort, and siblings are an important theme.",
    "Property and land are likely, but home can be restless; keep calm at home and guard against arguments.",
    "You are bold and competitive, good at sport or strategy; children need patient handling, and impulsive romance is possible.",
    "A very good placement: you defeat rivals and debts, and have strong stamina and success in contests.",
    "A strong-willed partner and a passionate marriage; patience is needed to avoid conflict (see the Manglik note).",
    "Sudden events, surgeries or accidents may need care; you have deep research ability and endurance.",
    "You act on your beliefs and are bold in pursuing goals; your relationship with your father may need patience.",
    "A strong placement for career: engineering, defence, sport, surgery or property; you rise through bold action.",
    "Strong gains through effort and drive; ambitious friends and fulfilled goals follow persistence.",
    "Energy is spent abroad or in hidden effort; expenses and conflicts need control, and sleep is restless.",
  ],
  Me: [
    "You are quick, witty and curious, with a youthful look and a talent for learning and speaking.",
    "Your speech is skilled and money comes through communication, trade or writing; family is talkative.",
    "A strong writer, trader or communicator; skills, siblings and short travels feature, and you learn by doing.",
    "Education is valued at home; a studious, calm mind and a well-furnished house are likely.",
    "A sharp, analytical mind, a gift for study and a playful side; children are intelligent.",
    "Analytical skills help you in service, accounts, health or law; digestion and nerves need care.",
    "A clever, youthful partner is likely, and you do well in business partnerships and negotiations.",
    "You have a research mind and interest in hidden knowledge; money may come through investment or inheritance.",
    "You are learned and drawn to philosophy and teaching; short and long travels both benefit you.",
    "Career in business, communication, writing, accounts or technology brings good standing.",
    "Strong gains through trade, networks and clever ideas; friends are intelligent.",
    "You think deeply and may work abroad or behind the scenes; sleep and nerves need rest.",
  ],
  Ju: [
    "You are wise, optimistic and respected; good health and good fortune support your path.",
    "Wealth and family are blessed; speech is wise, and savings build steadily.",
    "You are principled in your efforts, with supportive siblings; courage is gentle, and advice-giving suits you.",
    "A happy home, good education, comfort and property; inner contentment is strong.",
    "An excellent placement for children, learning and wise judgement; creativity and good fortune follow.",
    "You overcome enemies and debts slowly; health needs routine, and service work earns merit.",
    "A wise, supportive partner and a stable marriage; partnerships bring growth and good name.",
    "A long life with depth; research, inheritance and spiritual insight, with sudden difficulties softened.",
    "A highly fortunate placement: dharma, teachers, higher learning and good luck on journeys.",
    "Career brings status through teaching, advice, law, finance or administration, with an ethical reputation.",
    "Plentiful gains and a generous network; wishes are fulfilled through wise connections.",
    "Charity, spiritual life and foreign links are favoured; expenses are on good causes, and peace comes through retreat.",
  ],
  Ve: [
    "You are charming, attractive and sociable, with a love of beauty, comfort and harmony.",
    "Wealth, a pleasant voice and family comforts; income may come through art, beauty or luxury.",
    "Artistic talent and a gentle courage; siblings are affectionate, and communication is charming.",
    "A very comfortable home, vehicles and domestic happiness; mother and property are supportive.",
    "Romance, creativity and joy through children; talent in the arts and entertainment.",
    "Health and relationships in daily life need balance; service and healing suit you, and rivals are handled with grace.",
    "A beautiful and affectionate partner, and a harmonious marriage; strong gains through partnerships.",
    "Hidden pleasures, sudden gains or inheritance; intimacy is deep, and finances through a partner may feature.",
    "Fortune through the arts, travel and refined teachers; a gentle, devotional faith.",
    "Career in art, design, hospitality, fashion or finance; a pleasant public image.",
    "Strong income and a wide, pleasant circle; desires are fulfilled and comforts increase.",
    "Comforts, pleasures and foreign stays; good sleep and a private, romantic life, with spending on luxury.",
  ],
  Sa: [
    "You are serious, disciplined and mature beyond your years; a slow start, but real success through persistence.",
    "Wealth builds slowly and surely; speech is measured, and family responsibilities are heavy early on.",
    "Hard-working, patient and enduring; you succeed through steady effort, and siblings may be few or distant.",
    "Home life needs patience, and comfort comes late; property is gained through hard work.",
    "A serious mind with delayed or few children; learning is deep and disciplined, and romance comes late.",
    "A very good placement: you outlast enemies and illness, and win through discipline and service.",
    "A mature, loyal partner and a delayed marriage; the bond strengthens with time.",
    "A long life and deep endurance; obstacles in the early years give way to wisdom and research ability.",
    "Faith is tested and then deepened; fortune comes late, and travel and teachers are sober.",
    "Career grows slowly and surely into authority; hard work earns lasting status, often in later life.",
    "A strong placement for gains: income rises steadily with age, and loyal, older friends help.",
    "Expenses are controlled but heavy; solitude, foreign work or service institutions feature, with a spiritual turn.",
  ],
  Ra: [
    "You are ambitious, unconventional and magnetic; identity is shaped by bold reinvention.",
    "Unusual sources of income and sharp speech; family life is unconventional, and savings need honest handling.",
    "Bold, tireless and clever in effort; you win through unconventional methods and media or technology.",
    "Restless mind and an unsettled early home; you may live away from your birthplace.",
    "A cleverly original mind; children and romance bring unusual turns, and speculation needs caution.",
    "You defeat rivals through cleverness; health needs a routine, and work in foreign or technical settings suits you.",
    "An unconventional partner or partnership with foreign links; honesty in the bond matters.",
    "Sudden changes, research and interest in the hidden; handle shared money carefully.",
    "Unconventional beliefs and teachers; foreign travel and a questioning approach to tradition.",
    "A strong placement for ambition: career in technology, politics, media or foreign firms, with sudden rise.",
    "Large gains and a wide network; ambitions are met through unconventional means.",
    "Foreign settlement, secret efforts and heavy spending; sleep and inner peace benefit from meditation.",
  ],
  Ke: [
    "You are detached, intuitive and private; identity is shaped by an inner search.",
    "Speech is minimal or blunt; family ties are unusual, and wealth needs mindful handling.",
    "You are brave in a quiet way, self-reliant with intuition; relations with siblings are detached.",
    "Inner peace comes through detachment; home life is simple or unsettled, and spiritual practice helps.",
    "Strong intuition and a spiritual or technical mind; children may come with delay or distance.",
    "You overcome enemies with ease, and have good healing ability; unusual health issues are possible.",
    "A detached or spiritual partner; the bond needs clear communication and shared purpose.",
    "Strong intuition and interest in the occult and research; sudden turns lead to deep insight.",
    "A spiritual, unconventional faith; teachers and pilgrimage hold deep meaning.",
    "Career in research, healing, technology or spiritual fields; you work without need for applause.",
    "Gains come quietly and unexpectedly; friends are few but loyal.",
    "A strongly spiritual placement: liberation-minded, private, comfortable in solitude and distant places.",
  ],
};

export const PLANET_NATURE: Record<string, string> = {
  Su: "Soul, vitality, authority and the father.", Mo: "Mind, emotions, mother and public connection.",
  Ma: "Courage, energy, property and drive.", Me: "Intellect, speech, trade and learning.",
  Ju: "Wisdom, children, fortune and teachers.", Ve: "Love, comfort, art and partnership.",
  Sa: "Discipline, work, delay and endurance.", Ra: "Ambition, foreign lands and sudden turns.",
  Ke: "Detachment, intuition and spiritual release.",
};
export const PLANET_AREA: Record<string, string> = {
  Su: "Your vitality and sense of authority", Mo: "Your mind and emotions", Ma: "Your energy and courage",
  Me: "Your thinking and speech", Ju: "Your wisdom and good fortune", Ve: "Your love life and comforts",
  Sa: "Your discipline and sense of duty", Ra: "Your ambitions and appetite for change", Ke: "Your intuition and detachment",
};
export const SIGN_TRAIT = [
  "bold, direct and quick to act", "steady, practical and comfort-loving", "curious, versatile and talkative", "caring, protective and moody",
  "proud, generous and commanding", "careful, analytical and service-minded", "balanced, diplomatic and fair", "intense, private and determined",
  "optimistic, free-spirited and principled", "disciplined, ambitious and patient", "independent, inventive and humane", "gentle, imaginative and giving",
];
export const SIGN_ELEMENT = ["Fire", "Earth", "Air", "Water", "Fire", "Earth", "Air", "Water", "Fire", "Earth", "Air", "Water"];

export const DIGNITY_LINE: Record<string, string> = {
  Exalted: "It is exalted, which strengthens these results and lets them come with ease.",
  "Own sign": "It is in its own sign, which gives steady, reliable results.",
  Moolatrikona: "It is in its Moolatrikona sign, which gives strong, dependable results.",
  Debilitated: "It is debilitated, so results come after patience, and extra effort pays off.",
};

export const MD_NATURE: Record<string, string> = {
  Su: "A period of rising responsibility, visibility and self-reliance. Dealings with authority, the father and government are in focus.",
  Mo: "A period of emotional growth, home and public connection. Mind, mother and family comfort are in focus, and moods matter.",
  Ma: "A period of action, drive and decision. Property, courage and rivalry are in focus, and calm handling of temper pays.",
  Me: "A period of learning, trade and communication. Skills, contracts and travel are in focus, and quick thinking is rewarded.",
  Ju: "A period of growth, guidance and good fortune. Learning, children, advisors and savings are in focus.",
  Ve: "A period of relationships, comfort and creativity. Love, home, vehicles and the arts are in focus, and enjoyment is high.",
  Sa: "A period of hard work, discipline and lasting results. Duty, delay and patience are in focus, and steady effort is rewarded in the end.",
  Ra: "A period of ambition, foreign links and sudden change. New fields, technology and unusual opportunities are in focus.",
  Ke: "A period of detachment, inner search and release. Spiritual practice, research and letting go are in focus.",
};
export const REL_LINE = {
  friend: "The two planets are friendly, so this sub-period runs smoothly and supports the main period.",
  neutral: "The two planets are neutral, so this sub-period brings mixed, ordinary results.",
  enemy: "The two planets are unfriendly, so this sub-period asks for patience and care.",
};

/** Yoga outcome text by name. `source` is a text name only, shown in Advanced. */
export const YOGA_RULES: { match: string; text: string; source?: string }[] = [
  { match: "Gaja Kesari", text: "A reputation for wisdom and good name; help arrives when needed, and standing in society grows.", source: "Phaladeepika; Brihat Parashara Hora Shastra" },
  { match: "Budha-Aditya", text: "Sharp intellect, skill with words and a good name through learning or administration.", source: "Phaladeepika" },
  { match: "Chandra-Mangala", text: "Enterprise and earning drive; money through business or property, with some emotional restlessness." },
  { match: "Kemadruma", text: "Periods of loneliness or financial worry are possible, and building steady support around you protects against it.", source: "Brihat Parashara Hora Shastra; Phaladeepika" },
  { match: "Raja Yoga", text: "Rise in position and recognition, especially in the periods of the planets involved.", source: "Brihat Parashara Hora Shastra" },
  { match: "Dhana", text: "Good potential for wealth, with income and savings building up during the related periods.", source: "Brihat Parashara Hora Shastra" },
  { match: "Lakshmi", text: "Comfort, prosperity and a refined life, with good character and fortune.", source: "Brihat Parashara Hora Shastra" },
  { match: "Saraswati", text: "Learning, arts and eloquence; recognition through knowledge and creative skill.", source: "Phaladeepika" },
  { match: "Neecha Bhanga", text: "A weakness that turns into strength: early struggle followed by a notable rise.", source: "Phaladeepika" },
  { match: "Adhi", text: "Leadership, comfort and a supportive circle; a rise to a position of trust.", source: "Phaladeepika" },
  { match: "Sunapha", text: "Self-earned wealth and a good reputation through your own effort.", source: "Brihat Parashara Hora Shastra; Phaladeepika" },
  { match: "Anapha", text: "A pleasant personality, good health and comforts in life.", source: "Brihat Parashara Hora Shastra; Phaladeepika" },
  { match: "Durudhara", text: "Support on both sides: comfort, generosity and steady means.", source: "Brihat Parashara Hora Shastra; Phaladeepika" },
  { match: "Shakata", text: "Ups and downs in fortune, with steady recovery once you keep working.", source: "Phaladeepika" },
  { match: "Parivartana", text: "Two areas of life support each other, with results from both houses strengthened.", source: "Brihat Parashara Hora Shastra" },
  { match: "Mahapurusha", text: "A strong, distinguished presence in the area of the planet involved, with standing and lasting success." , source: "Brihat Parashara Hora Shastra; Phaladeepika" },
  { match: "Vipareeta", text: "Difficulty turns into gain: rivals fade and obstacles become stepping stones." },
  { match: "Amala", text: "A clean reputation and lasting honour through good conduct." },
  { match: "Angaraka", text: "Bold energy that can become temper; best used in disciplined action." },
  { match: "Daridra", text: "Money needs careful handling during the related periods; steady habits help." },
  { match: "Guru-Chandala", text: "Unconventional beliefs; choose teachers carefully." },
  { match: "Grahana", text: "Mind and vitality ask for steady routines and rest during stress." },
  { match: "Kahala", text: "Courage and stubborn strength; success through determined effort." },
  { match: "Parvata", text: "Fortune and good name, with a generous nature." },
  { match: "Yogakaraka", text: "One planet carries double duty for success, and its periods bring the best results." },
  { match: "Kartari", text: "The first house is hemmed in by planets on both sides; the effect depends on whether they are helpful or harsh." },
];
const CAT_TEXT: Record<string, string> = {
  Lunar: "Shapes the mind and emotional life.", Solar: "Shapes vitality and standing.", Mahapurusha: "Brings a strong, distinguished presence.",
};
export function yogaRule(name: string, category: string): { text: string; source?: string } {
  const r = YOGA_RULES.find((y) => name.includes(y.match));
  return r ?? { text: CAT_TEXT[category] ?? "A supporting combination whose effect shows during the periods of the planets involved." };
}

/** Life areas used by the Advanced chapters. */
export interface LifeArea { id: string; title: string; houses: number[]; karakas: PlanetId[]; guidance: string[] }
export const LIFE_AREAS: LifeArea[] = [
  { id: "education", title: "Education and learning", houses: [4, 5, 9, 2], karakas: ["Me", "Ju"], guidance: ["Study in fixed daily blocks, as the mind retains best through routine.", "Choose a teacher or mentor you trust rather than many sources.", "Revise before sleep, and keep Wednesdays and Thursdays for new subjects."] },
  { id: "career", title: "Career and profession", houses: [10, 6, 2, 11], karakas: ["Su", "Sa", "Me"], guidance: ["Build skill first; position follows the periods of the 10th lord.", "Change roles in the favourable windows listed rather than in the low ones.", "Keep savings ready during Saturn-linked periods, as results are slower but lasting."] },
  { id: "finance", title: "Finance and wealth", houses: [2, 11, 9, 5], karakas: ["Ju", "Ve"], guidance: ["Save a fixed share first, then spend; steady habits beat bursts.", "Keep big commitments for periods of the 2nd and 11th lords.", "Avoid speculation during the weaker periods flagged below."] },
  { id: "marriage", title: "Marriage and partnership", houses: [7, 2, 8, 11], karakas: ["Ve", "Ju"], guidance: ["Communicate early and clearly; patience matters more than speed.", "Choose the favourable windows below for key decisions.", "Respect differences in temperament; the chart favours bonds built over time."] },
  { id: "children", title: "Children and creativity", houses: [5, 9, 2, 11], karakas: ["Ju"], guidance: ["Healthy routines and calm planning support this area.", "Creative work flourishes when given regular time.", "Guidance from elders or mentors helps in the periods flagged below."] },
  { id: "health", title: "Health and wellbeing", houses: [1, 6, 8, 12], karakas: ["Su", "Mo", "Ma"], guidance: ["Keep regular sleep, meals and movement; routines matter most.", "Take routine check-ups, especially in the weaker windows below.", "This is guidance for care, never a diagnosis; consult a doctor for any concern."] },
  { id: "foreign", title: "Foreign travel and settlement", houses: [12, 9, 3, 4], karakas: ["Ra", "Sa"], guidance: ["Plan documents and savings ahead of the favourable windows.", "Short trips often come before a longer stay.", "Keep family communication strong when living away."] },
  { id: "spiritual", title: "Spirituality and inner life", houses: [9, 12, 5, 8], karakas: ["Ju", "Ke"], guidance: ["A short daily practice of the same kind beats rare long ones.", "Time in nature or quiet suits the chart.", "Seek a teacher in the favourable windows below."] },
];
