import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, ShieldCheck, Sparkles } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { YOGA_DETAILS, yogaBySlug } from "@/data/yogas";

export default function YogaDetail() {
  const { slug = "" } = useParams();
  const nav = useNavigate();
  const loc = useLocation();
  const y = yogaBySlug(slug);
  const fromChart = (loc.state as { from?: string } | null)?.from === "kundli";
  const back = () => (fromChart ? nav(-1) : nav("/vedic"));
  const backLabel = fromChart ? "Back to your chart" : "Back to Vedic astrology";

  if (!y) {
    return (
      <PageShell title="Yoga not found">
        <Container className="py-16 text-center">
          <p className="text-plum/80">We don't have a write-up for that yoga yet.</p>
          <Link to="/vedic" className="btn-saffron mt-6 inline-flex">Go to Vedic astrology</Link>
        </Container>
      </PageShell>
    );
  }
  const others = YOGA_DETAILS.filter((o) => o.slug !== y.slug).slice(0, 6);

  return (
    <PageShell title={`${y.name} — classical texts`}>
      <PageHeader title={y.name} subtitle={y.aka} crumbs={[{ label: "Vedic", to: "/vedic" }, { label: "Yogas", to: "/vedic" }]} />
      <Container className="py-8">
        <button onClick={back} className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-gold/50 px-3.5 py-1.5 text-sm font-semibold text-plum transition-colors hover:border-magenta hover:text-magenta">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {backLabel}
        </button>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <article className="space-y-8">
            <section className="card-cream p-6">
              <p className="eyebrow text-magenta">How it forms</p>
              <p className="mt-1 font-display text-2xl leading-snug text-plum">{y.formation}</p>
              <p className="mt-4 leading-relaxed text-plum/85">{y.essence}</p>
            </section>

            <section aria-labelledby="ct-h">
              <h2 id="ct-h" className="flex items-center gap-2 font-display text-3xl font-semibold text-plum"><BookOpen className="h-6 w-6 text-gold" aria-hidden /> What the classical texts say</h2>
              {y.classical.length ? (
                <ol className="mt-4 space-y-4">
                  {y.classical.map((c) => (
                    <li key={c.text} className="relative rounded-xl border border-gold/40 bg-white/60 p-5 pl-6 before:absolute before:inset-y-4 before:left-0 before:w-1 before:rounded-full before:bg-saffron">
                      <p className="font-display text-xl font-semibold text-plum">{c.text}</p>
                      <p className="text-xs uppercase tracking-wider text-plum/55">{c.topic}</p>
                      <p className="mt-3 font-display text-lg italic leading-relaxed text-plum/90">{c.wording}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-4 rounded-xl border border-border bg-white/40 p-5 text-plum/80">We have not cited Brihat Parashara Hora Shastra, Phaladeepika or Saravali for this combination because we could not confirm clear, consistent wording in them.</p>
              )}
              <p className="mt-3 text-xs leading-relaxed text-plum/60">
                These are our own plain-English summaries of how each text describes the yoga, not verbatim quotations. Wording and chapter numbering differ between manuscripts and translations, so we name the topic rather than a chapter number. Please consult a published translation for exact verses.
              </p>
            </section>

            {y.cancellations && (
              <section className="card-cream p-6">
                <h2 className="font-display text-2xl font-semibold text-plum">Cancellations & conditions</h2>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-plum/85">{y.cancellations.map((c) => <li key={c}>{c}</li>)}</ul>
              </section>
            )}

            <section>
              <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-plum"><Sparkles className="h-5 w-5 text-gold" aria-hidden /> In modern practice</h2>
              <p className="mt-2 leading-relaxed text-plum/85">{y.modern}</p>
            </section>

            <section className="flex gap-3 rounded-xl border border-teal/40 bg-teal/5 p-5">
              <ShieldCheck className="h-6 w-6 shrink-0 text-teal-deep" aria-hidden />
              <p className="text-plum/85">{y.care}</p>
            </section>
          </article>

          <aside className="space-y-4">
            <div className="card-cream p-5">
              <h2 className="font-display text-xl font-semibold text-plum">Other yogas</h2>
              <ul className="mt-2 space-y-1">
                {others.map((o) => <li key={o.slug}><Link to={`/yogas/${o.slug}`} replace state={loc.state} className="text-plum underline-offset-2 hover:text-magenta hover:underline">{o.name}</Link></li>)}
              </ul>
            </div>
            <div className="card-cream p-5 text-sm text-plum/80">
              <p className="font-semibold text-plum">About the texts</p>
              <p className="mt-1"><em>Brihat Parashara Hora Shastra</em> is attributed to the sage Parashara; <em>Phaladeepika</em> was written by Mantreshwara; <em>Saravali</em> by Kalyanavarma. All three are foundational works of Jyotisha.</p>
            </div>
          </aside>
        </div>
      </Container>
    </PageShell>
  );
}
