import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Printer, BookOpen, Layers, HeartHandshake, Compass, Scale, Hourglass, Info } from "lucide-react";
import { useComputedChart } from "@/lib/useBirth";
import { DEFAULT_SETTINGS, type ChartData } from "@/lib/astro/engine";
import { SIGNS } from "@/lib/astro/constants";
import { formatDate } from "@/lib/astro/time";
import { lalKitab, nameOf, LK_PLANETS, LIFE_AREAS, MATURITY, HOUSE_THEMES, PLANET_REMEDIES, HOUSE_TIPS, LK_NOTES, type LkReport, type LkPos, type Remedy, type Issue, type Grade } from "@/lib/astro/lalkitab";
import { ChartView, ChartEnv, type ChartEnvValue } from "@/components/charts/ChartView";
import { BrandWatermark } from "@/components/BrandWatermark";
import { vedicBodies } from "@/components/kundli/Sections";
import { Pane, DataTable } from "@/components/studio/ui";
import { MethodNote, Tone, P } from "@/components/studio/kit";
import { SoftwareShell, ToolBtn, ToolSep, useBirthStudio, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { cn } from "@/lib/utils";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "kundli", label: "Lal Kitab Kundli", icon: BookOpen },
  { id: "planets", label: "Planets in Houses", icon: Layers },
  { id: "remedies", label: "My Remedies", icon: HeartHandshake },
  { id: "areas", label: "Life Areas", icon: Compass },
  { id: "debts", label: "Debts & Sleeping", icon: Scale },
  { id: "timeline", label: "Past · Present · Future", icon: Hourglass },
] as const;
type TabId = (typeof TABS)[number]["id"];

const VARS = {
  "--st-title": "#6B1010", "--st-title-ink": "#FFE3A3", "--st-menu": "#FFF4E6", "--st-canvas": "#F3E0C8", "--st-pane": "#FFFBF4",
  "--st-head": "#F6E3CB", "--st-line": "#DDB98F", "--st-ink": "#3A1410", "--st-accent": "#B3261E", "--st-tab": "#EBD3B4",
};
const tone = (g: Grade) => (g === "good" ? "good" : g === "mixed" ? "mixed" : "bad") as "good" | "mixed" | "bad";
const gradeWord = (g: Grade) => (g === "good" ? "Supportive" : g === "mixed" ? "Mixed" : "Needs care");
const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

type Filter = "all" | "free" | "paid";
const KIND_CLS = { free: "bg-[#1E8A4C]/15 text-[#1E8A4C]", paid: "bg-[#C98A12]/18 text-[#8A5A00]" } as const;

function useDone(key: string) {
  const k = `ap.lk.done.${key}`;
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(k) || "[]")); } catch { setDone([]); } }, [k]);
  const toggle = (id: string) => setDone((d) => {
    const n = d.includes(id) ? d.filter((x) => x !== id) : [...d, id];
    try { localStorage.setItem(k, JSON.stringify(n)); } catch { /* storage unavailable */ }
    return n;
  });
  return { done, toggle };
}

function RemedyRow({ r, done, toggle }: { r: Remedy; done?: string[]; toggle?: (id: string) => void }) {
  const on = done?.includes(r.id);
  return (
    <li className="flex items-start gap-2 py-1 text-[12.5px] text-[var(--st-ink)]">
      {toggle ? <input type="checkbox" aria-label={`Mark done: ${r.text}`} checked={!!on} onChange={() => toggle(r.id)} className="mt-[3px] h-3.5 w-3.5 accent-[#B3261E]" /> : <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--st-accent)]" />}
      <span className={cn("min-w-0 flex-1", on && "line-through opacity-55")}>{r.text}</span>
      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider", KIND_CLS[r.kind])}>{r.kind}</span>
    </li>
  );
}

function FilterBar({ f, set }: { f: Filter; set: (f: Filter) => void }) {
  return (
    <div role="group" aria-label="Remedy type" className="flex items-center gap-1 text-[12px]">
      {(["all", "free", "paid"] as const).map((x) => (
        <button key={x} type="button" aria-pressed={f === x} onClick={() => set(x)}
          className={cn("rounded-full border px-3 py-1 font-semibold capitalize transition-colors", f === x ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-white" : "border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)] hover:border-[var(--st-accent)]")}>{x === "all" ? "All remedies" : x}</button>
      ))}
    </div>
  );
}

function KundliChart({ c, rep }: { c: ChartData; rep: LkReport }) {
  const env = useMemo<ChartEnvValue>(() => ({ line: "#7A1212", logo: true, watermark: true, degrees: false }), []);
  return (
    <Pane brand title="Lal Kitab Kundli · fixed houses (Aries = house 1)" bodyClass="p-1">
      <ChartEnv.Provider value={env}>
        <div className="relative aspect-square w-full">
          <ChartView style="north" bodies={vedicBodies(c)} ascSign={0} ascLon={null} firstLabel="House 1" centerTitle="Lal Kitab" className="h-full w-full" static />
          <BrandWatermark />
        </div>
      </ChartEnv.Provider>
      <p className="px-2 pb-1 text-[11px] text-[var(--st-ink)]/70">Sleeping houses: {rep.sleepingHouses.length ? [...new Set(rep.sleepingHouses)].sort((a, b) => a - b).join(", ") : "none"}</p>
    </Pane>
  );
}

function PlanetTable({ pos }: { pos: LkPos[] }) {
  return (
    <DataTable caption="Planets in Lal Kitab houses" head={["Planet", "Sign", "House", "Looks at", "State", "Result"]}
      rows={pos.map((p) => [
        <b key="n">{nameOf(p.id)}{p.retro ? " (R)" : ""}</b>, SIGNS[p.sign], p.house, p.looks.join(", "),
        <span key="s" className="flex flex-wrap gap-1">
          {p.exalted && <Tone tone="good">Exalted</Tone>}{p.pakka && <Tone tone="good">Pakka ghar</Tone>}{p.debilitated && <Tone tone="bad">Weak house</Tone>}{p.sleeping && <Tone tone="neutral">Sleeping</Tone>}
          {!p.exalted && !p.pakka && !p.debilitated && !p.sleeping && <Tone tone="neutral">Awake</Tone>}
        </span>,
        <Tone key="g" tone={tone(p.grade)}>{gradeWord(p.grade)}</Tone>,
      ])} />
  );
}

function Kundli({ c, rep, name, born, tz }: { c: ChartData; rep: LkReport; name: string; born: string; tz?: string }) {
  const good = rep.pos.filter((p) => p.grade === "good").length, hard = rep.pos.filter((p) => p.grade === "hard").length;
  return (
    <div className="grid gap-2.5 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
      <KundliChart c={c} rep={rep} />
      <div className="grid content-start gap-2.5">
        <Pane title="Key information" bodyClass="p-2.5">
          <dl className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-5 text-[12.5px] text-[var(--st-ink)]">
            {([["Name", name || "—"], ["Born", `${born}${tz ? ` · ${tz}` : ""}`], ["Supportive planets", `${good} of 9`], ["Planets needing care", `${hard} of 9`], ["Sleeping planets", `${rep.pos.filter((p) => p.sleeping).length}`], ["Debts found", `${rep.debts.length}`], ["Remedies suggested", `${new Set(rep.issues.flatMap((i) => i.remedies.map((r) => r.id))).size}`]] as [string, string][]).map(([k, v]) => (
              <div key={k} className="flex gap-2 border-b border-[var(--st-line)]/40 py-[3px]"><dt className="w-36 shrink-0 font-semibold opacity-65">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
        </Pane>
        <Pane title="Planets in the Lal Kitab houses" bodyClass="overflow-x-auto"><PlanetTable pos={rep.pos} /></Pane>
        <MethodNote>{LK_NOTES[0]} {LK_NOTES[1]}</MethodNote>
      </div>
    </div>
  );
}

function PlanetsTab({ rep }: { rep: LkReport }) {
  return (
    <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
      {rep.pos.map((p) => (
        <Pane key={p.id} title={`${nameOf(p.id)} in house ${p.house} · ${HOUSE_THEMES[p.house - 1]}`} bodyClass="grid gap-1.5 p-2.5">
          <div className="flex flex-wrap gap-1"><Tone tone={tone(p.grade)}>{gradeWord(p.grade)}</Tone>{p.sleeping && <Tone tone="neutral">Sleeping</Tone>}{p.exalted && <Tone tone="good">Exalted</Tone>}{p.debilitated && <Tone tone="bad">Weak house</Tone>}</div>
          <P>{p.result}</P>
          <p className="text-[11.5px] text-[var(--st-ink)]/70">Looks at houses {p.looks.join(", ")}{p.looks.map((h) => rep.byHouse[h - 1].map((q) => ` · ${nameOf(q.id)} in ${h}`).join("")).join("")}</p>
        </Pane>
      ))}
    </div>
  );
}

function IssueCard({ i, f, d }: { i: Issue; f: Filter; d: ReturnType<typeof useDone> }) {
  const list = i.remedies.filter((r) => f === "all" || r.kind === f);
  return (
    <Pane title={i.title} right={<Tone tone={tone(i.tone)}>{gradeWord(i.tone)}</Tone>} bodyClass="p-2.5">
      <P>{i.why}</P>
      <ul className="mt-1 divide-y divide-[var(--st-line)]/40">{list.length ? list.map((r) => <RemedyRow key={r.id} r={r} done={d.done} toggle={d.toggle} />) : <li className="py-1 text-[12px] opacity-70">No {f} remedy listed for this one.</li>}</ul>
    </Pane>
  );
}

function RemediesTab({ rep, d }: { rep: LkReport; d: ReturnType<typeof useDone> }) {
  const [f, setF] = useState<Filter>("all");
  const ids = new Set(rep.issues.flatMap((i) => i.remedies.map((r) => r.id)));
  const doneN = d.done.filter((x) => ids.has(x)).length;
  return (
    <div className="grid gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[var(--st-line)] bg-[var(--st-pane)] p-2.5">
        <div><p className="text-[13px] font-bold text-[var(--st-ink)]">{rep.issues.length} matters found in your chart, with remedies for each</p><p className="text-[12px] text-[var(--st-ink)]/70">{doneN} of {ids.size} remedies ticked as done. Ticks stay on this device.</p></div>
        <FilterBar f={f} set={setF} />
      </div>
      <div className="grid gap-2.5 lg:grid-cols-2">{rep.issues.map((i) => <IssueCard key={i.id} i={i} f={f} d={d} />)}</div>
      {!rep.issues.length && <P>No difficult placements were found. Keep the good habits above anyway.</P>}
      <MethodNote>{LK_NOTES[3]} {LK_NOTES[4]}</MethodNote>
    </div>
  );
}

function AreasTab({ rep, d }: { rep: LkReport; d: ReturnType<typeof useDone> }) {
  const [f, setF] = useState<Filter>("all");
  const [id, setId] = useState(LIFE_AREAS[0].id);
  const a = LIFE_AREAS.find((x) => x.id === id)!;
  const occ = a.houses.flatMap((h) => rep.byHouse[h - 1].map((p) => ({ h, p })));
  const key = a.planets.map((x) => rep.pos.find((p) => p.id === x)!);
  const worst = [...key, ...occ.map((o) => o.p)].some((p) => p.grade === "hard");
  const rems: Remedy[] = [
    ...key.flatMap((p) => (p.grade === "good" && !worst ? PLANET_REMEDIES[p.id].slice(0, 1) : PLANET_REMEDIES[p.id])),
    ...a.houses.flatMap((h) => HOUSE_TIPS[h - 1]),
  ].filter((r, i, arr) => arr.findIndex((x) => x.id === r.id) === i && (f === "all" || r.kind === f));
  return (
    <div className="grid gap-2.5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <Pane title="Choose a part of life" bodyClass="p-1">
        <ul>{LIFE_AREAS.map((x) => (
          <li key={x.id}><button type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)} className={cn("w-full rounded px-2.5 py-1.5 text-left text-[12.5px] font-semibold text-[var(--st-ink)]", x.id === id ? "bg-[var(--st-accent)] text-white" : "hover:bg-[var(--st-head)]")}>{x.label}</button></li>
        ))}</ul>
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane title={`${a.label} · what your chart shows`} bodyClass="grid gap-2 p-2.5">
          <P>{a.note}</P>
          {occ.length ? occ.map(({ h, p }) => <P key={p.id}><b>{nameOf(p.id)} in house {h}:</b> {p.result}</P>) : <P>No planet sits in these houses, so the planets below carry the story.</P>}
          {key.map((p) => <P key={p.id}><b>{nameOf(p.id)} (significator) in house {p.house}:</b> {p.result}</P>)}
          <Tone tone={worst ? "bad" : "good"}>{worst ? "Gentle remedies below may help" : "Mostly supportive: keep the habits below"}</Tone>
        </Pane>
        <Pane title="Remedies for this area" right={<FilterBar f={f} set={setF} />} bodyClass="p-2.5">
          <ul className="divide-y divide-[var(--st-line)]/40">{rems.map((r) => <RemedyRow key={r.id} r={r} done={d.done} toggle={d.toggle} />)}</ul>
        </Pane>
      </div>
    </div>
  );
}

function DebtsTab({ rep, d }: { rep: LkReport; d: ReturnType<typeof useDone> }) {
  const sleepers = rep.pos.filter((p) => p.sleeping);
  return (
    <div className="grid gap-2.5 lg:grid-cols-2">
      <Pane title="Debts (Rin) in your chart" bodyClass="grid gap-2 p-2.5">
        {rep.debts.length ? rep.debts.map((x) => (
          <div key={x.name} className="rounded border border-[var(--st-line)] p-2">
            <p className="text-[13px] font-bold text-[var(--st-ink)]">{x.name}</p><p className="text-[12px] opacity-75">{x.why}</p>
            <ul className="mt-1 divide-y divide-[var(--st-line)]/40">{x.remedies.map((r) => <RemedyRow key={r.id} r={r} done={d.done} toggle={d.toggle} />)}</ul>
          </div>
        )) : <P>None of the three commonly quoted debts (Pitri, Matri, Stri) shows in this chart.</P>}
      </Pane>
      <Pane title="Sleeping planets (Soya hua)" bodyClass="grid gap-2 p-2.5">
        {sleepers.length ? sleepers.map((p) => (
          <div key={p.id} className="rounded border border-[var(--st-line)] p-2">
            <p className="text-[13px] font-bold text-[var(--st-ink)]">{nameOf(p.id)} · house {p.house}</p>
            <p className="text-[12px] opacity-75">Looks at houses {p.looks.join(", ")}, all empty.</p>
            <p className="mt-1 text-[12.5px]">To wake it, do its simple remedies:</p>
            <ul className="divide-y divide-[var(--st-line)]/40">{PLANET_REMEDIES[p.id].slice(0, 2).map((r) => <RemedyRow key={r.id} r={r} done={d.done} toggle={d.toggle} />)}</ul>
          </div>
        )) : <P>Every planet has another planet in a house it looks at, so none is sleeping.</P>}
        <MethodNote>{LK_NOTES[2]}</MethodNote>
      </Pane>
    </div>
  );
}

function TimelineTab({ rep, age }: { rep: LkReport; age: number }) {
  const rows = [...rep.pos].sort((a, b) => MATURITY[a.id] - MATURITY[b.id]);
  const st = (id: LkPos["id"]) => (age > MATURITY[id] + 1 ? "Past" : age >= MATURITY[id] - 1 ? "Present" : "Future");
  const groups: ("Past" | "Present" | "Future")[] = ["Past", "Present", "Future"];
  return (
    <div className="grid gap-2.5">
      <div className="grid gap-2.5 md:grid-cols-3">
        {groups.map((g) => (
          <Pane key={g} title={`${g}${g === "Present" ? ` · age ${age}` : ""}`} bodyClass="grid gap-2 p-2.5">
            {rows.filter((p) => st(p.id) === g).map((p) => (
              <div key={p.id} className="rounded border border-[var(--st-line)] p-2">
                <p className="flex items-center justify-between text-[13px] font-bold text-[var(--st-ink)]"><span>{nameOf(p.id)} · house {p.house}</span><span className="text-[11px] font-semibold opacity-70">age {MATURITY[p.id]}</span></p>
                <p className="mt-0.5 text-[12.5px] text-[var(--st-ink)]/85">{g === "Past" ? "Its results began to show: " : g === "Present" ? "Its results are active now: " : "Its results come into force: "}{p.result}</p>
                {g !== "Past" && p.grade !== "good" && <p className="mt-1 text-[12px] font-semibold text-[var(--st-accent)]">Start now: {PLANET_REMEDIES[p.id][0].text}</p>}
              </div>
            ))}
            {!rows.some((p) => st(p.id) === g) && <P>No planet's maturity age falls here.</P>}
          </Pane>
        ))}
      </div>
      <MethodNote>Lal Kitab says each planet gives its full results at a set age: Jupiter 16, Sun 22, Moon 24, Venus 25, Mars 28, Mercury 32, Saturn 36, Rahu 42, Ketu 48. A planet is shown as Present within a year of that age. The annual (Varsha) table of Lal Kitab is not included. This is guidance for reflection, not a prediction you must accept.</MethodNote>
    </div>
  );
}

export default function LalKitabStudio() {
  const nav = useNavigate();
  const { tab, go } = useShellTab<TabId>(TABS, "kundli");
  const S = useBirthStudio("/software/lalkitab", { defaultTab: "kundli", appName: "Lal Kitab Studio", tab });
  const { birth } = S;
  const data = useComputedChart(birth, DEFAULT_SETTINGS);
  const [help, setHelp] = useState(false);
  const c = data?.chart ?? null;
  const rep = useMemo(() => (c ? lalKitab(c) : null), [c]);
  const d = useDone(birth ? `${birth.name}-${birth.date}-${birth.time}` : "none");
  const age = c ? Math.max(0, Math.floor((Date.now() - c.date.getTime()) / (365.2425 * 86400000))) : 0;
  const tz = birth && birth.tzMode === "zone" ? birth.tz : undefined;
  const print = () => window.print();

  let content: ReactNode;
  if (!c || !rep || !birth) content = S.welcome("Enter birth details to open your Lal Kitab Kundli with its remedies. Everything is calculated in your browser.");
  else if (tab === "kundli") content = <Kundli c={c} rep={rep} name={birth.name} born={`${formatDate(c.date, tz)} ${birth.timeUnknown ? "" : birth.time}`} tz={tz} />;
  else if (tab === "planets") content = <PlanetsTab rep={rep} />;
  else if (tab === "remedies") content = <RemediesTab rep={rep} d={d} />;
  else if (tab === "areas") content = <AreasTab rep={rep} d={d} />;
  else if (tab === "debts") content = <DebtsTab rep={rep} d={d} />;
  else content = <TimelineTab rep={rep} age={age} />;

  const menus: ShellMenu[] = [
    { label: "File", items: [...S.fileMenu.slice(0, 4), { label: "Print", icon: Printer, disabled: !birth, onSelect: print }, ...S.fileMenu.slice(6)] },
    { label: "Read", items: TABS.map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Help", items: [
      { label: "How to use Lal Kitab Studio", icon: Info, onSelect: () => setHelp(true) },
      { label: "Jyotish Studio (natal)", onSelect: () => nav(`/software/astrology${window.location.search}`) },
      { label: "All software", onSelect: () => nav("/software") },
      { label: "Astro Prophecies home", onSelect: () => nav("/") },
    ] },
  ];

  return (
    <SoftwareShell app="Lal Kitab Studio" docTitle={birth?.name} vars={VARS} menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      mark={<BookOpen className="h-5 w-5 text-[var(--st-title-ink)]" aria-hidden />}
      toolbar={<>{S.toolbar}<ToolSep /><ToolBtn icon={Printer} label="Print" onClick={print} disabled={!birth} /></>}
      printHeader={birth && <p className="mt-1 text-sm"><b>{birth.name || "Chart"}</b> · Lal Kitab · born {birth.date} {birth.time} · {birth.place}</p>}
      status={c ? <><span>Lal Kitab fixed houses · sidereal (Lahiri)</span><span className="hidden sm:inline">· age {age}</span></> : <span>No chart open</span>}
      disclaimer={disclaim("Lal Kitab remedies are traditional and for reflection and good conduct. They are not a guarantee and never replace medical, legal or financial advice.")}
      dialogs={<>{S.dialogs}<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Lal Kitab Studio" lines={[
        "Lal Kitab Kundli shows your chart with Aries always as house 1, the way Lal Kitab reads it, plus each planet's state.",
        "Planets in Houses explains each planet's result in its house.",
        "My Remedies lists every matter found in your chart with remedies marked Free (cost nothing) or Paid (a small purchase or donation). Tick them off as you do them.",
        "Life Areas lets you pick career, marriage, money, health and more, and see the related planets and remedies.",
        "Debts & Sleeping shows ancestral debts and planets that are asleep, with how to wake them.",
        "Past, Present and Future places each planet on its maturity age.",
      ]} /></>}>
      {content}
    </SoftwareShell>
  );
}
