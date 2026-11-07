import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, RefreshCw } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { BirthForm } from "@/components/forms/BirthForm";
import { CityPicker } from "@/components/forms/CityPicker";
import { Panel, vedicBodies } from "@/components/kundli/Sections";
import { ChartView } from "@/components/charts/ChartView";
import { RealmIcon } from "@/components/RealmIcon";
import { CALCULATORS, CALC_BY_SLUG, CALC_GROUPS, type Calculator } from "@/data/calculators";
import { useHomeCity } from "@/lib/useCity";
import { useBirthFromQuery } from "@/lib/useBirth";
import { cityLabel, type City } from "@/data/cities";
import { encodeBirth, formatDate, type BirthInput } from "@/lib/astro/time";
import { planet } from "@/lib/astro/engine";
import { computePanchang, moonPhaseName } from "@/lib/astro/panchang";
import {
  NAKSHATRAS, PLANET_NAMES, SIGNS, SIGNS_SANSKRIT, SIGN_GLYPHS, VEDIC_PLANETS, formatDeg, signOf, type PlanetId,
} from "@/lib/astro/constants";
import { NUMBER_THEMES } from "@/lib/astro/numerology";
import {
  FLAMES_LINE, ageOn, chartFromBirth, destinyOf, flamesGame, friendshipCount, ishtaDevata, kaalSarp, karakaPair,
  loveCount, luckyNameOf, mangalReport, mobileOf, moonNakshatra, moonSign, mulankOf, namePair, numerologyOf, risingSign, sadeSatiReport,
  signLine, skyNow, sunSigns, transitView, vehicleOf, vimshottariNow, loShuOf, type BuiltChart,
} from "@/lib/astro/calculators";
import { cn } from "@/lib/utils";

const CRUMB = [{ label: "Calculators", to: "/calculators" }];

function IconDisc({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-gold-soft/80 to-gold/40 ring-1 ring-gold/50", className)}>
      <RealmIcon name={name} className="h-5 w-5 text-plum" />
    </span>
  );
}

function Method({ children }: { children: ReactNode }) {
  return <p className="text-xs leading-relaxed text-plum/65">{children}</p>;
}

function BigSign({ n, kicker }: { n: number; kicker: string }) {
  return (
    <div className="rounded-2xl border border-gold/30 bg-white px-4 py-5 text-center">
      <p className="eyebrow text-gold">{kicker}</p>
      <p className="mt-2 font-display text-5xl text-gold" aria-hidden>{SIGN_GLYPHS[n]}</p>
      <p className="mt-1 font-display text-3xl font-semibold text-plum">{SIGNS[n]}</p>
      <p className="text-sm text-plum/70">{SIGNS_SANSKRIT[n]}</p>
      <p className="mx-auto mt-3 max-w-xs text-sm text-plum/75">{signLine(n)}</p>
    </div>
  );
}

function PlanetTable({ chart, houses }: { chart: BuiltChart["chart"]; houses?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="table-cream w-full">
        <thead>
          <tr>
            <th>Planet</th><th>Sign</th><th>Degree</th><th>Nakshatra</th>
            {houses && <th>House</th>}
          </tr>
        </thead>
        <tbody>
          {VEDIC_PLANETS.map((id) => {
            const p = planet(chart, id);
            return (
              <tr key={id}>
                <td className="font-semibold">{PLANET_NAMES[id]}{p.retro && id !== "Ra" && id !== "Ke" ? " R" : ""}</td>
                <td>{SIGNS[p.sign]}</td>
                <td className="tabular-nums">{formatDeg(p.deg)}</td>
                <td>{NAKSHATRAS[p.nakshatra]} {p.pada}</td>
                {houses && <td>{chart.timeKnown ? chart.signHouseOf[id] : "—"}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function MiniChart({ chart }: { chart: BuiltChart["chart"] }) {
  const moon = planet(chart, "Mo").sign;
  const asc = chart.timeKnown ? signOf(chart.ascendant) : moon;
  return (
    <div className="mx-auto w-full max-w-sm">
      <ChartView
        bodies={vedicBodies(chart)}
        ascSign={asc}
        ascLon={chart.timeKnown ? chart.ascendant : null}
        style="north"
        static
        firstLabel={chart.timeKnown ? "Lagna" : "Moon"}
        centerTitle={chart.timeKnown ? SIGNS_SANSKRIT[asc] : "Chandra"}
      />
      {!chart.timeKnown && <p className="mt-2 text-center text-xs text-plum/65">Birth time unknown. The square is drawn from the Moon, and the Lagna is withheld.</p>}
    </div>
  );
}

function StudioLink({ birth, label }: { birth: BirthInput; label: string }) {
  return <Link to={`/software/astrology?${encodeBirth(birth)}`} className="btn-outline-plum">{label} <ArrowRight className="h-4 w-4" /></Link>;
}

function useBuilt(birth: BirthInput | null) {
  return useMemo(() => {
    if (!birth) return null;
    try { return chartFromBirth(birth); } catch { return null; }
  }, [birth]);
}

function BirthGate({ tool, children }: { tool: Calculator; children: (b: BirthInput, built: BuiltChart) => ReactNode }) {
  const birth = useBirthFromQuery();
  const built = useBuilt(birth);
  const nav = useNavigate();
  if (!birth || !built) {
    return (
      <Container className="max-w-xl py-10">
        <div className="card-cream p-6">
          <p className="eyebrow text-gold">Birth details</p>
          <h2 className="mb-4 font-display text-3xl font-semibold text-plum">Whose chart?</h2>
          <BirthForm idPrefix={tool.slug} submitLabel="Calculate" onSubmit={(b) => nav(`/calculators/${tool.slug}?${encodeBirth(b)}`)} />
        </div>
      </Container>
    );
  }
  return (
    <Container className="space-y-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-plum/75">
          <strong className="text-plum">{birth.name || "Unnamed"}</strong>
          {" · "}{birth.date} · {birth.timeUnknown ? "time unknown, noon used" : birth.time} · {birth.place}
        </p>
        <button className="btn-outline-plum" onClick={() => nav(`/calculators/${tool.slug}`)}><RefreshCw className="h-4 w-4" /> Different details</button>
      </div>
      {birth.timeUnknown && <p className="rounded-lg border border-saffron/40 bg-saffron/10 px-3 py-2 text-sm text-plum">Birth time unknown. The chart is set for local noon. Lagna and houses are withheld. {built.nakUncertain && "The Moon changes nakshatra that day, so Moon-based results may differ once a time is known."}</p>}
      {children(birth, built)}
    </Container>
  );
}

function SkyBar({ city, setCity }: { city: City; setCity: (c: City) => void }) {
  return (
    <div className="card-cream flex flex-wrap items-end gap-4 p-5">
      <div className="min-w-[16rem] flex-1">
        <label htmlFor="calc-city" className="mb-1.5 block text-sm font-medium text-plum">Seen from</label>
        <CityPicker id="calc-city" value={cityLabel(city)} onChange={setCity} />
      </div>
      <p className="text-sm text-plum/70">Local time {formatDate(new Date(), city.tz, { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}</p>
    </div>
  );
}

function NameFields({ two, onSubmit, date, plate, phone, dateRequired }: { two?: boolean; date?: boolean; plate?: boolean; phone?: boolean; dateRequired?: boolean; onSubmit: (a: string, b: string, date: string) => void }) {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [d, setD] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const go = (e: FormEvent) => {
    e.preventDefault();
    if (phone) {
      if (a.replace(/\D/g, "").length < 7) return setErr("Enter a mobile number with at least seven digits.");
    } else if (plate) {
      if (!a.trim()) return setErr("Enter a registration number.");
    } else if (date && !two) {
      if (!d) return setErr("Enter a date.");
    } else {
      if (a.trim().length < 2) return setErr("Enter a name with at least two letters.");
      if (two && b.trim().length < 2) return setErr("Enter the second name.");
    }
    if (dateRequired && !d) return setErr("Enter a date of birth.");
    setErr(null);
    onSubmit(a.trim(), b.trim(), d);
  };
  const field = "field mt-1";
  return (
    <form onSubmit={go} className="card-cream space-y-4 p-6">
      {!date && (
        <div>
          <label htmlFor="nm-a" className="text-sm font-semibold text-plum">{phone ? "Mobile number" : plate ? "Registration number" : two ? "First name" : "Name"}</label>
          <input id="nm-a" value={a} onChange={(e) => setA(e.target.value)} className={field} autoComplete="off" inputMode={phone ? "numeric" : undefined} placeholder={phone ? "98765 43210" : plate ? "MH 01 AB 1234" : "A name"} />
        </div>
      )}
      {two && (
        <div>
          <label htmlFor="nm-b" className="text-sm font-semibold text-plum">Second name</label>
          <input id="nm-b" value={b} onChange={(e) => setB(e.target.value)} className={field} autoComplete="off" />
        </div>
      )}
      {(date || !two) && (
        <div>
          <label htmlFor="nm-d" className="text-sm font-semibold text-plum">{date || dateRequired ? "Date of birth" : phone ? "Date of birth (optional, to compare)" : "Date of birth (optional)"}</label>
          <input id="nm-d" type="date" value={d} onChange={(e) => setD(e.target.value)} className={field} />
        </div>
      )}
      {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
      <button className="btn-saffron" type="submit">Calculate</button>
    </form>
  );
}

function MoonPhaseTool() {
  const [city, setCity] = useHomeCity();
  const p = useMemo(() => computePanchang(new Date(), city.lat, city.lon, city.tz), [city]);
  const moon = useMemo(() => planet(skyNow(city.lat, city.lon), "Mo"), [city]);
  const name = moonPhaseName(p.moonPhaseAngle);
  const lit = Math.round(p.moonIllumination * 100);
  return (
    <Container className="space-y-6 py-10">
      <SkyBar city={city} setCity={setCity} />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="card-cream flex flex-col items-center justify-center p-8 text-center">
          <p className="font-display text-6xl text-gold" aria-hidden>☽</p>
          <p className="mt-2 font-display text-4xl font-semibold text-plum">{name}</p>
          <p className="mt-1 text-plum/70">{lit}% of the disc lit</p>
        </div>
        <Panel title="With the panchang" note="Phase names follow the Moon's angle from the Sun. Illumination is the lit fraction of the disc. Tithi is the Jyotish day, which changes at its own time and is not the same thing as the Western phase name.">
          <ul className="space-y-2 text-plum">
            <li><strong>Tithi:</strong> {p.tithi.name} ({p.tithi.paksha})</li>
            <li><strong>Moon sign:</strong> {SIGNS[moon.sign]} · {NAKSHATRAS[p.nakshatra.index]} pada {p.nakshatra.pada}</li>
            <li><strong>Weekday:</strong> {p.vara}</li>
          </ul>
          <Link to="/panchang" className="btn-outline-plum mt-4">Full Panchang <ArrowRight className="h-4 w-4" /></Link>
        </Panel>
      </div>
    </Container>
  );
}

function TransitTool() {
  const [city, setCity] = useHomeCity();
  const birth = useBirthFromQuery();
  const built = useBuilt(birth);
  const nav = useNavigate();
  const view = useMemo(() => transitView(built?.chart ?? null, city.lat, city.lon), [built, city]);
  return (
    <Container className="space-y-6 py-10">
      <SkyBar city={city} setCity={setCity} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title={`Sidereal sky · ${formatDate(new Date())}`} note="Lahiri ayanamsa, whole signs. Retrograde planets are marked R. This is the sky of this moment, not a prediction.">
          <PlanetTable chart={view.sky} houses />
        </Panel>
        <div className="card-cream p-5">
          <MiniChart chart={view.sky} />
        </div>
      </div>
      {view.rows ? (
        <Panel title="From the natal Moon" note="A house is called favourable here only when it sits on the common Moon-transit short list for that planet. Vedha means another planet occupies the blocking house. This is a screen, not a judgement of the day.">
          <div className="overflow-x-auto">
            <table className="table-cream w-full">
              <thead><tr><th>Planet</th><th>Sign</th><th>From Moon</th><th>Short list</th></tr></thead>
              <tbody>
                {view.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold">{PLANET_NAMES[r.id]}{r.retro && r.id !== "Ra" && r.id !== "Ke" ? " R" : ""}</td>
                    <td>{SIGNS[r.sign]}</td>
                    <td>{r.fromMoon}</td>
                    <td>{r.good ? (r.vedhaBy.length ? `Listed, blocked by ${r.vedhaBy.map((id) => PLANET_NAMES[id]).join(", ")}` : "Listed") : "Not on the short list"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : (
        <div className="card-cream p-6">
          <h2 className="font-display text-2xl font-semibold text-plum">Count houses from a birth chart</h2>
          <p className="mb-4 mt-1 text-sm text-plum/70">Optional. The sky above is already calculated.</p>
          <BirthForm idPrefix="tr" submitLabel="Add this birth" requireConsent onSubmit={(b) => nav(`/calculators/transit-chart?${encodeBirth(b)}`)} />
        </div>
      )}
    </Container>
  );
}

function BirthTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(birth, { chart }) => (
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="card-cream p-4"><MiniChart chart={chart} /></div>
          <Panel title={chart.timeKnown ? `${SIGNS_SANSKRIT[signOf(chart.ascendant)]} Lagna` : "Chandra Lagna"} note="Lahiri sidereal zodiac, whole-sign houses. Open the studio for divisional charts, dashas and yogas.">
            <PlanetTable chart={chart} houses />
            <div className="mt-4"><StudioLink birth={birth} label="Open in Jyotish Studio" /></div>
          </Panel>
        </div>
      )}
    </BirthGate>
  );
}

function SunTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(birth) => {
        const s = sunSigns(birth);
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <BigSign n={s.sidereal} kicker="Jyotish Sun · Lahiri" />
              <BigSign n={s.tropical} kicker="Western Sun · tropical" />
            </div>
            {s.boundary && <p className="rounded-lg border border-saffron/40 bg-saffron/10 px-3 py-2 text-sm text-plum">The Sun changes sign during this date. A birth time would settle which sign it is.</p>}
            <Method>These are two different zodiacs, about 24 degrees apart. A newspaper Sun sign is the tropical one. A Jyotish Sun sign is the sidereal one. We show both so neither is mistaken for the other.</Method>
          </>
        );
      }}
    </BirthGate>
  );
}

function RisingTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(_, { chart }) => {
        const r = risingSign(chart);
        if (!r) return <Panel title="A birth time is required"><p>The rising sign changes about every two hours. Without a time we do not invent a Lagna. The Moon sign is on the Rashi calculator, and it does not need a time.</p></Panel>;
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <BigSign n={r.sidereal} kicker="Sidereal Lagna · Lahiri" />
              <BigSign n={r.tropical} kicker="Tropical ascendant" />
            </div>
            <Method>The Lagna is the sign rising on the eastern horizon at birth. A few minutes can move it, especially near the edge of a sign.</Method>
          </>
        );
      }}
    </BirthGate>
  );
}

function RashiTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(_, { chart, nakUncertain }) => {
        const m = moonSign(chart);
        return (
          <>
            <BigSign n={m.sign} kicker="Rashi · Moon's sidereal sign" />
            <p className="text-center text-sm text-plum/70">{formatDeg(m.deg)} in the sign · tropical Moon in {SIGNS[m.tropical]}</p>
            {nakUncertain && <p className="text-center text-sm text-saffron-deep">The Moon changes sign or nakshatra this day. A birth time would confirm it.</p>}
            <Method>In Jyotish, rashi almost always means the Moon's sign, not the Sun's. The tropical Moon is shown only so it is not confused with the sidereal rashi.</Method>
          </>
        );
      }}
    </BirthGate>
  );
}

function NakTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(_, { chart }) => {
        const n = moonNakshatra(chart);
        return (
          <Panel title={n.name} note="A nakshatra is a 13°20′ arc of the sidereal zodiac. The Moon's nakshatra at birth also starts the Vimshottari dasha.">
            <ul className="space-y-2 text-plum">
              <li><strong>Pada:</strong> {n.pada} of 4</li>
              <li><strong>Lord:</strong> {PLANET_NAMES[n.lord]}</li>
              <li><strong>Deity:</strong> {n.deity}</li>
              <li><strong>Moon's sign:</strong> {SIGNS[planet(chart, "Mo").sign]}</li>
            </ul>
          </Panel>
        );
      }}
    </BirthGate>
  );
}

function DashaTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(birth, { chart }) => {
        const d = vimshottariNow(chart);
        if (!d) return null;
        return (
          <Panel title="Vimshottari, running now" note={d.note}>
            <p className="mb-4 text-sm text-plum/75">{d.balance}</p>
            <table className="table-cream w-full">
              <thead><tr><th>Level</th><th>Lord</th><th>From</th><th>To</th></tr></thead>
              <tbody>
                {d.path.map((p) => (
                  <tr key={p.level}><td>{p.level}</td><td className="font-semibold">{p.label}</td><td>{p.start}</td><td>{p.end}</td></tr>
                ))}
              </tbody>
            </table>
            {d.next.length > 0 && (
              <>
                <h3 className="mb-2 mt-6 font-display text-xl font-semibold text-plum">Next mahadashas</h3>
                <ul className="space-y-1 text-sm text-plum">{d.next.map((n) => <li key={n.start}><strong>{n.label}</strong> · {n.start} – {n.end}</li>)}</ul>
              </>
            )}
            <div className="mt-4"><StudioLink birth={birth} label="All dasha systems" /></div>
          </Panel>
        );
      }}
    </BirthGate>
  );
}

function SadeTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(_, { chart }) => {
        const s = sadeSatiReport(chart);
        return (
          <Panel title={s.phase ?? "Sade Sati is not running"} note="Sade Sati is Saturn moving through the 12th, 1st and 2nd signs from the natal Moon, about seven and a half years. The 4th and 8th are the shorter Dhaiya transits. It is a transit, not a curse, and it is not a reason to buy a remedy.">
            <ul className="space-y-2 text-plum">
              <li><strong>Saturn from the Moon now:</strong> house {s.house}</li>
              {s.current && <li><strong>This span:</strong> {s.current.kind}, about {formatDate(s.current.start)} – {formatDate(s.current.end)}</li>}
              {s.next && <li><strong>Next Sade Sati:</strong> about {formatDate(s.next.start)}</li>}
            </ul>
            <Link to="/remedies" className="btn-outline-plum mt-4">Free Saturn remedies <ArrowRight className="h-4 w-4" /></Link>
          </Panel>
        );
      }}
    </BirthGate>
  );
}

function MangalTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(_, { chart }) => {
        const m = mangalReport(chart);
        return (
          <Panel title={m.present ? "Mars occupies a listed house" : "Mars is not in a listed house"} note="Counted when Mars is in the 1st, 2nd, 4th, 7th, 8th or 12th from the Lagna, the Moon or Venus. Many families also require it from more than one of these. Cancellations are the commonly cited ones, not a complete classical list. This is not a reason to reject a person.">
            <ul className="space-y-2 text-plum">
              {m.from.map((f) => <li key={f.ref}><strong>From {f.ref}:</strong> {f.house === null ? "needs a birth time" : `house ${f.house}${f.present ? " (counts)" : ""}`}</li>)}
            </ul>
            {m.cancels.length > 0 && <ul className="mt-4 list-disc pl-5 text-sm text-plum/80">{m.cancels.map((c) => <li key={c}>{c}</li>)}</ul>}
            <Link to="/software/matching" className="btn-outline-plum mt-4">Compare two charts <ArrowRight className="h-4 w-4" /></Link>
          </Panel>
        );
      }}
    </BirthGate>
  );
}

function KaalTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(_, { chart }) => {
        const k = kaalSarp(chart);
        return (
          <Panel title={k.present ? "All seven planets sit on one side of the nodes" : "The seven planets are not hemmed by the nodes"} note="The test is whether every classical planet falls on one side of the Rahu–Ketu axis. This idea is not in the oldest classical texts. We do not attach fear, a price, or a life prediction to it.">
            {!k.present && k.outside.length === 1 && <p className="mb-3 text-sm text-plum/80">{PLANET_NAMES[k.outside[0]]} is the only planet outside the arc. Some later writers call that a partial form. We do not.</p>}
            {!k.present && k.outside.length > 1 && <p className="text-sm text-plum/80">Outside the fuller arc: {k.outside.map((id) => PLANET_NAMES[id]).join(", ")}.</p>}
            {k.house && <p className="mt-3 text-sm text-plum/80">Rahu is in house {k.house} from the Lagna. A later popular custom names that house “{k.popularName}”. We do not attach a prediction to the name.{!chart.timeKnown && ""}</p>}
            {!k.house && <p className="mt-3 text-sm text-plum/70">The popular house-name needs a birth time, because it counts from the Lagna.</p>}
          </Panel>
        );
      }}
    </BirthGate>
  );
}

function KarakaTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(_, { chart }) => {
        const { seven, eight } = karakaPair(chart);
        const table = (rows: typeof seven, title: string) => (
          <div>
            <h3 className="mb-2 font-display text-xl font-semibold text-plum">{title}</h3>
            <table className="table-cream w-full">
              <thead><tr><th></th><th>Planet</th><th>Degree</th><th>Read as</th></tr></thead>
              <tbody>
                {rows.map((k) => (
                  <tr key={k.short} className={k.short === "AK" || k.short === "DK" ? "bg-saffron/10" : undefined}>
                    <td className="font-semibold">{k.name}</td>
                    <td>{PLANET_NAMES[k.id]}</td>
                    <td className="tabular-nums">{k.deg.toFixed(2)}°</td>
                    <td className="text-sm text-plum/75">{k.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        return (
          <div className="space-y-6">
            <Panel title="Seven planets" note="Chara karakas rank the planets by how far they have travelled inside their own sign. The highest is the Atmakaraka. The lowest of the seven is the Darakaraka. The eight-planet scheme adds Rahu, counted backwards from 30°.">
              {table(seven, "7 karakas")}
            </Panel>
            <Panel title="Eight, with Rahu">{table(eight, "8 karakas")}</Panel>
          </div>
        );
      }}
    </BirthGate>
  );
}

function IshtaTool({ tool }: { tool: Calculator }) {
  return (
    <BirthGate tool={tool}>
      {(_, { chart }) => {
        const r = ishtaDevata(chart);
        return (
          <Panel title={r.deities.map((d) => d.deity).join(" · ")} note="Jaimini: the Atmakaraka (highest degree among the seven planets) is placed in its navamsa. That sign is the Karakamsa. The 12th from it is read for the ishta. If a planet occupies that navamsa sign, it is used; if none does, the sign's lord is used. The deity names are one published correspondence. Other schools name them differently. This is not an instruction to adopt a practice.">
            <ul className="space-y-2 text-plum">
              <li><strong>Atmakaraka:</strong> {PLANET_NAMES[r.atmakaraka]}</li>
              <li><strong>Karakamsa:</strong> {SIGNS[r.karakamsa]}</li>
              <li><strong>12th from Karakamsa:</strong> {SIGNS[r.twelfth]}</li>
              <li><strong>{r.occupants.length ? "In that navamsa" : "No planet there; lord used"}:</strong> {(r.occupants.length ? r.occupants : [r.lord]).map((id) => PLANET_NAMES[id]).join(", ")}</li>
            </ul>
          </Panel>
        );
      }}
    </BirthGate>
  );
}

function NumberCard({ n, kicker }: { n: number; kicker: string }) {
  const t = NUMBER_THEMES[n];
  return (
    <div className="rounded-2xl border border-gold/30 bg-white p-5 text-center">
      <p className="eyebrow text-gold">{kicker}</p>
      <p className="font-display text-6xl font-semibold text-plum">{n}</p>
      {t && <p className="mt-1 font-display text-2xl text-plum">{t.title}</p>}
      {t && <p className="mt-1 text-sm text-plum/70">{t.keywords}</p>}
    </div>
  );
}

function NumerologyTool() {
  const [res, setRes] = useState<ReturnType<typeof numerologyOf> | null>(null);
  return (
    <Container className="grid gap-6 py-10 lg:grid-cols-2">
      <NameFields onSubmit={(name, _, date) => setRes(numerologyOf(name, date || undefined))} />
      {res && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <NumberCard n={res.expression} kicker="Expression" />
            <NumberCard n={res.soulUrge} kicker="Soul urge" />
            <NumberCard n={res.personality} kicker="Personality" />
          </div>
          {res.lifePath != null && (
            <div className="grid gap-3 sm:grid-cols-2">
              <NumberCard n={res.lifePath} kicker="Life path" />
              {res.personalYear != null && <NumberCard n={res.personalYear} kicker="Personal year" />}
            </div>
          )}
          <Method>Pythagorean: A is 1, B is 2, through I is 9, then the cycle repeats. Vowels give the soul urge, consonants the personality, all letters the expression. The life path reduces the birth date. Master numbers 11, 22 and 33 are kept. Chaldean compound of this name: {res.chaldeanCompound}, reduced to {res.chaldean}. These are number themes, not a character reference.</Method>
        </div>
      )}
    </Container>
  );
}

function LoShuTool() {
  const [date, setDate] = useState<string | null>(null);
  const grid = date ? loShuOf(date) : null;
  return (
    <Container className="grid gap-6 py-10 lg:grid-cols-2">
      <NameFields date onSubmit={(_, __, d) => setDate(d)} />
      {grid && (
        <Panel title="The square" note="Digits of the date are dropped into the traditional Lo Shu layout. Zero is not placed. A missing number is simply absent from the date — it is not a fault.">
          <div className="mx-auto grid w-64 grid-cols-3 gap-2">
            {grid.layout.flat().map((n) => (
              <div key={n} className={cn("grid h-20 place-items-center rounded-xl border font-display text-3xl", grid.counts[n] ? "border-gold/40 bg-white text-plum" : "border-dashed border-plum/15 text-plum/25")}>
                <span>{n}{grid.counts[n] > 1 ? <sup className="font-sans text-sm text-saffron-deep">×{grid.counts[n]}</sup> : null}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-plum/75">Missing: {grid.missing.length ? grid.missing.join(", ") : "none"}.</p>
          <p className="text-sm text-plum/75">Complete lines: {grid.complete.length ? grid.complete.join(", ") : "none yet"}.</p>
        </Panel>
      )}
    </Container>
  );
}

function VehicleTool() {
  const [res, setRes] = useState<ReturnType<typeof vehicleOf> | null>(null);
  return (
    <Container className="grid gap-6 py-10 lg:grid-cols-2">
      <div>
        <NameFields plate onSubmit={(plate, _, date) => setRes(vehicleOf(plate, date || undefined))} />
        <p className="mt-3 text-xs text-plum/60">A date of birth is optional. It only compares the plate’s digit with a life path and a birthday number. It is not a reason to change a vehicle.</p>
      </div>
      {res?.fromDigits != null && (
        <Panel title={`Digit ${res.fromDigits}`} note="Digits on the plate are added and reduced to one digit (Pythagorean reduction, no master numbers). Letters, if any, are added by the Chaldean table and reduced again. A match with a birthday number is a coincidence of arithmetic, not a reason to change a vehicle.">
          <NumberCard n={res.fromDigits} kicker="From the digits" />
          {res.withLetters != null && res.withLetters !== res.fromDigits && <p className="mt-3 text-sm text-plum">With the letters included: <strong>{res.withLetters}</strong>.</p>}
          {res.lifePath != null && <p className="mt-2 text-sm text-plum">Life path {res.lifePath}. Birthday number {res.birthday}. {res.fromDigits === res.lifePath || res.fromDigits === res.birthday ? "The plate's digit matches one of those." : "The plate's digit matches neither."}</p>}
        </Panel>
      )}
    </Container>
  );
}

function stepsLine(steps: number[]) {
  return steps.join(" → ");
}

function DateNumberTool({ mode }: { mode: "mulank" | "destiny" }) {
  const [date, setDate] = useState<string | null>(null);
  const res = date ? (mode === "mulank" ? mulankOf(date) : destinyOf(date)) : null;
  return (
    <Container className="grid gap-6 py-10 lg:grid-cols-2">
      <NameFields date onSubmit={(_, __, d) => setDate(d)} />
      {res && (
        <Panel
          title={mode === "mulank" ? `Mulank ${res.n}` : `Destiny ${res.n}`}
          note={mode === "mulank"
            ? "The day of birth is added until one digit remains. 11, 22 and 33 are not kept. This is the driver number in the Indian count. It is not the Moon sign."
            : "Every digit in the date is added, then reduced to one digit. Master numbers are not kept. This is the conductor, or bhagyank. The Pythagorean life path on the Numerology page can differ, because that count keeps 11, 22 and 33."}
        >
          <NumberCard n={res.n} kicker={mode === "mulank" ? "Mulank" : "Destiny"} />
          <p className="mt-3 text-sm text-plum">Working: {stepsLine(res.steps)}.</p>
          <p className="mt-2 text-sm text-plum/75">Traditional association: {res.planet.planet}, {res.planet.day}, colours {res.planet.colours.toLowerCase()}. A correspondence, not a prescription.</p>
        </Panel>
      )}
    </Container>
  );
}

function AgeTool() {
  const [birth, setBirth] = useState("");
  const [asOf, setAsOf] = useState("");
  const [res, setRes] = useState<ReturnType<typeof ageOn>>(null);
  const [err, setErr] = useState<string | null>(null);
  const go = (e: FormEvent) => {
    e.preventDefault();
    const r = ageOn(birth, asOf || undefined);
    if (!r) return setErr("Enter a real date of birth.");
    setErr(null);
    setRes(r);
  };
  return (
    <Container className="grid gap-6 py-10 lg:grid-cols-2">
      <form onSubmit={go} className="card-cream space-y-4 p-6">
        <div>
          <label htmlFor="age-birth" className="text-sm font-semibold text-plum">Date of birth</label>
          <input id="age-birth" type="date" value={birth} onChange={(e) => setBirth(e.target.value)} className="field mt-1" required />
        </div>
        <div>
          <label htmlFor="age-asof" className="text-sm font-semibold text-plum">Age on this date (optional)</label>
          <input id="age-asof" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="field mt-1" />
        </div>
        {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
        <button className="btn-saffron" type="submit">Calculate</button>
      </form>
      {res?.future && <Panel title="That date has not arrived"><p>The birth date is after the date you are counting to. Age is not negative here.</p></Panel>}
      {res && !res.future && (
        <Panel title={`${res.years} years, ${res.months} months, ${res.days} days`} note="Calendar arithmetic. A 29 February birthday is counted on 28 February in a year that is not a leap year.">
          <p className="font-display text-4xl font-semibold text-plum">{res.totalDays.toLocaleString("en-IN")} days</p>
          <p className="mt-2 text-sm text-plum">Next birthday in {res.until} day{res.until === 1 ? "" : "s"}{res.rolled ? ", counted on 28 February because that year has no 29th" : ""}.</p>
        </Panel>
      )}
    </Container>
  );
}

function MobileTool() {
  const [res, setRes] = useState<ReturnType<typeof mobileOf>>(null);
  return (
    <Container className="grid gap-6 py-10 lg:grid-cols-2">
      <div>
        <NameFields phone onSubmit={(phone, _, date) => setRes(mobileOf(phone, date || undefined))} />
        <p className="mt-3 text-xs text-plum/60">Every digit you type is counted, including a country code. This is not a reason to change a number.</p>
      </div>
      {res && (
        <Panel title={`Digit ${res.n}`} note="The digits are added and reduced to one digit. If a birth date is given, the total is compared with mulank and destiny on one widely used friendship table. Schools differ. A mismatch is not a fault.">
          <NumberCard n={res.n} kicker="From the digits" />
          <p className="mt-3 text-sm text-plum">Digits used: {res.digits}. Working: {stepsLine(res.steps)}.</p>
          <p className="mt-2 text-sm text-plum/75">Compound {res.compound.n}: {res.compound.text}.</p>
          {res.birth && res.compared && (
            <p className="mt-2 text-sm text-plum">Mulank {res.birth.driver}. Destiny {res.birth.conductor}. On this table the mobile digit is {res.compared.tone === "good" ? "friendly" : res.compared.tone === "bad" ? "listed as unfriendly" : "neutral"}.</p>
          )}
        </Panel>
      )}
    </Container>
  );
}

function LuckyNameTool() {
  const [res, setRes] = useState<ReturnType<typeof luckyNameOf>>(null);
  return (
    <Container className="grid gap-6 py-10 lg:grid-cols-2">
      <NameFields dateRequired onSubmit={(name, _, date) => setRes(luckyNameOf(name, date))} />
      {res && (
        <Panel title={`Chaldean ${res.check.reduced}`} note="Letters use the Chaldean table, which has no 9. The single digit is then set beside mulank and destiny. Friendly means both of those numbers list it as friendly, and it is not on their avoid list. Schools differ. A spelling variant is an experiment, not advice to change a legal name.">
          <NumberCard n={res.check.reduced} kicker="Name number" />
          <p className="mt-3 text-sm text-plum">{res.check.why}</p>
          <p className="mt-2 text-sm text-plum/75">Mulank {res.driver}. Destiny {res.destiny}. Friendly digits on this table: {res.good.join(", ")}.</p>
          {res.variants.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-plum">
              {res.variants.map((v) => <li key={v.full}><strong>{v.full}</strong> — {v.change}, total {v.check.total}.</li>)}
            </ul>
          )}
        </Panel>
      )}
    </Container>
  );
}

function NamesTool({ tool }: { tool: Calculator }) {
  const [pair, setPair] = useState<{ a: string; b: string } | null>(null);
  return (
    <Container className="grid gap-6 py-10 lg:grid-cols-2">
      <NameFields two onSubmit={(a, b) => setPair({ a, b })} />
      {pair && tool.slug === "name-compatibility" && <NameCompat a={pair.a} b={pair.b} />}
      {pair && tool.slug === "love" && <LoveBox a={pair.a} b={pair.b} />}
      {pair && tool.slug === "friendship" && <FriendBox a={pair.a} b={pair.b} />}
      {pair && tool.slug === "flames" && <FlamesBox a={pair.a} b={pair.b} />}
    </Container>
  );
}

function NameCompat({ a, b }: { a: string; b: string }) {
  const A = namePair(a), B = namePair(b);
  const rows = [
    ["Expression", A.expression, B.expression],
    ["Soul urge", A.soulUrge, B.soulUrge],
    ["Personality", A.personality, B.personality],
    ["Chaldean", A.chaldean, B.chaldean],
  ] as const;
  return (
    <Panel title="Side by side" note="Same number means the names reduce alike on that count. It does not mean two people are suited. For charts, use Match Making.">
      <table className="table-cream w-full">
        <thead><tr><th></th><th>{a}</th><th>{b}</th></tr></thead>
        <tbody>
          {rows.map(([k, x, y]) => (
            <tr key={k}><td>{k}</td><td className={cn("tabular-nums", x === y && "font-semibold text-saffron-deep")}>{x}</td><td className={cn("tabular-nums", x === y && "font-semibold text-saffron-deep")}>{y}</td></tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function LoveBox({ a, b }: { a: string; b: string }) {
  const r = loveCount(a, b);
  return (
    <Panel title={`${r.agree} of 3 numbers agree`} note="Each Pythagorean number that matches scores one. The total is a count of agreements, not a percentage of love, and not a forecast. Chart comparison is Ashtakoota, in Match Making.">
      <ul className="space-y-1 text-sm text-plum">
        {r.rows.map((row) => <li key={row.name}><strong>{row.name}:</strong> {row.a} and {row.b}{row.a === row.b ? " — same" : ""}</li>)}
      </ul>
      <Link to="/software/matching" className="btn-outline-plum mt-4">Match two birth charts <ArrowRight className="h-4 w-4" /></Link>
    </Panel>
  );
}

function FriendBox({ a, b }: { a: string; b: string }) {
  const r = friendshipCount(a, b);
  return (
    <Panel title={r.all ? `${r.shared.length} of ${r.all} letters shared` : "No letters"} note="Distinct letters, ignoring repeats and spaces. A counting game. It says nothing about a friendship.">
      <p className="text-plum">{r.shared.length ? `Shared: ${r.shared.join(", ")}` : "No letter appears in both names."}</p>
    </Panel>
  );
}

function FlamesBox({ a, b }: { a: string; b: string }) {
  const r = flamesGame(a, b);
  return (
    <Panel title={r.word ?? "No remainder"} note="Common letters are cancelled one for one. The count of what remains walks around F-L-A-M-E-S, striking a letter each lap, until one remains. If nothing remains, the game has no answer. This is a playground game.">
      <p className="text-plum">{r.remain} letter{r.remain === 1 ? "" : "s"} left after cancellation.</p>
      {r.word && <p className="mt-3 font-display text-3xl font-semibold text-plum">{r.word}</p>}
      {r.word && <p className="mt-2 text-sm text-plum/80">{FLAMES_LINE[r.word]}</p>}
      {!r.word && <p className="mt-2 text-sm text-plum/80">Every letter in one name is matched in the other. The game stops there.</p>}
    </Panel>
  );
}

function ToolBody({ tool }: { tool: Calculator }) {
  switch (tool.slug) {
    case "moon-phase": return <MoonPhaseTool />;
    case "transit-chart": return <TransitTool />;
    case "birth-chart": return <BirthTool tool={tool} />;
    case "sun-sign": return <SunTool tool={tool} />;
    case "rising-sign": return <RisingTool tool={tool} />;
    case "rashi": return <RashiTool tool={tool} />;
    case "nakshatra": return <NakTool tool={tool} />;
    case "dasha": return <DashaTool tool={tool} />;
    case "sade-sati": return <SadeTool tool={tool} />;
    case "mangal-dosha": return <MangalTool tool={tool} />;
    case "kaal-sarp": return <KaalTool tool={tool} />;
    case "atmakaraka": return <KarakaTool tool={tool} />;
    case "ishta-devata": return <IshtaTool tool={tool} />;
    case "numerology": return <NumerologyTool />;
    case "lo-shu": return <LoShuTool />;
    case "vehicle-number": return <VehicleTool />;
    case "mulank": return <DateNumberTool mode="mulank" />;
    case "destiny-number": return <DateNumberTool mode="destiny" />;
    case "age": return <AgeTool />;
    case "mobile-number": return <MobileTool />;
    case "lucky-name": return <LuckyNameTool />;
    default: return <NamesTool tool={tool} />;
  }
}

export function CalculatorsHub() {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = CALCULATORS.filter((c) => !needle || `${c.name} ${c.blurb}`.toLowerCase().includes(needle));
  return (
    <PageShell title="Calculators">
      <PageHeader
        title="Calculators"
        subtitle="Twenty-five free tools. Each one shows its working. Nothing here is a promise, a medical opinion, or a reason to fear."
        crumbs={[]}
        side={["In the browser", "Lahiri", "No fear"]}
      />
      <Container className="py-10">
        <label htmlFor="calc-find" className="sr-only">Find a calculator</label>
        <input id="calc-find" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a calculator" className="field mb-8 max-w-md" />
        {CALC_GROUPS.map((g) => {
          const items = shown.filter((c) => c.group === g);
          if (!items.length) return null;
          return (
            <section key={g} className="mb-10">
              <h2 className="eyebrow mb-3 text-gold">{g}</h2>
              <ul className="divide-y divide-gold/25 overflow-hidden rounded-2xl border border-gold/30 bg-white">
                {items.map((c) => (
                  <li key={c.slug}>
                    <Link to={`/calculators/${c.slug}`} className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-saffron/[0.06] sm:px-5">
                      <span className="w-8 shrink-0 font-display text-lg tabular-nums text-gold">{String(CALCULATORS.indexOf(c) + 1).padStart(2, "0")}</span>
                      <IconDisc name={c.icon} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-2xl font-semibold leading-tight text-plum">{c.name}</span>
                        <span className="mt-0.5 block text-sm text-plum/65">{c.blurb}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-gold transition-transform group-hover:translate-x-0.5 group-hover:text-saffron-deep" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {!shown.length && <p className="text-plum/70">No calculator by that name.</p>}
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-plum/55">Positions are calculated in your browser. Jyotish tools use the Lahiri ayanamsa unless a page says tropical. Name games are arithmetic, labelled as games. Words and method notes are Astro Prophecies' own.</p>
      </Container>
    </PageShell>
  );
}

export function CalculatorPage() {
  const { slug } = useParams();
  const tool = slug ? CALC_BY_SLUG[slug] : undefined;
  if (!tool) {
    return (
      <PageShell title="Calculator not found">
        <Container className="py-16">
          <h1 className="font-display text-4xl font-semibold text-plum">That calculator is not on this desk.</h1>
          <Link to="/calculators" className="btn-saffron mt-6">All calculators</Link>
        </Container>
      </PageShell>
    );
  }
  return (
    <PageShell title={tool.name}>
      <PageHeader title={tool.name} subtitle={tool.blurb} crumbs={CRUMB} side={["Free", "Shown working", "Not a promise"]} />
      <ToolBody tool={tool} />
    </PageShell>
  );
}
