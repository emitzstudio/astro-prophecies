import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, CalendarCheck2, Flame, HandHeart, Home, MessageCircle, Package, ScrollText, ShieldCheck, Video } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FAQS, GOALS, PROMISES, PUJAS, PUJA_BY_SLUG, VENUES, type Goal } from "@/data/puja";
import { inr, longDate, nextOfEach, shortDate, tithiLine, upcomingAll, upcomingDays, upcomingFestivals, yearDate } from "@/lib/puja";
import { BASE, Countdown, LaunchNote, PujaCard, SectionHead, Wrap, usePujaTitle } from "@/components/puja/PujaShell";
import { HavanKund, RitualArt, TempleScene } from "@/components/puja/PujaArt";
import { cn } from "@/lib/utils";

const GOAL_ART: Record<Goal, { symbol: Parameters<typeof RitualArt>[0]["symbol"]; tone: Parameters<typeof RitualArt>[0]["tone"] }> = {
  wealth: { symbol: "lotus", tone: "lotus" }, health: { symbol: "trishul", tone: "ash" }, marriage: { symbol: "kalash", tone: "sindoor" },
  career: { symbol: "sun", tone: "turmeric" }, education: { symbol: "book", tone: "turmeric" }, peace: { symbol: "om", tone: "ember" },
  protection: { symbol: "gada", tone: "sindoor" }, planets: { symbol: "navagraha", tone: "ember" }, ancestors: { symbol: "crow", tone: "ash" },
  children: { symbol: "modak", tone: "tulsi" },
};

export default function PujaHome() {
  usePujaTitle("Temple pujas and homams in your name");
  const next = useMemo(() => nextOfEach(), []);
  const all = useMemo(() => upcomingAll(14), []);
  const days = useMemo(() => upcomingDays(10), []);
  const fests = useMemo(() => upcomingFestivals(200).slice(0, 4), []);
  const [pick, setPick] = useState<string | null>(null);
  const shown = (pick ? all.filter((u) => u.day.key === pick) : next).slice(0, 6);
  const hero = next.find((u) => u.puja.popular) ?? next[0];
  const homams = PUJAS.filter((p) => p.kind === "Homam");

  return (
    <>
      {/* Hero */}
      <section className="pj-night relative overflow-hidden pt-12">
        <Wrap className="grid items-center gap-10 pb-14 pt-6 lg:grid-cols-[1fr_1.1fr] lg:pb-20">
          <div className="pj-rise">
            <p className="pj-eyebrow">Temple rites, performed in your name</p>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-[0.98] text-[#FFF1DC] sm:text-6xl lg:text-7xl">
              Light a lamp on the ghats, <span className="italic text-[#F7B32B]">from wherever you are.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#FFF1DC]/75">
              Book a puja or homam in Kashi, Ujjain, Haridwar and other temple cities. Priests read your names and gotra in the sankalp, and you get the recording, the mantra and prasad at home.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to={`${BASE}/pujas`} className="btn-marigold">See upcoming pujas <ArrowRight className="h-4 w-4" /></Link>
              <a href="#how" className="btn-ghost-cream">How it works</a>
            </div>
            <ul className="mt-8 grid gap-2 text-sm text-[#FFF1DC]/70 sm:grid-cols-3">
              {[[CalendarCheck2, "Dates from the Panchang"], [ScrollText, "Names read in the sankalp"], [ShieldCheck, "Pay only after confirmation"]].map(([I, t]) => {
                const Icon = I as typeof CalendarCheck2;
                return <li key={t as string} className="flex items-center gap-2"><Icon className="h-4 w-4 text-[#F7B32B]" aria-hidden />{t as string}</li>;
              })}
            </ul>
          </div>
          <div className="pj-rise relative" style={{ animationDelay: ".15s" }}>
            <div className="overflow-hidden rounded-[2rem] ring-1 ring-[#F6CF6A]/25 shadow-[0_40px_80px_-30px_rgba(238,138,18,0.45)]">
              <TempleScene className="block h-auto w-full" />
            </div>
            {hero && (
              <Link to={`${BASE}/p/${hero.puja.slug}`} className="group absolute -bottom-6 left-4 right-4 flex items-center gap-3 rounded-2xl border border-[#F6CF6A]/25 bg-[#1A0805]/85 p-3 backdrop-blur-md sm:left-auto sm:right-6 sm:w-[22rem]">
                <RitualArt symbol={hero.puja.symbol} tone={hero.puja.tone} className="h-16 w-16 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[#F6CF6A]">Next · {shortDate(hero.day)}</p>
                  <p className="truncate font-display text-xl font-semibold text-[#FFF1DC]">{hero.puja.name}</p>
                  <Countdown day={hero.day} dark />
                </div>
                <ArrowRight className="h-5 w-5 text-[#F7B32B] transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </Wrap>
      </section>

      {/* Trust strip */}
      <section className="border-b border-[#7A2A0C]/10 bg-[#FCEBCB]">
        <Wrap className="grid grid-cols-2 gap-4 py-5 text-sm md:grid-cols-4">
          {[[Video, "Recording on WhatsApp", "Sankalp and aarti"], [Package, "Prasad to your door", "Optional, across India"], [BadgeCheck, "Written receipt", "Priest and temple named"], [HandHeart, "No fear selling", "Never threats, never curses"]].map(([I, t, d]) => {
            const Icon = I as typeof Video;
            return (
              <div key={t as string} className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#7A1A0E] text-[#F7B32B]"><Icon className="h-5 w-5" aria-hidden /></span>
                <span><span className="block font-semibold text-[#3B1408]">{t as string}</span><span className="text-[#3B1408]/60">{d as string}</span></span>
              </div>
            );
          })}
        </Wrap>
      </section>

      {/* Upcoming */}
      <section className="pj-paper py-16">
        <Wrap>
          <SectionHead eyebrow="Upcoming" title="Pujas in the next two weeks" sub="Each rite is tied to its tithi or weekday, worked out from the Panchang at Ujjain sunrise. Booking closes at 8 pm the evening before." action={<Link to={`${BASE}/pujas`} className="btn-outline-ember shrink-0">All pujas <ArrowRight className="h-4 w-4" /></Link>} />
          <div className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]" role="group" aria-label="Pick a date">
            <button className="pj-chip shrink-0" data-on={pick === null} onClick={() => setPick(null)}>Next of each</button>
            {days.map((d) => {
              const n = all.filter((u) => u.day.key === d.key).length;
              return (
                <button key={d.key} className="pj-chip shrink-0 flex-col !items-start !gap-0 !rounded-2xl !px-3.5 !py-2" data-on={pick === d.key} onClick={() => setPick(d.key)} disabled={!n} aria-label={`${longDate(d)}, ${n} pujas`}>
                  <span className="text-[0.7rem] uppercase tracking-wider opacity-70">{shortDate(d).split(" ")[0].replace(",", "")}</span>
                  <span className="font-display text-xl leading-none">{d.d}</span>
                  <span className="text-[0.68rem] opacity-70">{n} {n === 1 ? "puja" : "pujas"}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((u, i) => <PujaCard key={u.puja.slug + u.day.key} puja={u.puja} day={u.day} className="pj-rise" style={{ animationDelay: `${i * 0.05}s` }} />)}
          </div>
          {pick && <p className="mt-4 text-sm text-[#3B1408]/60">{longDate(all.find((u) => u.day.key === pick)!.day)} · {tithiLine(all.find((u) => u.day.key === pick)!.day)}</p>}
        </Wrap>
      </section>

      {/* Goals */}
      <section className="pj-band py-16">
        <Wrap>
          <SectionHead eyebrow="Browse by intention" title="What would you like to pray for?" sub="Families have long turned to particular deities and rites for particular needs. Start with yours." />
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {GOALS.map((g) => {
              const a = GOAL_ART[g.id];
              const n = PUJAS.filter((p) => p.goals.includes(g.id)).length;
              return (
                <Link key={g.id} to={`${BASE}/pujas?goal=${g.id}`} className="pj-card pj-lift group overflow-hidden">
                  <RitualArt symbol={a.symbol} tone={a.tone} className="h-20 w-full transition-transform duration-500 group-hover:scale-105" />
                  <div className="p-3">
                    <p className="font-display text-lg font-semibold leading-tight">{g.name}</p>
                    <p className="mt-0.5 text-xs text-[#3B1408]/60">{g.line}</p>
                    <p className="mt-2 text-xs font-bold text-[#B3261E]">{n} rites</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </Wrap>
      </section>

      {/* How it works */}
      <section id="how" className="pj-paper scroll-mt-24 py-16">
        <Wrap>
          <SectionHead center eyebrow="How it works" title="From your sankalp to their prasad" />
          <ol className="relative mt-10 grid gap-6 md:grid-cols-4">
            <div className="pj-rule absolute left-[12%] right-[12%] top-7 hidden md:block" aria-hidden />
            {[
              ["Choose a rite and date", "Pick a puja, a homam or a single offering, and one of its Panchang dates."],
              ["Give names and gotra", "Add the people to be named in the sankalp and, if you like, a wish in your own words."],
              ["We confirm, then you pay", "Our team confirms the temple, priest and final price in writing. Pay by UPI or bank transfer."],
              ["Join in and receive", "Watch the recording, keep the mantra, and receive prasad at home if you added it."],
            ].map(([t, d], i) => (
              <li key={t} className="relative text-center">
                <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-full bg-gradient-to-b from-[#F7B32B] to-[#E0541A] font-display text-2xl font-bold text-[#3A0F04] shadow-[0_10px_24px_-10px_rgba(224,84,26,0.9)]">{i + 1}</span>
                <h3 className="mt-4 font-display text-2xl font-semibold">{t}</h3>
                <p className="mt-1.5 text-sm text-[#3B1408]/70">{d}</p>
              </li>
            ))}
          </ol>
        </Wrap>
      </section>

      {/* Homam band */}
      <section className="pj-night relative overflow-hidden py-16">
        <Wrap className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <HavanKund className="mx-auto w-full max-w-sm" />
          <div>
            <SectionHead dark eyebrow="Homam" title="Offerings into the sacred fire" sub="In a homam, Agni carries each oblation to the gods. Priests kindle the fire in a stepped kund, offer ghee, grains and herbs with a mantra for every ahuti, and close with the purnahuti." />
            <ul className="mt-7 grid gap-2 sm:grid-cols-2">
              {homams.map((p) => (
                <li key={p.slug}>
                  <Link to={`${BASE}/p/${p.slug}`} className="pj-card-dark group flex items-center gap-3 p-3 hover:bg-white/10">
                    <Flame className="h-5 w-5 text-[#F7B32B]" aria-hidden />
                    <span className="flex-1">
                      <span className="block font-semibold text-[#FFF1DC]">{p.name}</span>
                      <span className="text-xs text-[#FFF1DC]/60">{p.occasion} · {VENUES[p.venue].city}</span>
                    </span>
                    <span className="text-sm font-semibold text-[#F6CF6A]">{inr(p.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Wrap>
      </section>

      {/* Chadhava + Pandit */}
      <section className="pj-paper py-16">
        <Wrap className="grid gap-6 md:grid-cols-2">
          <Link to={`${BASE}/chadhava`} className="pj-card pj-lift group relative overflow-hidden p-7">
            <div className="absolute -right-10 -top-10 h-48 w-48 opacity-90"><RitualArt symbol="lotus" tone="lotus" className="h-full w-full rounded-full" /></div>
            <p className="pj-eyebrow">Chadhava</p>
            <h3 className="mt-2 max-w-[16rem] font-display text-4xl font-semibold leading-tight">A single offering, made in your name</h3>
            <p className="mt-3 max-w-sm text-[#3B1408]/70">Bilva leaves for Shiva on a Monday, sesame oil for Shani on a Saturday, 108 lamps on the ghat at evening aarti. Small, regular and personal.</p>
            <span className="mt-5 inline-flex items-center gap-1 font-bold text-[#B3261E]">Make an offering <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </Link>
          <Link to={`${BASE}/pandit`} className="pj-card pj-lift group relative overflow-hidden p-7">
            <div className="absolute -right-10 -top-10 h-48 w-48 opacity-90"><RitualArt symbol="kalash" tone="turmeric" className="h-full w-full rounded-full" /></div>
            <p className="pj-eyebrow">Pandit at home</p>
            <h3 className="mt-2 max-w-[16rem] font-display text-4xl font-semibold leading-tight">A pandit for your ceremony</h3>
            <p className="mt-3 max-w-sm text-[#3B1408]/70">Griha pravesh, namkaran, Satyanarayan katha, a wedding. Tell us your city, date and language and we match a pandit and send the samagri list.</p>
            <span className="mt-5 inline-flex items-center gap-1 font-bold text-[#B3261E]">Request a pandit <Home className="h-4 w-4" /></span>
          </Link>
        </Wrap>
      </section>

      {/* Festivals */}
      <section className="pj-band py-16">
        <Wrap>
          <SectionHead eyebrow="Festival calendar" title="Coming festivals" sub="Computed from the lunar month and tithi. Regional calendars can differ by a day; our priests confirm each muhurat." action={<Link to={`${BASE}/calendar`} className="btn-outline-ember shrink-0">Full calendar <ArrowRight className="h-4 w-4" /></Link>} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {fests.map(({ f, day, month }) => {
              const p = f.puja ? PUJA_BY_SLUG.get(f.puja) : undefined;
              return (
                <div key={f.id + day.key} className="pj-card flex flex-col p-5">
                  <p className="font-display text-5xl font-semibold leading-none text-[#B3261E]">{day.d}</p>
                  <p className="text-sm font-semibold text-[#3B1408]/60">{yearDate(day).replace(/^\d+ /, "")}</p>
                  <h3 className="mt-3 font-display text-2xl font-semibold leading-tight">{f.name}</h3>
                  <p className="mt-1 text-sm text-[#3B1408]/70">{f.line}</p>
                  <p className="mt-2 text-xs text-[#3B1408]/50">{month} {tithiLine(day)}</p>
                  {p && <Link to={`${BASE}/p/${p.slug}`} className="mt-auto pt-4 text-sm font-bold text-[#B3261E] hover:underline">{p.name} →</Link>}
                </div>
              );
            })}
          </div>
        </Wrap>
      </section>

      {/* Guide teaser */}
      <section className="pj-night py-16">
        <Wrap className="grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <SectionHead dark eyebrow="Puja guide" title="Understand what is done for you" sub="The sixteen offerings of a puja, what a sankalp says, why the gotra matters, and how to keep a simple practice at home." />
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={`${BASE}/guide`} className="btn-marigold">Read the guide <ArrowRight className="h-4 w-4" /></Link>
              <Link to={`${BASE}/guide#samagri`} className="btn-ghost-cream">Samagri checklist</Link>
            </div>
          </div>
          <figure className="pj-card-dark p-7 text-center">
            <p className="pj-deva text-3xl leading-relaxed text-[#F7B32B]">ॐ भूर्भुवः स्वः<br />तत्सवितुर्वरेण्यं</p>
            <figcaption className="mt-3 text-sm text-[#FFF1DC]/70">From the Gayatri mantra: “We meditate on the radiance of the Sun, the source of all.”</figcaption>
          </figure>
        </Wrap>
      </section>

      {/* FAQ + promises */}
      <section className="pj-paper py-16">
        <Wrap className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <SectionHead eyebrow="Questions" title="Before you book" />
            <Accordion type="single" collapsible className="mt-6">
              {FAQS.map(([q, a]) => (
                <AccordionItem key={q} value={q} className="border-[#7A2A0C]/15">
                  <AccordionTrigger className="text-left font-display text-xl font-semibold hover:no-underline">{q}</AccordionTrigger>
                  <AccordionContent className="text-[0.98rem] leading-relaxed text-[#3B1408]/75">{a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
          <div>
            <SectionHead eyebrow="Our promises" title="How we work" />
            <ul className="mt-6 grid gap-3">
              {PROMISES.map((p, i) => (
                <li key={p.t} className="pj-card flex gap-3 p-4">
                  <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-lg font-bold", i % 2 ? "bg-[#F7B32B]/25 text-[#7A1A0E]" : "bg-[#7A1A0E] text-[#F7B32B]")}>{i + 1}</span>
                  <span><span className="block font-semibold">{p.t}</span><span className="text-sm text-[#3B1408]/70">{p.d}</span></span>
                </li>
              ))}
            </ul>
            <LaunchNote className="mt-4" />
            <Link to="/chat" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#B3261E] hover:underline"><MessageCircle className="h-4 w-4" /> Still unsure? Ask us anything</Link>
          </div>
        </Wrap>
      </section>
    </>
  );
}
