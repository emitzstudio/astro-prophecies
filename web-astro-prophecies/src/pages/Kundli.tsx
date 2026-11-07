import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Bookmark, Link2, Pencil, Moon as MoonIcon, Sparkles as SparkIcon, Hourglass, Sunrise, Heart, User, LayoutGrid, Lightbulb, Grid3x3, Clock, Gem, BarChart3, Flower2, Activity } from "lucide-react";
import { toast } from "sonner";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { ChartToolbar } from "@/components/charts/ChartToolbar";
import { ChartTrio } from "@/components/charts/ChartTrio";
import { VedicDetails } from "@/components/charts/ChartDetails";
import { ViewTabs, useViewParam, type ViewDef } from "@/components/layout/ViewTabs";
import { BirthForm } from "@/components/forms/BirthForm";
import { EditBirthButton } from "@/components/forms/EditBirthButton";
import {
  PlanetsTable, DivisionalSection, DashaSection, YogaSection, AshtakavargaSection, ShadbalaSection,
  TimeUnknownNote, weakPlanets, Panel,
} from "@/components/kundli/Sections";
import { useBirthFromQuery, useChartSettings, useChartStyle, useComputedChart } from "@/lib/useBirth";
import { useSavedCharts } from "@/lib/storage";
import { encodeBirth, formatDate } from "@/lib/astro/time";
import { planet, moonRangeForDay, AYANAMSA_LABELS, HOUSE_LABELS, type ChartData } from "@/lib/astro/engine";
import { SIGNS, NAKSHATRAS, PLANET_NAMES, formatLon, signOf } from "@/lib/astro/constants";
import { vimshottari, currentDasha, detectYogas } from "@/lib/astro/vedic";
import { SIGN_TRAITS, PLANET_THEMES } from "@/data/interp";
import { remediesForPlanets } from "@/data/remedies";

function Insight({ icon: I, title, body }: { icon: typeof MoonIcon; title: string; body: string }) {
  return (
    <li className="flex gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold/15 text-saffron-deep"><I className="h-6 w-6" strokeWidth={1.5} aria-hidden /></span>
      <div>
        <h3 className="font-display text-xl font-semibold text-plum">{title}</h3>
        <p className="text-[15px] leading-snug text-plum/80">{body}</p>
      </div>
    </li>
  );
}

function KeyInsights({ c, tz }: { c: ChartData; tz: string }) {
  const moon = planet(c, "Mo");
  const cur = useMemo(() => currentDasha(vimshottari(c).periods), [c]);
  const asc = signOf(c.ascendant);
  return (
    <ul className="space-y-5">
      {c.timeKnown ? (
        <Insight icon={Sunrise} title={`Lagna: ${SIGNS[asc]}`} body={SIGN_TRAITS[asc]} />
      ) : (
        <Insight icon={Sunrise} title="Lagna: withheld" body="Without a birth time the rising sign cannot be fixed. Add your time to unlock houses." />
      )}
      <Insight icon={MoonIcon} title={`Moon sign: ${SIGNS[moon.sign]}`} body={SIGN_TRAITS[moon.sign]} />
      <Insight icon={SparkIcon} title={`Nakshatra: ${NAKSHATRAS[moon.nakshatra]}, Pada ${moon.pada}`} body={`Ruled by ${PLANET_NAMES[moon.nakLord]}. Sets the starting point of your Vimshottari dasha.`} />
      {cur.md && cur.ad && (
        <Insight icon={Hourglass} title={`Current dasha: ${PLANET_NAMES[cur.md.lord]} – ${PLANET_NAMES[cur.ad.lord]}`} body={`${PLANET_THEMES[cur.md.lord]}. Antardasha until ${formatDate(cur.ad.end, tz)}.`} />
      )}
    </ul>
  );
}

function Highlights({ c }: { c: ChartData }) {
  const yogas = useMemo(() => detectYogas(c).filter((y) => y.present), [c]);
  const dignified = c.planets.filter((p) => ["Exalted", "Own sign", "Moolatrikona"].includes(p.dignity));
  const cards: { title: string; body: string; foot: string }[] = [];
  if (yogas[0]) cards.push({ title: yogas[0].name, body: yogas[0].rule + (yogas[0].detail ? " " + yogas[0].detail : ""), foot: "Classical rule (Parashari tradition)" });
  dignified.slice(0, 2).forEach((p) => cards.push({ title: `${PLANET_NAMES[p.id]} ${p.dignity === "Exalted" ? "exalted" : p.dignity === "Own sign" ? "in own sign" : "in moolatrikona"}`, body: `${PLANET_NAMES[p.id]} in ${SIGNS[p.sign]}. Traditionally linked with ${PLANET_THEMES[p.id].toLowerCase()}.`, foot: "Dignity rules (Parashari tradition)" }));
  if (yogas[1] && cards.length < 3) cards.push({ title: yogas[1].name, body: yogas[1].rule, foot: "Classical rule (Parashari tradition)" });
  if (!cards.length) return <p className="rounded-xl border border-dashed border-gold/50 p-5 text-sm text-plum/70">No classical yogas or strong dignities stand out in this chart. See the Yogas view for the full checklist.</p>;
  return (
    <div className="grid gap-4">
      {cards.slice(0, 3).map((k, i) => (
        <article key={k.title} className={`rounded-xl border-2 bg-white/70 p-5 ${["border-magenta/50", "border-saffron/60", "border-cosmic/40"][i]}`}>
          <h3 className="font-display text-xl font-semibold text-plum">{k.title}</h3>
          <p className="mt-1 text-sm text-plum/80">{k.body}</p>
          <p className="mt-3 text-xs text-plum/60">Basis: {k.foot}</p>
        </article>
      ))}
    </div>
  );
}

function RemediesBand({ c }: { c: ChartData }) {
  const list = useMemo(() => remediesForPlanets(weakPlanets(c)).slice(0, 2), [c]);
  return (
    <section aria-labelledby="rem-h" className="band-cosmic py-10 sm:py-14">
      <Container className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <div>
          <h2 id="rem-h" className="font-display text-4xl font-semibold text-cream">Your Remedies</h2>
          <p className="eyebrow mt-3 text-gold-soft">Free steps first</p>
          <div className="mt-3 h-px w-12 bg-gold" />
          <p className="mt-3 text-sm text-cream/70">Suggested from planets that score low on positional strength. Optional, never urgent.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {list.map((r) => (
            <article key={r.id} className="relative rounded-xl bg-cream p-5 text-plum">
              <span className="badge-free absolute right-4 top-4">{r.cost}</span>
              <h3 className="pr-16 font-display text-xl font-semibold">{r.title}</h3>
              <p className="mt-1 text-sm text-plum/80">{r.summary}</p>
              <Link to={`/remedies?r=${r.id}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-saffron-deep hover:underline">How to do it <ArrowRight className="h-4 w-4" /></Link>
            </article>
          ))}
          <article className="rounded-xl bg-cream p-5 text-plum">
            <User className="h-7 w-7 text-gold" strokeWidth={1.4} aria-hidden />
            <h3 className="mt-2 font-display text-xl font-semibold">Optional: talk to an astrologer</h3>
            <p className="mt-1 text-sm text-plum/80">Consultations with vetted astrologers are opening soon. No pressure, transparent pricing.</p>
            <Link to="/consult" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-saffron-deep hover:underline">Learn more <ArrowRight className="h-4 w-4" /></Link>
          </article>
        </div>
      </Container>
    </section>
  );
}

export function NewKundli() {
  const nav = useNavigate();
  return (
    <PageShell title="Free Kundli">
      <PageHeader title="Free Kundli" subtitle="Enter birth details for a full Vedic chart — divisional charts, dashas, yogas, Ashtakavarga and free remedies." side={["Lagna", "Rasi", "Navamsa"]} />
      <Container className="py-10">
        <div className="card-cream mx-auto max-w-2xl p-6">
          <BirthForm idPrefix="nk" onSubmit={(b) => nav(`/kundli?${encodeBirth(b)}`)} />
        </div>
      </Container>
    </PageShell>
  );
}

const KUNDLI_VIEWS: ViewDef[] = [
  { id: "chart", label: "Chart", icon: LayoutGrid },
  { id: "insights", label: "Insights", icon: Lightbulb },
  { id: "divisional", label: "Divisional charts", icon: Grid3x3 },
  { id: "dashas", label: "Dashas", icon: Clock },
  { id: "yogas", label: "Yogas", icon: Gem },
  { id: "ashtakavarga", label: "Ashtakavarga", icon: BarChart3 },
  { id: "shadbala", label: "Shadbala", icon: Activity },
  { id: "remedies", label: "Remedies", icon: Flower2 },
  { id: "matching", label: "Matching", icon: Heart },
];

export default function Kundli() {
  const birth = useBirthFromQuery();
  const nav = useNavigate();
  const [settings, setSettings] = useChartSettings("vedic");
  const [style, setStyle] = useChartStyle("vedic", "north");
  const [view, setView] = useViewParam(KUNDLI_VIEWS.map((v) => v.id), "chart");
  const data = useComputedChart(birth, settings);
  const { save } = useSavedCharts();

  if (!birth || !data) return <NewKundli />;
  const { chart: c, resolved } = data;
  const range = !c.timeKnown ? moonRangeForDay(resolved.utc, settings.ayanamsa) : null;
  const who = birth.name ? `${birth.name}'s` : "Your";
  const tz = birth.tzMode === "zone" ? birth.tz : undefined;
  const settingsLine = `${AYANAMSA_LABELS[settings.ayanamsa]} · ${c.timeKnown ? HOUSE_LABELS[settings.houses] : "Chandra Lagna"} · ${settings.node === "true" ? "True" : "Mean"} node${c.placidusFallback ? " · Placidus unavailable at this latitude, Porphyry used" : ""}`;

  return (
    <PageShell title={`${birth.name || "Your"} Kundli`}>
      <PageHeader
        title={birth.name ? `${birth.name}'s Kundli` : "Your Kundli"}
        crumbs={[{ label: "Free Kundli", to: "/software/astrology" }]}
        subtitle={<>{who} birth chart · {formatDate(new Date(birth.date + "T12:00:00Z"), "UTC")}{c.timeKnown ? `, ${birth.time}` : ", time unknown"} · {birth.place} <span className="text-sm text-plum/60">({resolved.offsetLabel})</span></>}
        side={["Same skies", "Many traditions"]}
      >
        <div className="flex flex-wrap gap-2">
          <EditBirthButton birth={birth} className="!border-saffron !bg-saffron/10" />
          <button className="btn-outline-plum" onClick={() => save(birth)}><Bookmark className="h-4 w-4" /> Save</button>
          <button className="btn-outline-plum" onClick={() => { navigator.clipboard?.writeText(window.location.href); toast.success("Link copied — it contains the birth details"); }}><Link2 className="h-4 w-4" /> Copy link</button>
          <button className="btn-outline-plum" onClick={() => nav("/software/astrology")}><Pencil className="h-4 w-4" /> New chart</button>
          <Link className="btn-outline-plum" to={`/matching?${encodeBirth(birth)}`}><Heart className="h-4 w-4" /> Match with someone</Link>
        </div>
      </PageHeader>

      <ChartToolbar style={style} onStyle={setStyle} settings={settings} onSettings={setSettings} />

      <ViewTabs views={KUNDLI_VIEWS} value={view} onChange={setView} label="Kundli views">
        {view === "chart" && (
          <section className="band-cosmic py-8 sm:py-10">
            <Container className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="pt-3">
                <ChartTrio c={c} style={style} footer={settingsLine} ask />
              </div>
              <div className="space-y-4">
                {!c.timeKnown && <div className="rounded-xl bg-cream p-1"><TimeUnknownNote /></div>}
                <VedicDetails c={c} />
              </div>
            </Container>
          </section>
        )}

        {view === "remedies" && <RemediesBand c={c} />}

        {view !== "chart" && view !== "remedies" && (
          <section className="band-cream py-8">
            <Container>
              {!c.timeKnown && view !== "insights" && <div className="mb-5"><TimeUnknownNote /></div>}
              {view === "insights" && (
                <div className="space-y-6">
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                    <Panel title="Key insights">
                      <KeyInsights c={c} tz={birth.tz} />
                      {range && <p className="mt-5 rounded-lg bg-muted px-3 py-2 text-xs text-plum/80">Moon across this day: {formatLon(range.start)} → {formatLon(range.end)}.{signOf(range.start) !== signOf(range.end) ? " It changes sign during the day, so the Moon sign is uncertain." : ""}</p>}
                    </Panel>
                    <div><h3 className="mb-4 font-display text-2xl font-semibold text-plum">Highlights</h3><Highlights c={c} /></div>
                  </div>
                  <Panel title="Planetary positions" note={`Sidereal positions, ${AYANAMSA_LABELS[settings.ayanamsa]} (${c.ayanamsa.toFixed(4)}°). Computed with an open-source ephemeris; accuracy about 1 arc-minute.`}><PlanetsTable c={c} /></Panel>
                </div>
              )}
              {view === "divisional" && <DivisionalSection c={c} style={style} ask />}
              {view === "dashas" && <DashaSection c={c} tz={birth.tz} />}
              {view === "yogas" && <YogaSection c={c} />}
              {view === "ashtakavarga" && <AshtakavargaSection c={c} />}
              {view === "shadbala" && <ShadbalaSection c={c} />}
              {view === "matching" && (
                <Panel title="Kundli Matching">
                  <p className="text-plum/80">Compare this chart with a partner's using the 36-point Ashtakoota system. Your details are carried over; add the other person's.</p>
                  <Link to={`/matching?${encodeBirth(birth)}`} className="btn-saffron mt-4">Match this chart <ArrowRight className="h-4 w-4" /></Link>
                </Panel>
              )}
            </Container>
          </section>
        )}
      </ViewTabs>
    </PageShell>
  );
}
