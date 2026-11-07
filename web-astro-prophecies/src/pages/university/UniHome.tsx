import { Link } from "react-router-dom";
import { ArrowRight, Award, BookOpenCheck, CalendarDays, Clock, GraduationCap, Laptop, Moon, ScrollText, Sun } from "lucide-react";
import { UniShell, Wrap, SectionHead, CourseCard, BASE, useUniTitle } from "@/components/university/UniShell";
import { Certificate } from "@/components/university/Certificate";
import { Crest } from "@/components/university/Crest";
import { UniExplorer } from "@/components/university/UniExplorer";
import { PromoVideos } from "@/components/university/PromoVideos";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BATCHES, COURSES, FEE_TIERS, UNI, classTime, durationLabel, fee, fmtDate, inr, nextBatch } from "@/data/university";

const certs = COURSES.filter((c) => c.kind === "certificate");
const diplomas = COURSES.filter((c) => c.kind === "diploma");
const pgs = COURSES.filter((c) => c.kind === "pg-diploma");
const flagship = COURSES.find((c) => c.code === "PGDJV")!;
const showcase = COURSES.find((c) => c.code === "DVA")!;

const LEVELS: [string, string, string, string, string][] = [
  ["Certificate", "/university/courses/vedic-astrology-foundations-v1.webp", `${certs.length} subjects, 8–12 weeks each, at Beginner, Intermediate and Expert level.`, `Every certificate ${inr(fee(certs[0]))}`, `${BASE}/courses?type=certificate`],
  ["Diploma", "/university/courses/diploma-vedic-astrology-v1.webp", `${diplomas.length} professional diplomas of 6 to 9 months, with a capstone and a designation.`, `${inr(Math.min(...diplomas.map(fee)))} – ${inr(Math.max(...diplomas.map(fee)))}`, `${BASE}/courses?type=diploma`],
  ["PG Diploma", "/university/courses/pg-diploma-jyotish-vastu-v1.webp", `${pgs.length} year-long postgraduate-level diplomas for graduates and serious practitioners.`, inr(fee(pgs[0])), `${BASE}/courses?type=pg-diploma`],
];

const FAQ: [string, string][] = [
  ["Are classes live?", "Yes. Every class is a live online session on Saturday or Sunday, in a morning or an evening batch (IST). A recording is shared with the batch afterwards so you can revise or catch up."],
  ["Why only weekends?", "Most of our students work or study during the week. Classes on Saturday and Sunday only — one hour each — keep a steady pace without crowding your week."],
  ["How long is each class?", "Every class is 1 hour — one on Saturday and one on Sunday, so 2 hours a week. Each course page shows the total hours."],
  ["How are fees decided?", "By course length only: up to 3 months ₹2,888, up to 6 months ₹4,888, up to 9 months ₹6,888 and up to 12 months ₹8,888. No course is longer than one year."],
  ["Is the certificate recognised?", "Certificates and diplomas are issued by Astro Prophecies to show you completed the study and passed its assessment. They are not degrees and are not recognised by the UGC or any government body."],
  ["How do I pay?", "Nothing is charged on this website. You apply, the admissions team confirms your seat by email, then shares UPI or bank-transfer details."],
];

export default function UniHome() {
  useUniTitle("Student's Corner");
  const start = nextBatch();
  return (
    <UniShell>
      {/* ───── Hero ───── */}
      <section className="relative overflow-hidden">
        <div className="uap-grid-lines pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[#8B5CF6]/15 blur-3xl" aria-hidden />
        <Wrap className="relative grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[1.05fr_1fr]">
          <div className="uap-rise">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#F5F3FF] px-3 py-1.5 text-xs font-bold text-[#6D28D9] ring-1 ring-[#7C3AED]/15">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7C3AED]" /> Admissions open · next weekend batch starts {fmtDate(start)}
            </p>
            <p className="uap-serif mt-6 text-sm font-semibold tracking-[0.3em] text-[#7C3AED]">STUDENT'S CORNER</p>
            <h1 className="mt-2 font-display text-[3.3rem] font-semibold leading-[0.98] text-[#1C1230] sm:text-6xl lg:text-[4.6rem]">
              University of <span className="block italic text-[#7C3AED]">Astro Prophecies</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#1C1230]/72">
              Certificates, diplomas and postgraduate-level diplomas across 16 subjects — Vedic and Western astrology, Nakshatras, Panchang, Vastu, palmistry, numerology, Lal Kitab, tarot and more. Taught live on Saturdays and Sundays by practising astrologers, finished in a year or less, with a certificate at the end of every course.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to={`${BASE}/courses`} className="uap-btn"><GraduationCap className="h-4 w-4" aria-hidden /> Explore {COURSES.length} courses</Link>
              <Link to={`${BASE}/certificates`} className="uap-btn-ghost"><Award className="h-4 w-4" aria-hidden /> See sample certificates</Link>
            </div>
          </div>
          <div className="relative">
            <div className="overflow-hidden rounded-[2rem] ring-1 ring-[#7C3AED]/15 shadow-[0_40px_80px_-40px_rgba(42,18,89,0.6)]">
              <img src="/university/hall-v1.webp" alt="A bright reading hall with an armillary sphere, manuscripts and star charts" className="aspect-[4/3] w-full object-cover" />
            </div>
            <div className="uap-float absolute -bottom-10 -left-4 w-[62%] sm:-left-10">
              <Certificate course={showcase} name="Ananya Sharma" />
            </div>
            <div className="absolute -right-2 -top-5 hidden items-center gap-2 rounded-2xl bg-white/95 px-3 py-2 shadow-lg ring-1 ring-[#7C3AED]/15 sm:flex">
              <Crest className="h-9" />
              <span className="text-xs font-semibold leading-tight text-[#2A1259]">Weekends only<br /><span className="font-medium text-[#1C1230]/60">Sat & Sun · live</span></span>
            </div>
          </div>
        </Wrap>
      </section>

      {/* ───── Promise strip ───── */}
      <section className="mt-10 border-y border-[#7C3AED]/10 bg-[#FBFAFF]">
        <Wrap className="grid grid-cols-2 gap-6 py-7 md:grid-cols-4">
          {[
            [CalendarDays, "Saturdays & Sundays", "No weekday classes"],
            [Clock, "1-hour classes", "2 hours a week"],
            [ScrollText, "4 fixed fees", "₹2,888 to ₹8,888"],
            [Award, "A certificate for every course", "After assessment"],
          ].map(([Icon, t, s]) => {
            const I = Icon as typeof Clock;
            return (
              <div key={t as string} className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-[#7C3AED] ring-1 ring-[#7C3AED]/15"><I className="h-5 w-5" aria-hidden /></span>
                <span><b className="block text-[0.95rem] text-[#1C1230]">{t as string}</b><span className="text-sm text-[#1C1230]/60">{s as string}</span></span>
              </div>
            );
          })}
        </Wrap>
      </section>

      <UniExplorer />

      {/* ───── Promo films ───── */}
      <PromoVideos />

      {/* ───── Levels of study ───── */}
      <section>
        <Wrap className="py-16">
          <SectionHead eyebrow="Programmes" title={<>Every level of <span className="italic text-[#7C3AED]">study</span></>} sub="Start with a short certificate, grow into a diploma, then a year-long postgraduate-level diploma." />
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {LEVELS.map(([title, img, line, price, to], i) => (
              <Link key={title} to={to} className="uap-lift uap-rise group relative flex min-h-[22rem] flex-col justify-end overflow-hidden rounded-[1.25rem] ring-1 ring-[#7C3AED]/15" style={{ animationDelay: `${i * 70}ms` }}>
                <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1230] via-[#2A1259]/75 to-[#2A1259]/5" />
                <div className="relative p-6">
                  <p className="uap-serif text-[0.7rem] font-bold tracking-[0.22em] text-[#E9D9A6]">{String(i + 1).padStart(2, "0")} · LEVEL</p>
                  <h3 className="mt-2 font-display text-[1.9rem] font-semibold leading-[1.05] text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#F5F3FF]/80">{line}</p>
                  <p className="mt-3 text-sm font-semibold text-[#E9D9A6]">{price}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-white">Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                </div>
              </Link>
            ))}
          </div>
        </Wrap>
      </section>

      {/* ───── 16 subjects ───── */}
      <section className="border-y border-[#7C3AED]/10 bg-[#FBFAFF]">
        <Wrap className="py-14">
          <SectionHead eyebrow={`${certs.length} subjects`} title="Pick a subject you love" sub="Each subject is an 8 to 12-week certificate — every one of them at the same fee." action={<Link to={`${BASE}/courses?type=certificate`} className="uap-btn-ghost text-sm">All certificates <ArrowRight className="h-4 w-4" /></Link>} />
        </Wrap>
        <div className="-mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-12 sm:px-6 [scrollbar-width:thin] lg:px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))]">
          {certs.map((c) => (
            <Link key={c.slug} to={`${BASE}/course/${c.slug}`} className="group relative w-60 shrink-0 snap-start overflow-hidden rounded-2xl ring-1 ring-[#7C3AED]/12">
              <img src={c.banner} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C1230]/90 via-[#1C1230]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="uap-serif text-[0.65rem] font-bold tracking-[0.18em] text-[#E9D9A6]">{c.code} · {c.level.toUpperCase()}</p>
                <p className="mt-1 font-display text-xl font-semibold leading-tight text-white">{c.name}</p>
                <p className="mt-1 text-xs text-[#F5F3FF]/70">{durationLabel(c.weeks)} · {inr(fee(c))}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ───── Featured courses ───── */}
      <section className="uap-mist">
        <Wrap className="py-16">
          <SectionHead eyebrow="Course catalogue" title="Begin where you are" sub="A clear ladder: a beginner certificate, an intermediate one, then expert study, a diploma or a postgraduate-level diploma."
            action={<Link to={`${BASE}/courses`} className="uap-btn-ghost text-sm">All {COURSES.length} courses <ArrowRight className="h-4 w-4" /></Link>} />
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {["C101", "C202", "C302", "C104", "DVA", "PGDJV"].map((code, i) => {
              const c = COURSES.find((x) => x.code === code)!;
              return <CourseCard key={c.slug} c={c} className="uap-rise" style={{ animationDelay: `${i * 60}ms` }} />;
            })}
          </div>
        </Wrap>
      </section>

      {/* ───── A weekend at the University ───── */}
      <section>
        <Wrap className="grid gap-10 py-16 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <SectionHead eyebrow="A weekend at the University" title={<>Study on <span className="italic text-[#7C3AED]">your</span> weekend</>} sub="Weekdays stay yours. Classes run live on Saturday and Sunday — one focused hour each day." />
            <ul className="mt-6 space-y-3 text-[0.98rem] text-[#1C1230]/75">
              <li className="flex gap-3"><Laptop className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED]" aria-hidden /> Live online class, with the recording shared afterwards.</li>
              <li className="flex gap-3"><BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED]" aria-hidden /> Saturday for theory, Sunday for chart practice and doubts.</li>
              <li className="flex gap-3"><Award className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED]" aria-hidden /> Short weekly quiz; final assessment for the certificate.</li>
            </ul>
          </div>
          <div className="uap-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#7C3AED]/10 bg-[#FBFAFF] px-5 py-3">
              <span className="text-sm font-bold text-[#2A1259]">Example: {showcase.code} timetable</span>
              <span className="text-xs font-semibold text-[#7C3AED]">{showcase.sat + showcase.sun} hours a week</span>
            </div>
            <div className="divide-y divide-[#7C3AED]/10">
              {BATCHES.map((b) => (
                <div key={b.id} className="grid grid-cols-[auto_1fr] gap-4 px-5 py-4">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F5F3FF] text-[#7C3AED]">{b.id === "morning" ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}</span>
                  <div>
                    <p className="font-semibold text-[#1C1230]">{b.label}</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <p className="rounded-xl bg-[#FBFAFF] px-3 py-2 text-sm ring-1 ring-[#7C3AED]/10"><b className="text-[#2A1259]">Saturday</b> · {showcase.sat}h<span className="block text-xs text-[#1C1230]/60">{classTime(b.start, showcase.sat)} IST · Theory</span></p>
                      <p className="rounded-xl bg-[#FBFAFF] px-3 py-2 text-sm ring-1 ring-[#7C3AED]/10"><b className="text-[#2A1259]">Sunday</b> · {showcase.sun}h<span className="block text-xs text-[#1C1230]/60">{classTime(b.start, showcase.sun)} IST · Practice lab</span></p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Wrap>
      </section>

      {/* ───── Fees ───── */}
      <section className="uap-deep">
        <Wrap className="py-16">
          <SectionHead dark center eyebrow="Fees" title="One simple fee table" sub="The fee depends only on how long the course runs. No hidden charges; nothing is collected on this website." />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEE_TIERS.map((t) => {
              const list = COURSES.filter((c) => fee(c) === t.fee);
              return (
                <div key={t.fee} className="rounded-[1.25rem] border border-white/12 bg-white/[0.06] p-6 backdrop-blur">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#C4B5FD]">{t.label}</p>
                  <p className="mt-2 font-display text-5xl font-semibold text-white">{inr(t.fee)}</p>
                  <ul className="mt-4 space-y-1.5 text-sm text-[#F5F3FF]/75">
                    {list.map((c) => <li key={c.slug}><Link to={`${BASE}/course/${c.slug}`} className="hover:text-white">· {c.name.split(":")[0]} <span className="text-[#F5F3FF]/50">({durationLabel(c.weeks)})</span></Link></li>)}
                  </ul>
                </div>
              );
            })}
          </div>
        </Wrap>
      </section>

      {/* ───── Certificate showcase ───── */}
      <section>
        <Wrap className="grid gap-10 py-16 lg:grid-cols-[1fr_1.3fr] lg:items-center">
          <div>
            <SectionHead eyebrow="Your certificate" title={<>Earned, <span className="italic text-[#7C3AED]">not bought</span></>} sub="Every course ends with an assessment. Pass it with at least 75% attendance and you receive a numbered certificate — diplomas and PG diplomas also carry a designation." />
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={`${BASE}/certificates`} className="uap-btn">View all sample certificates</Link>
              <Link to={`${BASE}/course/${flagship.slug}`} className="uap-btn-ghost">Flagship: {flagship.code}</Link>
            </div>
          </div>
          <Certificate course={flagship} name="Rohan Iyer" />
        </Wrap>
      </section>

      {/* ───── FAQ ───── */}
      <section className="uap-mist">
        <Wrap className="py-16">
          <SectionHead center eyebrow="Questions" title="Before you apply" />
          <Accordion type="single" collapsible className="mx-auto mt-8 max-w-3xl">
            {FAQ.map(([q, a]) => (
              <AccordionItem key={q} value={q} className="border-[#7C3AED]/12">
                <AccordionTrigger className="text-left font-display text-xl font-semibold text-[#1C1230] hover:no-underline">{q}</AccordionTrigger>
                <AccordionContent className="text-[0.98rem] leading-relaxed text-[#1C1230]/70">{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <p className="mt-8 text-center text-sm text-[#1C1230]/60">Still unsure? Write to <a href={`mailto:${UNI.email}`} className="font-semibold text-[#7C3AED]">{UNI.email}</a></p>
        </Wrap>
      </section>
    </UniShell>
  );
}
