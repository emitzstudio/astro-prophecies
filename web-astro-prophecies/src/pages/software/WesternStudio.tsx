import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Orbit, Grid3x3, CalendarClock, TrendingUp, Sun, HeartHandshake, PieChart, Home, Printer, Info } from "lucide-react";
import { SoftwareShell, ToolSep, ToolSelect, useBirthStudio, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, FIELD, Field, NumTile, Tone, MethodNote, Meter, P, H3 } from "@/components/studio/kit";
import { ChartView } from "@/components/charts/ChartView";
import { useComputedChart } from "@/lib/useBirth";
import { useLocalState, useSavedCharts } from "@/lib/storage";
import { computeChart, planet, HOUSE_LABELS, type ChartData, type HouseSystem } from "@/lib/astro/engine";
import { resolveBirthTime, type BirthInput } from "@/lib/astro/time";
import { SIGNS, SIGN_GLYPHS, PLANET_GLYPHS, formatDeg, formatLon, signOf, norm360, type PlanetId } from "@/lib/astro/constants";
import { aspects, ASPECTS } from "@/lib/astro/western";
import {
  WESTERN_IDS, TROPICAL, W_PLANET, W_SIGN, W_HOUSE, ASPECT_TEXT, placementText, crossAspects, transitChart, progressed, solarReturn, balance, EL_TEXT,
} from "@/lib/astro/western-pro";
import { cn } from "@/lib/utils";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "natal", label: "Natal Chart", icon: Orbit },
  { id: "grid", label: "Aspect Grid", icon: Grid3x3 },
  { id: "transits", label: "Transits", icon: CalendarClock },
  { id: "progressions", label: "Progressions", icon: TrendingUp },
  { id: "return", label: "Solar Return", icon: Sun },
  { id: "synastry", label: "Synastry", icon: HeartHandshake },
  { id: "balance", label: "Balance", icon: PieChart },
  { id: "houses", label: "Houses & Rulers", icon: Home },
] as const;
type TabId = (typeof TABS)[number]["id"];
const HOUSE_OPTS: { id: HouseSystem; label: string }[] = (["placidus", "whole", "equal", "porphyry"] as HouseSystem[]).map((h) => ({ id: h, label: HOUSE_LABELS[h] }));
const toneOf = (t: string) => (t === "hard" ? "bad" : t === "soft" ? "good" : "mixed") as "good" | "bad" | "mixed";
const nm = (id: PlanetId) => W_PLANET[id]?.name ?? id;
const bodiesOf = (c: ChartData, ids = WESTERN_IDS) => ids.map((id) => { const p = planet(c, id); return { id, label: id, lon: p.lon, retro: p.retro }; });

export default function WesternStudio() {
  const nav = useNavigate();
  const { tab, go } = useShellTab<TabId>(TABS, "natal");
  const S = useBirthStudio("/software/western", { defaultTab: "natal", appName: "Western Astrology Studio", tab });
  const [houses, setHouses] = useLocalState<HouseSystem>("ap.western.houses.v1", "placidus");
  const settings = useMemo(() => TROPICAL(houses), [houses]);
  const data = useComputedChart(S.birth, settings);
  const [help, setHelp] = useState(false);

  let content: ReactNode;
  if (!data || !S.birth) content = S.welcome("Enter birth details to open a tropical natal chart with aspects, transits, progressions and a solar return. Everything is calculated in your browser.");
  else {
    const c = data.chart, utc = data.resolved.utc;
    if (tab === "natal") content = <NatalTab c={c} />;
    else if (tab === "grid") content = <GridTab c={c} />;
    else if (tab === "transits") content = <TransitsTab c={c} />;
    else if (tab === "progressions") content = <ProgTab c={c} utc={utc} />;
    else if (tab === "return") content = <ReturnTab c={c} utc={utc} birth={S.birth} />;
    else if (tab === "synastry") content = <SynastryTab c={c} name={S.birth.name} />;
    else if (tab === "balance") content = <BalanceTab c={c} />;
    else content = <HousesTab c={c} />;
  }

  const menus: ShellMenu[] = [
    { label: "File", items: [...S.fileMenu.slice(0, 6), { label: "Print", icon: Printer, onSelect: () => window.print() }, ...S.fileMenu.slice(6)] },
    { label: "Chart", items: TABS.slice(0, 2).concat(TABS.slice(6)).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Forecast", items: TABS.slice(2, 6).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Houses", items: HOUSE_OPTS.map((h) => ({ label: `${houses === h.id ? "• " : ""}${h.label}`, onSelect: () => setHouses(h.id) })) },
    { label: "Help", items: [{ label: "How to use Western Astrology Studio", icon: Info, onSelect: () => setHelp(true) }, { label: "Student's Corner (courses)", onSelect: () => nav("/university") }, "sep", { label: "All software", onSelect: () => nav("/software") }] },
  ];

  return (
    <SoftwareShell app="Western Astrology Studio" docTitle={S.birth?.name} vars={APP_THEMES.western} menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      mark={<Orbit className="h-6 w-6 rounded-full bg-[var(--st-title-ink)] p-1 text-[var(--st-title)]" aria-hidden />}
      toolbar={<>{S.toolbar}<ToolSep /><ToolSelect<HouseSystem> label="Houses" value={houses} onChange={setHouses} options={HOUSE_OPTS} /></>}
      status={data ? <><span>Tropical zodiac · {HOUSE_LABELS[houses]}</span>{data.chart.placidusFallback && <span>· Porphyry used at this latitude</span>}<span className="hidden sm:inline">· {S.birth?.place}</span></> : <span>No chart open</span>}
      disclaimer={disclaim("Astrology describes symbolism and tendencies; it is not a prediction and not a substitute for professional advice.")}
      dialogs={<>{S.dialogs}<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Western Astrology Studio" lines={[
        "File › New chart (or the welcome screen) opens a chart; saved charts are shared with every program.",
        "Natal Chart: wheel, positions and plain-language placements. Click a sign on the wheel to rotate it.",
        "Aspect Grid: every planet pair with orb. Transits: today's sky against your chart, with any date.",
        "Progressions use the day-for-a-year method. Solar Return finds the exact moment the Sun returns each year.",
        "Synastry compares your chart with another saved chart.",
      ]} /></>}>
      {content}
    </SoftwareShell>
  );
}

/* ───────── Natal ───────── */

function NatalTab({ c }: { c: ChartData }) {
  const [style, setStyle] = useLocalState<"wheel" | "west">("ap.western.style.v1", "wheel");
  const asp = useMemo(() => aspects(c, WESTERN_IDS), [c]);
  const [sel, setSel] = useState<PlanetId>("Su");
  const p = planet(c, sel);
  const sun = planet(c, "Su"), moon = planet(c, "Mo");
  const asc = signOf(c.ascendant);
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Pane title="Natal wheel" right={<select aria-label="Chart style" className="rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-1 text-[12px]" value={style} onChange={(e) => setStyle(e.target.value as "wheel" | "west")}><option value="wheel">Wheel</option><option value="west">Square</option></select>} bodyClass="p-3">
        <ChartView style={style} bodies={bodiesOf(c)} ascSign={c.timeKnown ? asc : sun.sign} ascLon={c.timeKnown ? c.ascendant : null} cusps={c.timeKnown ? c.cusps : null} firstLabel={c.timeKnown ? "Asc" : "Sun"} ask="Western"
          aspects={asp.map((a) => ({ a: planet(c, a.a).lon, b: planet(c, a.b).lon, tone: a.tone }))} className="mx-auto max-w-[520px]" />
        <div className="mt-3 grid grid-cols-3 gap-2">
          <NumTile label="Sun" value={`${SIGN_GLYPHS[sun.sign]} ${SIGNS[sun.sign]}`} />
          <NumTile label="Moon" value={`${SIGN_GLYPHS[moon.sign]} ${SIGNS[moon.sign]}`} />
          <NumTile label="Rising" value={c.timeKnown ? `${SIGN_GLYPHS[asc]} ${SIGNS[asc]}` : "—"} sub={c.timeKnown ? undefined : "needs birth time"} />
        </div>
      </Pane>
      <div className="space-y-3">
        <Pane title="Positions" bodyClass="p-0">
          <DataTable caption="Planet positions" head={["Body", "Sign", "Degree", "House", "Motion"]} highlight={(i) => WESTERN_IDS[i] === sel}
            rows={WESTERN_IDS.map((id) => { const q = planet(c, id); return [
              <button key="b" className="font-semibold underline-offset-2 hover:underline" onClick={() => setSel(id)}>{PLANET_GLYPHS[id]} {nm(id)}</button>,
              `${SIGN_GLYPHS[q.sign]} ${SIGNS[q.sign]}`, formatDeg(q.deg), c.timeKnown ? c.houseOf[id] : "—", q.retro ? "Rx" : "Direct"]; })} />
        </Pane>
        <Pane wid="planet" title={`${nm(sel)} in ${SIGNS[p.sign]}${c.timeKnown ? ` · house ${c.houseOf[sel]}` : ""}`} bodyClass="space-y-2 p-3">
          <P>{placementText(sel, p.sign, c.timeKnown ? c.houseOf[sel] : undefined)}</P>
          {p.retro && <P>Retrograde: the planet's themes often turn inward first — reviewed, reconsidered, then expressed.</P>}
          <H3>Aspects to {nm(sel)}</H3>
          {asp.filter((a) => a.a === sel || a.b === sel).map((a) => (
            <p key={a.a + a.b} className="text-[12.5px]"><Tone tone={toneOf(a.tone)}>{a.name}</Tone> {nm(a.a === sel ? a.b : a.a)} ({a.orb.toFixed(1)}°): these two {ASPECT_TEXT[a.name]}.</p>
          ))}
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Aspect grid ───────── */

function GridTab({ c }: { c: ChartData }) {
  const asp = useMemo(() => aspects(c, WESTERN_IDS), [c]);
  const find = (a: PlanetId, b: PlanetId) => asp.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  const counts = ASPECTS.map((A) => ({ n: A.name, g: A.glyph, k: asp.filter((x) => x.name === A.name).length }));
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[auto_minmax(0,1fr)]">
      <Pane title="Aspect grid" bodyClass="overflow-x-auto p-3">
        <table className="border-collapse text-[12px]">
          <tbody>
            {WESTERN_IDS.map((r, i) => (
              <tr key={r}>
                {WESTERN_IDS.slice(0, i).map((col) => {
                  const a = find(r, col);
                  return <td key={col} title={a ? `${nm(r)} ${a.name} ${nm(col)} · ${a.orb.toFixed(1)}°` : undefined}
                    className={cn("h-9 w-9 border border-[var(--st-line)] text-center", a && (a.tone === "hard" ? "bg-[#F8D9CC] text-[#9A2E12]" : a.tone === "soft" ? "bg-[#D9F0E3] text-[#0F6A44]" : "bg-[#F4EBCF] text-[#7A5A10]"))}>
                    {a && <><span className="block text-[14px] leading-none">{a.glyph}</span><span className="text-[9px]">{a.orb.toFixed(0)}°</span></>}
                  </td>;
                })}
                <td className="h-9 w-9 border border-[var(--st-line)] bg-[var(--st-head)] text-center text-[15px] font-bold" title={nm(r)}>{PLANET_GLYPHS[r]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Pane>
      <div className="space-y-3">
        <Pane title="Aspect summary" bodyClass="grid grid-cols-5 gap-2 p-3">{counts.map((x) => <NumTile key={x.n} label={x.n} value={`${x.g} ${x.k}`} />)}</Pane>
        <Pane title={`All aspects · ${asp.length}`} bodyClass="p-0">
          <DataTable caption="Aspects" head={["Pair", "Aspect", "Orb", "Meaning"]} rows={asp.map((a) => [`${nm(a.a)} – ${nm(a.b)}`, <Tone key="t" tone={toneOf(a.tone)}>{a.glyph} {a.name}</Tone>, `${a.orb.toFixed(1)}°`, `${W_PLANET[a.a].drive.split(",")[0]} and ${W_PLANET[a.b].drive.split(",")[0]} ${ASPECT_TEXT[a.name]}`])} />
        </Pane>
        <MethodNote>Orbs: 8° conjunction and opposition, 6° square and trine, 4° sextile. Major (Ptolemaic) aspects only.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Transits ───────── */

function TransitsTab({ c }: { c: ChartData }) {
  const [when, setWhen] = useState(() => new Date().toISOString().slice(0, 10));
  const at = useMemo(() => new Date(`${when}T12:00:00Z`), [when]);
  const t = useMemo(() => transitChart(at, c), [at, c]);
  const list = useMemo(() => crossAspects(t, c, WESTERN_IDS.filter((id) => id !== "Mo"), WESTERN_IDS, 3), [t, c]);
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <Pane title="Transiting sky" right={<input type="date" aria-label="Transit date" className={cn(FIELD, "w-auto py-0.5")} value={when} onChange={(e) => e.target.value && setWhen(e.target.value)} />} bodyClass="p-3">
        <ChartView style="wheel" bodies={bodiesOf(t)} ascSign={c.timeKnown ? signOf(c.ascendant) : planet(c, "Su").sign} ascLon={c.timeKnown ? c.ascendant : null} cusps={c.timeKnown ? c.cusps : null} firstLabel="Natal Asc" className="mx-auto max-w-[460px]" static />
        <p className="mt-2 text-center text-[11.5px] opacity-70">Transiting planets placed in your natal houses, noon UTC on {when}.</p>
      </Pane>
      <div className="space-y-3">
        <Pane title={`Transits to your chart · ${list.length}`} bodyClass="p-0">
          <DataTable caption="Transits" head={["Transit", "Aspect", "Natal", "Orb", ""]} rows={list.map((a) => [`${PLANET_GLYPHS[a.a]} ${nm(a.a)}`, <Tone key="t" tone={toneOf(a.tone)}>{a.glyph} {a.name}</Tone>, nm(a.b), `${a.orb.toFixed(1)}°`, a.applying ? "applying" : "separating"])} />
        </Pane>
        <Pane title="Reading the transits" bodyClass="space-y-1.5 p-3">
          {list.slice(0, 5).map((a) => <P key={a.a + a.b}><b>{nm(a.a)} {a.name.toLowerCase()} natal {nm(a.b)}:</b> current {W_PLANET[a.a].drive.split(",")[0]} meets your {W_PLANET[a.b].drive}. Together they {ASPECT_TEXT[a.name]}. {["Ju", "Sa", "Ur", "Ne", "Pl"].includes(a.a) ? "A slow transit — a theme lasting weeks to months." : "A quick transit — a passing mood of a day or two."}</P>)}
          {!list.length && <P>No major transits within 3° on this date.</P>}
        </Pane>
        <MethodNote>Transit orb 3° (Moon omitted as it moves about 13° a day). Applying means the aspect is still tightening.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Progressions ───────── */

function ProgTab({ c, utc }: { c: ChartData; utc: Date }) {
  const [when, setWhen] = useState(() => new Date().toISOString().slice(0, 10));
  const at = useMemo(() => new Date(`${when}T12:00:00Z`), [when]);
  const pr = useMemo(() => progressed(c, utc, at), [c, utc, at]);
  const p = pr.chart;
  const ids: PlanetId[] = ["Su", "Mo", "Me", "Ve", "Ma"];
  const list = useMemo(() => crossAspects(p, c, ids, WESTERN_IDS, 1), [p, c]); // eslint-disable-line react-hooks/exhaustive-deps
  const moon = planet(p, "Mo");
  const moonPhase = norm360(moon.lon - planet(p, "Su").lon);
  const phase = ["New", "Crescent", "First quarter", "Gibbous", "Full", "Disseminating", "Last quarter", "Balsamic"][Math.floor(moonPhase / 45)];
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-2">
      <Pane title={`Secondary progressions · age ${pr.years.toFixed(1)}`} right={<input type="date" aria-label="Progression date" className={cn(FIELD, "w-auto py-0.5")} value={when} onChange={(e) => e.target.value && setWhen(e.target.value)} />} bodyClass="p-0">
        <DataTable caption="Progressed positions" head={["Body", "Natal", "Progressed", "Moved"]} rows={WESTERN_IDS.slice(0, 7).map((id) => {
          const n = planet(c, id), q = planet(p, id);
          return [nm(id), formatLon(n.lon), formatLon(q.lon), `${norm360(q.lon - n.lon).toFixed(1)}°`];
        })} />
      </Pane>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <NumTile label="Progressed Sun" value={`${SIGN_GLYPHS[planet(p, "Su").sign]} ${SIGNS[planet(p, "Su").sign]}`} sub={planet(p, "Su").sign !== planet(c, "Su").sign ? "changed sign since birth" : "same sign as birth"} />
          <NumTile label="Progressed Moon" value={`${SIGN_GLYPHS[moon.sign]} ${SIGNS[moon.sign]}`} sub={`${phase} phase`} />
        </div>
        <Pane title="Progressed themes" bodyClass="space-y-1.5 p-3">
          <P>The progressed Sun in {SIGNS[planet(p, "Su").sign]} colours this chapter: living {W_SIGN[planet(p, "Su").sign].style}.</P>
          <P>The progressed Moon (about 2½ years per sign) in {SIGNS[moon.sign]} shows where emotional focus sits now: needs met {W_SIGN[moon.sign].style}.</P>
          {list.map((a) => <P key={a.a + a.b}><Tone tone={toneOf(a.tone)}>{a.name}</Tone> Progressed {nm(a.a)} to natal {nm(a.b)} ({a.orb.toFixed(2)}°) — a slow-building theme.</P>)}
        </Pane>
        <MethodNote>Day-for-a-year method. Progressed angles and houses are taken from the chart for the progressed moment (a simple approach); aspects use a 1° orb.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Solar return ───────── */

function ReturnTab({ c, utc, birth }: { c: ChartData; utc: Date; birth: BirthInput }) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const sr = useMemo(() => {
    const at = solarReturn(planet(c, "Su").lon, utc, year);
    return { at, chart: computeChart(at, c.lat, c.lon, c.settings, true) };
  }, [c, utc, year]);
  const r = sr.chart, asc = signOf(r.ascendant);
  const sunHouse = r.houseOf.Su;
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Pane title={`Solar return ${year}`} right={<select aria-label="Return year" className="rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-1 text-[12px]" value={year} onChange={(e) => setYear(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => new Date().getFullYear() - 3 + i).map((y) => <option key={y}>{y}</option>)}</select>} bodyClass="p-3">
        <ChartView style="wheel" bodies={bodiesOf(r)} ascSign={asc} ascLon={r.ascendant} cusps={r.cusps} firstLabel="SR Asc" className="mx-auto max-w-[460px]" static />
        <p className="mt-2 text-center text-[11.5px] opacity-70">Exact return: {sr.at.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} (your time zone) · cast for the birth place</p>
      </Pane>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <NumTile label="Return Ascendant" value={`${SIGN_GLYPHS[asc]} ${SIGNS[asc]}`} />
          <NumTile label="Sun in house" value={sunHouse} sub={W_HOUSE[sunHouse - 1]} />
        </div>
        <Pane title="The year ahead in themes" bodyClass="space-y-1.5 p-3">
          <P>With {SIGNS[asc]} rising, the year tends to be met {W_SIGN[asc].style}.</P>
          <P>The Sun in return house {sunHouse} puts the spotlight on {W_HOUSE[sunHouse - 1]}.</P>
          <P>The Moon in return house {r.houseOf.Mo} shows where feelings and needs gather: {W_HOUSE[r.houseOf.Mo - 1]}.</P>
          <P>Ruler of the year ({W_PLANET[W_SIGN[asc].ruler]?.name}) sits in house {r.houseOf[W_SIGN[asc].ruler]}: {W_HOUSE[r.houseOf[W_SIGN[asc].ruler] - 1]}.</P>
        </Pane>
        <MethodNote>Found by searching for the moment the tropical Sun returns to its natal degree ({formatLon(planet(c, "Su").lon)}). Cast for {birth.place.split(",")[0]}; some astrologers use the place where you spend the birthday.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Synastry ───────── */

function SynastryTab({ c, name }: { c: ChartData; name: string }) {
  const { charts } = useSavedCharts();
  const [id, setId] = useState("");
  const other = charts.find((x) => x.id === id);
  const oc = useMemo(() => {
    if (!other) return null;
    try { const r = resolveBirthTime(other.input); return computeChart(r.utc, other.input.lat, other.input.lon, c.settings, !other.input.timeUnknown); } catch { return null; }
  }, [other, c.settings]);
  const list = useMemo(() => (oc ? crossAspects(c, oc, WESTERN_IDS.slice(0, 7), WESTERN_IDS.slice(0, 7), 6) : []), [c, oc]);
  const soft = list.filter((a) => a.tone === "soft").length, hard = list.filter((a) => a.tone === "hard").length, conj = list.length - soft - hard;
  const key = list.filter((a) => ["Su", "Mo", "Ve", "Ma"].includes(a.a) && ["Su", "Mo", "Ve", "Ma"].includes(a.b));
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Pane title="Compare with" bodyClass="space-y-3 p-3">
        {charts.length ? (
          <Field label="Saved chart"><select className={FIELD} value={id} onChange={(e) => setId(e.target.value)}><option value="">Choose…</option>{charts.map((x) => <option key={x.id} value={x.id}>{x.input.name || "Unnamed"} · {x.input.date}</option>)}</select></Field>
        ) : <P>Save another person's chart first (File › New chart, then File › Save chart). It will then appear here.</P>}
        {oc && <div className="grid grid-cols-3 gap-2"><NumTile label="Flowing" value={soft} tone="good" /><NumTile label="Blending" value={conj} tone="mixed" /><NumTile label="Testing" value={hard} tone="bad" /></div>}
        <MethodNote>Inter-chart aspects between the seven traditional planets, 6° orb. Every relationship has both flowing and testing contacts.</MethodNote>
      </Pane>
      {oc && other && (
        <div className="space-y-3">
          <Pane title="Key relationship contacts" bodyClass="space-y-1.5 p-3">
            {key.length ? key.map((a) => <P key={a.a + a.b}><Tone tone={toneOf(a.tone)}>{a.name}</Tone> {name || "You"}'s {nm(a.a)} and {other.input.name || "their"}'s {nm(a.b)}: {W_PLANET[a.a].drive.split(",")[0]} and {W_PLANET[a.b].drive.split(",")[0]} {ASPECT_TEXT[a.name]}.</P>) : <P>No Sun, Moon, Venus or Mars contacts within orb — the bond is shaped more by other planets.</P>}
          </Pane>
          <Pane title={`All contacts · ${list.length}`} bodyClass="p-0">
            <DataTable caption="Synastry aspects" head={[name || "Chart A", "Aspect", other.input.name || "Chart B", "Orb"]} rows={list.map((a) => [nm(a.a), <Tone key="t" tone={toneOf(a.tone)}>{a.glyph} {a.name}</Tone>, nm(a.b), `${a.orb.toFixed(1)}°`])} />
          </Pane>
        </div>
      )}
    </div>
  );
}

/* ───────── Balance ───────── */

function BalanceTab({ c }: { c: ChartData }) {
  const b = balance(c);
  const totEl = Object.values(b.el).reduce((x, y) => x + y, 0);
  const maxEl = Object.entries(b.el).sort((x, y) => y[1] - x[1]);
  const maxMode = Object.entries(b.mode).sort((x, y) => y[1] - x[1])[0][0];
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-3">
      <Pane title="Elements" bodyClass="space-y-2 p-3">
        {Object.entries(b.el).map(([k, v]) => <Meter key={k} label={k} value={v} max={totEl} right={v} />)}
        <P className="pt-1">{EL_TEXT[maxEl[0][0]][0]} {EL_TEXT[maxEl[3][0]][1]}</P>
      </Pane>
      <Pane title="Modalities" bodyClass="space-y-2 p-3">
        {Object.entries(b.mode).map(([k, v]) => <Meter key={k} label={k} value={v} max={totEl} right={v} />)}
        <P className="pt-1">{maxMode === "Cardinal" ? "Cardinal emphasis: you like to start things and take the lead." : maxMode === "Fixed" ? "Fixed emphasis: loyal and persistent, slow to change course." : "Mutable emphasis: adaptable, versatile, comfortable with change."}</P>
      </Pane>
      <Pane title="Hemispheres" bodyClass="space-y-2 p-3">
        {c.timeKnown ? <>
          <Meter label="Above horizon" value={b.above} max={b.n} right={b.above} />
          <Meter label="Eastern (self-led)" value={b.east} max={b.n} right={b.east} />
          <P className="pt-1">{b.above > b.n / 2 ? "More planets above the horizon: life tends to play out in public and with others." : "More planets below the horizon: a rich private and inner life."} {b.east > b.n / 2 ? "An eastern emphasis favours self-direction." : "A western emphasis favours working through relationships."}</P>
        </> : <P>Hemispheres need a birth time.</P>}
      </Pane>
      <MethodNote className="lg:col-span-3">Seven traditional planets; Sun, Moon and Ascendant count double.</MethodNote>
    </div>
  );
}

/* ───────── Houses ───────── */

function HousesTab({ c }: { c: ChartData }) {
  if (!c.timeKnown) return <div className="p-3"><Pane title="Houses & rulers" bodyClass="p-4"><P>Houses need a birth time. Use Edit birth to add one.</P></Pane></div>;
  return (
    <div className="space-y-3 p-3">
      <Pane title="Houses, cusps and rulers" bodyClass="p-0">
        <DataTable caption="Houses" head={["House", "Cusp", "Area of life", "Ruler", "Ruler in", "Planets"]} rows={c.cusps.map((cu, i) => {
          const s = signOf(cu), ruler = W_SIGN[s].ruler as PlanetId;
          const inside = WESTERN_IDS.filter((id) => c.houseOf[id] === i + 1);
          return [i + 1, `${SIGN_GLYPHS[s]} ${formatDeg(cu % 30)}`, W_HOUSE[i], nm(ruler), `house ${c.houseOf[ruler]}`, inside.map(nm).join(", ") || "—"];
        })} />
      </Pane>
      <MethodNote>Modern rulers are used for Scorpio (Pluto), Aquarius (Uranus) and Pisces (Neptune). For traditional rulers see the Hellenistic Studio.</MethodNote>
    </div>
  );
}
