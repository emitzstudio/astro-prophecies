import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronRight } from "lucide-react";
import { planet } from "@/lib/astro/engine";
import { PLANET_NAMES, SIGNS } from "@/lib/astro/constants";
import { VARGAS, vimshottari, detectYogas, dashaChildren, type DashaPeriod } from "@/lib/astro/vedic";
import { DASHA_SYSTEMS, SIGN_LEVELS, SUDARSHANA_LEVELS, runDasha, runningPath, type DashaRun, type GPeriod } from "@/lib/astro/dashas";
import { extendedYogas } from "@/lib/astro/yogas-extra";
import { judgeTajik, type Verdict } from "@/lib/astro/prashna";
import { ChakrasView } from "./Chakras";
import { ChartView, type ChartStyle } from "@/components/charts/ChartView";
import { chartFor } from "@/components/kundli/Sections";
import { Pane, StatusBadge } from "./ui";
import { chartTitle, makeFmt, relabel } from "./prefs";
import type { StudioCtx } from "./KundliTab";
import { cn } from "@/lib/utils";

/* ───────── b) All divisional charts ───────── */
export function DivisionalTab({ c, prefs }: StudioCtx) {
  const style: ChartStyle = prefs.style2 === "same" ? prefs.style : prefs.style2;
  const s = style === "wheel" ? "north" : style;
  const first = c.timeKnown ? "Lagna" : "Chandra Lagna";
  const ids = [...VARGAS.map((v) => v.id), "Chalit"];
  return (
    <div>
      <p className="mb-2 text-[12px] text-[var(--st-ink)]/70">All 16 Shodashavarga charts plus Bhava Chalit, Parashari method. Click a sign to rotate; double-click a house or planet to ask the AI.{!c.timeKnown && " Without a birth time each chart starts from the Moon's sign."}</p>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {ids.map((id) => {
          const ch = chartFor(c, id);
          const t = chartTitle(id);
          return (
            <Pane key={id} brand title={t} label={t} bodyClass="p-1">
              <div className="aspect-square w-full">
                {ch.available
                  ? <ChartView compact style={s} bodies={relabel(ch.bodies, prefs.labels)} ascSign={ch.ascSign} ascLon={null} firstLabel={first} centerTitle={ch.title} ask={id} className="h-full w-full" />
                  : <p className="flex h-full items-center justify-center px-2 text-center text-[11.5px] text-[var(--st-ink)]/70">Needs a known birth time.</p>}
              </div>
            </Pane>
          );
        })}
      </div>
    </div>
  );
}

/* ───────── c) Dasha systems ───────── */
export { DASHA_SYSTEMS };

const LEVEL_SHORT = ["MD", "AD", "PD", "SD", "PR"];

/** One period in the drill-down: full label, short label for the trail, dates and lazy sub-periods. */
interface DItem { label: string; short: string; start: Date; end: Date; kids?: () => DItem[] }

/**
 * Same drill-down as the Main Kundli Mahadasha pane: the trail at the top steps back, each row
 * shows the lord with its dates, clicking a row opens its sub-periods, and the running period is
 * highlighted at every level. No + / − toggles.
 */
function DashaDrill({ items, levels, now, fmt, footer }: { items: DItem[]; levels: string[]; now: Date; fmt: (d: Date) => string; footer?: string }) {
  const [path, setPath] = useState<number[]>([]);
  const chain: DItem[] = [];
  let list = items;
  for (const i of path) {
    const p = list[i];
    if (!p?.kids) break;
    chain.push(p);
    list = p.kids();
  }
  const depth = chain.length;
  const last = depth >= Math.min(levels.length, LEVEL_SHORT.length) - 1;
  const lvl = (i: number) => LEVEL_SHORT[i] ?? levels[i];
  return (
    <div className="flex flex-col rounded border border-[var(--st-line)]/70">
      <nav aria-label="Dasha level" className="flex flex-wrap items-center gap-x-0.5 gap-y-0.5 border-b border-[var(--st-line)]/60 px-1.5 py-1 text-[11.5px]">
        <button type="button" onClick={() => setPath([])} disabled={!depth}
          className={cn("rounded px-1 font-bold", depth ? "text-[var(--st-accent)] hover:bg-[var(--st-head)]" : "text-[var(--st-ink)]")}>{lvl(0)}</button>
        {chain.map((p, i) => (
          <span key={i} className="flex items-center gap-0.5">
            <ChevronRight className="h-3 w-3 opacity-40" aria-hidden />
            <button type="button" onClick={() => setPath(path.slice(0, i + 1))} disabled={i === depth - 1} title={`${p.label} ${levels[i]}`}
              className={cn("rounded px-1 font-bold", i < depth - 1 ? "text-[var(--st-accent)] hover:bg-[var(--st-head)]" : "text-[var(--st-ink)]")}>{p.short}</button>
          </span>
        ))}
        <span className="ml-auto pl-1 text-[10px] font-bold uppercase tracking-wider text-[var(--st-ink)]/55">{levels[depth]}</span>
      </nav>
      <ol className="max-h-[62vh] overflow-auto py-0.5 [scrollbar-width:thin]" aria-label={`${levels[depth]} periods`}>
        {list.map((p, i) => {
          const on = p.start <= now && now < p.end;
          const open = !last && !!p.kids;
          const lbl = depth ? [...chain.map((x) => x.short), p.short].join(" › ") : p.label;
          return (
            <li key={`${depth}-${i}`}>
              <button type="button" disabled={!open} onClick={() => setPath([...path, i])}
                title={`${p.label} ${levels[depth]}: ${fmt(p.start)} to ${fmt(p.end)}${open ? ". Click for its sub-periods" : ""}`}
                className={cn("group flex w-full items-center gap-2 px-2 py-1 text-left text-[12.5px] tabular-nums text-[var(--st-ink)] transition-colors disabled:cursor-default",
                  on ? "bg-[var(--st-accent)]/12 font-semibold" : "hover:bg-[var(--st-head)]")}>
                <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rounded-full", on ? "bg-[var(--st-accent)]" : "bg-transparent")} />
                <span className="min-w-0 flex-1 truncate"><span className="font-semibold">{lbl}</span></span>
                <span className="shrink-0 text-[12px] opacity-80">{fmt(p.start)} – {fmt(p.end)}</span>
                {open ? <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-30 transition-opacity group-hover:opacity-70" aria-hidden /> : <span className="w-3.5 shrink-0" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ol>
      {footer && <p className="border-t border-[var(--st-line)]/50 px-2 py-1 text-[10.5px] text-[var(--st-ink)]/55">{footer}</p>}
    </div>
  );
}

const vimItem = (p: DashaPeriod, depth: number): DItem => ({
  label: PLANET_NAMES[p.lord], short: PLANET_NAMES[p.lord].slice(0, 2), start: p.start, end: p.end,
  kids: depth < 4 ? () => dashaChildren(p).map((k) => vimItem(k, depth + 1)) : undefined,
});
const genItem = (p: GPeriod, run: DashaRun, depth: number): DItem => ({
  label: p.label, short: p.label.split(" (")[0], start: p.start, end: p.end,
  kids: depth < 4 ? () => run.children(p).map((k) => genItem(k, run, depth + 1)) : undefined,
});

export function DashaTab({ c, prefs, tz }: StudioCtx) {
  const [sys, setSys] = useState("vimshottari");
  const v = useMemo(() => vimshottari(c), [c]);
  const run = useMemo(() => (sys === "vimshottari" ? null : runDasha(c, sys)), [c, sys]);
  const now = useMemo(() => new Date(), []);
  const fmt = makeFmt(prefs.dateFmt, tz);
  const meta = DASHA_SYSTEMS.find((d) => d.id === sys)!;
  const levels = ["chara", "sthira", "narayana", "kalachakra"].includes(sys) ? SIGN_LEVELS : sys === "sudarshana" ? SUDARSHANA_LEVELS : ["Maha", "Antar", "Pratyantar", "Sookshma", "Prana"];
  const path = run ? runningPath(run, now) : [];
  const visible = run ? run.periods.filter((p) => p.end.getTime() > c.date.getTime() && p.start.getTime() < c.date.getTime() + 120 * 365.25 * 86400000) : [];
  return (
    <div className="grid gap-2.5 lg:grid-cols-[240px_minmax(0,1fr)]">
      <Pane title={`Dasha systems (${DASHA_SYSTEMS.length})`} bodyClass="p-1">
        <ul role="listbox" aria-label="Dasha system" className="max-h-[70vh] overflow-auto">
          {DASHA_SYSTEMS.map((d) => (
            <li key={d.id}>
              <button role="option" aria-selected={d.id === sys} onClick={() => setSys(d.id)}
                className={cn("flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[12.5px] text-[var(--st-ink)] transition-colors", d.id === sys ? "bg-[var(--st-accent)]/12 font-bold" : "hover:bg-[var(--st-head)]")}>
                <span className="min-w-0 flex-1"><span className="block truncate">{d.name}</span><span className="block truncate text-[10.5px] font-normal opacity-60">{d.kind}</span></span>
                {d.state !== "ready" && <span className="text-[10px] font-semibold opacity-50">Soon</span>}
              </button>
            </li>
          ))}
        </ul>
      </Pane>
      {sys === "vimshottari" ? (
        <Pane wid="dasha" title={`${meta.name} dasha · 5 levels`} bodyClass="p-2">
          <div className="mb-2 flex flex-wrap items-center gap-3 text-[11.5px] text-[var(--st-ink)]/70">
            <span>Click a period to open its sub-periods · Maha → Antar → Pratyantar → Sookshma → Prana</span>
            <span className="ml-auto">Balance at birth: {PLANET_NAMES[v.balance.lord]} {v.balance.years.toFixed(2)} y · from {fmt(v.periods[0].start)}</span>
          </div>
          <DashaDrill key={`vim-${c.date.getTime()}`} items={v.periods.map((p) => vimItem(p, 0))} levels={["Maha", "Antar", "Pratyantar", "Sookshma", "Prana"]} now={now} fmt={fmt} />
          <p className="mt-2 text-[11px] text-[var(--st-ink)]/60">Starts from the Moon's nakshatra ({PLANET_NAMES[planet(c, "Mo").nakLord]}), 365.25-day years. A few minutes of birth-time error shifts the dates; Prana periods last hours to days.</p>
        </Pane>
      ) : run ? (
        <Pane wid="dasha" title={`${meta.name} dasha · 5 levels`} bodyClass="p-2">
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[var(--st-ink)]/75">
            <span>{levels.join(" → ")}</span>
            {run.balance && <span className="ml-auto">Balance: {run.balance}</span>}
          </div>
          {path.length > 0 && (
            <p className="mb-2 rounded border border-[var(--st-line)] bg-[var(--st-head)]/50 px-2 py-1.5 text-[12px] text-[var(--st-ink)]">
              <b>Running now:</b> {path.map((p) => p.label.split(" (")[0]).join(" › ")} <span className="opacity-70">(until {fmt(path[path.length - 1].end)})</span>
            </p>
          )}
          {run.applicability && <p className="mb-2 text-[11.5px] text-[var(--st-ink)]/75">{run.applicability}</p>}
          <DashaDrill key={`${sys}-${c.date.getTime()}`} items={visible.map((p) => genItem(p, run, 0))} levels={levels} now={now} fmt={fmt} />
          <p className="mt-2 text-[11px] text-[var(--st-ink)]/60"><b>Method:</b> {run.note}{!c.timeKnown && " Birth time unknown: sign-based dashas use the Moon's sign as Lagna and are approximate."}</p>
        </Pane>
      ) : (
        <Pane wid="dasha" title={`${meta.name} dasha`} bodyClass="p-4">
          <StatusBadge>Soon</StatusBadge>
          <p className="mt-2 max-w-xl text-[13px] text-[var(--st-ink)]/80">{meta.soonWhy}</p>
          <p className="mt-2 max-w-xl text-[12.5px] text-[var(--st-ink)]/70">We would rather show nothing than dates that may be wrong. Eleven systems are ready meanwhile.</p>
          <button onClick={() => setSys("chara")} className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--st-accent)] hover:underline">Open Chara dasha <ArrowRight className="h-3.5 w-3.5" /></button>
        </Pane>
      )}
    </div>
  );
}

/* ───────── d) Chakras ───────── */
export function ChakrasTab({ c, prefs }: StudioCtx) {
  return <ChakrasView c={c} prefs={prefs} />;
}

/* ───────── e) Yogas ───────── */
const TAJIK_MEANING: Record<string, string> = {
  Ikkabala: "The whole sky leans in your favour — a supportive time to act.",
  Induvara: "Planets are weakly placed — expect slow support and keep plans flexible.",
  Ithasala: "The two significators are coming together: the matter can be achieved.",
  Ishrafa: "The aspect has separated: the chance may have passed or needs a fresh start.",
  "Tambira (future Ithasala)": "Success after a change — of place, plan or circumstance.",
  Nakta: "A go-between (friend, agent, broker) can carry the matter through.",
  Yamaya: "A senior or influential person can bring both sides together.",
  Manau: "A spoiler or rival may block the result — protect your plans.",
  Kamboola: "The Moon adds strength — public or emotional support helps.",
  Khallasara: "The Moon is void — momentum may fade; follow up actively.",
  Radda: "The promise is there but delivery is blocked or reversed — check details.",
  "Duphali-kuttha": "A strong partner can carry a weaker position to success.",
  Kuttha: "Strength to act: one significator is well placed in an angle.",
  Durapha: "A significator is weak — loss of control; reduce risk.",
};
const QUESTION_HOUSES: [number, string][] = [
  [1, "Self, health, general"], [2, "Money, savings, family"], [3, "Siblings, short trips, courage"], [4, "Home, property, vehicle, mother"], [5, "Children, studies, romance"], [6, "Illness recovery, disputes, service"],
  [7, "Marriage, partnership, business deal"], [9, "Long journey, father, higher learning"], [10, "Job, promotion, career"], [11, "Gains, wishes, income"], [12, "Foreign stay, expenses"],
];
const VERDICT_LABEL: Record<Verdict, string> = { yes: "Strongly favourable", likely: "Favourable", mixed: "Mixed", unlikely: "Unfavourable", unclear: "Unclear" };

export function TajikPanel({ c }: { c: StudioCtx["c"] }) {
  const [house, setHouse] = useState(10);
  const j = useMemo(() => judgeTajik(c, house), [c, house]);
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Pane title="Tajik yogas for the question" bodyClass="p-2">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[12.5px] text-[var(--st-ink)]">
          <label htmlFor="tj-house" className="font-semibold">Question about</label>
          <select id="tj-house" value={house} onChange={(e) => setHouse(Number(e.target.value))} className="rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-1 text-[12.5px]">
            {QUESTION_HOUSES.map(([h, l]) => <option key={h} value={h}>House {h} — {l}</option>)}
          </select>
          <span className="opacity-70">Lagna lord {PLANET_NAMES[j.lagnaLord]} · karya lord {PLANET_NAMES[j.karyaLord]} ({SIGNS[j.karyaSign]})</span>
        </div>
        <ul className="grid gap-1.5 md:grid-cols-2">
          {j.yogas.map((y) => (
            <li key={y.name} className={cn("rounded border p-2 text-[12.5px] text-[var(--st-ink)]", y.present ? (y.effect === "good" ? "border-teal/50 bg-teal/5" : "border-[var(--st-accent)]/50 bg-[var(--st-accent)]/5") : "border-[var(--st-line)] opacity-70")}>
              <p className="flex items-center justify-between gap-2"><b>{y.name}</b><span className={cn("text-[10px] font-bold uppercase", y.present ? (y.effect === "good" ? "text-teal" : "text-[var(--st-accent)]") : "opacity-60")}>{y.present ? (y.effect === "good" ? "Helps" : "Blocks") : "Absent"}</span></p>
              <p className="mt-0.5 text-[11.5px] opacity-75">{y.rule}</p>
              <p className="mt-1">{y.detail}</p>
              {y.present && TAJIK_MEANING[y.name] && <p className="mt-1 font-semibold">For this question: {TAJIK_MEANING[y.name]}</p>}
            </li>
          ))}
        </ul>
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane title="Overall reading" bodyClass="p-3 text-[12.5px] text-[var(--st-ink)]">
          <p className="text-[15px] font-bold">{VERDICT_LABEL[j.verdict]}</p>
          <ul className="mt-2 list-disc space-y-1 pl-4">{j.reasons.slice(0, 6).map((r) => <li key={r}>{r}</li>)}</ul>
          <p className="mt-2 text-[11.5px] opacity-70">Tajik yogas are read for a question chart (cast for the moment the question is asked — use Chart › Chart for now). Applied to a birth chart they describe tendencies, not answers. For reflection only; never for health, legal or money decisions.</p>
        </Pane>
        <Link to="/software/prashna" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--st-accent)] hover:underline">Full Prashna (horary) page <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
    </div>
  );
}

export function VedicPanel({ c }: { c: StudioCtx["c"] }) {
  const base = useMemo(() => detectYogas(c), [c]);
  const ext = useMemo(() => extendedYogas(c), [c]);
  const [showAll, setShowAll] = useState(false);
  const [cat, setCat] = useState("All");
  const all = [
    ...base.map((y) => ({ name: y.name, category: y.category, present: y.present, rule: y.rule, detail: y.detail, prediction: "", tone: (y.category === "Dosha" || y.name.startsWith("Kemadruma") ? "hard" : "good") as "good" | "mixed" | "hard", needsTime: false })),
    ...ext,
  ];
  const cats = ["All", ...new Set(all.map((y) => y.category))];
  const list = all.filter((y) => (showAll || y.present) && (cat === "All" || y.category === cat));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[var(--st-ink)]">
        <span className="font-semibold">{all.filter((y) => y.present).length} of {all.length} yogas present</span>
        <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className="rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-1 text-[12.5px]">{cats.map((x) => <option key={x}>{x}</option>)}</select>
        <label className="ml-auto flex items-center gap-1.5"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="accent-[var(--st-accent)]" /> Show absent too</label>
      </div>
      <div className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
        {list.map((y) => (
          <Pane key={y.name} label={y.name} title={<>{y.name} <span className="ml-1 font-semibold normal-case tracking-normal opacity-60">{y.category}</span></>}
            right={y.present ? <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px text-[10px] font-bold uppercase", y.tone === "hard" ? "bg-[#FFD3A8]/20 text-[#FFD3A8] ring-1 ring-[#FFD3A8]/40" : "bg-[#A6F0C0]/20 text-[#A6F0C0] ring-1 ring-[#A6F0C0]/45")}><Check className="h-3 w-3" />Present</span> : <span className="text-[10px] font-semibold opacity-75">Absent</span>}
            bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
            <p><span className="font-semibold">Rule:</span> {y.rule}</p>
            <p className="mt-1 opacity-80">{y.detail}</p>
            {y.present && y.prediction && <p className="mt-1.5 rounded bg-[var(--st-head)]/60 px-2 py-1.5"><span className="font-semibold">Prediction:</span> {y.prediction}</p>}
            {y.needsTime && !c.timeKnown && <p className="mt-1 text-[11px] text-[var(--st-accent)]">Needs a birth time; counted from the Moon here.</p>}
          </Pane>
        ))}
      </div>
      <p className="text-[11px] text-[var(--st-ink)]/60">Predictions are short, original summaries of traditional meanings. A yoga works through the dashas of the planets that form it and is weakened by combustion, debility or affliction. Reflection, not a forecast.</p>
    </div>
  );
}

export function YogasTab({ c }: StudioCtx) {
  const [sub, setSub] = useState<"vedic" | "tajik">("vedic");
  return (
    <div>
      <div role="tablist" aria-label="Yoga families" className="mb-2.5 flex gap-1">
        {([["vedic", "Vedic Jyotish yogas"], ["tajik", "Tajik yogas"]] as const).map(([id, l]) => (
          <button key={id} role="tab" aria-selected={sub === id} onClick={() => setSub(id)}
            className={cn("rounded-full border px-3.5 py-1 text-[12.5px] font-semibold transition-colors", sub === id ? "border-[var(--st-ink)] bg-[var(--st-ink)] text-[var(--st-pane)]" : "border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)] hover:border-[var(--st-ink)]/50")}>{l}</button>
        ))}
      </div>
      {sub === "vedic" ? <VedicPanel c={c} /> : <TajikPanel c={c} />}
    </div>
  );
}
