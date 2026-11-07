import { ConsultDemo } from "@/components/home/ConsultDemo";
import { VisitorCount } from "@/components/home/VisitorCount";
import { HomeFilms } from "@/components/home/HomeFilms";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Calculator, HandHeart, ScrollText, MoonStar, HelpCircle, HeartHandshake, Sparkles, Star, ShoppingBag, GraduationCap } from "lucide-react";
import { PageShell, Container, SectionTitle } from "@/components/layout/PageShell";
import { SoftwareDock } from "@/components/home/SoftwareDock";
import { SkyNow } from "@/components/home/SkyNow";
import { SoftwareShowcase } from "@/components/home/SoftwareShowcase";
import { Sparkle } from "@/components/ornaments";
import { FAMOUS } from "@/data/famous";
import PHOTOS from "@/data/famous-photos.json";
import { NATIONS, type Nation } from "@/data/nations";
import { PARTIES } from "@/data/parties";
import { Badge, Flag, StateMap } from "@/components/ChartBadge";
import { STATE_MAPS } from "@/data/state-maps";
import { LADDER } from "@/data/remedies";
import { computePanchang } from "@/lib/astro/panchang";
import { useHomeCity } from "@/lib/useCity";
import { Initials } from "@/components/Initials";
import { isLocked } from "@/config/locked";
import { cn } from "@/lib/utils";

type Door = { to: string; icon: typeof MoonStar; title: string; caption: string };

// Each title gets its own colour on the dark ribbon (no blue or indigo).
/** A ribbon doorway; closed sections (src/config/locked.ts) render as dim, unclickable text. */
function DoorLink({ to, ...rest }: { to: string; tabIndex?: number; className: string; style: React.CSSProperties; children: React.ReactNode }) {
  if (!isLocked(to)) return <Link to={to} {...rest} />;
  return <span aria-disabled="true" title="Opening soon" className={cn(rest.className, "pointer-events-none opacity-45")} style={rest.style}>{rest.children}</span>;
}

const DOOR_COLORS = ["#F2D58A", "#FF9A5C", "#FFB3C1", "#9FE3C2", "#F7B32B", "#FFF3DC", "#F58A7A", "#D7E88F"];

function Doorways() {
  const [city] = useHomeCity();
  const p = useMemo(() => computePanchang(new Date(), city.lat, city.lon, city.tz), [city]);
  const doors: Door[] = [
    { to: "/panchang", icon: MoonStar, title: "Today's Panchang", caption: `${p.tithi.paksha} ${p.tithi.name} · ${p.nakshatra.name}` },
    { to: "/software/prashna", icon: HelpCircle, title: "Prashna", caption: "Tajik & KP horary" },
    { to: "/software/matching", icon: HeartHandshake, title: "Kundli Matching", caption: "Ashtakoota · 36 gunas" },
    { to: "/tarot", icon: Sparkles, title: "Tarot", caption: "Draw cards · fair shuffle" },
    { to: "/famous", icon: Star, title: "Important Charts", caption: "People · countries · parties" },
    { to: "/remedies", icon: HandHeart, title: "Remedies Centre", caption: "Free remedies first" },
    { to: "/shop", icon: ShoppingBag, title: "Shop", caption: "Opening soon" },
    { to: "/university", icon: GraduationCap, title: "Student's Corner", caption: "Weekend courses · certificates" },
  ];
  const run = (copy: number) => doors.map((d, i) => (
    <li key={`${copy}-${d.to}`} className="flex shrink-0 items-center">
      <DoorLink to={d.to} tabIndex={copy ? -1 : undefined} className="group flex items-center gap-2 px-4 py-1 outline-none sm:px-6" style={{ color: DOOR_COLORS[i % DOOR_COLORS.length] }}>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 shadow-[0_0_14px_-2px_currentColor] transition-transform duration-300 group-hover:scale-110">
          <d.icon className="h-4 w-4" strokeWidth={2.2} aria-hidden />
        </span>
        <span className="font-display text-lg font-semibold leading-none tracking-tight underline-offset-4 group-hover:underline group-focus-visible:underline sm:text-xl">{d.title}</span>
        <span className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F6E9CC]/60 md:inline">{d.caption}</span>
      </DoorLink>
      <Sparkle size={10} className="shrink-0 text-gold/70" />
    </li>
  ));
  return (
    <nav aria-label="Popular" className="relative z-10 overflow-hidden border-y border-gold/40 bg-[#072B21] py-2.5">
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#072B21] to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#072B21] to-transparent" />
      <div className="door-crawl flex w-max">
        <ul className="flex">{run(0)}</ul>
        <ul className="flex" aria-hidden>{run(1)}</ul>
      </div>
    </nav>
  );
}

/** Mounts its children after the first paint, so the hero is drawn before the below-the-fold sections are computed. */
function AfterFirstPaint({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const go = () => setReady(true);
    if (w.requestIdleCallback) { const id = w.requestIdleCallback(go, { timeout: 1500 }); return () => (window as Window & { cancelIdleCallback?: (n: number) => void }).cancelIdleCallback?.(id); }
    const id = window.setTimeout(go, 300);
    return () => window.clearTimeout(id);
  }, []);
  return ready ? <>{children}</> : <div aria-hidden className="min-h-[2400px]" />;
}

export default function Index() {
  return (
    <PageShell top={<SoftwareDock />}>
      <SkyNow />
      <AfterFirstPaint>
      <Doorways />
      <HomeFilms />
      <ConsultDemo />

      <SoftwareShowcase />

      {/* Remedy ladder teaser */}
      <section aria-labelledby="ladder-h" className="band-cosmic py-14">
        <Container>
          <SectionTitle light title="Free remedies come first" sub="Our Remedy Ladder starts with conduct and mantra — gemstones come last, with caution." action={<Link to="/remedies" className="btn-outline-gold">Open Remedies Centre <ArrowRight className="h-4 w-4" /></Link>} />
          <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {LADDER.map((r) => (
              <li key={r.step}>
                <Link to="/remedies" className="group block overflow-hidden rounded-2xl border border-gold/40 bg-white/[0.05] transition-all hover:-translate-y-1 hover:border-gold">
                  <span className="relative block aspect-[4/5] overflow-hidden">
                    <img src={`/remedies/${r.step}.webp`} alt="" loading="lazy" width={480} height={600} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#03261c] via-[#03261c]/30 to-transparent" />
                    <span className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-gold bg-cosmic-deep/80 font-display text-lg font-semibold text-gold-soft">{r.step}</span>
                    <span className="absolute inset-x-0 bottom-0 p-3 text-center">
                      <span className="block font-semibold leading-tight text-cream">{r.name}</span>
                      <span className="mt-0.5 block text-xs text-cream/75">{r.line}</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Important charts */}
      <section aria-labelledby="important-h" className="band-cream py-9">
        <Container>
          <SectionTitle title="Important Charts" sub="Documented dates only. No predictions about real people." />
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-3">
            {([
              ["Famous Charts", "/famous", "All famous charts", FAMOUS.slice(0, 3).map((f) => ({ key: f.slug, to: `/famous/${f.slug}`, name: f.name, meta: `${f.born.slice(0, 4)} – ${f.died.slice(0, 4)}`, icon: (PHOTOS as Record<string, { src: string }>)[f.slug] ? <img src={(PHOTOS as Record<string, { src: string }>)[f.slug].src} alt={`Portrait of ${f.name}`} loading="lazy" className="h-9 w-9 rounded-full object-cover object-top ring-1 ring-gold/70" /> : <Initials name={f.name} className="h-9 w-9 text-xs" /> }))],
              ["Countries & States", "/nations", "All countries & states", ["india", "usa", "tamil-nadu"].map((sl) => NATIONS.find((n) => n.slug === sl)).filter((n): n is Nation => Boolean(n)).map((n) => ({ key: n.slug, to: `/nations/${n.slug}`, name: n.name, meta: n.date.slice(0, 4), icon: STATE_MAPS[n.slug] ? <StateMap slug={n.slug} name={n.name} className="h-9 w-9 text-plum" /> : <Flag slug={n.slug} name={n.name} className="h-6 w-9" /> }))],
              ["Political Parties", "/parties", "All political parties", PARTIES.slice(0, 3).map((n) => ({ key: n.slug, to: `/parties/${n.slug}`, name: n.name, meta: n.date.slice(0, 4), icon: <Badge n={n} className="h-9 w-9 text-[9px]" /> }))],
            ] as const).map(([title, to, all, rows]) => (
              <div key={title}>
                <div className="mb-2 flex items-baseline justify-between gap-3 border-b border-gold/40 pb-1.5">
                  <h3 className="font-display text-xl font-semibold text-plum">{title}</h3>
                  <Link to={to} className="inline-flex items-center gap-1 text-[13px] font-semibold text-plum underline-offset-2 hover:underline">{all} <ArrowRight className="h-3.5 w-3.5" /></Link>
                </div>
                <ul>
                  {rows.map((r) => (
                    <li key={r.key}>
                      <Link to={r.to} className="group flex items-center gap-3 rounded-lg px-1 py-1.5 hover:bg-plum/[0.05]">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center">{r.icon}</span>
                        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-plum group-hover:text-magenta">{r.name}</span>
                        <span className="text-xs text-plum/60">{r.meta}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Trust */}
      <section aria-labelledby="trust-h" className="band-cosmic py-14">
        <Container>
          <SectionTitle light title="Careful by design" sub="What you can expect from every page on Astro Prophecies." />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [Calculator, "Deterministic engine", "Positions are computed astronomically in your browser — no AI guesses, no invented numbers.", "/learn/methodology"],
              [HandHeart, "No fear selling", "Free remedies first. We never claim a remedy is urgent or that a paid ritual is required.", "/legal/remedy-ethics"],
              [ShieldCheck, "Your data stays here", "Birth details are kept in this browser. Nothing is uploaded to calculate your chart.", "/legal/privacy"],
              [ScrollText, "Facts, with sources", "Famous charts use cited data with a reliability rating, and never predictions about people.", "/legal/famous-charts"],
            ].map(([Icon, t, d, href]) => {
              const I = Icon as typeof Calculator;
              return (
                <Link key={t as string} to={href as string} className="group rounded-xl border border-gold/30 bg-white/5 p-5 transition-colors hover:bg-white/10">
                  <I className="h-8 w-8 text-gold-soft" strokeWidth={1.4} aria-hidden />
                  <h3 className="mt-3 font-display text-2xl font-semibold text-cream">{t as string}</h3>
                  <p className="mt-1 text-sm text-cream/75">{d as string}</p>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>
      </AfterFirstPaint>
      <VisitorCount />
    </PageShell>
  );
}

