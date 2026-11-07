import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { BrandWatermark } from "@/components/BrandWatermark";
import type { ChartData } from "@/lib/astro/engine";
import { planet, AYANAMSA_LABELS, HOUSE_LABELS } from "@/lib/astro/engine";
import { SIGNS, SIGN_SHORT, NAKSHATRAS, PLANET_NAMES, VEDIC_PLANETS, SIGN_LORDS, signOf, type PlanetId } from "@/lib/astro/constants";
import { vimshottari, currentDasha, dashaChildren, DASHA_LEVELS, ashtakavarga, vargaSign, kpLords, arudhaLagna, VARGAS, type DashaPeriod } from "@/lib/astro/vedic";
import { specialPoints, karakas, formatLonDMS, NAK_SHORT } from "@/lib/astro/special";
import { computePanchang } from "@/lib/astro/panchang";
import { hinduDate } from "@/lib/astro/panchang-extra";
import { formatTime, type BirthInput, type ResolvedTime } from "@/lib/astro/time";
import { ChartView, NorthValueChart, type ChartStyle } from "@/components/charts/ChartView";
import { chartFor, vedicBodies, DashaNode, AshtakavargaSection, ShadbalaSection, JaiminiKpSection } from "@/components/kundli/Sections";
import { Pane, BottomTabs, DataTable } from "./ui";
import { chartTitle, labelFor, makeFmt, relabel, type StudioPrefs } from "./prefs";
import { extraKey, placeTile, useBoard, useBoardCatalog, useBoardItem, type CatalogGroup } from "./board";
import { Sarvatobhadra, Kota, Sudarshana } from "./Chakras";
import { DashaTab, TajikPanel, VedicPanel } from "./OtherTabs";
import { cn } from "@/lib/utils";

const nakOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / (360 / 27));
const padaOf = (lon: number) => Math.floor(((((lon % 360) + 360) % 360) % (360 / 27)) / (360 / 108)) + 1;

export interface StudioCtx { c: ChartData; birth: BirthInput; resolved: ResolvedTime; prefs: StudioPrefs; tz?: string }

/** Charts drawn smaller than this use the compact (larger) lettering. */
const COMPACT_BELOW = 470;

/**
 * Chart pane: header on the bottle-green chart colour with the chart's meaning; the chart fills the body.
 * The lettering follows the drawn size, not the chart's role, so windows of the same size read the same.
 */
function ChartPane({ title, right, children, className, printKey, prefs, watermark, wid, boardSize }: { title: string; wid?: string; right?: ReactNode; children: (compact: boolean) => ReactNode; className?: string; printKey?: keyof StudioPrefs["print"]; prefs: StudioPrefs; watermark?: boolean; boardSize?: { w: number; h: number } }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [compact, setCompact] = useState(false);
  const board = useBoard();
  const free = !!board?.layout;
  useEffect(() => {
    if (!el) return;
    const fit = () => { if (el.clientWidth) setCompact(Math.min(el.clientWidth, el.clientHeight || el.clientWidth) < COMPACT_BELOW); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return (
    <Pane brand wid={wid} boardSize={boardSize} title={title} label={title} right={right} className={cn(printKey && !prefs.print[printKey] && "print:hidden", className)} bodyClass={cn("p-1", free && "min-h-0")}>
      <div ref={setEl} className={cn("relative", free ? "h-full w-full" : "aspect-square w-full")}>
        {children(compact)}
        {/* Charts drawn by ChartView carry their own faint emblem; other chart visuals (SAV) ask for it here. */}
        {watermark && <BrandWatermark />}
      </div>
    </Pane>
  );
}

function chartSet({ c, prefs }: StudioCtx) {
  const style: ChartStyle = prefs.style;
  const s2: ChartStyle = prefs.style2 === "same" ? style : prefs.style2;
  return {
    style, small: (s2 === "wheel" ? "north" : s2) as ChartStyle,
    asc: c.timeKnown ? signOf(c.ascendant) : planet(c, "Mo").sign,
    first: c.timeKnown ? "Lagna" : "Chandra Lagna",
    d9: chartFor(c, "D9"),
    chalit: chartFor(c, "Chalit"),
  };
}

export function D1Pane(ctx: StudioCtx & { d1Title?: string }) {
  const { c, prefs } = ctx;
  const { style, asc, first } = chartSet(ctx);
  return (
    <ChartPane wid="d1" title={`${ctx.d1Title ?? chartTitle("D1")}${c.timeKnown ? "" : " · Chandra Lagna"}`} printKey="d1" prefs={prefs}>
      {(compact) => <ChartView compact={compact} style={style} bodies={relabel(vedicBodies(c), prefs.labels)} ascSign={asc} ascLon={c.timeKnown ? c.ascendant : null} cusps={c.timeKnown ? c.cusps : null} firstLabel={first} ask="D1" className="h-full w-full" />}
    </ChartPane>
  );
}

export function ChalitPane(ctx: StudioCtx) {
  const { prefs } = ctx;
  const { small, first, chalit } = chartSet(ctx);
  return (
    <ChartPane wid="chalit" title={chartTitle("Chalit")} printKey="chalit" prefs={prefs}>
      {(compact) => chalit.available
        ? <ChartView compact={compact} style={small} bodies={relabel(chalit.bodies, prefs.labels)} ascSign={chalit.ascSign} ascLon={null} firstLabel={first} centerTitle="Chalit" ask="Chalit" className="h-full w-full" />
        : <p className="flex h-full items-center justify-center px-3 text-center text-[12px] text-[var(--st-ink)]/70">Bhava Chalit needs a known birth time.</p>}
    </ChartPane>
  );
}

export function D9Pane(ctx: StudioCtx) {
  const { prefs } = ctx;
  const { small, first, d9 } = chartSet(ctx);
  return (
    <ChartPane wid="d9" title={chartTitle("D9")} printKey="d9" prefs={prefs}>
      {(compact) => <ChartView compact={compact} style={small} bodies={relabel(d9.bodies, prefs.labels)} ascSign={d9.ascSign} ascLon={null} firstLabel={first} centerTitle="D9" ask="D9" className="h-full w-full" />}
    </ChartPane>
  );
}

/** Small Sarvashtakavarga chart: bindus per house, green 28+ and red below. */
export function SavChartPane({ c, prefs }: StudioCtx) {
  const av = useMemo(() => ashtakavarga(c), [c]);
  const asc = c.timeKnown ? av.ascSign : planet(c, "Mo").sign;
  const total = av.sav.reduce((a, b) => a + b, 0);
  return (
    <ChartPane wid="sav" watermark title="SAV - Sarvashtakavarga (Bindus by house)" printKey="sav" prefs={prefs}
      right={<span className="shrink-0 text-[10.5px] font-semibold opacity-80" title="Green: 28 or more bindus (supportive); red: fewer. Parashari rules, Lagna bindus not added.">{total}</span>}>
      {() => <NorthValueChart ascSign={asc} values={av.sav} good={28} label={`Sarvashtakavarga bindus by house, total ${total}. 28 or more is supportive.`} />}
    </ChartPane>
  );
}

function PlanetsPane({ c, prefs, kp }: StudioCtx & { kp?: boolean }) {
  const sp = useMemo(() => specialPoints(c), [c]);
  const ks = useMemo(() => karakas(c, prefs.karaka), [c, prefs.karaka]);
  const ids: PlanetId[] = prefs.showOuter ? [...VEDIC_PLANETS, "Ur", "Ne", "Pl"] : VEDIC_PLANETS;
  const row = (name: string, lon: number, extra: { retro?: boolean; house?: number | string; dignity?: string; karaka?: string }) => [
    <span className="font-semibold">{name}{extra.retro ? <span className="ml-0.5 text-[10px] text-[var(--st-accent)]">(R)</span> : null}{extra.karaka ? <span className="ml-1 text-[10.5px] font-normal opacity-70">– {extra.karaka}</span> : null}</span>,
    formatLonDMS(lon),
    `${NAK_SHORT[nakOf(lon)]}`,
    padaOf(lon),
    SIGNS[signOf(lon)],
    ...(kp
      ? [extra.house ?? "—", PLANET_NAMES[kpLords(lon).starLord], PLANET_NAMES[kpLords(lon).subLord]]
      : [SIGNS[vargaSign(lon, 9)], extra.house ?? "—", extra.dignity || "—"]),
  ];
  const rows: React.ReactNode[][] = [];
  if (c.timeKnown) rows.push(row("Lagna", c.ascendant, { house: 1 }));
  for (const id of ids) {
    const p = planet(c, id);
    const k = ks.find((x) => x.id === id);
    rows.push(row(`${PLANET_NAMES[id]} (${labelFor(id, prefs.labels)})`, p.lon, { retro: p.retro && id !== "Ra" && id !== "Ke", house: c.timeKnown ? c.houseOf[id] : undefined, dignity: p.dignity, karaka: k?.short }));
  }
  sp?.points.forEach((s) => rows.push(row(s.name, s.lon, { house: c.timeKnown ? ((signOf(s.lon) - signOf(c.ascendant) + 12) % 12) + 1 : undefined })));
  return (
    <div>
      <DataTable caption="Planetary positions" head={kp ? ["Body", "Longitude", "Nakshatra", "Pada", "Rasi", "House", "Star lord", "Sub lord"] : ["Body", "Longitude", "Nakshatra", "Pada", "Rasi", "Navamsa", "House", "Dignity"]} rows={rows} className="min-w-[560px]" />
      <p className="px-2 py-1.5 text-[11px] text-[var(--st-ink)]/60">{kp ? "KP star and sub lords from the 249 divisions. Houses from Placidus cusps." : `Chara karakas: ${prefs.karaka}-karaka scheme.`} (R) retrograde. Maandi, Gulika and the special lagnas need a known birth time.</p>
    </div>
  );
}

function HousesPane({ c }: StudioCtx) {
  if (!c.timeKnown) return <p className="p-3 text-[12.5px] text-[var(--st-ink)]/75">Houses need a known birth time. The charts use the Moon's sign as the 1st house.</p>;
  const asc = signOf(c.ascendant);
  const rows = Array.from({ length: 12 }, (_, i) => {
    const sign = (asc + i) % 12;
    const occ = VEDIC_PLANETS.filter((id) => c.houseOf[id] === i + 1).map((id) => id).join(" ");
    return [i + 1, SIGNS[sign], PLANET_NAMES[SIGN_LORDS[sign]], formatLonDMS(c.cusps[i]), occ || "—"];
  });
  return <div><DataTable caption="Houses" head={["House", "Sign", "Lord", "Cusp", "Occupants"]} rows={rows} className="min-w-[460px]" /></div>;
}

function KpPane({ c }: StudioCtx) {
  const list: { name: string; lon: number }[] = [...(c.timeKnown ? [{ name: "Lagna", lon: c.ascendant }] : []), ...VEDIC_PLANETS.map((id) => ({ name: PLANET_NAMES[id], lon: planet(c, id).lon }))];
  const rows = list.map((x) => { const k = kpLords(x.lon); return [x.name, formatLonDMS(x.lon), k.signLord, k.starLord, k.subLord, k.subSubLord]; });
  return <div><DataTable caption="KP lords" head={["Body", "Longitude", "Sign lord", "Star lord", "Sub lord", "Sub-sub"]} rows={rows} className="min-w-[480px]" /></div>;
}

export function KeyInfoPane({ c, birth, resolved, prefs, tz }: StudioCtx) {
  const info = useMemo(() => {
    try {
      return { p: computePanchang(c.date, c.lat, c.lon, birth.tz, prefs.settings.ayanamsa), h: hinduDate(c.date) };
    } catch {
      return null;
    }
  }, [c, birth.tz, prefs.settings.ayanamsa]);
  const moon = planet(c, "Mo");
  const al = c.timeKnown ? arudhaLagna(c) : null;
  const fmt = makeFmt(prefs.dateFmt, "UTC");
  const items: [string, string][] = [
    ["Name", birth.name || "—"],
    ["Date", `${fmt(new Date(birth.date + "T12:00:00Z"))}${info ? ` · ${info.p.vara.split(" ")[0]}` : ""}`],
    ["Time", c.timeKnown ? `${birth.time} (${resolved.offsetLabel})` : "Unknown (noon used)"],
    ["Place", birth.place || "—"],
    ["Lat / Long", `${Math.abs(birth.lat).toFixed(2)}°${birth.lat >= 0 ? "N" : "S"} ${Math.abs(birth.lon).toFixed(2)}°${birth.lon >= 0 ? "E" : "W"}`],
    ["Ayanamsa", `${AYANAMSA_LABELS[prefs.settings.ayanamsa]} ${c.ayanamsa.toFixed(4)}°`],
    ["Houses", c.timeKnown ? HOUSE_LABELS[prefs.settings.houses] : "Chandra Lagna"],
  ];
  if (info) {
    items.push(
      ["Tithi", `${info.p.tithi.paksha} ${info.p.tithi.name}`],
      ["Nakshatra", `${NAKSHATRAS[moon.nakshatra]} (pada ${moon.pada}, ${PLANET_NAMES[moon.nakLord]})`],
      ["Yoga", info.p.yoga.name],
      ["Karana", info.p.karana.name],
      ["Lunar month", `${prefs.lunar === "amanta" ? info.h.amanta : info.h.purnimanta}${info.h.adhika ? " (Adhika)" : ""} · ${prefs.lunar === "amanta" ? "Amanta" : "Purnimanta"}`],
      ["Samvat", `Vikram ${info.h.vikram} · Shaka ${info.h.shaka} · ${info.h.samvatsara}`],
      ["Sunrise", info.p.sunrise ? formatTime(info.p.sunrise, tz) : "—"],
      ["Sunset", info.p.sunset ? formatTime(info.p.sunset, tz) : "—"],
    );
  }
  items.push(["Rasi / Lagna", `${SIGNS[moon.sign]} / ${c.timeKnown ? SIGNS[signOf(c.ascendant)] : "—"}`]);
  if (al) items.push(["Arudha Lagna", SIGNS[al.sign]]);
  return (
    <dl className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-5 px-2 py-1 text-[12px] text-[var(--st-ink)]">
      {items.map(([k, v]) => (
        <div key={k} className="flex gap-2 border-b border-[var(--st-line)]/40 py-[3px]">
          <dt className="w-24 shrink-0 font-semibold opacity-65">{k}</dt><dd className="min-w-0">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function SavTable({ c }: StudioCtx) {
  const av = useMemo(() => ashtakavarga(c), [c]);
  return (
    <div className="overflow-auto p-2">
      <table className="w-full border-collapse text-center text-[12px] tabular-nums text-[var(--st-ink)]">
        <caption className="sr-only">Sarvashtakavarga bindus per sign</caption>
        <thead><tr><th className="px-1 text-left font-bold opacity-60">Sign</th>{SIGN_SHORT.map((s) => <th key={s} className="px-1 font-bold opacity-60">{s}</th>)}</tr></thead>
        <tbody><tr><th className="px-1 text-left font-semibold">SAV</th>{av.sav.map((v, i) => <td key={i} className={cn("px-1 font-semibold", v >= 28 ? "text-teal" : "text-[var(--st-accent)]")}>{v}</td>)}</tr></tbody>
      </table>
      <p className="mt-1.5 text-[11px] text-[var(--st-ink)]/60">Green: 28 or more bindus (supportive); red: fewer. Parashari rules, Lagna bindus not added. Total {av.sav.reduce((a, b) => a + b, 0)}.</p>
    </div>
  );
}

const SHORT_LEVEL = ["MD", "AD", "PD", "SD", "Prana"] as const;

/** Smallest date form for dasha changes: 14-05-26 (order follows the date setting). */
function tinyDate(dateFmt: StudioPrefs["dateFmt"], tz?: string) {
  const f = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "2-digit", timeZone: tz ?? "UTC" });
  return (d: Date) => {
    const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
    return dateFmt === "mdy" ? `${p.month}-${p.day}-${p.year}` : dateFmt === "iso" ? `${p.year}-${p.month}-${p.day}` : `${p.day}-${p.month}-${p.year}`;
  };
}

/**
 * Vimshottari drill-down, five levels deep: the list shows each period's lord and the date it
 * begins; clicking a row opens its sub-periods (MD → AD → PD → Sookshma → Prana) and the trail
 * at the top steps back. The running period is highlighted at every level.
 */
function MahadashaPane({ c, prefs, tz }: StudioCtx) {
  const v = useMemo(() => vimshottari(c), [c]);
  const now = useMemo(() => new Date(), []);
  const [path, setPath] = useState<number[]>([]);
  const [prevC, setPrevC] = useState(c);
  if (prevC !== c) { setPrevC(c); setPath([]); }
  const fmt = useMemo(() => tinyDate(prefs.dateFmt, tz), [prefs.dateFmt, tz]);
  const chain: DashaPeriod[] = [];
  let list = v.periods;
  for (const i of path) {
    const p = list[i];
    if (!p) break;
    chain.push(p);
    list = dashaChildren(p);
  }
  const depth = chain.length;
  const last = depth >= DASHA_LEVELS.length - 1;
  const short = (id: PlanetId) => labelFor(id, prefs.labels);
  const running = (p: DashaPeriod) => p.start <= now && now < p.end;
  return (
    <Pane wid="md" title="Vimshottari Mahadashas" className={cn("h-full", !prefs.print.dasha && "print:hidden")} bodyClass="flex min-h-0 flex-col">
      <nav aria-label="Dasha level" className="flex shrink-0 flex-wrap items-center gap-x-0.5 gap-y-0.5 border-b border-[var(--st-line)]/60 px-1.5 py-1 text-[11px]">
        <button type="button" onClick={() => setPath([])} disabled={!depth}
          className={cn("rounded px-1 font-bold", depth ? "text-[var(--st-accent)] hover:bg-[var(--st-head)]" : "text-[var(--st-ink)]")}>MD</button>
        {chain.map((p, i) => (
          <span key={i} className="flex items-center gap-0.5">
            <ChevronRight className="h-3 w-3 opacity-40" aria-hidden />
            <button type="button" onClick={() => setPath(path.slice(0, i + 1))} disabled={i === depth - 1} title={`${PLANET_NAMES[p.lord]} ${DASHA_LEVELS[i]}`}
              className={cn("rounded px-1 font-bold", i < depth - 1 ? "text-[var(--st-accent)] hover:bg-[var(--st-head)]" : "text-[var(--st-ink)]")}>{short(p.lord)}</button>
          </span>
        ))}
        <span className="ml-auto pl-1 text-[10px] font-bold uppercase tracking-wider text-[var(--st-ink)]/55">{DASHA_LEVELS[depth]}</span>
      </nav>
      <ol className="min-h-0 flex-1 overflow-auto py-0.5 [scrollbar-width:thin]" aria-label={`${DASHA_LEVELS[depth]} periods`}>
        {list.map((p, i) => {
          const on = running(p);
          const lbl = [...chain.map((x) => short(x.lord)), short(p.lord)].join("-");
          return (
            <li key={`${depth}-${i}`}>
              <button type="button" disabled={last} onClick={() => setPath([...path, i])}
                title={`${PLANET_NAMES[p.lord]} ${DASHA_LEVELS[depth]}: ${fmt(p.start)} to ${fmt(p.end)}${last ? "" : ". Click for its sub-periods"}`}
                className={cn("group flex w-full items-center gap-2 px-2 py-[3px] text-left text-[12px] tabular-nums text-[var(--st-ink)] transition-colors disabled:cursor-default",
                  on ? "bg-[var(--st-accent)]/12 font-semibold" : "hover:bg-[var(--st-head)]")}>
                <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rounded-full", on ? "bg-[var(--st-accent)]" : "bg-transparent")} />
                <span className="min-w-0 flex-1 truncate"><span className="font-semibold">{depth ? lbl : PLANET_NAMES[p.lord]}</span></span>
                <span className="shrink-0 text-[11.5px] opacity-80">{fmt(p.start)}</span>
                {!last && <ChevronRight className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-50" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="shrink-0 border-t border-[var(--st-line)]/50 px-2 py-0.5 text-[10px] text-[var(--st-ink)]/55">{SHORT_LEVEL[depth]} start dates · ends {fmt(list[list.length - 1].end)}. Balance at birth {PLANET_NAMES[v.balance.lord]} {v.balance.years.toFixed(2)} y.</p>
    </Pane>
  );
}

const pct = (p: DashaPeriod, now: Date) => Math.min(100, Math.max(0, ((now.getTime() - p.start.getTime()) / (p.end.getTime() - p.start.getTime())) * 100));

/** Running Mahadasha, Antardasha and Pratyantardasha as three compact rows with progress. */
function RunningPane({ c, prefs, tz }: StudioCtx) {
  const now = useMemo(() => new Date(), []);
  const cur = useMemo(() => currentDasha(vimshottari(c).periods, now), [c, now]);
  const fmt = makeFmt(prefs.dateFmt, tz);
  const levels: (DashaPeriod | undefined)[] = [cur.md, cur.ad, cur.pd];
  const next = cur.pd ? (cur.ad ? dashaChildren(cur.ad) : []).find((p) => p.start.getTime() >= cur.pd!.end.getTime()) : undefined;
  return (
    <Pane wid="running" title="Running MD · AD · PD" className={cn("h-full", !prefs.print.dasha && "print:hidden")} bodyClass="min-h-0 overflow-auto p-1.5 [scrollbar-width:thin]">
      {!cur.md ? <p className="text-[12px] text-[var(--st-ink)]/70">Today falls outside the 120-year Vimshottari cycle of this chart.</p> : (
        <ol className="grid gap-1">
          {levels.map((p, i) => p && (
            <li key={i} className="rounded-[5px] border border-[var(--st-accent)]/40 bg-[var(--st-accent)]/[0.05] px-2 py-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <p className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[var(--st-ink)]/60">{DASHA_LEVELS[i]}</p>
                <p className="shrink-0 text-[10.5px] tabular-nums text-[var(--st-ink)]/75">{fmt(p.start)} – {fmt(p.end)}</p>
              </div>
              <p className="font-display text-[17px] font-semibold leading-tight text-[var(--st-ink)]">{PLANET_NAMES[p.lord]}</p>
              <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-[var(--st-line)]/50" aria-hidden>
                <div className="h-full bg-[var(--st-accent)]" style={{ width: `${pct(p, now)}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
      {cur.sd && <p className="mt-1 text-[11px] text-[var(--st-ink)]/70">Sookshma: <b>{PLANET_NAMES[cur.sd.lord]}</b> to {fmt(cur.sd.end)} {formatTime(cur.sd.end, tz)}</p>}
      {next && <p className="text-[11px] text-[var(--st-ink)]/70">Next Pratyantardasha: <b>{PLANET_NAMES[next.lord]}</b> from {fmt(next.start)}</p>}
    </Pane>
  );
}

function PositionsPane(ctx: StudioCtx & { className?: string; wid?: string; boardSize?: { w: number; h: number } }) {
  return (
    <Pane wid={ctx.wid} boardSize={ctx.boardSize} title="Positions" className={cn(ctx.className, !ctx.prefs.print.positions && "print:hidden")}>
      <BottomTabs label="kundli-info" tabs={[
        { id: "planets", label: "Planets", content: <PlanetsPane {...ctx} /> },
        { id: "houses", label: "Houses", content: <HousesPane {...ctx} /> },
        { id: "kp", label: "KP lords", content: <KpPane {...ctx} /> },
        { id: "sav", label: "SAV by sign", content: <SavTable {...ctx} /> },
      ]} />
    </Pane>
  );
}

/** Planetary positions on their own: the window is exactly as tall as the table. */
export function PlanetPosPane(ctx: StudioCtx & { kp?: boolean; className?: string }) {
  return (
    <Pane wid="planets" title="Planetary positions" className={cn(ctx.className, !ctx.prefs.print.positions && "print:hidden")} bodyClass="overflow-x-auto [scrollbar-width:thin]">
      <PlanetsPane {...ctx} />
    </Pane>
  );
}

function KeyPane(ctx: StudioCtx & { className?: string }) {
  return (
    <Pane wid="key" title="Key information" className={cn(ctx.className, !ctx.prefs.print.positions && "print:hidden")} bodyClass="min-h-0 overflow-auto [scrollbar-width:thin]">
      <KeyInfoPane {...ctx} />
    </Pane>
  );
}

/** Desktop breakpoint (Tailwind lg). */
const LG = "(min-width: 1024px)";
function useWide() {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(LG); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(LG).matches,
    () => true,
  );
}

/* ───────── Catalogue: everything the Main Kundli can show (right-click on blank space) ───────── */

const CHART_SIZE = { w: 12, h: 48 };
const TABLE_SIZE = { w: 24, h: 50 };

const KUNDLI_CATALOG: CatalogGroup[] = [
  {
    label: "Divisional charts",
    items: [
      ...VARGAS.map((v) => ({ id: `var:${v.id}`, title: `${v.id} · ${v.id === "D1" ? "Natal (Rasi)" : v.name}`, note: v.theme, builtin: v.id === "D1" ? "d1" : v.id === "D9" ? "d9" : undefined })),
      { id: "var:Chalit", title: "D1-Chalit · Bhava Chalit", builtin: "chalit" },
    ],
  },
  {
    label: "Chakras",
    items: [
      { id: "chakra:sbc", title: "Sarvatobhadra Chakra" },
      { id: "chakra:kota", title: "Kota Chakra" },
      { id: "chakra:sudarshana", title: "Sudarshana Chakra" },
    ],
  },
  {
    label: "Dashas",
    items: [
      { id: "running", title: "Running MD · AD · PD", builtin: "running" },
      { id: "md", title: "Vimshottari Mahadashas", builtin: "md" },
      { id: "dasha:tree", title: "Vimshottari · all 5 levels" },
      { id: "dasha:systems", title: "All dasha systems (Chara, Yogini…)" },
    ],
  },
  {
    label: "Tables",
    items: [
      { id: "positions", title: "Positions (Planets · Houses · KP · SAV)" },
      { id: "table:planets", title: "Planetary positions" },
      { id: "table:houses", title: "Houses and cusps" },
      { id: "table:kp", title: "KP lords" },
      { id: "table:jaimini", title: "Jaimini karakas and Arudha" },
    ],
  },
  {
    label: "Ashtakavarga & strength",
    items: [
      { id: "sav", title: "SAV chart (bindus by house)", builtin: "sav" },
      { id: "table:sav", title: "SAV by sign" },
      { id: "matrix:av", title: "Ashtakavarga matrices (BAV and SAV)" },
      { id: "matrix:shadbala", title: "Strength (partial Shadbala)" },
    ],
  },
  {
    label: "Yogas",
    items: [
      { id: "yogas:vedic", title: "Vedic Jyotish yogas" },
      { id: "yogas:tajik", title: "Tajik yogas" },
    ],
  },
  {
    label: "Information",
    items: [{ id: "key", title: "Key information (birth, panchang)", builtin: "key" }],
  },
];
const CATALOG_TITLE = new Map(KUNDLI_CATALOG.flatMap((g) => g.items.map((i) => [i.id, i.title] as const)));

/** Window holding several panes of its own (chakra with its reading, yoga lists): a grab bar appears on hover. */
function ExtraTile({ id, size, children }: { id: string; size: { w: number; h: number }; children: ReactNode }) {
  const title = CATALOG_TITLE.get(id) ?? id;
  const b = useBoardItem(extraKey(id), title, size);
  return placeTile(b, <div ref={b.ref} className="h-full bg-[var(--st-canvas)] p-1 pt-5">{children}</div>, title);
}

/** One window added from the catalogue. */
function ExtraWindow({ id, ctx }: { id: string; ctx: StudioCtx }) {
  const { c, prefs, tz } = ctx;
  const wid = extraKey(id);
  const title = CATALOG_TITLE.get(id) ?? id;
  if (id.startsWith("var:")) {
    const vid = id.slice(4);
    const ch = chartFor(c, vid);
    const { small, first } = chartSet(ctx);
    return (
      <ChartPane wid={wid} boardSize={CHART_SIZE} title={chartTitle(vid)} prefs={prefs}>
        {(compact) => ch.available
          ? <ChartView compact={compact} style={small} bodies={relabel(ch.bodies, prefs.labels)} ascSign={ch.ascSign} ascLon={null} firstLabel={first} centerTitle={ch.title} ask={vid} className="h-full w-full" />
          : <p className="flex h-full items-center justify-center px-3 text-center text-[12px] text-[var(--st-ink)]/70">Needs a known birth time.</p>}
      </ChartPane>
    );
  }
  const table = (body: ReactNode, size = TABLE_SIZE, bodyClass = "min-h-0 overflow-auto [scrollbar-width:thin]") => (
    <Pane wid={wid} boardSize={size} title={title} bodyClass={bodyClass}>{body}</Pane>
  );
  const site = "[&_.card-cream]:rounded-none [&_.card-cream]:border-0 [&_.card-cream]:p-3 [&_.card-cream]:shadow-none [&_h3]:text-lg";
  switch (id) {
    case "positions": return <PositionsPane {...ctx} wid={wid} boardSize={{ w: 24, h: 52 }} className="h-full" />;
    case "table:planets": return table(<PlanetsPane {...ctx} />);
    case "table:houses": return table(<HousesPane {...ctx} />, { w: 20, h: 46 });
    case "table:kp": return table(<KpPane {...ctx} />, { w: 20, h: 40 });
    case "table:sav": return table(<SavTable {...ctx} />, { w: 20, h: 18 });
    case "table:jaimini": return table(<div className={site}><JaiminiKpSection c={c} /></div>, { w: 32, h: 56 });
    case "matrix:av": return table(<div className={site}><AshtakavargaSection c={c} /></div>, { w: 40, h: 90 }, "min-h-0 overflow-auto p-2 [scrollbar-width:thin]");
    case "matrix:shadbala": return table(<div className={site}><ShadbalaSection c={c} /></div>, { w: 28, h: 56 });
    case "dasha:tree": return table(<VimTree c={c} tz={tz} />, { w: 24, h: 64 }, "min-h-0 overflow-auto p-2 [scrollbar-width:thin]");
    case "dasha:systems": return <ExtraTile id={id} size={{ w: 48, h: 80 }}><DashaTab {...ctx} /></ExtraTile>;
    case "chakra:sbc": return <ExtraTile id={id} size={{ w: 36, h: 90 }}><Sarvatobhadra c={c} prefs={prefs} /></ExtraTile>;
    case "chakra:kota": return <ExtraTile id={id} size={{ w: 36, h: 60 }}><Kota c={c} /></ExtraTile>;
    case "chakra:sudarshana": return <ExtraTile id={id} size={{ w: 36, h: 90 }}><Sudarshana c={c} prefs={prefs} /></ExtraTile>;
    case "yogas:vedic": return <ExtraTile id={id} size={{ w: 48, h: 90 }}><VedicPanel c={c} /></ExtraTile>;
    case "yogas:tajik": return <ExtraTile id={id} size={{ w: 48, h: 80 }}><TajikPanel c={c} /></ExtraTile>;
    default: return null;
  }
}

function VimTree({ c, tz }: { c: ChartData; tz?: string }) {
  const v = useMemo(() => vimshottari(c), [c]);
  const now = useMemo(() => new Date(), []);
  return (
    <ul role="tree" aria-label="Vimshottari dasha periods" className="space-y-0.5">
      {v.periods.map((p) => <DashaNode key={p.start.getTime()} p={p} level={0} path={[]} now={now} tz={tz} />)}
    </ul>
  );
}

/** Height (px) of the Running dasha and Mahadasha windows under Key information. */
const DASHA_PX: Record<StudioPrefs["chartSize"], number> = { compact: 250, standard: 270, large: 300 };

export interface OverviewOpts { kp?: boolean; d1Title?: string }

/**
 * The Kundli block every studio with a D1 shares (the user's printed arrangement): four square charts
 * (D1, D1-Chalit, D9, SAV) across the top; under them Key information with the running MD · AD · PD and
 * the Mahadashas side by side on the left, and the Planetary positions table on the right. The left column
 * takes the table's height, so neither side leaves empty space. `kp` casts nothing itself: pass a chart
 * computed with KP settings and the table shows star and sub lords instead of Navamsa and dignity.
 */
export function KundliOverview({ kp, d1Title, ...ctx }: StudioCtx & OverviewOpts) {
  const wide = useWide();
  if (!wide) {
    return (
      <div className="grid gap-2.5">
        <D1Pane {...ctx} d1Title={d1Title} />
        <div className="grid grid-cols-3 gap-1.5">
          <ChalitPane {...ctx} /><D9Pane {...ctx} /><SavChartPane {...ctx} />
        </div>
        <KeyPane {...ctx} />
        <div className="h-[230px]"><RunningPane {...ctx} /></div>
        <div className="h-[300px]"><MahadashaPane {...ctx} /></div>
        <PlanetPosPane {...ctx} kp={kp} />
      </div>
    );
  }
  return (
    <div className="grid min-w-0 gap-2">
      <div className="grid grid-cols-4 gap-2">
        <D1Pane {...ctx} d1Title={d1Title} /><ChalitPane {...ctx} /><D9Pane {...ctx} /><SavChartPane {...ctx} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="relative min-h-[460px]">
          <div className="absolute inset-0 flex flex-col gap-2">
            <KeyPane {...ctx} className="min-h-0 flex-1" />
            <div className="grid shrink-0 grid-cols-2 gap-2" style={{ height: DASHA_PX[ctx.prefs.chartSize] }}>
              <RunningPane {...ctx} />
              <MahadashaPane {...ctx} />
            </div>
          </div>
        </div>
        <PlanetPosPane {...ctx} kp={kp} className="self-start" />
      </div>
    </div>
  );
}

/**
 * Main Kundli. Desktop default (the user's own arrangement): four equal square charts across the top
 * (D1, D1-Chalit, D9, SAV), then Key information, the running MD · AD · PD and the Mahadashas, with the
 * column edges lined up under the charts. Every window can be moved, resized or removed, and anything else
 * the studio has (any D-chart, chakras, tables, yogas) is added from the right-click catalogue.
 * Phones get a stacked page.
 */
export function KundliTab({ ask, ...ctx }: StudioCtx & { ask?: ReactNode }) {
  const wide = useWide();
  const board = useBoard();
  useBoardCatalog(wide ? KUNDLI_CATALOG : null);
  if (!wide) {
    return (
      <div className="grid gap-2.5">
        <KundliOverview {...ctx} />
        <PositionsPane {...ctx} className="h-[360px]" />
        {ask && <div className="h-[620px] print:hidden">{ask}</div>}
      </div>
    );
  }
  return (
    <div className={cn("grid items-start gap-2", ask && "grid-cols-[minmax(0,1fr)_minmax(300px,24%)]")}>
      <KundliOverview {...ctx} />
      {ask && <div className="sticky top-0 h-[calc(100dvh-11.5rem)] min-h-[520px] print:hidden">{ask}</div>}
      {board?.extras.map((id) => <ExtraWindow key={id} id={id} ctx={ctx} />)}
    </div>
  );
}
