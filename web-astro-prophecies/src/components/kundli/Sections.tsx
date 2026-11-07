import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ChevronDown, Check, Minus, LayoutGrid, Square } from "lucide-react";
import type { ChartData } from "@/lib/astro/engine";
import { planet } from "@/lib/astro/engine";
import {
  SIGNS, SIGN_SHORT, NAKSHATRAS, PLANET_NAMES, PLANET_SANSKRIT, VEDIC_PLANETS, SEVEN_PLANETS, formatDeg, signOf, degInSign, type PlanetId,
} from "@/lib/astro/constants";
import { VARGAS, vargaChart, vimshottari, currentDasha, dashaChildren, DASHA_LEVELS, chalitHouses, detectYogas, ashtakavarga, partialShadbala, charaKarakas, arudhaLagna, kpLords, type DashaPeriod } from "@/lib/astro/vedic";
import { yogaSlug, yogaBySlug } from "@/data/yogas";
import { formatDate } from "@/lib/astro/time";
import { ChartView, NorthValueChart, type ChartStyle } from "@/components/charts/ChartView";
import { PLANET_COLOR } from "@/lib/astro/planet-colors";
import { cn } from "@/lib/utils";

export const vedicBodies = (c: ChartData) =>
  c.planets.filter((p) => VEDIC_PLANETS.includes(p.id)).map((p) => ({ id: p.id, label: p.id, lon: p.lon, retro: p.retro && p.id !== "Ra" && p.id !== "Ke" }));

export function Panel({ title, children, note, className }: { title?: string; children: React.ReactNode; note?: React.ReactNode; className?: string }) {
  return (
    <section className={cn("card-cream p-5 sm:p-6", className)}>
      {title && <h3 className="mb-4 font-display text-2xl font-semibold text-plum">{title}</h3>}
      {children}
      {note && <p className="mt-4 text-xs leading-relaxed text-plum/65">{note}</p>}
    </section>
  );
}

export function TimeUnknownNote() {
  return <p className="rounded-lg border border-saffron/40 bg-saffron/10 px-3 py-2 text-sm text-plum">Birth time unknown — calculated for local noon. Lagna and houses are withheld; the chart uses the Moon's sign as the 1st house (Chandra Lagna).</p>;
}

export function PlanetsTable({ c }: { c: ChartData }) {
  return (
    <div className="overflow-x-auto">
      <table className="table-cream w-full min-w-[640px]">
        <caption className="sr-only">Planetary positions</caption>
        <thead>
          <tr><th>Graha</th><th>Sign</th><th>Degree</th><th>Nakshatra</th><th>Pada</th><th>Star lord</th>{c.timeKnown && <th>House</th>}<th>Status</th></tr>
        </thead>
        <tbody>
          {c.timeKnown && (
            <tr className="bg-saffron/5">
              <td className="font-semibold text-magenta">Lagna</td>
              <td>{SIGNS[signOf(c.ascendant)]}</td>
              <td className="tabular-nums">{formatDeg(degInSign(c.ascendant))}</td>
              <td colSpan={3}>{NAKSHATRAS[Math.floor(c.ascendant / (360 / 27))]}</td>
              <td>1</td><td>—</td>
            </tr>
          )}
          {c.planets.filter((p) => VEDIC_PLANETS.includes(p.id)).map((p) => (
            <tr key={p.id}>
              <td><span aria-hidden className="mr-2 inline-block h-3 w-3 rounded-full align-middle ring-1 ring-black/15" style={{ background: PLANET_COLOR[p.id].bg }} /><span className="font-semibold">{PLANET_NAMES[p.id]}</span> <span className="text-xs text-plum/60">{PLANET_SANSKRIT[p.id]}</span></td>
              <td>{SIGNS[p.sign]}</td>
              <td className="tabular-nums">{formatDeg(p.deg)}</td>
              <td>{NAKSHATRAS[p.nakshatra]}</td>
              <td>{p.pada}</td>
              <td>{PLANET_NAMES[p.nakLord]}</td>
              {c.timeKnown && <td>{c.houseOf[p.id]}</td>}
              <td className="text-xs">
                {[p.retro && p.id !== "Ra" && p.id !== "Ke" ? "Retrograde" : "", p.dignity].filter(Boolean).join(" · ") || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type ChartPick = string; // "D1".."D60" or "Chalit"
const PICKS: { id: ChartPick; label: string }[] = [
  ...VARGAS.map((v) => ({ id: v.id, label: `${v.id} · ${v.name}` })),
  { id: "Chalit", label: "D1-Chalit · Bhava Chalit" },
];
const GRID_DEFAULT: ChartPick[] = ["D1", "D9", "D10", "D7", "D3", "D12", "D60", "Chalit"];

const inSign = (x: number) => ((x % 30) + 30) % 30;

export function chartFor(c: ChartData, id: ChartPick) {
  if (id === "Chalit") {
    const ch = chalitHouses(c);
    const asc = signOf(c.ascendant);
    // Placed in its bhava; the degree shown is the planet's own degree in its sign.
    const bodies = VEDIC_PLANETS.map((pid) => ({ id: pid, label: pid, lon: ((asc + ch.houses[pid] - 1) % 12) * 30 + inSign(planet(c, pid).lon) }));
    return { bodies, ascSign: asc, title: "Chalit", theme: "planets placed by bhava (Sripati sandhis) rather than by sign", available: c.timeKnown };
  }
  const meta = VARGAS.find((x) => x.id === id) ?? VARGAS[0];
  const v = vargaChart(c, meta.division);
  // Degree in the varga sign: the usual linear expansion, (longitude × division) mod 30.
  const bodies = VEDIC_PLANETS.map((pid) => ({ id: pid, label: pid, lon: v.signs[pid] * 30 + inSign(planet(c, pid).lon * meta.division) }));
  return { bodies, ascSign: c.timeKnown ? v.ascSign : v.signs.Mo, title: meta.id, theme: meta.theme.toLowerCase(), available: true };
}

function ChartTitleSelect({ value, onChange, id }: { value: ChartPick; onChange: (v: ChartPick) => void; id: string }) {
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">Choose chart</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full cursor-pointer appearance-none rounded-lg border border-gold/50 bg-white/70 py-1.5 pl-3 pr-8 font-display text-lg font-semibold text-plum focus:outline-none focus:ring-2 focus:ring-magenta/40">
        {PICKS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/60" aria-hidden />
    </div>
  );
}

function GridOfEight({ c, style, ask }: { c: ChartData; style: ChartStyle; ask?: boolean }) {
  const [picks, setPicks] = useState<ChartPick[]>(GRID_DEFAULT);
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {picks.map((pk, i) => {
        const ch = chartFor(c, pk);
        return (
          <div key={i} className="rounded-xl border border-gold/40 bg-white/50 p-3">
            <ChartTitleSelect id={`grid-${i}`} value={pk} onChange={(v) => setPicks((ps) => ps.map((x, j) => (j === i ? v : x)))} />
            <div className="mx-auto mt-2 aspect-square w-full max-w-[300px]">
              {ch.available
                ? <ChartView style={style === "wheel" ? "north" : style} bodies={ch.bodies} ascSign={ch.ascSign} ascLon={null} firstLabel={c.timeKnown ? "Lagna" : "Chandra Lagna"} centerTitle={ch.title} ask={ask ? (pk === "Chalit" ? "Chalit" : ch.title) : undefined} />
                : <p className="flex h-full items-center justify-center p-4 text-center text-sm text-plum/70">Bhava Chalit needs a known birth time.</p>}
            </div>
            <p className="mt-1 line-clamp-2 text-center text-xs text-plum/65">{ch.theme}</p>
          </div>
        );
      })}
    </div>
  );
}

export function DivisionalSection({ c, style, ask }: { c: ChartData; style: ChartStyle; ask?: boolean }) {
  const [mode, setMode] = useState<"single" | "grid">("single");
  const [pick, setPick] = useState<ChartPick>("D9");
  const ch = chartFor(c, pick);
  const isChalit = pick === "Chalit";
  const chalit = useMemo(() => (c.timeKnown ? chalitHouses(c) : null), [c]);
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Divisional view">
        {([["single", "One chart"], ["grid", "Top 8 on one screen"]] as const).map(([m, l]) => (
          <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m}
            className={cn("inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors", mode === m ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum hover:border-magenta")}>
            {m === "grid" ? <LayoutGrid className="h-4 w-4" aria-hidden /> : <Square className="h-4 w-4" aria-hidden />} {l}
          </button>
        ))}
        {mode === "grid" && <span className="text-xs text-plum/65">Tap any chart title to swap it for another division or Bhava Chalit.</span>}
      </div>

      {mode === "grid" ? <GridOfEight c={c} style={style} ask={ask} /> : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Divisional chart">
              {PICKS.map((x) => (
                <button key={x.id} onClick={() => setPick(x.id)} aria-pressed={pick === x.id}
                  className={cn("rounded-full border px-3 py-1 text-sm font-semibold transition-colors", pick === x.id ? "border-magenta bg-magenta text-white" : "border-gold/50 text-plum hover:border-magenta")}>
                  {x.id === "Chalit" ? "D1-Chalit" : x.id}
                </button>
              ))}
            </div>
            <h4 className="font-display text-2xl font-semibold text-plum">{PICKS.find((p) => p.id === pick)?.label}</h4>
            <p className="text-plum/75">{isChalit ? "Shows each graha in the bhava (house) it occupies by degree, using Sripati house divisions. A graha near a sign edge may shift house." : `Traditionally consulted for: ${ch.theme}.`}</p>
            <div className="mt-4 overflow-x-auto">
              <table className="table-cream w-full">
                <thead><tr><th>Graha</th><th>{isChalit ? "Rashi house" : `${ch.title} sign`}</th>{isChalit && <th>Chalit house</th>}</tr></thead>
                <tbody>
                  {!isChalit && c.timeKnown && <tr><td className="font-semibold text-magenta">Lagna</td><td>{SIGNS[ch.ascSign]}</td></tr>}
                  {VEDIC_PLANETS.map((id) => (
                    <tr key={id}>
                      <td>{PLANET_NAMES[id]}</td>
                      {isChalit
                        ? <><td>{c.signHouseOf[id]}</td><td className={cn(chalit && chalit.houses[id] !== c.signHouseOf[id] && "font-semibold text-magenta")}>{chalit ? chalit.houses[id] : "—"}</td></>
                        : <td>{SIGNS[signOf(ch.bodies.find((b) => b.id === id)!.lon)]}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!c.timeKnown && pick !== "D1" && <p className="mt-3 text-xs text-plum/65">Higher divisions and Chalit change quickly; with an unknown birth time they are indicative only.</p>}
          </div>
          <div className="mx-auto w-full max-w-[460px]">
            {ch.available
              ? <ChartView style={style} bodies={ch.bodies} ascSign={ch.ascSign} ascLon={null} firstLabel={c.timeKnown ? "Lagna" : "Chandra Lagna"} centerTitle={ch.title} ask={ask ? (isChalit ? "Chalit" : ch.title) : undefined} />
              : <Panel><p className="text-plum/80">Bhava Chalit needs a known birth time.</p></Panel>}
          </div>
        </div>
      )}
    </div>
  );
}

const LEVEL_SHORT = ["MD", "AD", "PD", "SD", "PrD"];

export function DashaNode({ p, level, path, now, tz }: { p: DashaPeriod; level: number; path: PlanetId[]; now: Date; tz?: string }) {
  const active = p.start <= now && now < p.end;
  const [open, setOpen] = useState(active && level < 2);
  const canOpen = level < 4;
  const chain = [...path, p.lord];
  const kids = open && canOpen ? dashaChildren(p) : [];
  const label = chain.map((l) => SHORT_NAME[l]).join(" › ");
  const col = PLANET_COLOR[p.lord];
  const row = (
    <>
      <span className="h-6 w-1.5 shrink-0 rounded-full" style={{ background: col.bg, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / .12)" }} aria-hidden />
      <span className="w-9 shrink-0 text-[10px] font-bold uppercase tracking-wider text-plum/45">{LEVEL_SHORT[level]}</span>
      <span className={cn("min-w-0 flex-1 truncate text-left", level === 0 ? "font-semibold text-plum" : "text-plum/90")} title={label}>
        {level === 0 ? PLANET_NAMES[p.lord] : label}
      </span>
      <span className="hidden text-sm tabular-nums text-plum/70 sm:inline">{formatDate(p.start, tz)} – {formatDate(p.end, tz)}</span>
      {active && <span className="rounded-full bg-saffron-deep px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Now</span>}
      {canOpen && <ChevronRight className={cn("h-4 w-4 shrink-0 text-plum/50 transition-transform", open && "rotate-90 text-magenta")} aria-hidden />}
    </>
  );
  const cls = cn("flex w-full items-center gap-2 rounded-lg py-1.5 pr-2 transition-colors", active ? "bg-saffron/12" : "hover:bg-muted/60");
  return (
    <li role="treeitem" aria-expanded={canOpen ? open : undefined} aria-level={level + 1} aria-selected={false}>
      {canOpen ? (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-label={`${open ? "Collapse" : "Expand"} ${label}`} className={cn(cls, "cursor-pointer")} style={{ paddingLeft: 6 + level * 20 }}>{row}</button>
      ) : (
        <div className={cls} style={{ paddingLeft: 6 + level * 20 }}>{row}</div>
      )}
      <div className="text-xs tabular-nums text-plum/65 sm:hidden" style={{ paddingLeft: 40 + level * 20 }}>{formatDate(p.start, tz)} – {formatDate(p.end, tz)}</div>
      {kids.length > 0 && <ul role="group">{kids.map((s) => <DashaNode key={s.start.getTime()} p={s} level={level + 1} path={chain} now={now} tz={tz} />)}</ul>}
    </li>
  );
}

const SHORT_NAME: Record<string, string> = { Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Merc", Ju: "Jup", Ve: "Ven", Sa: "Sat", Ra: "Rahu", Ke: "Ketu" };

export function DashaSection({ c, tz }: { c: ChartData; tz?: string }) {
  const v = useMemo(() => vimshottari(c), [c]);
  const now = useMemo(() => new Date(), []);
  const cur = useMemo(() => currentDasha(v.periods, now), [v, now]);
  const [key, setKey] = useState(0);
  const rows = [cur.md, cur.ad, cur.pd, cur.sd, cur.pr];
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Panel title="Vimshottari Dasha" note="Five levels: Maha → Antar → Pratyantar → Sookshma → Prana, using 365.25-day years. A few minutes' error in birth time shifts every date, and Prana periods last only hours to days.">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-plum/70">
          <span>Tap a period to open its sub-periods</span>
          <button onClick={() => setKey((k) => k + 1)} className="ml-auto font-semibold text-teal-deep hover:underline">Reset to current period</button>
        </div>
        <ul role="tree" aria-label="Vimshottari dasha periods" key={key} className="space-y-0.5">
          {v.periods.map((p) => <DashaNode key={p.start.getTime()} p={p} level={0} path={[]} now={now} tz={tz} />)}
        </ul>
      </Panel>
      <Panel title="Right now">
        <dl className="space-y-3">
          <div><dt className="eyebrow text-magenta">Balance at birth</dt><dd className="text-plum">{PLANET_NAMES[v.balance.lord]} — {v.balance.years.toFixed(2)} years</dd></div>
          {rows.map((r, i) => r && (
            <div key={i}><dt className="eyebrow text-magenta">{DASHA_LEVELS[i]}</dt><dd className="text-plum">{PLANET_NAMES[r.lord]} until {formatDate(r.end, tz)}{i >= 3 && ` ${r.end.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", timeZone: tz })}`}</dd></div>
          ))}
          {!cur.md && <dd className="text-plum/70">Outside the 120-year cycle.</dd>}
        </dl>
      </Panel>
    </div>
  );
}

export function YogaSection({ c }: { c: ChartData }) {
  const yogas = useMemo(() => detectYogas(c), [c]);
  const [showAll, setShowAll] = useState(false);
  const list = showAll ? yogas : yogas.filter((y) => y.present);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-plum/75">{yogas.filter((y) => y.present).length} of {yogas.length} checked combinations are present. Open any yoga to read what the classical texts say.</p>
        <label className="flex items-center gap-2 text-sm text-plum"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="accent-[hsl(var(--magenta))]" /> Show absent ones too</label>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((y) => {
          const slug = yogaSlug(y.name);
          const has = !!yogaBySlug(slug);
          const body = (
            <>
              <div className="flex items-start justify-between gap-3">
                <h4 className="font-display text-xl font-semibold text-plum group-hover:text-magenta">{y.name}</h4>
                <span className={cn("flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", y.present ? "bg-magenta/10 text-magenta" : "bg-muted text-plum/60")}>
                  {y.present ? <Check className="h-3 w-3" /> : <Minus className="h-3 w-3" />}{y.present ? "Present" : "Absent"}
                </span>
              </div>
              <p className="mt-1 text-sm text-plum/85"><span className="font-semibold">Rule:</span> {y.rule}</p>
              {y.detail && <p className="mt-1 text-sm text-plum/70">{y.detail}</p>}
              <p className="mt-2 flex items-center justify-between gap-2 text-xs text-plum/55">
                <span>Category: {y.category}</span>
                {has && <span className="inline-flex items-center gap-0.5 font-semibold text-teal-deep">Classical texts <ChevronRight className="h-3.5 w-3.5" /></span>}
              </p>
            </>
          );
          const cls = cn("group block rounded-xl border p-4 transition-colors", y.present ? "border-magenta/40 bg-white/70" : "border-border bg-white/30 opacity-80", has && "hover:border-magenta hover:bg-white");
          return has
            ? <Link key={y.name} to={`/yogas/${slug}`} state={{ from: "kundli" }} className={cls}>{body}</Link>
            : <article key={y.name} className={cls}>{body}</article>;
        })}
        {list.length === 0 && <p className="text-plum/70">None of the checked combinations is present.</p>}
      </div>
    </div>
  );
}

export function AshtakavargaSection({ c }: { c: ChartData }) {
  const a = useMemo(() => ashtakavarga(c), [c]);
  const [view, setView] = useState<"charts" | "table">("charts");
  if (!c.timeKnown) return <Panel><p className="text-plum/80">Ashtakavarga needs the Lagna, so it requires a known birth time.</p></Panel>;
  const total = a.sav.reduce((x, y) => x + y, 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Ashtakavarga view">
        {([["charts", "Chart view"], ["table", "Table view"]] as const).map(([m, l]) => (
          <button key={m} onClick={() => setView(m)} aria-pressed={view === m}
            className={cn("rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors", view === m ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum hover:border-magenta")}>{l}</button>
        ))}
        <span className="flex items-center gap-3 text-xs text-plum/70">
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#17703A]" /> supportive</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#B42318]" /> weaker</span>
        </span>
      </div>

      {view === "charts" ? (
        <>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Panel title="Sarvashtakavarga (SAV)" note={`Total ${total} bindus (always 337). House numbers are the signs; the large figure is the bindu count. 28+ is traditionally supportive.`}>
              <div className="mx-auto aspect-square w-full max-w-[420px]">
                <NorthValueChart ascSign={a.ascSign} values={a.sav} good={28} label="Sarvashtakavarga chart" />
              </div>
            </Panel>
            <Panel title="How to read it">
              <ul className="space-y-2 text-sm leading-relaxed text-plum/85">
                <li><span className="font-semibold">SAV</span> totals the bindus of all seven planets in each sign. Houses with 28 or more are traditionally read as supportive for transits; under 25 as needing patience.</li>
                <li><span className="font-semibold">BAV</span> (Bhinnashtakavarga) is each planet's own table, from 0 to 8 bindus per sign. 4 or more is read as favourable for that planet's transits through the sign.</li>
                <li>Charts follow the North Indian layout: the top diamond is your Lagna, and the small number in each house is the sign.</li>
              </ul>
            </Panel>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {SEVEN_PLANETS.map((id) => (
              <figure key={id} className="rounded-xl border border-gold/40 bg-white/50 p-3">
                <figcaption className="mb-2 flex items-baseline justify-between">
                  <span className="font-display text-lg font-semibold text-plum">{PLANET_NAMES[id]} BAV</span>
                  <span className="text-xs tabular-nums text-plum/60">Σ {a.bav[id].reduce((x, y) => x + y, 0)}</span>
                </figcaption>
                <div className="mx-auto aspect-square w-full max-w-[300px]">
                  <NorthValueChart ascSign={a.ascSign} values={a.bav[id]} good={4} label={`${PLANET_NAMES[id]} Bhinnashtakavarga`} />
                </div>
              </figure>
            ))}
          </div>
        </>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Panel title="Bhinnashtakavarga" note="Bindus per sign from each planet's table (Parashari). Totals per planet are fixed: Su 48, Mo 49, Ma 39, Me 54, Ju 56, Ve 52, Sa 39.">
            <div className="overflow-x-auto">
              <table className="table-cream w-full min-w-[620px] text-center">
                <thead><tr><th className="text-left">Planet</th>{SIGN_SHORT.map((s, i) => <th key={s} className={cn("text-center", i === a.ascSign && "text-magenta")}>{s}</th>)}<th className="text-center">Σ</th></tr></thead>
                <tbody>
                  {SEVEN_PLANETS.map((id) => (
                    <tr key={id}><td className="text-left font-semibold">{PLANET_NAMES[id]}</td>{a.bav[id].map((n, i) => <td key={i} className="text-center tabular-nums">{n}</td>)}<td className="text-center font-semibold tabular-nums">{a.bav[id].reduce((x, y) => x + y, 0)}</td></tr>
                  ))}
                  <tr className="bg-saffron/5"><td className="text-left font-semibold text-magenta">SAV</td>{a.sav.map((n, i) => <td key={i} className="text-center font-semibold tabular-nums">{n}</td>)}<td className="text-center font-semibold tabular-nums">{total}</td></tr>
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel title="Sarvashtakavarga" note={`Total ${total} bindus (always 337). 28+ in a sign is traditionally considered supportive.`}>
            <ul className="space-y-1.5">
              {a.sav.map((n, s) => (
                <li key={s} className="flex items-center gap-3">
                  <span className={cn("w-24 text-sm", s === a.ascSign ? "font-semibold text-magenta" : "text-plum")}>{SIGNS[s]}</span>
                  <span className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className={cn("block h-full rounded-full", n >= 28 ? "bg-teal-deep" : "bg-saffron")} style={{ width: `${(n / Math.max(...a.sav)) * 100}%` }} />
                  </span>
                  <span className="w-8 text-right text-sm tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </div>
  );
}

export function ShadbalaSection({ c }: { c: ChartData }) {
  const s = useMemo(() => partialShadbala(c), [c]);
  return (
    <Panel title="Strength indicators (partial Shadbala)" note="Partial: Uchcha bala (exaltation), Dig bala (direction) and Naisargika bala (natural strength), in virupas (max 60 each). Full Shadbala also includes Kala, Cheshta and Drik bala, which we do not yet compute.">
      <div className="overflow-x-auto">
        <table className="table-cream w-full min-w-[520px]">
          <thead><tr><th>Planet</th><th>Uchcha</th><th>Dig</th><th>Naisargika</th><th className="w-1/3">Combined (of 180)</th></tr></thead>
          <tbody>
            {s.map((r) => {
              const total = r.uchcha + (r.dig ?? 0) + r.naisargika;
              return (
                <tr key={r.id}>
                  <td className="font-semibold">{PLANET_NAMES[r.id]}</td>
                  <td className="tabular-nums">{r.uchcha.toFixed(1)}</td>
                  <td className="tabular-nums">{r.dig == null ? "n/a" : r.dig.toFixed(1)}</td>
                  <td className="tabular-nums">{r.naisargika.toFixed(1)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-[linear-gradient(90deg,hsl(var(--saffron)),hsl(var(--magenta)))]" style={{ width: `${(total / 180) * 100}%` }} /></span>
                      <span className="w-10 text-right text-sm tabular-nums">{total.toFixed(0)}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export function JaiminiKpSection({ c }: { c: ChartData }) {
  const k = useMemo(() => charaKarakas(c), [c]);
  const al = c.timeKnown ? arudhaLagna(c) : null;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Jaimini chara karakas" note="Seven-karaka scheme (Rahu excluded), ranked by degrees within sign.">
        <table className="table-cream w-full">
          <thead><tr><th>Karaka</th><th>Planet</th><th>Degree in sign</th></tr></thead>
          <tbody>{k.map((r) => <tr key={r.karaka}><td className="font-semibold">{r.karaka}</td><td>{PLANET_NAMES[r.id]}</td><td className="tabular-nums">{formatDeg(r.deg)}</td></tr>)}</tbody>
        </table>
        {al && <p className="mt-4 text-plum"><span className="font-semibold">Arudha Lagna:</span> {SIGNS[al.sign]} (Lagna lord {PLANET_NAMES[al.lord]} in {SIGNS[al.lordSign]})</p>}
      </Panel>
      <Panel title="KP lords" note="Star lord and sub lord follow Vimshottari proportions within each nakshatra. For full KP practice use the KP realm (Placidus + KP ayanamsa).">
        <div className="overflow-x-auto">
          <table className="table-cream w-full min-w-[420px]">
            <thead><tr><th>Point</th><th>Sign lord</th><th>Star lord</th><th>Sub lord</th></tr></thead>
            <tbody>
              {VEDIC_PLANETS.map((id) => { const l = kpLords(planet(c, id).lon); return <tr key={id}><td className="font-semibold">{PLANET_NAMES[id]}</td><td>{l.signLord}</td><td>{l.starLord}</td><td>{l.subLord}</td></tr>; })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

export function weakPlanets(c: ChartData): PlanetId[] {
  const s = partialShadbala(c);
  const weak = s.filter((r) => planet(c, r.id).dignity === "Debilitated" || r.uchcha < 15).map((r) => r.id);
  return weak.length ? weak : ["Mo"];
}
