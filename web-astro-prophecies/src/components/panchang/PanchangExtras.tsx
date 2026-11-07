import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Container, SectionTitle } from "@/components/layout/PageShell";
import { Panel } from "@/components/kundli/Sections";
import { LIGHT_TONES } from "@/components/charts/ChartView";
import { formatDate, formatTime } from "@/lib/astro/time";
import { NAKSHATRAS, PLANET_NAMES, SIGNS, SIGNS_SANSKRIT } from "@/lib/astro/constants";
import {
  hinduDate, extraMuhurtas, lagnaTable, tarabalam, chandrabalam, sunriseOn, monthCalendar, yearEvents, yearTransits, yearEclipses,
  type YearEvent,
} from "@/lib/astro/panchang-extra";
import type { Panchang, Period } from "@/lib/astro/panchang";
import { cn } from "@/lib/utils";

type City = { lat: number; lon: number; tz: string; name: string };

export function HinduCalendarStrip({ at }: { at: Date }) {
  const h = useMemo(() => hinduDate(at), [at]);
  const items: [string, string][] = [
    ["Month (amanta)", `${h.adhika ? "Adhika " : ""}${h.amanta}`],
    ["Month (purnimanta)", `${h.adhika ? "Adhika " : ""}${h.purnimanta}`],
    ["Vikram Samvat", String(h.vikram)],
    ["Shaka Samvat", `${h.shaka} · ${h.samvatsara}`],
    ["Ritu", h.ritu],
    ["Ayana", h.ayana],
    ["Sun rashi", `${SIGNS_SANSKRIT[h.sunSign]} (${SIGNS[h.sunSign]})`],
    ["Moon rashi", `${SIGNS_SANSKRIT[h.moonSign]} (${SIGNS[h.moonSign]})`],
  ];
  return (
    <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gold/30 bg-gold/20 sm:grid-cols-4">
      {items.map(([k, v]) => (
        <div key={k} className="bg-cosmic-deep/70 px-4 py-3">
          <dt className="text-[11px] uppercase tracking-wider text-gold-soft">{k}</dt>
          <dd className="font-semibold text-cream">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Row({ p, tz, tone }: { p: Period; tz: string; tone: "good" | "bad" }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex items-center gap-2 text-plum"><span className={cn("h-2.5 w-2.5 rounded-full", tone === "bad" ? "bg-magenta" : "bg-teal")} />{p.name}</span>
      <span className="tabular-nums text-plum/85">{formatTime(p.start, tz)} – {formatTime(p.end, tz)}</span>
    </li>
  );
}

export function useNextSunrise(date: string, city: City) {
  return useMemo(() => {
    const d = new Date(date + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + 1);
    return sunriseOn(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), city.lat, city.lon, city.tz);
  }, [date, city]);
}

export function ExtraMuhurtaRows({ p, nextSunrise, tz, kind }: { p: Panchang; nextSunrise: Date; tz: string; kind: "good" | "bad" }) {
  if (!p.sunrise || !p.sunset) return null;
  const m = extraMuhurtas(p.sunrise, p.sunset, nextSunrise, p.weekday);
  return <>{m[kind].map((x) => <Row key={x.name + x.start.getTime()} p={x} tz={tz} tone={kind} />)}</>;
}

const TABS = ["Lagna", "Tarabalam", "Chandrabalam"] as const;

export function DayTables({ p, nextSunrise, city, isToday }: { p: Panchang; nextSunrise: Date; city: City; isToday: boolean }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Lagna");
  const lagnas = useMemo(() => (p.sunrise ? lagnaTable(p.sunrise, nextSunrise, city.lat, city.lon) : []), [p.sunrise, nextSunrise, city]);
  const tara = useMemo(() => tarabalam(p.nakshatra.index), [p.nakshatra.index]);
  const chandra = useMemo(() => chandrabalam(hinduDate(p.at).moonSign), [p.at]);
  const now = Date.now();
  return (
    <Panel title="Day tables" className="lg:col-span-3">
      <div role="tablist" aria-label="Day tables" className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold", tab === t ? "bg-cosmic text-cream" : "bg-gold/15 text-plum hover:bg-gold/25")}>{t}</button>)}
      </div>
      {tab === "Lagna" && (
        <>
          <p className="mb-3 text-sm text-plum/70">The rising sign (Lagna) from sunrise to the next sunrise in {city.name} — used to pick a fixed (sthira) Lagna for lasting beginnings.</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {lagnas.map((l, i) => {
              const live = isToday && now >= l.start.getTime() && now < l.end.getTime();
              const nature = [1, 4, 7, 10].includes(l.sign) ? "Fixed" : [0, 3, 6, 9].includes(l.sign) ? "Movable" : "Dual";
              return (
                <div key={i} className={cn("flex items-center justify-between rounded-lg border border-gold/30 bg-white/70 px-3 py-2", live && "ring-2 ring-saffron")}>
                  <span><span className="font-semibold text-plum">{SIGNS_SANSKRIT[l.sign]}</span> <span className="text-xs text-plum/60">{SIGNS[l.sign]} · {nature}</span></span>
                  <span className="text-sm tabular-nums text-plum/80">{formatTime(l.start, city.tz)}–{formatTime(l.end, city.tz)}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
      {tab === "Tarabalam" && (
        <>
          <p className="mb-3 text-sm text-plum/70">Find your birth nakshatra: green means today's nakshatra ({NAKSHATRAS[p.nakshatra.index]}) gives you a favourable tara. Counted from your birth star, in nines.</p>
          <ul className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
            {tara.map((t) => (
              <li key={t.birth} className={cn("flex justify-between rounded-md px-2.5 py-1.5 text-sm", t.good === true ? "bg-teal/12 text-teal-deep" : t.good === false ? "bg-magenta/8 text-magenta" : "bg-gold/15 text-plum")}>
                <span className="font-semibold">{t.name}</span><span className="text-xs">{t.tara}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {tab === "Chandrabalam" && (
        <>
          <p className="mb-3 text-sm text-plum/70">Find your Moon sign (rashi): the transiting Moon in the 1st, 3rd, 6th, 7th, 10th or 11th from it gives Chandrabalam. Valid until the Moon changes sign.</p>
          <ul className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
            {chandra.map((c) => (
              <li key={c.birth} className={cn("flex justify-between rounded-md px-2.5 py-1.5 text-sm", c.good ? "bg-teal/12 text-teal-deep" : "bg-magenta/8 text-magenta")}>
                <span className="font-semibold">{SIGNS_SANSKRIT[c.birth]} <span className="font-normal opacity-70">({SIGNS[c.birth]})</span></span><span className="text-xs">Moon in {c.house}{c.house === 1 ? "st" : c.house === 2 ? "nd" : c.house === 3 ? "rd" : "th"}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TAG_TONE: Record<string, string> = { Ekadashi: "bg-teal text-white", Purnima: "bg-gold text-plum", Amavasya: "bg-cosmic text-cream", Sankranti: "bg-saffron-deep text-white" };

export function MonthAndYear({ date, city, onPick }: { date: string; city: City; onPick: (d: string) => void }) {
  const [y0, m0] = date.split("-").map(Number);
  const [ym, setYm] = useState<[number, number]>([y0, m0 - 1]);
  const [y, m] = ym;
  const events = useMemo(() => yearEvents(y, city.lat, city.lon, city.tz), [y, city]);
  const days = useMemo(() => monthCalendar(y, m, city.lat, city.lon, city.tz, events), [y, m, city, events]);
  const transits = useMemo(() => yearTransits(y), [y]);
  const eclipses = useMemo(() => yearEclipses(y, city.lat, city.lon), [y, city]);
  const [list, setList] = useState<"vrat" | "transits" | "eclipses">("vrat");
  const [kind, setKind] = useState<YearEvent["kind"] | "all">("all");
  const lead = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const go = (n: number) => { const d = new Date(Date.UTC(y, m + n, 1)); setYm([d.getUTCFullYear(), d.getUTCMonth()]); };
  const key = (d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const monthName = new Date(Date.UTC(y, m, 15)).toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <section className="band-cream border-y border-gold/30 py-10">
        <Container>
          <SectionTitle title="Monthly calendar" sub={`Tithi and nakshatra at sunrise in ${city.name}. Tap a day to open its Panchang.`} action={
            <div className="flex items-center gap-2">
              <button className="btn-outline-plum" onClick={() => go(-1)} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
              <span className="min-w-[150px] text-center font-display text-xl font-semibold text-plum">{monthName}</span>
              <button className="btn-outline-plum" onClick={() => go(1)} aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
            </div>
          } />
          <div className="overflow-x-auto">
            <div className="grid min-w-[720px] grid-cols-7 gap-1.5">
              {WEEK.map((w) => <div key={w} className="pb-1 text-center text-xs font-bold uppercase tracking-wider text-plum/60">{w}</div>)}
              {Array.from({ length: lead }, (_, i) => <div key={`e${i}`} />)}
              {days.map((d) => {
                const sel = key(d.day) === date;
                return (
                  <button key={d.day} onClick={() => onPick(key(d.day))} aria-pressed={sel}
                    className={cn("flex min-h-[92px] flex-col rounded-lg border p-2 text-left transition hover:border-saffron", sel ? "border-saffron bg-saffron/10" : "border-gold/30 bg-white/70", d.weekday === 0 && "bg-magenta/[0.04]")}>
                    <span className="flex items-baseline justify-between"><span className="font-display text-2xl font-semibold leading-none text-plum">{d.day}</span><span className={cn("h-2 w-2 rounded-full", d.paksha === "Shukla" ? "bg-gold" : "bg-cosmic")} title={`${d.paksha} paksha`} /></span>
                    <span className="mt-1 text-[11px] font-semibold leading-tight text-plum/85">{d.paksha === "Shukla" ? "S" : "K"} {d.tithiName}</span>
                    <span className="text-[11px] leading-tight text-plum/60">{NAKSHATRAS[d.nak]}</span>
                    <span className="mt-auto flex flex-wrap gap-1 pt-1">{d.tags.map((t) => <span key={t} className={cn("rounded px-1 text-[10px] font-bold", TAG_TONE[t])}>{t}</span>)}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="mt-3 text-xs text-plum/60">S = Shukla (waxing), K = Krishna (waning). Vrat days use the tithi at sunrise (udaya tithi); temple and sampradaya calendars (e.g. Vaishnava Ekadashi, Smarta Purnima) can differ by a day.</p>
        </Container>
      </section>

      <Container className="py-10">
        <SectionTitle title={`Year at a glance · ${y}`} sub="Vrat days, planetary sign changes and retrograde stations (Lahiri sidereal), and eclipses with visibility for your city." />
        <div role="tablist" aria-label="Year lists" className="mb-4 flex flex-wrap gap-1.5">
          {([["vrat", "Ekadashi, Purnima, Amavasya, Sankranti"], ["transits", "Transits & retrogrades"], ["eclipses", "Eclipses (Grahan)"]] as const).map(([id, l]) => (
            <button key={id} role="tab" aria-selected={list === id} onClick={() => setList(id)} className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold", list === id ? "bg-cosmic text-cream" : "bg-gold/15 text-plum hover:bg-gold/25")}>{l}</button>
          ))}
        </div>
        {list === "vrat" && (
          <>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {(["all", "ekadashi", "purnima", "amavasya", "sankranti"] as const).map((k) => (
                <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className={cn("rounded-full border px-3 py-1 text-xs font-semibold capitalize", kind === k ? "border-saffron bg-saffron text-white" : "border-gold/50 text-plum")}>{k}</button>
              ))}
            </div>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {events.filter((e) => kind === "all" || e.kind === kind).map((e) => (
                <li key={e.kind + e.date + e.title}>
                  <button onClick={() => onPick(e.date)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-gold/30 bg-white/70 px-3 py-2 text-left hover:border-saffron">
                    <span><span className="block font-semibold text-plum">{e.title}</span><span className="text-xs text-plum/60">{e.kind === "sankranti" ? `Sun enters ${e.month}` : `${e.month} month (amanta)`} · {formatTime(e.at, city.tz)}</span></span>
                    <span className="shrink-0 text-sm tabular-nums text-plum/80">{formatDate(new Date(e.date + "T12:00:00Z"), "UTC", { weekday: "short", day: "numeric", month: "short" })}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-plum/60">Time shown is when the tithi begins (or the Sun's sidereal ingress for Sankranti). Festival names beyond these are not listed — local observance varies.</p>
          </>
        )}
        {list === "transits" && (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {transits.map((t, i) => (
              <li key={i} className={cn("flex items-center gap-3 rounded-lg border px-3 py-2", t.kind === "ingress" ? "border-gold/30 bg-white/70" : "border-magenta/30 bg-magenta/5")}>
                <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: LIGHT_TONES[t.planet] }} aria-hidden />
                <span className="flex-1 text-sm"><span className="font-semibold" style={{ color: LIGHT_TONES[t.planet] }}>{PLANET_NAMES[t.planet]}</span> {t.text}</span>
                <span className="shrink-0 text-xs tabular-nums text-plum/70">{formatDate(t.at, city.tz, { day: "numeric", month: "short" })}, {formatTime(t.at, city.tz)}</span>
              </li>
            ))}
          </ul>
        )}
        {list === "eclipses" && (
          <ul className="grid gap-3 md:grid-cols-2">
            {eclipses.map((e) => (
              <li key={e.peak.getTime()} className={cn("rounded-xl border p-4", e.visible ? "border-saffron bg-saffron/5" : "border-gold/30 bg-white/70")}>
                <p className="eyebrow text-plum/60">{e.kind === "Solar" ? "Surya Grahan" : "Chandra Grahan"} · {e.type}</p>
                <p className="font-display text-2xl font-semibold text-plum">{formatDate(e.peak, city.tz, { weekday: "long", day: "numeric", month: "long" })}</p>
                <p className="text-sm text-plum/80">Mid-eclipse {formatTime(e.peak, city.tz)} ({city.tz})</p>
                <p className={cn("mt-1 text-sm font-semibold", e.visible ? "text-saffron-deep" : "text-plum/60")}>{e.note}</p>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
