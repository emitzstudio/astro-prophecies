import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Hash, Grid3x3, Building2, PenLine, Smartphone, CalendarRange, HeartHandshake, BookOpen, Sparkle, FilePlus2, FolderOpen, Link2, Printer, X, Hourglass, Check } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SoftwareShell, ToolBtn, ToolSep, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, FIELD, BTN, BTN_GHOST, Field, NumTile, Tone, MethodNote, Meter, P, H3 } from "@/components/studio/kit";
import { SavedChartSelect } from "@/components/forms/SavedChartSelect";
import { useLocalState } from "@/lib/storage";
import { NUMBER_THEMES } from "@/lib/astro/numerology";
import {
  coreNumbers, CORE_INFO, KARMIC_DEBT_TEXT, KARMIC_LESSON_TEXT, pinnacles, CHALLENGE_TEXT, YEAR_TEXT, cycles, compound, COMPOUND_LIST,
  luckyFor, checkName, nameVariants, businessVariants, INDUSTRY, NUMBER_PLANET, LOSHU_LAYOUT, LOSHU_TEXT, PLANE_TEXT, loShuGrid,
  checkDigits, HOUSE_TEXT, pairTone, letterTable, single, validDate, parseYMD, type Core,
} from "@/lib/astro/numerology-pro";
import { cn } from "@/lib/utils";
import { BrandWatermark } from "@/components/BrandWatermark";

const TABS = [
  { id: "core", label: "Core Numbers", icon: Hash },
  { id: "name", label: "Name Correction", icon: PenLine },
  { id: "business", label: "Business Name", icon: Building2 },
  { id: "loshu", label: "Lo Shu Grid", icon: Grid3x3 },
  { id: "forecast", label: "Forecast", icon: CalendarRange },
  { id: "numbers", label: "Number Checker", icon: Smartphone },
  { id: "compat", label: "Compatibility", icon: HeartHandshake },
  { id: "karmic", label: "Karmic", icon: Hourglass },
  { id: "library", label: "Compound Library", icon: BookOpen },
] as const;
type TabId = (typeof TABS)[number]["id"];

const theme = (n: number) => NUMBER_THEMES[n] ?? NUMBER_THEMES[single(n)];
const toneOf = (t: "good" | "bad" | "mixed") => (t === "good" ? "Favourable" : t === "bad" ? "Challenging" : "Mixed");

export default function NumerologyStudio() {
  const nav = useNavigate();
  const { tab, go, params, setParams } = useShellTab<TabId>(TABS, "core");
  const name = params.get("n")?.trim() ?? "";
  const date = params.get("d") ?? "";
  const ok = !!name && validDate(date);
  const [dialog, setDialog] = useState(false);
  const [help, setHelp] = useState(false);
  const [recent, setRecent] = useLocalState<{ n: string; d: string }[]>("ap.num.recent.v1", []);

  const open = (n: string, d: string) => {
    setParams((p) => { const q = new URLSearchParams(p); q.set("n", n.trim()); q.set("d", d); if (!q.get("tab")) q.set("tab", "core"); return q; });
    setRecent((r) => [{ n: n.trim(), d }, ...r.filter((x) => !(x.n === n.trim() && x.d === d))].slice(0, 8));
  };
  const core = useMemo(() => (ok ? coreNumbers(name, date) : null), [ok, name, date]);
  const copy = () => { void navigator.clipboard?.writeText(window.location.href); toast.success("Link copied"); };

  let content: ReactNode;
  if (!core) content = <Welcome onOpen={open} recent={recent} />;
  else if (tab === "core") content = <CoreTab core={core} name={name} date={date} />;
  else if (tab === "name") content = <NameTab core={core} name={name} />;
  else if (tab === "business") content = <BusinessTab core={core} />;
  else if (tab === "loshu") content = <LoShuTab date={date} />;
  else if (tab === "forecast") content = <ForecastTab core={core} date={date} />;
  else if (tab === "numbers") content = <NumbersTab core={core} />;
  else if (tab === "compat") content = <CompatTab core={core} name={name} />;
  else if (tab === "karmic") content = <KarmicTab core={core} />;
  else content = <LibraryTab core={core} />;

  const menus: ShellMenu[] = [
    { label: "File", items: [
      { label: "New profile…", icon: FilePlus2, onSelect: () => setDialog(true) },
      { label: "Open saved chart…", icon: FolderOpen, onSelect: () => setDialog(true) },
      { label: "Copy link", icon: Link2, disabled: !core, onSelect: copy },
      { label: "Print…", icon: Printer, disabled: !core, onSelect: () => window.print() },
      "sep",
      { label: "Close software", icon: X, onSelect: () => nav("/software") },
    ] },
    { label: "Numbers", items: TABS.map((t) => ({ label: t.label, icon: t.icon, disabled: !core, onSelect: () => go(t.id) })) },
    { label: "Recent", items: recent.length ? recent.map((r) => ({ label: `${r.n} · ${r.d}`, onSelect: () => open(r.n, r.d) })) : [{ label: "No recent profiles", disabled: true }] },
    { label: "Help", items: [
      { label: "How to use Numerology Studio", onSelect: () => setHelp(true) },
      { label: "Numerology courses", onSelect: () => nav("/university/course/numerology-certificate") },
      "sep",
      { label: "All software", onSelect: () => nav("/software") },
    ] },
  ];

  return (
    <SoftwareShell app="Numerology Studio" docTitle={core ? name : undefined} vars={APP_THEMES.numerology} menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      mark={<span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--st-title-ink)] font-display text-[13px] font-bold text-[var(--st-title)]">9</span>}
      toolbar={<>
        <ToolBtn icon={FilePlus2} label="New" onClick={() => setDialog(true)} />
        <ToolBtn icon={FolderOpen} label="Saved charts" onClick={() => setDialog(true)} />
        <ToolBtn icon={Printer} label="Print" onClick={() => window.print()} disabled={!core} />
        <ToolSep />
        {core && <span className="truncate px-1 text-[12px] font-semibold">{name} · {date} · Life path <b className="text-[var(--st-accent)]">{core.lifePath}</b> · Driver {core.driver} · Conductor {core.conductor}</span>}
      </>}
      status={core ? <><span>Pythagorean + Chaldean</span><span className="hidden sm:inline">· Personal year {cycles(date).py}</span><span className="hidden md:inline">· Universal year {cycles(date).uy}</span></> : <span>No profile open</span>}
      printHeader={core && <p className="text-sm"><b>{name}</b> · born {date} · Numerology report</p>}
      dialogs={<>
        <ProfileDialog open={dialog} onClose={() => setDialog(false)} initial={{ n: name, d: date }} onOpen={(n, d) => { setDialog(false); open(n, d); }} />
        <HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Numerology Studio" lines={[
          "File › New profile asks for the full birth name and date of birth; saved charts from any program can fill them in.",
          "Core Numbers shows each number with how it was calculated. Click a tile to read about it.",
          "Name Correction and Business Name use the Chaldean system and your driver and conductor numbers to suggest spellings.",
          "Lo Shu Grid can include the driver and conductor numbers, as many Indian numerologists do.",
          "Number Checker tests mobile, vehicle, house and account numbers against your numbers.",
          "Everything is calculated in your browser. Numerology is a reflective tradition, not a guarantee.",
        ]} />
      </>}>
      {content}
    </SoftwareShell>
  );
}

/* ───────── Input ───────── */

function ProfileForm({ initial, onOpen, idPrefix }: { initial?: { n: string; d: string }; onOpen: (n: string, d: string) => void; idPrefix: string }) {
  const [n, setN] = useState(initial?.n ?? "");
  const [d, setD] = useState(initial?.d ?? "");
  const valid = n.trim().length > 1 && validDate(d);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (valid) onOpen(n, d); }} className="grid gap-3">
      <SavedChartSelect id={`${idPrefix}-saved`} onPick={(b) => { setN(b.name); setD(b.date); if (b.name && validDate(b.date)) onOpen(b.name, b.date); }} className="text-[12px] text-[var(--st-ink)]" selectClass={FIELD} />
      <Field label="Full name at birth" hint="As on the birth certificate. Use the name you use today in Name Correction."><input id={`${idPrefix}-n`} className={FIELD} value={n} onChange={(e) => setN(e.target.value)} placeholder="e.g. Ananya Sharma" autoComplete="name" /></Field>
      <Field label="Date of birth"><input id={`${idPrefix}-d`} type="date" className={FIELD} value={d} onChange={(e) => setD(e.target.value)} /></Field>
      <button type="submit" disabled={!valid} className={BTN}><Sparkle className="h-4 w-4" /> Calculate</button>
    </form>
  );
}

function ProfileDialog({ open, onClose, initial, onOpen }: { open: boolean; onClose: () => void; initial: { n: string; d: string }; onOpen: (n: string, d: string) => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="border-gold/50 bg-cream sm:max-w-md" style={APP_THEMES.numerology as CSSProperties}>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-plum">Numerology profile</DialogTitle>
          <DialogDescription>Pick a saved chart or type a name and date of birth.</DialogDescription>
        </DialogHeader>
        <ProfileForm key={String(open)} initial={initial} onOpen={onOpen} idPrefix="num-dlg" />
      </DialogContent>
    </Dialog>
  );
}

function Welcome({ onOpen, recent }: { onOpen: (n: string, d: string) => void; recent: { n: string; d: string }[] }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <Pane title="New numerology profile" bodyClass="p-4">
        <P className="mb-3">Enter a full name and date of birth for core numbers, name correction, business names, the Lo Shu grid, forecasts and compatibility.</P>
        <ProfileForm onOpen={onOpen} idPrefix="num-w" />
      </Pane>
      <div className="grid content-start gap-3">
        <Pane title="What's inside" bodyClass="p-3">
          <ul className="grid grid-cols-2 gap-1.5 text-[12px]">
            {TABS.map((t) => <li key={t.id} className="flex items-center gap-1.5 rounded border border-[var(--st-line)] bg-[var(--st-head)]/40 px-2 py-1.5"><t.icon className="h-3.5 w-3.5 text-[var(--st-accent)]" aria-hidden />{t.label}</li>)}
          </ul>
        </Pane>
        <Pane title={`Recent profiles (${recent.length})`} bodyClass="p-1.5">
          {recent.length === 0 ? <P className="p-2">Profiles you open appear here.</P> : (
            <ul>{recent.map((r) => <li key={r.n + r.d}><button onClick={() => onOpen(r.n, r.d)} className="flex w-full justify-between gap-2 rounded px-2 py-1.5 text-left text-[12.5px] hover:bg-[var(--st-head)]"><span className="truncate font-semibold">{r.n}</span><span className="tabular-nums opacity-65">{r.d}</span></button></li>)}</ul>
          )}
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Core ───────── */

function CoreTab({ core, name, date }: { core: Core; name: string; date: string }) {
  const [sel, setSel] = useState("lifePath");
  const { y, m, d } = parseYMD(date);
  const tiles: [string, string, number, string][] = [
    ["lifePath", "Life path", core.lifePath, `${y} + ${m} + ${d} → ${core.raw.lp} → ${core.lifePath}`],
    ["expression", "Expression", core.expression, `All letters → ${core.raw.expr} → ${core.expression}`],
    ["soulUrge", "Soul urge", core.soulUrge, `Vowels → ${core.raw.soul} → ${core.soulUrge}`],
    ["personality", "Personality", core.personality, `Consonants → ${core.raw.pers} → ${core.personality}`],
    ["birthday", "Birthday", core.birthday, `Day ${d} → ${core.birthday}`],
    ["maturity", "Maturity", core.maturity, `${single(core.lifePath)} + ${single(core.expression)} → ${core.maturity}`],
    ["attitude", "Attitude", core.attitude, `${m} + ${d} → ${core.attitude}`],
    ["balance", "Balance", core.balance, "Initials of each name"],
    ["subconscious", "Subconscious self", core.subconscious, `9 − ${core.karmicLessons.length} missing`],
  ];
  const cur = tiles.find((t) => t[0] === sel) ?? tiles[0];
  const comp = compound(core.chaldeanTotal);
  const th = theme(cur[2]);
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-2.5">
        <Pane title="Core numbers · Pythagorean" bodyClass="p-2.5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {tiles.map(([id, label, n]) => <NumTile key={id} label={label} value={n} sub={theme(n)?.title} onClick={() => setSel(id)} active={sel === id} />)}
          </div>
        </Pane>
        <Pane wid="meaning" title={`${cur[1]} ${cur[2]} — ${th?.title ?? ""}`} bodyClass="p-3 space-y-2">
          <P><b>{th?.keywords}.</b> {CORE_INFO[cur[0]]}</P>
          <p className="rounded bg-[var(--st-head)] px-2 py-1 font-mono text-[12px]">{cur[3]}</p>
          {[11, 22, 33].includes(cur[2]) && <MethodNote>Master number kept unreduced. It carries the qualities of {single(cur[2])} with more intensity.</MethodNote>}
        </Pane>
        <Pane title="Driver, conductor and Chaldean name number" bodyClass="p-2.5">
          <div className="grid gap-2 sm:grid-cols-3">
            <NumTile label="Driver (mulank)" value={core.driver} sub={`${NUMBER_PLANET[core.driver].planet} · how you act day to day`} />
            <NumTile label="Conductor (bhagyank)" value={core.conductor} sub={`${NUMBER_PLANET[core.conductor].planet} · the path life guides you on`} />
            <NumTile label="Chaldean name" value={core.chaldeanTotal} sub={`→ ${core.chaldean} · ${toneOf(comp.tone)}`} tone={comp.tone} />
          </div>
          <P className="mt-2">Compound {comp.n}: {comp.text}.</P>
        </Pane>
      </div>
      <div className="grid content-start gap-2.5">
        <Pane title="Letter values" bodyClass="max-h-[340px] overflow-auto">
          <DataTable caption="Letter values" head={["Letter", "Pythagorean", "Chaldean", "Type"]} rows={letterTable(name).map((l) => [<b key="c">{l.c}</b>, l.p, l.ch, l.v ? "Vowel" : "Consonant"])} />
        </Pane>
        <Pane title="Associations (Vedic numerology)" bodyClass="p-2.5 space-y-2">
          {[core.driver, core.conductor].filter((x, i, a) => a.indexOf(x) === i).map((n) => {
            const a = NUMBER_PLANET[n];
            return (
              <div key={n} className="rounded border border-[var(--st-line)] p-2 text-[12px]">
                <H3>{n} · {a.planet}</H3>
                <p>Day: {a.day} · Colours: {a.colours} · Direction: {a.direction}</p>
                <p className="mt-1"><b>Free practices first:</b> {a.free}</p>
                <p className="mt-0.5 opacity-70">Traditional gem: {a.gem} — optional, never required; consult a qualified person.</p>
              </div>
            );
          })}
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Name correction ───────── */

function NameTab({ core, name }: { core: Core; name: string }) {
  const { good, avoid } = luckyFor(core.driver, core.conductor);
  const [current, setCurrent] = useState(name);
  const words = current.trim().split(/\s+/).filter(Boolean);
  const [wi, setWi] = useState(0);
  const [trial, setTrial] = useState("");
  const now = checkName(current, good, avoid);
  const variants = useMemo(() => nameVariants(current, Math.min(wi, Math.max(0, words.length - 1)), good, avoid), [current, wi, good, avoid, words.length]);
  const tri = trial.trim() ? checkName(trial, good, avoid) : null;
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="grid content-start gap-2.5">
        <Pane title="Your numbers" bodyClass="p-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-2"><NumTile label="Driver" value={core.driver} /><NumTile label="Conductor" value={core.conductor} /></div>
          <p className="text-[12.5px]">Friendly name numbers: {good.map((n) => <b key={n} className="mr-1 rounded bg-[#1E8A4C]/15 px-1.5 text-[#1E8A4C]">{n}</b>)}</p>
          <p className="text-[12.5px]">Numbers to avoid: {avoid.length ? avoid.map((n) => <b key={n} className="mr-1 rounded bg-[#B3261E]/12 px-1.5 text-[#B3261E]">{n}</b>) : "none"}</p>
          <MethodNote>Uses Chaldean letter values (no 9) and one widely used friendship table between numbers. Schools differ — treat suggestions as options, not instructions.</MethodNote>
        </Pane>
        <Pane title="Name you use now" bodyClass="p-2.5 space-y-2">
          <Field label="Current name (as you sign or are known)"><input className={FIELD} value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
          <div className="flex flex-wrap items-center gap-2"><Tone tone={now.verdict}>{toneOf(now.verdict)}</Tone><span className="text-[12.5px]">{now.why}</span></div>
          <P>Compound {now.comp.n}: {now.comp.text}.</P>
        </Pane>
        <Pane title="Try your own spelling" bodyClass="p-2.5 space-y-2">
          <input className={FIELD} value={trial} onChange={(e) => setTrial(e.target.value)} placeholder="Type an alternative spelling" />
          {tri && <div className="space-y-1"><div className="flex flex-wrap items-center gap-2"><Tone tone={tri.verdict}>{toneOf(tri.verdict)}</Tone><span className="text-[12.5px]">{tri.why}</span></div><P>Compound {tri.comp.n}: {tri.comp.text}.</P></div>}
        </Pane>
      </div>
      <Pane title="Suggested spellings" right={
        <select value={wi} onChange={(e) => setWi(Number(e.target.value))} aria-label="Word to adjust" className="rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-1 py-0.5 text-[11.5px]">
          {words.map((w, i) => <option key={i} value={i}>Adjust “{w}”</option>)}
        </select>} bodyClass="max-h-[620px] overflow-auto">
        {variants.length === 0 ? <P className="p-3">No small spelling change of this word gives a favourable total. Try adjusting another word, or the name may already suit you.</P> : (
          <DataTable caption="Suggested spellings" head={["Spelling", "Change", "Total", "Compound theme"]}
            rows={variants.map((v) => [<b key="f">{v.full}</b>, v.change, `${v.check.total} → ${v.check.reduced}`, <span key="t" className="whitespace-normal">{v.check.comp.text}</span>])} />
        )}
        <MethodNote className="m-2">Free first: try a new spelling in your signature, email and social profiles before any legal change. A name change is a personal decision, and no spelling guarantees results.</MethodNote>
      </Pane>
    </div>
  );
}

/* ───────── Business ───────── */

function BusinessTab({ core }: { core: Core }) {
  const [biz, setBiz] = useState("");
  const [founder, setFounder] = useState("");
  const [list, setList] = useState("");
  const f = validDate(founder) ? coreNumbers("", founder) : core;
  const { good, avoid } = luckyFor(f.driver, f.conductor);
  const check = biz.trim() ? checkName(biz, good, avoid) : null;
  const vars = useMemo(() => (biz.trim() ? businessVariants(biz, good, avoid) : []), [biz, good, avoid]);
  const ranked = list.split("\n").map((s) => s.trim()).filter(Boolean).map((s) => ({ s, c: checkName(s, good, avoid) })).sort((a, b) => ["good", "mixed", "bad"].indexOf(a.c.verdict) - ["good", "mixed", "bad"].indexOf(b.c.verdict));
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="grid content-start gap-2.5">
        <Pane title="Company or brand name" bodyClass="p-2.5 space-y-2">
          <Field label="Name to analyse"><input className={FIELD} value={biz} onChange={(e) => setBiz(e.target.value)} placeholder="e.g. Sunrise Organics" /></Field>
          <Field label="Founder's date of birth" hint="Defaults to the open profile."><input type="date" className={FIELD} value={founder} onChange={(e) => setFounder(e.target.value)} /></Field>
          <p className="text-[12px]">Using driver <b>{f.driver}</b> and conductor <b>{f.conductor}</b>. Friendly totals: <b>{good.join(", ")}</b>{avoid.length ? <> · avoid <b>{avoid.join(", ")}</b></> : null}</p>
          {check && <div className="space-y-1.5 rounded border border-[var(--st-line)] p-2">
            <div className="flex flex-wrap items-center gap-2"><Tone tone={check.verdict}>{toneOf(check.verdict)}</Tone><span className="text-[12.5px]">{check.why}</span></div>
            <P>Compound {check.comp.n}: {check.comp.text}.</P>
            <P><b>Traditionally suited to {check.reduced}:</b> {INDUSTRY[check.reduced]}.</P>
          </div>}
        </Pane>
        <Pane title="Compare candidate names" bodyClass="p-2.5 space-y-2">
          <textarea className={cn(FIELD, "h-24")} value={list} onChange={(e) => setList(e.target.value)} placeholder={"One name per line\nNorthwind Traders\nNorthwind Co"} />
          {ranked.length > 0 && <DataTable caption="Ranked names" head={["Name", "Total", "Verdict"]} rows={ranked.map((r) => [r.s, `${r.c.total} → ${r.c.reduced}`, <Tone key="t" tone={r.c.verdict}>{toneOf(r.c.verdict)}</Tone>])} />}
        </Pane>
        <Pane title="Industries by number" bodyClass="p-0">
          <DataTable caption="Industries" head={["No.", "Traditionally associated with"]} rows={[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [<b key="n">{n}</b>, <span key="t" className="whitespace-normal">{INDUSTRY[n]}</span>])} highlight={(i) => check?.reduced === i + 1} />
        </Pane>
      </div>
      <Pane title="Suggested variations" bodyClass="max-h-[720px] overflow-auto">
        {!biz.trim() ? <P className="p-3">Type a company name to see suffixes and spellings whose Chaldean totals suit the founder's numbers.</P> : vars.length === 0 ? <P className="p-3">No small variation found. Try another core word.</P> : (
          <DataTable caption="Business name variations" head={["Name", "Change", "Total", "Theme"]} rows={vars.map((v) => [<b key="f">{v.full}</b>, v.change, `${v.check.total} → ${v.check.reduced}`, <span key="t" className="whitespace-normal">{v.check.comp.text}</span>])} />
        )}
        <MethodNote className="m-2">Check trademark and company-registry availability before deciding. Numerology is one input; clarity and memorability matter more.</MethodNote>
      </Pane>
    </div>
  );
}

/* ───────── Lo Shu ───────── */

function LoShuTab({ date }: { date: string }) {
  const [opts, setOpts] = useLocalState("ap.num.loshu.v1", { driver: true, conductor: true });
  const g = loShuGrid(date, opts);
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
      <div className="grid content-start gap-2.5">
        <Pane title="Lo Shu grid" bodyClass="p-3">
          <div className="relative mx-auto grid max-w-[320px] grid-cols-3 gap-1.5">
            {LOSHU_LAYOUT.flat().map((n) => (
              <div key={n} className={cn("relative grid aspect-square place-items-center rounded border-2 font-display text-[26px] font-semibold", g.counts[n] ? "border-[var(--st-accent)] bg-[var(--st-accent)]/10 text-[var(--st-ink)]" : "border-dashed border-[var(--st-line)] text-[var(--st-ink)]/25")}>
                {g.counts[n] ? String(n).repeat(Math.min(g.counts[n], 4)) : n}
                <span className="absolute left-1 top-0.5 text-[10px] font-bold opacity-50">{n}</span>
              </div>
            ))}
            <BrandWatermark size={62} />
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-3 text-[12px]">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={opts.driver} onChange={(e) => setOpts({ ...opts, driver: e.target.checked })} /> Add driver</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={opts.conductor} onChange={(e) => setOpts({ ...opts, conductor: e.target.checked })} /> Add conductor</label>
          </div>
          <MethodNote className="mt-2">Digits of the date of birth (zeros ignored). Many Indian numerologists also add the driver (for days 10–31) and the conductor{g.extra.length ? ` — here ${g.extra.join(" and ")}` : ""}.</MethodNote>
        </Pane>
        <Pane title="Planes and arrows" bodyClass="p-2 space-y-1.5">
          {g.planes.map((p) => (
            <div key={p.name} className="rounded border border-[var(--st-line)] px-2 py-1.5 text-[12px]">
              <div className="flex items-center gap-2"><b className="flex-1">{p.name} <span className="font-normal opacity-60">{p.nums.join("-")}</span></b><Tone tone={p.state === "full" ? "good" : p.state === "empty" ? "bad" : "neutral"}>{p.state === "full" ? "Complete" : p.state === "empty" ? "Missing" : "Partial"}</Tone></div>
              {p.state !== "partial" && <p className="mt-0.5 opacity-85">{p.state === "full" ? PLANE_TEXT[p.name].full : PLANE_TEXT[p.name].empty}</p>}
            </div>
          ))}
        </Pane>
      </div>
      <div className="grid content-start gap-2.5">
        <Pane title="Number-by-number predictions" bodyClass="p-0">
          <DataTable caption="Lo Shu numbers" head={["No.", "Count", "Area", "Reading"]} rows={[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
            const t = LOSHU_TEXT[n], c = g.counts[n];
            return [<b key="n">{n}</b>, c || "—", t.area, <span key="r" className={cn("block min-w-[16rem] whitespace-normal", !c && "text-[#B3261E]")}>{c === 0 ? t.missing : c === 1 ? t.one : c === 2 ? t.two : t.many}</span>];
          })} />
        </Pane>
        <Pane title={`Missing numbers (${g.missing.length}) · simple remedies`} bodyClass="p-2 space-y-1.5">
          {g.missing.length === 0 ? <P>Every number is present — a rare, well-rounded grid.</P> : g.missing.map((n) => (
            <div key={n} className="rounded border border-[var(--st-line)] px-2 py-1.5 text-[12px]"><b>{n} · {LOSHU_TEXT[n].area}:</b> {LOSHU_TEXT[n].fix}</div>
          ))}
          {g.repeated.length > 0 && <MethodNote>Repeated three or more times: {g.repeated.join(", ")}. Excess can make the trait overpowering — balance it consciously.</MethodNote>}
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Forecast ───────── */

function ForecastTab({ core, date }: { core: Core; date: string }) {
  const cy = cycles(date);
  const pins = pinnacles(date, core.lifePath);
  const { y } = parseYMD(date);
  const age = new Date().getFullYear() - y;
  const mNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return (
    <div className="grid gap-2.5 xl:grid-cols-2">
      <Pane title="Now" bodyClass="p-2.5 space-y-2">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <NumTile label="Personal year" value={cy.py} sub={YEAR_TEXT[cy.py]?.title} />
          <NumTile label="Personal month" value={cy.pm} sub={YEAR_TEXT[cy.pm]?.title} />
          <NumTile label="Personal day" value={cy.pd} sub={YEAR_TEXT[cy.pd]?.title} />
          <NumTile label="Universal year" value={cy.uy} sub={String(new Date().getFullYear())} />
        </div>
        <P><b>Personal year {cy.py}:</b> {YEAR_TEXT[cy.py]?.text}</P>
        <P><b>This month ({cy.pm}):</b> {YEAR_TEXT[cy.pm]?.text}</P>
      </Pane>
      <Pane title="Nine-year cycle" bodyClass="p-0">
        <DataTable caption="Upcoming personal years" head={["Year", "No.", "Theme"]} rows={cy.upcoming.map((u) => [u.year, <b key="n">{u.n}</b>, <span key="t" className="whitespace-normal">{YEAR_TEXT[u.n].title} — {YEAR_TEXT[u.n].text}</span>])} highlight={(i) => i === 0} />
      </Pane>
      <Pane title="Months of this year" bodyClass="p-2.5">
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
          {cy.months.map((m) => <div key={m.month} title={YEAR_TEXT[m.n].text} className={cn("rounded border p-1.5 text-center", m.month === new Date().getMonth() + 1 ? "border-[var(--st-accent)] bg-[var(--st-accent)]/10" : "border-[var(--st-line)]")}><div className="text-[10.5px] font-bold uppercase opacity-60">{mNames[m.month - 1]}</div><div className="font-display text-xl font-semibold text-[var(--st-accent)]">{m.n}</div><div className="text-[10.5px]">{YEAR_TEXT[m.n].title}</div></div>)}
        </div>
      </Pane>
      <Pane title="Pinnacles and challenges" bodyClass="p-0">
        <DataTable caption="Pinnacles" head={["Cycle", "Ages", "Pinnacle", "Challenge"]} highlight={(i) => age >= pins[i].from && (pins[i].to == null || age <= (pins[i].to as number))}
          rows={pins.map((p) => [`#${p.n} (from ${p.startYear})`, p.to == null ? `${p.from}+` : `${p.from}–${p.to}`,
            <span key="p" className="block min-w-[12rem] whitespace-normal"><b>{p.pinnacle}</b> · {theme(p.pinnacle)?.keywords}</span>,
            <span key="c" className="block min-w-[12rem] whitespace-normal"><b>{p.challenge}</b> · {CHALLENGE_TEXT[p.challenge]}</span>])} />
      </Pane>
    </div>
  );
}

/* ───────── Number checker ───────── */

const KINDS = [
  { id: "mobile", label: "Mobile number", ph: "98765 43210" },
  { id: "vehicle", label: "Vehicle number", ph: "MH 12 AB 1234" },
  { id: "house", label: "House / flat number", ph: "B-504" },
  { id: "account", label: "Bank account / card (last digits)", ph: "4821" },
  { id: "other", label: "Any other number", ph: "Lucky number to test" },
] as const;

function NumbersTab({ core }: { core: Core }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("mobile");
  const [val, setVal] = useState("");
  const k = KINDS.find((x) => x.id === kind)!;
  const r = val.trim() ? checkDigits(val, core.driver, core.conductor) : null;
  const { good, avoid } = luckyFor(core.driver, core.conductor);
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Pane title="Check a number" bodyClass="p-2.5 space-y-2">
        <div className="flex flex-wrap gap-1">{KINDS.map((x) => <button key={x.id} onClick={() => setKind(x.id)} className={cn(BTN_GHOST, "py-1", kind === x.id && "border-[var(--st-accent)] bg-[var(--st-accent)]/10")}>{x.label}</button>)}</div>
        <Field label={k.label} hint="Letters are counted with Chaldean values, as many practitioners do for vehicle and flat numbers."><input className={FIELD} value={val} onChange={(e) => setVal(e.target.value)} placeholder={k.ph} inputMode={kind === "mobile" || kind === "account" ? "numeric" : "text"} /></Field>
        <p className="text-[12px]">Your friendly totals: <b>{good.join(", ")}</b>{avoid.length ? <> · less suitable: <b>{avoid.join(", ")}</b></> : null}</p>
        {r && <div className="space-y-2 rounded border border-[var(--st-line)] p-2">
          <div className="grid grid-cols-2 gap-2"><NumTile label="Total" value={r.total} sub={r.letterSum ? `digits + letters (${r.letterSum})` : "sum of digits"} /><NumTile label="Reduces to" value={r.n} sub={toneOf(r.tone)} tone={r.tone} /></div>
          <P>Compound {r.comp.n}: {r.comp.text}.</P>
          {kind === "house" && <P><b>Home energy ({r.n}):</b> {HOUSE_TEXT[r.n]}</P>}
          {r.notes.map((n) => <MethodNote key={n}>{n}</MethodNote>)}
        </div>}
      </Pane>
      <Pane title="Digit frequency" bodyClass="p-2.5 space-y-1.5">
        {!r ? <P>Enter a number to see how often each digit appears.</P> : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <Meter key={d} label={`${d}`} value={r.freq[d]} max={Math.max(1, ...r.freq)} />)}
        <MethodNote>Free first: there is no need to change a working number. If you are choosing a new one anyway, prefer a friendly total.</MethodNote>
      </Pane>
    </div>
  );
}

/* ───────── Compatibility ───────── */

function CompatTab({ core, name }: { core: Core; name: string }) {
  const [pn, setPn] = useState("");
  const [pd, setPd] = useState("");
  const other = pn.trim() && validDate(pd) ? coreNumbers(pn, pd) : null;
  const rows = other ? ([["Life path", core.lifePath, other.lifePath], ["Expression", core.expression, other.expression], ["Soul urge", core.soulUrge, other.soulUrge], ["Personality", core.personality, other.personality], ["Driver", core.driver, other.driver]] as const).map(([l, a, b]) => ({ l, a, b, ...pairTone(a, b) })) : [];
  const score = rows.length ? Math.round((rows.reduce((s, r) => s + (r.tone === "good" ? 2 : r.tone === "mixed" ? 1 : 0), 0) / (rows.length * 2)) * 100) : 0;
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <Pane title="Second person" bodyClass="p-2.5 space-y-2">
        <SavedChartSelect id="num-compat-saved" onPick={(b) => { setPn(b.name); setPd(b.date); }} className="text-[12px] text-[var(--st-ink)]" selectClass={FIELD} />
        <Field label="Full name"><input className={FIELD} value={pn} onChange={(e) => setPn(e.target.value)} /></Field>
        <Field label="Date of birth"><input type="date" className={FIELD} value={pd} onChange={(e) => setPd(e.target.value)} /></Field>
        <MethodNote>Compares numbers by family (1-5-7, 2-4-8, 3-6-9) and the friendship table. Use it to understand each other's styles, not to judge a relationship.</MethodNote>
      </Pane>
      <Pane wid="comparison" title={other ? `${name.split(" ")[0]} & ${pn.split(" ")[0]} · harmony ${score}%` : "Comparison"} bodyClass="p-0">
        {!other ? <P className="p-3">Enter the second person's name and date of birth, or pick a saved chart.</P> : (
          <>
            <div className="p-2.5"><Meter label="Overall harmony" value={score} max={100} right={`${score}%`} /></div>
            <DataTable caption="Compatibility" head={["Number", name.split(" ")[0], pn.split(" ")[0], "Reading"]} rows={rows.map((r) => [r.l, <b key="a">{r.a}</b>, <b key="b">{r.b}</b>, <span key="t" className="flex min-w-[16rem] items-start gap-1.5 whitespace-normal"><Tone tone={r.tone}>{toneOf(r.tone)}</Tone> {r.text}</span>])} />
          </>
        )}
      </Pane>
    </div>
  );
}

/* ───────── Karmic ───────── */

function KarmicTab({ core }: { core: Core }) {
  return (
    <div className="grid gap-2.5 xl:grid-cols-2">
      <Pane title="Karmic debt numbers" bodyClass="p-2.5 space-y-1.5">
        {core.debts.length === 0 ? <P>No karmic debt numbers (13, 14, 16, 19) appear in your core totals.</P> : core.debts.map((d) => <div key={d.where} className="rounded border border-[var(--st-line)] p-2 text-[12.5px]"><b>{d.n} in {d.where}:</b> {KARMIC_DEBT_TEXT[d.n]}</div>)}
      </Pane>
      <Pane title={`Karmic lessons (${core.karmicLessons.length})`} bodyClass="p-2.5 space-y-1.5">
        {core.karmicLessons.length === 0 ? <P>Every number 1–9 appears in your name.</P> : core.karmicLessons.map((n) => <div key={n} className="rounded border border-[var(--st-line)] p-2 text-[12.5px]"><b>{n}:</b> {KARMIC_LESSON_TEXT[n]}</div>)}
      </Pane>
      <Pane title="Letter counts and hidden passion" bodyClass="p-2.5 space-y-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <Meter key={n} label={`${n} · ${NUMBER_THEMES[n].title}`} value={core.counts[n]} max={Math.max(1, ...core.counts)} />)}
        <P className="pt-1"><b>Hidden passion:</b> {core.hiddenPassion.map((n) => `${n} (${NUMBER_THEMES[n].keywords.toLowerCase()})`).join("; ") || "—"}</P>
      </Pane>
      <Pane title="First-name keys" bodyClass="p-2.5 grid grid-cols-3 gap-2">
        <NumTile label="Cornerstone" value={core.cornerstone || "—"} sub="First letter: how you start things" />
        <NumTile label="Capstone" value={core.capstone || "—"} sub="Last letter: how you finish" />
        <NumTile label="First vowel" value={core.firstVowel || "—"} sub="Your instinctive inner response" />
      </Pane>
    </div>
  );
}

/* ───────── Library ───────── */

function LibraryTab({ core }: { core: Core }) {
  const [filter, setFilter] = useState<"all" | "good" | "mixed" | "bad">("all");
  const mine = compound(core.chaldeanTotal).n;
  const rows = COMPOUND_LIST.filter((c) => filter === "all" || c.tone === filter);
  useEffect(() => { document.getElementById(`cmp-${mine}`)?.scrollIntoView({ block: "center" }); }, [mine]);
  return (
    <Pane title="Chaldean compound numbers 10–52" right={
      <div className="flex gap-1">{(["all", "good", "mixed", "bad"] as const).map((f) => <button key={f} onClick={() => setFilter(f)} className={cn("rounded px-1.5 text-[11px] font-semibold", filter === f ? "bg-[var(--st-accent)] text-white" : "hover:bg-[var(--st-pane)]")}>{f === "all" ? "All" : toneOf(f)}</button>)}</div>
    } bodyClass="max-h-[70vh] overflow-auto">
      <DataTable caption="Compound numbers" head={["No.", "Tone", "Traditional theme", ""]} highlight={(i) => rows[i].n === mine}
        rows={rows.map((c) => [<b key="n" id={`cmp-${c.n}`}>{c.n}</b>, <Tone key="t" tone={c.tone}>{toneOf(c.tone)}</Tone>, <span key="x" className="whitespace-normal">{c.text}</span>, c.n === mine ? <span key="m" className="flex items-center gap-1 text-[var(--st-accent)]"><Check className="h-3.5 w-3.5" /> Your name</span> : ""])} />
      <MethodNote className="m-2">Short original summaries of themes traditionally linked to each compound. Totals above 52 are reduced by adding digits.</MethodNote>
    </Pane>
  );
}
