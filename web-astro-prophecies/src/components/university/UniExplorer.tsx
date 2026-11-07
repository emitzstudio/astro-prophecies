import { Link } from "react-router-dom";
import { ArrowRight, Award, ChevronDown, GraduationCap, ScrollText } from "lucide-react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { Accordion, AccordionContent, AccordionItem } from "@/components/ui/accordion";
import { Certificate } from "./Certificate";
import { BASE, SectionHead, Wrap } from "./UniShell";
import { COURSES, FEE_TIERS, durationLabel, fee, inr, nextBatch, fmtDate, type Course } from "@/data/university";

const certs = COURSES.filter((c) => c.kind === "certificate");
const diplomas = COURSES.filter((c) => c.kind === "diploma");
const pgs = COURSES.filter((c) => c.kind === "pg-diploma");
const sample = COURSES.find((c) => c.code === "DVA") ?? diplomas[0];

function Trigger({ title, count, icon: I }: { title: string; count: string; icon: typeof Award }) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger className="group flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-left outline-none transition-colors hover:bg-[#F5F3FF] focus-visible:ring-2 focus-visible:ring-[#7C3AED] data-[state=open]:bg-[#F5F3FF]">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#7C3AED]/10 text-[#7C3AED]"><I className="h-5 w-5" aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <b className="block font-display text-[1.45rem] font-semibold leading-tight text-[#1C1230]">{title}</b>
          <span className="text-sm text-[#1C1230]/60">{count}</span>
        </span>
        <ChevronDown className="h-5 w-5 shrink-0 text-[#7C3AED] transition-transform duration-300 group-data-[state=open]:rotate-180" aria-hidden />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function Rows({ list }: { list: Course[] }) {
  return (
    <ul className="ml-[1.35rem] border-l-2 border-[#7C3AED]/20 pl-3 sm:ml-[2.2rem] sm:pl-5">
      {list.map((c) => (
        <li key={c.slug}>
          <Link to={`${BASE}/course/${c.slug}`} className="group flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-[#F5F3FF]">
            <span className="min-w-0 flex-1">
              <b className="block text-[0.98rem] leading-snug text-[#1C1230] group-hover:text-[#6D28D9]">{c.name}</b>
              <span className="text-[0.82rem] text-[#1C1230]/60">{c.code} · {c.level} · {durationLabel(c.weeks)}</span>
            </span>
            <span className="shrink-0 text-sm font-bold text-[#6D28D9]">{inr(fee(c))}</span>
            <ArrowRight className="hidden h-4 w-4 shrink-0 text-[#7C3AED] transition-transform group-hover:translate-x-1 sm:block" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function UniExplorer() {
  const item = "rounded-2xl border border-[#7C3AED]/12 bg-white data-[state=open]:shadow-[0_18px_40px_-28px_rgba(42,18,89,0.5)]";
  return (
    <section className="border-y border-[#7C3AED]/10 bg-[#FBFAFF]">
      <Wrap className="py-14">
        <SectionHead eyebrow="Explore" title={<>Everything at the University, <span className="italic text-[#7C3AED]">one place</span></>} sub="Open a section to see the courses, a sample certificate and how admission works." />
        <Accordion type="single" collapsible defaultValue="cert" className="mx-auto mt-8 grid max-w-4xl gap-3">
          <AccordionItem value="cert" className={item}>
            <Trigger title="Certificate courses" count={`${certs.length} subjects · 8–12 weeks · ${inr(fee(certs[0]))} each`} icon={Award} />
            <AccordionContent className="pb-4"><Rows list={certs} /></AccordionContent>
          </AccordionItem>
          <AccordionItem value="dip" className={item}>
            <Trigger title="Diploma courses" count={`${diplomas.length} diplomas · 6–9 months`} icon={GraduationCap} />
            <AccordionContent className="pb-4"><Rows list={diplomas} /></AccordionContent>
          </AccordionItem>
          <AccordionItem value="pg" className={item}>
            <Trigger title="PG Diploma courses" count={`${pgs.length} year-long diplomas · ${inr(fee(pgs[0]))}`} icon={GraduationCap} />
            <AccordionContent className="pb-4"><Rows list={pgs} /></AccordionContent>
          </AccordionItem>
          <AccordionItem value="sample" className={item}>
            <Trigger title="Sample certificate" count="What you receive after the assessment" icon={ScrollText} />
            <AccordionContent className="px-4 pb-5 sm:px-6">
              <div className="mx-auto max-w-xl"><Certificate course={sample} name="Ananya Sharma" /></div>
              <div className="mt-4 text-center">
                <Link to={`${BASE}/certificates`} className="uap-btn-ghost text-sm">View all sample certificates <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </div>
              <p className="mt-3 text-center text-xs text-[#1C1230]/55">Certificates are issued by Astro Prophecies. They are not degrees and are not recognised by the UGC or any government body.</p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="fees" className={item}>
            <Trigger title="Admission & fees" count={`Fees from ${inr(FEE_TIERS[0].fee)} · next batch ${fmtDate(nextBatch())}`} icon={ScrollText} />
            <AccordionContent className="px-4 pb-5 sm:px-6">
              <div className="grid gap-3 sm:grid-cols-2">
                {FEE_TIERS.map((t) => (
                  <div key={t.fee} className="flex items-center justify-between rounded-xl bg-[#FBFAFF] px-4 py-3 ring-1 ring-[#7C3AED]/10">
                    <span className="text-sm font-semibold text-[#1C1230]/75">{t.label}</span>
                    <span className="font-display text-2xl font-semibold text-[#2A1259]">{inr(t.fee)}</span>
                  </div>
                ))}
              </div>
              <ol className="mt-4 space-y-1.5 text-[0.95rem] text-[#1C1230]/75">
                <li><b className="text-[#2A1259]">1.</b> Pick a course and a Saturday–Sunday batch.</li>
                <li><b className="text-[#2A1259]">2.</b> Send your application. Nothing is charged on this website.</li>
                <li><b className="text-[#2A1259]">3.</b> The admissions team confirms your seat by email and shares payment details.</li>
              </ol>
              <div className="mt-4"><Link to={`${BASE}/admissions`} className="uap-btn text-sm">Admissions & fees <ArrowRight className="h-4 w-4" aria-hidden /></Link></div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Wrap>
    </section>
  );
}
