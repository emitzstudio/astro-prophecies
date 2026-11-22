// Puja & Homam section of Astro Prophecies: its section bar, garland, link band and shared parts.
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowRight, CalendarDays, Clock, Home, Info, MapPin, Menu, ScrollText, Users } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { VENUES, type Puja } from "@/data/puja";
import { closesAt, countdown, inr, shortDate, tithiLine, useNow, usePujaBookings, type PDay } from "@/lib/puja";
import { RitualArt, Toran, Rosette } from "./PujaArt";
import { disclaim } from "@/config/disclaimer";

export const BASE = "/puja-homam";
export const NAV: [string, string][] = [
  ["Home", BASE],
  ["Pujas & Homams", `${BASE}/pujas`],
  ["Chadhava", `${BASE}/chadhava`],
  ["Pandit at home", `${BASE}/pandit`],
  ["Festival calendar", `${BASE}/calendar`],
  ["Puja guide", `${BASE}/guide`],
];

export function usePujaTitle(title: string) {
  useEffect(() => { document.title = `${title} | Astro Prophecies`; }, [title]);
}

export function Wrap({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
}

function Mark({ className }: { className?: string }) {
  return (
    <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#F7B32B] to-[#E0541A] text-[#3A0F04] shadow-[0_0_24px_-4px_rgba(247,179,43,0.7)]", className)}>
      <span className="pj-deva text-2xl leading-none">ॐ</span>
    </span>
  );
}

function Header() {
  const { list } = usePujaBookings();
  const [open, setOpen] = useState(false);
  const count = list.filter((b) => b.status !== "Cancelled").length;
  const link = ({ isActive }: { isActive: boolean }) =>
    cn("relative whitespace-nowrap px-1 py-2 text-[0.9rem] font-semibold transition-colors", isActive ? "text-[#F7B32B]" : "text-[#FFF1DC]/80 hover:text-[#FFF1DC]");
  return (
    // Sits under the Astro Prophecies header, so the master logo, menus and Home stay one tap away.
    <header className="z-30 lg:sticky lg:top-[var(--nav-h)]">
      <div className="pj-night border-b border-[#F6CF6A]/15">
        <Wrap className="flex h-14 items-center gap-3">
          <Link to="/" aria-label="Astro Prophecies home" title="Astro Prophecies home"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#FFF1DC]/80 ring-1 ring-[#F6CF6A]/30 transition-colors hover:bg-white/10 hover:text-[#F7B32B]">
            <Home className="h-[18px] w-[18px]" aria-hidden />
          </Link>
          <span aria-hidden className="h-6 w-px shrink-0 bg-[#F6CF6A]/25" />
          <Link to={BASE} className="flex min-w-0 items-center gap-2.5" aria-label="Puja & Homam home">
            <Mark className="h-9 w-9" />
            <span className="min-w-0 whitespace-nowrap leading-none">
              <span className="block font-display text-xl font-semibold text-[#FFF1DC]">Puja &amp; Homam</span>
              <span className="flex items-center gap-1 text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-[#F6CF6A]/80">
                by <img src="/brand/core-96.webp" alt="" className="h-3.5 w-3.5 rounded-full" /> Astro Prophecies
              </span>
            </span>
          </Link>
          <nav className="ml-auto hidden items-center gap-5 2xl:flex" aria-label="Puja & Homam">
            {NAV.slice(1).map(([l, p]) => <NavLink key={p} to={p} className={link}>{l}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-2 2xl:ml-4">
            <Link to={`${BASE}/bookings`} className="relative hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-[#FFF1DC]/85 hover:bg-white/10 sm:inline-flex">
              <ScrollText className="h-4 w-4" aria-hidden /> My bookings
              {count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#F7B32B] px-1 text-[0.7rem] font-bold text-[#3A0F04]">{count}</span>}
            </Link>
            <Link to={`${BASE}/pujas`} className="btn-marigold px-4 py-2 text-sm max-md:!hidden">Book a puja</Link>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger className="grid h-10 w-10 place-items-center rounded-full text-[#FFF1DC] hover:bg-white/10 2xl:hidden" aria-label="Puja & Homam sections">
                <Menu className="h-5 w-5" />
                {count > 0 && <span className="sr-only">{count} bookings</span>}
              </SheetTrigger>
              <SheetContent side="right" className="pj-night w-[86vw] max-w-sm overflow-y-auto border-l border-[#F6CF6A]/20 p-0 text-[#FFF1DC]">
                <SheetTitle className="sr-only">Puja &amp; Homam menu</SheetTitle>
                <div className="flex items-center gap-2.5 p-5"><Mark /><span className="font-display text-2xl font-semibold">Puja &amp; Homam</span></div>
                <Toran />
                <nav className="flex flex-col p-3" aria-label="Puja & Homam">
                  {[...NAV, ["My bookings", `${BASE}/bookings`] as [string, string]].map(([l, p]) => (
                    <NavLink key={p} to={p} end={p === BASE} onClick={() => setOpen(false)}
                      className={({ isActive }) => cn("flex items-center justify-between rounded-xl px-4 py-3 font-semibold", isActive ? "bg-[#F7B32B]/15 text-[#F7B32B]" : "text-[#FFF1DC]/85 hover:bg-white/5")}>
                      {l}
                      {l === "My bookings" && count > 0 && <span className="rounded-full bg-[#F7B32B] px-2 text-xs font-bold text-[#3A0F04]">{count}</span>}
                    </NavLink>
                  ))}
                </nav>
                <div className="p-5">
                  <Link to={`${BASE}/pujas`} onClick={() => setOpen(false)} className="btn-marigold w-full">Book a puja</Link>
                  <Link to="/" onClick={() => setOpen(false)} className="mt-4 flex items-center justify-center gap-2 rounded-full border border-[#F6CF6A]/25 py-2.5 text-sm font-semibold text-[#FFF1DC]/85 hover:bg-white/5">
                    <img src="/brand/core-96.webp" alt="" className="h-5 w-5 rounded-full" /> Astro Prophecies home
                  </Link>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </Wrap>
      </div>
      <Toran className="-mt-px h-7 bg-transparent drop-shadow-[0_3px_3px_rgba(58,15,4,0.25)]" />
    </header>
  );
}

function Footer() {
  const cols: [string, [string, string][]][] = [
    ["Book", [["Pujas & Homams", `${BASE}/pujas`], ["Chadhava offerings", `${BASE}/chadhava`], ["Pandit at home", `${BASE}/pandit`], ["My bookings", `${BASE}/bookings`]]],
    ["Learn", [["Festival calendar", `${BASE}/calendar`], ["Puja guide", `${BASE}/guide`], ["Samagri checklist", `${BASE}/guide#samagri`], ["Glossary", `${BASE}/guide#glossary`]]],
    ["Also on Astro Prophecies", [["Today's Panchang", "/panchang"], ["Remedies Centre", "/remedies"], ["Puja essentials in the Shop", "/shop/c/puja"], ["Free Kundli", "/software/astrology"]]],
  ];
  return (
    <section className="pj-night" aria-label="Puja & Homam links">
      <div className="pj-rule" />
      <Wrap className="grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5"><Mark /><span className="font-display text-3xl font-semibold">Puja &amp; Homam</span></div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#FFF1DC]/70">Vedic rites performed in your name by priests in India's temple cities, with dates taken from the Panchang and prices confirmed before you pay.</p>
          <p className="pj-deva mt-5 text-lg text-[#F6CF6A]/90">सर्वे भवन्तु सुखिनः</p>
          <p className="text-xs text-[#FFF1DC]/55">May all beings be happy.</p>
        </div>
        {cols.map(([h, links]) => (
          <div key={h}>
            <h3 className="pj-eyebrow">{h}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {links.map(([l, p]) => <li key={p}><Link to={p} className="text-[#FFF1DC]/75 hover:text-[#F7B32B]">{l}</Link></li>)}
            </ul>
          </div>
        ))}
      </Wrap>
    </section>
  );
}

const PUJA_DISCLAIMER = disclaim("A puja is an act of faith. We describe what tradition says about each rite but promise no outcome, and nothing here replaces medical, legal or financial advice. Prices are indicative until confirmed in writing. We never perform rites intended to harm or control anyone.");

/** Puja & Homam lives inside the Astro Prophecies site: master header, sidebar and footer around its own section bar. */
export function PujaShell({ children }: { children: ReactNode }) {
  return (
    <PageShell title={false} disclaimer={PUJA_DISCLAIMER}>
      {/* --pj-top: where in-page sticky bars start (below the master bar, plus the Puja bar on large screens). */}
      <div className="pj-world flex flex-col font-sans [--pj-top:var(--nav-h)] lg:[--pj-top:calc(var(--nav-h)+80px)]">
        <Header />
        <div className="-mt-7">{children}</div>
        <Footer />
      </div>
    </PageShell>
  );
}

/* ───────── Shared parts ───────── */

export function SectionHead({ eyebrow, title, sub, action, dark, center }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; action?: ReactNode; dark?: boolean; center?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-4 md:flex-row md:items-end md:justify-between", center && "items-center text-center md:flex-col md:items-center")}>
      <div className={cn("max-w-2xl", center && "mx-auto")}>
        {eyebrow && <p className="pj-eyebrow flex items-center gap-2" style={center ? { justifyContent: "center" } : undefined}><Rosette className="h-4 w-4" /> {eyebrow}</p>}
        <h2 className={cn("mt-2 font-display text-4xl font-semibold leading-[1.05] md:text-5xl", dark ? "text-[#FFF1DC]" : "text-[#3B1408]")}>{title}</h2>
        {sub && <p className={cn("mt-3 text-[1.02rem] leading-relaxed", dark ? "text-[#FFF1DC]/72" : "text-[#3B1408]/72")}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Countdown({ day, className, dark }: { day: PDay; className?: string; dark?: boolean }) {
  const now = useNow();
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", dark ? "text-[#F6CF6A]" : "text-[#B3261E]", className)}>
      <Clock className="h-3.5 w-3.5" aria-hidden /> Booking closes in {countdown(closesAt(day), now)}
    </span>
  );
}

export function LaunchNote({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed", dark ? "bg-white/5 text-[#FFF1DC]/70" : "bg-[#F7B32B]/12 text-[#5A1D0A]/85", className)}>
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>Prices are indicative while bookings open. You send a request, our team confirms the temple, priest and final price in writing, and only then do you pay by UPI or bank transfer.</span>
    </p>
  );
}

export function KindBadge({ kind, className }: { kind: string; className?: string }) {
  return <span className={cn("rounded-full bg-[#1A0805]/70 px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-[#F6CF6A] backdrop-blur", className)}>{kind}</span>;
}

export function PujaCard({ puja, day, className, style }: { puja: Puja; day?: PDay; className?: string; style?: React.CSSProperties }) {
  const v = VENUES[puja.venue];
  return (
    <Link to={`${BASE}/p/${puja.slug}`} style={style} className={cn("pj-card pj-lift group flex flex-col overflow-hidden", className)}>
      <div className="relative aspect-[16/10] overflow-hidden">
        <RitualArt symbol={puja.symbol} tone={puja.tone} className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]" />
        <KindBadge kind={puja.kind} className="absolute left-3 top-3" />
        {puja.popular && <span className="absolute right-3 top-3 rounded-full bg-[#F7B32B] px-2.5 py-1 text-[0.68rem] font-bold text-[#3A0F04]">Often booked</span>}
        {day && (
          <span className="absolute bottom-3 left-3 rounded-lg bg-[#FFF6E6] px-2.5 py-1 text-xs font-bold text-[#7A1A0E] shadow">
            {shortDate(day)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold text-[#B3261E]">{day ? tithiLine(day) : puja.occasion}</p>
        <h3 className="mt-1 font-display text-2xl font-semibold leading-tight text-[#3B1408]">{puja.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-[#3B1408]/70">{puja.line}</p>
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#3B1408]/65">
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{v.city}</span>
          <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" aria-hidden />{puja.priests} priests</span>
          {"choose" in puja.rule && <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden />Your date</span>}
        </div>
        <div className="mt-auto flex items-end justify-between pt-4">
          <span className="text-sm text-[#3B1408]/60">from <span className="font-display text-2xl font-semibold text-[#3B1408]">{inr(puja.price)}</span></span>
          <span className="inline-flex items-center gap-1 text-sm font-bold text-[#B3261E] transition-transform group-hover:translate-x-0.5">View <ArrowRight className="h-4 w-4" /></span>
        </div>
      </div>
    </Link>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="pj-card flex flex-col items-center p-10 text-center">
      <Rosette className="h-10 w-10 text-[#EE8A12]" />
      <h3 className="mt-3 font-display text-3xl font-semibold">{title}</h3>
      {children}
    </div>
  );
}
