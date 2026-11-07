// A reusable desktop-style program window: title bar, menu bar, toolbar, tab strip,
// workspace and status bar. Each software module passes its own theme variables so
// every program looks like a separate application.
import { useEffect, useMemo, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Columns2, Clock, FilePlus2, LayoutTemplate, RotateCcw, FolderOpen, Link2, Maximize2, Minimize2, PencilLine, Save, Search, Star, Globe2, Trash2, X, Home, type LucideIcon } from "lucide-react";
import { SignInButton } from "@/components/account/AccountParts";
import {
  Menubar, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem, MenubarSeparator, MenubarSub, MenubarSubTrigger, MenubarSubContent,
} from "@/components/ui/menubar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BirthForm } from "@/components/forms/BirthForm";
import { useReplaceBirth, BIRTH_KEYS } from "@/components/forms/EditBirthButton";
import { ComparePicker } from "./ComparePicker";
import { useBirthFromQuery } from "@/lib/useBirth";
import { useSavedCharts, useLocalState } from "@/lib/storage";
import { THEMES, THEME_ORDER, type StudioTheme } from "./prefs";
import { useHomeCity } from "@/lib/useCity";
import { cityLabel } from "@/data/cities";
import { decodeBirth, encodeBirth, formatTime, type BirthInput } from "@/lib/astro/time";
import { SHORT_DISCLAIMER } from "@/data/realms";
import { nowBirth } from "@/data/software";
import { ChartEnv } from "@/components/charts/ChartView";
import { Pane } from "./ui";
import { Board, useBoardCustom, useBoardStore, useWideScreen } from "./board";
import { cn } from "@/lib/utils";

export type MenuEntry = "sep" | { label: string; icon?: LucideIcon | ComponentType<{ className?: string }>; onSelect?: () => void; disabled?: boolean; sub?: MenuEntry[] };
export interface ShellMenu { label: string; items: MenuEntry[] }
export interface ShellTab { id: string; label: string; icon: LucideIcon }

const MENU_CONTENT = "min-w-[15rem] rounded-md border border-[var(--st-line)] bg-[var(--st-pane)] p-1 text-[var(--st-ink)] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)]";
const MENU_ITEM = "gap-2 rounded-sm px-2 py-1.5 text-[13px] text-[var(--st-ink)] focus:bg-[var(--st-head)] focus:text-[var(--st-ink)] data-[highlighted]:bg-[var(--st-head)] data-[highlighted]:text-[var(--st-ink)] data-[state=open]:bg-[var(--st-head)] data-[state=open]:text-[var(--st-ink)]";
// shadcn's defaults turn the open trigger's text white; keep it in the theme ink.
const TRIGGER = "rounded px-2.5 py-1 text-[13px] font-medium text-[var(--st-ink)] hover:bg-[var(--st-head)] data-[state=open]:bg-[var(--st-head)] data-[state=open]:text-[var(--st-ink)] focus:bg-[var(--st-head)] focus:text-[var(--st-ink)]";

function MenuItems({ items, style }: { items: MenuEntry[]; style?: CSSProperties }) {
  return (
    <>
      {items.map((it, i) => {
        if (it === "sep") return <MenubarSeparator key={i} className="bg-[var(--st-line)]" />;
        const I = it.icon;
        if (it.sub) return (
          <MenubarSub key={it.label}>
            <MenubarSubTrigger className={MENU_ITEM}>{I && <I className="h-4 w-4 text-[var(--st-accent)]" />}{it.label}</MenubarSubTrigger>
            <MenubarSubContent style={style} className={MENU_CONTENT}><MenuItems items={it.sub} style={style} /></MenubarSubContent>
          </MenubarSub>
        );
        return <MenubarItem key={it.label} className={MENU_ITEM} disabled={it.disabled} onSelect={it.onSelect}>{I && <I className="h-4 w-4 text-[var(--st-accent)]" />}{it.label}</MenubarItem>;
      })}
    </>
  );
}

export function ToolBtn({ icon: I, label, onClick, disabled, active }: { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean; active?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} title={label} aria-label={label} aria-pressed={active}
      className={cn("group flex shrink-0 items-center gap-1.5 rounded px-2 py-1 text-[12px] font-semibold text-[var(--st-ink)] transition-colors hover:bg-[var(--st-head)] active:translate-y-px disabled:pointer-events-none disabled:opacity-40", active && "bg-[var(--st-head)]")}>
      <I className="h-4 w-4 text-[var(--st-accent)]" strokeWidth={1.8} aria-hidden />
      <span className="hidden min-[1440px]:inline">{label}</span>
    </button>
  );
}
export const ToolSep = () => <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-[var(--st-line)]" />;
export function ToolSelect<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { id: T; label: string }[] }) {
  return (
    <label className="ml-1 flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-[var(--st-ink)]">
      <span className="hidden opacity-70 md:inline">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} aria-label={label} className="rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-1.5 py-1 text-[12px] focus:outline-none focus:ring-2 focus:ring-[var(--st-accent)]/40">
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </label>
  );
}

function Clock24() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = window.setInterval(() => setNow(new Date()), 30_000); return () => window.clearInterval(t); }, []);
  return <span className="tabular-nums">{formatTime(now)}</span>;
}

/** Tab state kept in ?tab= so links and reloads reopen the same section. */
export function useShellTab<T extends string>(tabs: readonly { id: T }[], fallback: T) {
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab") as T | null;
  const tab: T = raw && tabs.some((t) => t.id === raw) ? raw : fallback;
  const go = (t: T, extra?: Record<string, string | null>) => setParams((p) => {
    const n = new URLSearchParams(p); n.set("tab", t);
    if (extra) Object.entries(extra).forEach(([k, v]) => (v == null ? n.delete(k) : n.set(k, v)));
    return n;
  }, { replace: true });
  return { tab, go, params, setParams };
}

export interface ShellProps {
  app: string;
  docTitle?: string;
  vars: Record<string, string>;
  menus: ShellMenu[];
  toolbar?: ReactNode;
  tabs: readonly ShellTab[];
  tab: string;
  onTab: (id: string) => void;
  status?: ReactNode;
  zoom?: number;
  printHeader?: ReactNode;
  /** Extra classes for the root, e.g. a typeface for this program. */
  className?: string;
  /** Emblem shown in the title bar. */
  mark?: ReactNode;
  children: ReactNode;
  dialogs?: ReactNode;
  disclaimer?: string;
  /** Desktop: the content fills the workspace height instead of scrolling the page (Main Kundli). */
  fill?: boolean;
  /** Storage id of this tab's window arrangement (defaults to program and tab). */
  boardKey?: string;
  /** The theme is dark: native controls and stray white surfaces follow it. */
  dark?: boolean;
  /** Shows the shared colour-theme picker (default on). Jyotish Studio has its own in Settings. */
  themeable?: boolean;
}

/** Ask the open program to show its "Save layout as…" box (used by the assistant). */
export const SAVE_LAYOUT_EVENT = "ap:save-layout";

const SHELL_ENV = { logo: true, watermark: true };

export function SoftwareShell({ app, docTitle, menus, toolbar, tabs, tab, onTab, status, zoom = 1, printHeader, className, mark, children, dialogs, disclaimer, fill: fillWanted, boardKey, dark: appDark, vars: appVars, themeable = true }: ShellProps) {
  const [full, setFull] = useState(false);
  // Side-by-side compare: the second chart lives in ?c2=, and each side is this same program (same tab) in a frame.
  const [sp, setSp] = useSearchParams();
  const { pathname } = useLocation();
  const embed = sp.get("embed") === "1";
  const birthA = useBirthFromQuery();
  const c2 = sp.get("c2");
  const birthB = useMemo(() => (c2 ? decodeBirth(`?${c2}`) : null), [c2]);
  const comparing = !embed && !!birthA && !!birthB;
  const [pick, setPick] = useState<null | "A" | "B">(null);
  const [homeCity] = useHomeCity();
  const frameSrc = (b: BirthInput) => {
    const q = new URLSearchParams(sp);
    [...BIRTH_KEYS, "c2", "embed"].forEach((k) => q.delete(k));
    new URLSearchParams(encodeBirth(b)).forEach((v, k) => q.set(k, v));
    q.set("embed", "1");
    return `${pathname}?${q.toString()}`;
  };
  const srcA = useMemo(() => (birthA ? frameSrc(birthA) : ""), [birthA, sp.get("tab"), sp.get("set"), sp.get("chakra"), pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const srcB = useMemo(() => (birthB ? frameSrc(birthB) : ""), [birthB, sp.get("tab"), sp.get("set"), sp.get("chakra"), pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const setSide = (side: "A" | "B", b: BirthInput) => {
    setSp((p) => {
      const n = new URLSearchParams(p);
      if (side === "B") n.set("c2", encodeBirth(b));
      else { BIRTH_KEYS.forEach((k) => n.delete(k)); new URLSearchParams(encodeBirth(b)).forEach((v, k) => n.set(k, v)); }
      return n;
    });
    setPick(null);
  };
  const exitCompare = () => setSp((p) => { const n = new URLSearchParams(p); n.delete("c2"); return n; });
  const compareBtn = !embed && (
    <ToolBtn icon={Columns2} label={comparing ? "Exit compare" : "Compare 2 charts"} active={comparing}
      disabled={!birthA && !comparing}
      onClick={() => (comparing ? exitCompare() : setPick("B"))} />
  );
  // Colour theme, chosen per program and kept on this device. "app" is the program's own palette.
  const [themePick, setThemePick] = useLocalState<StudioTheme | "app">(`ap.studio.theme.${app}.v3`, "ivory");
  // Every program opens in the website's green-and-gold look; only an explicit pick of another scheme changes it.
  const picked = themeable ? THEMES[themePick === "app" ? "ivory" : themePick] ?? THEMES.ivory : undefined;
  const vars = picked?.vars ?? appVars;
  const dark = picked ? !!picked.dark : appDark;
  const themeSelect = themeable && (
    <ToolSelect<StudioTheme | "app"> label="Theme" value={themePick === "app" ? "ivory" : themePick} onChange={setThemePick}
      options={[...THEME_ORDER.map((id) => ({ id, label: THEMES[id].label }))]} />
  );
  // Each tab of each program keeps its own window arrangement; a customised tab scrolls instead of filling.
  const board = useBoardStore(boardKey ?? `${app}:${tab}`);
  const custom = useBoardCustom(board);
  const fill = fillWanted && !custom;
  const wide = useWideScreen();
  useEffect(() => {
    const on = () => { if (wide) board.setSaving(true); else toast("Layouts can be arranged and saved on a screen 1024px or wider"); };
    window.addEventListener(SAVE_LAYOUT_EVENT, on);
    return () => window.removeEventListener(SAVE_LAYOUT_EVENT, on);
  }, [board, wide]);
  const saved = board.savedLayouts();
  const layoutMenu: ShellMenu = { label: "Layout", items: [
    { label: "Save layout as…", icon: Save, disabled: !wide, onSelect: () => board.setSaving(true) },
    { label: saved.length ? `My layouts (${saved.length})` : "My layouts", icon: LayoutTemplate, disabled: !wide || !saved.length, sub: saved.length ? [
      ...saved.map((l) => ({ label: l.name, onSelect: () => board.loadSaved(l.name) })),
      "sep" as const,
      { label: "Delete a layout", sub: saved.map((l) => ({ label: l.name, icon: Trash2, onSelect: () => board.deleteSaved(l.name) })) },
    ] : undefined },
    "sep",
    { label: "Restore original layout", icon: RotateCcw, disabled: !custom, onSelect: () => { board.reset(); toast.success("Original layout restored"); } },
  ] };
  const allMenus = [...menus.slice(0, -1), layoutMenu, ...menus.slice(-1)];
  useEffect(() => { document.title = `${docTitle ? docTitle + " – " : ""}${app} | Astro Prophecies`; }, [app, docTitle]);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const toggleFull = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => toast.error("Full screen is not available here")); };

  if (embed) {
    return (
      <div data-shell data-wh={vars["--st-wh"] ? "" : undefined} data-dark={dark ? "" : undefined} style={vars as CSSProperties} className={cn("h-[100dvh] overflow-auto bg-[var(--st-canvas)] [background-image:var(--st-canvas-img)] text-[var(--st-ink)]", className)}>
        <main className="p-2" style={{ zoom }}>
          <ChartEnv.Provider value={SHELL_ENV}><Board store={board} fill={false}>{children}</Board></ChartEnv.Provider>
        </main>
      </div>
    );
  }

  const sideHead = (side: "A" | "B", b: BirthInput) => (
    <div className="flex shrink-0 items-center gap-2 border-b border-[var(--st-line)] bg-[var(--st-head)] px-2.5 py-1.5">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--st-accent)] text-[11px] font-bold text-white">{side}</span>
      <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-[var(--st-ink)]">{b.name || "Unnamed chart"}<span className="ml-2 font-normal opacity-65">{b.date} {b.timeUnknown ? "" : b.time} · {b.place}</span></span>
      <button onClick={() => setPick(side)} className="shrink-0 rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-0.5 text-[12px] font-semibold text-[var(--st-ink)] hover:border-[var(--st-accent)]">Change</button>
    </div>
  );

  return (
    <div data-shell data-wh={vars["--st-wh"] ? "" : undefined} data-dark={dark ? "" : undefined} style={vars as CSSProperties} className={cn("flex h-[100dvh] flex-col overflow-hidden bg-[var(--st-canvas)] [background-image:var(--st-canvas-img)] text-[var(--st-ink)] print:h-auto print:overflow-visible print:bg-white", className)}>
      <header className="flex h-9 shrink-0 items-center gap-2 bg-[var(--st-title)] [background-image:var(--st-title-img)] shadow-[inset_0_-2px_0_#C9A24B] pl-2 pr-1 text-[var(--st-title-ink)] print:hidden">
        <Link to="/" aria-label="Astro Prophecies home" title="Astro Prophecies home" className="shrink-0 rounded-full transition hover:opacity-80">
          <img src="/brand/core-96.webp" alt="" className="h-6 w-6 rounded-full ring-1 ring-[var(--st-title-ink)]/40" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-wide">
          {app} <span className="opacity-60">· Astro Prophecies</span>
        </h1>
        <Link to="/" title="Astro Prophecies home" aria-label="Astro Prophecies home" className="rounded p-1.5 opacity-80 transition hover:bg-white/10 hover:opacity-100">
          <Home className="h-4 w-4" aria-hidden />
        </Link>
        <button onClick={toggleFull} title={full ? "Exit full screen" : "Full screen"} aria-label={full ? "Exit full screen" : "Full screen"} className="rounded p-1.5 opacity-80 transition hover:bg-white/10 hover:opacity-100">
          {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
        <Link to="/software" title="Close the software and return to the website" className="flex items-center gap-1 rounded px-2 py-1.5 text-[12px] font-semibold opacity-90 transition hover:bg-[#C8341F] hover:text-white hover:opacity-100">
          <X className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Close</span><span className="sr-only sm:hidden">Close software</span>
        </Link>
      </header>

      {/* Menus and toolbar share one row, like a modern desktop program. */}
      <div className="flex h-10 shrink-0 items-center border-b border-[var(--st-line)] bg-[var(--st-menu)] px-1 print:hidden">
        <Menubar className="h-8 shrink-0 gap-0 rounded-none border-0 bg-transparent p-0 shadow-none">
          {allMenus.map((m) => (
            <MenubarMenu key={m.label}>
              <MenubarTrigger className={TRIGGER}>{m.label}</MenubarTrigger>
              {/* Menus render in a portal outside the window, so the theme variables are passed in directly. */}
              <MenubarContent style={vars as CSSProperties} className={MENU_CONTENT}><MenuItems items={m.items} style={vars as CSSProperties} /></MenubarContent>
            </MenubarMenu>
          ))}
        </Menubar>
        {toolbar && <>
          <span aria-hidden className="mx-1.5 h-5 w-px shrink-0 bg-[var(--st-line)]" />
          <div role="toolbar" aria-label="Tools" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto py-1 [scrollbar-width:none]">{toolbar}<ToolSep />{compareBtn}{themeSelect && <><ToolSep />{themeSelect}</>}</div>
        </>}
        {!toolbar && <div className="ml-auto flex items-center py-1">{compareBtn}{themeSelect}</div>}
      </div>

      <div role="tablist" aria-label="Software sections" className="flex shrink-0 items-end gap-0.5 overflow-x-auto bg-[var(--st-canvas)] px-2 pt-2 [scrollbar-width:none] print:hidden">
        {tabs.map((t) => {
          const on = t.id === tab;
          return (
            <button key={t.id} role="tab" aria-selected={on} onClick={() => onTab(t.id)}
              className={cn("relative -mb-px flex shrink-0 items-center gap-1.5 rounded-t-[6px] border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors",
                on ? "z-10 border-[var(--st-line)] border-b-[var(--st-canvas)] bg-[var(--st-canvas)] text-[var(--st-ink)] before:absolute before:inset-x-0 before:-top-px before:h-[3px] before:rounded-t-[6px] before:bg-[var(--st-accent)]"
                  : "border-transparent bg-[var(--st-tab)] text-[var(--st-ink)]/70 hover:text-[var(--st-ink)]")}>
              <t.icon className="h-3.5 w-3.5" aria-hidden /> {t.label}
            </button>
          );
        })}
      </div>

      {comparing && birthA && birthB ? (
        <main className="flex min-h-0 flex-1 flex-col overflow-auto border-t border-[var(--st-line)] p-1.5 print:hidden">
          <div className="grid min-h-[480px] flex-1 gap-1.5 lg:grid-cols-2">
            {([["A", birthA, srcA], ["B", birthB, srcB]] as const).map(([side, b, src]) => (
              <section key={side} aria-label={`Chart ${side}: ${b.name || "Unnamed"}`} className="flex min-h-[80dvh] flex-col overflow-hidden rounded border border-[var(--st-line)] bg-[var(--st-pane)] lg:min-h-0">
                {sideHead(side, b)}
                <iframe key={src} title={`Chart ${side}: ${b.name || "Unnamed"}`} src={src} className="min-h-0 w-full flex-1 border-0 bg-[var(--st-canvas)]" />
              </section>
            ))}
          </div>
          <p className="mt-1 text-center text-[11px] text-[var(--st-ink)]/55">Both charts show the section selected above. Use the tabs to switch both at once.</p>
        </main>
      ) : (
      <main className={cn("min-h-0 flex-1 overflow-auto border-t border-[var(--st-line)] p-2 sm:p-2.5 print:overflow-visible print:border-0 print:p-0", fill && "lg:flex lg:flex-col lg:p-1.5 print:block")}>
        {printHeader && <div className="mb-3 hidden border-b border-black/30 pb-2 print:block">{printHeader}</div>}
        {/* The workspace takes the window height left after the chrome, never less than 480px: short windows
            scroll the page instead of cutting the bottom panes off. The wrappers stay mounted when fill toggles
            (a tab becoming customised mid-drag) so the board and its drag survive. */}
        <div className={cn(fill && "lg:relative lg:min-h-[480px] lg:flex-1 print:static")}>
          <div style={{ zoom }} className={cn(fill && "lg:absolute lg:inset-0 print:static")}>
            <ChartEnv.Provider value={SHELL_ENV}><Board store={board} fill={fill}>{children}</Board></ChartEnv.Provider>
          </div>
        </div>
        <p className={cn("mt-3 text-center text-[11px] text-[var(--st-ink)]/55", fill && "lg:mt-1 lg:shrink-0 lg:text-[10.5px]")}>{disclaimer ?? SHORT_DISCLAIMER}</p>
      </main>
      )}

      <footer className="flex h-6 shrink-0 items-center gap-3 overflow-hidden whitespace-nowrap border-t border-[var(--st-line)] bg-[var(--st-head)] px-2 text-[11px] text-[var(--st-ink)]/80 print:hidden">
        {status}
        <span className="ml-auto hidden opacity-75 xl:inline">Drag titles to move · × removes · right-click blank space to add</span>
        <span className="ml-auto xl:ml-0">Saved on this device · <Clock24 /></span>
      </footer>
      {dialogs}
      <ComparePicker open={pick !== null} title={pick === "A" ? "Change chart A" : comparing ? "Change chart B" : "Compare with another chart"} initial={{ place: cityLabel(homeCity), lat: homeCity.lat, lon: homeCity.lon, tz: homeCity.tz }}
        onPick={(b) => setSide(pick === "A" ? "A" : "B", b)} onClose={() => setPick(null)} />
    </div>
  );
}

/* ───────── Birth-based programs: shared chart handling ───────── */

type DialogId = null | "new" | "edit" | "open";

/** Everything a birth-based program needs: the chart from the address bar, New/Open/Save/Edit dialogs and a welcome screen with saved charts. */
export function useBirthStudio(path: string, opts: { defaultTab: string; appName: string; tab?: string; place?: { place: string; lat: number; lon: number; tz: string } | null }) {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const birth = useBirthFromQuery();
  const { charts, save, remove, signedIn } = useSavedCharts();
  const [home] = useHomeCity();
  const replaceBirth = useReplaceBirth();
  const [dialog, setDialog] = useState<DialogId>(null);
  const [cq, setCq] = useState("");
  const shown = charts.filter((s) => (s.input.name || "Unnamed").toLowerCase().includes(cq.trim().toLowerCase()));
  const place = opts.place ?? { place: cityLabel(home), lat: home.lat, lon: home.lon, tz: home.tz };

  const openBirth = (b: BirthInput, tab?: string) => {
    const q = new URLSearchParams(encodeBirth(b));
    q.set("tab", tab ?? opts.tab ?? opts.defaultTab);
    const chakra = params.get("chakra");
    if (chakra) q.set("chakra", chakra);
    nav(`${path}?${q.toString()}`);
  };
  const chartNow = () => { openBirth(nowBirth(place)); toast.success(`Chart for this moment at ${place.place.split(",")[0]}`); };
  const doSave = () => { if (birth) save(birth); };
  const copy = () => { void navigator.clipboard?.writeText(window.location.href); toast.success("Link copied — it contains the birth details"); };

  const fileMenu: MenuEntry[] = [
    { label: "New chart…", icon: FilePlus2, onSelect: () => setDialog("new") },
    { label: "Open saved chart…", icon: FolderOpen, onSelect: () => setDialog("open") },
    { label: "Save chart", icon: Save, disabled: !birth, onSelect: doSave },
    { label: "Copy chart link", icon: Link2, disabled: !birth, onSelect: copy },
    { label: "Edit birth details…", icon: PencilLine, disabled: !birth, onSelect: () => setDialog("edit") },
    { label: "Chart for now", icon: Clock, onSelect: chartNow },
    "sep",
    { label: "Close software", icon: X, onSelect: () => nav("/software") },
  ];

  const toolbar = (
    <>
      <ToolBtn icon={FilePlus2} label="New" onClick={() => setDialog("new")} />
      <ToolBtn icon={FolderOpen} label="Open" onClick={() => setDialog("open")} />
      <ToolBtn icon={Save} label="Save" onClick={doSave} disabled={!birth} />
      <ToolSep />
      <ToolBtn icon={PencilLine} label="Edit birth" onClick={() => setDialog("edit")} disabled={!birth} />
      <ToolBtn icon={Clock} label="Now" onClick={chartNow} />
    </>
  );

  const dialogs = (
    <>
      <Dialog open={dialog === "new" || dialog === "edit"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-gold/50 bg-cream sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl text-plum">{dialog === "edit" ? "Edit birth details" : "New chart"}</DialogTitle>
            <DialogDescription>{dialog === "edit" ? "Update the details and everything recalculates in place." : `Enter birth details to open a chart in ${opts.appName}.`}</DialogDescription>
          </DialogHeader>
          <BirthForm key={dialog} idPrefix={`sw-${dialog}`} compact initial={dialog === "edit" && birth ? birth : place}
            submitLabel={dialog === "edit" ? "Update chart" : "Open chart"}
            requireConsent={dialog !== "edit"}
            onSubmit={(b) => { const was = dialog; setDialog(null); if (was === "edit") { replaceBirth(b); toast.success("Chart updated"); } else openBirth(b); }} />
        </DialogContent>
      </Dialog>
      <Dialog open={dialog === "open"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="border-gold/50 bg-cream sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl text-plum">Open saved chart</DialogTitle>
            <DialogDescription>{signedIn ? "Your private charts, the Famous Charts, then countries and states. They open in every program." : "Sign in with Google to open your saved charts and the Famous Charts."}</DialogDescription>
          </DialogHeader>
          {!signedIn ? <SignInButton reason="Sign in with Google to open your saved charts and the Famous Charts." /> : charts.length === 0 ? <p className="text-sm text-plum/70">No saved charts yet. Open a chart and choose File › Save chart.</p> : (
            <div className="space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
              <input autoFocus aria-label="Search saved charts" value={cq} onChange={(e) => setCq(e.target.value)} placeholder="Search saved charts by name" className="h-10 w-full rounded-md border border-gold/50 bg-white pl-8 pr-2 text-sm text-plum outline-none focus:border-plum" />
            </div>
            <ul className="max-h-80 divide-y divide-gold/30 overflow-auto rounded-lg border border-gold/40 bg-white">
              {shown.length === 0 && <li className="px-3 py-3 text-sm text-plum/70">No chart matches that name.</li>}
              {shown.map((s) => (
                <li key={s.id} className="flex items-center gap-2 px-3 py-2">
                  <button onClick={() => { setDialog(null); openBirth(s.input); }} className="min-w-0 flex-1 text-left">
                    <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-plum">{s.famous && <Star className="h-3.5 w-3.5 shrink-0 fill-gold text-gold" aria-label="Famous chart" />}{s.nation && <Globe2 className="h-3.5 w-3.5 shrink-0 text-gold" aria-label="Country or state chart" />}{s.input.name || "Unnamed"}</span>
                    <span className="block truncate text-xs text-plum/60">{s.input.date} {s.input.timeUnknown ? "" : s.input.time} · {s.input.place}</span>
                  </button>
                  {!s.famous && !s.nation && <button onClick={() => remove(s.id)} aria-label={`Delete ${s.input.name || "chart"}`} className="rounded p-1.5 text-plum/50 hover:bg-magenta/10 hover:text-magenta"><Trash2 className="h-4 w-4" /></button>}
                </li>
              ))}
            </ul>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );

  const welcome = (intro: string) => (
    <div className="mx-auto grid max-w-5xl gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Pane title="New chart" bodyClass="p-4 bg-white">
        <p className="mb-3 text-[13px] text-[var(--st-ink)]/75">{intro}</p>
        <BirthForm idPrefix="sw-welcome" compact onSubmit={(b) => openBirth(b)} initial={place} submitLabel="Open chart" hideSaved />
      </Pane>
      <div className="grid content-start gap-3">
        <Pane title="Quick start" bodyClass="p-3">
          <button onClick={chartNow} className="flex w-full items-center gap-3 rounded border border-[var(--st-line)] bg-[var(--st-head)]/50 p-3 text-left transition-colors hover:border-[var(--st-accent)]">
            <Clock className="h-6 w-6 text-[var(--st-accent)]" aria-hidden />
            <span><span className="block text-[13.5px] font-bold text-[var(--st-ink)]">Chart for this moment</span><span className="block text-[12px] text-[var(--st-ink)]/65">{place.place}</span></span>
          </button>
        </Pane>
        <Pane title={`My saved charts (${charts.length})`} bodyClass="p-1.5">
          {!signedIn ? <div className="p-2"><p className="mb-2 text-[12.5px] text-[var(--st-ink)]/65">Sign in with Google to see your saved charts and the Famous Charts here.</p><SignInButton compact reason="Sign in with Google to see your saved charts and the Famous Charts." /></div> : charts.length === 0 ? <p className="p-2 text-[12.5px] text-[var(--st-ink)]/65">No saved charts yet. Use File › Save chart after opening one — saved charts open in every program.</p> : (
            <>
            <div className="relative p-1.5">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" aria-hidden />
              <input aria-label="Search saved charts" value={cq} onChange={(e) => setCq(e.target.value)} placeholder="Search saved charts" className="h-9 w-full rounded border border-[var(--st-line)] bg-white pl-8 pr-2 text-[12.5px] text-[var(--st-ink)] outline-none focus:border-[var(--st-accent)]" />
            </div>
            <ul className="max-h-72 overflow-auto">
              {shown.length === 0 && <li className="p-2 text-[12.5px] opacity-70">No chart matches that name.</li>}
              {shown.map((s) => (
                <li key={s.id}>
                  <button onClick={() => openBirth(s.input)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[12.5px] text-[var(--st-ink)] hover:bg-[var(--st-head)]">
                    {s.famous && <Star className="h-3 w-3 shrink-0 fill-gold text-gold" aria-label="Famous chart" />}{s.nation && <Globe2 className="h-3 w-3 shrink-0 text-gold" aria-label="Country or state chart" />}<span className="min-w-0 flex-1 truncate font-semibold">{s.input.name || "Unnamed"}</span>
                    <span className="shrink-0 tabular-nums opacity-65">{s.input.date}</span>
                  </button>
                </li>
              ))}
            </ul>
            </>
          )}
        </Pane>
      </div>
    </div>
  );

  return { birth, charts, place, dialog, setDialog, openBirth, chartNow, doSave, copy, fileMenu, toolbar, dialogs, welcome };
}

/** Simple prose block with a heading for help dialogs and method notes. */
export function HelpDialog({ open, onClose, title, lines }: { open: boolean; onClose: () => void; title: string; lines: string[] }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="border-gold/50 bg-cream sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-plum">{title}</DialogTitle>
          <DialogDescription>A desktop-style workspace, right in the browser. Nothing is uploaded.</DialogDescription>
        </DialogHeader>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-plum/85">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      </DialogContent>
    </Dialog>
  );
}
