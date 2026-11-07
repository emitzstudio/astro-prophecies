import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, AlertTriangle, BookOpen, Compass, Pencil, RefreshCw } from "lucide-react";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { KpDetails } from "@/components/kp/KpDetails";
import { ChartGate } from "@/components/forms/ChartGate";
import { EditBirthButton } from "@/components/forms/EditBirthButton";
import { ChartToolbar } from "@/components/charts/ChartToolbar";
import { ChartView, LIGHT_TONES, type ChartStyle } from "@/components/charts/ChartView";
import { CityPicker } from "@/components/forms/CityPicker";
import { RealmIcon } from "@/components/RealmIcon";
import { Panel, vedicBodies, DivisionalSection } from "@/components/kundli/Sections";
import { useChartSettings, useChartStyle, useComputedChart } from "@/lib/useBirth";
import { useHomeCity } from "@/lib/useCity";
import { computeChart, planet, lordOfSign, AYANAMSA_LABELS, HOUSE_LABELS, DEFAULT_SETTINGS, type ChartData } from "@/lib/astro/engine";
import { formatDate, formatTime, resolveBirthTime, parseLocal, type BirthInput } from "@/lib/astro/time";
import { SIGNS, SIGN_GLYPHS, PLANET_NAMES, PLANET_GLYPHS, NAKSHATRAS, formatDeg, formatLon, signOf, degInSign, type PlanetId } from "@/lib/astro/constants";
import { kpLords, kpHouseSignificators, KP_MATTERS, matterSignificators, rulingPlanets } from "@/lib/astro/vedic";
import { aspects, hellenistic } from "@/lib/astro/western";
import { fourPillars, STEMS, STEMS_HAN, BRANCHES, BRANCHES_HAN, ANIMALS, ELEMENTS, type Element } from "@/lib/astro/bazi";
import { SIGN_TRAITS, ELEMENT_NOTES } from "@/data/interp";
import { ARTICLES } from "@/data/learn";
import { cityLabel } from "@/data/cities";
import { cn } from "@/lib/utils";

function ChartSummaryLine({ birth, extra }: { birth: BirthInput; extra?: string }) {
  const nav = useNavigate();
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>{birth.name || "Unnamed"} · {formatDate(new Date(birth.date + "T12:00:00Z"), "UTC")}{birth.timeUnknown ? ", time unknown" : `, ${birth.time}`} · {birth.place}{extra ? ` · ${extra}` : ""}</span>
      <EditBirthButton birth={birth} variant="link" />
      <button onClick={() => nav(window.location.pathname)} className="inline-flex items-center gap-1 text-sm font-semibold text-plum/70 hover:text-plum hover:underline"><Pencil className="h-3.5 w-3.5" aria-hidden /> New chart</button>
    </span>
  );
}

function GuideLinks({ realmName }: { realmName: string }) {
  const list = ARTICLES.filter((a) => a.realm === realmName);
  if (!list.length) return null;
  return (
    <Panel title="Guides">
      <ul className="space-y-2">
        {list.map((a) => (
          <li key={a.slug}><Link to={`/learn/${a.slug}`} className="flex items-center gap-2 text-plum hover:text-magenta"><BookOpen className="h-4 w-4 text-gold" aria-hidden />{a.title} <span className="text-xs text-plum/60">· {a.minutes} min</span></Link></li>
        ))}
      </ul>
    </Panel>
  );
}

function NeedsTime({ what }: { what: string }) {
  return (
    <Container className="py-10">
      <div className="card-cream mx-auto max-w-xl p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-saffron-deep" aria-hidden />
        <h2 className="mt-2 font-display text-2xl font-semibold text-plum">A birth time is needed</h2>
        <p className="mt-1 text-plum/80">{what} depends on the Ascendant, which changes every couple of hours. Add an approximate time to continue.</p>
      </div>
    </Container>
  );
}

/* ───────────── Vedic hub ───────────── */

export function VedicHub() {
  const tools: [string, string, string, string][] = [
    ["Free Kundli", "Rasi chart, 16 divisional charts, dashas, yogas, Ashtakavarga.", "/software/astrology", "flower"],
    ["Kundli Matching", "Ashtakoota Guna Milan with every koota explained.", "/software/matching", "heart"],
    ["Panchang & Muhurta", "Tithi, nakshatra, Rahu Kalam and Choghadiya for your city.", "/panchang", "moon"],
    ["KP System", "Placidus cusps with star and sub lords.", "/software/kp", "grid"],
    ["Prashna", "A chart for the moment a question is asked.", "/software/prashna", "help"],
    ["Remedies Centre", "Free remedies first — conduct, mantra, giving.", "/remedies", "sparkles"],
  ];
  return (
    <PageShell title="Vedic Jyotish">
      <PageHeader title="Vedic Jyotish" subtitle="The sidereal astrology of India, read in the Parashari tradition — with every rule shown and every calculation disclosed." side={["Sidereal", "Parashari", "Lahiri"]}>
        <Link to="/software/astrology" className="btn-saffron">Make a free Kundli <ArrowRight className="h-4 w-4" /></Link>
      </PageHeader>
      <section className="band-cosmic py-10">
        <Container>
          <SectionTitle light title="Inside the Vedic realm" sub="Every tool runs in your browser on a deterministic engine." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map(([t, d, to, ic]) => (
              <Link key={to} to={to} className="group flex gap-4 rounded-xl border border-gold/30 bg-white/5 p-5 transition-colors hover:border-gold hover:bg-white/10">
                <RealmIcon name={ic} className="h-10 w-10 shrink-0 text-gold" />
                <span>
                  <span className="flex items-center gap-1 font-display text-2xl font-semibold text-cream">{t} <ArrowRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" /></span>
                  <span className="text-sm text-cream/75">{d}</span>
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>
      <Container className="grid gap-6 py-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="What makes Vedic astrology distinct">
          <ul className="space-y-3 text-plum/85">
            <li><strong className="text-plum">Sidereal zodiac.</strong> Positions are measured against the fixed stars, about 24° behind the tropical zodiac today (the ayanamsa).</li>
            <li><strong className="text-plum">The Moon's nakshatra.</strong> 27 lunar mansions shape naming, matching and the Vimshottari dasha timeline.</li>
            <li><strong className="text-plum">Divisional charts.</strong> Each sign is subdivided to study particular areas — the Navamsa (D9) being the best known.</li>
            <li><strong className="text-plum">Remedies.</strong> Conduct, mantra and charity are the classical first steps; gemstones come last, with caution.</li>
          </ul>
        </Panel>
        <GuideLinks realmName="Vedic" />
      </Container>
    </PageShell>
  );
}

/* ───────────── Western ───────────── */

const WESTERN_IDS: PlanetId[] = ["Su", "Mo", "Me", "Ve", "Ma", "Ju", "Sa", "Ur", "Ne", "Pl"];
const ELEMENT_OF = ["Fire", "Earth", "Air", "Water"];

function WesternChart({ birth }: { birth: BirthInput }) {
  const [settings, setSettings] = useChartSettings("western", { ayanamsa: "tropical", houses: "placidus", node: "true" });
  const [style, setStyle] = useChartStyle("western", "wheel");
  const fixed = { ...settings, ayanamsa: "tropical" as const };
  const data = useComputedChart(birth, fixed);
  const asp = useMemo(() => (data ? aspects(data.chart, WESTERN_IDS) : []), [data]);
  if (!data) return null;
  const c = data.chart;
  const bodies = WESTERN_IDS.map((id) => { const p = planet(c, id); return { id, label: id, lon: p.lon, retro: p.retro }; });
  const sun = planet(c, "Su"), moon = planet(c, "Mo");
  const elements = [0, 0, 0, 0];
  WESTERN_IDS.slice(0, 7).forEach((id) => elements[planet(c, id).sign % 4]++);
  if (c.timeKnown) elements[signOf(c.ascendant) % 4]++;
  const total = elements.reduce((a, b) => a + b, 0);
  const asc = signOf(c.ascendant);
  return (
    <>
      <ChartToolbar style={style} onStyle={setStyle} styles={["wheel", "west", "north", "south"]} settings={fixed} onSettings={setSettings} lockAyanamsa />
      <section className="band-cosmic">
        <Container className="grid gap-8 py-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <ChartView style={style} bodies={bodies} ascSign={c.timeKnown ? asc : sun.sign} ascLon={c.timeKnown ? c.ascendant : null} cusps={c.timeKnown ? c.cusps : null} dark firstLabel={c.timeKnown ? "Asc" : "Sun"} aspects={asp.map((a) => ({ a: planet(c, a.a).lon, b: planet(c, a.b).lon, tone: a.tone }))} className="mx-auto max-w-[560px]" />
            <p className="mt-3 text-center text-xs text-cream/70">Tropical · {c.timeKnown ? HOUSE_LABELS[settings.houses] : "Solar houses (time unknown)"}{c.placidusFallback ? " · Porphyry used at this latitude" : ""}</p>
          </div>
          <div className="space-y-4">
            <h2 className="font-display text-3xl font-semibold text-cream">The Big Three</h2>
            {[
              ["☉", "Sun", sun.sign, "Core identity and purpose"],
              ["☽", "Moon", moon.sign, "Emotional needs and instincts"],
              ...(c.timeKnown ? [["↑", "Rising", asc, "How you meet the world"]] : []),
            ].map(([g, k, s, d]) => (
              <div key={k as string} className="flex gap-4 rounded-xl border border-gold/30 bg-white/5 p-4">
                <span className="font-display text-4xl text-gold" aria-hidden>{g}</span>
                <div>
                  <h3 className="font-display text-xl font-semibold text-cream">{k} in {SIGNS[s as number]} {SIGN_GLYPHS[s as number]}</h3>
                  <p className="text-sm text-cream/70">{d as string}</p>
                  <p className="text-sm text-cream/85">{SIGN_TRAITS[s as number]}</p>
                </div>
              </div>
            ))}
            {!c.timeKnown && <p className="text-sm text-gold-soft">Rising sign and houses need a birth time. The Moon may also change sign during the day.</p>}
          </div>
        </Container>
      </section>
      <Container className="grid gap-6 py-10 lg:grid-cols-3">
        <Panel title="Positions" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="table-cream w-full">
              <thead><tr><th>Body</th><th>Sign</th><th>Degree</th>{c.timeKnown && <th>House</th>}<th>Motion</th></tr></thead>
              <tbody>
                {WESTERN_IDS.map((id) => {
                  const p = planet(c, id);
                  return (
                    <tr key={id}>
                      <td><span className="mr-1.5 text-gold">{PLANET_GLYPHS[id]}</span>{PLANET_NAMES[id]}</td>
                      <td>{SIGN_GLYPHS[p.sign]} {SIGNS[p.sign]}</td>
                      <td className="tabular-nums">{formatDeg(p.deg)}</td>
                      {c.timeKnown && <td>{c.houseOf[id]}</td>}
                      <td>{p.retro ? "Retrograde" : "Direct"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Element balance" note="Seven traditional planets plus the Ascendant.">
          <ul className="space-y-3">
            {ELEMENT_OF.map((e, i) => (
              <li key={e}>
                <div className="flex justify-between text-sm text-plum"><span className="font-semibold">{e}</span><span>{elements[i]}</span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-plum/10"><div className={cn("h-full rounded-full", ["bg-saffron", "bg-teal", "bg-gold", "bg-cosmic"][i])} style={{ width: `${(elements[i] / total) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Major aspects" className="lg:col-span-2" note="Orbs: 8° conjunction and opposition, 6° square and trine, 4° sextile.">
          <ul className="grid gap-2 sm:grid-cols-2">
            {asp.map((a) => (
              <li key={a.a + a.b} className="flex items-center justify-between rounded-lg bg-white/60 px-3 py-2 text-sm">
                <span className="text-plum">{PLANET_NAMES[a.a]} <span className={cn("mx-1 font-bold", a.tone === "hard" ? "text-magenta" : a.tone === "soft" ? "text-teal-deep" : "text-gold")}>{a.glyph}</span> {PLANET_NAMES[a.b]}</span>
                <span className="text-plum/65">{a.name} · {a.orb.toFixed(1)}°</span>
              </li>
            ))}
          </ul>
        </Panel>
        <GuideLinks realmName="Western" />
      </Container>
    </>
  );
}

export function Western() {
  return (
    <PageShell title="Western Astrology">
      <PageHeader title="Western Astrology" subtitle="The tropical zodiac with Placidus houses and major aspects — the psychological tradition of modern astrology." side={["Tropical", "Placidus", "Aspects"]} />
      <ChartGate>{(b) => <><Container className="pt-4 text-sm text-plum/80"><ChartSummaryLine birth={b} /></Container><WesternChart birth={b} /></>}</ChartGate>
    </PageShell>
  );
}

/* ───────────── KP ───────────── */

function KpChart({ birth }: { birth: BirthInput }) {
  const [style, setStyle] = useChartStyle("kp", "south");
  const settings = useMemo(() => ({ ayanamsa: "kp" as const, houses: "placidus" as const, node: "mean" as const }), []);
  const data = useComputedChart(birth, settings);
  const [home] = useHomeCity();
  const nowChart = useMemo(() => computeChart(new Date(), home.lat, home.lon, settings), [home, settings]);
  const c = data?.chart;
  if (!data || !c) return null;
  if (!c.timeKnown) return <NeedsTime what="KP's cuspal sub lords" />;
  const birthTz = birth.tz || home.tz;
  return (
    <>
      <KpDetails c={c} style={style} onStyle={setStyle} rpCards={[
        { title: "Ruling planets — now", rp: rulingPlanets(nowChart, home.tz), sub: `For this moment at ${home.name} (change your city on the Panchang page). Day lord uses the civil weekday; strict KP uses the weekday from sunrise.` },
        { title: "Ruling planets — at birth", rp: rulingPlanets(c, birthTz), sub: "Used by some KP practitioners for birth-time rectification." },
      ]} />
      <Container className="grid gap-6 pb-12 lg:grid-cols-2">
        <Panel title="About KP">
          <p className="text-sm text-plum/80">Krishnamurti Paddhati, developed by K. S. Krishnamurti in the mid-20th century, divides each nakshatra into nine unequal sub-divisions in Vimshottari proportions. The sub lord of a house cusp is central to KP judgement.</p>
          <p className="mt-2 text-xs text-plum/60">Our KP ayanamsa is an approximation within a few arc-minutes; check sensitive sub lords near boundaries.</p>
        </Panel>
        <GuideLinks realmName="KP" />
      </Container>
    </>
  );
}

export function KP() {
  return (
    <PageShell title="KP System">
      <PageHeader title="KP System" subtitle="Krishnamurti Paddhati — Placidus cusps, the KP ayanamsa and star–sub lords for every cusp and planet." side={["Stars", "Subs", "Cusps"]} />
      <ChartGate>{(b) => <><Container className="pt-4 text-sm text-plum/80"><ChartSummaryLine birth={b} /></Container><KpChart birth={b} /></>}</ChartGate>
    </PageShell>
  );
}

/* ───────────── Chinese BaZi ───────────── */

const EL_COLOR: Record<Element, string> = { Wood: "bg-teal text-white", Fire: "bg-saffron-deep text-white", Earth: "bg-gold text-plum", Metal: "bg-cream text-plum border border-gold", Water: "bg-cosmic text-cream" };

function BaziView({ birth }: { birth: BirthInput }) {
  const res = useMemo(() => {
    const r = resolveBirthTime(birth);
    const { y, m, d, h, mi } = parseLocal(birth.date, birth.timeUnknown ? "12:00" : birth.time);
    return fourPillars(r.utc, y, h, mi, new Date(Date.UTC(y, m - 1, d)), !birth.timeUnknown);
  }, [birth]);
  const max = Math.max(...Object.values(res.counts));
  return (
    <>
      <section className="band-cosmic py-10">
        <Container>
          <p className="eyebrow text-gold-soft">Year of the {res.animal} · solar year {res.solarYear}</p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[...res.pillars].reverse().map((p) => (
              <div key={p.label} className={cn("overflow-hidden rounded-2xl border bg-white/5 text-center", p.label === "Day" ? "border-gold shadow-[0_0_40px_hsl(var(--gold)/0.25)]" : "border-gold/30")}>
                <p className="bg-white/10 py-2 text-sm font-semibold uppercase tracking-widest text-gold-soft">{p.label}{p.label === "Day" && " · Day Master"}</p>
                <div className="p-4">
                  <p className="font-display text-6xl text-cream" lang="zh">{STEMS_HAN[p.stem]}</p>
                  <p className="text-sm text-cream/80">{STEMS[p.stem]} · {p.yin ? "Yin" : "Yang"} {p.stemElement}</p>
                  <div className="mx-auto my-3 h-px w-10 bg-gold/50" />
                  <p className="font-display text-6xl text-cream" lang="zh">{BRANCHES_HAN[p.branch]}</p>
                  <p className="text-sm text-cream/80">{BRANCHES[p.branch]} · {ANIMALS[p.branch]} · {p.branchElement}</p>
                </div>
              </div>
            ))}
            {res.pillars.length < 4 && <div className="flex items-center justify-center rounded-2xl border border-dashed border-gold/30 p-4 text-center text-sm text-cream/60">Hour pillar needs a birth time</div>}
          </div>
        </Container>
      </section>
      <Container className="grid gap-6 py-10 lg:grid-cols-3">
        <Panel title="Day Master">
          <p className="font-display text-4xl text-plum"><span lang="zh">{STEMS_HAN[res.dayMaster.stem]}</span> {res.dayMaster.yin ? "Yin" : "Yang"} {res.dayMaster.stemElement}</p>
          <p className="mt-2 text-plum/80">In BaZi the Day Stem represents the self. {res.dayMaster.stemElement} is traditionally associated with {ELEMENT_NOTES[res.dayMaster.stemElement].toLowerCase()}.</p>
        </Panel>
        <Panel title="Five Elements" note="Visible stems and branches only (hidden stems not counted).">
          <ul className="space-y-3">
            {ELEMENTS.map((e) => (
              <li key={e}>
                <div className="flex justify-between text-sm"><span className="font-semibold text-plum">{e}</span><span className="text-plum/70">{res.counts[e]}</span></div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-plum/10"><div className={cn("h-full rounded-full", EL_COLOR[e])} style={{ width: `${max ? (res.counts[e] / max) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="How we calculate">
          <p className="text-sm text-plum/80">Year and month pillars follow the solar terms (the year turns at Lichun, the Sun at 315°). The day pillar uses the continuous 60-day cycle; births from 23:00 count toward the next day. Times are local civil time.</p>
        </Panel>
        <div className="lg:col-span-3"><GuideLinks realmName="Chinese" /></div>
      </Container>
    </>
  );
}

export function Chinese() {
  return (
    <PageShell title="Chinese BaZi">
      <PageHeader title="Chinese BaZi" subtitle="The Four Pillars of Destiny — heavenly stems and earthly branches for your year, month, day and hour." side={["Stems", "Branches", "Elements"]} />
      <ChartGate>{(b) => <><Container className="pt-4 text-sm text-plum/80"><ChartSummaryLine birth={b} /></Container><BaziView birth={b} /></>}</ChartGate>
    </PageShell>
  );
}

/* ───────────── Hellenistic ───────────── */

function HellenisticView({ birth }: { birth: BirthInput }) {
  const [style, setStyle] = useChartStyle("hellenistic", "wheel");
  const settings = useMemo(() => ({ ayanamsa: "tropical" as const, houses: "whole" as const, node: "mean" as const }), []);
  const data = useComputedChart(birth, settings);
  if (!data) return null;
  const c = data.chart;
  if (!c.timeKnown) return <NeedsTime what="Sect, the Lots and profections each" />;
  const h = hellenistic(c, data.resolved.utc);
  const ids: PlanetId[] = ["Su", "Mo", "Me", "Ve", "Ma", "Ju", "Sa"];
  const bodies = [...ids.map((id) => { const p = planet(c, id); return { id, label: id, lon: p.lon, retro: p.retro }; }), { id: "Fo", label: "⊗", lon: h.fortune }, { id: "Sp", label: "Sp", lon: h.spirit }];
  const yearLord = lordOfSign(h.profectedSign);
  const benefics = h.diurnal ? ["Jupiter (benefic of sect)", "Saturn (malefic of sect)"] : ["Venus (benefic of sect)", "Mars (malefic of sect)"];
  return (
    <>
      <ChartToolbar style={style} onStyle={setStyle} styles={["wheel", "south", "north"]} />
      <section className="band-cosmic">
        <Container className="grid gap-8 py-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <ChartView style={style} bodies={bodies} ascSign={signOf(c.ascendant)} ascLon={c.ascendant} cusps={null} dark firstLabel="Asc" className="mx-auto max-w-[540px]" />
          <div className="grid content-start gap-4 sm:grid-cols-2">
            {[
              ["Sect", h.diurnal ? "Day chart" : "Night chart", `The ${h.sectLight} is the light of the sect. ${benefics.join("; ")}.`],
              ["Lot of Fortune", formatLon(h.fortune), `Whole-sign house ${((signOf(h.fortune) - signOf(c.ascendant) + 12) % 12) + 1}. Associated with body and circumstance.`],
              ["Lot of Spirit", formatLon(h.spirit), `Whole-sign house ${((signOf(h.spirit) - signOf(c.ascendant) + 12) % 12) + 1}. Associated with mind and action.`],
              ["Annual profection", `Age ${h.age} · House ${h.profectedHouse}`, `${SIGNS[h.profectedSign]} is activated; ${PLANET_NAMES[yearLord]} is the lord of the year.`],
            ].map(([k, v, d]) => (
              <div key={k} className="rounded-xl border border-gold/30 bg-white/5 p-4">
                <p className="eyebrow text-gold-soft">{k}</p>
                <p className="mt-1 font-display text-2xl font-semibold text-cream">{v}</p>
                <p className="mt-1 text-sm text-cream/75">{d}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>
      <Container className="grid gap-6 py-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Whole-sign houses">
          <ul className="grid gap-2 sm:grid-cols-2">
            {Array.from({ length: 12 }, (_, i) => {
              const s = (signOf(c.ascendant) + i) % 12;
              const inside = ids.filter((id) => planet(c, id).sign === s);
              return (
                <li key={i} className={cn("rounded-lg px-3 py-2 text-sm", i + 1 === h.profectedHouse ? "bg-saffron/15 ring-1 ring-saffron" : "bg-white/60")}>
                  <span className="font-semibold text-plum">{i + 1}. {SIGNS[s]}</span> <span className="text-plum/60">· ruler {PLANET_NAMES[lordOfSign(s)]}</span>
                  <span className="block text-plum/75">{inside.length ? inside.map((x) => PLANET_NAMES[x]).join(", ") : "—"}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="About the tradition">
          <p className="text-sm text-plum/80">Hellenistic astrology flourished in the Mediterranean from roughly the 1st century BCE. It used whole-sign houses, traditional rulers, the day/night distinction (sect) and calculated points called Lots. Sources include Vettius Valens and Dorotheus of Sidon.</p>
        </Panel>
      </Container>
    </>
  );
}

export function Hellenistic() {
  return (
    <PageShell title="Hellenistic Astrology">
      <PageHeader title="Hellenistic Astrology" subtitle="The ancient Mediterranean tradition — sect, the Lots of Fortune and Spirit, and annual profections." side={["Sect", "Lots", "Time lords"]} />
      <ChartGate>{(b) => <><Container className="pt-4 text-sm text-plum/80"><ChartSummaryLine birth={b} /></Container><HellenisticView birth={b} /></>}</ChartGate>
    </PageShell>
  );
}

/* ───────────── Nadi ───────────── */

export function Nadi() {
  return (
    <PageShell title="Nadi Astrology">
      <PageHeader title="Nadi Astrology" subtitle="A South Indian tradition of palm-leaf manuscripts, and the Nadi techniques of planetary linkage." side={["Leaves", "Lineage", "Caution"]} />
      <Container className="grid gap-6 py-10 lg:grid-cols-2">
        <Panel title="The palm-leaf tradition">
          <p className="text-plum/85">Nadi readers, centred around Vaitheeswaran Koil in Tamil Nadu, say that ancient sages recorded individual lives on palm leaves. A visitor's thumb impression is used to search bundles of leaves, which are then read aloud in Tamil.</p>
          <p className="mt-3 text-plum/85">The authenticity and age of the leaves have never been independently established. We present the tradition for cultural interest only.</p>
        </Panel>
        <Panel title="Nadi chart techniques">
          <p className="text-plum/85">Separately, texts such as Bhrigu Nandi Nadi describe reading a chart by planetary linkages — planets in trine (1st, 5th, 9th) and adjacent signs (2nd, 12th) from each other — with less emphasis on houses.</p>
          <Link to="/software/astrology" className="btn-outline-plum mt-4">Open your Kundli to explore <ArrowRight className="h-4 w-4" /></Link>
        </Panel>
        <section className="band-cosmic rounded-2xl p-6 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-display text-3xl font-semibold text-cream"><AlertTriangle className="h-6 w-6 text-gold" aria-hidden /> Protect yourself</h2>
          <ul className="mt-3 grid gap-3 text-cream/85 md:grid-cols-3">
            <li>Do not share your thumbprint or ID documents with anyone you cannot verify.</li>
            <li>Ask for the full price in writing before any reading. Refuse sudden "remedy" fees.</li>
            <li>No reading can require expensive rituals to avert harm. Fear-based selling is a red flag.</li>
          </ul>
          <p className="mt-4 text-sm text-cream/70">Astro Prophecies does not offer Nadi leaf readings and is not affiliated with any Nadi centre.</p>
        </section>
      </Container>
    </PageShell>
  );
}

/* ───────────── Vastu ───────────── */

const VASTU: { dir: string; name: string; deity: string; element: string; rooms: string; avoid: string }[] = [
  { dir: "NW", name: "North-West (Vayavya)", deity: "Vayu", element: "Air", rooms: "Guest room, storage of finished goods, garage", avoid: "Main water storage" },
  { dir: "N", name: "North (Uttara)", deity: "Kubera", element: "Water", rooms: "Living room, study, safe or locker, open space", avoid: "Heavy structures, toilets" },
  { dir: "NE", name: "North-East (Ishanya)", deity: "Ishana (Shiva)", element: "Water", rooms: "Prayer room, meditation, open and light space", avoid: "Kitchen, toilets, heavy furniture" },
  { dir: "W", name: "West (Paschima)", deity: "Varuna", element: "Water", rooms: "Dining room, children's room, study", avoid: "Main entrance is debated" },
  { dir: "C", name: "Centre (Brahmasthan)", deity: "Brahma", element: "Space", rooms: "Keep open — courtyard or clear floor", avoid: "Pillars, staircases, toilets" },
  { dir: "E", name: "East (Purva)", deity: "Indra", element: "Air / Sun", rooms: "Entrance, living room, windows for morning light", avoid: "Tall walls blocking sunrise" },
  { dir: "SW", name: "South-West (Nairutya)", deity: "Nirriti", element: "Earth", rooms: "Master bedroom, heavy storage", avoid: "Entrance, open pits, water tanks" },
  { dir: "S", name: "South (Dakshina)", deity: "Yama", element: "Fire / Earth", rooms: "Bedrooms, heavy walls", avoid: "Main entrance in many texts" },
  { dir: "SE", name: "South-East (Agneya)", deity: "Agni", element: "Fire", rooms: "Kitchen, electrical equipment", avoid: "Bedroom, water storage" },
];
const ROOMS = ["Kitchen", "Prayer room", "Master bedroom", "Entrance", "Study", "Guest room", "Living room", "Dining room"];

export function Vastu() {
  const [sel, setSel] = useState("NE");
  const [room, setRoom] = useState("Kitchen");
  const cur = VASTU.find((v) => v.dir === sel)!;
  const fits = VASTU.filter((v) => v.rooms.toLowerCase().includes(room.toLowerCase().replace("master ", "")));
  return (
    <PageShell title="Vastu Shastra">
      <PageHeader title="Vastu Shastra" subtitle="The traditional Indian science of space and direction. Tap a zone to explore what each direction is associated with." side={["Directions", "Elements", "Harmony"]} />
      <section className="band-cosmic py-10">
        <Container className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <div className="relative mx-auto aspect-square max-w-[480px]">
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 font-display text-lg text-gold">N</div>
              <div className="grid h-full grid-cols-3 gap-1.5 rounded-2xl border-2 border-gold/60 p-1.5" role="radiogroup" aria-label="Vastu zones">
                {VASTU.map((v) => (
                  <button key={v.dir} role="radio" aria-checked={sel === v.dir} onClick={() => setSel(v.dir)}
                    className={cn("flex flex-col items-center justify-center rounded-lg p-2 text-center transition-colors", sel === v.dir ? "bg-[linear-gradient(160deg,hsl(var(--saffron)),hsl(var(--magenta)))] text-white" : fits.includes(v) ? "bg-gold/25 text-cream ring-1 ring-gold" : "bg-white/5 text-cream hover:bg-white/10")}>
                    <span className="font-display text-2xl font-semibold">{v.dir}</span>
                    <span className="text-xs opacity-80">{v.deity}</span>
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-cream/70"><Compass className="h-4 w-4" aria-hidden /> Plan oriented with north at the top. Use a compass at the centre of your home.</p>
          </div>
          <div className="space-y-4">
            <div className="rounded-2xl bg-cream p-6 text-plum">
              <p className="eyebrow text-magenta">Element · {cur.element}</p>
              <h2 className="font-display text-3xl font-semibold">{cur.name}</h2>
              <p className="mt-1 text-plum/75">Presiding deity: {cur.deity}</p>
              <dl className="mt-4 space-y-2">
                <div><dt className="text-sm font-semibold text-teal-deep">Traditionally suited for</dt><dd>{cur.rooms}</dd></div>
                <div><dt className="text-sm font-semibold text-magenta">Traditionally avoided</dt><dd>{cur.avoid}</dd></div>
              </dl>
            </div>
            <div className="rounded-2xl border border-gold/30 bg-white/5 p-6">
              <label className="text-sm font-semibold text-cream" htmlFor="vastu-room">Where does a room traditionally go?</label>
              <select id="vastu-room" className="mt-2 w-full rounded-lg border border-gold/40 bg-cosmic-deep px-3 py-2 text-cream" value={room} onChange={(e) => setRoom(e.target.value)}>
                {ROOMS.map((r) => <option key={r}>{r}</option>)}
              </select>
              <p className="mt-3 text-cream/85">{fits.length ? fits.map((f) => f.name).join(" · ") : "No single direction is prescribed."}</p>
              <p className="mt-1 text-xs text-cream/60">Highlighted on the grid in gold.</p>
            </div>
          </div>
        </Container>
      </section>
      <Container className="py-8">
        <p className="flex items-start gap-2 text-sm text-plum/75"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-saffron-deep" aria-hidden /> Vastu texts and schools differ. Never alter walls, plumbing or structure on Vastu grounds without a licensed architect or engineer — simple changes like light, order and cleanliness come first.</p>
      </Container>
    </PageShell>
  );
}
