import type { ReactNode } from "react";
import { LayoutGrid, Network, Target, Grid3x3 } from "lucide-react";
import { Container, SectionTitle } from "@/components/layout/PageShell";
import { ChartToolbar } from "@/components/charts/ChartToolbar";
import { LIGHT_TONES, type ChartStyle } from "@/components/charts/ChartView";
import { ChartTrio } from "@/components/charts/ChartTrio";
import { DetailsCard } from "@/components/charts/ChartDetails";
import { ViewTabs, useViewParam, type ViewDef } from "@/components/layout/ViewTabs";
import { Panel, DivisionalSection } from "@/components/kundli/Sections";
import { AYANAMSA_LABELS, type ChartData } from "@/lib/astro/engine";
import { SIGNS, PLANET_NAMES, type PlanetId } from "@/lib/astro/constants";
import { formatLonDMS } from "@/lib/astro/special";
import { kpLords, kpHouseSignificators, KP_MATTERS, matterSignificators, rulingPlanets } from "@/lib/astro/vedic";

export const PlanetChips = ({ ids }: { ids: PlanetId[] }) =>
  ids.length ? (
    <span className="flex flex-wrap gap-1">
      {ids.map((id) => <span key={id} title={PLANET_NAMES[id]} className="rounded px-1.5 py-0.5 text-xs font-semibold" style={{ color: LIGHT_TONES[id], background: `${LIGHT_TONES[id]}14` }}>{id}</span>)}
    </span>
  ) : <span className="text-plum/40">—</span>;

function RulingPlanetsBody({ rp }: { rp: ReturnType<typeof rulingPlanets> }) {
  const rows: [string, PlanetId][] = [
    ["Day lord", rp.day], ["Moon sign lord", rp.moonSign], ["Moon star lord", rp.moonStar], ["Moon sub lord", rp.moonSub],
    ["Lagna sign lord", rp.lagnaSign], ["Lagna star lord", rp.lagnaStar], ["Lagna sub lord", rp.lagnaSub],
  ];
  const unique = Array.from(new Set(rows.map((r) => r[1])));
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {rows.map(([l, id]) => <div key={l} className="flex items-center justify-between gap-2 border-b border-border/60 pb-1"><dt className="text-plum/70">{l}</dt><dd className="font-semibold" style={{ color: LIGHT_TONES[id] }}>{PLANET_NAMES[id]}</dd></div>)}
      </dl>
      <p className="mt-3 text-sm text-plum"><span className="font-semibold">Ruling planets:</span> {unique.map((id) => PLANET_NAMES[id]).join(", ")}</p>
    </>
  );
}

export function RulingPlanetsCard({ title, rp, sub }: { title: string; rp: ReturnType<typeof rulingPlanets>; sub: string }) {
  return <Panel title={title} note={sub}><RulingPlanetsBody rp={rp} /></Panel>;
}

export interface RpCard { title: string; rp: ReturnType<typeof rulingPlanets>; sub: string }
export interface ExtraView { view: ViewDef; content: ReactNode }

const KP_STYLES: ChartStyle[] = ["south", "north", "east", "west", "wheel"];

/**
 * Full KP view of a chart, tab by tab: chart trio with cusp / planet / ruling-planet
 * details, then significators, matters and divisional charts. Callers can slot
 * extra views (e.g. a Prashna judgement) right after the chart.
 * Shared by the KP birth-chart page and KP Prashna.
 */
export function KpDetails({ c, style, onStyle, rpCards, chartNote, highlightCusp, extraViews = [], viewKey = "view", settingsLabel }: {
  c: ChartData; style: ChartStyle; onStyle: (s: ChartStyle) => void; rpCards: RpCard[]; chartNote?: string; highlightCusp?: number; extraViews?: ExtraView[]; viewKey?: string; settingsLabel?: string;
}) {
  const sig = kpHouseSignificators(c);
  const row = (lon: number) => kpLords(lon);
  const views: ViewDef[] = [
    { id: "chart", label: "Chart", icon: LayoutGrid },
    ...extraViews.map((e) => e.view),
    { id: "significators", label: "Significators", icon: Network },
    { id: "matters", label: "Matters", icon: Target },
    { id: "divisional", label: "Divisional charts", icon: Grid3x3 },
  ];
  const [view, setView] = useViewParam(views.map((v) => v.id), "chart", viewKey);
  const extra = extraViews.find((e) => e.view.id === view);

  const cusps = (
    <div>
      <div className="overflow-x-auto">
        <table className="table-cream w-full min-w-[600px] text-sm">
          <thead><tr><th>Cusp</th><th>Position</th><th>Sign</th><th>Star</th><th>Sub</th><th>Sub-sub</th><th>Sookshma</th><th>Prana</th></tr></thead>
          <tbody>
            {c.cusps.map((cu, i) => { const k = row(cu); return (
              <tr key={i} className={highlightCusp === i + 1 ? "bg-saffron/10" : undefined}><td className="font-semibold">{i + 1}{highlightCusp === i + 1 && <span className="ml-1 text-saffron-deep" aria-label="cusp judged">●</span>}</td><td className="whitespace-nowrap tabular-nums">{formatLonDMS(cu)}</td><td>{k.signLord}</td><td>{k.starLord}</td><td className="font-semibold text-magenta">{k.subLord}</td><td>{k.subSubLord}</td><td>{k.sookshmaLord}</td><td>{k.pranaLord}</td></tr>
            ); })}
          </tbody>
        </table>
      </div>
      <p className="px-2 pt-2 text-xs text-plum/60">Lords shown as two-letter planet codes. Deeper levels span seconds of arc, so they need a time accurate to the minute.</p>
    </div>
  );
  const planets = (
    <div className="overflow-x-auto">
      <table className="table-cream w-full min-w-[600px] text-sm">
        <thead><tr><th>Planet</th><th>Position</th><th>House</th><th>Star</th><th>Sub</th><th>Sub-sub</th><th>Sookshma</th><th>Prana</th></tr></thead>
        <tbody>
          {c.planets.filter((p) => !["Ur", "Ne", "Pl"].includes(p.id)).map((p) => { const k = row(p.lon); return (
            <tr key={p.id}><td className="whitespace-nowrap font-semibold" style={{ color: LIGHT_TONES[p.id] }}>{PLANET_NAMES[p.id]}{p.retro && p.id !== "Ra" && p.id !== "Ke" ? " (R)" : ""}</td><td className="whitespace-nowrap tabular-nums">{formatLonDMS(p.lon)}</td><td>{c.houseOf[p.id]}</td><td>{k.starLord}</td><td className="font-semibold text-magenta">{k.subLord}</td><td>{k.subSubLord}</td><td>{k.sookshmaLord}</td><td>{k.pranaLord}</td></tr>
          ); })}
        </tbody>
      </table>
    </div>
  );
  const ruling = (
    <div className="space-y-5 px-2 py-1">
      {rpCards.map((r) => (
        <div key={r.title}>
          <h3 className="mb-2 font-display text-xl font-semibold text-plum">{r.title}</h3>
          <RulingPlanetsBody rp={r.rp} />
          <p className="mt-2 text-xs leading-relaxed text-plum/60">{r.sub}</p>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <ChartToolbar style={style} onStyle={onStyle} styles={KP_STYLES} />
      <ViewTabs views={views} value={view} onChange={setView} label="KP views">
        {view === "chart" && (
          <section className="band-cosmic py-8 sm:py-10">
            <Container className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              <div className="pt-3">
                <ChartTrio c={c} style={style} footer={`${settingsLabel ?? `${AYANAMSA_LABELS.kp} · Placidus · Mean node`}${c.placidusFallback ? " · Porphyry used at this latitude" : ""}${chartNote ? ` · ${chartNote}` : ""}`} />
              </div>
              <DetailsCard title="KP details" tabs={[
                { id: "cusps", label: "Cusps", content: cusps },
                { id: "planets", label: "Planets", content: planets },
                { id: "rp", label: "Ruling planets", content: ruling },
              ]} />
            </Container>
          </section>
        )}

        {extra && extra.content}

        {view === "significators" && (
          <Container className="py-10">
            <SectionTitle title="House significators" sub="Krishnamurti's four-fold order, strongest first: A — planets in the star of occupants · B — occupants · C — planets in the star of the cusp's sign lord · D — the sign lord." />
            <div className="overflow-x-auto rounded-xl border border-gold/40 bg-white/60">
              <table className="table-cream w-full min-w-[720px]">
                <thead><tr><th>House</th><th>Cusp sign</th><th>A · in star of occupants</th><th>B · occupants</th><th>C · in star of owner</th><th>D · owner</th></tr></thead>
                <tbody>
                  {sig.map((h) => (
                    <tr key={h.house} className={highlightCusp === h.house ? "bg-saffron/10" : undefined}><td className="font-semibold">{h.house}</td><td>{SIGNS[h.cuspSign]}</td><td><PlanetChips ids={h.a} /></td><td><PlanetChips ids={h.b} /></td><td><PlanetChips ids={h.c} /></td><td><PlanetChips ids={h.d} /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-plum/60">Rahu and Ketu are listed by their own placement and star; many KP astrologers also let the nodes act as agents of their sign lord and conjoined/aspecting planets.</p>
          </Container>
        )}

        {view === "matters" && (
          <Container className="py-10">
            <SectionTitle title="Significators for major matters" sub="Planets that signify any of the listed houses at any of the four levels. In KP, a matter is supported when the relevant cusp's sub lord also signifies these houses." />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {KP_MATTERS.map((m) => {
                const ids = matterSignificators(sig, m.houses);
                const cuspSub = row(c.cusps[m.houses.includes(7) ? 6 : m.houses.includes(10) ? 9 : m.houses[m.houses.length - 1] - 1]).subLord;
                return (
                  <article key={m.name} className="rounded-xl border border-gold/40 bg-white/70 p-4">
                    <h4 className="font-display text-xl font-semibold text-plum">{m.name}</h4>
                    <p className="text-xs text-plum/60">Houses {m.houses.join(", ")} · {m.note}</p>
                    <div className="mt-3"><PlanetChips ids={ids} /></div>
                    <p className="mt-3 text-xs text-plum/70">Key cusp sub lord: <span className="font-semibold" style={{ color: LIGHT_TONES[cuspSub] }}>{PLANET_NAMES[cuspSub]}</span>{ids.includes(cuspSub) ? " — also a significator" : ""}</p>
                  </article>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-plum/60">For reflection and study. KP rules are applied mechanically here; timing and judgement need a qualified practitioner.</p>
          </Container>
        )}

        {view === "divisional" && (
          <Container className="py-10">
            <SectionTitle title="Divisional charts" sub="Parashari vargas computed from this KP chart (KP ayanamsa). Switch to the grid to see eight at once." />
            <DivisionalSection c={c} style={style} />
          </Container>
        )}
      </ViewTabs>
    </>
  );
}
