import { Link } from "react-router-dom";
import { ChakraIcon } from "@/components/studio/ChakraIcon";
import { ArrowRight, CheckCircle2, BadgeCheck, Users } from "lucide-react";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";

function Promises({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((t) => (
        <li key={t} className="flex gap-3 rounded-xl border border-gold/30 bg-white/5 p-4 text-cream/90"><CheckCircle2 className="h-5 w-5 shrink-0 text-gold" aria-hidden /> {t}</li>
      ))}
    </ul>
  );
}

function FreeMeanwhile({ links }: { links: [string, string][] }) {
  return (
    <Container className="py-10">
      <SectionTitle title="Free in the meantime" sub="Everything below works today, with no account and no payment." />
      <div className="flex flex-wrap gap-3">
        {links.map(([l, to]) => <Link key={to} to={to} className="btn-outline-plum">{l} <ArrowRight className="h-4 w-4" /></Link>)}
      </div>
    </Container>
  );
}

export function Consult() {
  return (
    <PageShell title="Consult an Astrologer">
      <PageHeader title="Consult an Astrologer" subtitle="Ask our Expert Digital Astrologer now, or queue a request for a verified human astrologer while one-to-one sessions open." side={["Vetted", "Transparent", "No pressure"]}>
        <div className="grid max-w-2xl gap-3 sm:grid-cols-2">
          <Link to="/chat?with=ai" className="card-cream group flex items-center gap-3 p-4 ring-saffron transition hover:-translate-y-0.5 hover:ring-2">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-saffron to-magenta text-white"><ChakraIcon className="h-5 w-5"  /></span>
            <span className="min-w-0"><span className="block font-semibold leading-tight text-plum">Talk to Expert Digital Astrologer</span><span className="text-sm text-plum/70">AI on your chart · free daily questions</span></span>
          </Link>
          <Link to="/chat?with=human" className="card-cream group flex items-center gap-3 p-4 ring-plum transition hover:-translate-y-0.5 hover:ring-2">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-plum text-gold"><Users className="h-5 w-5" aria-hidden /></span>
            <span className="min-w-0"><span className="block font-semibold leading-tight text-plum">Talk to Expert Human Astrologer</span><span className="text-sm text-plum/70">Opening soon · queue a request</span></span>
          </Link>
        </div>
      </PageHeader>
      <section className="band-cosmic py-10">
        <Container>
          <SectionTitle light title="What we will hold every consultant to" />
          <Promises items={[
            "Identity and experience checked before listing; no invented reviews or follower counts.",
            "Prices shown upfront per session, with no surprise add-ons.",
            "No fear-based selling: no threats of curses, doshas or disaster to sell rituals or stones.",
            "No medical, legal or financial advice — referrals to qualified professionals instead.",
            "No predictions of death, illness or the outcome of legal cases.",
            "A clear refund route and a named grievance contact.",
          ]} />
        </Container>
      </section>
      <Container className="pt-10">
        <div className="card-cream flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
          <BadgeCheck className="h-10 w-10 shrink-0 text-cosmic" strokeWidth={1.4} aria-hidden />
          <div className="flex-1">
            <h2 className="font-display text-2xl font-semibold text-plum">Are you an astrologer?</h2>
            <p className="text-plum/75">Applications to join the panel open soon.</p>
          </div>
          <span aria-disabled="true" className="btn-saffron cursor-not-allowed opacity-50">Enrolment opening soon</span>
        </div>
      </Container>
      <FreeMeanwhile links={[["Free Kundli", "/software/astrology"], ["Remedies Centre", "/remedies"], ["Student's Corner", "/university"]]} />
    </PageShell>
  );
}
