import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Maximize2, X, LayoutGrid, Grid3x3, Hourglass, Orbit, Gem, Settings2, MonitorCog } from "lucide-react";
import { Container } from "@/components/layout/PageShell";
import { ChartView } from "@/components/charts/ChartView";
import { chartFor } from "@/components/kundli/Sections";
import { RealmIcon } from "@/components/RealmIcon";
import { useComputedChart } from "@/lib/useBirth";
import { useHomeCity } from "@/lib/useCity";
import { cityLabel } from "@/data/cities";
import { DEFAULT_SETTINGS } from "@/lib/astro/engine";
import { PLANET_NAMES } from "@/lib/astro/constants";
import { vimshottari, currentDasha } from "@/lib/astro/vedic";
import { SOFTWARE_MODULES, STUDIO_FEATURES, nowBirth, type BuildState } from "@/data/software";
import { cn } from "@/lib/utils";

const TAB_ICONS: Record<string, typeof LayoutGrid> = { kundli: LayoutGrid, divisional: Grid3x3, dasha: Hourglass, chakras: Orbit, yogas: Gem, settings: Settings2 };

export function StateBadge({ state, children }: { state: BuildState; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
      state === "ready" ? "bg-teal/15 text-[#0B5A42]" : state === "partial" ? "bg-saffron/15 text-[#8A3A0C]" : "bg-magenta/10 text-[#7A1F4E]")}>
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", state === "ready" ? "bg-teal" : state === "partial" ? "bg-saffron" : "bg-magenta")} />
      {children}
    </span>
  );
}

/** A live, miniature studio window: this moment's sky in the visitor's city. */
export function StudioWindowMock({ className }: { className?: string }) {
  const [city] = useHomeCity();
  // Recompute once per render of the page; the clock does not need to tick here.
  const birth = useMemo(() => nowBirth({ place: cityLabel(city), lat: city.lat, lon: city.lon, tz: city.tz }), [city]);
  const data = useComputedChart(birth, DEFAULT_SETTINGS);
  const d1 = data ? chartFor(data.chart, "D1") : null;
  const d9 = data ? chartFor(data.chart, "D9") : null;
  const cur = useMemo(() => (data ? currentDasha(vimshottari(data.chart).periods) : null), [data]);
  return (
    <div className={cn("overflow-hidden rounded-xl border border-[#d7c39a] bg-[#f6efe1] shadow-[0_40px_80px_-30px_rgba(60,10,20,0.55)]", className)} aria-label="Preview of the Jyotish Studio window" role="img">
      <div className="flex h-8 items-center gap-2 bg-[#5a1420] px-3 text-[12px] text-[#f6e7c8]">
        <MonitorCog className="h-3.5 w-3.5" aria-hidden />
        <span className="min-w-0 flex-1 truncate font-semibold">Jyotish Studio <span className="opacity-60">— Chart for now · {city.name}</span></span>
        <Maximize2 className="h-3.5 w-3.5 opacity-70" aria-hidden /><X className="h-3.5 w-3.5 opacity-70" aria-hidden />
      </div>
      <div className="flex h-7 items-center gap-4 border-b border-[#e2d3b2] bg-[#fbf6ea] px-3 text-[11.5px] text-[#4a1a22]">
        {["File", "Chart", "Preferences", "Help"].map((m) => <span key={m}>{m}</span>)}
      </div>
      <div className="flex items-end gap-0.5 overflow-hidden bg-[#f6efe1] px-2 pt-1.5">
        {STUDIO_FEATURES.map((f, i) => {
          const I = TAB_ICONS[f.tab];
          return (
            <span key={f.tab} className={cn("flex shrink-0 items-center gap-1 rounded-t-[5px] border px-2 py-1 text-[10.5px] font-semibold",
              i === 0 ? "border-[#e2d3b2] border-b-[#f6efe1] bg-[#f6efe1] text-[#4a1a22] shadow-[inset_0_2px_0_#b8461f]" : "border-transparent bg-[#ece0c6] text-[#4a1a22]")}>
              <I className="h-3 w-3" aria-hidden />{f.title.replace("All divisional charts", "Divisional")}
            </span>
          );
        })}
      </div>
      <div className="grid grid-cols-[1.35fr_1fr] gap-2 border-t border-[#e2d3b2] p-2">
        <div className="rounded-md border border-[#e2d3b2] bg-white p-1">
          <p className="px-1 pb-1 text-[9.5px] font-bold uppercase tracking-wider text-[#b8461f]">D1 Rasi</p>
          <div className="aspect-square">{d1 && <ChartView static compact style="north" bodies={d1.bodies} ascSign={d1.ascSign} ascLon={null} firstLabel="Lagna" centerTitle="D1" className="h-full w-full" />}</div>
        </div>
        <div className="grid content-start gap-2">
          <div className="rounded-md border border-[#e2d3b2] bg-white p-1">
            <p className="px-1 pb-1 text-[9.5px] font-bold uppercase tracking-wider text-[#b8461f]">D9 Navamsa</p>
            <div className="aspect-square">{d9 && <ChartView static compact style="north" bodies={d9.bodies} ascSign={d9.ascSign} ascLon={null} firstLabel="Lagna" centerTitle="D9" className="h-full w-full" />}</div>
          </div>
          {cur?.md && cur.ad && cur.pd && (
            <div className="rounded-md border border-[#e2d3b2] bg-white px-2 py-1.5 text-[10.5px] text-[#4a1a22]">
              <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#b8461f]">Running now</p>
              <p className="font-semibold">{PLANET_NAMES[cur.md.lord]} › {PLANET_NAMES[cur.ad.lord]} › {PLANET_NAMES[cur.pd.lord]}</p>
            </div>
          )}
        </div>
      </div>
      <div className="flex h-5 items-center gap-2 border-t border-[#e2d3b2] bg-[#ece0c6] px-2 text-[9.5px] text-[#4a1a22]/75">
        <span>Lahiri {data ? data.chart.ayanamsa.toFixed(2) + "°" : ""}</span><span>· Whole sign</span><span className="ml-auto">Live sky · {city.name}</span>
      </div>
    </div>
  );
}

/** Home page: the software, its tabs and modules, described in detail. */
export function SoftwareShowcase() {
  return (
    <section aria-labelledby="sw-title" className="band-cream relative overflow-hidden py-16 sm:py-20">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_10%,hsl(var(--saffron)/0.14),transparent_55%),radial-gradient(ellipse_at_10%_90%,hsl(var(--magenta)/0.08),transparent_50%)]" />
      <Container className="relative">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
          <div>
            <p className="eyebrow text-saffron-deep">Astro Prophecies Software · online</p>
            <h2 id="sw-title" className="mt-2 font-display text-4xl font-bold leading-[1.05] text-plum sm:text-5xl">Professional astrology software, in your browser</h2>
            <p className="mt-4 max-w-xl text-lg text-plum/80">
              Jyotish Studio works like the desktop programs astrologers know: a menu bar, a toolbar, tabbed windows and dense tables. Nothing to install, and birth details never leave your device.
            </p>
            <ul className="mt-5 grid gap-2 text-[15px] text-plum/85">
              {["Positions from an open-source ephemeris, calculated on your device", "Five ayanamsas, five house systems, mean or true nodes", "Save charts, share a link, print with your own letterhead", "Double-click any planet or house for an AI explanation"].map((t) => (
                <li key={t} className="flex gap-2"><Check className="mt-0.5 h-5 w-5 shrink-0 text-teal" aria-hidden />{t}</li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/software/astrology" className="btn-saffron"><MonitorCog className="h-4 w-4" aria-hidden /> Open Jyotish Studio</Link>
              <Link to="/software" className="btn-outline-plum">All software <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
          </div>
          <Link to="/software/astrology" className="group block rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-saffron/50">
            <span className="sr-only">Open Jyotish Studio</span>
            <span aria-hidden="true" className="block"><StudioWindowMock className="transition-transform duration-500 group-hover:-translate-y-1 lg:[transform:perspective(1600px)_rotateY(-6deg)] lg:group-hover:[transform:perspective(1600px)_rotateY(-2deg)]" /></span>
          </Link>
        </div>

        <div className="mt-16">
          <h3 className="font-display text-3xl font-semibold text-plum">What's inside the Astrology software</h3>
          <p className="mt-1 text-plum/75">Six main tabs, each opening straight into its own window.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STUDIO_FEATURES.map((f) => {
              const I = TAB_ICONS[f.tab];
              return (
                <li key={f.tab}>
                  <Link to={`/software/astrology?tab=${f.tab}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gold/50 bg-[#fffaf0] shadow-[0_10px_30px_-22px_hsl(var(--plum)/0.6)] transition-all hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_hsl(var(--plum)/0.65)]">
                    <div className="relative aspect-[16/9] overflow-hidden bg-plum">
                      <img src={`/software/sw-${f.tab === "kundli" ? "kundli" : f.tab}.webp`} alt="" loading="lazy" width={720} height={480} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#2a0910]/85 via-[#2a0910]/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-4">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-b from-gold-soft to-gold ring-1 ring-white/40"><I className="h-5 w-5 text-plum" aria-hidden /></span>
                        <span className="min-w-0 flex-1 font-display text-2xl font-semibold leading-tight text-cream">{f.title}</span>
                        {f.badge && <StateBadge state={f.state}>{f.badge}</StateBadge>}
                      </div>
                    </div>
                    <ul className="space-y-1.5 p-5 text-[14px] text-plum/80">
                      {f.points.map((p) => <li key={p} className="flex gap-2"><span aria-hidden className="mt-[8px] h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />{p}</li>)}
                    </ul>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-16">
          <h3 className="font-display text-3xl font-semibold text-plum">Fifteen software modules</h3>
          <p className="mt-1 text-plum/75">Every module opens as its own software window, each with its own colours and tools. Jyotish Studio is the flagship.</p>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {SOFTWARE_MODULES.map((m) => (
              <li key={m.id}>
                <Link to={m.path} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gold/50 bg-[#fffaf0] shadow-[0_10px_30px_-22px_hsl(var(--plum)/0.6)] transition-all hover:-translate-y-1 hover:border-saffron hover:shadow-[0_24px_48px_-24px_hsl(var(--plum)/0.65)]">
                  <span className="relative block aspect-[4/3] overflow-hidden bg-plum">
                    <img src={`/software/sw-${m.id === "astrology" ? "kundli" : m.id}.webp`} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} width={720} height={480} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#2a0910]/80 via-transparent to-transparent" />
                    <span className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-gold-soft to-gold ring-1 ring-white/40"><RealmIcon name={m.icon} className="h-5 w-5 text-plum" /></span>
                    {m.id === "astrology" && <span className="absolute right-3 top-3 rounded-full bg-saffron px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Flagship</span>}
                  </span>
                  <span className="flex flex-1 flex-col p-4">
                    <span className="font-display text-xl font-semibold leading-tight text-plum">{m.name}</span>
                    <span className="mt-0.5 text-[12.5px] text-plum/65">{m.sub}</span>
                    <span className="mt-auto flex items-center gap-1 pt-3 text-[11px] font-bold uppercase tracking-wide text-teal">Open software <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link to="/software" className="flex h-full flex-col justify-center rounded-2xl border border-dashed border-gold/60 p-4 text-plum transition-colors hover:bg-gold/10">
                <span className="font-display text-lg font-semibold">All software</span>
                <span className="mt-1 flex items-center gap-1 text-[13px] text-saffron-deep">See every module <ArrowRight className="h-4 w-4" aria-hidden /></span>
              </Link>
            </li>
          </ul>
        </div>
      </Container>
    </section>
  );
}
