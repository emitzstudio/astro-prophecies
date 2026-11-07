import { useContext, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Download, Printer, X, AlertTriangle } from "lucide-react";
import { planet, siderealMoonSun, type ChartData } from "@/lib/astro/engine";
import { PLANET_NAMES, SIGNS, NAKSHATRAS, VEDIC_PLANETS, SIGN_LORDS, signOf, formatDeg, degInSign, type PlanetId } from "@/lib/astro/constants";
import { vimshottari, currentDasha, detectYogas } from "@/lib/astro/vedic";
import { extendedYogas } from "@/lib/astro/yogas-extra";
import { karakas } from "@/lib/astro/special";
import { tajikAspectList } from "@/lib/astro/prashna";
import { computePanchang, type Period } from "@/lib/astro/panchang";
import { extraMuhurtas, sunriseOn, tarabalam, chandrabalam, tithiLabel } from "@/lib/astro/panchang-extra";
import { bhavaBala, BHAVA_BALA_METHOD, gochara, GOCHARA_GOOD, sadeSati, varshaphala, VARSHA_METHOD, arudhaPadas, doshas, type Dosha } from "@/lib/astro/analysis";
import { zoneOffsetMinutes, formatDate, formatTime } from "@/lib/astro/time";
import { REMEDIES, LADDER, type Remedy } from "@/data/remedies";
import { SIGN_TRAITS, PLANET_THEMES, HOUSE_THEMES } from "@/data/interp";
import { weakPlanets, vedicBodies } from "@/components/kundli/Sections";
import { ChartView, ChartEnv, type ChartStyle } from "@/components/charts/ChartView";
import { Pane } from "./ui";
import { makeFmt, relabel } from "./prefs";
import type { StudioCtx } from "./KundliTab";
import { cn } from "@/lib/utils";

export const ANALYSIS_SECTIONS = [
  ["bhava", "Bhava Bala"], ["gochara", "Gochara (transits)"], ["varsha", "Varshaphala"], ["panchang", "Panchang & Muhurtha"],
  ["doshas", "Doshas"], ["upapada", "Arudha & Upapada"], ["remedies", "Remedies"], ["report", "Report"],
] as const;
export type AnalysisId = (typeof ANALYSIS_SECTIONS)[number][0];

const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const P = (id: PlanetId) => PLANET_NAMES[id];
const todayIn = (tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
/** Local noon of a YYYY-MM-DD date in a zone. */
function noonIn(date: string, tz: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const g = Date.UTC(y, m - 1, d, 12);
  return new Date(g - zoneOffsetMinutes(tz, g) * 60000);
}
const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 text-[11px] leading-relaxed text-[var(--st-ink)]/60">{children}</p>;
const Th = ({ children, className }: { children?: ReactNode; className?: string }) => <th className={cn("px-2 py-1 text-left text-[10.5px] font-bold uppercase tracking-wider opacity-60", className)}>{children}</th>;
const Td = ({ children, className }: { children?: ReactNode; className?: string }) => <td className={cn("px-2 py-1", className)}>{children}</td>;
const Yes = ({ ok, children }: { ok: boolean | null; children?: ReactNode }) => (
  <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px text-[10px] font-bold uppercase", ok === null ? "bg-[var(--st-head)] opacity-70" : ok ? "bg-teal/15 text-teal" : "bg-[var(--st-accent)]/12 text-[var(--st-accent)]")}>
    {ok === null ? null : ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}{children}
  </span>
);
const inputCls = "rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-1 text-[12.5px] text-[var(--st-ink)]";
/** Controls inside a window title strip: follow the strip's ink, not the body's. */
const headCls = "h-5 rounded border border-current/30 bg-white/10 px-1.5 py-0 text-[11.5px] text-[var(--st-ink)] [[data-wh]_&]:[color-scheme:dark] [&>option]:bg-white [&>option]:text-black";

function styleFor(prefs: StudioCtx["prefs"]): ChartStyle {
  const s: ChartStyle = prefs.style2 === "same" ? prefs.style : prefs.style2;
  return s === "wheel" ? "north" : s;
}
function MiniChart({ bodies, ascSign, title, prefs, first, noDegrees }: { bodies: { id: string; label: string; lon: number; retro?: boolean }[]; ascSign: number; title: string; prefs: StudioCtx["prefs"]; first: string; noDegrees?: boolean }) {
  const env = useContext(ChartEnv);
  const style = styleFor(prefs);
  const view = <ChartView compact style={style} bodies={relabel(bodies, prefs.labels)} ascSign={ascSign} ascLon={null} firstLabel={first} centerTitle={title} className="h-full w-full" />;
  return <div className="aspect-square w-full">{noDegrees ? <ChartEnv.Provider value={{ ...env, degrees: false }}>{view}</ChartEnv.Provider> : view}</div>;
}

/* ───────── Bhava Bala ───────── */
function BhavaBalaView({ c }: StudioCtx) {
  const rows = useMemo(() => bhavaBala(c), [c]);
  if (!rows) return <Pane title="Bhava Bala" bodyClass="p-4 text-[13px] text-[var(--st-ink)]/80">Bhava Bala needs a known birth time: house strength is measured from the Lagna degree.</Pane>;
  const max = Math.max(...rows.map((r) => r.total));
  return (
    <Pane title="Bhava Bala — strength of the twelve houses" bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] tabular-nums">
          <thead><tr className="border-b border-[var(--st-line)]"><Th>House</Th><Th>Sign</Th><Th>Lord</Th><Th className="text-right">Adhipati</Th><Th className="text-right">Dig</Th><Th className="text-right">Drishti</Th><Th className="text-right">Total</Th><Th>Rupas</Th><Th className="text-right">Rank</Th><Th className="text-right">SAV</Th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.house} className={cn("border-b border-[var(--st-line)]/60", r.rank <= 3 && "bg-teal/5", r.rank >= 10 && "bg-[var(--st-accent)]/5")}>
                <Td><b>{ord(r.house)}</b> <span className="opacity-60">{HOUSE_THEMES[r.house - 1].split(",")[0]}</span></Td>
                <Td>{SIGNS[r.sign]}</Td><Td>{P(r.lord)}</Td>
                <Td className="text-right">{r.adhipati.toFixed(1)}</Td><Td className="text-right">{r.dig.toFixed(0)}</Td>
                <Td className={cn("text-right", r.drishti < 0 && "text-[var(--st-accent)]")}>{r.drishti.toFixed(1)}</Td>
                <Td className="text-right font-bold">{r.total.toFixed(1)}</Td>
                <Td><div className="flex items-center gap-1.5"><div className="h-2 w-24 overflow-hidden rounded-full bg-[var(--st-head)]"><div className="h-full rounded-full bg-[var(--st-accent)]" style={{ width: `${Math.max(4, (r.total / max) * 100)}%` }} /></div><span className="text-[11px] opacity-70">{(r.total / 60).toFixed(2)}</span></div></Td>
                <Td className="text-right">{r.rank}</Td><Td className="text-right">{r.sav}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[12px]">Strongest: {rows.filter((r) => r.rank <= 3).sort((a, b) => a.rank - b.rank).map((r) => `${ord(r.house)} (${HOUSE_THEMES[r.house - 1].toLowerCase()})`).join("; ")}.</p>
      <Note><b>Method:</b> {BHAVA_BALA_METHOD} Values in virupas (60 virupas = 1 rupa). Because Shadbala here is partial, compare houses with each other rather than against published thresholds.</Note>
    </Pane>
  );
}

/* ───────── Gochara ───────── */
function GocharaView(ctx: StudioCtx) {
  const { c, prefs, birth, tz } = ctx;
  const zone = tz ?? birth.tz;
  const [date, setDate] = useState(() => todayIn(zone));
  const at = useMemo(() => noonIn(date || todayIn(zone), zone), [date, zone]);
  const g = useMemo(() => gochara(c, at), [c, at]);
  const ss = useMemo(() => sadeSati(c, at), [c, at]);
  const fmt = makeFmt(prefs.dateFmt, tz);
  const asc = c.timeKnown ? signOf(c.ascendant) : planet(c, "Mo").sign;
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Pane title="Gochara — transits from the natal Moon" right={<input type="date" aria-label="Transit date" value={date} onChange={(e) => setDate(e.target.value)} className={headCls} />} bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] tabular-nums">
            <thead><tr className="border-b border-[var(--st-line)]"><Th>Planet</Th><Th>Transit</Th><Th className="text-right">From Moon</Th><Th className="text-right">From Lagna</Th><Th>Classical result</Th><Th>Vedha</Th><Th className="text-right">BAV</Th><Th className="text-right">SAV</Th></tr></thead>
            <tbody>
              {g.rows.map((r) => (
                <tr key={r.id} className="border-b border-[var(--st-line)]/60">
                  <Td><b>{P(r.id)}</b>{r.retro && r.id !== "Ra" && r.id !== "Ke" && <span className="ml-1 text-[10px] text-[var(--st-accent)]">R</span>}</Td>
                  <Td>{SIGNS[r.sign]} {formatDeg(degInSign(r.lon))}</Td>
                  <Td className="text-right font-semibold">{ord(r.fromMoon)}</Td>
                  <Td className="text-right">{r.fromLagna ? ord(r.fromLagna) : "—"}</Td>
                  <Td><Yes ok={r.good && !r.vedhaBy.length}>{r.good ? (r.vedhaBy.length ? "Good, obstructed" : "Favourable") : "Unfavourable"}</Yes></Td>
                  <Td className="text-[11.5px]">{r.vedhaBy.length ? `by ${r.vedhaBy.map(P).join(", ")}` : r.good ? "none" : "—"}</Td>
                  <Td className="text-right">{r.bav ?? "—"}</Td><Td className="text-right">{r.sav}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Note><b>Method:</b> positions at local noon of {formatDate(at, zone)} with your ayanamsa. Favourable houses from the Moon follow Phaladeepika (e.g. Jupiter {GOCHARA_GOOD.Ju.join(", ")}; Saturn {GOCHARA_GOOD.Sa.join(", ")}). A good transit is cancelled (vedha) when another planet occupies its paired vedha house; Sun–Saturn and Moon–Mercury do not obstruct each other. BAV is the planet's own Ashtakavarga bindus in the transit sign (4+ is supportive); SAV above 28 is generally helpful.</Note>
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane brand title="Gochara over natal chart" bodyClass="p-1">
          <MiniChart bodies={vedicBodies(g.t)} ascSign={asc} title="Transits" prefs={prefs} first={c.timeKnown ? "Lagna" : "Chandra Lagna"} />
        </Pane>
        <Pane title="Sade Sati & Dhaiya" bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
          <p className="font-bold">{ss.phase ?? "Not running"}</p>
          {ss.current && <p className="mt-1">{ss.current.kind}: {fmt(ss.current.start)} – {fmt(ss.current.end)}</p>}
          {ss.next && <p className="mt-1">Next Sade Sati: about {fmt(ss.next.start)} – {fmt(ss.next.end)}</p>}
          <Note>Saturn in the 12th, 1st and 2nd signs from the natal Moon ({SIGNS[planet(c, "Mo").sign]}). Dates are sign ingresses, with short retrograde exits merged; edges are approximate to a few days.</Note>
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Varshaphala ───────── */
function VarshaView({ c, prefs, birth, tz }: StudioCtx) {
  const birthYear = Number(birth.date.slice(0, 4));
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(Math.max(birthYear + 1, thisYear));
  const v = useMemo(() => varshaphala(c, year, birthYear), [c, year, birthYear]);
  const aspects = useMemo(() => (v ? tajikAspectList(v.chart) : []), [v]);
  const zone = tz ?? birth.tz;
  const years = Array.from({ length: 100 }, (_, i) => birthYear + 1 + i);
  if (!v) return null;
  const vAsc = signOf(v.chart.ascendant);
  return (
    <div className="grid gap-2.5 xl:grid-cols-[340px_minmax(0,1fr)]">
      <div className="grid content-start gap-2.5">
        <Pane brand title={`Varsha chart ${year}–${String(year + 1).slice(2)}`} wid="varsha-chart" bodyClass="p-1">
          <MiniChart bodies={vedicBodies(v.chart)} ascSign={c.timeKnown ? vAsc : planet(v.chart, "Mo").sign} title={`Varsha ${year}`} prefs={prefs} first={c.timeKnown ? "Varsha Lagna" : "Chandra Lagna"} />
        </Pane>
      </div>
      <div className="grid content-start gap-2.5">
        <Pane title="Varshaphala — Tajik annual chart" right={<select aria-label="Year" value={year} onChange={(e) => setYear(Number(e.target.value))} className={headCls}>{years.map((y) => <option key={y} value={y}>{y} (age {y - birthYear})</option>)}</select>} bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="opacity-60">Solar return</dt><dd className="font-semibold">{formatDate(v.at, zone, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, {formatTime(v.at, zone)} <span className="font-normal opacity-60">({zone})</span></dd>
            <dt className="opacity-60">Completed years</dt><dd>{v.age}</dd>
            <dt className="opacity-60">Varsha Lagna</dt><dd>{c.timeKnown ? `${SIGNS[vAsc]} ${formatDeg(degInSign(v.chart.ascendant))}` : "Needs a birth time"}</dd>
            <dt className="opacity-60">Muntha</dt><dd>{v.muntha === null ? "Needs a birth time" : <>{SIGNS[v.muntha]}, {ord(v.munthaHouse!)} house of the year · lord {P(SIGN_LORDS[v.muntha])}{[6, 8, 12].includes(v.munthaHouse!) && <span className="ml-1 text-[var(--st-accent)]">(dusthana — traditionally a harder year for Muntha matters)</span>}</>}</dd>
            <dt className="opacity-60">Return at</dt><dd>{v.dayBirth ? "Day (Sun above the horizon)" : "Night (Sun below the horizon)"}</dd>
          </dl>
          <p className="mt-3 text-[11px] font-bold uppercase tracking-wider opacity-60">Office-bearers (Panchadhikari)</p>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {v.officials.map((o) => <li key={o.role} className="rounded border border-[var(--st-line)] px-2 py-1"><b>{o.role}:</b> {P(o.id)} <span className="opacity-60">— {o.why}</span></li>)}
          </ul>
          <Note><b>Method:</b> {VARSHA_METHOD}</Note>
        </Pane>
        <Pane title="Varsha positions & Tajik aspects" bodyClass="grid gap-3 p-2.5 text-[12.5px] text-[var(--st-ink)] lg:grid-cols-2">
          <table className="w-full tabular-nums">
            <thead><tr className="border-b border-[var(--st-line)]"><Th>Planet</Th><Th>Position</Th><Th className="text-right">House</Th></tr></thead>
            <tbody>{VEDIC_PLANETS.map((id) => { const p = planet(v.chart, id); return <tr key={id} className="border-b border-[var(--st-line)]/60"><Td><b>{P(id)}</b>{p.retro && id !== "Ra" && id !== "Ke" ? " (R)" : ""}</Td><Td>{SIGNS[p.sign]} {formatDeg(p.deg)}</Td><Td className="text-right">{c.timeKnown ? ((p.sign - vAsc + 12) % 12) + 1 : "—"}</Td></tr>; })}</tbody>
          </table>
          <ul className="space-y-1">
            {aspects.length ? aspects.map((a) => (
              <li key={a.fast + a.slow} className="flex flex-wrap items-center gap-1.5 rounded border border-[var(--st-line)] px-2 py-1">
                <b>{P(a.fast)} – {P(a.slow)}</b><span className="opacity-70">{a.aspect?.label}</span>
                {a.ithasala && <Yes ok>Ithasala{a.purna ? " (exact)" : ""}</Yes>}{a.ishrafa && <Yes ok={false}>Ishrafa</Yes>}
              </li>
            )) : <li className="opacity-70">No Tajik aspects between the seven planets this year.</li>}
          </ul>
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Panchang & Muhurtha ───────── */
const RIKTA = [3, 8, 13]; // Chaturthi, Navami, Chaturdashi (0-based within a paksha)
function PanchangView({ c, prefs, birth, tz }: StudioCtx) {
  const places = [{ id: "birth", label: `Birth place — ${birth.place}`, lat: birth.lat, lon: birth.lon, tz: tz ?? birth.tz }, ...(prefs.defaultPlace ? [{ id: "default", label: `Default — ${prefs.defaultPlace.place}`, ...prefs.defaultPlace }] : [])];
  const [pid, setPid] = useState(places[places.length - 1].id);
  const pl = places.find((p) => p.id === pid) ?? places[0];
  const [date, setDate] = useState(() => todayIn(pl.tz));
  const ayan = c.settings.ayanamsa === "tropical" ? "lahiri" : c.settings.ayanamsa;
  const moon = planet(c, "Mo");
  const day = useMemo(() => {
    const [y, m, d] = (date || todayIn(pl.tz)).split("-").map(Number);
    const sr = sunriseOn(y, m - 1, d, pl.lat, pl.lon, pl.tz);
    const p = computePanchang(new Date(sr.getTime() + 60000), pl.lat, pl.lon, pl.tz, ayan);
    const next = sunriseOn(y, m - 1, d + 1, pl.lat, pl.lon, pl.tz);
    const mu = p.sunrise && p.sunset ? extraMuhurtas(p.sunrise, p.sunset, next, p.weekday) : { good: [], bad: [] };
    const tara = tarabalam(p.nakshatra.index)[moon.nakshatra];
    const chandra = chandrabalam(siderealMoonSun(sr, ayan).moon / 30 | 0)[moon.sign];
    return { p, mu, tara, chandra };
  }, [date, pl.lat, pl.lon, pl.tz, ayan, moon.nakshatra, moon.sign]);
  const days = useMemo(() => {
    const [y, m, d] = (date || todayIn(pl.tz)).split("-").map(Number);
    return Array.from({ length: 30 }, (_, i) => {
      const sr = sunriseOn(y, m - 1, d + i, pl.lat, pl.lon, pl.tz);
      const s = siderealMoonSun(sr, ayan);
      const nak = Math.floor(s.moon / (360 / 27));
      const tithi = Math.floor((((s.moon - s.sun) % 360) + 360) % 360 / 12);
      const tara = tarabalam(nak)[moon.nakshatra];
      const ch = chandrabalam(Math.floor(s.moon / 30))[moon.sign];
      const rikta = RIKTA.includes(tithi % 15) || tithi === 29;
      return { sr, nak, tithi, tara, ch, rikta, ok: tara.good === true && ch.good && !rikta };
    });
  }, [date, pl.lat, pl.lon, pl.tz, ayan, moon.nakshatra, moon.sign]);
  const { p, mu, tara, chandra } = day;
  const T = (d: Date | null | undefined) => (d ? formatTime(d, pl.tz) : "—");
  const span = (x: Period | null) => (x ? `${T(x.start)} – ${T(x.end)}` : "—");
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Pane title="Panchang" right={<><select aria-label="Place" value={pid} onChange={(e) => setPid(e.target.value)} className={cn(headCls, "max-w-[14rem]")}>{places.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select><input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} className={headCls} /></>} bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="opacity-60">Vara</dt><dd className="font-semibold">{p.vara}</dd>
          <dt className="opacity-60">Tithi</dt><dd>{p.tithi.paksha} {p.tithi.name}{p.tithi.ends && <span className="opacity-60"> · until {T(p.tithi.ends)}</span>}</dd>
          <dt className="opacity-60">Nakshatra</dt><dd>{p.nakshatra.name} pada {p.nakshatra.pada} ({P(p.nakshatra.lord)}){p.nakshatra.ends && <span className="opacity-60"> · until {T(p.nakshatra.ends)}</span>}</dd>
          <dt className="opacity-60">Yoga</dt><dd>{p.yoga.name}{p.yoga.ends && <span className="opacity-60"> · until {T(p.yoga.ends)}</span>}</dd>
          <dt className="opacity-60">Karana</dt><dd>{p.karana.name}{p.karana.ends && <span className="opacity-60"> · until {T(p.karana.ends)}</span>}</dd>
          <dt className="opacity-60">Sunrise / sunset</dt><dd>{T(p.sunrise)} / {T(p.sunset)}</dd>
        </dl>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-wider opacity-60">For {birth.name || "this chart"}</p>
        <div className="mt-1 grid gap-1.5 sm:grid-cols-2">
          <p className="rounded border border-[var(--st-line)] px-2 py-1.5">Tarabala: <b>{tara.tara}</b> <Yes ok={tara.good}>{tara.good === null ? "Neutral" : tara.good ? "Good" : "Avoid"}</Yes><br /><span className="text-[11px] opacity-60">Day star counted from birth star {NAKSHATRAS[moon.nakshatra]}</span></p>
          <p className="rounded border border-[var(--st-line)] px-2 py-1.5">Chandrabala: <b>{ord(chandra.house)} from Moon</b> <Yes ok={chandra.good}>{chandra.good ? "Good" : "Weak"}</Yes><br /><span className="text-[11px] opacity-60">Good in 1, 3, 6, 7, 10, 11 from {SIGNS[moon.sign]}</span></p>
        </div>
        <Note>Tithi, nakshatra, yoga and karana are those running at local sunrise, which classically name the day.</Note>
      </Pane>
      <Pane title="Muhurtha — good and avoided times" bodyClass="grid gap-3 p-2.5 text-[12.5px] text-[var(--st-ink)] sm:grid-cols-2">
        <div>
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-teal">Auspicious</p>
          <ul className="space-y-0.5">
            {[["Brahma Muhurta", span(p.brahmaMuhurta)], ["Abhijit", span(p.abhijit)], ...mu.good.map((x) => [x.name, span(x)])].map(([n, s]) => <li key={n} className="flex justify-between gap-2"><span>{n}</span><span className="tabular-nums opacity-80">{s}</span></li>)}
          </ul>
        </div>
        <div>
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--st-accent)]">Avoid</p>
          <ul className="space-y-0.5">
            {[["Rahu Kalam", span(p.rahuKalam)], ["Yamaganda", span(p.yamaganda)], ["Gulika Kalam", span(p.gulika)], ...mu.bad.map((x) => [x.name, span(x)])].map(([n, s], i) => <li key={n + i} className="flex justify-between gap-2"><span>{n}</span><span className="tabular-nums opacity-80">{s}</span></li>)}
          </ul>
        </div>
        <div className="sm:col-span-2">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider opacity-60">Day Choghadiya</p>
          <ul className="grid grid-cols-2 gap-1 md:grid-cols-4">
            {p.choghadiya.slice(0, 8).map((x) => <li key={x.start.getTime()} className={cn("rounded border px-1.5 py-1 text-[11.5px]", x.quality === "Best" || x.quality === "Good" ? "border-teal/40 bg-teal/5" : x.quality === "Inauspicious" ? "border-[var(--st-accent)]/40 bg-[var(--st-accent)]/5" : "border-[var(--st-line)]")}><b>{x.name}</b> <span className="opacity-70">{T(x.start)}</span></li>)}
          </ul>
        </div>
      </Pane>
      <Pane title="Personal muhurtha finder — next 30 days" className="xl:col-span-2" bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
        <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {days.map((d) => (
            <li key={d.sr.getTime()} className={cn("rounded border px-2 py-1.5", d.ok ? "border-teal/50 bg-teal/5" : "border-[var(--st-line)] opacity-75")}>
              <p className="flex items-center justify-between gap-1"><b>{formatDate(d.sr, pl.tz, { weekday: "short", day: "numeric", month: "short" })}</b>{d.ok && <Yes ok>Good</Yes>}</p>
              <p className="text-[11.5px] opacity-75">{tithiLabel(d.tithi)} · {NAKSHATRAS[d.nak]}</p>
              <p className="text-[11px] opacity-60">Tara {d.tara.tara} · Moon {ord(d.ch.house)}{d.rikta ? " · Rikta/Amavasya" : ""}</p>
            </li>
          ))}
        </ul>
        <Note><b>Method:</b> a day is marked good when the Tarabala is favourable (Sampat, Kshema, Sadhana, Mitra or Param Mitra), the transit Moon gives Chandrabala, and the sunrise tithi is not Rikta (Chaturthi, Navami, Chaturdashi) or Amavasya. This screens days for the person; choosing the exact time for a specific event (Lagna, weekday and nakshatra rules per event) still needs an astrologer. Full yearly calendar on the <Link to="/panchang" className="font-semibold text-[var(--st-accent)] hover:underline">Panchang page</Link>.</Note>
      </Pane>
    </div>
  );
}

/* ───────── Doshas ───────── */
function useDoshas(c: ChartData) {
  const ss = useMemo(() => sadeSati(c), [c]);
  const list = useMemo(() => doshas(c, ss), [c, ss]);
  return { ss, list };
}
function DoshaView({ c, onRemedies }: StudioCtx & { onRemedies: () => void }) {
  const { list } = useDoshas(c);
  return (
    <div>
      <p className="mb-2 text-[12.5px] text-[var(--st-ink)]"><b>{list.filter((d) => d.present).length} of {list.length}</b> checks present. Each check states its rule; a present dosha is a pattern to understand, never a verdict.</p>
      <div className="grid gap-2.5 md:grid-cols-2 2xl:grid-cols-3">
        {list.map((d) => (
          <Pane key={d.key} wid={`dosha-${d.key}`} label={d.name} title={d.name} right={<Yes ok={!d.present}>{d.present ? "Present" : "Absent"}</Yes>} bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
            <p><span className="font-semibold">Rule:</span> {d.rule}</p>
            <p className="mt-1 opacity-80">{d.detail}</p>
            {d.cancels && d.cancels.length > 0 && <p className="mt-1.5 rounded bg-teal/10 px-2 py-1"><b>Cancellation:</b> {d.cancels.join("; ")}.</p>}
            <div className="mt-2 flex flex-wrap gap-3">
              {d.present && <button onClick={onRemedies} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--st-accent)] hover:underline">Suggested remedies <ArrowRight className="h-3.5 w-3.5" /></button>}
              {d.key === "mangal" && <Link to="/software/matching" className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--st-accent)] hover:underline">Ashta-Kuta & Mangal matching <ArrowRight className="h-3.5 w-3.5" /></Link>}
            </div>
          </Pane>
        ))}
      </div>
      <p className="mt-2 flex items-start gap-1.5 text-[11px] text-[var(--st-ink)]/60"><AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />Pitru Dosha has no single classical definition, so it is not diagnosed automatically. Please never pay for fear-based "dosha removal".</p>
    </div>
  );
}

/* ───────── Arudha & Upapada ───────── */
function UpapadaView({ c, prefs }: StudioCtx) {
  const padas = useMemo(() => arudhaPadas(c), [c]);
  const ks = useMemo(() => karakas(c, prefs.karaka), [c, prefs.karaka]);
  if (!padas) return <Pane title="Arudha padas & Upapada" bodyClass="p-4 text-[13px] text-[var(--st-ink)]/80">Arudha padas are counted from the Lagna and need a known birth time. Chara karakas are in the Main Kundli window "Jaimini karakas and Arudha".</Pane>;
  const ul = padas[11];
  const in2 = (ul.sign + 1) % 12;
  const occ = (s: number) => VEDIC_PLANETS.filter((id) => planet(c, id).sign === s);
  const dk = ks[ks.length - 1];
  const bodies = padas.map((p) => ({ id: `pada-${p.house}`, label: p.house === 1 ? "AL" : p.house === 12 ? "UL" : `A${p.house}`, lon: p.sign * 30 + 15 }));
  return (
    <div className="grid gap-2.5 xl:grid-cols-[340px_minmax(0,1fr)]">
      <Pane brand title="Arudha padas (A1–A12)" wid="pada-chart" bodyClass="p-1">
        <MiniChart noDegrees bodies={bodies} ascSign={signOf(c.ascendant)} title="Padas" prefs={prefs} first="Lagna" />
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane title="Upapada Lagna (UL) — Jaimini" bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="opacity-60">Upapada</dt><dd className="font-semibold">{SIGNS[ul.sign]} (arudha of the 12th house)</dd>
            <dt className="opacity-60">UL lord</dt><dd>{P(SIGN_LORDS[ul.sign])} in {SIGNS[planet(c, SIGN_LORDS[ul.sign]).sign]}, {ord(((planet(c, SIGN_LORDS[ul.sign]).sign - ul.sign + 12) % 12) + 1)} from UL</dd>
            <dt className="opacity-60">Planets in UL</dt><dd>{occ(ul.sign).map(P).join(", ") || "none"}</dd>
            <dt className="opacity-60">2nd from UL</dt><dd>{SIGNS[in2]} — {occ(in2).map(P).join(", ") || "no planets"}</dd>
            <dt className="opacity-60">Darakaraka</dt><dd>{P(dk.id)} ({dk.name}), {ord(((planet(c, dk.id).sign - ul.sign + 12) % 12) + 1)} from UL</dd>
            <dt className="opacity-60">Darapada (A7)</dt><dd>{SIGNS[padas[6].sign]}</dd>
          </dl>
          <Note>In the Jaimini and Parashari tradition the Upapada describes marriage and the spouse; the 2nd from it is read for the continuity of the marriage, with benefic influence there traditionally supportive and malefic influence calling for care. Read together with the 7th house, its lord, Venus and the Darakaraka.</Note>
        </Pane>
        <Pane title="Arudha padas & chara karakas" bodyClass="grid gap-3 p-2.5 text-[12.5px] text-[var(--st-ink)] lg:grid-cols-2">
          <table className="w-full">
            <thead><tr className="border-b border-[var(--st-line)]"><Th>Pada</Th><Th>Sign</Th><Th>House lord</Th></tr></thead>
            <tbody>{padas.map((p) => <tr key={p.house} className={cn("border-b border-[var(--st-line)]/60", [1, 7, 12].includes(p.house) && "bg-[var(--st-head)]/60 font-semibold")}><Td>{p.name}</Td><Td>{SIGNS[p.sign]}</Td><Td>{P(p.lord)}</Td></tr>)}</tbody>
          </table>
          <table className="w-full">
            <thead><tr className="border-b border-[var(--st-line)]"><Th>Karaka</Th><Th>Planet</Th><Th className="text-right">Degree</Th></tr></thead>
            <tbody>{ks.map((k) => <tr key={k.short} className="border-b border-[var(--st-line)]/60" title={k.meaning}><Td>{k.name} <span className="opacity-60">({k.short})</span></Td><Td>{P(k.id)}</Td><Td className="text-right tabular-nums">{formatDeg(k.deg)}</Td></tr>)}</tbody>
          </table>
          <Note><b>Method:</b> count from a house to its lord, then as many again; if that lands in the house itself or the 7th from it, take the 10th from there. Scorpio and Aquarius use Mars and Saturn as single lords. {prefs.karaka}-karaka scheme (Settings › Chara karaka scheme).</Note>
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Remedies ───────── */
interface Suggested { r: Remedy; why: string[] }
function suggestRemedies(c: ChartData, list: Dosha[]): { concerns: string[]; items: Suggested[] } {
  const weak = weakPlanets(c).map((id) => `Weak ${P(id)}`);
  const cur = currentDasha(vimshottari(c).periods);
  const md = cur.md?.lord;
  const period = md === "Ra" ? "Rahu period" : md === "Ke" ? "Ketu period" : md === "Sa" ? "Saturn period" : null;
  const concerns = [...new Set([...weak, ...list.filter((d) => d.present).map((d) => d.concern), ...(period ? [period] : []), "General wellbeing"])];
  const items = REMEDIES.map((r) => ({ r, why: r.concerns.filter((x) => concerns.includes(x)) }))
    .filter((x) => x.why.length)
    .sort((a, b) => a.r.step - b.r.step || b.why.length - a.why.length || (a.r.cost === "Free" ? -1 : 1));
  return { concerns, items };
}
function RemediesView({ c }: StudioCtx) {
  const { list } = useDoshas(c);
  const { concerns, items } = useMemo(() => suggestRemedies(c, list), [c, list]);
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 6);
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--st-ink)]">
          <span className="font-semibold">Based on:</span>
          {concerns.map((x) => <span key={x} className="rounded-full border border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-0.5">{x}</span>)}
        </div>
        <div className="grid gap-2.5 md:grid-cols-2">
          {shown.map(({ r, why }) => (
            <Pane key={r.id} wid={`rem-${r.id}`} label={r.title} title={r.title} right={<span className="text-[10px] font-semibold opacity-70">Step {r.step} · {r.cost} · {r.minutes} min</span>} bodyClass="p-2.5 text-[12.5px] text-[var(--st-ink)]">
              <p>{r.summary}</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[12px] opacity-85">{r.how.slice(0, 3).map((h) => <li key={h}>{h}</li>)}</ul>
              {r.mantra && <p className="mt-1.5 rounded bg-[var(--st-head)]/60 px-2 py-1 italic">{r.mantra}</p>}
              {r.caution && <p className="mt-1 text-[11.5px] text-[var(--st-accent)]">{r.caution}</p>}
              <p className="mt-1.5 text-[11px] opacity-60">Suggested for: {why.join(", ")} · {r.source}</p>
              <Link to={`/remedies?r=${r.id}`} className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--st-accent)] hover:underline">How to do it <ArrowRight className="h-3.5 w-3.5" /></Link>
            </Pane>
          ))}
        </div>
        {items.length > 6 && <button onClick={() => setAll((v) => !v)} className="mt-2 text-[12.5px] font-semibold text-[var(--st-accent)] hover:underline">{all ? "Show fewer" : `Show all ${items.length}`}</button>}
      </div>
      <Pane title="The remedy ladder" bodyClass="p-2.5 text-[12px] text-[var(--st-ink)]">
        <ol className="space-y-1.5">{LADDER.map((s) => <li key={s.step}><b>{s.step}. {s.name}</b> — {s.line}<br /><span className="opacity-70">{s.note}</span></li>)}</ol>
        <Note><b>How suggestions are chosen:</b> planets with low Uchcha bala or in debility, doshas present in this chart, and a running Rahu, Ketu or Saturn Mahadasha are matched to traditional remedies, free conduct and mantra steps first. Gemstones are never suggested automatically.</Note>
      </Pane>
    </div>
  );
}

/* ───────── Automated report ───────── */
interface RSection { h: string; lines: string[] }
function buildReport(ctx: StudioCtx, list: Dosha[], ss: ReturnType<typeof sadeSati>): RSection[] {
  const { c, birth, prefs, tz } = ctx;
  const fmt = makeFmt(prefs.dateFmt, tz);
  const moon = planet(c, "Mo"), sun = planet(c, "Su");
  const asc = signOf(c.ascendant);
  const out: RSection[] = [];
  out.push({ h: "Birth data", lines: [`${birth.name || "Unnamed"} · ${birth.date} ${birth.timeUnknown ? "(time unknown)" : birth.time} · ${birth.place} (${birth.lat.toFixed(2)}, ${birth.lon.toFixed(2)})`, `Sidereal zodiac, ${c.settings.ayanamsa} ayanamsa ${c.ayanamsa.toFixed(4)}°, ${c.settings.node} node.`] });
  const core: string[] = [];
  if (c.timeKnown) {
    const ll = SIGN_LORDS[asc], lp = planet(c, ll);
    core.push(`Lagna ${SIGNS[asc]} ${formatDeg(degInSign(c.ascendant))}: ${SIGN_TRAITS[asc]}`);
    core.push(`Lagna lord ${P(ll)} in ${SIGNS[lp.sign]}, ${ord(c.signHouseOf[ll])} house${lp.dignity ? `, ${lp.dignity.toLowerCase()}` : ""}.`);
  } else core.push("Birth time unknown: the Moon's sign is used as Lagna (Chandra Lagna).");
  core.push(`Moon in ${SIGNS[moon.sign]}, ${NAKSHATRAS[moon.nakshatra]} pada ${moon.pada} (lord ${P(moon.nakLord)}): ${SIGN_TRAITS[moon.sign]}`);
  core.push(`Sun in ${SIGNS[sun.sign]}: ${SIGN_TRAITS[sun.sign]}`);
  out.push({ h: "Core placements", lines: core });
  const ref = c.timeKnown ? asc : moon.sign;
  out.push({ h: "Planets by house", lines: VEDIC_PLANETS.map((id) => {
    const p = planet(c, id);
    const h = ((p.sign - ref + 12) % 12) + 1;
    return `${P(id)} in ${SIGNS[p.sign]} ${formatDeg(p.deg)}${p.retro && id !== "Ra" && id !== "Ke" ? " (retrograde)" : ""}${p.dignity ? `, ${p.dignity.toLowerCase()}` : ""} — ${ord(h)} house (${HOUSE_THEMES[h - 1].toLowerCase()}). ${P(id)} signifies ${PLANET_THEMES[id].toLowerCase()}.`;
  }) });
  const bb = bhavaBala(c);
  if (bb) {
    const sorted = [...bb].sort((a, b) => a.rank - b.rank);
    out.push({ h: "House strength (Bhava Bala)", lines: [`Strongest: ${sorted.slice(0, 3).map((r) => `${ord(r.house)} (${HOUSE_THEMES[r.house - 1].toLowerCase()})`).join("; ")}.`, `Needs most support: ${sorted.slice(-2).map((r) => `${ord(r.house)} (${HOUSE_THEMES[r.house - 1].toLowerCase()})`).join("; ")}.`] });
  }
  const ys = [...detectYogas(c).filter((y) => y.present && y.category !== "Dosha").map((y) => `${y.name}: ${y.rule}`), ...extendedYogas(c).filter((y) => y.present).map((y) => `${y.name}: ${y.prediction || y.rule}`)];
  out.push({ h: "Yogas", lines: ys.length ? ys.slice(0, 10) : ["No major classical yogas detected."] });
  const cur = currentDasha(vimshottari(c).periods);
  const dl: string[] = [];
  if (cur.md) dl.push(`Mahadasha ${P(cur.md.lord)} ${fmt(cur.md.start)} – ${fmt(cur.md.end)}: ${PLANET_THEMES[cur.md.lord].toLowerCase()} come forward.`);
  if (cur.ad) dl.push(`Antardasha ${P(cur.ad.lord)} until ${fmt(cur.ad.end)}.`);
  if (cur.pd) dl.push(`Pratyantardasha ${P(cur.pd.lord)} until ${fmt(cur.pd.end)}.`);
  out.push({ h: "Running Vimshottari dasha", lines: dl.length ? dl : ["Outside the computed dasha range."] });
  const g = gochara(c, new Date());
  const ju = g.rows.find((r) => r.id === "Ju")!, sa = g.rows.find((r) => r.id === "Sa")!;
  out.push({ h: "Transits today", lines: [`Jupiter in ${SIGNS[ju.sign]}, ${ord(ju.fromMoon)} from the Moon — ${ju.good ? (ju.vedhaBy.length ? "favourable but obstructed (vedha)" : "classically favourable") : "classically less favourable"}.`, `Saturn in ${SIGNS[sa.sign]}, ${ord(sa.fromMoon)} from the Moon. ${ss.phase ?? "No Sade Sati or Dhaiya running."}`] });
  const dp = list.filter((d) => d.present);
  out.push({ h: "Doshas", lines: dp.length ? dp.map((d) => `${d.name}: ${d.detail}${d.cancels?.length ? ` Cancellation: ${d.cancels.join("; ")}.` : ""}`) : ["None of the checked doshas is present."] });
  const rem = suggestRemedies(c, list).items.slice(0, 4);
  out.push({ h: "Suggested remedies", lines: rem.map(({ r }) => `${r.title} (step ${r.step}, ${r.cost.toLowerCase()}): ${r.summary}`) });
  out.push({ h: "Please note", lines: ["This report is generated automatically from classical rules and the chart's own data. It describes traditional associations, not certain events. For health, legal or money decisions, consult a qualified professional."] });
  return out;
}
function ReportView(ctx: StudioCtx) {
  const { ss, list } = useDoshas(ctx.c);
  const rep = useMemo(() => buildReport(ctx, list, ss), [ctx, list, ss]);
  const download = () => {
    const txt = [`Astro Prophecies · Jyotish Studio report`, ``, ...rep.flatMap((s) => [s.h.toUpperCase(), ...s.lines.map((l) => `• ${l}`), ""])].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain;charset=utf-8" }));
    a.download = `${(ctx.birth.name || "chart").replace(/[^\w-]+/g, "_")}-jyotish-report.txt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <Pane title={`Automated report — ${ctx.birth.name || "Unnamed chart"}`} right={<>
      <button onClick={() => window.print()} className="inline-flex items-center gap-1 rounded px-1.5 text-[11px] font-semibold hover:bg-[var(--st-pane)] print:hidden"><Printer className="h-3.5 w-3.5" />Print</button>
      <button onClick={download} className="inline-flex items-center gap-1 rounded px-1.5 text-[11px] font-semibold hover:bg-[var(--st-pane)] print:hidden"><Download className="h-3.5 w-3.5" />Download</button>
    </>} bodyClass="p-4 text-[13px] leading-relaxed text-[var(--st-ink)]">
      <div className="mx-auto max-w-3xl space-y-4">
        {rep.map((s) => (
          <section key={s.h}>
            <h3 className="border-b border-[var(--st-line)] pb-0.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--st-accent)]">{s.h}</h3>
            <ul className="mt-1.5 space-y-1">{s.lines.map((l) => <li key={l}>{l}</li>)}</ul>
          </section>
        ))}
      </div>
    </Pane>
  );
}

/* ───────── Tab ───────── */
export function AnalysisTab({ sub, onSub, ...ctx }: StudioCtx & { sub: AnalysisId; onSub: (s: AnalysisId) => void }) {
  let body: ReactNode;
  if (sub === "bhava") body = <BhavaBalaView {...ctx} />;
  else if (sub === "gochara") body = <GocharaView {...ctx} />;
  else if (sub === "varsha") body = <VarshaView {...ctx} />;
  else if (sub === "panchang") body = <PanchangView {...ctx} />;
  else if (sub === "doshas") body = <DoshaView {...ctx} onRemedies={() => onSub("remedies")} />;
  else if (sub === "upapada") body = <UpapadaView {...ctx} />;
  else if (sub === "remedies") body = <RemediesView {...ctx} />;
  else body = <ReportView {...ctx} />;
  return (
    <div>
      <div role="tablist" aria-label="Analysis tools" className="mb-2.5 flex flex-wrap gap-1 print:hidden">
        {ANALYSIS_SECTIONS.map(([id, l]) => (
          <button key={id} role="tab" aria-selected={sub === id} onClick={() => onSub(id)}
            className={cn("rounded-full border px-3.5 py-1 text-[12.5px] font-semibold transition-colors", sub === id ? "border-[var(--st-ink)] bg-[var(--st-ink)] text-[var(--st-pane)]" : "border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)] hover:border-[var(--st-ink)]/50")}>{l}</button>
        ))}
      </div>
      {body}
    </div>
  );
}
