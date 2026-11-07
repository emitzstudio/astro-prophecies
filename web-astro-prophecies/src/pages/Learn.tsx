import { Link, useParams } from "react-router-dom";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { ARTICLES } from "@/data/learn";
import NotFound from "./NotFound";

const TOOL_FOR: Record<string, [string, string]> = {
  Vedic: ["Make a free Kundli", "/software/astrology"],
  KP: ["Open the KP chart", "/software/kp"],
  Western: ["Cast a Western chart", "/software/western"],
  Chinese: ["See your Four Pillars", "/software/chinese"],
  Numerology: ["Calculate your numbers", "/software/numerology"],
  Panchang: ["Today's Panchang", "/panchang"],
};

const PATHS: { title: string; level: string; bg: string; glow: string; steps: [string, string][] }[] = [
  { title: "Vedic foundations", level: "Beginner", bg: "from-[#0B5A42] to-[#072B21]", glow: "#9FE8C4", steps: [["Read: What is a Kundli?", "/learn/what-is-a-kundli"], ["Practise: make your free Kundli", "/software/astrology"], ["Read: The 27 Nakshatras", "/learn/nakshatras"], ["Read: The five limbs of Panchang", "/learn/panchang-five-limbs"], ["Practise: today's Panchang", "/panchang"]] },
  { title: "Timing & matching", level: "Intermediate", bg: "from-[#5A1420] to-[#2A0A10]", glow: "#F3DE9E", steps: [["Read: Vimshottari Dasha", "/learn/vimshottari-dasha"], ["Read: How Guna Milan works", "/learn/matching"], ["Practise: Kundli matching", "/software/matching"], ["Read: KP in brief", "/learn/kp-system"], ["Practise: a Prashna chart", "/software/prashna"]] },
  { title: "Other traditions", level: "Explore", bg: "from-[#7A4A9A] to-[#2E1740]", glow: "#E3C8FF", steps: [["Read: Western basics", "/learn/western-basics"], ["Read: Four Pillars (BaZi)", "/learn/bazi-four-pillars"], ["Read: Pythagorean vs Chaldean", "/learn/numerology-methods"], ["Learn tarot, card by card", "/tarot/learn"], ["Quiz yourself on tarot", "/tarot/quiz"]] },
];

export function LearnHub() {
  const realms = [...new Set(ARTICLES.map((a) => a.realm))];
  return (
    <PageShell title="Learn Astrology">
      <PageHeader title="Learn Astrology" subtitle="Free learning paths and short, original guides to how each tradition works — and exactly how this site calculates it." side={["Read", "Practise", "Question"]} />
      <Container className="space-y-10 py-10">
        <section aria-labelledby="l-paths">
          <h2 id="l-paths" className="mb-1 font-display text-3xl font-semibold text-plum">Learning paths</h2>
          <p className="mb-4 text-plum/70">Follow the steps in order. Each one pairs a short read with a tool to practise on your own chart.</p>
          <div className="grid gap-4 lg:grid-cols-3">
            {PATHS.map((p, pi) => (
              <div key={p.title} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${p.bg} p-5 text-cream shadow-lg`}>
                <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full opacity-30 blur-2xl" style={{ background: p.glow }} />
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-soft">Path {pi + 1} · {p.level}</p>
                <h3 className="mt-1 font-display text-2xl font-semibold">{p.title}</h3>
                <ol className="mt-4 space-y-2">
                  {p.steps.map(([l, to], i) => (
                    <li key={to}><Link to={to} className="group flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10 transition-colors hover:bg-white/15"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-soft text-xs font-bold text-cosmic-deep">{i + 1}</span><span className="flex-1 text-sm font-medium">{l}</span><ArrowRight className="h-4 w-4 opacity-60 transition-transform group-hover:translate-x-0.5" aria-hidden /></Link></li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>
        {realms.map((r) => (
          <section key={r} aria-labelledby={`l-${r}`}>
            <h2 id={`l-${r}`} className="mb-4 font-display text-3xl font-semibold text-plum">{r}</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {ARTICLES.filter((a) => a.realm === r).map((a) => (
                <Link key={a.slug} to={`/learn/${a.slug}`} className="card-cream group flex flex-col p-5 transition-transform hover:-translate-y-0.5">
                  <span className="flex items-center gap-2 text-xs text-plum/60"><BookOpen className="h-3.5 w-3.5 text-gold" aria-hidden /> {a.minutes} min read</span>
                  <span className="mt-2 font-display text-2xl font-semibold leading-tight text-plum group-hover:text-magenta">{a.title}</span>
                  <span className="mt-1 flex-1 text-sm text-plum/75">{a.intro}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-saffron-deep">Read <ArrowRight className="h-4 w-4" /></span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </Container>
    </PageShell>
  );
}

export function LearnArticle() {
  const { slug } = useParams();
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) return <NotFound />;
  const tool = TOOL_FOR[a.realm];
  const related = ARTICLES.filter((x) => x.realm === a.realm && x.slug !== a.slug).slice(0, 3);
  return (
    <PageShell title={a.title}>
      <PageHeader title={a.title} crumbs={[{ label: "Student's Corner", to: "/university" }]} subtitle={<span className="flex items-center gap-2"><Clock className="h-4 w-4" aria-hidden /> {a.minutes} min read · {a.realm}</span>} />
      <Container className="grid gap-10 py-10 lg:grid-cols-[minmax(0,720px)_1fr]">
        <article className="space-y-8">
          <p className="font-display text-2xl leading-snug text-plum">{a.intro}</p>
          {a.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="font-display text-3xl font-semibold text-plum">{s.heading}</h2>
              {s.body.map((p, i) => <p key={i} className="mt-3 text-[17px] leading-relaxed text-plum/85">{p}</p>)}
            </section>
          ))}
        </article>
        <aside className="space-y-4">
          {tool && (
            <div className="band-cosmic rounded-2xl p-5">
              <p className="eyebrow text-gold-soft">Try it</p>
              <Link to={tool[1]} className="btn-saffron mt-3">{tool[0]} <ArrowRight className="h-4 w-4" /></Link>
            </div>
          )}
          {related.length > 0 && (
            <div className="card-cream p-5">
              <h2 className="font-display text-xl font-semibold text-plum">Related guides</h2>
              <ul className="mt-2 space-y-2">{related.map((r) => <li key={r.slug}><Link to={`/learn/${r.slug}`} className="text-plum hover:text-magenta">{r.title}</Link></li>)}</ul>
            </div>
          )}
        </aside>
      </Container>
    </PageShell>
  );
}
