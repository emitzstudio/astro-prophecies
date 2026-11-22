import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { HelpCircle, LayoutDashboard, Scale, Grid3x3, Orbit, Table2, NotebookPen, Clock, Printer, Info, Search, AlertTriangle, CheckCircle2, MinusCircle, XCircle, CircleDashed, Save, Trash2, Link2 } from "lucide-react";
import { SoftwareShell, ToolBtn, ToolSep, ToolSelect, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, NumTile, Tone, MethodNote, P, H3, FIELD, BTN, BTN_GHOST } from "@/components/studio/kit";
import { CuspTable, PlanetKpTable, RulingTable, Chips } from "@/components/studio/kpTables";
import { ChartView, CHART_STYLES, type ChartStyle } from "@/components/charts/ChartView";
import { vedicBodies } from "@/components/kundli/Sections";
import { CityPicker } from "@/components/forms/CityPicker";
import { useHomeCity } from "@/lib/useCity";
import { useChartStyle } from "@/lib/useBirth";
import { useVaultList } from "@/hooks/useAccount";
import { cityLabel, type City } from "@/data/cities";
import { computeChart, planet, lordOfSign, DEFAULT_SETTINGS, type ChartData } from "@/lib/astro/engine";
import { formatDate, formatTime, formatOffset, zoneOffsetMinutes, type BirthInput, type ResolvedTime } from "@/lib/astro/time";
import { SIGNS, PLANET_NAMES, NAKSHATRAS, formatDeg, degInSign, signOf } from "@/lib/astro/constants";
import { HORARY_CATEGORIES, HORARY_QUESTIONS, matchFreeText, type HoraryQuestion } from "@/data/horary";
import { judgeKp, judgeTajik, kpPrashnaChart, tajikAspectList, KP_249, VERDICT_LABEL, type Verdict } from "@/lib/astro/prashna";
import { KundliOverview } from "@/components/studio/KundliTab";
import { DEFAULT_PREFS } from "@/components/studio/prefs";
import { cn } from "@/lib/utils";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "question", label: "Question", icon: HelpCircle },
  { id: "kundli", label: "Kundli", icon: LayoutDashboard },
  { id: "tajik", label: "Tajik Judgement", icon: Scale },
  { id: "kp", label: "KP Judgement", icon: Grid3x3 },
  { id: "aspects", label: "Tajik Aspects", icon: Orbit },
  { id: "tables", label: "KP Tables", icon: Table2 },
  { id: "log", label: "Question Log", icon: NotebookPen },
] as const;
type TabId = (typeof TABS)[number]["id"];

interface LogEntry { id: string; at: string; q: string; qid: string; place: string; tajik: Verdict; kp: Verdict; n: number | null }

const VSTYLE: Record<Verdict, { tone: "good" | "bad" | "mixed" | "neutral"; Icon: typeof CheckCircle2 }> = {
  yes: { tone: "good", Icon: CheckCircle2 }, likely: { tone: "good", Icon: CheckCircle2 }, mixed: { tone: "mixed", Icon: MinusCircle },
  unlikely: { tone: "bad", Icon: XCircle }, unclear: { tone: "neutral", Icon: CircleDashed },
};
const SHORT: Record<Verdict, string> = { yes: "Favourable", likely: "Leaning yes", mixed: "Mixed", unlikely: "Unfavourable", unclear: "Unclear" };

export default function PrashnaStudio() {
  const nav = useNavigate();
  const { tab, go, params, setParams } = useShellTab<TabId>(TABS, "question");
  const [city, setCity] = useHomeCity();
  const [style, setStyle] = useChartStyle("prashna-studio", "north");
  const [log, setLog] = useVaultList<LogEntry>("prashna.log", "Sign in with Google to keep a question log. It is private to your account.");
  const [help, setHelp] = useState(false);

  const atParam = params.get("at");
  const at = useMemo(() => { const d = atParam ? new Date(atParam) : null; return d && !isNaN(d.getTime()) ? d : new Date(); }, [atParam]);
  const q = HORARY_QUESTIONS.find((x) => x.id === params.get("q")) ?? HORARY_QUESTIONS[0];
  const nRaw = Number(params.get("n"));
  const num = Number.isInteger(nRaw) && nRaw >= 1 && nRaw <= 249 ? nRaw : null;

  const set = (patch: Record<string, string | null>) => setParams((p) => { const n = new URLSearchParams(p); for (const [k, v] of Object.entries(patch)) { if (v === null) n.delete(k); else n.set(k, v); } return n; }, { replace: true });
  const castNow = () => { set({ at: new Date().toISOString() }); toast.success("Cast for this moment"); };

  const tc = useMemo(() => computeChart(at, city.lat, city.lon, DEFAULT_SETTINGS, true), [at, city]);
  const kc = useMemo(() => kpPrashnaChart(at, city.lat, city.lon, num), [at, city, num]);
  const tj = useMemo(() => judgeTajik(tc, q.tajik), [tc, q]);
  const kj = useMemo(() => judgeKp(kc, q, city.tz), [kc, q, city.tz]);

  const saveLog = () => {
    const e: LogEntry = { id: `${Date.now()}`, at: at.toISOString(), q: q.q, qid: q.id, place: cityLabel(city), tajik: tj.verdict, kp: kj.verdict, n: num };
    setLog((l) => { toast.success("Saved to your question log"); return [e, ...l].slice(0, 100); });
  };
  const copy = () => { const p = new URLSearchParams(params); p.set("at", at.toISOString()); void navigator.clipboard?.writeText(`${window.location.origin}/software/prashna?${p.toString()}`); toast.success("Link copied — it fixes the moment and question"); };

  let content: ReactNode;
  if (tab === "question") content = <QuestionTab q={q} setQ={(n) => set({ q: n.id })} at={at} city={city} setCity={setCity} castNow={castNow} num={num} setNum={(n) => set({ n: n ? String(n) : null })} tj={tj.verdict} kj={kj.verdict} go={go} />;
  else if (tab === "kundli") content = <div className="p-2"><PrashnaKundli c={tc} at={at} city={city} style={style} /></div>;
  else if (tab === "tajik") content = <TajikTab c={tc} q={q} j={tj} style={style} />;
  else if (tab === "kp") content = <KpTab c={kc} q={q} j={kj} style={style} num={num} />;
  else if (tab === "aspects") content = <AspectsTab c={tc} />;
  else if (tab === "tables") content = <TablesTab c={kc} cusp={kj.cusp} tz={city.tz} at={at} place={cityLabel(city)} />;
  else content = <LogTab log={log} onDelete={(id) => setLog((l) => l.filter((x) => x.id !== id))} onOpen={(e) => { set({ at: e.at, q: e.qid, n: e.n ? String(e.n) : null }); go("tajik"); }} />;

  const menus: ShellMenu[] = [
    { label: "File", items: [
      { label: "Cast for this moment", icon: Clock, onSelect: castNow },
      { label: "Save to question log", icon: Save, onSelect: saveLog },
      { label: "Copy link to this question", icon: Link2, onSelect: copy },
      { label: "Print", icon: Printer, onSelect: () => window.print() },
      "sep",
      { label: "Close software", onSelect: () => nav("/software") },
    ] },
    { label: "Judge", items: TABS.map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Questions", items: HORARY_CATEGORIES.map((cat) => ({ label: cat, sub: HORARY_QUESTIONS.filter((x) => x.cat === cat).map((x) => ({ label: x.q, onSelect: () => { set({ q: x.id }); if (tab === "question" || tab === "log") go("tajik"); } })) })) },
    { label: "Help", items: [{ label: "How to use Prashna Studio", icon: Info, onSelect: () => setHelp(true) }, { label: "Student's Corner (courses)", onSelect: () => nav("/university") }, "sep", { label: "All software", onSelect: () => nav("/software") }] },
  ];

  return (
    <SoftwareShell app="Prashna Studio" docTitle={q.q} vars={APP_THEMES.prashna} menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      mark={<span className="flex h-6 w-6 items-center justify-center rounded bg-[var(--st-title-ink)] font-display text-[15px] font-bold text-[var(--st-title)]">?</span>}
      toolbar={<>
        <ToolBtn icon={Clock} label="Now" onClick={castNow} />
        <ToolBtn icon={Save} label="Log it" onClick={saveLog} />
        <ToolSep />
        <ToolSelect<ChartStyle> label="Chart style" value={style} onChange={setStyle} options={CHART_STYLES} />
      </>}
      status={<><span>{formatDate(at, city.tz, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} {formatTime(at, city.tz)}</span><span>· {cityLabel(city).split(",")[0]}</span><span className="hidden sm:inline">· Tajik {SHORT[tj.verdict]} · KP {SHORT[kj.verdict]}</span></>}
      disclaimer={disclaim("Prashna is a rule-based study aid applying classical rules mechanically — not a prediction. Health, legal, money and safety decisions belong with qualified professionals.")}
      dialogs={<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Prashna Studio" lines={[
        "Choose one of 50 questions, or type your own and it is matched to the right house.",
        "The chart is cast for the moment and place you ask. Use Now to recast; File › Copy link to this question keeps the exact moment.",
        "Tajik Judgement reads Ithasala and the sixteen Tajik yogas between the Lagna lord and the lord of the matter.",
        "KP Judgement reads the cuspal sub lord; you may enter a horary number from 1 to 249 to fix the Lagna.",
        "Ask once, sincerely. Questions about death, lifespan or harming anyone are never judged.",
      ]} />}>
      {content}
    </SoftwareShell>
  );
}

/* ───────── Kundli of the moment ───────── */

/** The shared Kundli block (D1, Chalit, D9, SAV, key information, dashas, positions) for the Prashna moment. */
function PrashnaKundli({ c, at, city, style }: { c: ChartData; at: Date; city: City; style: ChartStyle }) {
  const off = zoneOffsetMinutes(city.tz, at.getTime());
  const local = new Date(at.getTime() + off * 60000).toISOString();
  const birth: BirthInput = { name: "Prashna", date: local.slice(0, 10), time: local.slice(11, 16), timeUnknown: false, place: cityLabel(city), lat: city.lat, lon: city.lon, tz: city.tz, tzMode: "zone" };
  const resolved: ResolvedTime = { utc: at, offsetMinutes: off, offsetLabel: formatOffset(off), modeLabel: "Time zone" };
  return <KundliOverview d1Title="Prashna chart · D1" c={c} birth={birth} resolved={resolved} tz={city.tz} prefs={{ ...DEFAULT_PREFS, style }} />;
}

/* ───────── Question ───────── */

function QuestionTab({ q, setQ, at, city, setCity, castNow, num, setNum, tj, kj, go }: {
  q: HoraryQuestion; setQ: (q: HoraryQuestion) => void; at: Date; city: City; setCity: (c: City) => void;
  castNow: () => void; num: number | null; setNum: (n: number | null) => void; tj: Verdict; kj: Verdict; go: (t: TabId) => void;
}) {
  const [text, setText] = useState("");
  const [matched, setMatched] = useState<ReturnType<typeof matchFreeText> | null>(null);
  const [numText, setNumText] = useState(num ? String(num) : "");
  const ask = () => { const m = matchFreeText(text); setMatched(m); if (m.question) setQ(m.question); };
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Pane title="1 · The question" bodyClass="p-3 space-y-3">
        <form onSubmit={(e) => { e.preventDefault(); ask(); }}>
          <label htmlFor="pq-free" className="text-[12px] font-semibold text-[var(--st-ink)]/80">Type your question</label>
          <div className="mt-1 flex gap-2">
            <textarea id="pq-free" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Will I get the job I interviewed for last week?" className={cn(FIELD, "resize-y")} />
            <button type="submit" disabled={!text.trim()} className={cn(BTN, "self-start")}><Search className="h-3.5 w-3.5" />Match</button>
          </div>
        </form>
        {matched?.sensitive && <p role="alert" className="flex gap-2 rounded bg-[#B3261E]/10 p-2.5 text-[12.5px] text-[#8E1F18]"><AlertTriangle className="h-4 w-4 shrink-0" />We don't judge questions about death, lifespan or self-harm. If you're struggling, please reach out to someone you trust or a local helpline — in India, Tele-MANAS 14416.</p>}
        {matched && !matched.sensitive && <p className="text-[12.5px] text-[var(--st-ink)]/80">{matched.question ? <>Read as <strong>“{matched.question.q}”</strong>. If that's not right, pick the closest one below.</> : "We couldn't match that to a house — please pick the closest question below."}</p>}
        <label className="block text-[12px] font-semibold text-[var(--st-ink)]/80">
          Or choose from the library
          <select value={q.id} onChange={(e) => { const n = HORARY_QUESTIONS.find((x) => x.id === e.target.value); if (n) { setQ(n); setMatched(null); } }} className={cn(FIELD, "mt-1")}>
            {HORARY_CATEGORIES.map((cat) => <optgroup key={cat} label={cat}>{HORARY_QUESTIONS.filter((x) => x.cat === cat).map((x) => <option key={x.id} value={x.id}>{x.q}</option>)}</optgroup>)}
          </select>
        </label>
        <div className="rounded border border-[var(--st-line)] bg-[var(--st-head)]/50 p-3">
          <p className="font-display text-[19px] font-semibold text-[var(--st-ink)]">“{q.q}”</p>
          <p className="mt-1 text-[12px] text-[var(--st-ink)]/70">Tajik: house {q.tajik} · KP: cusp {q.kp.cusp}, supporting {q.kp.fav.join(", ")}, denying {q.kp.neg.join(", ")}</p>
          {q.care && <p className="mt-2 flex gap-1.5 text-[12px] text-[var(--st-ink)]"><AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--st-accent)]" />{q.care}</p>}
        </div>
      </Pane>
      <div className="space-y-3">
        <Pane title="2 · The moment" bodyClass="p-3 space-y-3">
          <label className="block text-[12px] font-semibold text-[var(--st-ink)]/80">Where you are<CityPicker className="mt-1" value={cityLabel(city)} onChange={setCity} /></label>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={castNow} className={BTN}><Clock className="h-3.5 w-3.5" />Cast for this moment</button>
            <span className="text-[12.5px] tabular-nums text-[var(--st-ink)]/75">{formatDate(at, city.tz, { weekday: "short", day: "numeric", month: "short" })}, {formatTime(at, city.tz)}</span>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); const n = Number(numText); setNum(Number.isInteger(n) && n >= 1 && n <= 249 ? n : null); }} className="flex flex-wrap items-end gap-2">
            <label className="text-[12px] font-semibold text-[var(--st-ink)]/80">KP horary number (1–249, optional)
              <input inputMode="numeric" value={numText} onChange={(e) => setNumText(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="e.g. 108" className={cn(FIELD, "mt-1 w-28")} />
            </label>
            <button type="submit" className={BTN_GHOST}>Use number</button>
            {num && <button type="button" onClick={() => { setNumText(""); setNum(null); }} className="text-[12px] font-semibold text-[var(--st-accent)] hover:underline">Clear</button>}
          </form>
          <MethodNote>Krishnamurti asked the querent to think of a number from 1 to 249; each marks one sub of the zodiac and fixes the Lagna. Planets stay at the moment of judgement.</MethodNote>
        </Pane>
        <Pane title="3 · The answer" bodyClass="p-3">
          <div className="grid grid-cols-2 gap-2">
            <NumTile label="Tajik" value={SHORT[tj]} onClick={() => go("tajik")} tone={VSTYLE[tj].tone === "neutral" ? undefined : VSTYLE[tj].tone} sub="Open judgement" />
            <NumTile label="KP" value={SHORT[kj]} onClick={() => go("kp")} tone={VSTYLE[kj].tone === "neutral" ? undefined : VSTYLE[kj].tone} sub="Open judgement" />
          </div>
          <p className="mt-2 text-[11.5px] text-[var(--st-ink)]/65">Ask once, sincerely. Repeating a question for a different answer is against tradition.</p>
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Verdict ───────── */

function VerdictPane({ title, verdict, reasons, children }: { title: string; verdict: Verdict; reasons: string[]; children?: ReactNode }) {
  const { tone, Icon } = VSTYLE[verdict];
  return (
    <Pane title={title} bodyClass="p-3">
      <div aria-live="polite" className={cn("flex items-center gap-2 rounded p-2.5", tone === "good" ? "bg-[#1E8A4C]/10 text-[#1E7A44]" : tone === "bad" ? "bg-[#B3261E]/10 text-[#9A2018]" : tone === "mixed" ? "bg-[var(--st-accent)]/12 text-[var(--st-ink)]" : "bg-[var(--st-ink)]/5 text-[var(--st-ink)]")}>
        <Icon className="h-6 w-6 shrink-0" aria-hidden /><span className="font-display text-[20px] font-semibold leading-tight">{VERDICT_LABEL[verdict]}</span>
      </div>
      <ul className="mt-3 space-y-1.5 text-[12.5px] text-[var(--st-ink)]/85">{reasons.map((r, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--st-accent)]" />{r}</li>)}</ul>
      {children}
    </Pane>
  );
}

function MomentGrid({ c, house }: { c: ChartData; house: number }) {
  const asc = signOf(c.ascendant), moon = planet(c, "Mo"), LL = lordOfSign(asc), ks = (asc + house - 1) % 12, KL = lordOfSign(ks);
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      <NumTile label="Prashna Lagna" value={<span className="text-[22px]">{SIGNS[asc]}</span>} sub={`${formatDeg(degInSign(c.ascendant))} · lord ${PLANET_NAMES[LL]} in house ${c.signHouseOf[LL]}`} />
      <NumTile label={`House ${house} · the matter`} value={<span className="text-[22px]">{SIGNS[ks]}</span>} sub={`Lord ${PLANET_NAMES[KL]} in ${SIGNS[planet(c, KL).sign]}, house ${c.signHouseOf[KL]}`} />
      <NumTile label="Moon · the mind" value={<span className="text-[22px]">{SIGNS[moon.sign]}</span>} sub={`${NAKSHATRAS[moon.nakshatra]} ${moon.pada} · house ${c.signHouseOf.Mo}`} />
      <NumTile label="Moon's motion" value={<span className="text-[22px]">{moon.speed.toFixed(2)}°</span>} sub="per day; its next aspect shows how it unfolds" />
    </div>
  );
}

function TajikTab({ c, q, j, style }: { c: ChartData; q: HoraryQuestion; j: ReturnType<typeof judgeTajik>; style: ChartStyle }) {
  const [all, setAll] = useState(false);
  const yogas = all ? j.yogas : j.yogas.filter((y) => y.present);
  return (
    <div className="space-y-3 p-3">
      <MomentGrid c={c} house={q.tajik} />
      <div className="grid gap-3 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Pane title="Prashna chart · Lahiri, whole-sign" bodyClass="p-3">
          <ChartView style={style} bodies={vedicBodies(c)} ascSign={signOf(c.ascendant)} ascLon={c.ascendant} cusps={null} firstLabel="Lagna" className="mx-auto max-w-[440px]" ask="Prashna" />
        </Pane>
        <div className="space-y-3">
          <VerdictPane title={`Tajik · house ${j.karyaHouse} (${SIGNS[j.karyaSign]})`} verdict={j.verdict} reasons={j.reasons}>
            <p className="mt-3 text-[12px] text-[var(--st-ink)]"><strong>Significators:</strong> {PLANET_NAMES[j.lagnaLord]} (querent) and {PLANET_NAMES[j.karyaLord]} (the matter){j.pair?.aspect ? ` — ${j.pair.aspect.label}, ${j.pair.gap.toFixed(1)}° apart, orb ${j.pair.orb.toFixed(1)}°` : ""}.</p>
          </VerdictPane>
          <Pane title="Tajik yogas" right={<button onClick={() => setAll((v) => !v)} className="text-[11px] font-semibold text-[var(--st-accent)] hover:underline">{all ? "Only present" : "All tested"}</button>} bodyClass="p-0 max-h-[360px] overflow-auto">
            {yogas.length === 0 ? <p className="p-3 text-[12.5px] text-[var(--st-ink)]/70">None of the tested yogas form between these significators.</p> : (
              <ul className="divide-y divide-[var(--st-line)]/60">
                {yogas.map((y) => (
                  <li key={y.name} className={cn("px-3 py-2", !y.present && "opacity-55")}>
                    <p className="flex items-center gap-2"><Tone tone={!y.present ? "neutral" : y.effect === "good" ? "good" : y.effect === "bad" ? "bad" : "mixed"}>{y.present ? (y.effect === "good" ? "Helps" : y.effect === "bad" ? "Hinders" : "Modifies") : "Absent"}</Tone><H3>{y.name}</H3></p>
                    <P className="mt-0.5">{y.detail}</P>
                    <p className="text-[11px] text-[var(--st-ink)]/55">{y.rule}</p>
                  </li>
                ))}
              </ul>
            )}
          </Pane>
        </div>
      </div>
      <MethodNote>Tajik Prashna after Neelakantha's Tajik Neelkanthi: the matter is read from the Lagna lord, the lord of the house of the question and the Moon. Yoga weights are our editorial choice.</MethodNote>
    </div>
  );
}

function KpTab({ c, q, j, style, num }: { c: ChartData; q: HoraryQuestion; j: ReturnType<typeof judgeKp>; style: ChartStyle; num: number | null }) {
  const seg = num ? KP_249[num - 1] : null;
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="space-y-3">
        <Pane wid="kp-chart" title={seg ? `KP chart · number ${seg.n}` : "KP chart · Lagna of the moment"} bodyClass="p-3">
          <ChartView style={style} bodies={vedicBodies(c)} ascSign={signOf(c.ascendant)} ascLon={c.ascendant} cusps={c.cusps} firstLabel="Lagna" className="mx-auto max-w-[440px]" ask="KP Prashna" />
          <p className="mt-2 text-center text-[11.5px] text-[var(--st-ink)]/65">{seg ? `Lagna fixed at ${SIGNS[seg.sign]} ${formatDeg(degInSign(seg.start))} · star ${PLANET_NAMES[seg.star]}, sub ${PLANET_NAMES[seg.sub]}` : "KP ayanamsa · Placidus cusps"}</p>
        </Pane>
      </div>
      <div className="space-y-3">
        <VerdictPane title={`KP · cusp ${j.cusp} sub lord ${PLANET_NAMES[j.csl]}`} verdict={j.verdict} reasons={j.reasons}>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-[12px] text-[var(--st-ink)]">
            <div><dt className="font-semibold">Houses that support</dt><dd>{q.kp.fav.join(", ")}</dd></div>
            <div><dt className="font-semibold">Houses that deny</dt><dd>{q.kp.neg.join(", ")}</dd></div>
            <div><dt className="font-semibold">Via star lord {PLANET_NAMES[j.cslStar]}</dt><dd>houses {j.strong.join(", ") || "—"}</dd></div>
            <div><dt className="font-semibold">Sub lord itself</dt><dd>houses {j.weak.join(", ") || "—"}</dd></div>
          </dl>
        </VerdictPane>
        <Pane title="Timing pointers" bodyClass="p-3 space-y-2 text-[12.5px] text-[var(--st-ink)]">
          <p><strong>Fruitful significators:</strong> <Chips ids={j.fruitful} /></p>
          <p><strong>Ruling planets now:</strong> <Chips ids={j.rp} /></p>
          <p className="text-[11.5px] opacity-70">{j.moonRelevant ? "The Moon signifies the matter, so the query is treated as sincere and relevant." : "The Moon does not clearly connect to the matter; Krishnamurti would ask whether the question is sincere or timely."}</p>
        </Pane>
        <MethodNote>After Krishnamurti's horary method: the sub lord of the relevant cusp decides through the houses its star lord signifies; a retrograde star lord delays. Fruitful significators that are also ruling planets are the classical timing keys.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Aspects, tables, log ───────── */

function AspectsTab({ c }: { c: ChartData }) {
  const aspects = useMemo(() => tajikAspectList(c), [c]);
  return (
    <div className="space-y-3 p-3">
      <Pane title="Tajik aspects between the seven planets" bodyClass="p-0 overflow-x-auto">
        {aspects.length === 0 ? <p className="p-3 text-[12.5px]">No Tajik aspects at this moment.</p> : (
          <DataTable caption="Tajik aspects" head={["Faster", "Slower", "Aspect", "Gap", "Orb", "State"]} highlight={(i) => aspects[i].ithasala}
            rows={aspects.map((a) => [PLANET_NAMES[a.fast], PLANET_NAMES[a.slow], a.aspect?.label ?? "", `${a.gap.toFixed(1)}°`, `${a.orb.toFixed(1)}°`, a.ithasala ? (a.purna ? "Purna Ithasala (exact)" : "Ithasala (applying)") : a.ishrafa ? "Ishrafa (separating)" : a.future ? "Future Ithasala" : "Out of orb"])} />
        )}
      </Pane>
      <MethodNote>Friendly: 3/11 and 5/9. Inimical: 4/10 and 7. Orb is half the sum of both planets' deeptamsha (Su 15, Mo 12, Ju 9, Sa 9, Ma 8, Me 7, Ve 7). Highlighted rows are applying (Ithasala).</MethodNote>
    </div>
  );
}

function TablesTab({ c, cusp, tz, at, place }: { c: ChartData; cusp: number; tz: string; at: Date; place: string }) {
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="space-y-3">
        <Pane title="Cusps" bodyClass="p-0 overflow-x-auto"><CuspTable c={c} highlight={cusp} /></Pane>
        <Pane title="Planets" bodyClass="p-0 overflow-x-auto"><PlanetKpTable c={c} /></Pane>
      </div>
      <div className="space-y-3">
        <Pane title="Ruling planets at the question" bodyClass="p-0"><RulingTable c={c} tz={tz} /></Pane>
        <MethodNote>{formatTime(at, tz)} at {place}. Day lord uses the civil weekday. The highlighted cusp is the one judged for this question.</MethodNote>
      </div>
    </div>
  );
}

function LogTab({ log, onDelete, onOpen }: { log: LogEntry[]; onDelete: (id: string) => void; onOpen: (e: LogEntry) => void }) {
  return (
    <div className="p-3">
      <Pane title={`Question log (${log.length})`} bodyClass="p-0 overflow-x-auto">
        {log.length === 0 ? <p className="p-4 text-[12.5px] text-[var(--st-ink)]/70">No questions logged yet. After judging, choose Log it in the toolbar — the log is kept privately in your account so you can check later how each answer turned out.</p> : (
          <DataTable caption="Logged questions" head={["When", "Question", "Place", "Tajik", "KP", ""]}
            rows={log.map((e) => [
              formatDate(new Date(e.at)) + " " + formatTime(new Date(e.at)),
              <button key="q" onClick={() => onOpen(e)} className="max-w-[320px] truncate text-left font-semibold text-[var(--st-accent)] hover:underline">{e.q}</button>,
              e.place.split(",")[0],
              <Tone key="t" tone={VSTYLE[e.tajik].tone}>{SHORT[e.tajik]}</Tone>,
              <Tone key="k" tone={VSTYLE[e.kp].tone}>{SHORT[e.kp]}</Tone>,
              <button key="d" onClick={() => onDelete(e.id)} aria-label="Delete entry" className="rounded p-1 text-[var(--st-ink)]/50 hover:text-[#B3261E]"><Trash2 className="h-3.5 w-3.5" /></button>,
            ])} />
        )}
      </Pane>
    </div>
  );
}
