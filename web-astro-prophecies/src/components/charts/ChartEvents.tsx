import { useMemo, type ReactNode } from "react";
import { Info } from "lucide-react";
import type { ChartData } from "@/lib/astro/engine";
import { vimshottari, currentDasha } from "@/lib/astro/vedic";
import { PLANET_NAMES } from "@/lib/astro/constants";
import { formatDate } from "@/lib/astro/time";
import { PLANET_COLOR } from "@/lib/astro/planet-colors";
import type { PlanetId } from "@/lib/astro/constants";
import { DashaSection, Panel } from "@/components/kundli/Sections";
import type { ChartEvent } from "@/data/chart-events";

const NK = 360 / 27;
const norm = (l: number) => ((l % 360) + 360) % 360;

const fmt = (iso: string) => (iso.length === 4 ? iso : formatDate(new Date(iso + "T12:00:00Z"), "UTC"));
const atOf = (iso: string) => new Date(iso.length === 4 ? `${iso}-07-01T12:00:00Z` : iso + "T12:00:00Z");

/** True when the Moon changes nakshatra during the birth day, so the opening dasha lord is uncertain. */
function moonUncertain(range?: { start: number; end: number }, known?: boolean) {
  if (known || !range) return false;
  return Math.floor(norm(range.start) / NK) !== Math.floor(norm(range.end) / NK);
}

export function DashaTab({ c, tz, known, range }: { c: ChartData; tz?: string; known: boolean; range?: { start: number; end: number } }) {
  const unsure = moonUncertain(range, known);
  return (
    <div className="space-y-4">
      {!known && (
        <p className="flex gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-plum/80">
          <Info className="h-4 w-4 shrink-0" aria-hidden />
          {unsure
            ? "No birth time is recorded and the Moon changes nakshatra during this day, so the opening dasha lord, and every date after it, may shift. Treat these dates as indicative."
            : "No birth time is recorded. The Moon stays in one nakshatra all day, so the Vimshottari order is firm, but dates can shift by a few months because the Moon's exact degree is not known."}
        </p>
      )}
      <DashaSection c={c} tz={tz} />
      <p className="text-xs text-plum/65">The dasha is a calculated timeline for study. It describes periods, not outcomes: guidance, not a guarantee.</p>
    </div>
  );
}

const YEAR = 365.25 * 86400000;
const SHORT: Record<string, string> = { Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Merc", Ju: "Jup", Ve: "Ven", Sa: "Sat", Ra: "Rahu", Ke: "Ketu" };

function Chip({ id, tag, short }: { id: PlanetId; tag: string; short?: boolean }) {
  const col = PLANET_COLOR[id];
  return (
    <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-tight ring-1 ring-black/10" style={{ background: col.bg, color: col.fg }}>
      <span className="text-[9px] font-bold uppercase opacity-75">{tag}</span>
      {short ? SHORT[id] : PLANET_NAMES[id]}
    </span>
  );
}

export function PlanetKey() {
  const ids: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];
  return (
    <Panel title="Graha colours">
      <ul className="grid grid-cols-3 gap-2">
        {ids.map((id) => (
          <li key={id} className="flex items-center gap-2 text-sm text-plum">
            <span className="h-5 w-5 shrink-0 rounded-full ring-1 ring-black/15" style={{ background: PLANET_COLOR[id].bg }} aria-hidden />
            {PLANET_NAMES[id]}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-plum/65">Each graha keeps its traditional colour on the timeline, the chips and the dasha lists: Sun copper, Moon pearl, Mars red, Mercury green, Jupiter yellow, Venus white-rose, Saturn black, Rahu smoke, Ketu brown.</p>
    </Panel>
  );
}

export function EventsView({ c, events, title = "Important events", aside }: { c: ChartData; events: ChartEvent[]; title?: string; aside?: ReactNode }) {
  const now = useMemo(() => new Date(), []);
  const periods = useMemo(() => vimshottari(c).periods, [c]);
  const rows = useMemo(
    () =>
      [...events]
        .sort((a, b) => atOf(a.date).getTime() - atOf(b.date).getTime())
        .map((e, i) => {
          const at = atOf(e.date);
          const d = currentDasha(periods, at);
          return { ...e, n: i + 1, at, md: d.md, ad: d.ad, pd: d.pd, yearOnly: e.date.length === 4, age: Math.max(0, Math.floor((at.getTime() - c.date.getTime()) / YEAR)) };
        }),
    [events, periods, c],
  );
  const groups = useMemo(() => {
    const out: { md: (typeof rows)[number]["md"]; items: typeof rows }[] = [];
    for (const r of rows) {
      const last = out[out.length - 1];
      if (last && last.md?.start.getTime() === r.md?.start.getTime()) last.items.push(r);
      else out.push({ md: r.md, items: [r] });
    }
    return out;
  }, [rows]);
  const t0 = rows.length ? rows[0].at.getTime() : 0;
  const t1 = Math.max(rows.length ? rows[rows.length - 1].at.getTime() : 0, now.getTime());
  const span = Math.max(1, t1 - t0);
  const segs = periods.filter((p) => p.end.getTime() > t0 && p.start.getTime() < t1).map((p) => {
    const l = Math.max(p.start.getTime(), t0), r = Math.min(p.end.getTime(), t1);
    return { p, left: ((l - t0) / span) * 100, w: ((r - l) / span) * 100 };
  });
  const cur = currentDasha(periods, now);
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Panel title={title} note="Each event is shown with the Vimshottari period running on that date, so you can study how the timeline lines up with what happened. This is observation after the fact, not a forecast. Year-only events use mid-year; ages are in completed years from the chart's date.">
          {rows.length === 0 && <p className="text-plum/70">No events recorded yet.</p>}
          {rows.length > 0 && (
            <>
              <p className="eyebrow mb-2 text-magenta">Mahadasha timeline</p>
              <div className="relative mb-9 h-9 overflow-hidden rounded-lg ring-1 ring-black/15" role="img" aria-label="Mahadasha timeline with numbered event markers">
                {segs.map(({ p, left, w }) => (
                  <div key={p.start.getTime()} className="absolute top-0 flex h-full items-center justify-center overflow-hidden text-[11px] font-bold" style={{ left: `${left}%`, width: `${w}%`, background: PLANET_COLOR[p.lord].bg, color: PLANET_COLOR[p.lord].fg }} title={`${PLANET_NAMES[p.lord]} Mahadasha`}>
                    {w > 6 ? SHORT[p.lord] : ""}
                  </div>
                ))}
              </div>
              <div className="relative -mt-[2.1rem] mb-8 h-6" aria-hidden>
                {rows.map((r) => (
                  <span key={r.n} className="absolute top-0 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border-2 border-cream bg-plum text-[10px] font-bold text-gold-soft shadow" style={{ left: `${((r.at.getTime() - t0) / span) * 100}%` }}>{r.n}</span>
                ))}
              </div>
            </>
          )}
          <div className="space-y-5">
            {groups.map((g) => {
              const col = g.md ? PLANET_COLOR[g.md.lord] : { bg: "#999", fg: "#fff" };
              return (
                <section key={g.md?.start.getTime() ?? "x"} className="overflow-hidden rounded-xl border border-plum/10 bg-white">
                  <header className="flex flex-wrap items-baseline justify-between gap-x-3 px-3 py-1.5" style={{ background: col.bg, color: col.fg }}>
                    <h4 className="font-display text-lg font-semibold">{g.md ? `${PLANET_NAMES[g.md.lord]} Mahadasha` : "Before the chart"}</h4>
                    {g.md && <span className="text-xs tabular-nums opacity-90">{formatDate(g.md.start, "UTC")} – {formatDate(g.md.end, "UTC")}</span>}
                  </header>
                  <ul className="divide-y divide-plum/10">
                    {g.items.map((r) => (
                      <li key={r.n} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 px-3 py-2.5 sm:grid-cols-[auto_8.5rem_1fr_auto] sm:items-center">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-plum text-[10px] font-bold text-gold-soft">{r.n}</span>
                        <span className="text-sm tabular-nums leading-tight text-plum/80">{fmt(r.date)}<span className="block text-[11px] text-plum/50">Age {r.age}</span></span>
                        <span className="col-span-2 text-[15px] leading-snug text-plum sm:col-span-1">{r.label}</span>
                        <span className="col-span-2 flex flex-wrap gap-1 sm:col-span-1 sm:justify-end">
                          {r.ad && <Chip id={r.ad.lord} tag="AD" short />}
                          {r.pd && !r.yearOnly && <Chip id={r.pd.lord} tag="PD" short />}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel title="Running today">
          {cur.md ? (
            <div className="flex flex-wrap gap-1.5">
              <Chip id={cur.md.lord} tag="MD" />
              {cur.ad && <Chip id={cur.ad.lord} tag="AD" />}
              {cur.pd && <Chip id={cur.pd.lord} tag="PD" />}
            </div>
          ) : <p className="text-plum/70">Outside the 120-year cycle.</p>}
          {cur.ad && <p className="mt-2 text-xs text-plum/65">Antardasha runs until {formatDate(cur.ad.end, "UTC")}.</p>}
        </Panel>
        <PlanetKey />
        {aside}
      </div>
    </div>
  );
}
