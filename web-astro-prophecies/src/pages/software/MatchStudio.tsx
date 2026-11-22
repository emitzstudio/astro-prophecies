import { useMemo, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Heart, ListChecks, ShieldAlert, Columns2, Hourglass, FileText, Printer, Info, UserRound, Link2, ArrowLeftRight, RotateCcw, Sparkles, Save, FolderOpen, Users, Bookmark, Trash2, Wand2, Orbit, LayoutDashboard } from "lucide-react";
import { SoftwareShell, ToolBtn, ToolSep, ToolSelect, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, BTN, BTN_GHOST, NumTile, Tone, MethodNote, Meter, P, H3 } from "@/components/studio/kit";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BirthForm } from "@/components/forms/BirthForm";
import { ChartView, CHART_STYLES, type ChartStyle } from "@/components/charts/ChartView";
import { vedicBodies, chartFor } from "@/components/kundli/Sections";
import { useChartStyle } from "@/lib/useBirth";
import { useHomeCity } from "@/lib/useCity";
import { cityLabel } from "@/data/cities";
import { decodeBirth, encodeBirth, resolveBirthTime, formatDate, type BirthInput } from "@/lib/astro/time";
import { computeChart, DEFAULT_SETTINGS, planet, moonRangeForDay, type ChartData } from "@/lib/astro/engine";
import { SIGNS, NAKSHATRAS, PLANET_NAMES, VEDIC_PLANETS, formatDeg, type PlanetId } from "@/lib/astro/constants";
import { vimshottari, currentDasha, type DashaPeriod } from "@/lib/astro/vedic";
import { ashtakoota, GANA, GANA_NAMES, NADI_NAMES, nadiOf, YONI } from "@/lib/astro/matching";
import { dashakoota, mangal, nadiException, bhakootException, rajjuOf, type Verdict, type MangalReport } from "@/lib/astro/matching-pro";
import { KundliOverview } from "@/components/studio/KundliTab";
import { DEFAULT_PREFS } from "@/components/studio/prefs";
import { cn } from "@/lib/utils";
import { useSavedCharts, type SavedChart } from "@/lib/storage";
import { useVaultList } from "@/hooks/useAccount";
import { matchLinks, overlay, firstSign, HOUSE_THEME, type Link } from "@/lib/astro/match-links";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "milan", label: "Guna Milan", icon: Heart },
  { id: "porutham", label: "Dashakoota", icon: ListChecks },
  { id: "dosha", label: "Doshas", icon: ShieldAlert },
  { id: "links", label: "Beyond Gunas", icon: Orbit },
  { id: "charts", label: "Both Charts", icon: Columns2 },
  { id: "kundli", label: "Kundlis", icon: LayoutDashboard },
  { id: "dasha", label: "Planets & Dasha", icon: Hourglass },
  { id: "report", label: "Report", icon: FileText },
  { id: "shortlist", label: "Shortlist", icon: Users },
] as const;
type TabId = (typeof TABS)[number]["id"];
type Who = "a" | "b";

interface Person { b: BirthInput; c: ChartData; mo: ReturnType<typeof planet>; nakUncertain: boolean; mangal: MangalReport; facts: { sign: number; nakshatra: number; pada: number } }

function personOf(b: BirthInput): Person | null {
  try {
    const r = resolveBirthTime(b);
    const c = computeChart(r.utc, b.lat, b.lon, DEFAULT_SETTINGS, !b.timeUnknown);
    const mo = planet(c, "Mo");
    const range = b.timeUnknown ? moonRangeForDay(r.utc, "lahiri") : null;
    const nakUncertain = range ? Math.floor(range.start / (360 / 27)) !== Math.floor(range.end / (360 / 27)) : false;
    return { b, c, mo, nakUncertain, mangal: mangal(c), facts: { sign: mo.sign, nakshatra: mo.nakshatra, pada: mo.pada } };
  } catch (e) {
    console.error("Match chart failed", e);
    return null;
  }
}

const band = (t: number) => (t >= 25 ? { label: "Good match in tradition", tone: "good" as const } : t >= 18 ? { label: "Acceptable in tradition", tone: "mixed" as const } : { label: "Low in tradition", tone: "bad" as const });
const VTONE: Record<Verdict, "good" | "bad" | "mixed" | "neutral"> = { good: "good", average: "mixed", bad: "bad", unscored: "neutral" };
const VLABEL: Record<Verdict, string> = { good: "Agrees", average: "Middling", bad: "Does not agree", unscored: "Not scored" };
const nm = (p: Person, i: number) => p.b.name || (i === 0 ? "Person A" : "Person B");
const moonOf = (p: Person) => ({ sign: p.mo.sign, deg: p.mo.deg, nakshatra: p.mo.nakshatra });

interface SavedMatch { id: string; a: BirthInput; b: BirthInput; total: number; savedAt: string }
const MATCH_REASON = "Sign in with Google to save this match. Saved matches are private to your account.";
const sameBirth = (x: BirthInput, y: BirthInput) => x.date === y.date && x.time === y.time && x.name === y.name && x.place === y.place;

// Two fictional people so a first-time visitor can see every tab at once.
const SAMPLE: [BirthInput, BirthInput] = [
  { name: "Rohan (sample)", date: "1994-08-17", time: "06:40", timeUnknown: false, place: "Pune, India", lat: 18.5204, lon: 73.8567, tz: "Asia/Kolkata", tzMode: "zone" },
  { name: "Asha (sample)", date: "1996-02-03", time: "21:15", timeUnknown: false, place: "Jaipur, India", lat: 26.9124, lon: 75.7873, tz: "Asia/Kolkata", tzMode: "zone" },
];

export default function MatchStudio() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const { tab, go } = useShellTab<TabId>(TABS, "milan");
  const [style, setStyle] = useChartStyle("match", "north");
  const [home] = useHomeCity();
  const [edit, setEdit] = useState<Who | null>(null);
  const [help, setHelp] = useState(false);
  const [openSaved, setOpenSaved] = useState(false);
  const [matches, setMatches, vaultStatus] = useVaultList<SavedMatch>("match.saved", MATCH_REASON);
  const { save: saveChart } = useSavedCharts();
  const place = { place: cityLabel(home), lat: home.lat, lon: home.lon, tz: home.tz };

  const ra = params.get("a"), rb = params.get("b");
  const a = useMemo(() => (ra ? decodeBirth(ra) : null), [ra]);
  const b = useMemo(() => (rb ? decodeBirth(rb) : null), [rb]);
  const A = useMemo(() => (a ? personOf(a) : null), [a]);
  const B = useMemo(() => (b ? personOf(b) : null), [b]);

  const setPair = (x: BirthInput | null, y: BirthInput | null, t: TabId = tab) => {
    const q = new URLSearchParams();
    if (x) q.set("a", encodeBirth(x));
    if (y) q.set("b", encodeBirth(y));
    q.set("tab", t);
    nav(`/software/matching?${q.toString()}`);
  };
  const setWho = (w: Who, x: BirthInput) => (w === "a" ? setPair(x, b) : setPair(a, x));
  const swap = () => { setPair(b, a); toast.success("Sides swapped"); };
  const copy = () => { void navigator.clipboard?.writeText(window.location.href); toast.success("Link copied — it contains both sets of birth details"); };

  const ready = A && B;
  const total = ready ? ashtakoota(moonOf(A), moonOf(B)).total : null;
  const isSaved = !!(a && b && matches.some((m) => sameBirth(m.a, a) && sameBirth(m.b, b)));
  const saveMatch = () => {
    if (!a || !b || total === null) return;
    setMatches((list) => {
      if (list.some((m) => sameBirth(m.a, a) && sameBirth(m.b, b))) { toast("This match is already saved"); return list; }
      toast.success("Match saved to your account");
      return [{ id: crypto.randomUUID(), a, b, total, savedAt: new Date().toISOString() }, ...list].slice(0, 200);
    });
  };
  const saveBoth = () => { if (a) saveChart(a); if (b) saveChart(b); };
  const sample = () => { setPair(SAMPLE[0], SAMPLE[1], "milan"); toast("Showing two fictional sample people"); };
  let content: ReactNode;
  if (tab === "shortlist" && (A || B)) content = <ShortlistTab base={(A ?? B)!} baseWho={A ? "a" : "b"} onOpen={(x, y) => setPair(x, y, "milan")} />;
  else if (!ready) content = <Welcome a={a} b={b} place={place} onSet={setWho} onClear={(w) => (w === "a" ? setPair(null, b) : setPair(a, null))} onSample={sample} onOpenSaved={() => setOpenSaved(true)} savedCount={matches.length} />;
  else if (tab === "milan") content = <MilanTab A={A} B={B} />;
  else if (tab === "porutham") content = <PoruthamTab A={A} B={B} />;
  else if (tab === "dosha") content = <DoshaTab A={A} B={B} />;
  else if (tab === "links") content = <LinksTab A={A} B={B} />;
  else if (tab === "charts") content = <ChartsTab A={A} B={B} style={style} />;
  else if (tab === "kundli") content = <KundliPairTab A={A} B={B} style={style} />;
  else if (tab === "dasha") content = <DashaTab A={A} B={B} />;
  else content = <ReportTab A={A} B={B} />;

  const menus: ShellMenu[] = [
    { label: "File", items: [
      { label: "Edit Person A…", icon: UserRound, onSelect: () => setEdit("a") },
      { label: "Edit Person B…", icon: UserRound, onSelect: () => setEdit("b") },
      { label: "Swap sides", icon: ArrowLeftRight, disabled: !a || !b, onSelect: swap },
      "sep",
      { label: isSaved ? "Match saved" : "Save match", icon: Save, disabled: !ready || isSaved, onSelect: saveMatch },
      { label: "Open saved match…", icon: FolderOpen, onSelect: () => setOpenSaved(true) },
      { label: "Save both people to My charts", icon: Bookmark, disabled: !a && !b, onSelect: saveBoth },
      { label: "Find matches in My charts", icon: Users, disabled: !a && !b, onSelect: () => go("shortlist") },
      "sep",
      { label: "Copy match link", icon: Link2, disabled: !ready, onSelect: copy },
      { label: "Print report", icon: Printer, disabled: !ready, onSelect: () => { go("report"); window.setTimeout(() => window.print(), 150); } },
      { label: "New match", icon: RotateCcw, onSelect: () => setPair(null, null, "milan") },
      { label: "Try a sample pair", icon: Wand2, onSelect: sample },
      "sep",
      { label: "Close software", onSelect: () => nav("/software") },
    ] },
    { label: "Match", items: TABS.map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Help", items: [{ label: "How to use Match Making Studio", icon: Info, onSelect: () => setHelp(true) }, { label: "How Guna Milan works", onSelect: () => nav("/learn/matching") }, "sep", { label: "All software", onSelect: () => nav("/software") }] },
  ];

  return (
    <SoftwareShell app="Match Making Studio" docTitle={ready ? `${nm(A, 0)} & ${nm(B, 1)}` : undefined} vars={APP_THEMES.matching} menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      mark={<span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--st-title-ink)]/15"><Heart className="h-3.5 w-3.5 fill-[var(--st-title-ink)] text-[var(--st-title-ink)]" aria-hidden /></span>}
      toolbar={<>
        <ToolBtn icon={UserRound} label="Person A" onClick={() => setEdit("a")} />
        <ToolBtn icon={UserRound} label="Person B" onClick={() => setEdit("b")} />
        <ToolBtn icon={ArrowLeftRight} label="Swap" onClick={swap} disabled={!a || !b} />
        <ToolSep />
        <ToolBtn icon={Save} label={isSaved ? "Saved" : "Save"} onClick={saveMatch} disabled={!ready || isSaved} active={isSaved} />
        <ToolBtn icon={FolderOpen} label="Open" onClick={() => setOpenSaved(true)} />
        <ToolBtn icon={Users} label="Shortlist" onClick={() => go("shortlist")} disabled={!a && !b} />
        <ToolSep />
        <ToolBtn icon={Printer} label="Print" onClick={() => { go("report"); window.setTimeout(() => window.print(), 150); }} disabled={!ready} />
        <ToolSep />
        <ToolSelect<ChartStyle> label="Chart style" value={style} onChange={(v) => { setStyle(v); if (ready) go("charts"); }} options={CHART_STYLES.filter((s) => s.id !== "wheel")} />
      </>}
      status={ready ? <><span>{total} of 36 gunas</span><span>· Lahiri · whole-sign</span><span className="hidden sm:inline">· Moon-based comparison</span></> : <span>{a || b ? "One more person needed" : "Enter two people to compare"}</span>}
      disclaimer={disclaim("Match making is a cultural tradition offered for reflection. Never use a score to pressure, shame or reject anyone.")}
      dialogs={<>
        <Dialog open={edit !== null} onOpenChange={(o) => !o && setEdit(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto border-gold/50 bg-cream sm:max-w-xl">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl text-plum">{edit === "a" ? "Person A" : "Person B"}</DialogTitle>
              <DialogDescription>{edit === "a" ? "Traditionally the groom's side." : "Traditionally the bride's side."} Everything recalculates in place.</DialogDescription>
            </DialogHeader>
            {edit && <BirthForm key={edit} idPrefix={`mm-${edit}`} compact initial={(edit === "a" ? a : b) ?? place} submitLabel="Use these details"
              onSubmit={(x) => { const w = edit; setEdit(null); setWho(w, x); }} />}
          </DialogContent>
        </Dialog>
        <Dialog open={openSaved} onOpenChange={setOpenSaved}>
          <DialogContent className="max-h-[85vh] overflow-y-auto border-gold/50 bg-cream sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl text-plum">Saved matches</DialogTitle>
              <DialogDescription>Private to your account. Open one to recalculate every tab.</DialogDescription>
            </DialogHeader>
            {vaultStatus === "signed-out" ? (
              <div className="rounded-lg border border-gold/50 p-4 text-center text-sm text-plum/80">
                <p>Sign in with Google to save matches and open them on any device.</p>
                <button className="btn-saffron mt-3" onClick={() => setMatches((l) => l)}>Sign in</button>
              </div>
            ) : vaultStatus === "loading" ? <p className="text-sm text-plum/70">Opening your account…</p> : matches.length === 0 ? (
              <p className="rounded-lg border border-gold/50 p-4 text-center text-sm text-plum/75">No saved matches yet. Compare two people and press Save.</p>
            ) : (
              <ul className="divide-y divide-gold/30 rounded-lg border border-gold/50 bg-white">
                {matches.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 px-3 py-2.5">
                    <button className="min-w-0 flex-1 text-left" onClick={() => { setOpenSaved(false); setPair(m.a, m.b, "milan"); }}>
                      <span className="block truncate font-semibold text-plum">{m.a.name || "Person A"} &amp; {m.b.name || "Person B"}</span>
                      <span className="text-xs text-plum/65">{m.total} of 36 gunas · saved {formatDate(new Date(m.savedAt))}</span>
                    </button>
                    <button aria-label={`Delete ${m.a.name} and ${m.b.name}`} className="rounded p-1.5 text-plum/55 hover:bg-magenta/10 hover:text-magenta" onClick={() => { setMatches((l) => l.filter((x) => x.id !== m.id)); toast("Match removed"); }}><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </DialogContent>
        </Dialog>
        <HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Match Making Studio" lines={[
          "Enter two people, or pick saved charts. Person A is traditionally the groom's side, Person B the bride's.",
          "Guna Milan: the North Indian 36-point Ashtakoota with every koota explained.",
          "Dashakoota: the South Indian ten poruthams, including Rajju and Vedha.",
          "Doshas: Mangal dosha from Lagna, Moon and Venus with commonly cited cancellations, plus Nadi and Bhakoot exceptions.",
          "Beyond Gunas: chart-to-chart links (7th house, Venus and Mars, Jupiter and Saturn on the Moon) and where each person's planets fall in the other's chart.",
          "Both Charts and Planets & Dasha put the two charts side by side; Report prints a one-page summary.",
          "Save keeps the pair in your account; Open brings it back. Shortlist ranks everyone in My charts against one person.",
        ]} />
      </>}>
      {content}
    </SoftwareShell>
  );
}

/* ───────── Welcome: two people ───────── */

function Welcome({ a, b, place, onSet, onClear, onSample, onOpenSaved, savedCount }: { a: BirthInput | null; b: BirthInput | null; place: Partial<BirthInput>; onSet: (w: Who, x: BirthInput) => void; onClear: (w: Who) => void; onSample: () => void; onOpenSaved: () => void; savedCount: number }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-3 p-3 lg:grid-cols-2">
      <div className="flex flex-wrap items-center gap-2 rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-3 py-2 lg:col-span-2">
        <p className="mr-auto text-[12.5px] text-[var(--st-ink)]/80">Enter two people below, pick from My charts inside each form, or start from somewhere quicker:</p>
        <button onClick={onSample} className={BTN_GHOST}><Wand2 className="h-3.5 w-3.5" /> Try a sample pair</button>
        <button onClick={onOpenSaved} className={BTN_GHOST}><FolderOpen className="h-3.5 w-3.5" /> Open saved match{savedCount ? ` (${savedCount})` : ""}</button>
      </div>
      {(["a", "b"] as const).map((w) => {
        const val = w === "a" ? a : b;
        return (
          <Pane key={w} title={w === "a" ? "Person A · groom's side" : "Person B · bride's side"} bodyClass="p-4 bg-white">
            {val ? (
              <div className="space-y-3">
                <p className="text-[13.5px] text-[var(--st-ink)]"><strong>{val.name || "Unnamed"}</strong><br /><span className="opacity-75">{val.date} · {val.timeUnknown ? "time unknown" : val.time} · {val.place}</span></p>
                <button onClick={() => onClear(w)} className="text-[12.5px] font-semibold text-[var(--st-accent)] hover:underline">Change person</button>
                <p className="text-[12px] text-[var(--st-ink)]/65">Now add the other person, or open <strong>Shortlist</strong> to rank everyone in My charts against {val.name || "this person"}.</p>
              </div>
            ) : (
              <BirthForm idPrefix={`mm-w-${w}`} compact initial={place} submitLabel="Use these details" onSubmit={(x) => onSet(w, x)} requireConsent={w === "a" || !a} />
            )}
          </Pane>
        );
      })}
      <MethodNote className="lg:col-span-2">Both charts are calculated in your browser with Lahiri ayanamsa. Gunas compare the two Moons, so a birth time matters most when the Moon changes nakshatra that day.</MethodNote>
    </div>
  );
}

/* ───────── Guna Milan ───────── */

const KOOTA_MEANING: Record<string, string> = {
  Varna: "Spiritual temperament and ego",
  Vashya: "Mutual attraction and influence",
  Tara: "Birth-star luck and well-being",
  Yoni: "Instinctive and physical nature",
  "Graha Maitri": "Friendship of the Moon-sign lords — the mind",
  Gana: "Temperament: Deva, Manushya or Rakshasa",
  Bhakoot: "Moon-sign relationship — family welfare",
  Nadi: "Constitution and progeny; the heaviest koota",
};

function MilanTab({ A, B }: { A: Person; B: Person }) {
  const res = ashtakoota(moonOf(A), moonOf(B));
  const bd = band(res.total);
  const pct = res.total / 36;
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
      <div className="space-y-3">
        <Pane title="Score" bodyClass="p-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <PersonCard p={A} i={0} />
            <div className="relative mx-auto h-36 w-36">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
                <circle cx="60" cy="60" r="52" fill="none" stroke="var(--st-line)" strokeWidth="10" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="var(--st-accent)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${pct * 326.7} 326.7`} className="transition-[stroke-dasharray] duration-700" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Heart className="h-4 w-4 fill-[var(--st-accent)] text-[var(--st-accent)]" aria-hidden />
                <span className="font-display text-[40px] font-semibold leading-none tabular-nums text-[var(--st-ink)]">{res.total}</span>
                <span className="text-[11px] text-[var(--st-ink)]/65">of 36 gunas</span>
              </div>
            </div>
            <PersonCard p={B} i={1} right />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2"><Tone tone={bd.tone}>{bd.label}</Tone><span className="text-[12px] text-[var(--st-ink)]/70">18 is the customary minimum</span></div>
        </Pane>
        <Pane title="Read with care" bodyClass="p-3">
          <P>Gunas are one traditional input out of many. Lasting relationships rest on respect, communication and shared values — please never use a score to pressure, shame or reject anyone.</P>
        </Pane>
        {(A.nakUncertain || B.nakUncertain) && <MethodNote>Birth time unknown for {[A, B].filter((p) => p.nakUncertain).map((p, i) => nm(p, i)).join(" and ")}: the Moon changes nakshatra that day, so the score may differ.</MethodNote>}
      </div>
      <Pane title="Ashtakoota — eight kootas" bodyClass="p-3 space-y-3">
        {res.kootas.map((k) => (
          <div key={k.name} className="rounded border border-[var(--st-line)]/70 p-2.5">
            <Meter label={<>{k.name} <span className="font-normal opacity-65">· {KOOTA_MEANING[k.name]}</span></>} value={k.score} max={k.max} right={`${k.score} / ${k.max}`} />
            <p className="mt-1 text-[11.5px] text-[var(--st-ink)]/70">{k.note}</p>
          </div>
        ))}
        <MethodNote>North Indian scheme counted from the two Moons, with the full five-group Vashya table and the full fourteen-yoni table. Person A is read as the groom's side for Varna, Gana and Bhakoot.</MethodNote>
      </Pane>
    </div>
  );
}

function PersonCard({ p, i, right }: { p: Person; i: number; right?: boolean }) {
  return (
    <div className={cn("min-w-0", right && "text-right")}>
      <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--st-accent)]">{i === 0 ? "Person A" : "Person B"}</p>
      <p className="truncate font-display text-[19px] font-semibold text-[var(--st-ink)]">{nm(p, i)}</p>
      <p className="text-[11.5px] leading-snug text-[var(--st-ink)]/75">Moon {SIGNS[p.mo.sign]}<br />{NAKSHATRAS[p.mo.nakshatra]} · pada {p.mo.pada}</p>
    </div>
  );
}

/* ───────── Dashakoota ───────── */

function PoruthamTab({ A, B }: { A: Person; B: Person }) {
  const d = dashakoota(A.facts, B.facts);
  const rajju = d.items.find((x) => x.name === "Rajju")!;
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <Pane title="Ten poruthams" bodyClass="p-0 overflow-x-auto">
        <DataTable caption="Dashakoota" head={["Porutham", "Result", "Basis"]} rows={d.items.map((x) => [
          <span key="n" className="font-semibold">{x.name}</span>, <Tone key="t" tone={VTONE[x.verdict]}>{VLABEL[x.verdict]}</Tone>, <span key="b" className="whitespace-normal">{x.basis}</span>,
        ])} highlight={(i) => d.items[i].name === "Rajju"} />
      </Pane>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <NumTile label="Agreeing" value={`${d.good}/${d.scored}`} sub="poruthams" tone={d.good >= 6 ? "good" : d.good >= 4 ? "mixed" : "bad"} />
          <NumTile label="Rajju" value={rajju.verdict === "good" ? "Clear" : "Same"} sub={rajju.basis} tone={rajju.verdict === "good" ? "good" : "bad"} />
        </div>
        <Pane title="What each one means" bodyClass="p-3 space-y-2 max-h-[420px] overflow-auto">
          {d.items.map((x) => <div key={x.name}><H3>{x.name}</H3><P>{x.meaning}</P></div>)}
        </Pane>
        <MethodNote>South Indian practice counts from the bride's star (Person B) to the groom's (Person A). Every porutham is scored, using the most widely published rule for each; family traditions differ on details, so the basis is always shown.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Doshas ───────── */

function DoshaTab({ A, B }: { A: Person; B: Person }) {
  const nadi = nadiException(A.facts, B.facts);
  const bh = bhakootException(A.facts, B.facts);
  const both = A.mangal.present && B.mangal.present;
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-2">
      <Pane title="Mangal (Kuja) dosha" className="lg:col-span-2" bodyClass="p-3">
        <div className="grid gap-3 md:grid-cols-2">
          {[A, B].map((p, i) => (
            <div key={i} className="rounded border border-[var(--st-line)] p-3">
              <div className="flex items-center justify-between gap-2"><H3>{nm(p, i)}</H3><Tone tone={!p.mangal.present ? "good" : p.mangal.cancels.length || both ? "mixed" : "bad"}>{!p.mangal.present ? "Not present" : p.mangal.cancels.length || both ? "Present, eased" : "Present"}</Tone></div>
              <DataTable caption="Mars house" className="mt-2" head={["Counted from", "Mars in house", "Dosha"]} rows={p.mangal.from.map((f) => [f.ref, f.house ?? "Birth time needed", f.house === null ? "—" : f.present ? "Yes" : "No"])} />
              {p.mangal.cancels.length > 0 && <ul className="mt-2 list-disc pl-5 text-[12px] text-[var(--st-ink)]/80">{p.mangal.cancels.map((x) => <li key={x}>{x}</li>)}</ul>}
            </div>
          ))}
        </div>
        {both && <p className="mt-3 rounded bg-[#1E8A4C]/10 px-3 py-2 text-[12.5px] font-semibold text-[#1E7A44]">Both people have Mangal dosha — tradition commonly treats this as cancelling out.</p>}
        <MethodNote className="mt-3">Mars in the 1st, 2nd, 4th, 7th, 8th or 12th from Lagna, Moon or Venus. Cancellations shown are the commonly cited ones (both partners, own or exalted sign, Jupiter's aspect); many regional rules exist.</MethodNote>
      </Pane>
      <Pane title="Nadi dosha" bodyClass="p-3 space-y-2">
        <p className="text-[13px] text-[var(--st-ink)]">{NADI_NAMES[nadiOf(A.facts.nakshatra)]} / {NADI_NAMES[nadiOf(B.facts.nakshatra)]}</p>
        <Tone tone={!nadi.same ? "good" : nadi.exceptions.length ? "mixed" : "bad"}>{!nadi.same ? "No Nadi dosha" : nadi.exceptions.length ? "Same Nadi, exception applies" : "Same Nadi"}</Tone>
        {nadi.exceptions.map((x) => <p key={x} className="text-[12px] text-[var(--st-ink)]/80">• {x}</p>)}
        <MethodNote>Exceptions are the commonly cited ones; traditions disagree on how far they cancel the dosha.</MethodNote>
      </Pane>
      <Pane title="Bhakoot dosha" bodyClass="p-3 space-y-2">
        <p className="text-[13px] text-[var(--st-ink)]">Moon signs {bh.distance[0]}/{bh.distance[1]} apart · {SIGNS[A.facts.sign]} and {SIGNS[B.facts.sign]}</p>
        <Tone tone={!bh.bad ? "good" : bh.exceptions.length ? "mixed" : "bad"}>{!bh.bad ? "No Bhakoot dosha" : bh.exceptions.length ? "Present, exception applies" : "Present"}</Tone>
        {bh.exceptions.map((x) => <p key={x} className="text-[12px] text-[var(--st-ink)]/80">• {x}</p>)}
        <MethodNote>Dosha when the Moons are 2/12, 5/9 or 6/8 apart. Shared or friendly sign lords are the most common exception.</MethodNote>
      </Pane>
      <Pane title="Free remedies first" className="lg:col-span-2" bodyClass="p-3">
        <P>Honest conversation about expectations, money and family; time together before deciding; and, if you follow tradition, prayer or mantra japa together. No purchase is ever required — and no dosha is a reason to reject anyone.</P>
      </Pane>
    </div>
  );
}

/* ───────── Charts side by side ───────── */

/** The full Kundli block for one person at a time, switched with a two-way toggle. */
function KundliPairTab({ A, B, style }: { A: Person; B: Person; style: ChartStyle }) {
  const [who, setWho] = useState<0 | 1>(0);
  const p = who === 0 ? A : B;
  const resolved = useMemo(() => resolveBirthTime(p.b), [p.b]);
  return (
    <div className="space-y-2 p-2">
      <div role="radiogroup" aria-label="Whose Kundli" className="inline-flex rounded-md border border-[var(--st-line)] bg-[var(--st-pane)] p-0.5 text-[12px] font-semibold">
        {[A, B].map((x, i) => (
          <button key={i} type="button" role="radio" aria-checked={who === i} onClick={() => setWho(i as 0 | 1)}
            className={cn("rounded px-3 py-1 transition-colors", who === i ? "bg-[var(--st-accent)] text-white" : "text-[var(--st-ink)] hover:bg-[var(--st-head)]")}>
            {nm(x, i)} · {i === 0 ? "Person A" : "Person B"}
          </button>
        ))}
      </div>
      <KundliOverview key={who} c={p.c} birth={p.b} resolved={resolved} tz={p.b.tz} prefs={{ ...DEFAULT_PREFS, style }} />
    </div>
  );
}

function ChartsTab({ A, B, style }: { A: Person; B: Person; style: ChartStyle }) {
  return (
    <div className="grid gap-3 p-3 md:grid-cols-2">
      {[A, B].map((p, i) => {
        const d9 = chartFor(p.c, "D9");
        const first = p.c.timeKnown ? "Lagna" : "Chandra Lagna";
        return (
          <Pane key={i} wid={`person-${i}`} title={`${nm(p, i)} · ${i === 0 ? "Person A" : "Person B"}`} bodyClass="p-3">
            <div className="grid grid-cols-2 gap-2">
              <figure><ChartView style={style} bodies={vedicBodies(p.c)} ascSign={p.c.timeKnown ? Math.floor(p.c.ascendant / 30) : p.mo.sign} ascLon={p.c.timeKnown ? p.c.ascendant : null} firstLabel={first} centerTitle="D1" compact ask="D1" /><figcaption className="mt-1 text-center text-[11px] text-[var(--st-ink)]/65">Rasi</figcaption></figure>
              <figure><ChartView style={style} bodies={d9.bodies} ascSign={d9.ascSign} ascLon={null} firstLabel={first} centerTitle="D9" compact ask="D9" /><figcaption className="mt-1 text-center text-[11px] text-[var(--st-ink)]/65">Navamsa</figcaption></figure>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] text-[var(--st-ink)]">
              <dt className="opacity-65">Lagna</dt><dd>{p.c.timeKnown ? SIGNS[Math.floor(p.c.ascendant / 30)] : "Birth time needed"}</dd>
              <dt className="opacity-65">Moon</dt><dd>{SIGNS[p.mo.sign]} · {NAKSHATRAS[p.mo.nakshatra]} {p.mo.pada}</dd>
              <dt className="opacity-65">Gana · Yoni</dt><dd>{GANA_NAMES[GANA[p.mo.nakshatra]]} · {YONI[p.mo.nakshatra]}</dd>
              <dt className="opacity-65">Nadi · Rajju</dt><dd>{NADI_NAMES[nadiOf(p.mo.nakshatra)]} · {rajjuOf(p.mo.nakshatra).name}</dd>
            </dl>
          </Pane>
        );
      })}
      <p className="text-[11.5px] text-[var(--st-ink)]/60 md:col-span-2">Click any sign to rotate a chart; double-click to ask the AI about it.</p>
    </div>
  );
}

/* ───────── Planets & dasha ───────── */

function DashaTab({ A, B }: { A: Person; B: Person }) {
  const now = useMemo(() => new Date(), []);
  const runs = useMemo(() => [A, B].map((p) => { const v = vimshottari(p.c); return { v, cur: currentDasha(v.periods, now) }; }), [A, B, now]);
  // People alive today: the next 25 years. Historical charts (born over 120 years ago): their shared lifetime,
  // from the later birth, so the periods that actually ran are shown instead of an empty bar.
  const YEAR = 365.25 * 86400000;
  const live = runs.every((r) => r.cur.md);
  const birthMs = [A, B].map((p) => p.c.date.getTime());
  const start = live ? now : new Date(Math.max(...birthMs));
  const end = new Date(start.getTime() + (live ? 25 : 80) * YEAR);
  const span = end.getTime() - start.getTime();
  const tz = (p: Person) => (p.b.tzMode === "zone" ? p.b.tz : undefined);
  const row = (id: PlanetId) => {
    const pa = planet(A.c, id), pb = planet(B.c, id);
    return [PLANET_NAMES[id], `${SIGNS[pa.sign]} ${formatDeg(pa.deg)}`, NAKSHATRAS[pa.nakshatra], `${SIGNS[pb.sign]} ${formatDeg(pb.deg)}`, NAKSHATRAS[pb.nakshatra], pa.sign === pb.sign ? "Same sign" : ""];
  };
  return (
    <div className="grid gap-3 p-3">
      <Pane title="Running Vimshottari periods" bodyClass="p-3 space-y-4">
        {[A, B].map((p, i) => {
          const { v, cur } = runs[i];
          const segs = v.periods.filter((x: DashaPeriod) => x.end > start && x.start < end);
          return (
            <div key={i}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <H3>{nm(p, i)}</H3>
                <span className="text-[12px] text-[var(--st-ink)]/75">{cur.md ? `Now: ${PLANET_NAMES[cur.md.lord]} / ${cur.ad ? PLANET_NAMES[cur.ad.lord] : "—"} until ${formatDate((cur.ad ?? cur.md).end, tz(p))}` : `Born ${formatDate(p.c.date, tz(p))} · the 120-year cycle has ended, so the lifetime periods are shown`}</span>
              </div>
              <div className="mt-1.5 flex h-8 overflow-hidden rounded border border-[var(--st-line)]" role="img" aria-label={`Mahadashas of ${nm(p, i)} over the next 25 years`}>
                {segs.map((x, j) => {
                  const s = Math.max(x.start.getTime(), start.getTime()), e = Math.min(x.end.getTime(), end.getTime());
                  return <div key={j} title={`${PLANET_NAMES[x.lord]} ${formatDate(x.start)} – ${formatDate(x.end)}`} style={{ width: `${((e - s) / span) * 100}%` }}
                    className={cn("flex items-center justify-center truncate border-r border-white/70 text-[11px] font-bold last:border-0", j % 2 ? "bg-[var(--st-accent)]/20 text-[var(--st-ink)]" : "bg-[var(--st-accent)] text-white")}>{x.lord}</div>;
                })}
              </div>
            </div>
          );
        })}
        <div className="flex justify-between text-[11px] text-[var(--st-ink)]/60">{live ? <><span>Now</span><span>+25 years</span></> : <><span>{formatDate(start)}</span><span>{formatDate(end)}</span></>}</div>
        <MethodNote>{live ? "Mahadashas over the next 25 years for both people, so you can see when major chapters overlap." : "At least one person was born over 120 years ago, so their Vimshottari cycle has finished. The bars show 80 years from the later birth, when both lives overlapped."} Dates depend on accurate birth times; with an unknown time the Moon at noon is used.</MethodNote>
      </Pane>
      <Pane title="Planet comparison" bodyClass="p-0 overflow-x-auto">
        <DataTable caption="Planets of both people" head={["Planet", `${nm(A, 0)} sign`, "Nakshatra", `${nm(B, 1)} sign`, "Nakshatra", ""]} rows={VEDIC_PLANETS.map(row)} highlight={(i) => ["Mo", "Ve", "Ma"].includes(VEDIC_PLANETS[i])} />
      </Pane>
    </div>
  );
}

/* ───────── Report ───────── */

function ReportTab({ A, B }: { A: Person; B: Person }) {
  const res = ashtakoota(moonOf(A), moonOf(B));
  const links = matchLinks(A.c, B.c, [nm(A, 0), nm(B, 1)]);
  const d = dashakoota(A.facts, B.facts);
  const nadi = nadiException(A.facts, B.facts), bh = bhakootException(A.facts, B.facts);
  const bd = band(res.total);
  const ml = (p: Person) => (!p.mangal.present ? "not present" : p.mangal.cancels.length || (A.mangal.present && B.mangal.present) ? "present, with cancellation" : "present");
  return (
    <div className="mx-auto max-w-3xl p-3">
      <article className="rounded border border-[var(--st-line)] bg-white p-6 text-[var(--st-ink)] shadow-sm print:border-0 print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b border-[var(--st-line)] pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--st-accent)]">Match report</p>
            <h2 className="font-display text-[26px] font-semibold">{nm(A, 0)} &amp; {nm(B, 1)}</h2>
            <p className="text-[12px] opacity-70">Prepared {formatDate(new Date())} · Astro Prophecies</p>
          </div>
          <div className="text-right"><span className="font-display text-[44px] font-semibold leading-none text-[var(--st-accent)]">{res.total}</span><span className="block text-[11px] opacity-70">of 36 gunas</span></div>
        </header>
        <section className="mt-4 grid grid-cols-2 gap-4 text-[12.5px]">
          {[A, B].map((p, i) => (
            <div key={i}><H3>{i === 0 ? "Person A" : "Person B"}: {nm(p, i)}</H3><p className="opacity-80">{p.b.date} · {p.b.timeUnknown ? "time unknown" : p.b.time} · {p.b.place}</p><p>Moon {SIGNS[p.mo.sign]}, {NAKSHATRAS[p.mo.nakshatra]} pada {p.mo.pada}</p><p>Mangal dosha: {ml(p)}</p></div>
          ))}
        </section>
        <section className="mt-4">
          <H3>Ashtakoota</H3>
          <DataTable caption="Kootas" className="mt-1" head={["Koota", "Score", "Basis"]} rows={res.kootas.map((k) => [k.name, `${k.score} / ${k.max}`, k.note])} />
          <p className="mt-1 text-[12.5px]"><strong>{bd.label}.</strong> 18 is the customary minimum.</p>
        </section>
        <section className="mt-4">
          <H3>Dashakoota — {d.good} of {d.scored} agree</H3>
          <p className="mt-1 text-[12.5px]">{d.items.map((x) => `${x.name}: ${VLABEL[x.verdict].toLowerCase()}`).join(" · ")}</p>
        </section>
        <section className="mt-4 text-[12.5px]">
          <H3>Doshas</H3>
          <p>Nadi: {!nadi.same ? "none" : nadi.exceptions.length ? `same Nadi, exception — ${nadi.exceptions[0].toLowerCase()}` : "same Nadi"}. Bhakoot: {!bh.bad ? "none" : bh.exceptions.length ? `present, exception — ${bh.exceptions[0].toLowerCase()}` : "present"}.</p>
        </section>
        <section className="mt-4 text-[12.5px]">
          <H3>Beyond the gunas</H3>
          {links.length ? <ul className="mt-1 list-disc space-y-0.5 pl-5">{links.map((l, i) => <li key={i}><strong>{l.title}.</strong> {l.detail}</li>)}</ul> : <p className="opacity-75">No strong classical chart-to-chart links stand out.</p>}
        </section>
        <footer className="mt-5 border-t border-[var(--st-line)] pt-3 text-[11px] leading-snug opacity-75">
          <Sparkles className="mr-1 inline h-3 w-3" aria-hidden />Calculated with Lahiri ayanamsa. Match making is a cultural tradition offered for reflection, not a prediction or advice. Never use any score to pressure, shame or reject anyone.
        </footer>
      </article>
    </div>
  );
}

/* ───────── Beyond the gunas ───────── */

const LTONE: Record<Link["tone"], "good" | "mixed" | "neutral"> = { good: "good", mixed: "mixed", neutral: "neutral" };

function LinksTab({ A, B }: { A: Person; B: Person }) {
  const names: [string, string] = [nm(A, 0), nm(B, 1)];
  const links = useMemo(() => matchLinks(A.c, B.c, names), [A, B]); // eslint-disable-line react-hooks/exhaustive-deps
  const grids = [{ X: A, Y: B, i: 0 }, { X: B, Y: A, i: 1 }];
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <Pane title="Chart-to-chart links" bodyClass="p-3 space-y-2">
        {links.length ? links.map((l, i) => (
          <div key={i} className="rounded border border-[var(--st-line)]/70 p-2.5">
            <div className="flex items-center justify-between gap-2"><H3>{l.title}</H3><Tone tone={LTONE[l.tone]}>{l.tone === "good" ? "Supportive" : l.tone === "mixed" ? "Needs care" : "Note"}</Tone></div>
            <P className="mt-1">{l.detail}</P>
          </div>
        )) : <P>No strong classical links stand out between these two charts. That is common and says nothing bad on its own.</P>}
        <MethodNote>These are classical sign-level contacts, shown as plain facts. They add colour to the gunas; they are not a score.</MethodNote>
      </Pane>
      <div className="space-y-3">
        {grids.map(({ X, Y, i }) => (
          <Pane key={i} title={`${names[1 - i]}'s planets in ${names[i]}'s houses`} bodyClass="p-0 overflow-x-auto">
            <DataTable caption={`Overlay on ${names[i]}`} head={["Planet", "Sign", "House", "Area of life"]}
              rows={overlay(X.c, Y.c).map((o) => [PLANET_NAMES[o.id], SIGNS[o.sign], o.house, HOUSE_THEME[o.house]])}
              highlight={(r) => [1, 5, 7].includes(overlay(X.c, Y.c)[r].house)} />
            <p className="px-3 py-1.5 text-[11px] text-[var(--st-ink)]/60">Houses counted from {names[i]}'s {X.c.timeKnown ? `Lagna (${SIGNS[firstSign(X.c)]})` : `Moon sign (${SIGNS[firstSign(X.c)]}), as the birth time is unknown`}. Highlighted rows touch the self, romance or partnership houses.</p>
          </Pane>
        ))}
      </div>
    </div>
  );
}

/* ───────── Shortlist: one person against My charts ───────── */

function ShortlistTab({ base, baseWho, onOpen }: { base: Person; baseWho: Who; onOpen: (a: BirthInput, b: BirthInput) => void }) {
  const { own, famous, signedIn, status, save } = useSavedCharts();
  const [side, setSide] = useState<Who>(baseWho === "a" ? "b" : "a");
  const [withFamous, setWithFamous] = useState(false);
  const pool: SavedChart[] = useMemo(() => [...own, ...(withFamous ? famous : [])].filter((c) => !sameBirth(c.input, base.b)), [own, famous, withFamous, base]);
  const rows = useMemo(() => pool.map((c) => {
    const p = personOf(c.input);
    if (!p) return null;
    const [g, br] = side === "b" ? [base, p] : [p, base];
    const res = ashtakoota(moonOf(g), moonOf(br));
    const d = dashakoota(g.facts, br.facts);
    const rajju = d.items.find((x) => x.name === "Rajju")!.verdict === "good";
    const nadi = nadiException(g.facts, br.facts);
    return { c, p, total: res.total, poru: d.good, rajju, nadi: !nadi.same || nadi.exceptions.length > 0, mangal: p.mangal.present === base.mangal.present };
  }).filter(<T,>(x: T | null): x is T => x !== null).sort((x, y) => y.total - x.total || y.poru - x.poru), [pool, base, side]);

  if (!signedIn) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <Pane title="Shortlist" bodyClass="p-5 text-center">
          <Users className="mx-auto h-8 w-8 text-[var(--st-accent)]" aria-hidden />
          <P className="mt-2">{status === "loading" ? "Opening your account…" : "Sign in with Google to rank the people in My charts against this person. Your charts stay private to your account."}</P>
          {status !== "loading" && <button className={cn(BTN, "mt-3")} onClick={() => save(base.b)}>Sign in and save {nm(base, 0)}</button>}
        </Pane>
      </div>
    );
  }
  return (
    <div className="grid gap-3 p-3">
      <Pane title={`Shortlist for ${base.b.name || "this person"}`} bodyClass="p-3">
        <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-[var(--st-ink)]">
          <span>Rank My charts as</span>
          <div className="inline-flex overflow-hidden rounded border border-[var(--st-line)]" role="group" aria-label="Role of the other person">
            {(["a", "b"] as const).map((w) => (
              <button key={w} onClick={() => setSide(w)} aria-pressed={side === w} className={cn("px-2.5 py-1 font-semibold", side === w ? "bg-[var(--st-accent)] text-white" : "bg-[var(--st-pane)]")}>{w === "a" ? "Person A (groom's side)" : "Person B (bride's side)"}</button>
            ))}
          </div>
          <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={withFamous} onChange={(e) => setWithFamous(e.target.checked)} className="accent-[var(--st-accent)]" /> Include Famous Charts</label>
          <span className="ml-auto opacity-65">{rows.length} compared</span>
        </div>
      </Pane>
      {rows.length === 0 ? (
        <Pane title="Nobody to compare yet" bodyClass="p-5"><P>Save a few charts to My charts (any Kundli has a Save button, or use File → Save both people), then come back here.</P></Pane>
      ) : (
        <Pane title="Ranked by gunas, then poruthams" bodyClass="p-0 overflow-x-auto">
          <DataTable caption="Shortlist" head={["#", "Name", "Moon", "Gunas", "Poruthams", "Rajju", "Nadi", "Mangal", ""]}
            rows={rows.map((r, i) => [
              i + 1,
              <span key="n" className="font-semibold">{r.c.input.name || "Unnamed"}{r.c.famous && <span className="ml-1 text-[10.5px] font-normal opacity-60">famous</span>}</span>,
              `${SIGNS[r.p.mo.sign]} · ${NAKSHATRAS[r.p.mo.nakshatra]}`,
              <Tone key="g" tone={band(r.total).tone}>{r.total} / 36</Tone>,
              `${r.poru} / 10`,
              r.rajju ? "Clear" : "Same",
              r.nadi ? "Clear" : "Same",
              r.mangal ? "Balanced" : "Differs",
              <button key="o" className={BTN_GHOST} onClick={() => (side === "b" ? onOpen(base.b, r.c.input) : onOpen(r.c.input, base.b))}>Open</button>,
            ])} />
        </Pane>
      )}
      <MethodNote>Every chart is calculated in your browser. A ranking is a starting point for conversation, never a verdict on a person.</MethodNote>
    </div>
  );
}
