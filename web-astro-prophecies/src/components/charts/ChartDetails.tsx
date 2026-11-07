import { useMemo, useState, type ReactNode } from "react";
import type { ChartData } from "@/lib/astro/engine";
import { nakshatraOf, planet } from "@/lib/astro/engine";
import { NAKSHATRAS, PLANET_NAMES, SIGNS, VEDIC_PLANETS, formatDeg, signOf, type PlanetId } from "@/lib/astro/constants";
import { arudhaLagna, kpLords, vargaSign } from "@/lib/astro/vedic";
import { specialPoints, karakas, formatLonDMS, NAK_SHORT } from "@/lib/astro/special";
import { cn } from "@/lib/utils";

export interface DetailTab { id: string; label: string; content: ReactNode }

/** Cream card with compact sub-tabs; sits beside a chart trio. */
export function DetailsCard({ tabs, title = "Chart details", initial }: { tabs: DetailTab[]; title?: string; initial?: string }) {
  const [tab, setTab] = useState(initial ?? tabs[0].id);
  const cur = tabs.find((t) => t.id === tab) ?? tabs[0];
  return (
    <section aria-label={title} className="card-cream flex min-w-0 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/30 px-4 pt-3 sm:px-5">
        <h2 className="pb-2 font-display text-2xl font-semibold text-plum">{title}</h2>
        <div role="tablist" aria-label={`${title} sections`} className="flex gap-1 rounded-full bg-muted p-1 mb-2">
          {tabs.map((t) => (
            <button key={t.id} role="tab" type="button" aria-selected={t.id === cur.id} onClick={() => setTab(t.id)}
              className={cn("rounded-full px-3 py-1 text-sm font-semibold transition-colors", t.id === cur.id ? "bg-white text-plum shadow-sm" : "text-plum/65 hover:text-plum")}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" aria-label={cur.label} className="min-w-0 flex-1 px-1 py-2 sm:px-2">{cur.content}</div>
    </section>
  );
}

const pada = (lon: number) => nakshatraOf(lon).pada;
function Nak({ lon }: { lon: number }) {
  const n = nakshatraOf(lon);
  return <abbr title={NAKSHATRAS[n.index]} className="no-underline">{NAK_SHORT[n.index]}</abbr>;
}

const Sign = ({ s }: { s: number }) => <abbr title={SIGNS[s]} className="no-underline">{SIGNS[s].slice(0, 3)}</abbr>;

const th = "px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-plum/60";
const td = "px-2 py-[5px] align-middle";

function Row({ name, lon, accent, sub }: { name: ReactNode; lon: number; accent?: boolean; sub?: boolean }) {
  return (
    <tr className={cn("border-t border-border/70", accent && "bg-saffron/[0.07]", sub && "text-plum/80")}>
      <td className={cn(td, "whitespace-nowrap font-semibold", accent && "text-magenta")}>{name}</td>
      <td className={cn(td, "whitespace-nowrap tabular-nums")}>{formatLonDMS(lon)}</td>
      <td className={td}><Nak lon={lon} /></td>
      <td className={cn(td, "text-center tabular-nums")}>{pada(lon)}</td>
      <td className={td}><Sign s={signOf(lon)} /></td>
      <td className={td}><Sign s={vargaSign(lon, 9)} /></td>
    </tr>
  );
}

function PlanetsPane({ c }: { c: ChartData }) {
  const k8 = useMemo(() => karakas(c, 8), [c]);
  const sp = useMemo(() => specialPoints(c), [c]);
  const tag = (id: PlanetId) => k8.find((k) => k.id === id)?.short;
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[440px] text-[14px] text-plum">
          <caption className="sr-only">Planet longitudes, nakshatra, pada, rasi and navamsa</caption>
          <thead><tr><th className={th}>Body</th><th className={th}>Longitude</th><th className={th}>Nak</th><th className={cn(th, "text-center")}>Pada</th><th className={th}>Rasi</th><th className={th}>Navamsa</th></tr></thead>
          <tbody>
            {c.timeKnown && <Row name="Lagna" lon={c.ascendant} accent />}
            {VEDIC_PLANETS.map((id) => {
              const p = planet(c, id);
              const t = tag(id);
              return (
                <Row key={id} lon={p.lon} name={<>
                  {PLANET_NAMES[id]}{t && <span className="font-normal text-plum/60"> - {t}</span>}
                  {p.retro && id !== "Ra" && id !== "Ke" && <span className="ml-1 text-[11px] font-bold text-magenta" title="Retrograde">R</span>}
                </>} />
              );
            })}
            {sp?.points.map((s) => <Row key={s.key} name={s.name} lon={s.lon} sub />)}
          </tbody>
        </table>
      </div>
      <p className="px-2 pt-3 text-[11.5px] leading-relaxed text-plum/60">
        Karaka tags use the 8-karaka Jaimini scheme (see Karakas).{" "}
        {sp
          ? <>Bhava, Hora and Ghati Lagna are counted from the Sun at sunrise. Gulika is the rising degree at the start of Saturn's eighth of the {c.date < sp.sunset ? "day" : "night"}, Maandi at its middle; schools differ on this convention.</>
          : <>Special lagnas, Gulika and Maandi need a known birth time{c.timeKnown ? " and a sunrise at this latitude" : ""}.</>}
      </p>
    </div>
  );
}

function KpPane({ c }: { c: ChartData }) {
  const rows = VEDIC_PLANETS.map((id) => ({ id, l: kpLords(planet(c, id).lon) }));
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[440px] text-[14px] text-plum">
          <caption className="sr-only">KP sign, star, sub and sub-sub lords of planets</caption>
          <thead><tr><th className={th}>Body</th><th className={th}>Sign L</th><th className={th}>Star L</th><th className={th}>Sub L</th><th className={th}>Sub-sub L</th></tr></thead>
          <tbody>
            {c.timeKnown && (() => { const l = kpLords(c.ascendant); return <tr className="border-t border-border/70 bg-saffron/[0.07]"><td className={cn(td, "font-semibold text-magenta")}>Lagna</td><td className={td}>{l.signLord}</td><td className={td}>{l.starLord}</td><td className={cn(td, "font-semibold")}>{l.subLord}</td><td className={td}>{l.subSubLord}</td></tr>; })()}
            {rows.map(({ id, l }) => (
              <tr key={id} className="border-t border-border/70">
                <td className={cn(td, "font-semibold")}>{PLANET_NAMES[id]}</td><td className={td}>{l.signLord}</td><td className={td}>{l.starLord}</td><td className={cn(td, "font-semibold")}>{l.subLord}</td><td className={td}>{l.subSubLord}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {c.timeKnown && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] text-[14px] text-plum">
            <caption className="px-2 pb-1 text-left font-display text-lg font-semibold text-plum">House cusps</caption>
            <thead><tr><th className={th}>Cusp</th><th className={th}>Longitude</th><th className={th}>Star L</th><th className={th}>Sub L</th><th className={th}>Sub-sub L</th></tr></thead>
            <tbody>
              {c.cusps.map((cl, i) => { const l = kpLords(cl); return (
                <tr key={i} className="border-t border-border/70">
                  <td className={cn(td, "font-semibold tabular-nums")}>{i + 1}</td><td className={cn(td, "whitespace-nowrap tabular-nums")}>{formatLonDMS(cl)}</td><td className={td}>{l.starLord}</td><td className={cn(td, "font-semibold")}>{l.subLord}</td><td className={td}>{l.subSubLord}</td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      )}
      <p className="px-2 text-[11.5px] leading-relaxed text-plum/60">Star, sub and sub-sub lords divide each nakshatra in Vimshottari proportion. Cusps follow the house system chosen above; classical KP uses Placidus with the KP ayanamsa (see the KP realm).</p>
    </div>
  );
}

function KarakaPane({ c }: { c: ChartData }) {
  const [scheme, setScheme] = useState<7 | 8>(8);
  const list = useMemo(() => karakas(c, scheme), [c, scheme]);
  const al = c.timeKnown ? arudhaLagna(c) : null;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 px-2 pb-2 pt-1" role="group" aria-label="Karaka scheme">
        <span className="text-xs text-plum/60">Scheme</span>
        {([8, 7] as const).map((s) => (
          <button key={s} type="button" aria-pressed={scheme === s} onClick={() => setScheme(s)}
            className={cn("rounded-full border px-3 py-0.5 text-sm font-semibold", scheme === s ? "border-cosmic bg-cosmic text-cream" : "border-gold/50 text-plum hover:border-cosmic")}>
            {s} karakas
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-[14px] text-plum">
          <caption className="sr-only">Jaimini chara karakas</caption>
          <thead><tr><th className={th}>Karaka</th><th className={th}>Planet</th><th className={th}>Degree</th><th className={th}>Signifies</th></tr></thead>
          <tbody>
            {list.map((k) => (
              <tr key={k.short} className="border-t border-border/70">
                <td className={cn(td, "whitespace-nowrap")}><span className="font-semibold">{k.short}</span> <span className="text-plum/60">{k.name}</span></td>
                <td className={cn(td, "font-semibold")}>{PLANET_NAMES[k.id]}</td>
                <td className={cn(td, "tabular-nums")}>{formatDeg(k.deg)}{k.id === "Ra" && <span className="text-plum/55" title="Rahu counts backwards: 30° minus its degree"> *</span>}</td>
                <td className={cn(td, "text-plum/75")}>{k.meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {al && <p className="px-2 pt-3 text-sm text-plum"><span className="font-semibold">Arudha Lagna:</span> {SIGNS[al.sign]} (Lagna lord {PLANET_NAMES[al.lord]} in {SIGNS[al.lordSign]})</p>}
      <p className="px-2 pt-2 text-[11.5px] leading-relaxed text-plum/60">Ranked by degrees within sign. {scheme === 8 ? "The 8 scheme (Parashara) includes Rahu, counted as 30° minus its degree (*), and adds Pitrikaraka." : "The 7 scheme (Jaimini Sutras) leaves out Rahu."}</p>
    </div>
  );
}

/** Vedic D1 details: JHora-style table, KP lords and Jaimini karakas. */
export function VedicDetails({ c }: { c: ChartData }) {
  return (
    <DetailsCard tabs={[
      { id: "planets", label: "Planets", content: <PlanetsPane c={c} /> },
      { id: "kp", label: "KP lords", content: <KpPane c={c} /> },
      { id: "karakas", label: "Karakas", content: <KarakaPane c={c} /> },
    ]} />
  );
}
