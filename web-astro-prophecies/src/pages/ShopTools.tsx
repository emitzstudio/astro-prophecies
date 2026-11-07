import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, AlertTriangle, ExternalLink, ShieldCheck, Sparkles, Flame, Droplets, HandHeart, ScrollText, Search, Scale, Microscope } from "lucide-react";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { ShopBar, GemArt, BeadArt, Checks, PlaceholderNote } from "@/components/shop/ShopParts";
import { Segmented } from "@/components/tarot/TarotParts";
import { useSavedCharts } from "@/lib/storage";
import { resolveBirthTime } from "@/lib/astro/time";
import { computeChart, DEFAULT_SETTINGS } from "@/lib/astro/engine";
import { SIGNS, SIGNS_SANSKRIT, SIGN_LORDS, PLANET_NAMES, WEEKDAY_LORDS, signOf, type PlanetId } from "@/lib/astro/constants";
import { PLANET_REMEDY, MUKHI_INFO, PRODUCT_BY_SLUG } from "@/data/shop";
import { cn } from "@/lib/utils";

const NINE: PlanetId[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];

function gemVisual(id: PlanetId) {
  const p = PRODUCT_BY_SLUG[PLANET_REMEDY[id].gemSlug];
  return p?.visual.kind === "gem" ? p.visual : { color: "#ccc", shade: "#888" };
}

function Velvet({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex items-center justify-center bg-[radial-gradient(120%_90%_at_50%_30%,#16704F,#0B4A36_55%,#062A1F)]", className)}>{children}</div>;
}

// ───────────────────────── Gemstone Recommendation Engine ─────────────────────────
export function GemFinder() {
  const { charts } = useSavedCharts();
  const [source, setSource] = useState<"chart" | "manual">(charts.length ? "chart" : "manual");
  const [chartId, setChartId] = useState(charts[0]?.id ?? "");
  const [manual, setManual] = useState(0);
  const lagna = useMemo(() => {
    if (source === "manual") return manual;
    const c = charts.find((x) => x.id === chartId);
    if (!c) return null;
    if (c.input.timeUnknown) return null;
    const r = resolveBirthTime(c.input);
    return signOf(computeChart(r.utc, c.input.lat, c.input.lon, DEFAULT_SETTINGS, true).ascendant);
  }, [source, manual, charts, chartId]);
  const picks: { role: string; why: string; id: PlanetId }[] = lagna == null ? [] : [
    { role: "Lagna lord", why: "Strengthens the self — the most commonly recommended stone.", id: SIGN_LORDS[lagna] },
    { role: "5th lord", why: "Lord of the 5th (a trine): intelligence, children, merit.", id: SIGN_LORDS[(lagna + 4) % 12] },
    { role: "9th lord", why: "Lord of the 9th (a trine): fortune, dharma, teachers.", id: SIGN_LORDS[(lagna + 8) % 12] },
  ];
  const timeUnknown = source === "chart" && charts.find((x) => x.id === chartId)?.input.timeUnknown;
  return (
    <PageShell title="Gemstone Recommendation">
      <ShopBar market="b2c" />
      <PageHeader title="Gemstone Recommendation" subtitle="The classical 'trine lords' rule: stones for the lords of your Lagna, 5th and 9th houses. A starting point — not a prescription." crumbs={[{ label: "Shop", to: "/shop" }]} side={["Lagna", "Trines", "Caution"]} />
      <Container className="space-y-8 pb-14">
        <div className="card-cream space-y-4 p-5 sm:p-6">
          <Segmented<"chart" | "manual"> label="Source" value={source} onChange={setSource} options={[{ id: "chart", label: "From a saved chart" }, { id: "manual", label: "I know my Lagna" }]} />
          {source === "chart" ? (
            charts.length ? (
              <div>
                <label htmlFor="gf-chart" className="text-sm font-semibold text-plum">Saved chart</label>
                <select id="gf-chart" value={chartId} onChange={(e) => setChartId(e.target.value)} className="field mt-1 max-w-md">
                  {charts.map((c) => <option key={c.id} value={c.id}>{c.input.name || "Unnamed"} · {c.input.date} {c.input.timeUnknown ? "" : c.input.time}</option>)}
                </select>
                {timeUnknown && <p className="mt-2 text-sm text-destructive">This chart has no birth time, so the Lagna is unknown. Choose “I know my Lagna” instead.</p>}
              </div>
            ) : <p className="text-plum/75">No saved charts yet. <Link to="/software/astrology" className="font-semibold text-saffron-deep underline">Make a free Kundli</Link> and save it, or pick your Lagna manually.</p>
          ) : (
            <div>
              <label htmlFor="gf-lagna" className="text-sm font-semibold text-plum">Your Lagna (ascendant)</label>
              <select id="gf-lagna" value={manual} onChange={(e) => setManual(Number(e.target.value))} className="field mt-1 max-w-md">
                {SIGNS.map((s, i) => <option key={s} value={i}>{i + 1}. {SIGNS_SANSKRIT[i]} ({s})</option>)}
              </select>
            </div>
          )}
        </div>

        {lagna != null && (
          <section aria-live="polite">
            <SectionTitle title={`${SIGNS_SANSKRIT[lagna]} Lagna`} sub="Stones listed in traditional order of preference. Duplicates mean one planet rules two of these houses." />
            <div className="grid gap-4 md:grid-cols-3">
              {picks.map((k, i) => {
                const r = PLANET_REMEDY[k.id];
                const v = gemVisual(k.id);
                return (
                  <article key={k.role} className="rise-in card-cream overflow-hidden" style={{ animationDelay: `${i * 0.08}s` }}>
                    <Velvet className="h-40"><GemArt color={v.color} shade={v.shade} className="h-28 w-28" /></Velvet>
                    <div className="p-5">
                      <p className="eyebrow text-gold">{k.role} · {PLANET_NAMES[k.id]}</p>
                      <h3 className="mt-1 font-display text-2xl font-semibold text-plum">{r.gem}</h3>
                      <p className="mt-1 text-sm text-plum/70">{k.why}</p>
                      <p className="mt-2 text-sm text-plum/70">Gentler alternative: {r.alt}. Metal: {r.metal}. Day to start: {r.day}.</p>
                      {r.caution && <p className="mt-3 flex gap-2 rounded-lg bg-saffron/10 p-2.5 text-sm text-plum/85"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-saffron-deep" aria-hidden />{r.caution}</p>}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Link to={`/shop/p/${r.gemSlug}`} className="btn-outline-plum">View stone <ArrowRight className="h-4 w-4" /></Link>
                        <Link to={`/shop/p/planet-yantra`} className="btn-outline-plum">Yantra instead</Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <section className="band-cosmic rounded-[18px] p-6 sm:p-8">
          <h2 className="font-display text-3xl font-semibold text-cream">Before you wear any stone</h2>
          <div className="mt-4"><Checks light items={[
            "Free remedies come first: conduct, mantra, charity and fasting.",
            "A full reading weighs placement, strength and the running dasha — this rule does not.",
            "Avoid stones of planets that rule the 6th, 8th or 12th from your Lagna unless advised.",
            "Blue Sapphire, Hessonite and Cat's Eye need a qualified consultation and a trial period.",
            "Buy only with an independent lab report, and verify it yourself.",
            "No stone is a substitute for medical, legal or financial advice.",
          ]} /></div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/remedies" className="btn-outline-gold">Remedies Centre</Link>
            <Link to="/consult" className="btn-outline-gold">Consult an astrologer</Link>
            <Link to="/shop/certification" className="btn-outline-gold">Verify a lab report</Link>
          </div>
        </section>
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Rudraksha Calculator ─────────────────────────
export function RudrakshaCalc() {
  const [planet, setPlanet] = useState<PlanetId>("Ju");
  const [mukhi, setMukhi] = useState(5);
  const choosePlanet = (p: PlanetId) => { setPlanet(p); setMukhi(PLANET_REMEDY[p].mukhi); };
  const info = MUKHI_INFO[mukhi];
  return (
    <PageShell title="Rudraksha Calculator">
      <ShopBar market="b2c" />
      <PageHeader title="Rudraksha Calculator" subtitle="Pick the planet you want to support — or tap any bead — to see the traditional mukhi, deity and what to check before buying." crumbs={[{ label: "Shop", to: "/shop" }]} side={["Planet", "Mukhi", "Verify"]} />
      <Container className="grid gap-8 pb-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <div className="card-cream p-5">
            <p className="mb-2 text-sm font-semibold text-plum">Planet</p>
            <Segmented<PlanetId> label="Planet" value={planet} onChange={choosePlanet} options={NINE.map((id) => ({ id, label: PLANET_NAMES[id] }))} />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-plum">Or choose by mukhi (faces)</p>
            <ul className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {Array.from({ length: 14 }, (_, i) => i + 1).map((m) => (
                <li key={m}>
                  <button type="button" onClick={() => setMukhi(m)} aria-pressed={mukhi === m} className={cn("flex w-full flex-col items-center rounded-xl border p-2 transition-all", mukhi === m ? "border-plum bg-plum/5 shadow-md" : "border-gold/40 bg-white hover:border-plum/50")}>
                    <BeadArt mukhi={m} className="h-12 w-12" />
                    <span className="text-xs font-semibold text-plum">{m} mukhi</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-plum/65">The five-mukhi bead is common, inexpensive and traditionally suitable for everyone. Rare beads — one-mukhi, fourteen-mukhi, Gauri Shankar — are frequently faked.</p>
        </div>
        <aside className="h-fit overflow-hidden rounded-[18px] shadow-[0_30px_50px_-30px_hsl(163_78%_8%/0.7)] lg:sticky lg:top-[120px]" aria-live="polite">
          <Velvet className="h-56"><BeadArt mukhi={mukhi} className="h-40 w-40" /></Velvet>
          <div className="bg-white p-5">
            <p className="eyebrow text-gold">{mukhi} Mukhi</p>
            <h2 className="font-display text-3xl font-semibold text-plum">{info.deity}</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="font-semibold text-plum/70">Planet</dt><dd>{info.planet}</dd>
              <dt className="font-semibold text-plum/70">Tradition</dt><dd>{info.note}</dd>
              <dt className="font-semibold text-plum/70">Wear</dt><dd>After a bath, on a {PLANET_REMEDY[planet].day}, with {PLANET_REMEDY[planet].mantra}</dd>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/shop/p/rudraksha-single" className="btn-saffron">Shop single beads</Link>
              <Link to="/shop/p/rudraksha-5-mukhi-mala" className="btn-outline-plum">5 mukhi mala</Link>
            </div>
          </div>
        </aside>
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Deity & Planet Alignment Finder ─────────────────────────
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export function Alignment() {
  const today = new Date().getDay();
  const [mode, setMode] = useState<"day" | "planet">("day");
  const [day, setDay] = useState(today);
  const [pl, setPl] = useState<PlanetId>(WEEKDAY_LORDS[today]);
  const id = mode === "day" ? WEEKDAY_LORDS[day] : pl;
  const r = PLANET_REMEDY[id];
  const v = gemVisual(id);
  return (
    <PageShell title="Deity & Planet Finder">
      <ShopBar market="b2c" />
      <PageHeader title="Deity & Planet Alignment" subtitle="Each weekday and planet has a traditional deity, mantra, colour, metal and remedy. Find yours — most of it costs nothing." crumbs={[{ label: "Shop", to: "/shop" }]} side={["Day", "Deity", "Mantra"]} />
      <Container className="space-y-6 pb-14">
        <div className="card-cream space-y-4 p-5">
          <Segmented<"day" | "planet"> label="Find by" value={mode} onChange={setMode} options={[{ id: "day", label: "By weekday" }, { id: "planet", label: "By planet" }]} />
          {mode === "day"
            ? <Segmented<string> label="Weekday" value={String(day)} onChange={(x) => setDay(Number(x))} options={DAYS.map((d, i) => ({ id: String(i), label: i === today ? `${d} (today)` : d }))} />
            : <Segmented<PlanetId> label="Planet" value={pl} onChange={setPl} options={NINE.map((x) => ({ id: x, label: PLANET_NAMES[x] }))} />}
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" aria-live="polite">
          <article className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-[#0F6B4F] to-[#072B21] p-6 text-cream sm:p-8">
            <span aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold/20 blur-3xl" />
            <p className="eyebrow text-gold-soft">{PLANET_NAMES[id]} · {r.day}</p>
            <h2 className="mt-2 font-display text-5xl font-semibold">{r.deity}</h2>
            <p className="mt-4 font-display text-2xl italic text-gold-soft">“{r.mantra}”</p>
            <p className="mt-1 text-sm text-cream/70">Traditionally chanted 108 times on a mala.</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              {[["Colour", r.colour], ["Metal", r.metal], ["Rudraksha", `${r.mukhi} mukhi`], ["Gem", r.gem]].map(([k, val]) => <div key={k}><dt className="text-cream/60">{k}</dt><dd className="font-semibold">{val}</dd></div>)}
            </dl>
          </article>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link to="/remedies" className="card-cream group p-4 hover:-translate-y-0.5"><HandHeart className="h-6 w-6 text-teal" aria-hidden /><p className="mt-2 font-semibold text-plum">Free remedies</p><p className="text-sm text-plum/65">Mantra, charity and fasting for {PLANET_NAMES[id]}</p></Link>
            <Link to="/shop/p/planet-yantra" className="card-cream group p-4 hover:-translate-y-0.5"><ScrollText className="h-6 w-6 text-gold" aria-hidden /><p className="mt-2 font-semibold text-plum">{PLANET_NAMES[id]} yantra</p><p className="text-sm text-plum/65">Copper plate · the gentle option</p></Link>
            <Link to="/shop/tools/rudraksha" className="card-cream group p-4 hover:-translate-y-0.5"><BeadArt mukhi={r.mukhi} className="h-8 w-8" /><p className="mt-2 font-semibold text-plum">{r.mukhi} mukhi rudraksha</p><p className="text-sm text-plum/65">Open the calculator</p></Link>
            <Link to={`/shop/p/${r.gemSlug}`} className="card-cream group p-4 hover:-translate-y-0.5"><GemArt color={v.color} shade={v.shade} className="h-8 w-8" /><p className="mt-2 font-semibold text-plum">{r.gem}</p><p className="text-sm text-plum/65">{r.caution ? "Consult first" : "Last step of the ladder"}</p></Link>
          </div>
        </div>
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Energisation ─────────────────────────
export function Energisation() {
  const steps: [typeof Flame, string, string][] = [
    [Droplets, "Purification (shuddhi)", "The item is washed in water, raw milk and Ganga jal, then dried on a clean cloth."],
    [Search, "Sankalpa", "The priest states your first name and gotra (if you share it) and the purpose: worship and reflection."],
    [Flame, "Invocation", "A lamp and incense are offered while the planet's or deity's mantra is chanted 108 times."],
    [Sparkles, "Prana-pratishta", "The traditional verses of installation are recited and flowers and akshat offered."],
    [HandHeart, "Blessed packing", "The item is wrapped in fresh cloth with a card noting the date and the mantra used."],
  ];
  return (
    <PageShell title="Energisation & Prana-Pratishta">
      <ShopBar market="b2c" />
      <PageHeader title="Energisation & Prana-Pratishta" subtitle="An optional, free blessing for gemstones, rudraksha and yantras before dispatch. Here is exactly what happens — and what we do not claim." crumbs={[{ label: "Shop", to: "/shop" }]} side={["Free", "Optional", "Transparent"]} />
      <Container className="space-y-10 pb-14">
        <ol className="grid gap-4 md:grid-cols-5">
          {steps.map(([I, t, d], i) => (
            <li key={t} className="rise-in card-cream relative p-5" style={{ animationDelay: `${i * 0.07}s` }}>
              <span className="absolute right-4 top-3 font-display text-4xl font-semibold text-gold/30">{i + 1}</span>
              <I className="h-7 w-7 text-saffron-deep" strokeWidth={1.5} aria-hidden />
              <h3 className="mt-3 font-display text-xl font-semibold text-plum">{t}</h3>
              <p className="mt-1 text-sm text-plum/75">{d}</p>
            </li>
          ))}
        </ol>
        <div className="grid gap-4 md:grid-cols-2">
          <section className="card-cream p-6">
            <h2 className="font-display text-2xl font-semibold text-plum">What it is</h2>
            <div className="mt-3"><Checks items={["A devotional practice from the tradition", "Free, and always optional", "Done before dispatch, adding 1–2 days", "You may also do it yourself at home"]} /></div>
          </section>
          <section className="card-cream p-6">
            <h2 className="font-display text-2xl font-semibold text-plum">What we never claim</h2>
            <ul className="mt-3 space-y-2 text-[15px] text-plum/85">
              {["That an energised item is guaranteed to change outcomes", "That an un-energised item is harmful", "Paid 'upgrades' to stronger energisation", "Any medical, legal or financial effect"].map((t) => <li key={t} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-saffron-deep" aria-hidden /> {t}</li>)}
            </ul>
          </section>
        </div>
        <div className="flex flex-wrap gap-2"><Link to="/shop/c/gemstones" className="btn-saffron">Gemstones</Link><Link to="/shop/c/malas" className="btn-outline-plum">Rudraksha & malas</Link><Link to="/shop/c/yantras" className="btn-outline-plum">Yantras</Link></div>
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Lab Certification & Authenticity ─────────────────────────
export function Certification() {
  const labs: [string, string, string][] = [
    ["GIA — Gemological Institute of America", "https://www.gia.edu/report-check-landing", "Report Check by report number"],
    ["IGI — International Gemological Institute", "https://www.igi.org/verify-your-report", "Verify your report online"],
  ];
  return (
    <PageShell title="Lab Certification & Authenticity">
      <ShopBar market="b2c" />
      <PageHeader title="Lab Certification & Authenticity" subtitle="Every gemstone we sell ships with an independent laboratory report you can verify yourself — and here is how to check any report, from anyone." crumbs={[{ label: "Shop", to: "/shop" }]} side={["Verify", "Disclose", "Return"]} />
      <Container className="space-y-10 pb-14">
        <section className="band-cosmic rounded-[18px] p-6 sm:p-8">
          <h2 className="font-display text-3xl font-semibold text-cream">Before you buy any gemstone — anywhere</h2>
          <div className="mt-4"><Checks light items={[
            "Gemstones are the last rung of the Remedy Ladder. Try conduct, mantra and giving first.",
            "Ask for a report from an independent gemmological laboratory, and check it on the lab's website.",
            "Expect disclosure of any heat, filling, oiling or other treatment.",
            "Rare rudraksha (one-faced, Gauri Shankar) are frequently fake. The five-faced bead is common and inexpensive.",
            "Walk away from anyone who says a stone is urgent or that you will suffer without it.",
            "Never wear Blue Sapphire or Cat's Eye on a hunch — tradition itself treats them with caution.",
          ]} /></div>
        </section>
        <section>
          <SectionTitle title="Verify a report yourself" sub="Use the laboratory's own website — never a link sent by the seller." />
          <div className="grid gap-4 md:grid-cols-2">
            {labs.map(([n, url, d]) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="card-cream group flex items-center gap-4 p-5 hover:-translate-y-0.5">
                <ShieldCheck className="h-10 w-10 shrink-0 text-teal" strokeWidth={1.4} aria-hidden />
                <span className="flex-1"><span className="block font-display text-xl font-semibold text-plum">{n}</span><span className="text-sm text-plum/65">{d}</span></span>
                <ExternalLink className="h-5 w-5 text-plum/50 group-hover:text-plum" aria-hidden />
              </a>
            ))}
          </div>
          <p className="mt-3 text-sm text-plum/60">Other reputable Indian labs (e.g. GII, GTL Jaipur) also offer report lookup on their own sites.</p>
        </section>
        <section className="grid gap-4 md:grid-cols-3">
          {[[Microscope, "What a report states", "Species and variety, weight, measurements, colour, and whether the stone is natural, treated or synthetic."], [Scale, "Weigh and match", "Weigh the stone on delivery and compare weight and measurements with the report."], [ScrollText, "Rudraksha X-ray", "For high-value beads, an X-ray shows the internal seed chambers that match the visible faces."]].map(([I, t, d]) => {
            const Icon = I as typeof Flame;
            return <div key={t as string} className="card-cream p-5"><Icon className="h-7 w-7 text-gold" strokeWidth={1.4} aria-hidden /><h3 className="mt-2 font-display text-xl font-semibold text-plum">{t as string}</h3><p className="text-sm text-plum/75">{d as string}</p></div>;
          })}
        </section>
        <section className="card-cream p-6">
          <h2 className="font-display text-2xl font-semibold text-plum">Our commitments</h2>
          <div className="mt-3"><Checks items={["No gemstone listed without a verifiable lab report", "Price per carat and treatment shown on every stone", "Consultants never earn commission on stones", "7-day return if the report does not match the stone"]} /></div>
        </section>
        <PlaceholderNote />
      </Container>
    </PageShell>
  );
}
