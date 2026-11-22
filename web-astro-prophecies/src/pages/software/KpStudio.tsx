import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { LayoutGrid, LayoutDashboard, Orbit, Network, Target, Compass, Hourglass, Table2, Printer, Info } from "lucide-react";
import { SoftwareShell, ToolSep, ToolSelect, useBirthStudio, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, NumTile, MethodNote, P, H3, FIELD } from "@/components/studio/kit";
import { CuspTable, PlanetKpTable, SignificatorTable, RulingTable, Chips } from "@/components/studio/kpTables";
import { ChartView, CHART_STYLES, type ChartStyle } from "@/components/charts/ChartView";
import { vedicBodies } from "@/components/kundli/Sections";
import { useComputedChart, useChartStyle } from "@/lib/useBirth";
import { useHomeCity } from "@/lib/useCity";
import { cityLabel } from "@/data/cities";
import { computeChart, type ChartData } from "@/lib/astro/engine";
import { formatDate, formatTime } from "@/lib/astro/time";
import { SIGNS, PLANET_NAMES, VEDIC_PLANETS, formatDeg, degInSign, signOf, type PlanetId } from "@/lib/astro/constants";
import { kpLords, kpHouseSignificators, KP_MATTERS, matterSignificators, rulingPlanets, vimshottari, currentDasha, dashaChildren, type DashaPeriod } from "@/lib/astro/vedic";
import { KP_SETTINGS, KP_249, kpSignifies } from "@/lib/astro/prashna";
import { KundliOverview } from "@/components/studio/KundliTab";
import { DEFAULT_PREFS } from "@/components/studio/prefs";
import { cn } from "@/lib/utils";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "kundli", label: "Kundli", icon: LayoutDashboard },
  { id: "chart", label: "Chart & Cusps", icon: LayoutGrid },
  { id: "planets", label: "Planets", icon: Orbit },
  { id: "significators", label: "Significators", icon: Network },
  { id: "matters", label: "Matters", icon: Target },
  { id: "ruling", label: "Ruling Planets", icon: Compass },
  { id: "dasha", label: "Dasha Lords", icon: Hourglass },
  { id: "table", label: "249 Table", icon: Table2 },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function KpStudio() {
  const nav = useNavigate();
  const { tab, go } = useShellTab<TabId>(TABS, "kundli");
  const S = useBirthStudio("/software/kp", { defaultTab: "kundli", appName: "KP Studio", tab });
  const data = useComputedChart(S.birth, KP_SETTINGS);
  const [style, setStyle] = useChartStyle("kp-studio", "south");
  const [help, setHelp] = useState(false);
  const tz = S.birth?.tzMode === "zone" ? S.birth.tz : S.place.tz;

  let content: ReactNode;
  if (tab === "table") content = <TableTab />;
  else if (!data || !S.birth) content = S.welcome("Enter birth details with an accurate birth time to open a KP chart: Placidus cusps, star–sub lords, significators and ruling planets.");
  else if (!data.chart.timeKnown) content = <div className="p-3"><Pane title="Birth time needed" bodyClass="p-4"><P>KP rests on the cusps and their sub lords, which change every few minutes. Please add a birth time with Edit birth. The 249 table works without one.</P></Pane></div>;
  else {
    const c = data.chart;
    if (tab === "kundli") content = <div className="p-2"><KundliOverview kp d1Title="KP Rasi · Placidus cusps" c={c} birth={S.birth} resolved={data.resolved} tz={tz} prefs={{ ...DEFAULT_PREFS, settings: KP_SETTINGS, style }} /></div>;
    else if (tab === "chart") content = <ChartTab c={c} style={style} />;
    else if (tab === "planets") content = <PlanetsTab c={c} />;
    else if (tab === "significators") content = <SigTab c={c} />;
    else if (tab === "matters") content = <MattersTab c={c} tz={tz} />;
    else if (tab === "ruling") content = <RulingTab c={c} tz={tz} birthLabel={`${S.birth.date} ${S.birth.time} · ${S.birth.place}`} />;
    else content = <DashaTab c={c} tz={tz} />;
  }

  const menus: ShellMenu[] = [
    { label: "File", items: [...S.fileMenu.slice(0, 6), { label: "Print", icon: Printer, onSelect: () => window.print() }, ...S.fileMenu.slice(6)] },
    { label: "Chart", items: TABS.slice(0, 5).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Timing", items: TABS.slice(5).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Help", items: [{ label: "How to use KP Studio", icon: Info, onSelect: () => setHelp(true) }, { label: "Prashna (horary) software", onSelect: () => nav("/software/prashna") }, "sep", { label: "All software", onSelect: () => nav("/software") }] },
  ];

  return (
    <SoftwareShell app="KP Studio" docTitle={S.birth?.name} vars={APP_THEMES.kp} menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      className="font-[ui-monospace,SFMono-Regular,Menlo,monospace] [&_h2]:font-sans [&_p]:font-sans"
      mark={<span className="flex h-6 w-6 items-center justify-center rounded-sm border border-[var(--st-title-ink)] text-[10px] font-black tracking-tight text-[var(--st-title-ink)]">KP</span>}
      toolbar={<>{S.toolbar}<ToolSep /><ToolSelect<ChartStyle> label="Chart style" value={style} onChange={(v) => { setStyle(v); if (tab !== "kundli") go("chart"); }} options={CHART_STYLES} /></>}
      status={data?.chart.timeKnown ? <><span>KP (Krishnamurti) ayanamsa {formatDeg(data.chart.ayanamsa)}</span><span>· Placidus</span><span className="hidden sm:inline">· Mean nodes</span></> : <span>{data ? "Birth time needed" : "No chart open"}</span>}
      disclaimer={disclaim("KP astrology is presented for study and reflection. It is not a substitute for professional advice.")}
      dialogs={<>{S.dialogs}<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use KP Studio" lines={[
        "Open a chart with an accurate birth time; saved charts are shared with every program.",
        "Kundli: D1, Bhava Chalit, D9 and SAV charts cast with KP ayanamsa and Placidus cusps, with key information, running dashas and planetary positions with star and sub lords.",
        "Chart & Cusps: Placidus cusps with sign, star, sub and sub-sub lords.",
        "Significators: the four levels A–D for every house, in Krishnamurti's order of strength.",
        "Matters: which planets signify marriage, career, travel and more.",
        "Ruling Planets for the birth moment and for right now; Dasha Lords shows what the running periods signify.",
      ]} /></>}>
      {content}
    </SoftwareShell>
  );
}

function ChartTab({ c, style }: { c: ChartData; style: ChartStyle }) {
  const asc = kpLords(c.ascendant);
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="space-y-3">
        <Pane title="KP chart · Placidus" bodyClass="p-3">
          <ChartView style={style} bodies={vedicBodies(c)} ascSign={signOf(c.ascendant)} ascLon={c.ascendant} cusps={c.cusps} firstLabel="Lagna" className="mx-auto max-w-[440px]" ask="KP" />
        </Pane>
        <div className="grid grid-cols-3 gap-2">
          <NumTile label="Lagna" value={<span className="text-[20px]">{SIGNS[signOf(c.ascendant)]}</span>} sub={formatDeg(degInSign(c.ascendant))} />
          <NumTile label="Star lord" value={<span className="text-[20px]">{PLANET_NAMES[asc.starLord]}</span>} sub="of the Lagna" />
          <NumTile label="Sub lord" value={<span className="text-[20px]">{PLANET_NAMES[asc.subLord]}</span>} sub="of the Lagna" />
        </div>
      </div>
      <div className="space-y-3">
        <Pane title="Cusps" bodyClass="p-0 overflow-x-auto"><CuspTable c={c} /></Pane>
        {c.placidusFallback && <MethodNote>Placidus cusps cannot be drawn this close to the poles, so Porphyry cusps are used instead.</MethodNote>}
      </div>
    </div>
  );
}

function PlanetsTab({ c }: { c: ChartData }) {
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-2">
      <Pane title="Planets with star and sub lords" bodyClass="p-0 overflow-x-auto"><PlanetKpTable c={c} /></Pane>
      <Pane title="Houses each planet signifies" bodyClass="p-0 overflow-x-auto">
        <DataTable caption="Planet significations" head={["Planet", "Star lord", "Through star lord", "By itself"]}
          rows={VEDIC_PLANETS.map((id) => { const s = kpSignifies(c, id); return [PLANET_NAMES[id], PLANET_NAMES[s.star], s.strong.join(", ") || "—", s.weak.join(", ") || "—"]; })} />
      </Pane>
      <MethodNote className="xl:col-span-2">In KP a planet gives the results of the houses its star lord occupies and owns (stronger), then of the houses it occupies and owns itself. Rahu and Ketu also act for their sign lord.</MethodNote>
    </div>
  );
}

function SigTab({ c }: { c: ChartData }) {
  return (
    <div className="space-y-3 p-3">
      <Pane title="Four-level house significators" bodyClass="p-0 overflow-x-auto"><SignificatorTable c={c} /></Pane>
      <MethodNote>A: planets in the star of the occupants (strongest) · B: occupants · C: planets in the star of the cusp's sign lord · D: the sign lord. Empty houses rely on C and D.</MethodNote>
    </div>
  );
}

/** Main house of each matter, whose cusp sub lord KP examines first. */
const PRIMARY: Record<string, number> = { Marriage: 7, "Career & job": 10, Business: 7, Education: 4, Children: 5, "Property & vehicle": 4, "Foreign travel": 12, "Health & recovery": 1 };

function MattersTab({ c, tz }: { c: ChartData; tz: string }) {
  const sig = useMemo(() => kpHouseSignificators(c), [c]);
  const now = useMemo(() => computeChart(new Date(), c.lat, c.lon, KP_SETTINGS, true), [c]);
  const rp = rulingPlanets(now, tz);
  const rpSet = new Set<PlanetId>([rp.day, rp.moonSign, rp.moonStar, rp.moonSub, rp.lagnaSign, rp.lagnaStar, rp.lagnaSub]);
  return (
    <div className="space-y-3 p-3">
      <Pane title="Matters and their significators" bodyClass="p-0 overflow-x-auto">
        <DataTable caption="Matters" head={["Matter", "Houses", "Primary cusp sub lord", "Significators", "Also ruling now"]}
          rows={KP_MATTERS.map((m) => { const s = matterSignificators(sig, m.houses); const csl = kpLords(c.cusps[(PRIMARY[m.name] ?? m.houses[0]) - 1]).subLord; return [
            <span key="n"><strong>{m.name}</strong><span className="block text-[11px] opacity-60">{m.note}</span></span>, m.houses.join(", "), PLANET_NAMES[csl], <Chips key="s" ids={s} />, <Chips key="r" ids={s.filter((p) => rpSet.has(p))} />,
          ]; })} />
      </Pane>
      <MethodNote>Significators are every planet linked to the matter's houses at any of the four levels. Those that are also today's ruling planets are the ones KP practitioners check first for timing. The primary cusp is the matter's main house (7 for marriage, 10 for career and so on). This is a study table, not a judgement.</MethodNote>
    </div>
  );
}

function RulingTab({ c, tz, birthLabel }: { c: ChartData; tz: string; birthLabel: string }) {
  const [home] = useHomeCity();
  const [at] = useState(() => new Date());
  const now = useMemo(() => computeChart(at, home.lat, home.lon, KP_SETTINGS, true), [at, home]);
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-2">
      <Pane title="At birth" bodyClass="p-0"><RulingTable c={c} tz={tz} /><p className="px-2 pb-2 text-[11.5px] text-[var(--st-ink)]/60">{birthLabel}</p></Pane>
      <Pane title="Right now" bodyClass="p-0"><RulingTable c={now} tz={home.tz} /><p className="px-2 pb-2 text-[11.5px] text-[var(--st-ink)]/60">{formatDate(at, home.tz)} {formatTime(at, home.tz)} · {cityLabel(home)}</p></Pane>
      <MethodNote className="lg:col-span-2">Ruling planets are the lords of the weekday, the Moon's sign, star and sub, and the Lagna's sign, star and sub at a given moment. KP uses them to confirm significators and to time events.</MethodNote>
    </div>
  );
}

function DashaTab({ c, tz }: { c: ChartData; tz: string }) {
  const now = useMemo(() => new Date(), []);
  const v = useMemo(() => vimshottari(c), [c]);
  const cur = currentDasha(v.periods, now);
  const rows = [["Mahadasha", cur.md], ["Bhukti", cur.ad], ["Antara", cur.pd]] as const;
  const upcoming: DashaPeriod[] = cur.md ? dashaChildren(cur.md).filter((p) => p.end > now).slice(0, 9) : [];
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-2">
      <Pane title="Running periods and what they signify" bodyClass="p-0 overflow-x-auto">
        <DataTable caption="Running dasha lords" head={["Level", "Lord", "Until", "Via star lord", "By itself"]}
          rows={rows.filter(([, p]) => p).map(([l, p]) => { const s = kpSignifies(c, p!.lord); return [l, PLANET_NAMES[p!.lord], formatDate(p!.end, tz), s.strong.join(", ") || "—", s.weak.join(", ") || "—"]; })} />
      </Pane>
      <Pane wid="bhuktis" title={cur.md ? `Bhuktis in ${PLANET_NAMES[cur.md.lord]} Mahadasha` : "Bhuktis"} bodyClass="p-0 overflow-x-auto">
        {upcoming.length ? <DataTable caption="Bhuktis" head={["Bhukti", "From", "To", "Signifies"]} highlight={(i) => upcoming[i].start <= now && now < upcoming[i].end}
          rows={upcoming.map((p) => { const s = kpSignifies(c, p.lord); return [PLANET_NAMES[p.lord], formatDate(p.start, tz), formatDate(p.end, tz), [...s.strong, ...s.weak].sort((a, b) => a - b).join(", ")]; })} /> : <p className="p-3 text-[12.5px]">Outside the 120-year cycle.</p>}
      </Pane>
      <MethodNote className="xl:col-span-2">Vimshottari periods calculated with the KP ayanamsa. KP reads a period through the houses its lord signifies: for example a lord signifying 2, 7 and 11 is classically linked to marriage. Dates shift with even small birth-time errors.</MethodNote>
    </div>
  );
}

function TableTab() {
  const [q, setQ] = useState("");
  const n = Number(q);
  const rows = Number.isInteger(n) && n >= 1 && n <= 249 ? KP_249.filter((s) => s.n === n) : KP_249.filter((s) => !q || SIGNS[s.sign].toLowerCase().startsWith(q.toLowerCase()) || PLANET_NAMES[s.star].toLowerCase().startsWith(q.toLowerCase()));
  return (
    <div className="space-y-3 p-3">
      <Pane title="The 249 sub divisions" right={<label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--st-ink)]/70">Find<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="number, sign or star" className={cn(FIELD, "h-6 w-40 py-0 text-[12px]")} /></label>} bodyClass="p-0 max-h-[70vh] overflow-auto">
        <DataTable caption="KP 249 table" head={["No.", "Sign", "From", "To", "Star lord", "Sub lord"]}
          rows={rows.map((s) => [s.n, SIGNS[s.sign], formatDeg(degInSign(s.start)), formatDeg(degInSign(s.end - 1e-9)), PLANET_NAMES[s.star], PLANET_NAMES[s.sub]])} />
      </Pane>
      <MethodNote>27 stars × 9 subs gives 243; six subs cross a sign boundary and are split, giving 249. These numbers are used for KP horary — try them in the Prashna software.</MethodNote>
      <H3 className="sr-only">End of table</H3>
    </div>
  );
}
