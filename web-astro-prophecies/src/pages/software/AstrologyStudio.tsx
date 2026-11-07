import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Printer, FileText, LayoutGrid, Grid3x3, Hourglass, Orbit, Gem, Settings2, ScanSearch, Telescope } from "lucide-react";
import { useComputedChart } from "@/lib/useBirth";
import { sageQuestionFor, type SageAction, type SageContext } from "@/lib/sage";
import { AYANAMSA_LABELS, HOUSE_LABELS } from "@/lib/astro/engine";
import { PLANET_NAMES } from "@/lib/astro/constants";
import { vimshottari, currentDasha } from "@/lib/astro/vedic";
import { CHART_STYLES, ChartEnv, type ChartStyle, type ChartEnvValue } from "@/components/charts/ChartView";
import { useStudioPrefs, THEMES, KUNDLI_BOARD, TEXT_ZOOM, DEFAULT_PREFS, THEME_ORDER, chartLineColor, type StudioTheme } from "@/components/studio/prefs";
import { AiDock, type DockMode } from "@/components/studio/AiDock";
import { TimeStepper } from "@/components/studio/TimeStepper";
import { ChakraIcon } from "@/components/studio/ChakraIcon";
import { KundliTab } from "@/components/studio/KundliTab";
import { DivisionalTab, DashaTab, ChakrasTab, YogasTab } from "@/components/studio/OtherTabs";
import { AnalysisTab, ANALYSIS_SECTIONS, type AnalysisId } from "@/components/studio/AnalysisTab";
import { useAuth } from "@/hooks/useAuth";
import { isAdminEmail } from "@/config/access";
import { PremiumGate } from "@/components/studio/PremiumGate";
import { FinderTab } from "@/components/studio/FinderTab";
import { SettingsTab, CALC_ITEMS, DISPLAY_ITEMS } from "@/components/studio/SettingsTab";
import { SoftwareShell, ToolBtn, ToolSep, ToolSelect, useBirthStudio, useShellTab, HelpDialog, SAVE_LAYOUT_EVENT, type ShellMenu } from "@/components/studio/SoftwareShell";

const TABS = [
  { id: "kundli", label: "Main Kundli", icon: LayoutGrid },
  { id: "divisional", label: "Divisional Charts", icon: Grid3x3 },
  { id: "dasha", label: "Dasha", icon: Hourglass },
  { id: "chakras", label: "Chakras", icon: Orbit },
  { id: "yogas", label: "Yogas", icon: Gem },
  { id: "analysis", label: "Analysis", icon: ScanSearch },
  { id: "finder", label: "Combination Finder · Paid", icon: Telescope },
  { id: "settings", label: "Settings", icon: Settings2 },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function AstrologyStudio() {
  const nav = useNavigate();
  const { user } = useAuth();
  const { prefs, set, replace } = useStudioPrefs();
  const { tab, go, params } = useShellTab<TabId>(TABS, "kundli");
  const S = useBirthStudio("/software/astrology", { defaultTab: "kundli", appName: "Jyotish Studio", tab: tab === "settings" || tab === "finder" ? "kundli" : tab, place: prefs.defaultPlace });
  const { birth } = S;
  const data = useComputedChart(birth, prefs.settings);
  const [help, setHelp] = useState(false);
  const section = params.get("set") ?? "calc-ayanamsa";
  const subRaw = params.get("set");
  const sub: AnalysisId = ANALYSIS_SECTIONS.some(([id]) => id === subRaw) ? (subRaw as AnalysisId) : "bhava";

  const print = () => { if (tab !== "kundli") go("kundli"); window.setTimeout(() => window.print(), 150); };
  const tz = birth && birth.tzMode === "zone" ? birth.tz : undefined;
  const cur = useMemo(() => (data ? currentDasha(vimshottari(data.chart).periods) : null), [data]);
  const ctx = data && birth ? { c: data.chart, birth, resolved: data.resolved, prefs, tz } : null;

  // Sudarshan Chakra: the in-house assistant, always on screen as a floating wheel ("min") that opens its chat ("open").
  const [ai, setAi] = useState<DockMode>("min");
  const [aiAsk, setAiAsk] = useState<{ q: string; n: number } | null>(null);
  const theme = THEMES[prefs.theme] ?? THEMES.ivory;
  const dark = !!theme.dark;
  const pane = theme.vars["--st-pane"];
  const line = chartLineColor(prefs);
  const env = useMemo<ChartEnvValue>(() => ({
    line, logo: true, watermark: true, dark, paper: dark ? pane : undefined, degrees: prefs.degrees,
    onAsk: ({ chart, target, ascSign }) => {
      setAi("open");
      setAiAsk((a) => ({ q: sageQuestionFor(target, ascSign, chart), n: (a?.n ?? 0) + 1 }));
    },
  }), [line, dark, pane, prefs.degrees]);
  const openAi = () => setAi("open");
  const fmt = useCallback((d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: tz }), [tz]);
  const sageCtx: SageContext = { c: data?.chart ?? null, name: birth?.name ?? "", fmt };
  const onAction = (a: SageAction) => {
    if (a.cmd === "save-layout") { if (tab !== "kundli") go("kundli", { set: null }); window.setTimeout(() => window.dispatchEvent(new Event(SAVE_LAYOUT_EVENT)), 120); }
    else if (a.cmd === "theme") go("settings", { set: "disp-colours" });
    else if (a.set) go("settings", { set: a.set });
    else if (a.tab) go(a.tab as TabId, { set: null });
    else if (a.href) nav(a.href);
  };

  let content: ReactNode;
  if (tab === "settings") content = <SettingsTab prefs={prefs} set={set} replace={replace} section={section} onSection={(s) => go("settings", { set: s })} c={data?.chart ?? null} birth={birth} />;
  else if (tab === "finder") content = isAdminEmail(user?.email) ? (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-[#C9A24B]/40 bg-[#FFF3D6] px-3 py-1.5 text-[12px] font-semibold text-[#5A1420]">
        <span className="rounded-full bg-[#F26B1D] px-2 py-px text-[10px] font-bold uppercase tracking-wider text-white">Paid</span>
        Premium feature · open to the administrator only for now
      </div>
      <div className="min-h-0 flex-1 overflow-auto"><FinderTab prefs={prefs} birth={birth} /></div>
    </div>
  ) : <PremiumGate />;
  else if (!ctx) content = S.welcome(params.get("chakra") ? "Enter birth details to draw this chakra. Everything is calculated in your browser." : "Enter birth details to open the Main Kundli. Everything is calculated in your browser.");
  else if (tab === "kundli") content = <KundliTab {...ctx} />;
  else if (tab === "divisional") content = <DivisionalTab {...ctx} />;
  else if (tab === "dasha") content = <DashaTab {...ctx} />;
  else if (tab === "chakras") content = <ChakrasTab {...ctx} />;
  else if (tab === "analysis") content = <AnalysisTab {...ctx} sub={sub} onSub={(s) => go("analysis", { set: s })} />;
  else content = <YogasTab {...ctx} />;

  const menus: ShellMenu[] = [
    { label: "File", items: [...S.fileMenu.slice(0, 4), { label: "Print Main Kundli…", icon: Printer, disabled: !birth, onSelect: print }, ...S.fileMenu.slice(6)] },
    { label: "Chart", items: [S.fileMenu[4], S.fileMenu[5], "sep", ...TABS.filter((t) => t.id !== "settings").map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id, { set: null }) }))] },
    { label: "Preferences", items: [
      ...([["Related to calculations", CALC_ITEMS], ["Related to display", DISPLAY_ITEMS]] as const).map(([label, items]) => ({ label, sub: items.map(([id, l]) => ({ label: l, onSelect: () => go("settings", { set: id }) })) })),
      "sep",
      { label: "Save preferences", onSelect: () => toast.success("Preferences saved on this device") },
      { label: "Restore all defaults", onSelect: () => { replace({ ...DEFAULT_PREFS, astrologer: prefs.astrologer, defaultPlace: prefs.defaultPlace }); toast.success("All options restored to defaults"); } },
    ] },
    { label: "Help", items: [
      { label: "How to use Jyotish Studio", onSelect: () => setHelp(true) },
      { label: "How we calculate", onSelect: () => nav("/learn/methodology") },
      { label: "Ask Sudarshan Chakra (in-house assistant)", icon: ChakraIcon, onSelect: () => openAi() },
      "sep",
      { label: "All software", onSelect: () => nav("/software") },
      { label: "Astro Prophecies home", onSelect: () => nav("/") },
    ] },
  ];

  return (
    <SoftwareShell themeable={false} boardKey={tab === "kundli" ? KUNDLI_BOARD : undefined} app="Jyotish Studio" docTitle={birth ? birth.name || "Unnamed chart" : undefined} vars={theme.vars} dark={dark} menus={menus}
      tabs={TABS} tab={tab} onTab={(t) => go(t as TabId, { set: t === "settings" ? (section.startsWith("calc-") || section.startsWith("disp-") ? section : "calc-ayanamsa") : null })} zoom={TEXT_ZOOM[prefs.textSize]}
      toolbar={<>
        <TimeStepper birth={birth} />
        <ToolSep />
        {S.toolbar}
        <ToolBtn icon={Printer} label="Print" onClick={print} disabled={!birth} />
        <ToolBtn icon={FileText} label="Download Report" onClick={() => { if (birth) { try { sessionStorage.setItem("report-birth", JSON.stringify(birth)); } catch { /* storage unavailable */ } } nav("/reports?r=natal"); }} />
        <ToolSep />
        <ToolSelect label="Style" value={prefs.style} onChange={(v) => set("style", v as ChartStyle)} options={CHART_STYLES.map((s) => ({ id: s.id, label: s.label }))} />
        <ToolSelect label="Ayanamsa" value={prefs.settings.ayanamsa} onChange={(v) => set("settings", { ...prefs.settings, ayanamsa: v })} options={Object.entries(AYANAMSA_LABELS).map(([k, l]) => ({ id: k as typeof prefs.settings.ayanamsa, label: l }))} />
        <ToolSelect<StudioTheme> label="Theme" value={prefs.theme} onChange={(v) => set("theme", v)} options={THEME_ORDER.map((id) => ({ id, label: THEMES[id].label }))} />
      </>}
      printHeader={birth && <>
        {prefs.astrologer.name && <p className="text-lg font-bold">{prefs.astrologer.name}</p>}
        {prefs.astrologer.address && <p className="whitespace-pre-line text-xs">{prefs.astrologer.address}</p>}
        {(prefs.astrologer.phone || prefs.astrologer.email) && <p className="text-xs">{[prefs.astrologer.phone, prefs.astrologer.email].filter(Boolean).join(" · ")}</p>}
        <p className="mt-1 text-sm"><b>{birth.name || "Chart"}</b> · {birth.date} {birth.timeUnknown ? "(time unknown)" : birth.time} · {birth.place}</p>
      </>}
      status={<>
        {birth && <span className="max-w-[16rem] truncate font-semibold">{birth.name || "Unnamed chart"} ·</span>}
        <span>{AYANAMSA_LABELS[prefs.settings.ayanamsa]}{data ? ` ${data.chart.ayanamsa.toFixed(4)}°` : ""}</span>
        <span className="hidden sm:inline">· {data && !data.chart.timeKnown ? "Chandra Lagna" : HOUSE_LABELS[prefs.settings.houses]}</span>
        <span className="hidden sm:inline">· {prefs.settings.node === "true" ? "True" : "Mean"} node</span>
        {birth && <span className="hidden md:inline">· {birth.lat.toFixed(2)}, {birth.lon.toFixed(2)} {data?.resolved.offsetLabel}</span>}
        {cur?.md && cur.ad && cur.pd && <span className="hidden lg:inline">· Running {PLANET_NAMES[cur.md.lord]} / {PLANET_NAMES[cur.ad.lord]} / {PLANET_NAMES[cur.pd.lord]}</span>}
      </>}
      dialogs={<>
        {S.dialogs}
        <AiDock mode={ai} ctx={sageCtx} ask={aiAsk} onMode={setAi} onAction={onAction} />
        <HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Jyotish Studio" lines={[
          "File › New chart or the New button opens a chart; File › Save keeps it in this browser, and saved charts open in every program.",
          "Tabs along the top switch between Main Kundli, Divisional Charts, Dasha, Chakras, Yogas, Analysis, Combination Finder and Settings.",
          "Combination Finder searches time for moments when a recipe holds: placements (sign, navamsha, nakshatra, KP lords, bhava) and relationships such as the Lagna, 5th and 10th lords in 1·5·9 from each other in both D1 and D9. Pick a found moment to see its charts with every condition ticked.",
          "Analysis holds Bhava Bala, Gochara transits with vedha and Sade Sati, Varshaphala, Panchang & personal Muhurtha, dosha checks, Arudha padas & Upapada, remedy suggestions and an automated report you can print or download.",
          "Click a sign in any chart to make it the 1st house; the Reset pill restores it.",
          "Double-click a house or planet, or tap the spinning Sudarshan Chakra in the bottom-right corner, to open Sudarshan Chakra: a floating assistant that runs in your browser. Drag the bubble anywhere; Minimise keeps the bubble, Close puts it back on the toolbar.",
          "Right-click any window title or chart for its settings: replace it with another window, change its font and background colours, or remove it. Layout › Save layout as… keeps your arrangement.",
          "Drag any border between panes on the Main Kundli to resize it, like Jagannatha Hora; Settings › Window sizes resets them.",
          "Dasha has 13 systems including Kalachakra; Chakras draws 10 chakras (Sarvatobhadra, Kota, Sudarshana, Shatapada, Trinadi, Sapta Nadi, Chandra Kalanala, Kurma, Kakshya, Nakshatra Dik); Yogas covers Vedic and Tajik yogas.",
          "Preferences › Related to calculations / display sets ayanamsa, houses, nodes, karakas, chart styles, colours, text size and printouts.",
        ]} />
      </>}>
      <ChartEnv.Provider value={env}>{content}</ChartEnv.Provider>
    </SoftwareShell>
  );
}
