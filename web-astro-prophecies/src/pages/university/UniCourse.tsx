import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Award, BadgeCheck, Compass, Sparkles, CalendarDays, CheckCircle2, ClipboardCheck, Clock, GraduationCap, Hourglass, Moon, Sun, Users } from "lucide-react";
import { UniShell, Wrap, CourseCard, KindBadge, KIND_LABEL, BASE, useUniTitle } from "@/components/university/UniShell";
import { PrintableCertificate } from "@/components/university/Certificate";
import { EnrollDialog } from "@/components/university/EnrollDialog";
import {
  BATCHES, COURSES, batchEnd, classTime, courseBySlug, durationLabel, fee, fmtDate, inr, moduleWeeks, nextBatch, sessions, totalHours, weeklyHours,
} from "@/data/university";

export default function UniCourse() {
  const { slug } = useParams();
  const c = courseBySlug(slug);
  const [open, setOpen] = useState(false);
  const [certName, setCertName] = useState("");
  useUniTitle(c ? c.name : "Course");
  if (!c) return <Navigate to={`${BASE}/courses`} replace />;

  const start = nextBatch();
  const end = batchEnd(start, c.weeks);
  const ranges = moduleWeeks(c);
  const related = COURSES.filter((x) => x.slug !== c.slug && (x.track === c.track || x.kind === c.kind)).slice(0, 3);
  const facts: [typeof Clock, string, string][] = [
    [Hourglass, "Duration", `${durationLabel(c.weeks)} · ${c.weeks} weekends`],
    [CalendarDays, "Classes", `Sat ${c.sat}h + Sun ${c.sun}h`],
    [Clock, "Total teaching", `${totalHours(c)} hours · ${sessions(c)} classes`],
    [Award, "Award", c.designation ? `${KIND_LABEL[c.kind]} + ${c.designation.replace(/^.*\((.+)\)$/, "$1")}` : "Certificate"],
  ];

  return (
    <UniShell>
      {/* ───── Banner header ───── */}
      <section className="relative isolate overflow-hidden bg-[#1C1230]">
        <img loading="lazy" decoding="async" src={c.banner} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-center" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1C1230]/95 via-[#2A1259]/80 to-[#2A1259]/15 max-md:bg-gradient-to-t max-md:from-[#1C1230] max-md:via-[#1C1230]/80 max-md:to-[#1C1230]/25" />
        <Wrap className="relative pb-10 pt-8 md:pb-14 md:pt-10">
          <nav className="text-sm text-white/60" aria-label="Breadcrumb">
            <Link to={BASE} className="hover:text-white">University</Link> / <Link to={`${BASE}/courses?type=${c.kind}`} className="hover:text-white">{KIND_LABEL[c.kind]}s</Link> / {c.code}
          </nav>
          <div className="max-md:pt-36">
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <KindBadge c={c} />
              <span className="rounded-full bg-white/12 px-2.5 py-1 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-white ring-1 ring-white/25 backdrop-blur">{c.track}</span>
              <span className="uap-serif text-xs font-semibold text-[#E9D9A6]">{c.code}</span>
            </div>
            <h1 className="mt-3 max-w-3xl font-display text-[2.5rem] font-semibold leading-[1.02] text-white md:text-6xl">{c.name}</h1>
            <p className="mt-3 max-w-2xl text-lg text-[#F5F3FF]/85">{c.line}</p>
            {c.designation && <p className="mt-2 text-sm font-semibold text-[#E9D9A6]">Designation on completion: {c.designation}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="uap-btn" onClick={() => setOpen(true)}><GraduationCap className="h-4 w-4" aria-hidden /> Apply · {inr(fee(c))}</button>
              <a href="#syllabus" className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/35 hover:bg-white/10">See the syllabus</a>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {facts.map(([I, k, v]) => (
              <div key={k} className="rounded-2xl bg-white/95 p-4 ring-1 ring-[#7C3AED]/12">
                <I className="h-5 w-5 text-[#7C3AED]" aria-hidden />
                <p className="mt-2 text-xs font-bold uppercase tracking-[0.12em] text-[#1C1230]/50">{k}</p>
                <p className="font-semibold text-[#1C1230]">{v}</p>
              </div>
            ))}
          </div>
        </Wrap>
      </section>

      <Wrap className="grid gap-10 py-12 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-14">
          {/* Overview */}
          <section>
            <h2 className="font-display text-3xl font-semibold text-[#1C1230]">About this course</h2>
            <p className="mt-3 text-[1.04rem] leading-relaxed text-[#1C1230]/75">{c.overview}</p>
            <h3 className="mt-7 text-sm font-bold uppercase tracking-[0.14em] text-[#7C3AED]">You will be able to</h3>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {c.outcomes.map((o) => <li key={o} className="flex gap-2.5 text-[0.97rem] text-[#1C1230]/80"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#8B5CF6]" aria-hidden />{o}</li>)}
            </ul>
          </section>

          {/* Why enrol */}
          <section id="why" className="uap-deep relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
            <Sparkles className="pointer-events-none absolute -right-6 -top-6 h-36 w-36 text-[#C4B5FD]/15" aria-hidden />
            <p className="uap-eyebrow !text-[#E9D9A6]">Why enrol</p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-white">What this course gives you</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {c.benefits.map((b) => (
                <li key={b} className="flex gap-3 rounded-2xl bg-white/[0.07] p-4 text-[0.97rem] leading-snug text-[#F5F3FF]/90 ring-1 ring-white/10">
                  <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#E9D9A6]" aria-hidden />{b}
                </li>
              ))}
            </ul>
          </section>

          {/* Where it leads */}
          <section id="leads">
            <h2 className="font-display text-3xl font-semibold text-[#1C1230]">Where it leads</h2>
            <ul className="mt-4 flex flex-wrap gap-2.5">
              {c.careers.map((x) => (
                <li key={x} className="inline-flex items-center gap-2 rounded-full bg-[#F5F3FF] px-4 py-2 text-sm font-semibold text-[#2A1259] ring-1 ring-[#7C3AED]/15">
                  <Compass className="h-4 w-4 text-[#7C3AED]" aria-hidden />{x}
                </li>
              ))}
            </ul>
          </section>

          {/* Weekly schedule */}
          <section id="schedule">
            <h2 className="font-display text-3xl font-semibold text-[#1C1230]">Weekly schedule</h2>
            <p className="mt-2 text-[#1C1230]/65">Live online, Saturdays and Sundays only. Pick one batch when you apply — {weeklyHours(c)} hours of class each weekend.</p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {BATCHES.map((b) => (
                <div key={b.id} className="uap-card p-5">
                  <p className="flex items-center gap-2 font-semibold text-[#2A1259]">{b.id === "morning" ? <Sun className="h-5 w-5 text-[#7C3AED]" aria-hidden /> : <Moon className="h-5 w-5 text-[#7C3AED]" aria-hidden />}{b.label}</p>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FBFAFF] px-3 py-2.5 ring-1 ring-[#7C3AED]/10">
                      <dt className="font-semibold text-[#1C1230]">Saturday · {c.sat}h</dt><dd className="text-[#1C1230]/70">{classTime(b.start, c.sat)} IST</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FBFAFF] px-3 py-2.5 ring-1 ring-[#7C3AED]/10">
                      <dt className="font-semibold text-[#1C1230]">Sunday · {c.sun}h</dt><dd className="text-[#1C1230]/70">{classTime(b.start, c.sun)} IST</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-[#1C1230]/55">Planned batch: {fmtDate(start)} to {fmtDate(end)}. Dates are confirmed by email before the batch begins.</p>
          </section>

          {/* Syllabus */}
          <section id="syllabus">
            <h2 className="font-display text-3xl font-semibold text-[#1C1230]">Syllabus</h2>
            <p className="mt-2 text-[#1C1230]/65">{c.modules.length} modules across {c.weeks} weeks.</p>
            <ol className="relative mt-6 space-y-4 border-l-2 border-[#C4B5FD]/60 pl-6">
              {c.modules.map((m, i) => {
                const [a, b] = ranges[i];
                return (
                  <li key={m.title} className="relative">
                    <span className="absolute -left-[2.05rem] top-1 grid h-7 w-7 place-items-center rounded-full bg-[#7C3AED] text-xs font-bold text-white ring-4 ring-white">{i + 1}</span>
                    <div className="uap-card p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl font-semibold text-[#1C1230]">{m.title}</h3>
                        <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#7C3AED]">{a === b ? `Week ${a}` : `Weeks ${a}–${b}`} · {m.weeks * weeklyHours(c)}h</span>
                      </div>
                      <ul className="mt-3 grid gap-1.5 text-[0.95rem] text-[#1C1230]/75 sm:grid-cols-2">
                        {m.topics.map((t) => <li key={t} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B5CF6]" />{t}</li>)}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Assessment / who */}
          <section className="grid gap-4 md:grid-cols-3">
            {([[ClipboardCheck, "Assessment", c.assessment], [Users, "Who it's for", c.forWho], [GraduationCap, "Before you join", c.prereq]] as const).map(([I, t, d]) => (
              <div key={t} className="uap-card p-5">
                <I className="h-6 w-6 text-[#7C3AED]" aria-hidden />
                <h3 className="mt-3 font-display text-xl font-semibold text-[#1C1230]">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1C1230]/70">{d}</p>
              </div>
            ))}
          </section>

          {/* Certificate */}
          <section id="certificate">
            <h2 className="font-display text-3xl font-semibold text-[#1C1230]">Your {c.kind === "certificate" ? "certificate" : "diploma"}</h2>
            <p className="mt-2 text-[#1C1230]/65">This is a sample of what you receive after passing. Type your name to preview it, then print it if you like.</p>
            <label className="mt-4 block max-w-sm text-sm font-semibold text-[#2A1259]">Name on the sample
              <input className="uap-field mt-1.5" value={certName} maxLength={40} placeholder="Your full name" onChange={(e) => setCertName(e.target.value)} />
            </label>
            <PrintableCertificate course={c} name={certName.trim() || undefined} className="mt-5" />
          </section>
        </div>

        {/* Sticky fee card */}
        <aside className="lg:sticky lg:top-[calc(var(--nav-h,0px)+5.5rem)] lg:self-start">
          <div className="uap-card overflow-hidden">
            <div className="uap-deep p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#C4B5FD]">Course fee</p>
              <p className="mt-1 font-display text-5xl font-semibold text-white">{inr(fee(c))}</p>
              <p className="mt-1 text-sm text-[#F5F3FF]/70">One-time · {durationLabel(c.weeks)} course</p>
            </div>
            <div className="space-y-3 p-6 text-sm">
              <p className="flex justify-between gap-3"><span className="text-[#1C1230]/60">Next batch</span><b className="text-right text-[#1C1230]">{fmtDate(start)}</b></p>
              <p className="flex justify-between gap-3"><span className="text-[#1C1230]/60">Ends</span><b className="text-right text-[#1C1230]">{fmtDate(end)}</b></p>
              <p className="flex justify-between gap-3"><span className="text-[#1C1230]/60">Each weekend</span><b className="text-[#1C1230]">Sat {c.sat}h · Sun {c.sun}h</b></p>
              <p className="flex justify-between gap-3"><span className="text-[#1C1230]/60">Total</span><b className="text-[#1C1230]">{totalHours(c)} hours</b></p>
              <button type="button" className="uap-btn mt-2 w-full justify-center" onClick={() => setOpen(true)}>Apply for this course</button>
              <p className="flex gap-2 text-xs text-[#1C1230]/55"><BadgeCheck className="h-4 w-4 shrink-0 text-[#7C3AED]" aria-hidden />Nothing is charged here. Admissions confirms your seat by email first.</p>
            </div>
          </div>
        </aside>
      </Wrap>

      {related.length > 0 && (
        <section className="uap-mist">
          <Wrap className="py-14">
            <h2 className="font-display text-3xl font-semibold text-[#1C1230]">You may also like</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <CourseCard key={r.slug} c={r} />)}</div>
          </Wrap>
        </section>
      )}

      {/* Mobile apply bar */}
      <div className="sticky bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[#7C3AED]/15 bg-white/95 py-3 pl-4 pr-24 backdrop-blur lg:hidden">
        <span><b className="font-display text-2xl text-[#2A1259]">{inr(fee(c))}</b><span className="block text-xs text-[#1C1230]/55">{durationLabel(c.weeks)} · weekends</span></span>
        <button type="button" className="uap-btn" onClick={() => setOpen(true)}>Apply</button>
      </div>

      <EnrollDialog course={c} open={open} onOpenChange={setOpen} />
    </UniShell>
  );
}
