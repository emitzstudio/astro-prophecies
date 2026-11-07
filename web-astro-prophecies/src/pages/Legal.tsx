import { Link, useParams } from "react-router-dom";
import { ArrowRight, FileText, Info } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import NotFound from "./NotFound";

interface Doc { slug: string; title: string; summary: string; sections: { h: string; p: string[] }[] }

const DOCS: Doc[] = [
  {
    slug: "disclaimer", title: "Disclaimer", summary: "What astrology on this site is, and what it is not.",
    sections: [
      { h: "Belief-based guidance", p: ["Astro Prophecies presents astrology, numerology, tarot, Vastu and related practices as traditional belief systems. Readings are interpretive and are not scientifically validated or guaranteed.", "Nothing on this site is a prediction of fact. Please use it for reflection, culture and study."] },
      { h: "Knowledge from the shastras, directional only", p: ["The readings on this site draw on knowledge from the shastras and classic books handed down by sages and gurus, including palmistry, graphology, astrology and related traditions. Please take them as directional information only, for reflection and learning.", "We do not claim that any event will happen as written. Timing windows and life-area scores describe themes and tendencies, never certainties, and are worded gently on purpose: nothing here is meant to frighten or worry anyone."] },
      { h: "Not professional advice", p: ["Nothing here is medical, psychological, legal, financial or investment advice. For decisions about health, money, law or safety, consult a qualified professional.", "If you are in distress or thinking about harming yourself, contact local emergency services or a crisis line straight away."] },
      { h: "Photos used in Palmistry and Graphology", p: ["Palm and signature photos are measured inside your browser on your own device. They are not uploaded, stored or shared, and disappear when you erase them or close the page."] },
      { h: "Calculations", p: ["Charts are computed deterministically in your browser using the open-source astronomy-engine library. Positions are typically accurate to about one arc-minute. Different software, ayanamsas and house systems can give different results; this is expected.", "No artificial intelligence is used to calculate charts or invent readings."] },
      { h: "Age", p: ["Matching and consultation features are intended for adults."] },
    ],
  },
  {
    slug: "terms", title: "Terms of use", summary: "The ground rules for using this website.",
    sections: [
      { h: "Using the site", p: ["You may use the free tools for personal, non-commercial purposes. Please do not use the site to harass, profile or make claims about real living people.", "Do not enter another person's birth details without their consent."] },
      { h: "Content", p: ["Charts of countries, states, political parties and historical figures use public-record dates and are for study only; they make no claim about, and are not an endorsement of, any party, leader or person. Party names and symbols are the property of their owners and are shown only to identify them. Guides and interpretations on this site are original writing. Classical texts are referred to by name and chapter where relevant; we do not reproduce copyrighted translations."] },
      { h: "AI astrologer chat", p: ["The AI astrologer is an automated program, not a person. It interprets a chart that this site calculates; it can be wrong and is for reflection only — never medical, legal, financial or safety advice.", "A Google sign-in is required. Each person may use one free session per 24 hours (8 questions or 8 minutes, whichever ends first). If a free session has already been started from the same IP address with a different Google account in the last 24 hours, a new free session is refused until 24 hours have passed or credits are used. Creating extra accounts to get around this limit is not allowed.", "Credit packs are not on sale yet. Their prices and refund terms will be published here before any payment is accepted."] },
      { h: "Paid services", p: ["Consultations and temple puja & homam services are not yet open.", "The Shop and Business sections let you place order requests and quote requests. No payment is taken on this website. Prices shown are indicative until an order is confirmed with you directly; payment (cash on delivery, UPI or bank transfer, or a proforma invoice for businesses) is arranged only after that confirmation.", "Separate terms, including the operating business's legal details, returns policy and governing law, will be published here before any payment is accepted."] },
      { h: "Changes", p: ["These terms are a draft and may change. The date of each revision will be shown on this page."] },
    ],
  },
  {
    slug: "privacy", title: "Privacy", summary: "Saved charts are private to your Google account; the chat keeps only what fair use needs.",
    sections: [
      { h: "What we store", p: ["Charts are calculated on your device. Calculating a chart does not need an account and does not send your birth details to us.", "Saving needs a Google sign-in. When you save a chart, tarot reading, tarot journal entry or Prashna question, it is stored on our server in a private space linked to a one-way keyed hash of your Google account id. Only you, signed in with that account, can read it. We do not show it to other members and do not use it for advertising.", "Famous Charts are public, historical data and are shown to every signed-in member.", "Chart settings, your home city, japa counts, bookings and order requests are kept in your browser's local storage.", "Shared links carry birth details in the address itself, so anyone with the link can see them."] },
      { h: "Your control", p: ["On the My charts page you can download everything saved in your account, delete single charts, or permanently delete all your saved data at any time. Clearing your browser data removes what is kept in your browser."] },
      { h: "Astrologer chat and Google sign-in", p: ["The chat needs a Google sign-in. Google shares your account id, name, email address and profile picture with us. Your name and email are shown to you in the chat window; your email is stored only if you tick “email me” on a human-astrologer request.", "To share the free allowance fairly, our server records a one-way keyed hash (HMAC-SHA-256) of your Google account id and of your IP address, with the start time and number of questions of each free session. We do not store your raw IP address or raw account id, and the hash cannot be reversed to reveal them. These records are deleted after 30 days.", "When you ask the AI astrologer a question, a text summary of your calculated chart (name if given, birth date, time and place, planet positions, current dasha) and your recent messages are sent through our server to an AI model provider to write the answer. We do not store the conversation. Human-astrologer requests (topic and question) are kept for up to 90 days.", "Legal basis: your consent when you sign in and start a session, and our legitimate interest in preventing abuse of the free allowance. You may ask us to delete your records through the Grievance page."] },
      { h: "Page translation", p: ["When you choose a language other than English, the site's own interface text (headings, labels, explanations) is sent to our server and translated by an AI model provider. Translations are cached on our server and in your browser, and they are shared with all visitors. Names and places you typed are replaced with placeholders in your browser before any text is sent. Chat messages are not translated.", "To prevent abuse, translation requests are rate-limited using a one-way keyed hash of your IP address, which is deleted within a day. Translations are machine-generated and may contain errors. Calculations are unchanged, and on these legal pages the English text prevails."] },
      { h: "Visitors and the visit counter", p: ["Browsing the site needs no account. We keep an anonymous visit counter that does not store your name or email. We do not collect the email address of visitors who have not signed in; a browser does not reveal it and we do not try to find it out. For signed-in accounts only, an administrator-only usage log records sign-in and sign-out times and minutes spent per section, and is deleted after 120 days."] },
      { h: "Your rights and contact", p: ["You may ask us to access, correct or delete personal data we hold about you, and you can withdraw consent at any time (for India, under the Digital Personal Data Protection Act, 2023; elsewhere under the law that applies to you). Use the Grievance page; a named contact will be published there. The site is meant for adults and is not directed at children under 18."] },
      { h: "Third parties", p: ["Fonts are loaded from Google Fonts, which receives your IP address as part of a normal web request. We do not use advertising trackers."] },
    ],
  },
  {
    slug: "refunds", title: "Refunds", summary: "How refunds will work once paid services open.",
    sections: [
      { h: "Current status", p: ["No paid services are available today, so no payments are taken."] },
      { h: "Our commitment", p: ["Before opening paid services we will publish a clear refund policy covering cancelled sessions, unfulfilled puja & homam bookings and returned goods, with timelines and the contact responsible."] },
    ],
  },
  {
    slug: "grievance", title: "Grievance & corrections", summary: "How to raise a concern or correct a chart.",
    sections: [
      { h: "Corrections to Famous Charts", p: ["If a birth date, place, source or reliability rating on a Famous Charts page is wrong, we want to know. Please include the page, the correction and a published source.", "Where a source is disputed, we lower the reliability rating or remove the chart rather than guess."] },
      { h: "Contact", p: ["A named grievance officer and contact address will be published here before any paid service opens. Until then, corrections are reviewed through the site owner."] },
      { h: "Removal requests", p: ["Families or estates of historical figures may request removal of a chart. We will honour reasonable requests."] },
    ],
  },
  {
    slug: "famous-charts", title: "Famous charts policy", summary: "Documented facts only, deceased figures only, no forecasts.",
    sections: [
      { h: "Who we include", p: ["Only historical figures who have died. We do not publish charts of living people."] },
      { h: "What we show", p: ["Birth data with a reliability rating, calculated chart positions and educational notes on chart factors. We also show the dasha timeline and past, publicly documented life events (such as marriage, loss or illness) next to each chart so the timeline can be studied after the fact. We never make predictions, health claims or judgements about any person, and we publish no forecast for the future."] },
      { h: "Portraits and names", p: ["Portraits are used only when Wikimedia Commons lists them as public domain or under a free licence (Creative Commons, CC0 or the Government Open Data Licence – India). Each portrait is credited with its author, licence and source page; otherwise we show initials. Astro Prophecies is not affiliated with, or endorsed by, any person shown or their estate. Rights holders can ask for removal through the Grievance page."] },
      { h: "Reliability ratings", p: ["Ratings indicate how well the birth data is documented. Most famous birth times are uncertain, so many charts use date only and show a Moon-based chart."] },
    ],
  },
  {
    slug: "remedy-ethics", title: "Remedy ethics", summary: "Free first. No fear. No harm.",
    sections: [
      { h: "Free remedies first", p: ["Conduct, mantra, giving and fasting come before anything that costs money. Every paid item is labelled optional."] },
      { h: "No fear selling", p: ["We do not threaten curses, doshas or disasters to sell rituals, gemstones or consultations. Anyone who does should be avoided."] },
      { h: "No harmful practices", p: ["We do not offer black magic, vashikaran or any practice intended to control or harm another person."] },
      { h: "Health comes first", p: ["Fasting and other practices carry cautions. Never stop medical treatment for a remedy."] },
    ],
  },
];

export function LegalHub() {
  return (
    <PageShell title="Legal & Trust">
      <PageHeader title="Legal & Trust" subtitle="Plain-language policies. These are working drafts; business details will be added before paid services open." side={["Honest", "Clear", "Fair"]} />
      <Container className="grid gap-4 py-10 md:grid-cols-2 xl:grid-cols-3">
        {DOCS.map((d) => (
          <Link key={d.slug} to={`/legal/${d.slug}`} className="card-cream group flex flex-col p-5 transition-transform hover:-translate-y-0.5">
            <FileText className="h-6 w-6 text-gold" strokeWidth={1.5} aria-hidden />
            <span className="mt-2 font-display text-2xl font-semibold text-plum group-hover:text-magenta">{d.title}</span>
            <span className="mt-1 flex-1 text-sm text-plum/75">{d.summary}</span>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-saffron-deep">Read <ArrowRight className="h-4 w-4" /></span>
          </Link>
        ))}
        <Link to="/learn/methodology" className="card-cream group flex flex-col p-5">
          <Info className="h-6 w-6 text-gold" strokeWidth={1.5} aria-hidden />
          <span className="mt-2 font-display text-2xl font-semibold text-plum group-hover:text-magenta">How we calculate</span>
          <span className="mt-1 flex-1 text-sm text-plum/75">Ephemeris, ayanamsas, house systems and accuracy.</span>
        </Link>
      </Container>
    </PageShell>
  );
}

export function LegalDoc() {
  const { doc } = useParams();
  const d = DOCS.find((x) => x.slug === doc);
  if (!d) return <NotFound />;
  return (
    <PageShell title={d.title}>
      <PageHeader title={d.title} subtitle={d.summary} crumbs={[{ label: "Legal & Trust", to: "/legal" }]} />
      <Container className="grid gap-10 py-10 lg:grid-cols-[minmax(0,720px)_1fr]">
        <article className="space-y-7">
          <p className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-plum/80">Draft policy. It will be reviewed and completed with the operating business's details before any paid service launches.</p>
          {d.sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-display text-3xl font-semibold text-plum">{s.h}</h2>
              {s.p.map((p, i) => <p key={i} className="mt-2 text-[17px] leading-relaxed text-plum/85">{p}</p>)}
            </section>
          ))}
        </article>
        <nav aria-label="Other policies" className="card-cream h-fit p-5">
          <h2 className="font-display text-xl font-semibold text-plum">Other policies</h2>
          <ul className="mt-2 space-y-2">
            {DOCS.filter((x) => x.slug !== d.slug).map((x) => <li key={x.slug}><Link to={`/legal/${x.slug}`} className="text-plum hover:text-magenta">{x.title}</Link></li>)}
          </ul>
        </nav>
      </Container>
    </PageShell>
  );
}
