// University of Astro Prophecies — the Student's Corner of Astro Prophecies: its own bar, footer and shared parts.
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowRight, CalendarDays, Clock, GraduationCap, Home, Menu, Timer } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { UNI, durationLabel, fee, inr, totalHours, type Course } from "@/data/university";
import { Crest } from "./Crest";
import { disclaim } from "@/config/disclaimer";

export const BASE = UNI.base;
export const NAV: [string, string][] = [
  ["Home", BASE],
  ["Certificate courses", `${BASE}/courses?type=certificate`],
  ["Diplomas", `${BASE}/courses?type=diploma`],
  ["PG Diplomas", `${BASE}/courses?type=pg-diploma`],
  ["Sample certificates", `${BASE}/certificates`],
  ["Admissions & fees", `${BASE}/admissions`],
];

/** Shown in the bar only on very wide screens; always in the menu sheet and footer. */
const WIDE_ONLY = new Set([`${UNI.base}/certificates`]);

export function useUniTitle(title: string) {
  useEffect(() => { document.title = `${title} | University of Astro Prophecies`; }, [title]);
}

export function Wrap({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
}

function Wordmark({ small }: { small?: boolean }) {
  return (
    <span className="min-w-0 whitespace-nowrap leading-none">
      <span className="block text-[0.6rem] font-bold uppercase tracking-[0.28em] text-[#7C3AED]/85">University of</span>
      <span className={cn("uap-serif mt-0.5 block font-semibold text-[#2A1259]", small ? "text-[1.05rem]" : "text-[1.05rem] sm:text-xl")}>Astro Prophecies</span>
    </span>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const { search } = useLocation();
  // NavLink ignores the query string, so ?type= links are matched on it explicitly.
  const on = (p: string, isActive: boolean) => isActive && (!p.includes("?") || new URLSearchParams(search).get("type") === new URLSearchParams(p.split("?")[1]).get("type"));
  const link = (p: string) => ({ isActive }: { isActive: boolean }) =>
    cn("relative whitespace-nowrap px-1 py-2 text-[0.9rem] font-semibold transition-colors", on(p, isActive) ? "text-[#7C3AED]" : "text-[#1C1230]/70 hover:text-[#1C1230]", WIDE_ONLY.has(p) && "hidden 2xl:inline");
  return (
    // Sits under the Astro Prophecies header, so the master logo, menus and Home stay one tap away.
    <header className="z-30 lg:sticky lg:top-[var(--nav-h)]">
      <div className="border-b border-[#7C3AED]/12 bg-white/95 backdrop-blur">
        <div className="h-1 bg-gradient-to-r from-[#4C1D95] via-[#8B5CF6] to-[#C9A24B]" />
        <Wrap className="flex h-16 items-center gap-3">
          <Link to="/" aria-label="Astro Prophecies home" title="Astro Prophecies home"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#4C1D95] ring-1 ring-[#7C3AED]/25 transition-colors hover:bg-[#F5F3FF]">
            <Home className="h-[18px] w-[18px]" aria-hidden />
          </Link>
          <span aria-hidden className="h-7 w-px shrink-0 bg-[#7C3AED]/20" />
          <Link to={BASE} className="flex min-w-0 items-center gap-2.5 xl:shrink-0" aria-label="University of Astro Prophecies home">
            <Crest className="h-11" />
            <Wordmark />
          </Link>
          <nav className="ml-auto hidden items-center gap-4 whitespace-nowrap xl:flex" aria-label="University of Astro Prophecies">
            {NAV.slice(1).map(([l, p]) => <NavLink key={p} to={p} className={link(p)}>{l}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-2 xl:ml-4">
            <Link to={`${BASE}/courses`} className="uap-btn shrink-0 whitespace-nowrap !px-4 !py-2 text-sm max-sm:!hidden">
              <GraduationCap className="h-4 w-4" aria-hidden /> Apply now
            </Link>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger className="grid h-10 w-10 place-items-center rounded-full text-[#2A1259] hover:bg-[#F5F3FF] xl:hidden" aria-label="University sections">
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent side="right" className="uap-world w-[86vw] max-w-sm overflow-y-auto p-0">
                <SheetTitle className="sr-only">University of Astro Prophecies menu</SheetTitle>
                <div className="flex items-center gap-2.5 border-b border-[#7C3AED]/12 p-5"><Crest className="h-11" /><Wordmark /></div>
                <nav className="flex flex-col p-3" aria-label="University of Astro Prophecies">
                  {[...NAV, ["My applications", `${BASE}/admissions#applications`] as [string, string]].map(([l, p]) => (
                    <NavLink key={p} to={p} end={p === BASE} onClick={() => setOpen(false)}
                      className={({ isActive }) => cn("rounded-xl px-4 py-3 font-semibold", on(p, isActive) ? "bg-[#F5F3FF] text-[#7C3AED]" : "text-[#1C1230]/80 hover:bg-[#F5F3FF]")}>
                      {l}
                    </NavLink>
                  ))}
                </nav>
                <div className="p-5">
                  <Link to={`${BASE}/courses`} onClick={() => setOpen(false)} className="uap-btn w-full">Browse all courses</Link>
                  <Link to="/" onClick={() => setOpen(false)} className="mt-4 flex items-center justify-center gap-2 rounded-full border border-[#7C3AED]/20 py-2.5 text-sm font-semibold text-[#2A1259] hover:bg-[#F5F3FF]">
                    <img src="/brand/core-96.webp" alt="" className="h-5 w-5 rounded-full" /> Astro Prophecies home
                  </Link>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </Wrap>
      </div>
    </header>
  );
}

function Footer() {
  const cols: [string, [string, string][]][] = [
    ["Programmes", [["Certificate courses", `${BASE}/courses?type=certificate`], ["Diploma courses", `${BASE}/courses?type=diploma`], ["PG Diplomas", `${BASE}/courses?type=pg-diploma`], ["All courses", `${BASE}/courses`], ["Sample certificates", `${BASE}/certificates`]]],
    ["Admissions", [["How to apply", `${BASE}/admissions`], ["Fees", `${BASE}/admissions#fees`], ["Weekend timetable", `${BASE}/admissions#timetable`], ["My applications", `${BASE}/admissions#applications`]]],
    ["Also on Astro Prophecies", [["The Library", "/library"], ["Free Kundli", "/software/astrology"], ["Today's Panchang", "/panchang"], ["Talk to an astrologer", "/chat?with=ai"]]],
  ];
  return (
    <section className="uap-deep" aria-label="University of Astro Prophecies links">
      <Wrap className="grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3"><Crest className="h-14" /><span className="uap-serif text-xl font-semibold leading-tight">University of<br />Astro Prophecies</span></div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#F5F3FF]/70">The University of Astro Prophecies — certificate, diploma and postgraduate-level diploma programmes in the astrological and occult sciences, taught live on weekends.</p>
          <p className="pj-deva mt-5 text-lg text-[#E9D9A6]">{UNI.motto}</p>
          <p className="text-xs text-[#F5F3FF]/55">{UNI.mottoEn}</p>
        </div>
        {cols.map(([h, links]) => (
          <div key={h}>
            <h3 className="uap-eyebrow">{h}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {links.map(([l, p]) => <li key={p}><Link to={p} className="text-[#F5F3FF]/75 hover:text-white">{l}</Link></li>)}
            </ul>
          </div>
        ))}
      </Wrap>
      <Wrap className="border-t border-white/10 py-5 text-xs text-[#F5F3FF]/55">
        Admissions: <a href={`mailto:${UNI.email}`} className="font-semibold text-[#E9D9A6] hover:underline">{UNI.email}</a>
      </Wrap>
    </section>
  );
}

export const UNI_DISCLAIMER = disclaim("The University of Astro Prophecies is the learning wing of Astro Prophecies, not a university recognised by the UGC or any government body. Certificates, diplomas and designations are issued by Astro Prophecies to recognise completed study; they are not academic degrees or licences. Astrology is a traditional practice taught for reflection and guidance, not a science that can promise outcomes.");

/** The Student's Corner lives inside the Astro Prophecies site: master header, sidebar and footer around its own university bar. */
export function UniShell({ children }: { children: ReactNode }) {
  return (
    <PageShell title={false} disclaimer={UNI_DISCLAIMER}>
      <div className="uap-world flex flex-col font-sans">
        <Header />
        {children}
        <Footer />
      </div>
    </PageShell>
  );
}

/* ───────── Shared parts ───────── */

export function SectionHead({ eyebrow, title, sub, action, center, dark }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; action?: ReactNode; center?: boolean; dark?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-4 md:flex-row md:items-end md:justify-between", center && "items-center text-center md:flex-col md:items-center")}>
      <div className={cn("max-w-2xl", center && "mx-auto")}>
        {eyebrow && <p className="uap-eyebrow">{eyebrow}</p>}
        <h2 className={cn("mt-2 font-display text-4xl font-semibold leading-[1.05] md:text-5xl", dark ? "text-white" : "text-[#1C1230]")}>{title}</h2>
        {sub && <p className={cn("mt-3 text-[1.02rem] leading-relaxed", dark ? "text-[#F5F3FF]/75" : "text-[#1C1230]/70")}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export const KIND_LABEL: Record<Course["kind"], string> = { certificate: "Certificate", diploma: "Diploma", "pg-diploma": "PG Diploma" };

export function KindBadge({ c, className }: { c: Course; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-[0.66rem] font-bold uppercase tracking-[0.14em]",
      c.kind === "pg-diploma" ? "bg-[#C9A24B] text-[#2A1259]" : c.kind === "diploma" ? "bg-[#2A1259] text-[#E9D9A6]" : "bg-[#F5F3FF] text-[#6D28D9]", className)}>
      {KIND_LABEL[c.kind]} · {c.level}
    </span>
  );
}

export function CourseCard({ c, className, style }: { c: Course; className?: string; style?: React.CSSProperties }) {
  return (
    <Link to={`${BASE}/course/${c.slug}`} style={style} className={cn("uap-card uap-lift group flex flex-col overflow-hidden", className)}>
      <div className="relative aspect-[16/9] overflow-hidden bg-[#F5F3FF]">
        <img src={c.banner} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1230]/55 via-transparent to-transparent" />
        <KindBadge c={c} className="absolute left-3 top-3 shadow-sm" />
        <span className="uap-serif absolute bottom-2.5 right-3 rounded-md bg-white/90 px-2 py-0.5 text-[0.7rem] font-bold text-[#4C1D95]">{c.code}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
      <h3 className=" font-display text-[1.55rem] font-semibold leading-[1.1] text-[#1C1230]">{c.name}</h3>
      <p className="mt-2 line-clamp-2 text-sm text-[#1C1230]/65">{c.line}</p>
      {c.designation && <p className="mt-2 text-xs font-semibold text-[#8E6B22]">Designation: {c.designation}</p>}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-[#1C1230]/65">
        <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />{durationLabel(c.weeks)}</span>
        <span className="inline-flex items-center gap-1"><Timer className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />{totalHours(c)} hours</span>
        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden />Sat {c.sat}h · Sun {c.sun}h</span>
      </div>
      <div className="mt-auto flex items-end justify-between border-t border-[#7C3AED]/10 pt-4 [margin-top:max(1rem,auto)]">
        <span className="font-display text-[1.7rem] font-semibold leading-none text-[#2A1259]">{inr(fee(c))}</span>
        <span className="inline-flex items-center gap-1 text-sm font-bold text-[#7C3AED] transition-transform group-hover:translate-x-0.5">View course <ArrowRight className="h-4 w-4" /></span>
      </div>
      </div>
    </Link>
  );
}
