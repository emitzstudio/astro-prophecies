import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, ExternalLink, Search, Info, Clock, LayoutGrid, FileText, ListOrdered, Grid3x3, Gem, Activity, History, Hourglass } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { ChartSwitcher } from "@/components/charts/ChartSwitcher";
import { ChartToolbar } from "@/components/charts/ChartToolbar";
import { ChartTrio } from "@/components/charts/ChartTrio";
import { VedicDetails } from "@/components/charts/ChartDetails";
import { ViewTabs, useViewParam, type ViewDef } from "@/components/layout/ViewTabs";
import { useChartStyle } from "@/lib/useBirth";
import { ZodiacRing, SideOrnament } from "@/components/ornaments";
import { Initials } from "@/components/Initials";
import { PlanetsTable, DivisionalSection, YogaSection, ShadbalaSection, Panel, TimeUnknownNote } from "@/components/kundli/Sections";
import { DashaTab, EventsView } from "@/components/charts/ChartEvents";
import { famousExtra } from "@/data/chart-events";
import PHOTOS from "@/data/famous-photos.json";
import { FAMOUS, RELIABILITY, FAMOUS_DISCLAIMER, type FamousPerson } from "@/data/famous";
import { computeChart, DEFAULT_SETTINGS, planet, moonRangeForDay } from "@/lib/astro/engine";
import { resolveBirthTime, formatDate } from "@/lib/astro/time";
import { formatLon, SIGNS, NAKSHATRAS, signOf } from "@/lib/astro/constants";
import NotFound from "./NotFound";
import { cn } from "@/lib/utils";

interface Photo { src: string; artist: string; license: string; licenseUrl: string | null; filePage: string }
const photoOf = (slug: string): Photo | undefined => (PHOTOS as Record<string, Photo>)[slug];

function Portrait({ f, className, credit }: { f: FamousPerson; className?: string; credit?: boolean }) {
  const ph = photoOf(f.slug);
  if (!ph) return <Initials name={f.name} className={className} />;
  return (
    <figure className="flex shrink-0 flex-col items-start gap-1.5">
      <img src={ph.src} alt={`Portrait of ${f.name}`} loading="lazy" className={cn("shrink-0 rounded-full object-cover object-top ring-2 ring-gold/70 ring-offset-2 ring-offset-cream", className)} />
      {credit && (
        <figcaption className="max-w-[220px] text-[11px] leading-snug text-cream/65">
          Photo: {ph.artist} · <a href={ph.licenseUrl || ph.filePage} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-gold-soft">{ph.license}</a> · <a href={ph.filePage} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-gold-soft">Wikimedia Commons</a>
        </figcaption>
      )}
    </figure>
  );
}

const nakshatraIdx = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / (360 / 27));
const fmt = (iso: string) => (iso.length === 4 ? iso : formatDate(new Date(iso + "T12:00:00Z"), "UTC"));
const CATS = ["All", "Leaders", "Thinkers & Scientists", "Spiritual Teachers", "Arts & Letters", "Film Stars"] as const;

function Legend() {
  return (
    <Panel title="Reliability scale" className="h-fit">
      <ul className="space-y-2">
        {Object.entries(RELIABILITY).map(([k, v]) => (
          <li key={k} className="flex gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-gold font-display text-lg font-bold text-plum">{k}</span>
            <span><span className="block font-semibold text-plum">{v.label}</span><span className="text-sm text-plum/70">{v.meaning}</span></span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-plum/65">Our own scale, applied conservatively. When sources disagree on a time, we show date only.</p>
    </Panel>
  );
}

export function FamousHub() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATS)[number]>("All");
  const list = FAMOUS.filter((f) => (cat === "All" || f.category === cat) && f.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <PageShell title="Famous Charts">
      <PageHeader title="Famous Charts" subtitle="Historical figures only, with documented birth data. For study — never predictions or judgements about real people." side={["Facts", "Sources", "Respect"]}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
            <input aria-label="Search famous charts" className="field pl-9" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category">
            {CATS.map((c) => (
              <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", cat === c ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum hover:border-plum")}>{c}</button>
            ))}
          </div>
        </div>
      </PageHeader>
      <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((f) => (
            <Link key={f.slug} to={`/famous/${f.slug}`} className="card-cream group flex gap-4 p-4 transition-transform hover:-translate-y-0.5">
              <Portrait f={f} className="h-16 w-16 text-xl" />
              <span className="min-w-0">
                <span className="block font-display text-xl font-semibold leading-tight text-plum group-hover:text-magenta">{f.name}</span>
                <span className="block text-sm text-plum/75">{f.role}</span>
                <span className="mt-1 block text-xs text-plum/60">{fmt(f.born)} – {fmt(f.died)} · Rating {f.reliability}{f.time ? " · time known" : ""}</span>
              </span>
            </Link>
          ))}
          {list.length === 0 && <p className="text-plum/70">No one matches that search.</p>}
        </div>
        <Legend />
      </Container>
    </PageShell>
  );
}

function usePersonChart({ f, exploreTime }: { f: FamousPerson; exploreTime: string }) {
  const [style, setStyle] = useChartStyle("famous", "north");
  const data = useMemo(() => {
    const time = f.time || exploreTime || "12:00";
    const known = Boolean(f.time || exploreTime);
    const mode = f.timeStd ?? (Number(f.born.slice(0, 4)) < 1900 ? "lmt" : "zone");
    const resolved = resolveBirthTime({ name: f.name, date: f.born, time, timeUnknown: !known, place: f.birthPlace, lat: f.lat, lon: f.lon, tz: f.tz, tzMode: mode, offsetMinutes: f.offsetMinutes });
    const chart = computeChart(resolved.utc, f.lat, f.lon, DEFAULT_SETTINGS, known);
    return { resolved, chart, range: moonRangeForDay(resolved.utc, "lahiri"), time, known, explored: !f.time && Boolean(exploreTime), mode };
  }, [f, exploreTime]);
  const c = data.chart;
  const moon = planet(c, "Mo");
  return { c, data, style, setStyle, moon };
}

export function FamousPersonPage() {
  const { slug } = useParams();
  const f = FAMOUS.find((x) => x.slug === slug);
  if (!f) return <NotFound />;
  return <PersonPage f={f} />;
}

const PERSON_VIEWS: ViewDef[] = [
  { id: "chart", label: "Chart", icon: LayoutGrid },
  { id: "planets", label: "Planets", icon: ListOrdered },
  { id: "divisional", label: "Divisional charts", icon: Grid3x3 },
  { id: "yogas", label: "Yogas", icon: Gem },
  { id: "strengths", label: "Strengths", icon: Activity },
  { id: "dasha", label: "Dasha", icon: Hourglass },
  { id: "life", label: "Important events", icon: History },
];

function PersonPage({ f }: { f: FamousPerson }) {
  const [exploreTime, setExploreTime] = useState("");
  const [view, setView] = useViewParam(PERSON_VIEWS.map((v) => v.id), "chart");
  const { c, data, style, setStyle, moon } = usePersonChart({ f, exploreTime });
  const ascSign = signOf(c.ascendant);
  const rel = RELIABILITY[f.reliability];
  const moonSure = signOf(data.range.start) === signOf(data.range.end);
  const dataPanel = (
              <Panel>
                <h2 className="mb-3 font-display text-3xl font-semibold text-plum">Birth Data</h2>
                <dl className="divide-y divide-border">
                  {[
                    ["Date of birth", fmt(f.born)],
                    ["Time of birth", f.time ? `${f.time} (${data.mode === "lmt" ? "local mean time" : data.mode === "offset" ? `UTC${data.resolved.offsetLabel}` : "local clock time"})` : data.explored ? `${exploreTime} — entered by you, not documented` : "Not established — date only"],
                    ...(data.known ? [["Lagna (Ascendant)", `${formatLon(c.ascendant)} · ${NAKSHATRAS[nakshatraIdx(c.ascendant)]}`]] : []),
                    ["Place of birth", f.birthPlace],
                    ["Latitude", `${Math.abs(f.lat).toFixed(4)}° ${f.lat >= 0 ? "N" : "S"}`],
                    ["Longitude", `${Math.abs(f.lon).toFixed(4)}° ${f.lon >= 0 ? "E" : "W"}`],
                    ["Calculated at", `${data.time} local (UTC${data.resolved.offsetLabel}${data.mode === "lmt" ? ", LMT" : ""})`],
                    ["Moon on this day", `${formatLon(data.range.start)} → ${formatLon(data.range.end)}`],
                    ["Moon sign", moonSure ? SIGNS[moon.sign] : `Uncertain (changes sign during the day)`],
                    [data.known ? "Moon nakshatra" : "Moon nakshatra at noon", `${NAKSHATRAS[moon.nakshatra]}${data.known ? ` pada ${moon.pada}` : ""}`],
                    ["Ayanamsa", "Lahiri"],
                  ].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[150px_1fr] gap-3 py-2 text-[15px]"><dt className="text-plum/65">{k}</dt><dd className="text-plum">{v}</dd></div>
                  ))}
                </dl>
                <p className="mt-3 flex gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-plum/80"><Info className="h-4 w-4 shrink-0" aria-hidden /> {f.timeNote}</p>
              </Panel>
  );
  return (
    <PageShell title={`${f.name} — Famous Chart`} disclaimer={false}>
      <section className="band-cosmic relative overflow-hidden">
        <ZodiacRing className="pointer-events-none absolute -right-24 top-1/2 hidden h-[520px] w-[520px] -translate-y-1/2 md:block" opacity={0.45} />
        <Container className="relative flex gap-6 py-8">
          <div className="min-w-0 flex-1">
            <Link to="/famous" className="inline-flex items-center gap-2 text-sm text-cream/85 hover:text-gold-soft"><ArrowLeft className="h-4 w-4" /> Back to Famous Charts</Link>
            <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex flex-col items-start gap-2">
                <Portrait f={f} credit className="h-36 w-36 text-5xl ring-offset-cosmic" />
                {!photoOf(f.slug) && <span className="text-xs text-cream/60">No freely licensed portrait found (initials)</span>}
              </div>
              <div>
                <h1 className="font-display text-5xl font-semibold leading-tight text-cream sm:text-6xl">{f.name}</h1>
                <p className="mt-1 text-lg text-cream/85">{f.role}</p>
                <p className="text-lg text-cream/85">{fmt(f.born)} – {fmt(f.died)}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-gold/60 bg-white/10 px-3 py-1.5 text-sm text-cream" title={rel.meaning}>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold font-display font-bold text-plum">{f.reliability}</span>
                    Data reliability: {rel.label.split("— ")[1]}
                  </span>
                  <Link to="/legal/grievance" className="text-sm text-gold-soft underline underline-offset-2">Report a correction</Link>
                </div>
              </div>
            </div>
          </div>
          <SideOrnament light lines={["Documented", "Data only"]} className="self-center" />
        </Container>
      </section>

      <ChartToolbar style={style} onStyle={setStyle} extra={<ChartSwitcher current={f.slug} />} />
      <ViewTabs views={PERSON_VIEWS} value={view} onChange={setView} label={`${f.name} chart views`}>
        {view === "chart" && (
          <section className="band-cosmic py-8 sm:py-10">
            <Container className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="pt-3">
                <ChartTrio c={c} style={style} footer={data.known
                  ? `Lagna chart — ${SIGNS[ascSign]} rising, Lahiri, for ${data.time}${data.explored ? " (time you entered — not documented)" : ` (${f.reliability === "A" ? "recorded" : "reported"} time)`}.`
                  : "Chandra Lagna chart (Moon as 1st house), Lahiri — no documented birth time, so the true Lagna can't be fixed."} />
              </div>
              <div className="space-y-4">
                {!f.time && (
                  <div className="rounded-2xl bg-cream p-1">
                  <div className="rounded-xl border border-dashed border-gold/60 bg-gold/5 p-3">
                    <label htmlFor="explore-time" className="flex items-center gap-2 text-sm font-semibold text-plum"><Clock className="h-4 w-4 text-saffron-deep" aria-hidden /> Explore with a birth time</label>
                    <p className="mt-0.5 text-xs text-plum/70">No source we trust gives a time, so we don't show one. If you have a time from your own research, enter it to see the Lagna chart; it is labelled as yours and never saved.</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <input id="explore-time" type="time" className="field max-w-[150px]" value={exploreTime} onChange={(e) => setExploreTime(e.target.value)} />
                      {exploreTime && <button className="text-sm font-semibold text-saffron-deep underline" onClick={() => setExploreTime("")}>Clear</button>}
                    </div>
                  </div>
                  </div>
                )}
                <VedicDetails c={c} />
              </div>
            </Container>
          </section>
        )}
        {view !== "chart" && (
          <section className="band-cream py-8">
            <Container className="space-y-4">
              {view === "planets" && <>{!data.known && <TimeUnknownNote />}<Panel title={data.known ? `Positions at ${data.time}` : "Positions at local noon"}><PlanetsTable c={c} /></Panel></>}
              {view === "divisional" && <>{!data.known && <TimeUnknownNote />}<DivisionalSection c={c} style={style} /></>}
              {view === "yogas" && <><p className="text-sm text-plum/75">Rule checks only, shown for study. They describe planetary combinations, not the person.</p><YogaSection c={c} /></>}
              {view === "strengths" && <ShadbalaSection c={c} />}
              {view === "dasha" && <DashaTab c={c} tz={f.tz} known={data.known} range={data.range} />}
              {view === "life" && (
                <EventsView c={c} title="Important events" aside={<>{dataPanel}<Legend /></>} events={[{ date: f.born, label: `Born in ${f.birthPlace}` }, ...f.events, ...famousExtra(f.slug), { date: f.died, label: `Died in ${f.deathPlace}` }]} />
              )}
            </Container>
          </section>
        )}
      </ViewTabs>

      <section className="band-cosmic">
        <Container className="flex flex-col items-center gap-4 py-6 text-center md:flex-row md:text-left">
          <img loading="lazy" decoding="async" src="/brand/core-96.webp" alt="" className="h-12 w-12" />
          <p className="flex-1 text-sm text-cream/85">{FAMOUS_DISCLAIMER}</p>
          <Link to="/legal/famous-charts" className="btn-outline-gold shrink-0">Our policy</Link>
        </Container>
      </section>
    </PageShell>
  );
}
