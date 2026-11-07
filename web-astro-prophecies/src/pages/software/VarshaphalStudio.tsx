import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Printer, LayoutGrid, Crown, Hourglass, Gem, Sparkles, CalendarDays, ScrollText } from "lucide-react";
import { useComputedChart } from "@/lib/useBirth";
import { AYANAMSA_LABELS, planet, type ChartData } from "@/lib/astro/engine";
import { SIGNS, PLANET_NAMES, NAKSHATRAS, formatDeg, degInSign, signOf, type PlanetId } from "@/lib/astro/constants";
import { zoneOffsetMinutes, formatOffset, formatDate, formatTime, type BirthInput, type ResolvedTime } from "@/lib/astro/time";
import type { DashaPeriod } from "@/lib/astro/vedic";
import { dashaChildren, DASHA_LEVELS } from "@/lib/astro/vedic";
import { varshaReport, defaultVarshaYear, munthaReading, munthaTone, VARSHA_NOTES, VERDICT_LABEL, tajikAspectList, type VarshaReport } from "@/lib/astro/varsha";
import { CHART_STYLES, ChartEnv, type ChartStyle, type ChartEnvValue } from "@/components/charts/ChartView";
import { useStudioPrefs, THEMES, TEXT_ZOOM, DEFAULT_PREFS, THEME_ORDER, chartLineColor, type StudioTheme } from "@/components/studio/prefs";
import { YearStepper } from "@/components/studio/YearStepper";
import { D1Pane, ChalitPane, D9Pane, SavChartPane, KeyInfoPane, PlanetPosPane, type StudioCtx } from "@/components/studio/KundliTab";
import { Pane, DataTable } from "@/components/studio/ui";
import { MethodNote, Tone, P } from "@/components/studio/kit";
import { SoftwareShell, ToolBtn, ToolSep, ToolSelect, useBirthStudio, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "kundli", label: "Varsha Kundli", icon: LayoutGrid },
  { id: "officials", label: "Muntha & Year Lord", icon: Crown },
  { id: "mudda", label: "Mudda Dasha", icon: Hourglass },
  { id: "yogas", label: "Tajik Yogas", icon: Gem },
  { id: "sahams", label: "Sahams", icon: Sparkles },
  { id: "months", label: "Month by Month", icon: CalendarDays },
  { id: "reading", label: "Year Reading", icon: ScrollText },
] as const;
type TabId = (typeof TABS)[number]["id"];

const n = (p: PlanetId) => PLANET_NAMES[p];
const dms = (lon: number) => `${formatDeg(degInSign(lon))} ${SIGNS[signOf(lon)].slice(0, 3)}`;

/** The birth record for the Varsha moment, in the birth place's clock. */
function varshaBirth(b: BirthInput, at: Date, year: number): { birth: BirthInput; resolved: ResolvedTime } {
  const off = b.tzMode === "lmt" ? (b.lon / 15) * 60 : b.tzMode === "offset" ? b.offsetMinutes ?? 0 : zoneOffsetMinutes(b.tz, at.getTime());
  const local = new Date(at.getTime() + off * 60000).toISOString();
  return {
    birth: { ...b, name: `${b.name || "Chart"} · Varsha ${year}`, date: local.slice(0, 10), time: local.slice(11, 19), timeUnknown: false },
    resolved: { utc: at, offsetMinutes: off, offsetLabel: formatOffset(off), modeLabel: "Varsha pravesh" },
  };
}

function Tile({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-[6px] border border-[var(--st-line)] bg-[var(--st-pane)] p-2.5">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--st-ink)]/60">{label}</p>
      <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight text-[var(--st-accent)]">{value}</p>
      {sub && <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--st-ink)]/75">{sub}</p>}
    </div>
  );
}

function KeyVarsha({ r, ctx, tz }: { r: VarshaReport; ctx: StudioCtx; tz?: string }) {
  const rows: [string, string][] = [
    ["Varsha year", `${r.v.year} · age ${r.v.age} (Varsha ${r.v.age} begins)`],
    ["Varsha pravesh", `${formatDate(r.v.at, tz)} · ${formatTime(r.v.at, tz)}`],
    ["Varsha Lagna", `${SIGNS[r.lagnaSign]} (${n(SIGN_LORD(r.lagnaSign))})`],
    ["Muntha", `${SIGNS[r.munthaSign]} · house ${r.munthaHouse} (${n(r.munthaLord)})`],
    ["Year lord", `${n(r.yearLord.id)} (${r.yearLord.role})`],
    ["Return at", r.v.dayBirth ? "Day (Sun above the horizon)" : "Night (Sun below the horizon)"],
  ];
  return (
    <Pane wid="varsha-key" title="Key information · Varsha" bodyClass="min-h-0 overflow-auto [scrollbar-width:thin]">
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-5 border-b-2 border-[var(--st-line)] px-2 py-1 text-[12px] text-[var(--st-ink)]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-2 border-b border-[var(--st-line)]/40 py-[3px] last:border-0"><dt className="w-24 shrink-0 font-semibold opacity-65">{k}</dt><dd className="min-w-0 font-semibold">{v}</dd></div>
        ))}
      </dl>
      <KeyInfoPane {...ctx} />
    </Pane>
  );
}
const SIGN_LORD = (s: number): PlanetId => (["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"] as PlanetId[])[s];

/** Mudda dasha as a drill-down list with the running period marked. */
function MuddaList({ periods, at, tz, end }: { periods: DashaPeriod[]; at: Date; tz?: string; end: Date }) {
  const [path, setPath] = useState<number[]>([]);
  const chain: DashaPeriod[] = [];
  let list = periods;
  for (const i of path) { const p = list[i]; if (!p) break; chain.push(p); list = dashaChildren(p); }
  const depth = chain.length, last = depth >= 2;
  const now = new Date();
  const ref = now >= at && now < end ? now : at;
  const fmt = (d: Date) => `${formatDate(d, tz, { day: "2-digit", month: "short" })} ${formatDate(d, tz, { year: "2-digit" })}`;
  return (
    <div>
      <nav aria-label="Mudda dasha level" className="mb-1 flex flex-wrap items-center gap-1 text-[12px] text-[var(--st-ink)]">
        <button type="button" disabled={!depth} onClick={() => setPath([])} className={cn("rounded px-1 font-bold", depth && "text-[var(--st-accent)] hover:bg-[var(--st-head)]")}>Mudda MD</button>
        {chain.map((p, i) => <button key={i} type="button" onClick={() => setPath(path.slice(0, i + 1))} disabled={i === depth - 1} className={cn("rounded px-1 font-bold", i < depth - 1 && "text-[var(--st-accent)] hover:bg-[var(--st-head)]")}>› {n(p.lord)}</button>)}
        <span className="ml-auto text-[10.5px] font-bold uppercase tracking-wider opacity-60">{DASHA_LEVELS[depth]}</span>
      </nav>
      <DataTable caption="Mudda dasha periods" head={["Period", "From", "To", "Days"]}
        highlight={(i) => list[i].start <= ref && ref < list[i].end}
        rows={list.map((p, i) => [
          <button key="b" type="button" disabled={last} onClick={() => setPath([...path, i])} className="font-semibold text-[var(--st-accent)] underline-offset-2 hover:underline disabled:text-[var(--st-ink)] disabled:no-underline">{[...chain.map((x) => n(x.lord)), n(p.lord)].join(" – ")}</button>,
          `${fmt(p.start)}`, `${fmt(p.end)}`, ((p.end.getTime() - p.start.getTime()) / 86400000).toFixed(1),
        ])} />
    </div>
  );
}

function Overview({ r, ctx, natal, tz }: { r: VarshaReport; ctx: StudioCtx; natal: StudioCtx; tz?: string }) {
  return (
    <div className="grid min-w-0 gap-2">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <D1Pane {...ctx} d1Title={`D1 - Varsha Chart · ${r.v.year} (Muntha in ${SIGNS[r.munthaSign]}, house ${r.munthaHouse})`} />
        <ChalitPane {...ctx} />
        <D9Pane {...ctx} />
        <SavChartPane {...ctx} />
      </div>
      <KeyVarsha r={r} ctx={ctx} tz={tz} />
      <div className="grid gap-2 lg:grid-cols-2">
        <div className="grid content-start gap-2">
          <Pane title={`Running Mudda dasha · ${r.v.year}`} bodyClass="p-2"><MuddaList periods={r.mudda} at={r.v.at} tz={tz} end={new Date(r.v.at.getTime() + 365.25 * 86400000)} /></Pane>
          <D1Pane {...natal} d1Title="D1 - Natal Chart (for comparison)" />
        </div>
        <PlanetPosPane {...ctx} className="self-start" />
      </div>
    </div>
  );
}

function Officials({ r }: { r: VarshaReport }) {
  const tone = munthaTone(r.munthaHouse);
  return (
    <div className="grid gap-2.5 lg:grid-cols-2">
      <Pane title="Muntha" bodyClass="grid gap-2 p-2.5">
        <div className="grid grid-cols-3 gap-2">
          <Tile label="Sign" value={SIGNS[r.munthaSign]} />
          <Tile label="House" value={r.munthaHouse} sub={<Tone tone={tone === "good" ? "good" : tone === "mixed" ? "mixed" : "bad"}>{tone === "good" ? "Supportive" : tone === "mixed" ? "Mixed" : "Testing"}</Tone>} />
          <Tile label="Lord" value={n(r.munthaLord)} sub={`in ${SIGNS[planet(r.v.chart, r.munthaLord).sign]}, house ${r.v.chart.signHouseOf[r.munthaLord]}`} />
        </div>
        <P>{munthaReading(r.munthaHouse)}</P>
        <P>Muntha lord {n(r.munthaLord)}: {r.munthaJudge.pair ? (r.munthaJudge.pair.ithasala ? `in Ithasala with the Varsha Lagna lord, which supports the Muntha matters.` : `no Ithasala with the Varsha Lagna lord.`) : "also rules the Varsha Lagna, so the year and its main theme are tied together."}</P>
      </Pane>
      <Pane title="Year lord (Varsheshwara)" bodyClass="grid gap-2 p-2.5">
        <div className="grid grid-cols-2 gap-2">
          <Tile label="Year lord" value={n(r.yearLord.id)} sub={r.yearLord.role} />
          <Tile label="Strength score" value={r.yearLord.strength.score.toFixed(1)} sub={r.yearLord.strength.parts.join(" · ")} />
        </div>
        <P>{r.yearLordWhy}</P>
      </Pane>
      <Pane title="The five officials (Panchadhikari)" className="lg:col-span-2" bodyClass="overflow-x-auto">
        <DataTable caption="Panchadhikari" head={["Office", "Planet", "Why", "Sees Varsha Lagna", "Score", "Notes"]}
          highlight={(i) => r.officials[i].id === r.yearLord.id}
          rows={r.officials.map((o) => [o.role, <b key="p">{n(o.id)}</b>, o.why, o.strength.aspectsLagna ? "Yes" : "No", o.strength.score.toFixed(1), o.strength.parts.join(", ")])} />
      </Pane>
      <div className="lg:col-span-2"><MethodNote>The year lord is chosen from the officials that aspect the Varsha Lagna, by the highest strength score. Our score is a simplified Pancha-vargiya style measure, so another program may name a different year lord in close cases.</MethodNote></div>
    </div>
  );
}

function Yogas({ r }: { r: VarshaReport }) {
  const pairs = useMemo(() => tajikAspectList(r.v.chart), [r]);
  const judge = r.munthaJudge;
  return (
    <div className="grid gap-2.5 lg:grid-cols-2">
      <Pane title={`Tajik yogas · Varsha Lagna lord and Muntha house ${r.munthaHouse} lord`} bodyClass="p-2">
        <ul className="grid gap-1.5 md:grid-cols-2">
          {judge.yogas.map((y) => (
            <li key={y.name} className={cn("rounded border p-2 text-[12.5px] text-[var(--st-ink)]", y.present ? (y.effect === "good" ? "border-teal/50 bg-teal/5" : "border-[var(--st-accent)]/50 bg-[var(--st-accent)]/5") : "border-[var(--st-line)] opacity-70")}>
              <p className="flex items-center justify-between gap-2"><b>{y.name}</b><span className="text-[10px] font-bold uppercase opacity-70">{y.present ? (y.effect === "good" ? "Helps" : "Blocks") : "Absent"}</span></p>
              <p className="mt-0.5 text-[11.5px] opacity-75">{y.rule}</p>
              <p className="mt-1">{y.detail}</p>
            </li>
          ))}
        </ul>
      </Pane>
      <Pane title="Tajik aspects between the seven planets" bodyClass="overflow-x-auto">
        <DataTable caption="Tajik aspects" head={["Faster", "Slower", "Aspect", "Gap", "Orb", "Yoga"]}
          rows={pairs.map((p) => [n(p.fast), n(p.slow), p.aspect?.label ?? "", `${p.gap.toFixed(1)}°`, `${p.orb}°`, p.ithasala ? (p.purna ? "Purna Ithasala" : "Ithasala") : p.ishrafa ? "Ishrafa" : p.future ? "Tambira (later)" : "—"])} />
        {!pairs.length && <p className="p-3 text-[12.5px] text-[var(--st-ink)]/70">No Tajik aspects between the seven planets in this chart.</p>}
      </Pane>
      <div className="lg:col-span-2"><MethodNote>Ithasala: the faster planet is behind the slower one within the combined orb. Ishrafa: it has already passed. These yogas colour the year; they do not decide it.</MethodNote></div>
    </div>
  );
}

function Sahams({ r }: { r: VarshaReport }) {
  return (
    <Pane title={`Sahams (sensitive points) · ${r.v.year}`} bodyClass="overflow-x-auto">
      <DataTable caption="Sahams" head={["Saham", "Meaning", "Position", "Nakshatra", "House", "Lord"]}
        rows={r.sahams.map((s) => [<b key="n">{s.name}</b>, s.meaning, dms(s.lon), NAKSHATRAS[Math.floor(s.lon / (360 / 27)) % 27], s.house, n(s.lord)])} />
      <div className="p-2"><MethodNote>Calculated with the {r.v.dayBirth ? "day" : "night"} formulas for this return. Texts differ on a few formulas and on an extra 30° correction, so values may differ slightly from other programs.</MethodNote></div>
    </Pane>
  );
}

function Months({ r, tz }: { r: VarshaReport; tz?: string }) {
  return (
    <Pane title={`Month by month (Maasa) · Varsha ${r.v.year}`} bodyClass="overflow-x-auto">
      <DataTable caption="Monthly charts" head={["Month", "Starts", "Lagna", "Moon sign", "Moon nakshatra", "Muntha", "Muntha house"]}
        rows={r.months.map((m) => [m.n, `${formatDate(m.at, tz)} ${formatTime(m.at, tz)}`, SIGNS[m.lagna], SIGNS[m.moon], NAKSHATRAS[m.moonNak], SIGNS[m.muntha], <span key="h" className={cn("font-semibold", [6, 8, 12].includes(m.munthaHouse) && "text-[#B3261E]")}>{m.munthaHouse}</span>])} />
      <div className="p-2"><MethodNote>Each month begins when the Sun is 30° further than at the previous month. Months where the monthly Muntha falls in the 6th, 8th or 12th house from that month's Lagna (red) are traditionally the more testing ones.</MethodNote></div>
    </Pane>
  );
}

function Reading({ r }: { r: VarshaReport }) {
  const tone = (v: string) => (v === "yes" || v === "likely" ? "good" : v === "unlikely" ? "bad" : "mixed") as "good" | "bad" | "mixed";
  return (
    <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <Pane title="Year at a glance, by life area" bodyClass="overflow-x-auto">
        <DataTable caption="Tajik reading by house" head={["House", "Area", "Reading", "Main reason"]}
          rows={r.houseReads.map((h) => [h.house, h.matter, <Tone key="t" tone={tone(h.j.verdict)}>{VERDICT_LABEL[h.j.verdict]}</Tone>, <span key="r" className="whitespace-normal text-[12px]">{h.j.reasons[0] ?? ""}</span>])} />
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane title="Summary" bodyClass="grid gap-2 p-3 text-[12.5px] text-[var(--st-ink)]">
          <P>Varsha {r.v.age} runs from {r.v.at.toDateString()}. The Varsha Lagna is {SIGNS[r.lagnaSign]}; the Muntha is in {SIGNS[r.munthaSign]} (house {r.munthaHouse}); the year lord is {n(r.yearLord.id)}.</P>
          <P>{munthaReading(r.munthaHouse)}</P>
          <P>Mudda dasha begins with {n(r.mudda[0].lord)}.</P>
          <P className="text-[11.5px] opacity-75">This is guidance for reflection, not a guarantee. Never use it for health, legal or money decisions.</P>
        </Pane>
        <Pane title="How this is worked out" bodyClass="p-2.5"><ul className="list-disc space-y-1 pl-4 text-[11.5px] text-[var(--st-ink)]/80">{VARSHA_NOTES.map((t) => <li key={t}>{t}</li>)}</ul></Pane>
      </div>
    </div>
  );
}

export default function VarshaphalStudio() {
  const nav = useNavigate();
  const { prefs, set, replace } = useStudioPrefs();
  const { tab, go, params, setParams } = useShellTab<TabId>(TABS, "kundli");
  const S = useBirthStudio("/software/varshaphal", { defaultTab: "kundli", appName: "Varshaphal Studio", tab, place: prefs.defaultPlace });
  const { birth } = S;
  const data = useComputedChart(birth, prefs.settings);
  const [help, setHelp] = useState(false);
  const natalChart: ChartData | null = data?.chart ?? null;
  const birthYear = natalChart ? natalChart.date.getUTCFullYear() : 2000;
  const yp = Number(params.get("vy"));
  const year = natalChart ? (Number.isInteger(yp) && yp > birthYear && yp <= birthYear + 100 ? yp : defaultVarshaYear(natalChart)) : birthYear + 1;
  const setYear = (y: number) => setParams((p) => { const q = new URLSearchParams(p); q.set("vy", String(y)); return q; }, { replace: true });
  const r = useMemo(() => (natalChart ? varshaReport(natalChart, year) : null), [natalChart, year]);
  const tz = birth && birth.tzMode === "zone" ? birth.tz : undefined;

  const vb = birth && r && data ? varshaBirth(birth, r.v.at, year) : null;
  const ctx: StudioCtx | null = r && vb ? { c: r.v.chart, birth: vb.birth, resolved: vb.resolved, prefs, tz } : null;
  const natal: StudioCtx | null = birth && data ? { c: data.chart, birth, resolved: data.resolved, prefs, tz } : null;

  const theme = THEMES[prefs.theme] ?? THEMES.ivory;
  const dark = !!theme.dark;
  const pane = theme.vars["--st-pane"];
  const line = chartLineColor(prefs);
  const env = useMemo<ChartEnvValue>(() => ({ line, logo: true, watermark: true, dark, paper: dark ? pane : undefined, degrees: prefs.degrees }), [line, dark, pane, prefs.degrees]);
  const print = () => { if (tab !== "kundli") go("kundli"); window.setTimeout(() => window.print(), 150); };

  let content: ReactNode;
  if (!ctx || !natal || !r) {
    content = natalChart && !natalChart.timeKnown
      ? <p className="p-6 text-[13px] text-[var(--st-ink)]">The Varshaphal needs an exact birth time, because the annual Lagna and Muntha depend on the Lagna. Edit the birth details to add it.</p>
      : S.welcome("Enter birth details to open the Varshaphal (annual chart). Pick any year with the arrows. Everything is calculated in your browser.");
  } else if (tab === "kundli") content = <Overview r={r} ctx={ctx} natal={natal} tz={tz} />;
  else if (tab === "officials") content = <Officials r={r} />;
  else if (tab === "mudda") content = <Pane title={`Mudda dasha · Varsha ${year}`} bodyClass="p-2"><MuddaList periods={r.mudda} at={r.v.at} tz={tz} end={new Date(r.v.at.getTime() + 365.25 * 86400000)} /><div className="pt-2"><MethodNote>Vimshottari order from the Varsha Moon, 120 years compressed into 360 days. Click a period to open its sub-periods.</MethodNote></div></Pane>;
  else if (tab === "yogas") content = <Yogas r={r} />;
  else if (tab === "sahams") content = <Sahams r={r} />;
  else if (tab === "months") content = <Months r={r} tz={tz} />;
  else content = <Reading r={r} />;

  const menus: ShellMenu[] = [
    { label: "File", items: [...S.fileMenu.slice(0, 4), { label: "Print Varsha Kundli…", icon: Printer, disabled: !birth, onSelect: print }, ...S.fileMenu.slice(6)] },
    { label: "Chart", items: [S.fileMenu[4], S.fileMenu[5], "sep", ...TABS.map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) }))] },
    { label: "Preferences", items: [
      { label: "Restore all defaults", onSelect: () => { replace({ ...DEFAULT_PREFS, astrologer: prefs.astrologer, defaultPlace: prefs.defaultPlace }); toast.success("All options restored to defaults"); } },
    ] },
    { label: "Help", items: [
      { label: "How to use Varshaphal Studio", onSelect: () => setHelp(true) },
      { label: "How we calculate", onSelect: () => nav("/learn/methodology") },
      "sep",
      { label: "Jyotish Studio (natal)", onSelect: () => nav(birth ? `/software/astrology?${new URLSearchParams(window.location.search).toString()}` : "/software/astrology") },
      { label: "All software", onSelect: () => nav("/software") },
      { label: "Astro Prophecies home", onSelect: () => nav("/") },
    ] },
  ];

  return (
    <SoftwareShell themeable={false} app="Varshaphal Studio" docTitle={birth ? `${birth.name || "Unnamed chart"} · Varsha ${year}` : undefined} vars={theme.vars} dark={dark} menus={menus}
      tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)} zoom={TEXT_ZOOM[prefs.textSize]}
      toolbar={<>
        <YearStepper year={year} birthYear={birthYear} onYear={setYear} disabled={!birth} />
        <ToolSep />
        {S.toolbar}
        <ToolBtn icon={Printer} label="Print" onClick={print} disabled={!birth} />
        <ToolSep />
        <ToolSelect label="Style" value={prefs.style} onChange={(v) => set("style", v as ChartStyle)} options={CHART_STYLES.map((s) => ({ id: s.id, label: s.label }))} />
        <ToolSelect label="Ayanamsa" value={prefs.settings.ayanamsa} onChange={(v) => set("settings", { ...prefs.settings, ayanamsa: v })} options={Object.entries(AYANAMSA_LABELS).map(([k, l]) => ({ id: k as typeof prefs.settings.ayanamsa, label: l }))} />
        <ToolSelect<StudioTheme> label="Theme" value={prefs.theme} onChange={(v) => set("theme", v)} options={THEME_ORDER.map((id) => ({ id, label: THEMES[id].label }))} />
      </>}
      printHeader={birth && r && <p className="mt-1 text-sm"><b>{birth.name || "Chart"}</b> · Varshaphal {year} (age {r.v.age}) · born {birth.date} {birth.time} · {birth.place}</p>}
      status={<>
        {birth && <span className="max-w-[16rem] truncate font-semibold">{birth.name || "Unnamed chart"} ·</span>}
        <span>{AYANAMSA_LABELS[prefs.settings.ayanamsa]}{natalChart ? ` ${natalChart.ayanamsa.toFixed(4)}°` : ""}</span>
        {r && <span className="hidden sm:inline">· Varsha {year} · Muntha {SIGNS[r.munthaSign]} · Year lord {n(r.yearLord.id)}</span>}
      </>}
      dialogs={<>
        {S.dialogs}
        <HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Varshaphal Studio" lines={[
          "Open or create a chart with the New and Open buttons. The annual chart needs an exact birth time.",
          "Use the left and right arrows beside the year, or the year dropdown, to move to any Varsha year. The page shows the chart for that year's solar return.",
          "Varsha Kundli shows the annual D1, Chalit, Navamsa and Sarvashtakavarga with the Key information panel, the running Mudda dasha and the natal chart for comparison.",
          "Muntha & Year Lord lists the five officials and why one is chosen. Tajik Yogas, Sahams, Month by Month and Year Reading complete the annual report.",
          "Printing prints the Varsha Kundli page. Everything is for reflection, not a guarantee.",
        ]} />
      </>}>
      <ChartEnv.Provider value={env}>{content}</ChartEnv.Provider>
    </SoftwareShell>
  );
}
