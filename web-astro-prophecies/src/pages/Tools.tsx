import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Heart, RefreshCw, Sunrise, Sunset, Moon as MoonIcon } from "lucide-react";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { BirthForm } from "@/components/forms/BirthForm";
import { EditBirthButton } from "@/components/forms/EditBirthButton";
import { SavedChartSelect } from "@/components/forms/SavedChartSelect";
import { CityPicker } from "@/components/forms/CityPicker";
import { MoonPhase } from "@/components/MoonPhase";
import { Panel } from "@/components/kundli/Sections";
import { HinduCalendarStrip, ExtraMuhurtaRows, DayTables, MonthAndYear, useNextSunrise } from "@/components/panchang/PanchangExtras";
import { LIGHT_TONES } from "@/components/charts/ChartView";
import { decodeBirth, encodeBirth, resolveBirthTime, formatDate, formatTime, zoneOffsetMinutes, type BirthInput } from "@/lib/astro/time";
import { computeChart, DEFAULT_SETTINGS, planet, moonRangeForDay } from "@/lib/astro/engine";
import { ashtakoota } from "@/lib/astro/matching";
import { computePanchang, moonPhaseName, type Period } from "@/lib/astro/panchang";
import { NAKSHATRAS, NAKSHATRA_DEITIES, PLANET_NAMES, SIGNS, signOf } from "@/lib/astro/constants";
import { nameNumbers, lifePath, personalYear, loShu, NUMBER_THEMES } from "@/lib/astro/numerology";
import { useHomeCity } from "@/lib/useCity";
import { cityLabel } from "@/data/cities";
import { cn } from "@/lib/utils";

/* ───────────────────────── Kundli Matching ───────────────────────── */

function moonOf(b: BirthInput) {
  const r = resolveBirthTime(b);
  const c = computeChart(r.utc, b.lat, b.lon, DEFAULT_SETTINGS, !b.timeUnknown);
  const m = planet(c, "Mo");
  const mars = planet(c, "Ma");
  const fromMoon = ((mars.sign - m.sign + 12) % 12) + 1;
  const fromLagna = b.timeUnknown ? null : c.signHouseOf.Ma;
  const range = b.timeUnknown ? moonRangeForDay(r.utc, "lahiri") : null;
  const nakUncertain = range ? Math.floor(range.start / (360 / 27)) !== Math.floor(range.end / (360 / 27)) : false;
  return { m, fromMoon, fromLagna, nakUncertain };
}

const MANGAL = [1, 2, 4, 7, 8, 12];

export function Matching() {
  const [params] = useSearchParams();
  const { search } = useLocation();
  const nav = useNavigate();
  const a = params.get("a") ? decodeBirth(params.get("a")!) : decodeBirth(search);
  const b = params.get("b") ? decodeBirth(params.get("b")!) : null;
  const go = (x: BirthInput | null, y: BirthInput | null) => {
    const q = new URLSearchParams();
    if (x) q.set("a", encodeBirth(x));
    if (y) q.set("b", encodeBirth(y));
    nav(`/matching?${q.toString()}`);
  };
  const result = useMemo(() => {
    if (!a || !b) return null;
    const A = moonOf(a), B = moonOf(b);
    return { A, B, ...ashtakoota({ sign: A.m.sign, deg: A.m.deg, nakshatra: A.m.nakshatra }, { sign: B.m.sign, deg: B.m.deg, nakshatra: B.m.nakshatra }) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const band = (t: number) => (t >= 25 ? "considered a good match in tradition" : t >= 18 ? "considered acceptable in tradition" : "considered low in tradition");

  return (
    <PageShell title="Kundli Matching">
      <PageHeader title="Kundli Matching" subtitle="Ashtakoota Guna Milan — the traditional 36-point comparison of two Moon charts, with every koota explained." crumbs={[]} side={["Two charts", "Eight kootas", "36 gunas"]} />
      {!result ? (
        <Container className="grid gap-6 py-10 lg:grid-cols-2">
          {[{ who: "First person", val: a, set: (x: BirthInput) => go(x, b) }, { who: "Second person", val: b, set: (x: BirthInput) => go(a, x) }].map(({ who, val, set }, i) => (
            <div key={who} className="card-cream p-6">
              <p className="eyebrow text-magenta">{i === 0 ? "Traditionally the groom's side" : "Traditionally the bride's side"}</p>
              <h2 className="mb-4 font-display text-3xl font-semibold text-plum">{who}</h2>
              {val ? (
                <div>
                  <p className="text-plum"><strong>{val.name || "Unnamed"}</strong> · {val.date} · {val.timeUnknown ? "time unknown" : val.time} · {val.place}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <EditBirthButton birth={val} who={i === 0 ? "first person" : "second person"} onSave={(x) => (i === 0 ? go(x, b) : go(a, x))} />
                    <button className="btn-outline-plum" onClick={() => (i === 0 ? go(null, b) : go(a, null))}>Clear</button>
                  </div>
                </div>
              ) : (
                <BirthForm idPrefix={`m${i}`} submitLabel={`Use these details`} onSubmit={set} requireConsent={i === 0 || !a} />
              )}
            </div>
          ))}
        </Container>
      ) : (
        <>
          <section className="band-cosmic py-10">
            <Container className="grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr]">
              {[{ b: a!, m: result.A }, null, { b: b!, m: result.B }].map((x, i) =>
                x ? (
                  <div key={i} className={cn("text-center lg:text-left", i === 2 && "lg:text-right")}>
                    <p className="eyebrow text-gold-soft">{i === 0 ? "First person" : "Second person"}</p>
                    <h2 className="font-display text-3xl font-semibold text-cream">{x.b.name || "Unnamed"}</h2>
                    <p className="text-cream/80">Moon in {SIGNS[x.m.m.sign]} · {NAKSHATRAS[x.m.m.nakshatra]} pada {x.m.m.pada}</p>
                    {x.m.nakUncertain && <p className="mt-1 text-xs text-gold-soft">Birth time unknown — the Moon changes nakshatra that day, so scores may differ.</p>}
                    <EditBirthButton birth={x.b} variant="light" label="Edit details" who={i === 0 ? "first person" : "second person"} onSave={(n) => (i === 0 ? go(n, b) : go(a, n))} className="mt-3 !px-3.5 !py-1.5 text-sm" />
                  </div>
                ) : (
                  <div key={i} className="mx-auto flex h-48 w-48 flex-col items-center justify-center rounded-full border-2 border-gold/70 bg-white/5 text-center shadow-[0_0_60px_hsl(var(--gold)/0.25)]">
                    <Heart className="h-6 w-6 text-magenta" aria-hidden />
                    <span className="font-display text-6xl font-semibold text-cream">{result.total}</span>
                    <span className="text-sm text-cream/75">of 36 gunas</span>
                  </div>
                ),
              )}
            </Container>
            <Container><p className="mt-6 text-center text-cream/85">A score of {result.total} is {band(result.total)} (18 is the customary minimum). Gunas are one traditional input — never the basis for a life decision.</p></Container>
          </section>
          <Container className="grid gap-6 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Panel title="The eight kootas">
              <div className="overflow-x-auto">
                <table className="table-cream w-full">
                  <thead><tr><th>Koota</th><th>Score</th><th>Basis</th></tr></thead>
                  <tbody>
                    {result.kootas.map((k) => (
                      <tr key={k.name}>
                        <td className="font-semibold">{k.name}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="w-14 tabular-nums">{k.score} / {k.max}</span>
                            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-plum/10"><span className="block h-full rounded-full bg-saffron" style={{ width: `${(k.score / k.max) * 100}%` }} /></span>
                          </div>
                        </td>
                        <td className="text-sm text-plum/75">{k.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            <div className="space-y-6">
              <Panel title="Mangal Dosha check" note="Mars in the 1st, 2nd, 4th, 7th, 8th or 12th house. Many classical cancellations exist; this is a simple screen only.">
                <ul className="space-y-2 text-plum">
                  {[{ n: a!.name || "First person", m: result.A }, { n: b!.name || "Second person", m: result.B }].map((x) => (
                    <li key={x.n}>
                      <strong>{x.n}:</strong> from Moon house {x.m.fromMoon} {MANGAL.includes(x.m.fromMoon) ? "(present)" : "(absent)"}
                      {x.m.fromLagna !== null ? `; from Lagna house ${x.m.fromLagna} ${MANGAL.includes(x.m.fromLagna) ? "(present)" : "(absent)"}` : "; Lagna unknown"}
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel title="Read with care">
                <p className="text-sm text-plum/80">Compatibility rests on respect, communication and shared values. Please never use a score to pressure, shame or reject anyone.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn-outline-plum" onClick={() => go(null, null)}><RefreshCw className="h-4 w-4" /> Start again</button>
                  <Link to="/learn/matching" className="btn-outline-plum">How Guna Milan works</Link>
                </div>
              </Panel>
            </div>
          </Container>
        </>
      )}
    </PageShell>
  );
}

/* ───────────────────────── Panchang ───────────────────────── */

function todayIn(tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function noonUtc(date: string, tz: string) {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, 12);
  return new Date(guess - zoneOffsetMinutes(tz, guess) * 60000);
}

function PeriodRow({ p, tz, tone }: { p: Period | null; tz: string; tone: "bad" | "good" }) {
  if (!p) return null;
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex items-center gap-2 text-plum"><span className={cn("h-2.5 w-2.5 rounded-full", tone === "bad" ? "bg-magenta" : "bg-teal")} />{p.name}</span>
      <span className="tabular-nums text-plum/85">{formatTime(p.start, tz)} – {formatTime(p.end, tz)}</span>
    </li>
  );
}

const CHOG_TONE: Record<string, string> = {
  Best: "bg-[#17703A]/15 text-[#0F5A2C] border-l-4 border-[#17703A]",
  Good: "bg-teal/12 text-teal-deep border-l-4 border-teal",
  Neutral: "bg-gold/20 text-plum border-l-4 border-gold",
  Inauspicious: "bg-[#B42318]/10 text-[#9A1C12] border-l-4 border-[#B42318]",
};
const CHOG_LEGEND: { q: string; label: string; names: string; meaning: string }[] = [
  { q: "Best", label: "Best", names: "Amrit (Moon)", meaning: "Nectar — traditionally good for any beginning." },
  { q: "Good", label: "Good", names: "Shubh (Jupiter) · Labh (Mercury)", meaning: "Auspicious ceremonies; gain, study and trade." },
  { q: "Neutral", label: "Neutral", names: "Char (Venus)", meaning: "Movable — travel and routine work." },
  { q: "Inauspicious", label: "Avoid", names: "Udveg (Sun) · Kaal (Saturn) · Rog (Mars)", meaning: "Anxiety, loss, illness — usually avoided for new starts." },
];
const HORA_USE: Record<string, string> = {
  Su: "Authority, government, health", Mo: "Travel, public, home matters", Ma: "Courage, sport, property disputes",
  Me: "Study, writing, trade", Ju: "Learning, ceremonies, finance", Ve: "Art, romance, purchases", Sa: "Labour, discipline, old matters",
};

export function Panchang() {
  const [city, setCity] = useHomeCity();
  const [date, setDate] = useState(() => todayIn(city.tz));
  const isToday = date === todayIn(city.tz);
  const p = useMemo(() => {
    const base = computePanchang(isToday ? new Date() : noonUtc(date, city.tz), city.lat, city.lon, city.tz);
    if (isToday || !base.sunrise) return base;
    return computePanchang(new Date(base.sunrise.getTime() + 60000), city.lat, city.lon, city.tz);
  }, [date, city, isToday]);
  const now = Date.now();
  const tz = city.tz;
  const t = (d: Date | null) => (d ? formatTime(d, tz) : "—");
  const ends = (d: Date | null) => (d ? `until ${formatTime(d, tz)}${formatDate(d, tz) !== formatDate(p.at, tz) ? ` (${formatDate(d, tz, { day: "numeric", month: "short" })})` : ""}` : "");
  const nextSunrise = useNextSunrise(date, city);
  const pick = (d: string) => { setDate(d); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const shift = (n: number) => { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); setDate(d.toISOString().slice(0, 10)); };

  return (
    <PageShell title="Panchang & Muhurta">
      <PageHeader title="Panchang & Muhurta" subtitle="The five limbs of the Hindu calendar, plus daily timings — calculated live for your city." side={["Tithi", "Vara", "Nakshatra"]}>
        <div className="flex flex-wrap items-end gap-3">
          <label className="w-full max-w-xs text-sm font-semibold text-plum">City<CityPicker className="mt-1" value={cityLabel(city)} onChange={setCity} /></label>
          <label className="text-sm font-semibold text-plum">Date<input type="date" className="field mt-1" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
          <div className="flex gap-2">
            <button className="btn-outline-plum" onClick={() => shift(-1)} aria-label="Previous day">‹ Prev</button>
            <button className="btn-outline-plum" onClick={() => setDate(todayIn(tz))}>Today</button>
            <button className="btn-outline-plum" onClick={() => shift(1)} aria-label="Next day">Next ›</button>
          </div>
        </div>
      </PageHeader>

      <section className="band-cosmic py-10">
        <Container>
          <p className="eyebrow mb-4 text-gold-soft">{formatDate(p.at, tz, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {isToday ? `as of ${formatTime(p.at, tz)}` : "at sunrise"}</p>
          <div className="grid gap-6 md:grid-cols-[auto_1fr]">
            <div className="flex items-center gap-5">
              <MoonPhase angle={p.moonPhaseAngle} size={120} />
              <div>
                <p className="font-display text-2xl text-gold-soft">{moonPhaseName(p.moonPhaseAngle)}</p>
                <p className="text-cream/80">{Math.round(p.moonIllumination * 100)}% illuminated</p>
              </div>
            </div>
            <dl className="grid gap-px overflow-hidden rounded-xl border border-gold/30 bg-gold/20 sm:grid-cols-2 lg:grid-cols-5">
              {[
                ["Tithi", `${p.tithi.paksha} ${p.tithi.name}`, ends(p.tithi.ends)],
                ["Vara", p.vara, `Lord: ${PLANET_NAMES[["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"][p.weekday] as "Su"]}`],
                ["Nakshatra", `${p.nakshatra.name} · pada ${p.nakshatra.pada}`, `${NAKSHATRA_DEITIES[p.nakshatra.index]} · ${ends(p.nakshatra.ends)}`],
                ["Yoga", p.yoga.name, ends(p.yoga.ends)],
                ["Karana", p.karana.name, ends(p.karana.ends)],
              ].map(([k, v, s]) => (
                <div key={k} className="bg-cosmic-deep/80 p-4">
                  <dt className="eyebrow text-gold-soft">{k}</dt>
                  <dd className="mt-1 font-display text-xl font-semibold text-cream">{v}</dd>
                  <dd className="text-xs text-cream/70">{s}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[[Sunrise, "Sunrise", t(p.sunrise)], [Sunset, "Sunset", t(p.sunset)], [MoonIcon, "Moonrise", t(p.moonrise)], [MoonIcon, "Moonset", t(p.moonset)]].map(([I, k, v]) => {
              const Icon = I as typeof Sunrise;
              return (
                <div key={k as string} className="flex items-center gap-3 rounded-xl border border-gold/25 bg-white/5 p-3">
                  <Icon className="h-6 w-6 text-gold" strokeWidth={1.5} aria-hidden />
                  <span><span className="block text-xs text-cream/70">{k as string}</span><span className="font-semibold tabular-nums text-cream">{v as string}</span></span>
                </div>
              );
            })}
          </div>
          <HinduCalendarStrip at={p.at} />
        </Container>
      </section>

      <Container className="grid gap-6 py-10 lg:grid-cols-3">
        <Panel title="Times to avoid" note="Traditionally avoided for starting new ventures.">
          <ul className="divide-y divide-border">
            <PeriodRow p={p.rahuKalam} tz={tz} tone="bad" />
            <PeriodRow p={p.yamaganda} tz={tz} tone="bad" />
            <PeriodRow p={p.gulika} tz={tz} tone="bad" />
            <ExtraMuhurtaRows p={p} nextSunrise={nextSunrise} tz={tz} kind="bad" />
          </ul>
        </Panel>
        <Panel title="Favourable windows" note="Abhijit is traditionally skipped on Wednesdays.">
          <ul className="divide-y divide-border">
            <PeriodRow p={p.brahmaMuhurta} tz={tz} tone="good" />
            <PeriodRow p={p.abhijit} tz={tz} tone="good" />
            <ExtraMuhurtaRows p={p} nextSunrise={nextSunrise} tz={tz} kind="good" />
          </ul>
        </Panel>
        <Panel title="How this is calculated">
          <p className="text-sm text-plum/80">Sidereal (Lahiri) Sun and Moon from a public-domain astronomy model; sunrise for the city's coordinates with standard refraction. Times may differ by a minute or two from printed almanacs.</p>
          <Link to="/learn/methodology" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-saffron-deep hover:underline">Methodology <ArrowRight className="h-4 w-4" /></Link>
        </Panel>
        <Panel title="Choghadiya" className="lg:col-span-2">
          <ul className="mb-4 grid gap-2 sm:grid-cols-2" aria-label="Choghadiya colour key">
            {CHOG_LEGEND.map((l) => (
              <li key={l.q} className={cn("rounded-lg px-3 py-2 text-xs", CHOG_TONE[l.q])}>
                <span className="font-bold uppercase tracking-wider">{l.label}</span> · <span className="font-semibold">{l.names}</span>
                <span className="block opacity-85">{l.meaning}</span>
              </li>
            ))}
          </ul>
          <div className="grid gap-2 sm:grid-cols-2">
            {p.choghadiya.map((c, i) => {
              const live = isToday && now >= c.start.getTime() && now < c.end.getTime();
              const q = c.quality?.split("· ")[1] ?? "";
              return (
                <div key={i} className={cn("flex items-center justify-between rounded-lg px-3 py-2", CHOG_TONE[q], live && "ring-2 ring-saffron")}>
                  <span><span className="font-semibold">{c.name}</span> <span className="text-xs opacity-80">{c.quality}</span>{live && <span className="ml-2 rounded bg-saffron px-1.5 text-xs font-bold text-white">Now</span>}</span>
                  <span className="text-sm tabular-nums">{formatTime(c.start, tz)}–{formatTime(c.end, tz)}</span>
                </div>
              );
            })}
          </div>
        </Panel>
        <Panel title="Hora">
          <ul className="max-h-[420px] divide-y divide-border overflow-y-auto pr-1">
            {p.hora.map((h, i) => {
              const live = isToday && now >= h.start.getTime() && now < h.end.getTime();
              return (
                <li key={i} className={cn("flex items-center gap-2.5 py-1.5 text-sm", live && "rounded-md bg-saffron/10 font-semibold")} title={HORA_USE[h.lord]}>
                  <span className="h-6 w-1.5 shrink-0 rounded-full" style={{ background: LIGHT_TONES[h.lord] }} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold" style={{ color: LIGHT_TONES[h.lord] }}>{PLANET_NAMES[h.lord]}</span>
                    {live && <span className="ml-1.5 rounded bg-saffron px-1.5 text-[10px] font-bold uppercase text-white">Now</span>}
                    <span className="block truncate text-[11px] text-plum/60">{HORA_USE[h.lord]}</span>
                  </span>
                  <span className="tabular-nums text-plum/80">{formatTime(h.start, tz)}–{formatTime(h.end, tz)}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
        <DayTables p={p} nextSunrise={nextSunrise} city={city} isToday={isToday} />
      </Container>
      <MonthAndYear key={city.name + date.slice(0, 7)} date={date} city={city} onPick={pick} />
    </PageShell>
  );
}

/* ───────────────────────── Numerology ───────────────────────── */

function NumberCard({ label, n, sub }: { label: string; n: number; sub: string }) {
  const th = NUMBER_THEMES[n];
  return (
    <article className="card-cream flex gap-4 p-5">
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_30%,hsl(var(--saffron)),hsl(var(--magenta)))] font-display text-3xl font-bold text-white shadow-md">{n}</span>
      <div>
        <p className="eyebrow text-magenta">{label}</p>
        <h3 className="font-display text-xl font-semibold text-plum">{th?.title ?? `Number ${n}`}</h3>
        <p className="text-sm text-plum/80">{th?.keywords}</p>
        <p className="mt-1 text-xs text-plum/60">{sub}</p>
      </div>
    </article>
  );
}

export function Numerology() {
  const [params, setParams] = useSearchParams();
  const [name, setName] = useState(params.get("n") ?? "");
  const [date, setDate] = useState(params.get("d") ?? "");
  const n = params.get("n"), d = params.get("d");
  const valid = !!n && !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const res = useMemo(() => (valid ? { names: nameNumbers(n!), lp: lifePath(d!), py: personalYear(d!), ls: loShu(d!) } : null), [n, d, valid]);
  return (
    <PageShell title="Numerology">
      <PageHeader title="Numerology" subtitle="Pythagorean and Chaldean name numbers, your Life Path, and the Lo Shu grid — pure arithmetic, shown step by step." side={["Name", "Date", "Grid"]}>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (name.trim() && date) setParams({ n: name.trim(), d: date }); }}>
          <SavedChartSelect id="num-saved" className="w-full max-w-xs text-plum" onPick={(b) => { setName(b.name); setDate(b.date); if (b.name && b.date) setParams({ n: b.name, d: b.date }); }} />
          <label className="w-full max-w-xs text-sm font-semibold text-plum">Full name at birth<input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="As on the birth record" required /></label>
          <label className="text-sm font-semibold text-plum">Date of birth<input type="date" className="field mt-1" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
          <button className="btn-saffron">Calculate <ArrowRight className="h-4 w-4" /></button>
          <Link to={n && d ? `/software/numerology?n=${encodeURIComponent(n)}&d=${d}` : "/software/numerology"} className="text-sm font-semibold text-teal-deep underline-offset-2 hover:underline">Open in Numerology Studio →</Link>
        </form>
      </PageHeader>
      {res ? (
        <Container className="py-10">
          <SectionTitle title={`Numbers for ${n}`} sub="Themes are traditional associations for reflection, not forecasts." />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <NumberCard label="Life Path" n={res.lp} sub="Day, month and year each reduced, then summed (master numbers kept)." />
            <NumberCard label="Expression (Pythagorean)" n={res.names.expression} sub="All letters of the name, A=1 … I=9 repeating." />
            <NumberCard label="Soul Urge" n={res.names.soulUrge} sub="Vowels only (A, E, I, O, U)." />
            <NumberCard label="Personality" n={res.names.personality} sub="Consonants only." />
            <NumberCard label={`Personal Year ${new Date().getFullYear()}`} n={res.py} sub="Birth day + month + current year." />
            <NumberCard label="Chaldean name number" n={res.names.chaldean} sub={`Compound ${res.names.chaldeanCompound} (Chaldean values 1–8; 9 is not assigned).`} />
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-[auto_1fr]">
            <section className="band-cosmic rounded-2xl p-6">
              <h2 className="font-display text-3xl font-semibold text-cream">Lo Shu Grid</h2>
              <p className="mb-4 text-sm text-cream/75">Digits of your birth date placed on the magic square.</p>
              <div className="grid grid-cols-3 gap-2" role="table" aria-label="Lo Shu grid">
                {res.ls.layout.flat().map((num) => (
                  <div key={num} role="cell" className={cn("flex h-20 w-20 flex-col items-center justify-center rounded-lg border sm:h-24 sm:w-24", res.ls.counts[num] ? "border-gold bg-gold/15" : "border-gold/25 bg-white/5")}>
                    <span className={cn("font-display text-2xl font-semibold", res.ls.counts[num] ? "text-gold-soft" : "text-cream/30")}>{res.ls.counts[num] ? String(num).repeat(res.ls.counts[num]) : num}</span>
                  </div>
                ))}
              </div>
            </section>
            <Panel title="Reading the grid">
              <p className="text-plum"><strong>Missing numbers:</strong> {res.ls.missing.length ? res.ls.missing.join(", ") : "none"}</p>
              <p className="mt-2 text-plum"><strong>Complete planes:</strong> {res.ls.complete.length ? res.ls.complete.join(", ") : "none"}</p>
              <p className="mt-4 text-sm text-plum/75">In Lo Shu practice, repeated digits are said to emphasise a quality and missing digits suggest areas to cultivate. Treat these as prompts for reflection.</p>
            </Panel>
          </div>
        </Container>
      ) : (
        <Container className="py-12 text-center text-plum/75">Enter a name and date of birth to see your numbers. Nothing is sent anywhere — calculations run in your browser.</Container>
      )}
    </PageShell>
  );
}
