import { useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { Mail, MailCheck, Search, Send, Trash2, Wallet } from "lucide-react";
import { UniShell, Wrap, SectionHead, BASE, useUniTitle } from "@/components/university/UniShell";
import { BATCHES, COURSES, FEE_TIERS, UNI, applications, classTime, courseBySlug, durationLabel, fee, inr } from "@/data/university";

const STEPS: [typeof Search, string, string][] = [
  [Search, "Choose a course", "Read the syllabus, hours and fee on the course page."],
  [Send, "Apply online", "Pick a batch and start date. Your application is saved and you email it to admissions with one tap."],
  [MailCheck, "Get confirmation", "Admissions replies within two working days to confirm your seat and the batch dates."],
  [Wallet, "Pay & join", "Pay by UPI or bank transfer using the details in the email. Class links follow before the first Saturday."],
];

export default function UniAdmissions() {
  useUniTitle("Admissions & fees");
  const apps = useSyncExternalStore(applications.subscribe, applications.read, () => []);
  return (
    <UniShell>
      <section className="uap-mist border-b border-[#7C3AED]/10">
        <Wrap className="py-10">
          <nav className="text-sm text-[#1C1230]/55" aria-label="Breadcrumb"><Link to={BASE} className="hover:text-[#7C3AED]">University</Link> / Admissions</nav>
          <h1 className="mt-2 font-display text-5xl font-semibold text-[#1C1230]">Admissions & fees</h1>
          <p className="mt-2 max-w-2xl text-[#1C1230]/65">Four steps, one fixed fee table and weekend-only classes. Nothing is charged on this website.</p>
        </Wrap>
      </section>

      <Wrap className="py-12">
        <ol className="grid gap-4 md:grid-cols-4">
          {STEPS.map(([I, t, d], i) => (
            <li key={t} className="uap-card relative p-5">
              <span className="uap-serif absolute right-4 top-3 text-4xl font-semibold text-[#C4B5FD]/60">{i + 1}</span>
              <I className="h-6 w-6 text-[#7C3AED]" aria-hidden />
              <h2 className="mt-3 font-display text-xl font-semibold text-[#1C1230]">{t}</h2>
              <p className="mt-1 text-sm leading-relaxed text-[#1C1230]/70">{d}</p>
            </li>
          ))}
        </ol>
      </Wrap>

      <section id="fees" className="scroll-mt-40">
        <Wrap className="pb-14">
          <SectionHead eyebrow="Fees" title="Fee table" sub="The fee depends only on how long a course runs. No course is longer than 12 months." />
          <div className="uap-card mt-6 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="bg-[#FBFAFF] text-xs uppercase tracking-[0.12em] text-[#1C1230]/55">
                <tr><th className="px-5 py-3">Course length</th><th className="px-5 py-3">Fee</th><th className="px-5 py-3">Courses</th></tr>
              </thead>
              <tbody className="divide-y divide-[#7C3AED]/10">
                {FEE_TIERS.map((t) => (
                  <tr key={t.fee}>
                    <td className="px-5 py-4 font-semibold text-[#1C1230]">{t.label}</td>
                    <td className="px-5 py-4 font-display text-2xl font-semibold text-[#2A1259]">{inr(t.fee)}</td>
                    <td className="px-5 py-4 text-[#1C1230]/70">
                      {COURSES.filter((c) => fee(c) === t.fee).map((c, i, a) => (
                        <span key={c.slug}><Link to={`${BASE}/course/${c.slug}`} className="hover:text-[#7C3AED]">{c.code}</Link>{i < a.length - 1 ? ", " : ""}</span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Wrap>
      </section>

      <section id="timetable" className="uap-mist scroll-mt-40">
        <Wrap className="py-14">
          <SectionHead eyebrow="Timetable" title="Weekend timetable" sub="All classes are live online, in IST. Saturday and Sunday only; every class is 1 hour." />
          <div className="uap-card mt-6 overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="bg-[#FBFAFF] text-xs uppercase tracking-[0.12em] text-[#1C1230]/55">
                <tr><th className="px-5 py-3">Course</th><th className="px-5 py-3">Length</th>{BATCHES.map((b) => <th key={b.id} className="px-5 py-3">{b.label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#7C3AED]/10">
                {COURSES.map((c) => (
                  <tr key={c.slug}>
                    <td className="px-5 py-3"><Link to={`${BASE}/course/${c.slug}`} className="font-semibold text-[#1C1230] hover:text-[#7C3AED]"><span className="uap-serif mr-2 text-xs text-[#7C3AED]">{c.code}</span>{c.name.split(":")[0]}</Link></td>
                    <td className="whitespace-nowrap px-5 py-3 text-[#1C1230]/70">{durationLabel(c.weeks)}</td>
                    {BATCHES.map((b) => (
                      <td key={b.id} className="whitespace-nowrap px-5 py-3 text-[#1C1230]/70">Sat {classTime(b.start, c.sat)}<br />Sun {classTime(b.start, c.sun)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Wrap>
      </section>

      <section id="applications" className="scroll-mt-40">
        <Wrap className="py-14">
          <SectionHead eyebrow="On this device" title="My applications" sub="Applications are kept in this browser until admissions confirms them by email." />
          {apps.length === 0 ? (
            <div className="uap-card mt-6 p-8 text-center">
              <p className="font-display text-2xl font-semibold text-[#1C1230]">No applications yet</p>
              <Link to={`${BASE}/courses`} className="uap-btn mt-4 inline-flex">Browse courses</Link>
            </div>
          ) : (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {apps.map((a) => {
                const c = courseBySlug(a.slug);
                const body = encodeURIComponent(`Application ${a.id}\nCourse: ${c?.name ?? a.slug}\nName: ${a.name}\nEmail: ${a.email}\nPhone: ${a.phone}\nBatch: ${a.batch}\nStart: ${a.start}`);
                return (
                  <li key={a.id} className="uap-card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="uap-serif text-xs font-semibold text-[#7C3AED]">{a.id}</p>
                        <p className="font-display text-xl font-semibold text-[#1C1230]">{c?.name ?? a.slug}</p>
                        <p className="mt-1 text-sm text-[#1C1230]/65">{a.name} · {a.batch} · starts {a.start}</p>
                      </div>
                      <button type="button" aria-label="Remove application" className="rounded-full p-2 text-[#1C1230]/45 hover:bg-[#F5F3FF] hover:text-[#6D28D9]" onClick={() => applications.remove(a.id)}><Trash2 className="h-4 w-4" /></button>
                    </div>
                    <a className="uap-btn-ghost mt-4 text-sm" href={`mailto:${UNI.email}?subject=${encodeURIComponent(`Admission application ${a.id}`)}&body=${body}`}><Mail className="h-4 w-4" aria-hidden /> Email admissions again</a>
                  </li>
                );
              })}
            </ul>
          )}
        </Wrap>
      </section>

      <section className="uap-mist">
        <Wrap className="grid gap-4 py-14 md:grid-cols-3">
          {[
            ["Attendance", "A certificate needs at least 75% attendance and a pass in the final assessment. Recordings help you catch up but do not count as attendance."],
            ["Batch changes & refunds", "The terms for changing batch or withdrawing are written in your confirmation email, so you can read them before you pay anything."],
            ["Questions", `Write to ${UNI.email} with the course code in the subject line and admissions will reply.`],
          ].map(([t, d]) => (
            <div key={t} className="uap-card p-5">
              <h3 className="font-display text-xl font-semibold text-[#1C1230]">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1C1230]/70">{d}</p>
            </div>
          ))}
        </Wrap>
      </section>
    </UniShell>
  );
}
