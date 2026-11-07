import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * Lightweight UI-chrome localisation. English is the source of truth; other
 * languages are drafts that need native-speaker review before launch. Page
 * content is machine-translated at runtime by lib/pageTranslate.
 */
export const LANGS = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "bn", label: "Bengali", native: "বাংলা" },
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી" },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
] as const;
export type Lang = (typeof LANGS)[number]["code"];

const en = {
  "nav.vedic": "Vedic", "nav.western": "Western", "nav.chinese": "Chinese", "nav.numerology": "Numerology",
  "nav.vastu": "Vastu", "nav.tarot": "Tarot", "nav.panchang": "Panchang", "nav.famous": "Famous Charts",
  "nav.allRealms": "All realms", "nav.myCharts": "My charts", "nav.freeKundli": "Free Kundli", "nav.legal": "Legal & Trust",
  "nav.search": "Search", "nav.menu": "Open menu", "lang.label": "Language", "lang.note": "Pages are machine-translated (AI) and cached; calculations are unchanged. On legal pages the English text prevails.",
  "hero.title1": "Written in the Stars.", "hero.title2": "Read with Wisdom.",
  "hero.sub": "Free charts across Vedic, KP, Western, Chinese and more — calculated precisely, explained with care.",
  "hero.formTitle": "Get your free Kundli", "today.title": "Today for you",
  "form.name": "Name", "form.optional": "(optional)", "form.namePh": "Your name", "form.date": "Date of birth",
  "form.time": "Time of birth", "form.hr24": "(24 hr)", "form.place": "Place of birth", "form.unknownTime": "I don't know my time",
  "form.advanced": "Exact coordinates & time zone", "form.submit": "Reveal my chart",
  "form.consent": "I understand readings are for reflection and education, not professional advice, and I agree to the Terms and Privacy notice. Birth data stays in this browser.",
  "place.search": "Search place of birth", "place.searchPh": "City, state, country — e.g. Bhiwani, Haryana",
  "place.results": "Results", "place.popular": "Popular cities", "place.none": "No matching place. Try fewer words or use Browse.",
  "place.country": "Country", "place.state": "State / region", "place.chooseState": "Choose a state…", "place.filterCity": "Filter cities",
  "place.placeholder": "Choose your birth place", "place.modeSearch": "Search", "place.modeBrowse": "Browse", "place.attrib": "Place data:",
  "help.open": "Help & astrologer chat", "help.title": "How can we help?", "help.chat": "Chat with an astrologer",
  "help.chatSub": "Free AI session or request a human astrologer", "help.kundli": "Make a free Kundli", "help.remedies": "Free remedies",
  "help.legal": "Grievance & support", "help.note": "Guidance for reflection only — not medical, legal or financial advice.",
};
export type TKey = keyof typeof en;
type Dict = Partial<Record<TKey, string>>;

const hi: Dict = {
  "nav.vedic": "वैदिक", "nav.western": "पाश्चात्य", "nav.chinese": "चीनी", "nav.numerology": "अंक ज्योतिष", "nav.vastu": "वास्तु",
  "nav.tarot": "टैरो", "nav.panchang": "पंचांग", "nav.famous": "प्रसिद्ध कुंडलियाँ", "nav.allRealms": "सभी विधाएँ", "nav.myCharts": "मेरी कुंडलियाँ",
  "nav.freeKundli": "मुफ़्त कुंडली", "nav.legal": "कानूनी व भरोसा", "nav.search": "खोजें", "nav.menu": "मेनू खोलें", "lang.label": "भाषा",
  "lang.note": "पृष्ठ मशीन (AI) से अनूदित हैं; गणनाएँ नहीं बदलतीं। कानूनी पृष्ठों पर अंग्रेज़ी पाठ मान्य है।",
  "hero.title1": "सितारों में लिखा।", "hero.title2": "विवेक से पढ़ा।",
  "hero.sub": "वैदिक, केपी, पाश्चात्य, चीनी और अन्य पद्धतियों की मुफ़्त कुंडलियाँ — सटीक गणना, सावधानी से व्याख्या।",
  "hero.formTitle": "अपनी मुफ़्त कुंडली पाएँ", "today.title": "आज आपके लिए",
  "form.name": "नाम", "form.optional": "(वैकल्पिक)", "form.namePh": "आपका नाम", "form.date": "जन्म तिथि", "form.time": "जन्म समय",
  "form.hr24": "(24 घंटे)", "form.place": "जन्म स्थान", "form.unknownTime": "मुझे जन्म समय नहीं पता", "form.advanced": "सटीक निर्देशांक और समय क्षेत्र",
  "form.submit": "मेरी कुंडली दिखाएँ",
  "form.consent": "मैं समझता/समझती हूँ कि फलादेश चिंतन और शिक्षा के लिए है, पेशेवर सलाह नहीं, और मैं नियमों व गोपनीयता सूचना से सहमत हूँ। जन्म विवरण इसी ब्राउज़र में रहता है।",
  "place.search": "जन्म स्थान खोजें", "place.searchPh": "शहर, राज्य, देश — जैसे भिवानी, हरियाणा", "place.results": "परिणाम",
  "place.popular": "लोकप्रिय शहर", "place.none": "कोई स्थान नहीं मिला। कम शब्द आज़माएँ या ब्राउज़ करें।", "place.country": "देश",
  "place.state": "राज्य / क्षेत्र", "place.chooseState": "राज्य चुनें…", "place.filterCity": "शहर छाँटें", "place.placeholder": "अपना जन्म स्थान चुनें",
  "place.modeSearch": "खोजें", "place.modeBrowse": "सूची से चुनें", "place.attrib": "स्थान डेटा:",
  "help.open": "सहायता व ज्योतिषी चैट", "help.title": "हम कैसे मदद करें?", "help.chat": "ज्योतिषी से बात करें",
  "help.chatSub": "मुफ़्त AI सत्र या मानव ज्योतिषी का अनुरोध", "help.kundli": "मुफ़्त कुंडली बनाएँ", "help.remedies": "मुफ़्त उपाय",
  "help.legal": "शिकायत व सहायता", "help.note": "केवल चिंतन हेतु मार्गदर्शन — चिकित्सा, कानूनी या वित्तीय सलाह नहीं।",
};

const bn: Dict = {
  "nav.vedic": "বৈদিক", "nav.western": "পাশ্চাত্য", "nav.chinese": "চীনা", "nav.numerology": "সংখ্যাতত্ত্ব", "nav.vastu": "বাস্তু",
  "nav.tarot": "ট্যারো", "nav.panchang": "পঞ্জিকা", "nav.famous": "বিখ্যাত কোষ্ঠী", "nav.allRealms": "সব শাখা", "nav.myCharts": "আমার কোষ্ঠী",
  "nav.freeKundli": "বিনামূল্যে কোষ্ঠী", "nav.legal": "আইন ও আস্থা", "nav.search": "খুঁজুন", "nav.menu": "মেনু খুলুন", "lang.label": "ভাষা",
  "lang.note": "পৃষ্ঠাগুলি মেশিন (AI) দ্বারা অনূদিত; গণনা অপরিবর্তিত। আইনি পাতায় ইংরেজি পাঠ প্রযোজ্য।",
  "hero.title1": "নক্ষত্রে লেখা।", "hero.title2": "প্রজ্ঞায় পড়া।",
  "hero.sub": "বৈদিক, কেপি, পাশ্চাত্য, চীনা ও আরও পদ্ধতির বিনামূল্যে কোষ্ঠী — নির্ভুল গণনা, যত্নশীল ব্যাখ্যা।",
  "hero.formTitle": "আপনার বিনামূল্যে কোষ্ঠী নিন", "today.title": "আজ আপনার জন্য",
  "form.name": "নাম", "form.optional": "(ঐচ্ছিক)", "form.namePh": "আপনার নাম", "form.date": "জন্ম তারিখ", "form.time": "জন্ম সময়",
  "form.hr24": "(২৪ ঘণ্টা)", "form.place": "জন্মস্থান", "form.unknownTime": "আমি জন্ম সময় জানি না", "form.advanced": "সঠিক স্থানাঙ্ক ও সময় অঞ্চল",
  "form.submit": "আমার কোষ্ঠী দেখান",
  "form.consent": "আমি বুঝি যে পাঠ চিন্তা ও শিক্ষার জন্য, পেশাদার পরামর্শ নয়, এবং আমি শর্তাবলি ও গোপনীয়তা নীতিতে সম্মত। জন্মতথ্য এই ব্রাউজারেই থাকে।",
  "place.search": "জন্মস্থান খুঁজুন", "place.searchPh": "শহর, রাজ্য, দেশ — যেমন ভিওয়ানি, হরিয়ানা", "place.results": "ফলাফল",
  "place.popular": "জনপ্রিয় শহর", "place.none": "কোনো স্থান মেলেনি। কম শব্দে চেষ্টা করুন বা তালিকা দেখুন।", "place.country": "দেশ",
  "place.state": "রাজ্য / অঞ্চল", "place.chooseState": "রাজ্য বাছুন…", "place.filterCity": "শহর ছাঁকুন", "place.placeholder": "জন্মস্থান বাছুন",
  "place.modeSearch": "খুঁজুন", "place.modeBrowse": "তালিকা", "place.attrib": "স্থানের তথ্য:",
  "help.open": "সাহায্য ও জ্যোতিষী চ্যাট", "help.title": "কীভাবে সাহায্য করতে পারি?", "help.chat": "জ্যোতিষীর সঙ্গে চ্যাট",
  "help.chatSub": "বিনামূল্যে AI সেশন বা মানব জ্যোতিষীর অনুরোধ", "help.kundli": "বিনামূল্যে কোষ্ঠী তৈরি", "help.remedies": "বিনামূল্যে প্রতিকার",
  "help.legal": "অভিযোগ ও সহায়তা", "help.note": "শুধু চিন্তার জন্য নির্দেশনা — চিকিৎসা, আইনি বা আর্থিক পরামর্শ নয়।",
};

const mr: Dict = {
  "nav.vedic": "वैदिक", "nav.western": "पाश्चात्त्य", "nav.chinese": "चिनी", "nav.numerology": "अंकशास्त्र", "nav.vastu": "वास्तू",
  "nav.tarot": "टॅरो", "nav.panchang": "पंचांग", "nav.famous": "प्रसिद्ध कुंडल्या", "nav.allRealms": "सर्व शाखा", "nav.myCharts": "माझ्या कुंडल्या",
  "nav.freeKundli": "मोफत कुंडली", "nav.legal": "कायदेशीर व विश्वास", "nav.search": "शोधा", "nav.menu": "मेनू उघडा", "lang.label": "भाषा",
  "lang.note": "पाने यंत्राद्वारे (AI) अनुवादित आहेत; गणना बदलत नाही. कायदेशीर पानांवर इंग्रजी मजकूर ग्राह्य.",
  "hero.title1": "ताऱ्यांत लिहिलेले.", "hero.title2": "विवेकाने वाचलेले.",
  "hero.sub": "वैदिक, केपी, पाश्चात्त्य, चिनी आणि इतर पद्धतींच्या मोफत कुंडल्या — अचूक गणना, काळजीपूर्वक स्पष्टीकरण.",
  "hero.formTitle": "तुमची मोफत कुंडली मिळवा", "today.title": "आज तुमच्यासाठी",
  "form.name": "नाव", "form.optional": "(ऐच्छिक)", "form.namePh": "तुमचे नाव", "form.date": "जन्मतारीख", "form.time": "जन्मवेळ",
  "form.hr24": "(२४ तास)", "form.place": "जन्मस्थान", "form.unknownTime": "मला जन्मवेळ माहीत नाही", "form.advanced": "अचूक निर्देशांक व वेळ क्षेत्र",
  "form.submit": "माझी कुंडली दाखवा",
  "form.consent": "भविष्यकथन चिंतन व शिक्षणासाठी आहे, व्यावसायिक सल्ला नाही, हे मला समजते आणि मी अटी व गोपनीयता सूचनेला संमती देतो/देते. जन्मतपशील याच ब्राउझरमध्ये राहतात.",
  "place.search": "जन्मस्थान शोधा", "place.searchPh": "शहर, राज्य, देश — उदा. भिवानी, हरियाणा", "place.results": "निकाल",
  "place.popular": "लोकप्रिय शहरे", "place.none": "स्थान सापडले नाही. कमी शब्द वापरा किंवा यादी पाहा.", "place.country": "देश",
  "place.state": "राज्य / प्रदेश", "place.chooseState": "राज्य निवडा…", "place.filterCity": "शहरे गाळा", "place.placeholder": "जन्मस्थान निवडा",
  "place.modeSearch": "शोधा", "place.modeBrowse": "यादी", "place.attrib": "स्थान माहिती:",
  "help.open": "मदत व ज्योतिषी चॅट", "help.title": "आम्ही कशी मदत करू?", "help.chat": "ज्योतिषींशी चॅट करा",
  "help.chatSub": "मोफत AI सत्र किंवा मानवी ज्योतिषीची विनंती", "help.kundli": "मोफत कुंडली बनवा", "help.remedies": "मोफत उपाय",
  "help.legal": "तक्रार व मदत", "help.note": "केवळ चिंतनासाठी मार्गदर्शन — वैद्यकीय, कायदेशीर किंवा आर्थिक सल्ला नाही.",
};

const gu: Dict = {
  "nav.vedic": "વૈદિક", "nav.western": "પાશ્ચાત્ય", "nav.chinese": "ચીની", "nav.numerology": "અંકશાસ્ત્ર", "nav.vastu": "વાસ્તુ",
  "nav.tarot": "ટેરો", "nav.panchang": "પંચાંગ", "nav.famous": "પ્રખ્યાત કુંડળીઓ", "nav.allRealms": "બધી શાખાઓ", "nav.myCharts": "મારી કુંડળીઓ",
  "nav.freeKundli": "મફત કુંડળી", "nav.legal": "કાનૂની અને વિશ્વાસ", "nav.search": "શોધો", "nav.menu": "મેનુ ખોલો", "lang.label": "ભાષા",
  "lang.note": "પાનાં મશીન (AI) દ્વારા અનુવાદિત છે; ગણતરી બદલાતી નથી. કાનૂની પાનાં પર અંગ્રેજી લખાણ માન્ય છે.",
  "hero.title1": "તારાઓમાં લખાયેલું.", "hero.title2": "વિવેકથી વંચાયેલું.",
  "hero.sub": "વૈદિક, કેપી, પાશ્ચાત્ય, ચીની અને વધુ પદ્ધતિની મફત કુંડળીઓ — ચોક્કસ ગણતરી, કાળજીપૂર્વક સમજૂતી.",
  "hero.formTitle": "તમારી મફત કુંડળી મેળવો", "today.title": "આજે તમારા માટે",
  "form.name": "નામ", "form.optional": "(વૈકલ્પિક)", "form.namePh": "તમારું નામ", "form.date": "જન્મ તારીખ", "form.time": "જન્મ સમય",
  "form.hr24": "(૨૪ કલાક)", "form.place": "જન્મ સ્થળ", "form.unknownTime": "મને જન્મ સમય ખબર નથી", "form.advanced": "ચોક્કસ અક્ષાંશ-રેખાંશ અને સમય ક્ષેત્ર",
  "form.submit": "મારી કુંડળી બતાવો",
  "form.consent": "હું સમજું છું કે ફળકથન ચિંતન અને શિક્ષણ માટે છે, વ્યાવસાયિક સલાહ નહીં, અને હું શરતો તથા ગોપનીયતા સૂચના સાથે સંમત છું. જન્મ વિગતો આ જ બ્રાઉઝરમાં રહે છે.",
  "place.search": "જન્મ સ્થળ શોધો", "place.searchPh": "શહેર, રાજ્ય, દેશ — દા.ત. ભિવાની, હરિયાણા", "place.results": "પરિણામો",
  "place.popular": "લોકપ્રિય શહેરો", "place.none": "કોઈ સ્થળ મળ્યું નહીં. ઓછા શબ્દો અજમાવો અથવા યાદી જુઓ.", "place.country": "દેશ",
  "place.state": "રાજ્ય / પ્રદેશ", "place.chooseState": "રાજ્ય પસંદ કરો…", "place.filterCity": "શહેર ગાળો", "place.placeholder": "જન્મ સ્થળ પસંદ કરો",
  "place.modeSearch": "શોધો", "place.modeBrowse": "યાદી", "place.attrib": "સ્થળ માહિતી:",
  "help.open": "મદદ અને જ્યોતિષી ચેટ", "help.title": "અમે કેવી રીતે મદદ કરીએ?", "help.chat": "જ્યોતિષી સાથે ચેટ",
  "help.chatSub": "મફત AI સત્ર અથવા માનવ જ્યોતિષીની વિનંતી", "help.kundli": "મફત કુંડળી બનાવો", "help.remedies": "મફત ઉપાયો",
  "help.legal": "ફરિયાદ અને સહાય", "help.note": "માત્ર ચિંતન માટે માર્ગદર્શન — તબીબી, કાનૂની કે નાણાકીય સલાહ નહીં.",
};

const pa: Dict = {
  "nav.vedic": "ਵੈਦਿਕ", "nav.western": "ਪੱਛਮੀ", "nav.chinese": "ਚੀਨੀ", "nav.numerology": "ਅੰਕ ਵਿਗਿਆਨ", "nav.vastu": "ਵਾਸਤੂ",
  "nav.tarot": "ਟੈਰੋ", "nav.panchang": "ਪੰਚਾਂਗ", "nav.famous": "ਪ੍ਰਸਿੱਧ ਕੁੰਡਲੀਆਂ", "nav.allRealms": "ਸਾਰੀਆਂ ਸ਼ਾਖਾਵਾਂ", "nav.myCharts": "ਮੇਰੀਆਂ ਕੁੰਡਲੀਆਂ",
  "nav.freeKundli": "ਮੁਫ਼ਤ ਕੁੰਡਲੀ", "nav.legal": "ਕਾਨੂੰਨੀ ਤੇ ਭਰੋਸਾ", "nav.search": "ਖੋਜੋ", "nav.menu": "ਮੀਨੂ ਖੋਲ੍ਹੋ", "lang.label": "ਭਾਸ਼ਾ",
  "lang.note": "ਪੰਨੇ ਮਸ਼ੀਨ (AI) ਰਾਹੀਂ ਅਨੁਵਾਦਿਤ ਹਨ; ਗਣਨਾ ਨਹੀਂ ਬਦਲਦੀ। ਕਾਨੂੰਨੀ ਪੰਨਿਆਂ ਤੇ ਅੰਗਰੇਜ਼ੀ ਲਿਖਤ ਮੰਨਣਯੋਗ ਹੈ।",
  "hero.title1": "ਤਾਰਿਆਂ ਵਿੱਚ ਲਿਖਿਆ।", "hero.title2": "ਸਿਆਣਪ ਨਾਲ ਪੜ੍ਹਿਆ।",
  "hero.sub": "ਵੈਦਿਕ, ਕੇਪੀ, ਪੱਛਮੀ, ਚੀਨੀ ਅਤੇ ਹੋਰ ਪੱਧਤੀਆਂ ਦੀਆਂ ਮੁਫ਼ਤ ਕੁੰਡਲੀਆਂ — ਸਹੀ ਗਣਨਾ, ਧਿਆਨ ਨਾਲ ਵਿਆਖਿਆ।",
  "hero.formTitle": "ਆਪਣੀ ਮੁਫ਼ਤ ਕੁੰਡਲੀ ਲਵੋ", "today.title": "ਅੱਜ ਤੁਹਾਡੇ ਲਈ",
  "form.name": "ਨਾਮ", "form.optional": "(ਚੋਣਵਾਂ)", "form.namePh": "ਤੁਹਾਡਾ ਨਾਮ", "form.date": "ਜਨਮ ਮਿਤੀ", "form.time": "ਜਨਮ ਸਮਾਂ",
  "form.hr24": "(24 ਘੰਟੇ)", "form.place": "ਜਨਮ ਸਥਾਨ", "form.unknownTime": "ਮੈਨੂੰ ਜਨਮ ਸਮਾਂ ਨਹੀਂ ਪਤਾ", "form.advanced": "ਸਹੀ ਨਿਰਦੇਸ਼ਾਂਕ ਤੇ ਸਮਾਂ ਖੇਤਰ",
  "form.submit": "ਮੇਰੀ ਕੁੰਡਲੀ ਵਿਖਾਓ",
  "form.consent": "ਮੈਂ ਸਮਝਦਾ/ਸਮਝਦੀ ਹਾਂ ਕਿ ਫਲਾਦੇਸ਼ ਚਿੰਤਨ ਤੇ ਸਿੱਖਿਆ ਲਈ ਹੈ, ਪੇਸ਼ੇਵਰ ਸਲਾਹ ਨਹੀਂ, ਅਤੇ ਮੈਂ ਸ਼ਰਤਾਂ ਤੇ ਪਰਦੇਦਾਰੀ ਸੂਚਨਾ ਨਾਲ ਸਹਿਮਤ ਹਾਂ। ਜਨਮ ਵੇਰਵੇ ਇਸੇ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਰਹਿੰਦੇ ਹਨ।",
  "place.search": "ਜਨਮ ਸਥਾਨ ਖੋਜੋ", "place.searchPh": "ਸ਼ਹਿਰ, ਰਾਜ, ਦੇਸ਼ — ਜਿਵੇਂ ਭਿਵਾਨੀ, ਹਰਿਆਣਾ", "place.results": "ਨਤੀਜੇ",
  "place.popular": "ਪ੍ਰਸਿੱਧ ਸ਼ਹਿਰ", "place.none": "ਕੋਈ ਥਾਂ ਨਹੀਂ ਮਿਲੀ। ਘੱਟ ਸ਼ਬਦ ਵਰਤੋ ਜਾਂ ਸੂਚੀ ਵੇਖੋ।", "place.country": "ਦੇਸ਼",
  "place.state": "ਰਾਜ / ਖੇਤਰ", "place.chooseState": "ਰਾਜ ਚੁਣੋ…", "place.filterCity": "ਸ਼ਹਿਰ ਛਾਂਟੋ", "place.placeholder": "ਜਨਮ ਸਥਾਨ ਚੁਣੋ",
  "place.modeSearch": "ਖੋਜੋ", "place.modeBrowse": "ਸੂਚੀ", "place.attrib": "ਥਾਂ ਡਾਟਾ:",
  "help.open": "ਮਦਦ ਤੇ ਜੋਤਸ਼ੀ ਚੈਟ", "help.title": "ਅਸੀਂ ਕਿਵੇਂ ਮਦਦ ਕਰੀਏ?", "help.chat": "ਜੋਤਸ਼ੀ ਨਾਲ ਚੈਟ ਕਰੋ",
  "help.chatSub": "ਮੁਫ਼ਤ AI ਸੈਸ਼ਨ ਜਾਂ ਮਨੁੱਖੀ ਜੋਤਸ਼ੀ ਦੀ ਬੇਨਤੀ", "help.kundli": "ਮੁਫ਼ਤ ਕੁੰਡਲੀ ਬਣਾਓ", "help.remedies": "ਮੁਫ਼ਤ ਉਪਾਅ",
  "help.legal": "ਸ਼ਿਕਾਇਤ ਤੇ ਸਹਾਇਤਾ", "help.note": "ਸਿਰਫ਼ ਚਿੰਤਨ ਲਈ ਮਾਰਗਦਰਸ਼ਨ — ਡਾਕਟਰੀ, ਕਾਨੂੰਨੀ ਜਾਂ ਵਿੱਤੀ ਸਲਾਹ ਨਹੀਂ।",
};

const ta: Dict = {
  "nav.vedic": "வேத ஜோதிடம்", "nav.western": "மேற்கத்திய", "nav.chinese": "சீன", "nav.numerology": "எண் கணிதம்", "nav.vastu": "வாஸ்து",
  "nav.tarot": "டாரோ", "nav.panchang": "பஞ்சாங்கம்", "nav.famous": "பிரபல ஜாதகங்கள்", "nav.allRealms": "அனைத்து பிரிவுகள்", "nav.myCharts": "என் ஜாதகங்கள்",
  "nav.freeKundli": "இலவச ஜாதகம்", "nav.legal": "சட்டம் & நம்பிக்கை", "nav.search": "தேடு", "nav.menu": "மெனுவைத் திற", "lang.label": "மொழி",
  "lang.note": "பக்கங்கள் இயந்திர (AI) மொழிபெயர்ப்பு; கணக்கீடுகள் மாறாது. சட்டப் பக்கங்களில் ஆங்கில உரையே செல்லும்.",
  "hero.title1": "நட்சத்திரங்களில் எழுதப்பட்டது.", "hero.title2": "ஞானத்துடன் வாசிக்கப்பட்டது.",
  "hero.sub": "வேத, கேபி, மேற்கத்திய, சீன மற்றும் பல முறைகளில் இலவச ஜாதகங்கள் — துல்லிய கணிப்பு, கவனமான விளக்கம்.",
  "hero.formTitle": "உங்கள் இலவச ஜாதகம்", "today.title": "இன்று உங்களுக்கு",
  "form.name": "பெயர்", "form.optional": "(விருப்பம்)", "form.namePh": "உங்கள் பெயர்", "form.date": "பிறந்த தேதி", "form.time": "பிறந்த நேரம்",
  "form.hr24": "(24 மணி)", "form.place": "பிறந்த இடம்", "form.unknownTime": "பிறந்த நேரம் தெரியாது", "form.advanced": "துல்லிய ஆயத்தொலைவுகள் & நேர மண்டலம்",
  "form.submit": "என் ஜாதகத்தைக் காட்டு",
  "form.consent": "பலன்கள் சிந்தனைக்கும் கல்விக்கும் மட்டுமே, தொழில்முறை ஆலோசனை அல்ல என்பதைப் புரிந்து, விதிமுறைகள் மற்றும் தனியுரிமை அறிவிப்பை ஏற்கிறேன். பிறப்பு விவரங்கள் இந்த உலாவியில் மட்டுமே இருக்கும்.",
  "place.search": "பிறந்த இடத்தைத் தேடு", "place.searchPh": "நகரம், மாநிலம், நாடு — எ.கா. பிவானி, ஹரியானா", "place.results": "முடிவுகள்",
  "place.popular": "பிரபல நகரங்கள்", "place.none": "இடம் கிடைக்கவில்லை. குறைந்த சொற்களில் முயலவும் அல்லது பட்டியலைப் பார்க்கவும்.", "place.country": "நாடு",
  "place.state": "மாநிலம் / பகுதி", "place.chooseState": "மாநிலத்தைத் தேர்ந்தெடு…", "place.filterCity": "நகரங்களை வடிகட்டு", "place.placeholder": "பிறந்த இடத்தைத் தேர்ந்தெடு",
  "place.modeSearch": "தேடு", "place.modeBrowse": "பட்டியல்", "place.attrib": "இடத் தரவு:",
  "help.open": "உதவி & ஜோதிடர் அரட்டை", "help.title": "எப்படி உதவலாம்?", "help.chat": "ஜோதிடருடன் அரட்டை",
  "help.chatSub": "இலவச AI அமர்வு அல்லது மனித ஜோதிடர் கோரிக்கை", "help.kundli": "இலவச ஜாதகம் உருவாக்கு", "help.remedies": "இலவச பரிகாரங்கள்",
  "help.legal": "குறைதீர்ப்பு & ஆதரவு", "help.note": "சிந்தனைக்கான வழிகாட்டல் மட்டுமே — மருத்துவ, சட்ட அல்லது நிதி ஆலோசனை அல்ல.",
};

const te: Dict = {
  "nav.vedic": "వైదిక", "nav.western": "పాశ్చాత్య", "nav.chinese": "చైనీస్", "nav.numerology": "సంఖ్యా శాస్త్రం", "nav.vastu": "వాస్తు",
  "nav.tarot": "టారో", "nav.panchang": "పంచాంగం", "nav.famous": "ప్రముఖుల జాతకాలు", "nav.allRealms": "అన్ని విభాగాలు", "nav.myCharts": "నా జాతకాలు",
  "nav.freeKundli": "ఉచిత జాతకం", "nav.legal": "చట్టం & నమ్మకం", "nav.search": "వెతకండి", "nav.menu": "మెనూ తెరవండి", "lang.label": "భాష",
  "lang.note": "పేజీలు యంత్ర (AI) అనువాదం; లెక్కలు మారవు. చట్ట పేజీలలో ఆంగ్ల పాఠమే చెల్లుతుంది.",
  "hero.title1": "నక్షత్రాలలో రాయబడింది.", "hero.title2": "వివేకంతో చదవబడింది.",
  "hero.sub": "వైదిక, కేపీ, పాశ్చాత్య, చైనీస్ మరియు ఇతర పద్ధతుల ఉచిత జాతకాలు — ఖచ్చితమైన గణన, శ్రద్ధగల వివరణ.",
  "hero.formTitle": "మీ ఉచిత జాతకం పొందండి", "today.title": "ఈరోజు మీకోసం",
  "form.name": "పేరు", "form.optional": "(ఐచ్ఛికం)", "form.namePh": "మీ పేరు", "form.date": "పుట్టిన తేదీ", "form.time": "పుట్టిన సమయం",
  "form.hr24": "(24 గంటలు)", "form.place": "పుట్టిన స్థలం", "form.unknownTime": "నాకు పుట్టిన సమయం తెలియదు", "form.advanced": "ఖచ్చితమైన అక్షాంశ రేఖాంశాలు & సమయ మండలం",
  "form.submit": "నా జాతకం చూపించు",
  "form.consent": "ఫలితాలు ఆలోచన మరియు విద్య కోసమే, వృత్తిపరమైన సలహా కాదని అర్థం చేసుకుని, నిబంధనలు మరియు గోప్యతా ప్రకటనకు అంగీకరిస్తున్నాను. జనన వివరాలు ఈ బ్రౌజర్‌లోనే ఉంటాయి.",
  "place.search": "పుట్టిన స్థలం వెతకండి", "place.searchPh": "నగరం, రాష్ట్రం, దేశం — ఉదా. భివానీ, హర్యానా", "place.results": "ఫలితాలు",
  "place.popular": "ప్రముఖ నగరాలు", "place.none": "స్థలం దొరకలేదు. తక్కువ పదాలు ప్రయత్నించండి లేదా జాబితా చూడండి.", "place.country": "దేశం",
  "place.state": "రాష్ట్రం / ప్రాంతం", "place.chooseState": "రాష్ట్రం ఎంచుకోండి…", "place.filterCity": "నగరాలు వడపోయండి", "place.placeholder": "పుట్టిన స్థలం ఎంచుకోండి",
  "place.modeSearch": "వెతకండి", "place.modeBrowse": "జాబితా", "place.attrib": "స్థల సమాచారం:",
  "help.open": "సహాయం & జ్యోతిష్కుడి చాట్", "help.title": "ఎలా సహాయం చేయగలం?", "help.chat": "జ్యోతిష్కుడితో చాట్",
  "help.chatSub": "ఉచిత AI సెషన్ లేదా మానవ జ్యోతిష్కుడి అభ్యర్థన", "help.kundli": "ఉచిత జాతకం తయారు చేయండి", "help.remedies": "ఉచిత పరిహారాలు",
  "help.legal": "ఫిర్యాదులు & సహాయం", "help.note": "ఆలోచన కోసం మార్గదర్శనం మాత్రమే — వైద్య, చట్ట లేదా ఆర్థిక సలహా కాదు.",
};

const DICTS: Record<Lang, Dict> = { en, hi, bn, mr, gu, pa, ta, te };
const KEY = "ap.lang";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: TKey, vars?: Record<string, string | number>) => string };
const LangCtx = createContext<Ctx | null>(null);

function initialLang(): Lang {
  try {
    const s = localStorage.getItem(KEY);
    if (s && s in DICTS) return s as Lang;
  } catch { /* storage blocked */ }
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  }, []);
  const t = useCallback((k: TKey, vars?: Record<string, string | number>) => {
    let s = DICTS[lang][k] ?? en[k] ?? k;
    if (vars) for (const [n, v] of Object.entries(vars)) s = s.split(`{${n}}`).join(String(v));
    return s;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useLang() {
  const c = useContext(LangCtx);
  if (!c) throw new Error("useLang outside LanguageProvider");
  return c;
}
export function useT() { return useLang().t; }
