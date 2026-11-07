import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, CircleDashed, HelpCircle, MinusCircle, RefreshCw, Search, XCircle, LayoutGrid, Scale, Grid3x3, Orbit } from "lucide-react";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { LIGHT_TONES } from "@/components/charts/ChartView";
import { ChartToolbar } from "@/components/charts/ChartToolbar";
import { ChartTrio } from "@/components/charts/ChartTrio";
import { VedicDetails } from "@/components/charts/ChartDetails";
import { ViewTabs, useViewParam, type ViewDef } from "@/components/layout/ViewTabs";
import { CityPicker } from "@/components/forms/CityPicker";
import { Panel, DivisionalSection } from "@/components/kundli/Sections";
import { KpDetails, PlanetChips } from "@/components/kp/KpDetails";
import { useChartStyle } from "@/lib/useBirth";
import { useHomeCity } from "@/lib/useCity";
import { computeChart, planet, lordOfSign, DEFAULT_SETTINGS, type ChartData } from "@/lib/astro/engine";
import { formatDate, formatTime } from "@/lib/astro/time";
import { SIGNS, PLANET_NAMES, NAKSHATRAS, formatDeg, degInSign, signOf } from "@/lib/astro/constants";
import { rulingPlanets } from "@/lib/astro/vedic";
import { HORARY_CATEGORIES, HORARY_QUESTIONS, matchFreeText, type HoraryQuestion } from "@/data/horary";
import { judgeKp, judgeTajik, kpPrashnaChart, tajikAspectList, KP_249, VERDICT_LABEL, type Verdict } from "@/lib/astro/prashna";
import { cityLabel } from "@/data/cities";
import { cn } from "@/lib/utils";

type Tab = "tajik" | "kp";

const VERDICT_STYLE: Record<Verdict, { cls: string; Icon: typeof CheckCircle2 }> = {
  yes: { cls: "border-teal bg-teal/10 text-teal", Icon: CheckCircle2 },
  likely: { cls: "border-teal/60 bg-teal/5 text-teal", Icon: CheckCircle2 },
  mixed: { cls: "border-gold bg-gold/10 text-plum", Icon: MinusCircle },
  unlikely: { cls: "border-magenta/60 bg-magenta/5 text-magenta", Icon: XCircle },
  unclear: { cls: "border-plum/30 bg-plum/5 text-plum", Icon: CircleDashed },
};

function VerdictCard({ verdict, title, reasons, children }: { verdict: Verdict; title: string; reasons: string[]; children?: React.ReactNode }) {
  const { cls, Icon } = VERDICT_STYLE[verdict];
  return (
    <section className={cn("rounded-2xl border-2 p-5 sm:p-6", cls)} aria-live="polite">
      <p className="eyebrow opacity-80">{title}</p>
      <p className="mt-1 flex items-center gap-2 font-display text-3xl font-semibold"><Icon className="h-7 w-7 shrink-0" aria-hidden />{VERDICT_LABEL[verdict]}</p>
      <ul className="mt-4 space-y-2 text-sm text-plum/85">
        {reasons.map((r, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />{r}</li>)}
      </ul>
      {children}
      <p className="mt-4 text-xs text-plum/60">A rule-based study aid applying the classical rules mechanically — not a prediction. Decisions about health, law, money or safety belong with qualified professionals.</p>
    </section>
  );
}

function QuestionPicker({ q, setQ }: { q: HoraryQuestion; setQ: (q: HoraryQuestion) => void }) {
  const [text, setText] = useState("");
  const [matched, setMatched] = useState<ReturnType<typeof matchFreeText> | null>(null);
  const ask = () => {
    const m = matchFreeText(text);
    setMatched(m);
    if (m.question) setQ(m.question);
  };
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <label className="block text-sm font-semibold text-plum">
        Choose a question
        <select value={q.id} onChange={(e) => { const n = HORARY_QUESTIONS.find((x) => x.id === e.target.value); if (n) { setQ(n); setMatched(null); } }} className="mt-1 w-full rounded-lg border border-gold/50 bg-white px-3 py-2.5 text-base font-normal text-plum focus:border-saffron focus:outline-none">
          {HORARY_CATEGORIES.map((cat) => (
            <optgroup key={cat} label={cat}>
              {HORARY_QUESTIONS.filter((x) => x.cat === cat).map((x) => <option key={x.id} value={x.id}>{x.q}</option>)}
            </optgroup>
          ))}
        </select>
        <span className="mt-1 block text-xs font-normal text-plum/60">50 questions in 10 groups, the same library for Tajik and KP.</span>
      </label>
      <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="block">
        <label htmlFor="free-q" className="text-sm font-semibold text-plum">Or type your own question</label>
        <div className="mt-1 flex gap-2">
          <textarea id="free-q" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Will I get the job I interviewed for last week?" className="min-h-[46px] w-full resize-y rounded-lg border border-gold/50 bg-white px-3 py-2 text-base text-plum focus:border-saffron focus:outline-none" />
          <button type="submit" disabled={!text.trim()} className="btn-saffron shrink-0 self-start disabled:opacity-50"><Search className="h-4 w-4" />Judge</button>
        </div>
        {matched?.sensitive && (
          <p className="mt-2 flex gap-2 rounded-lg bg-magenta/10 p-3 text-sm text-magenta" role="alert"><AlertTriangle className="h-4 w-4 shrink-0" />We don't judge questions about death, lifespan or self-harm. If you're struggling, please reach out to someone you trust or a local helpline — in India, Tele-MANAS 14416.</p>
        )}
        {matched && !matched.sensitive && (matched.question
          ? <p className="mt-2 text-sm text-plum/80">Read as: <span className="font-semibold">“{matched.question.q}”</span>. If that's not right, pick the closest question from the list.</p>
          : <p className="mt-2 text-sm text-plum/80">We couldn't match that to a house. Please pick the closest question from the list.</p>)}
      </form>
      {q.care && <p className="flex gap-2 rounded-lg bg-gold/15 p-3 text-sm text-plum lg:col-span-2"><AlertTriangle className="h-4 w-4 shrink-0 text-saffron-deep" />{q.care}</p>}
    </div>
  );
}

function MomentCards({ c, house }: { c: ChartData; house: number }) {
  const asc = signOf(c.ascendant);
  const moon = planet(c, "Mo");
  const LL = lordOfSign(asc);
  const ks = (asc + house - 1) % 12;
  const KL = lordOfSign(ks);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[
        ["Prashna Lagna (querent)", `${SIGNS[asc]} ${formatDeg(degInSign(c.ascendant))}`, `Lord ${PLANET_NAMES[LL]} in ${SIGNS[planet(c, LL).sign]}, house ${c.signHouseOf[LL]}`],
        [`House ${house} (the matter)`, SIGNS[ks], `Lord ${PLANET_NAMES[KL]} in ${SIGNS[planet(c, KL).sign]}, house ${c.signHouseOf[KL]}`],
        ["Moon (the mind of the question)", `${SIGNS[moon.sign]} ${formatDeg(moon.deg)}`, `${NAKSHATRAS[moon.nakshatra]} pada ${moon.pada} · house ${c.signHouseOf.Mo}`],
        ["Moon's motion", `${moon.speed.toFixed(2)}° / day`, "Its next aspect describes how the matter unfolds"],
      ].map(([k, v, s]) => (
        <div key={k} className="rounded-xl border border-gold/40 bg-white/70 p-4">
          <p className="eyebrow text-saffron-deep">{k}</p>
          <p className="font-display text-2xl font-semibold text-plum">{v}</p>
          <p className="text-sm text-plum/75">{s}</p>
        </div>
      ))}
    </div>
  );
}

const TAJIK_VIEWS: ViewDef[] = [
  { id: "chart", label: "Chart", icon: LayoutGrid },
  { id: "judgement", label: "Judgement", icon: Scale },
  { id: "divisional", label: "Divisional charts", icon: Grid3x3 },
  { id: "aspects", label: "Tajik aspects", icon: Orbit },
];

function TajikTab({ at, city, q }: { at: Date; city: { lat: number; lon: number; tz: string }; q: HoraryQuestion }) {
  const [style, setStyle] = useChartStyle("prashna-tajik", "north");
  const [view, setView] = useViewParam(TAJIK_VIEWS.map((v) => v.id), "chart");
  const c = useMemo(() => computeChart(at, city.lat, city.lon, DEFAULT_SETTINGS, true), [at, city]);
  const j = useMemo(() => judgeTajik(c, q.tajik), [c, q]);
  const aspects = useMemo(() => tajikAspectList(c), [c]);
  const [showAll, setShowAll] = useState(false);
  const yogas = showAll ? j.yogas : j.yogas.filter((y) => y.present);
  return (
    <>
      <ChartToolbar style={style} onStyle={setStyle} />
      <ViewTabs views={TAJIK_VIEWS} value={view} onChange={setView} label="Tajik Prashna views">
        {view === "chart" && (
          <section className="band-cosmic py-8 sm:py-10">
            <Container className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="pt-3">
                <ChartTrio c={c} style={style} footer="Lahiri ayanamsa · whole-sign houses from the Prashna Lagna · Tajik uses the seven visible planets" />
              </div>
              <div className="space-y-4">
                <VedicDetails c={c} />
                <button onClick={() => setView("judgement")} className="btn-saffron w-full"><Scale className="h-4 w-4" /> See the judgement: {VERDICT_LABEL[j.verdict]}</button>
              </div>
            </Container>
          </section>
        )}

        {view === "judgement" && (
          <Container className="space-y-6 py-10">
            <MomentCards c={c} house={q.tajik} />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <VerdictCard verdict={j.verdict} title={`Tajik judgement · house ${j.karyaHouse} (${SIGNS[j.karyaSign]})`} reasons={j.reasons}>
                <p className="mt-4 text-sm text-plum"><span className="font-semibold">Significators:</span> {PLANET_NAMES[j.lagnaLord]} (Lagna lord, the querent) and {PLANET_NAMES[j.karyaLord]} (lord of the matter){j.pair?.aspect ? ` — ${j.pair.aspect.label}, ${j.pair.gap.toFixed(1)}° apart within an orb of ${j.pair.orb.toFixed(1)}°` : ""}.</p>
              </VerdictCard>
              <Panel title="Tajik yogas" note="The sixteen Tajik yogas, as taught in Neelkanthi and The Art of Prashna, tested between the Lagna lord and the lord of the matter (and the Moon).">
                <div className="mb-3 flex justify-end"><button className="text-sm font-semibold text-saffron-deep underline" onClick={() => setShowAll((v) => !v)}>{showAll ? "Show only yogas present" : "Show every yoga tested"}</button></div>
                {yogas.length === 0 && <p className="text-sm text-plum/70">None of the tested yogas form between these significators.</p>}
                <ul className="divide-y divide-border/60">
                  {yogas.map((y) => (
                    <li key={y.name} className={cn("py-3", !y.present && "opacity-60")}>
                      <p className="flex items-center gap-2 font-semibold text-plum">
                        <span className={cn("rounded px-1.5 py-0.5 text-xs", y.effect === "good" ? "bg-teal/15 text-teal" : y.effect === "bad" ? "bg-magenta/10 text-magenta" : "bg-gold/20 text-plum")}>{y.present ? (y.effect === "good" ? "Helps" : y.effect === "bad" ? "Hinders" : "Modifies") : "Absent"}</span>
                        {y.name}
                      </p>
                      <p className="mt-1 text-sm text-plum/80">{y.detail}</p>
                      <p className="mt-0.5 text-xs text-plum/55">{y.rule}</p>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          </Container>
        )}

        {view === "divisional" && (
          <Container className="py-10">
            <SectionTitle title="Divisional charts of the Prashna" sub="Vargas cast for the moment of the question. The Navamsa (D9) is often checked to confirm the promise of the main chart." />
            <DivisionalSection c={c} style={style} />
          </Container>
        )}

        {view === "aspects" && (
          <Container className="py-10">
            <SectionTitle title="Tajik aspects in this chart" sub="Friendly: 3/11 (sextile) and 5/9 (trine). Inimical: 4/10 (square) and 7 (opposition). Orb = half the sum of both planets' deeptamsha (Su 15, Mo 12, Ju 9, Sa 9, Ma 8, Me 7, Ve 7)." />
            <div className="overflow-x-auto rounded-xl border border-gold/40 bg-white/60">
              <table className="table-cream w-full min-w-[640px] text-sm">
                <thead><tr><th>Faster</th><th>Slower</th><th>Aspect</th><th>Gap</th><th>Orb</th><th>State</th></tr></thead>
                <tbody>
                  {aspects.map((a) => (
                    <tr key={a.fast + a.slow}>
                      <td className="font-semibold" style={{ color: LIGHT_TONES[a.fast] }}>{PLANET_NAMES[a.fast]}</td>
                      <td className="font-semibold" style={{ color: LIGHT_TONES[a.slow] }}>{PLANET_NAMES[a.slow]}</td>
                      <td>{a.aspect?.label}</td>
                      <td className="tabular-nums">{a.gap.toFixed(1)}°</td>
                      <td className="tabular-nums">{a.orb.toFixed(1)}°</td>
                      <td>{a.ithasala ? (a.purna ? "Purna Ithasala (exact)" : "Ithasala (applying)") : a.ishrafa ? "Ishrafa (separating)" : a.future ? "Future Ithasala" : "Out of orb"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Container>
        )}
      </ViewTabs>
    </>
  );
}

function KpTab({ at, city, q }: { at: Date; city: { lat: number; lon: number; tz: string; name: string }; q: HoraryQuestion }) {
  const [style, setStyle] = useChartStyle("prashna-kp", "south");
  const [numText, setNumText] = useState("");
  const num = Number(numText);
  const validNum = Number.isInteger(num) && num >= 1 && num <= 249 ? num : null;
  const c = useMemo(() => kpPrashnaChart(at, city.lat, city.lon, validNum), [at, city, validNum]);
  const j = useMemo(() => judgeKp(c, q, city.tz), [c, q, city.tz]);
  const seg = validNum ? KP_249[validNum - 1] : null;
  const judgement = (
      <Container className="grid gap-6 py-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <VerdictCard verdict={j.verdict} title={`KP judgement · cusp ${j.cusp} sub lord ${PLANET_NAMES[j.csl]}`} reasons={j.reasons}>
          <dl className="mt-4 grid gap-2 text-sm text-plum sm:grid-cols-2">
            <div><dt className="font-semibold">Houses that support</dt><dd>{q.kp.fav.join(", ")}</dd></div>
            <div><dt className="font-semibold">Houses that deny</dt><dd>{q.kp.neg.join(", ")}</dd></div>
            <div><dt className="font-semibold">Sub lord's star lord</dt><dd>{PLANET_NAMES[j.cslStar]} → houses {j.strong.join(", ") || "—"}</dd></div>
            <div><dt className="font-semibold">Sub lord itself</dt><dd>houses {j.weak.join(", ") || "—"}</dd></div>
          </dl>
        </VerdictCard>
        <div className="space-y-6">
          <Panel title="Timing pointers" note="Fruitful significators that are also ruling planets at the moment of judgement — their dasha/bhukti or transits are the classical timing keys.">
            <p className="text-sm text-plum"><span className="font-semibold">Fruitful significators:</span></p>
            <div className="mt-1"><PlanetChips ids={j.fruitful} /></div>
            <p className="mt-3 text-sm text-plum"><span className="font-semibold">Ruling planets now:</span></p>
            <div className="mt-1"><PlanetChips ids={j.rp} /></div>
            <p className="mt-3 text-xs text-plum/60">{j.moonRelevant ? "The Moon signifies the matter, so the query is treated as sincere and relevant." : "The Moon does not clearly connect to the matter; Krishnamurti would ask whether the question is sincere or timely."}</p>
          </Panel>
        </div>
      </Container>
  );
  return (
    <>
      <Container className="pb-6">
        <div className="flex flex-wrap items-end gap-4 rounded-xl border border-gold/40 bg-white/60 p-4">
          <label className="text-sm font-semibold text-plum">
            Horary number (1–249, optional)
            <input inputMode="numeric" value={numText} onChange={(e) => setNumText(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="e.g. 108" className="mt-1 block w-32 rounded-lg border border-gold/50 bg-white px-3 py-2 text-base font-normal text-plum focus:border-saffron focus:outline-none" />
          </label>
          <p className="max-w-xl text-sm text-plum/75">
            {seg ? <>Number {seg.n}: Lagna fixed at {SIGNS[seg.sign]} {formatDeg(degInSign(seg.start))} (star {PLANET_NAMES[seg.star]}, sub {PLANET_NAMES[seg.sub]}). Planets stay at the moment of judgement, as Krishnamurti taught.</>
              : numText ? "Enter a whole number from 1 to 249." : "Krishnamurti asked the querent to think of a number from 1 to 249; each marks one sub of the zodiac and fixes the Lagna. Leave empty to use the Lagna of this moment."}
          </p>
        </div>
      </Container>

      <KpDetails c={c} style={style} onStyle={setStyle} highlightCusp={j.cusp} extraViews={[{ view: { id: "judgement", label: "Judgement", icon: Scale }, content: judgement }]} chartNote={validNum ? `Horary number ${validNum}` : "Lagna of the moment"} rpCards={[
        { title: "Ruling planets — at the question", rp: rulingPlanets(c, city.tz), sub: `${formatTime(at, city.tz)} at ${city.name}. Day lord uses the civil weekday.` },
      ]} />
    </>
  );
}

export function Prashna() {
  const [city, setCity] = useHomeCity();
  const [at, setAt] = useState(() => new Date());
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "kp" ? "kp" : "tajik";
  const qid = params.get("q");
  const q = HORARY_QUESTIONS.find((x) => x.id === qid) ?? HORARY_QUESTIONS[0];
  const setQ = (n: HoraryQuestion) => { const p = new URLSearchParams(params); p.set("q", n.id); setParams(p, { replace: true }); };
  const setTab = (t: Tab) => { const p = new URLSearchParams(params); p.set("tab", t); setParams(p, { replace: true }); };
  const tabs: { id: Tab; label: string; sub: string }[] = [
    { id: "tajik", label: "Tajik Prashna", sub: "Ithasala & the 16 yogas" },
    { id: "kp", label: "KP Prashna", sub: "Cuspal sub lord & 1–249" },
  ];
  return (
    <PageShell title="Prashna">
      <PageHeader title="Prashna" subtitle="Horary astrology: a chart for the moment a sincere question is asked, judged by Tajik or Krishnamurti (KP) rules." side={["Question", "Moment", "Answer"]}>
        <div className="flex flex-wrap items-end gap-3">
          <label className="w-full max-w-xs text-sm font-semibold text-plum">Where you are<CityPicker className="mt-1" value={cityLabel(city)} onChange={setCity} /></label>
          <button className="btn-saffron" onClick={() => setAt(new Date())}><RefreshCw className="h-4 w-4" /> Cast for this moment</button>
          <p className="text-sm text-plum/70">Cast {formatDate(at, city.tz, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, {formatTime(at, city.tz)}</p>
        </div>
      </PageHeader>

      <Container className="pt-6">
        <div role="tablist" aria-label="Prashna system" className="grid grid-cols-2 gap-2 rounded-2xl border border-gold/40 bg-white/60 p-1.5 sm:inline-grid sm:min-w-[480px]">
          {tabs.map((t) => (
            <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} onClick={() => setTab(t.id)}
              className={cn("rounded-xl px-4 py-2.5 text-left transition", tab === t.id ? "bg-cosmic text-cream shadow" : "text-plum hover:bg-gold/15")}>
              <span className="block font-display text-xl font-semibold">{t.label}</span>
              <span className={cn("block text-xs", tab === t.id ? "text-cream/70" : "text-plum/60")}>{t.sub}</span>
            </button>
          ))}
        </div>
        <div className="mt-6 rounded-2xl border border-gold/40 bg-cream p-5">
          <QuestionPicker q={q} setQ={setQ} />
          <p className="mt-3 flex items-center gap-1.5 text-xs text-plum/60"><HelpCircle className="h-3.5 w-3.5" />Ask once, sincerely, and cast at the moment you ask. Repeating a question for a different answer is against tradition.</p>
        </div>
      </Container>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-6">
        {tab === "tajik" ? <TajikTab at={at} city={city} q={q} /> : <KpTab at={at} city={city} q={q} />}
      </div>

      <Container className="pb-12 text-sm text-plum/70">
        <p>New to horary? Read <Link to="/learn/kp-system" className="font-semibold text-saffron-deep underline">KP in Brief</Link>, or compare with your <Link to="/software/kp" className="font-semibold text-saffron-deep underline">KP birth chart</Link>.</p>
      </Container>
    </PageShell>
  );
}
