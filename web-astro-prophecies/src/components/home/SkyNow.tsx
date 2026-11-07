import { useEffect, useState } from "react";
import { computePanchang, type Panchang } from "@/lib/astro/panchang";
import { MoonPhase } from "@/components/MoonPhase";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronRight, MapPin, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { computeChart, DEFAULT_SETTINGS, type ChartData } from "@/lib/astro/engine";
import { NAKSHATRAS, PLANET_GLYPHS, PLANET_NAMES, SIGNS_SANSKRIT, SIGN_GLYPHS, VEDIC_PLANETS, degInSign, norm360, signOf, type PlanetId } from "@/lib/astro/constants";
import { formatTime } from "@/lib/astro/time";
import { useHomeCity } from "@/lib/useCity";
import { CityPicker } from "@/components/forms/CityPicker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useT } from "@/lib/i18n";

/** Today's Panchang: a translucent glass panel on the right edge of the hero, collapsible with its arrow. */
function PanchangPanel({ now, city }: { now: Date; city: { name: string; lat: number; lon: number; tz: string } }) {
  const [p, setP] = useState<Panchang | null>(null);
  const [open, setOpen] = useState(false);
  // Collapsed on every load; if left open it folds away again after 3 minutes.
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => setOpen(false), 3 * 60 * 1000);
    return () => window.clearTimeout(id);
  }, [open]);
  useEffect(() => {
    const id = window.setTimeout(() => setP(computePanchang(now, city.lat, city.lon, city.tz)), 0);
    return () => window.clearTimeout(id);
  }, [now, city]);
  const label = "text-[11px] font-bold uppercase tracking-[0.14em] text-[#5A1420]/75 lg:text-[8px] lg:tracking-[0.1em]";
  const val = "text-[15px] font-semibold leading-snug text-[#1a1412] lg:text-[10px]";
  return (
    <aside aria-label="Today's Panchang" className={cn(
      "relative z-10 mx-auto w-full max-w-sm transition-transform duration-500 ease-out lg:absolute lg:right-0 lg:top-[calc(76px+0.9rem)] lg:mx-0 lg:w-[128px] lg:max-w-none",
      !open && "lg:translate-x-[calc(100%-1.5rem)]")}>
      <div className={cn("relative rounded-2xl border shadow-[0_8px_40px_-10px_rgb(0_0_0/0.5)] transition-colors duration-500 lg:rounded-r-none lg:border-r-0",
        open ? "border-[#8A6A22]/50 bg-gradient-to-b from-[#F3DE9E] to-[#D9B45A]" : "border-gold/35 bg-white/[0.06] backdrop-blur-[6px]")}>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Collapse today's Panchang" : "Expand today's Panchang"}
          className={cn("absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full border outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#5A1420] lg:-left-px lg:right-auto lg:top-1/2 lg:h-9 lg:w-6 lg:-translate-y-1/2 lg:rounded-l-2xl lg:rounded-r-none lg:border-r-0",
            open ? "border-[#8A6A22]/50 bg-[#5A1420]/10 text-[#5A1420] hover:bg-[#5A1420]/20" : "border-gold/40 bg-black/20 text-gold-soft hover:bg-gold/20 lg:bg-white/[0.08]")}>
          <ChevronRight aria-hidden className={cn("h-5 w-5 transition-transform duration-500 lg:h-3.5 lg:w-3.5 max-lg:rotate-90", open ? "lg:rotate-0 max-lg:rotate-[270deg]" : "lg:rotate-180 max-lg:rotate-90")} />
        </button>
        <div className={cn("p-4 pr-12 font-sans text-[#1a1412] lg:p-2 lg:pl-7", !open && "max-lg:hidden lg:opacity-0")} style={{ transition: "opacity .3s" }}>
          <p className="text-base font-bold leading-tight lg:text-[11px]">Today for you</p>
          <p className="text-[13px] text-[#1a1412]/75 lg:text-[8.5px]">Panchang · {city.name}</p>
          {p ? (
            <dl className="mt-3 space-y-3.5 lg:mt-1.5 lg:space-y-1.5">
              <div className="flex items-start gap-3 lg:gap-1.5">
                <MoonPhase angle={p.moonPhaseAngle} size={22} className="mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <dt className={label}>Tithi</dt>
                  <dd className={val}>{p.tithi.paksha} {p.tithi.name}</dd>
                  {p.tithi.ends && <dd className="text-[13px] text-[#1a1412]/75 lg:text-[8.5px]">until {formatTime(p.tithi.ends, city.tz)}</dd>}
                </div>
              </div>
              <div><dt className={label}>Nakshatra</dt><dd className={val}>{p.nakshatra.name}</dd><dd className="text-[13px] text-[#1a1412]/75 lg:text-[8.5px]">Pada {p.nakshatra.pada}</dd></div>
              <div><dt className={label}>Rahu Kalam</dt><dd className={val}>{p.rahuKalam ? `${formatTime(p.rahuKalam.start, city.tz)} – ${formatTime(p.rahuKalam.end, city.tz)}` : "Not computable"}</dd></div>
            </dl>
          ) : <div aria-hidden className="mt-3 h-[190px]" />}
          <Link to="/panchang" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#5A1420] lg:mt-1.5 lg:text-[9.5px] underline-offset-2 hover:underline">Full Panchang <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      </div>
    </aside>
  );
}

/** Re-render once a minute so the sky stays live. */
function useNow(stepMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), stepMs);
    return () => window.clearInterval(id);
  }, [stepMs]);
  return now;
}

/** Deterministic star field so the sky looks the same on every render. */
const STARS = (() => {
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 110 }, () => ({ x: rnd() * 100, y: rnd() * 68, r: rnd() < 0.12 ? 1.6 : rnd() < 0.5 ? 1 : 0.6, o: 0.35 + rnd() * 0.6, d: rnd() * 4 }));
})();

const PLANET_TONE: Partial<Record<PlanetId, string>> = { Su: "#FFB25A", Mo: "#F4F1FF", Ma: "#FF8A6B", Ve: "#FFE3F0", Ju: "#FFD27A", Sa: "#C9C3FF", Me: "#B8F0D2" };

/** Ascendant on the left horizon, zodiac running counter-clockwise, whole-sign houses. */
function SkyWheel({ c }: { c: ChartData }) {
  const asc = c.ascendant;
  const R = 240, RS = 200, RP = 160, RI = 92;
  const ang = (lon: number) => Math.PI + ((norm360(lon - asc)) * Math.PI) / 180;
  const at = (lon: number, r: number) => [Math.cos(ang(lon)) * r, -Math.sin(ang(lon)) * r] as const;
  const ascSign = signOf(asc);

  // Fan out crowded planets along the orbit; the tick on the ring keeps the true degree.
  const bodies = VEDIC_PLANETS.map((id) => c.planets.find((p) => p.id === id)!).filter(Boolean).sort((a, b) => norm360(a.lon - asc) - norm360(b.lon - asc));
  const GAP = 15;
  const rel = bodies.map((p) => norm360(p.lon - asc));
  for (let i = 1; i < rel.length; i++) if (rel[i] - rel[i - 1] < GAP) rel[i] = rel[i - 1] + GAP;
  const placed = bodies.map((p, i) => ({ p, show: asc + rel[i], r: RP }));

  return (
    <svg viewBox="-260 -260 520 520" className="h-full w-full overflow-visible" role="img"
      aria-label={`Live sky chart. Lagna ${SIGNS_SANSKRIT[ascSign]} ${Math.floor(degInSign(asc))} degrees. ${bodies.map((p) => `${PLANET_NAMES[p.id]} in ${SIGNS_SANSKRIT[p.sign]}`).join(", ")}.`}>
      <defs>
        <radialGradient id="sky-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E2C77E" stopOpacity="0.22" />
          <stop offset="60%" stopColor="#C9A24B" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#C9A24B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r={R + 14} fill="url(#sky-core)" />
      <circle r={R} fill="none" stroke="#E3C27A" strokeOpacity="0.85" strokeWidth="1.3" />
      <circle r={R - 5} fill="none" stroke="#E3C27A" strokeOpacity="0.35" strokeWidth="0.6" />
      <circle r={RS} fill="rgba(3,38,28,0.35)" stroke="#E3C27A" strokeOpacity="0.7" strokeWidth="1" />
      <circle r={RI} fill="rgba(3,38,28,0.55)" stroke="#E3C27A" strokeOpacity="0.5" strokeWidth="0.8" />
      <circle r={RS - 12} fill="none" stroke="#E3C27A" strokeOpacity="0.18" strokeWidth="0.6" strokeDasharray="2 5" />

      {/* degree ticks */}
      {Array.from({ length: 72 }, (_, i) => {
        const lon = i * 5;
        const [x1, y1] = at(lon, R - 5), [x2, y2] = at(lon, R - (i % 6 === 0 ? 14 : 10));
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E3C27A" strokeOpacity="0.45" strokeWidth="0.6" />;
      })}
      {/* sign boundaries (also whole-sign house cusps) and glyphs */}
      {Array.from({ length: 12 }, (_, s) => {
        const [x1, y1] = at(s * 30, RI), [x2, y2] = at(s * 30, R - 5);
        const [gx, gy] = at(s * 30 + 15, (R + RS) / 2 - 3);
        const [hx, hy] = at(s * 30 + 15, RI + 16);
        const house = ((s - ascSign + 12) % 12) + 1;
        return (
          <g key={s}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E3C27A" strokeOpacity={s === ascSign ? 0.9 : 0.4} strokeWidth="0.8" />
            <text x={gx} y={gy} fill={s === ascSign ? "#F3DE9E" : "#F3E3BC"} fontSize="19" textAnchor="middle" dominantBaseline="central" fontFamily="serif">{SIGN_GLYPHS[s]}{"\uFE0E"}</text>
            <text x={hx} y={hy} fill="#F3E3BC" fillOpacity="0.45" fontSize="10" textAnchor="middle" dominantBaseline="central" fontFamily="'Source Sans 3', sans-serif">{house}</text>
          </g>
        );
      })}
      {/* horizon: ascendant to descendant */}
      {(() => {
        const [ax, ay] = at(asc, R + 10), [dx, dy] = at(asc + 180, R + 10);
        const [ix, iy] = at(asc, RI), [jx, jy] = at(asc + 180, RI);
        return (
          <g>
            <line x1={ax} y1={ay} x2={ix} y2={iy} stroke="#E2C77E" strokeWidth="1.4" strokeOpacity="0.9" strokeDasharray="6 4" />
            <line x1={jx} y1={jy} x2={dx} y2={dy} stroke="#E2C77E" strokeWidth="1.4" strokeOpacity="0.6" strokeDasharray="6 4" />
            <text x={ax - 6} y={ay - 10} fill="#F3DE9E" fontSize="12" fontWeight="700" textAnchor="end" fontFamily="'Source Sans 3', sans-serif" letterSpacing="1.5">ASC</text>
          </g>
        );
      })()}
      {/* planets */}
      {placed.map(({ p, show, r }, i) => {
        const [x, y] = at(show, r);
        const [tx1, ty1] = at(p.lon, RS), [tx2, ty2] = at(p.lon, RS - 8);
        const tone = PLANET_TONE[p.id] ?? "#F3E3BC";
        return (
          <g key={p.id} className="planet-pulse" style={{ animationDelay: `${i * 0.4}s` }}>
            <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} stroke={tone} strokeWidth="1.4" />
            <circle cx={x} cy={y} r="15" fill="rgba(20,14,48,0.65)" stroke={tone} strokeOpacity="0.55" strokeWidth="0.8" />
            <text x={x} y={y + 0.5} fill={tone} fontSize="17" textAnchor="middle" dominantBaseline="central" fontFamily="serif">{PLANET_GLYPHS[p.id]}{"\uFE0E"}</text>
            <text x={x} y={y + 25} fill={tone} fillOpacity="0.8" fontSize="9.5" textAnchor="middle" fontFamily="'Source Sans 3', sans-serif" fontWeight="600">
              {p.id}{p.retro ? " ℞" : ""} {Math.floor(p.deg)}°
            </text>
          </g>
        );
      })}
      {/* centre: the rising sign */}
      <text y="-22" fill="#E3C27A" fontSize="10" textAnchor="middle" letterSpacing="3" fontWeight="700" fontFamily="'Source Sans 3', sans-serif">LAGNA</text>
      <text y="8" fill="#FFF9EF" fontSize="34" fontWeight="600" textAnchor="middle" fontFamily="'Cormorant Garamond', serif">{SIGNS_SANSKRIT[ascSign]}</text>
      <text y="32" fill="#F3E3BC" fillOpacity="0.75" fontSize="12" textAnchor="middle" fontFamily="'Source Sans 3', sans-serif">{Math.floor(degInSign(asc))}° {Math.floor((degInSign(asc) % 1) * 60)}′ · rising now</text>
    </svg>
  );
}

function Horizon() {
  return (
    <svg aria-hidden viewBox="0 0 1440 170" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-[120px] w-full sm:h-[150px]">
      <path d="M0 170 L0 118 C 200 96 320 124 500 108 C 690 90 820 120 1010 102 C 1190 86 1300 112 1440 98 L1440 170 Z" fill="hsl(162 60% 9%)" fillOpacity="0.55" />
      <path d="M0 170 L0 136 C 160 124 300 142 470 132 C 640 122 780 144 980 134 C 1160 126 1300 140 1440 130 L1440 170 Z" fill="hsl(165 70% 5%)" />
      {/* a small temple shikhara and a distant one */}
      <path d="M182 136 L182 118 L194 118 L198 100 L206 100 L210 76 Q216 58 222 76 L226 100 L234 100 L238 118 L250 118 L250 136 Z M215 58 L215 44 L226 48 L215 52" fill="hsl(165 70% 5%)" />
      <path d="M1210 134 L1210 124 L1218 124 L1221 112 L1226 112 L1229 98 Q1233 88 1237 98 L1240 112 L1245 112 L1248 124 L1256 124 L1256 134 Z" fill="hsl(165 70% 5%)" />
    </svg>
  );
}

export function SkyNow() {
  const t = useT();
  const now = useNow();
  const [city, setCity] = useHomeCity();
  const [pick, setPick] = useState(false);
  // The chart is computed just after the first paint, so the headline and button appear without waiting for the astronomy engine.
  const [c, setC] = useState<ChartData | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setC(computeChart(now, city.lat, city.lon, DEFAULT_SETTINGS, true)), 0);
    return () => window.clearTimeout(id);
  }, [now, city]);
  const moon = c?.planets.find((p) => p.id === "Mo");
  const ascSign = c ? signOf(c.ascendant) : 0;
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: city.tz }).format(now);

  return (
    <section aria-labelledby="sky-h" className="sky-dawn relative isolate overflow-hidden lg:-mt-[76px] lg:pt-[76px] lg:flex lg:min-h-[calc(100svh-var(--nav-h)-3.6rem)] lg:flex-col">
      {/* stars */}
      <div aria-hidden className="star-drift pointer-events-none absolute inset-0">
        {STARS.map((s, i) => (
          <span key={i} className={i % 5 === 0 ? "twinkle absolute rounded-full bg-white" : "absolute rounded-full bg-white"}
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.r * 2, height: s.r * 2, opacity: s.o, animationDelay: `${s.d}s` }} />
        ))}
      </div>
      {/* moonlit horizon glow */}
      <div aria-hidden className="sun-rise pointer-events-none absolute bottom-[-38vh] left-1/2 h-[70vh] w-[70vh] rounded-full bg-[radial-gradient(circle,hsl(48_70%_86%/0.28),hsl(152_50%_40%/0.35)_35%,transparent_68%)] blur-md" />
      <Horizon />

      {/* brand reveal: the name emerges out of the sky */}
      <div className="brand-stage relative z-[1] px-3 pt-8 text-center sm:pt-10 lg:pt-[2.2svh]">
        <span aria-hidden className="brand-rays pointer-events-none absolute left-1/2 top-1/2 h-[26rem] w-[min(96vw,58rem)] -translate-x-1/2 -translate-y-1/2" />
        {[[8, 18, 0], [22, 8, 1.2], [47, 2, 2.1], [71, 10, 0.6], [90, 22, 1.7], [15, 78, 2.6], [60, 86, 0.9], [84, 74, 1.9]].map(([x, y, d], k) => (
          <span key={k} aria-hidden className="brand-spark pointer-events-none absolute" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${5.2 + d}s` }} />
        ))}
        <span aria-hidden className="brand-flare pointer-events-none absolute left-1/2 top-1/2 h-[18rem] w-[min(92vw,70rem)] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(ellipse,hsl(48_90%_92%/0.22),hsl(46_60%_75%/0.07)_45%,transparent_70%)]" />
        <p className="brand-persp relative"><span className="sr-only">Astro Prophecies</span>
          <span aria-hidden className="brand-3d relative mx-auto block">
            <span className="brand-word block" />
            <span className="brand-sheen absolute inset-0" />
          </span>
        </p>
        <div aria-hidden className="brand-rule relative mx-auto mt-3 lg:mt-[0.6svh] flex max-w-xl items-center justify-center gap-3 text-[#E3C27A]">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#E3C27A]" />
          <Sparkles className="h-4 w-4" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#E3C27A]" />
        </div>
      </div>

      <div className="relative lg:static mx-auto grid min-h-[calc(100svh-var(--nav-h)-11rem)] w-full max-w-[1320px] items-center gap-6 px-5 pb-36 pt-4 sm:px-8 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-4 lg:px-12 lg:pb-[3svh] lg:pt-[1svh]">
        <div className="rise-in order-2 lg:order-1">
          <p className="eyebrow mt-8 flex items-center gap-2 text-gold-soft lg:mt-[4svh]">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-soft opacity-70" /><span className="relative inline-flex h-2 w-2 rounded-full bg-gold-soft" /></span>
            Live · {day}
          </p>
          <h1 id="sky-h" className="mt-4 lg:mt-[1.6svh] font-display text-[3.4rem] font-semibold leading-[0.98] text-cream sm:text-7xl lg:text-[clamp(3.2rem,9svh,5.4rem)]">
            The sky,<br /><em className="font-medium italic text-gold-soft">right now.</em>
          </h1>
          <p className="mt-5 min-h-[5.6rem] max-w-md text-lg leading-relaxed text-cream/80 lg:mt-[2svh]">
            {c && moon ? `${SIGNS_SANSKRIT[ascSign]} is rising and the Moon walks through ${NAKSHATRAS[moon.nakshatra]}. ` : ""}{t("hero.sub")}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 lg:mt-[3svh]">
            <Link to="/software/astrology" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#F3DE9E] to-[#C9A24B] px-7 py-3.5 text-base font-semibold text-cosmic-deep shadow-[0_0_40px_-8px_hsl(45_70%_70%/0.8)] transition-transform hover:-translate-y-0.5">
              <Sparkles className="h-4 w-4" aria-hidden /> {t("hero.formTitle")}
            </Link>
            <Link to="/software/prashna" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-cream/85 hover:text-cream">
              Ask a question of this moment <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-2 text-sm text-cream/65 lg:mt-[3svh]">
            <MapPin className="h-4 w-4 text-gold-soft" aria-hidden />
            Seen from <span className="font-semibold text-cream/90">{city.name}</span> at {formatTime(now, city.tz)}
            <Popover open={pick} onOpenChange={setPick}>
              <PopoverTrigger className="ml-1 rounded-full border border-cream/25 px-2.5 py-0.5 text-xs font-semibold text-cream/85 hover:border-gold-soft hover:text-cream">Change</PopoverTrigger>
              <PopoverContent align="start" className="w-80 border-gold/40 bg-cream p-3">
                <p className="eyebrow mb-2 text-gold">Your city</p>
                <CityPicker value={city.name} onChange={(c2) => { setCity(c2); setPick(false); }} />
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <div className="order-1 flex flex-col items-center gap-5 lg:order-2">
          <div className="wheel-in relative mx-auto aspect-square w-full lg:-top-[9svh] lg:translate-x-[2%] max-w-[min(78vw,420px)] lg:mr-[60px] min-[1500px]:mr-0 lg:max-w-[min(860px,calc(100svh-var(--nav-h)-6svh-3rem))]">
            {c && <SkyWheel c={c} />}
          </div>
          <PanchangPanel now={now} city={city} />
        </div>
      </div>
    </section>
  );
}
