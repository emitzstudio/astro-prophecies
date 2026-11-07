import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, ExternalLink, Search, Info, LayoutGrid, FileText, ListOrdered, Grid3x3, Globe2, Landmark, ChevronDown, X, Hourglass, CalendarClock } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { ChartSwitcher } from "@/components/charts/ChartSwitcher";
import { ChartToolbar } from "@/components/charts/ChartToolbar";
import { ChartTrio } from "@/components/charts/ChartTrio";
import { VedicDetails } from "@/components/charts/ChartDetails";
import { ViewTabs, useViewParam, type ViewDef } from "@/components/layout/ViewTabs";
import { useChartStyle } from "@/lib/useBirth";
import { PlanetsTable, DivisionalSection, Panel, TimeUnknownNote } from "@/components/kundli/Sections";
import { NATIONS, NATIONS_DISCLAIMER, PARTIES_DISCLAIMER, type Nation } from "@/data/nations";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { PARTIES, PARTY_SHORT, PARTY_COUNTRY, PARTY_COUNTRIES } from "@/data/parties";
import { STATE_MAPS } from "@/data/state-maps";
import { Flag, StateMap, Badge, ISO } from "@/components/ChartBadge";
import { DashaTab, EventsView } from "@/components/charts/ChartEvents";
import { CHART_EVENTS } from "@/data/chart-events";
import { RELIABILITY } from "@/data/famous";
import { computeChart, DEFAULT_SETTINGS, planet, moonRangeForDay } from "@/lib/astro/engine";
import { resolveBirthTime, formatDate } from "@/lib/astro/time";
import { formatLon, SIGNS, NAKSHATRAS, signOf } from "@/lib/astro/constants";
import NotFound from "./NotFound";
import { cn } from "@/lib/utils";

const fmt = (iso: string) => formatDate(new Date(iso + "T12:00:00Z"), "UTC");
const KINDS = ["All", "Country", "Indian state"] as const;

export function NationsHub() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const list = NATIONS.filter((n) => n.kind !== "Political party").filter((n) => (kind === "All" || n.kind === kind) && `${n.name} ${n.place}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <PageShell title="Countries & States" disclaimer={NATIONS_DISCLAIMER}>
      <PageHeader title="Countries & States" subtitle="Charts for the founding moments of countries and Indian states, from public-record dates. For study, never forecasts." side={["Public record", "Sources", "Study"]}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
            <input aria-label="Search countries and states" className="field pl-9" placeholder="Search a country or state" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Type">
            {KINDS.map((c) => (
              <button key={c} onClick={() => setKind(c)} aria-pressed={kind === c} className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", kind === c ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum hover:border-plum")}>{c === "Country" ? "Countries" : c === "Indian state" ? "Indian states" : c}</button>
            ))}
          </div>
        </div>
      </PageHeader>
      <Container className="py-10">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((n) => (
            <Link key={n.slug} to={`/nations/${n.slug}`} className="card-cream group flex gap-4 p-4 transition-transform hover:-translate-y-0.5">
              {STATE_MAPS[n.slug] ? <StateMap slug={n.slug} name={n.name} className="h-16 w-16 shrink-0 text-plum" /> : <Flag slug={n.slug} name={n.name} className="h-10 w-14 shrink-0 self-start" />}
              <span className="min-w-0">
                <span className="block font-display text-xl font-semibold leading-tight text-plum group-hover:text-magenta">{n.name}</span>
                <span className="block text-sm text-plum/75">{n.event}</span>
                <span className="mt-1 block text-xs text-plum/60">{fmt(n.date)} · Rating {n.reliability}{n.time ? " · time recorded" : ""}</span>
              </span>
            </Link>
          ))}
          {list.length === 0 && <p className="text-plum/70">Nothing matches that search.</p>}
        </div>
        <p className="mt-8 max-w-3xl text-sm text-plum/70">More countries and states will be added only where a legal founding date is documented. Dates marked C are known to the day only; B also has a recorded time.</p>
      </Container>
    </PageShell>
  );
}

export function NationPage() {
  const { slug } = useParams();
  const n = NATIONS.find((x) => x.slug === slug);
  if (!n) return <NotFound />;
  return <Detail n={n} />;
}

export function PartiesHub() {
  const [q, setQ] = useState("");
  const [countries, setCountries] = useState<string[]>([]);
  const toggle = (c: string) => setCountries((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));
  const list = PARTIES.filter((n) => (countries.length === 0 || countries.includes(PARTY_COUNTRY[n.slug])) && `${n.name} ${PARTY_SHORT[n.slug]} ${n.place} ${PARTY_COUNTRY[n.slug]}`.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = PARTY_COUNTRIES.map((c) => ({ c, items: list.filter((n) => PARTY_COUNTRY[n.slug] === c) })).filter((g) => g.items.length > 0);
  return (
    <PageShell title="Political Parties" disclaimer={PARTIES_DISCLAIMER}>
      <PageHeader title="Political Parties" subtitle="Founding-date charts of major political parties, grouped by country, from public-record dates. For study, never forecasts." side={["Public record", "Sources", "Study"]}>
        <div className="flex w-full max-w-xl flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
            <input aria-label="Search political parties" className="field pl-9" placeholder="Search a party" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className="field flex items-center justify-between gap-2 text-left sm:w-56">
                <span className="truncate">{countries.length === 0 ? "All countries" : `${countries.length} countr${countries.length === 1 ? "y" : "ies"} selected`}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-plum/60" aria-hidden />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 border-plum/15 bg-cream p-2 text-plum">
              <ul className="max-h-64 overflow-auto">
                {PARTY_COUNTRIES.map((c) => (
                  <li key={c}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-plum/5">
                      <Checkbox checked={countries.includes(c)} onCheckedChange={() => toggle(c)} />
                      <span className="flex-1">{c}</span>
                      <span className="text-xs text-plum/55">{PARTIES.filter((n) => PARTY_COUNTRY[n.slug] === c).length}</span>
                    </label>
                  </li>
                ))}
              </ul>
              {countries.length > 0 && <button type="button" onClick={() => setCountries([])} className="mt-1 w-full rounded-md px-2 py-1.5 text-left text-sm font-semibold text-magenta hover:bg-plum/5">Clear selection</button>}
            </PopoverContent>
          </Popover>
        </div>
        {countries.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {countries.map((c) => (
              <button key={c} type="button" onClick={() => toggle(c)} className="inline-flex items-center gap-1 rounded-full bg-plum px-2.5 py-1 text-xs font-semibold text-gold-soft">{c}<X className="h-3 w-3" aria-hidden /><span className="sr-only">Remove {c}</span></button>
            ))}
          </div>
        )}
      </PageHeader>
      <Container className="py-10">
        {groups.map((g) => (
          <section key={g.c} className="mb-10">
            <h2 className="mb-4 flex items-baseline gap-3 font-display text-2xl font-semibold text-plum">{g.c}<span className="text-sm font-normal text-plum/60">{g.items.length} {g.items.length === 1 ? "party" : "parties"}</span></h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {g.items.map((n) => (
                <Link key={n.slug} to={`/parties/${n.slug}`} className="card-cream group flex gap-4 p-4 transition-transform hover:-translate-y-0.5">
                  <Badge n={n} className="h-14 w-14 text-sm" />
                  <span className="min-w-0">
                    <span className="block font-display text-xl font-semibold leading-tight text-plum group-hover:text-magenta">{n.name}</span>
                    <span className="block text-sm text-plum/75">{n.event}</span>
                    <span className="mt-1 block text-xs text-plum/60">{fmt(n.date)} · Rating {n.reliability}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
        {groups.length === 0 && <p className="text-plum/70">Nothing matches that search.</p>}
        <p className="mt-8 max-w-3xl text-sm text-plum/70">No political party has a documented founding time, so every chart here is rated C: the date is known, the time is not, and we do not guess it. Parties are added only where a founding date is on the public record. Logos are shown only to identify each party.</p>
      </Container>
    </PageShell>
  );
}

export function PartyPage() {
  const { slug } = useParams();
  const n = PARTIES.find((x) => x.slug === slug);
  if (!n) return <NotFound />;
  return <Detail n={n} />;
}

const VIEWS: ViewDef[] = [
  { id: "chart", label: "Chart", icon: LayoutGrid },
  { id: "planets", label: "Planets", icon: ListOrdered },
  { id: "divisional", label: "Divisional charts", icon: Grid3x3 },
  { id: "dasha", label: "Dasha", icon: Hourglass },
  { id: "events", label: "Important events", icon: CalendarClock },
];

function Detail({ n }: { n: Nation }) {
  const party = n.kind === "Political party";
  const back = party ? { to: "/parties", label: "Political Parties" } : { to: "/nations", label: "Countries & States" };
  const [view, setView] = useViewParam(VIEWS.map((v) => v.id), "chart");
  const [style, setStyle] = useChartStyle("nations", "north");
  const data = useMemo(() => {
    const known = Boolean(n.time);
    const time = n.time || "12:00";
    const mode = Number(n.date.slice(0, 4)) < 1900 ? "lmt" : "zone";
    const resolved = resolveBirthTime({ name: n.name, date: n.date, time, timeUnknown: !known, place: n.place, lat: n.lat, lon: n.lon, tz: n.tz, tzMode: mode });
    const chart = computeChart(resolved.utc, n.lat, n.lon, DEFAULT_SETTINGS, known);
    return { resolved, chart, known, time, mode, range: moonRangeForDay(resolved.utc, "lahiri") };
  }, [n]);
  const c = data.chart;
  const moon = planet(c, "Mo");
  const rel = RELIABILITY[n.reliability];
  const moonSure = signOf(data.range.start) === signOf(data.range.end);
  const dataPanel = (
                <Panel>
                  <h2 className="mb-3 font-display text-3xl font-semibold text-plum">Founding data</h2>
                  <dl className="divide-y divide-border">
                    {[
                      ["Event", n.event],
                      ["Date", fmt(n.date)],
                      ["Time", n.time ? `${n.time} local` : "Not established, date only"],
                      ["Place", n.place],
                      ["Latitude", `${Math.abs(n.lat).toFixed(4)}° ${n.lat >= 0 ? "N" : "S"}`],
                      ["Longitude", `${Math.abs(n.lon).toFixed(4)}° ${n.lon >= 0 ? "E" : "W"}`],
                      ["Moon on this day", `${formatLon(data.range.start)} → ${formatLon(data.range.end)}`],
                      ["Moon sign", moonSure ? SIGNS[moon.sign] : "Uncertain (changes sign during the day)"],
                      ["Moon nakshatra", NAKSHATRAS[moon.nakshatra]],
                      ["Ayanamsa", "Lahiri"],
                    ].map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[130px_1fr] gap-3 py-2 text-[15px]"><dt className="text-plum/65">{k}</dt><dd className="text-plum">{v}</dd></div>
                    ))}
                  </dl>
                  <p className="mt-3 flex gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-plum/80"><Info className="h-4 w-4 shrink-0" aria-hidden /> {n.note}</p>
                  <p className="mt-3 text-xs text-plum/65">Spotted a wrong date? <Link to="/legal/grievance" className="underline">Report a correction</Link>.</p>
                </Panel>
  );
  return (
    <PageShell title={`${n.name}: chart`} disclaimer={party ? PARTIES_DISCLAIMER : NATIONS_DISCLAIMER}>
      <section className="band-cosmic relative overflow-hidden">
        <Container className="relative py-8">
          <Link to={back.to} className="inline-flex items-center gap-2 text-sm text-cream/85 hover:text-gold-soft"><ArrowLeft className="h-4 w-4" /> Back to {back.label}</Link>
          <div className="mt-4 flex items-center gap-4">
            {STATE_MAPS[n.slug] ? <StateMap slug={n.slug} name={n.name} className="h-20 w-20 shrink-0 text-gold-soft sm:h-24 sm:w-24" /> : party ? <Badge n={n} className="h-16 w-16 text-base" /> : <Flag slug={n.slug} name={n.name} className="h-12 w-[4.5rem] shrink-0 sm:h-16 sm:w-24" />}
            <h1 className="font-display text-4xl font-semibold leading-tight text-cream sm:text-6xl">{n.name}</h1>
          </div>
          <p className="mt-1 text-lg text-cream/85">{n.event} · {fmt(n.date)}</p>
          <span className="mt-3 inline-flex items-center gap-2 rounded-full border border-gold/60 bg-white/10 px-3 py-1.5 text-sm text-cream" title={rel.meaning}>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold font-display font-bold text-plum">{n.reliability}</span>
            {n.time ? "Date and time recorded" : "Date only"}
          </span>
        </Container>
      </section>
      <ChartToolbar style={style} onStyle={setStyle} extra={<ChartSwitcher current={n.slug} />} />
      <ViewTabs views={VIEWS} value={view} onChange={setView} label={`${n.name} chart views`}>
        {view === "chart" && (
          <section className="band-cosmic py-8 sm:py-10">
            <Container className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="pt-3">
                <ChartTrio c={c} style={style} footer={data.known ? `Lagna chart, ${SIGNS[signOf(c.ascendant)]} rising, Lahiri, for ${data.time} (recorded time).` : "Chandra Lagna chart (Moon as 1st house), Lahiri. No official time exists, so the true Lagna can't be fixed."} />
              </div>
              <VedicDetails c={c} />
            </Container>
          </section>
        )}
        {view !== "chart" && (
          <section className="band-cream py-8">
            <Container className="space-y-4">
              {view === "planets" && <>{!data.known && <TimeUnknownNote />}<Panel title={data.known ? `Positions at ${data.time}` : "Positions at local noon"}><PlanetsTable c={c} /></Panel></>}
              {view === "divisional" && <>{!data.known && <TimeUnknownNote />}<DivisionalSection c={c} style={style} /></>}
              {view === "dasha" && <DashaTab c={c} tz={n.tz} known={data.known} range={data.range} />}
              {view === "events" && <EventsView c={c} events={[{ date: n.date, label: `${n.event} (the chart's founding moment)` }, ...(CHART_EVENTS[n.slug] ?? [])]} title={`Important events: ${n.name}`} aside={dataPanel} />}
            </Container>
          </section>
        )}
      </ViewTabs>
    </PageShell>
  );
}
