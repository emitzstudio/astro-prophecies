import { useContext, useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocalState } from "@/lib/storage";
import { ROMAN, TIPS, type TarotCard } from "@/lib/tarot";
import { cn } from "@/lib/utils";
import { ChartEnv } from "@/components/charts/ChartView";
import { BrandWatermark } from "@/components/BrandWatermark";

/* ───────────── Settings ───────────── */

export type BackId = "noir" | "emerald" | "saffron" | "midnight";
export type FaceId = "classic" | "minimal";
export interface TarotSettings { back: BackId; face: FaceId; reversals: boolean; calm: boolean }
export const DEFAULT_TAROT: TarotSettings = { back: "noir", face: "classic", reversals: false, calm: false };
export const useTarotSettings = () => useLocalState<TarotSettings>("ap.tarot.settings.v1", DEFAULT_TAROT);

export const BACKS: { id: BackId; label: string }[] = [
  { id: "noir", label: "Noir & gold eye" }, { id: "emerald", label: "Emerald mandala" }, { id: "saffron", label: "Saffron sun" }, { id: "midnight", label: "Midnight stars" },
];
export const FACES: { id: FaceId; label: string }[] = [{ id: "classic", label: "Classic 1909 art" }, { id: "minimal", label: "Minimal text" }];

/* ───────────── Card back (original SVG designs) ───────────── */

export function CardBack({ design, className }: { design: BackId; className?: string }) {
  const pal = design === "noir" ? { bg: "#1A1420", deep: "#000000", line: "#D9AE4F", dot: "#C9A7D8" }
    : design === "emerald" ? { bg: "#0B5A42", deep: "#072B21", line: "#C9A24B", dot: "#F7E3B0" }
    : design === "saffron" ? { bg: "#C8341F", deep: "#5A1420", line: "#F7C873", dot: "#FFF2D6" }
    : { bg: "#18213F", deep: "#0A0F22", line: "#B9C3E8", dot: "#FFFFFF" };
  const id = `g-${design}`;
  const { watermark } = useContext(ChartEnv);
  const svg = (
    <svg viewBox="0 0 120 200" className={cn("block h-full w-full", !watermark && className)} aria-hidden>
      <defs>
        <radialGradient id={id} cx="50%" cy="50%" r="70%"><stop offset="0" stopColor={pal.bg} /><stop offset="1" stopColor={pal.deep} /></radialGradient>
      </defs>
      <rect width="120" height="200" rx="9" fill={`url(#${id})`} />
      <rect x="5" y="5" width="110" height="190" rx="6" fill="none" stroke={pal.line} strokeWidth="1.2" />
      <rect x="9" y="9" width="102" height="182" rx="4" fill="none" stroke={pal.line} strokeWidth="0.5" strokeDasharray="2 2" opacity="0.7" />
      {design === "noir" && (
        <g transform="translate(60 100)" fill="none">
          <g stroke={pal.dot} strokeWidth="0.5" opacity="0.55">{Array.from({ length: 36 }, (_, i) => <line key={i} y1={-30} y2={i % 3 ? -46 : -58} transform={`rotate(${i * 10})`} />)}</g>
          <circle r="28" stroke={pal.line} strokeWidth="0.9" /><circle r="62" stroke={pal.line} strokeWidth="0.5" strokeDasharray="1 3" />
          <path d="M-22 0 Q0 -16 22 0 Q0 16 -22 0Z" stroke={pal.line} strokeWidth="1" fill={pal.deep} />
          <circle r="6.5" fill={pal.dot} opacity="0.9" /><circle r="2.6" fill={pal.deep} />
          <path d="M0 -76 l3 7 -3 7 -3 -7z M0 76 l3 -7 -3 -7 -3 7z" fill={pal.line} />
          {[-1, 1].map((sx) => <path key={sx} d={`M${sx * 40} -70 a9 9 0 1 0 ${sx * 6} 15 a7 7 0 1 1 ${sx * -6} -15z`} fill={pal.dot} opacity="0.75" />)}
        </g>
      )}
      {design === "emerald" && (
        <g transform="translate(60 100)" stroke={pal.line} fill="none" strokeWidth="0.8">
          {Array.from({ length: 12 }, (_, i) => <ellipse key={i} rx="9" ry="34" transform={`rotate(${i * 15})`} opacity="0.8" />)}
          <circle r="40" /><circle r="44" strokeDasharray="1 3" /><circle r="12" fill={pal.deep} />
          <circle r="4" fill={pal.dot} stroke="none" />
          {Array.from({ length: 8 }, (_, i) => <circle key={i} r="1.6" cx={0} cy={-52} fill={pal.dot} stroke="none" transform={`rotate(${i * 45})`} />)}
        </g>
      )}
      {design === "saffron" && (
        <g transform="translate(60 100)" stroke={pal.line} fill="none" strokeWidth="0.9">
          {Array.from({ length: 24 }, (_, i) => <line key={i} y1={-22} y2={i % 2 ? -40 : -50} transform={`rotate(${i * 15})`} />)}
          <circle r="20" fill={pal.deep} /><circle r="15" /><circle r="6" fill={pal.dot} stroke="none" />
          <path d="M-30 -66 L0 -78 L30 -66 M-30 66 L0 78 L30 66" />
        </g>
      )}
      {design === "midnight" && (
        <g fill={pal.dot}>
          {[[22, 30, 1.2], [90, 24, 0.9], [74, 52, 1.4], [30, 70, 0.8], [96, 88, 1], [18, 120, 1.3], [84, 140, 0.9], [44, 168, 1.1], [100, 176, 0.8], [26, 160, 0.7], [62, 34, 0.7], [52, 150, 0.6]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} opacity="0.9" />)}
          <path d="M60 72 a28 28 0 1 0 0.1 56 a22 22 0 1 1 -0.1 -56z" transform="translate(-6 0)" fill={pal.line} opacity="0.9" />
          <g stroke={pal.line} strokeWidth="0.5" opacity="0.6"><line x1="22" y1="30" x2="62" y2="34" /><line x1="62" y1="34" x2="90" y2="24" /><line x1="62" y1="34" x2="74" y2="52" /></g>
        </g>
      )}
    </svg>
  );
  if (!watermark) return svg;
  return <div className={cn("relative h-full w-full", className)}>{svg}<BrandWatermark dark size={56} className="opacity-[0.16]" /></div>;
}

/* ───────────── Card face ───────────── */

export function CardFace({ card, reversed = false, face = "classic", className, eager }: { card: TarotCard; reversed?: boolean; face?: FaceId; className?: string; eager?: boolean }) {
  const { watermark } = useContext(ChartEnv);
  if (face === "minimal") {
    const glyph = card.arcana === "Major" ? "✧" : { Wands: "✦", Cups: "◡", Swords: "†", Pentacles: "✪" }[card.suit!];
    return (
      <div className={cn("tarot-face relative flex aspect-[120/200] w-full flex-col items-center justify-between rounded-[7%/4.2%] border-2 border-gold bg-[linear-gradient(170deg,hsl(var(--cream)),hsl(42_60%_88%))] p-[8%] text-center shadow-md", className)}>
        <span className="font-display text-[0.8em] text-plum/70">{card.arcana === "Major" ? ROMAN[card.number] : card.suit}</span>
        <span className={cn("font-display text-[2.6em] leading-none text-magenta", reversed && "rotate-180")} aria-hidden>{glyph}</span>
        <span className="font-display text-[0.95em] font-semibold leading-tight text-plum">{card.name}</span>
        {watermark && <BrandWatermark size={62} />}
      </div>
    );
  }
  return (
    <div className={cn("relative aspect-[120/200] w-full overflow-hidden rounded-[7%/4.2%] border border-gold/60 bg-[#efe3c4] shadow-md", className)}>
      <img src={card.image} alt={`${card.name}${reversed ? " (reversed)" : ""}`} loading={eager ? "eager" : "lazy"} decoding="async"
        className={cn("h-full w-full object-cover", reversed && "rotate-180")} />
      {watermark && <BrandWatermark size={62} />}
    </div>
  );
}

/* ───────────── Sub navigation ───────────── */

const SUBNAV: [string, string, boolean?][] = [["Readings", "/tarot", true], ["Card of the Day", "/tarot/read/daily"], ["Card meanings", "/tarot/cards"], ["Learn tarot", "/tarot/learn"], ["Quiz", "/tarot/quiz"]];

export function TarotNav() {
  return (
    <nav aria-label="Tarot sections" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {SUBNAV.map(([label, to, end]) => (
        <NavLink key={to} to={to} end={end}
          className={({ isActive }) => cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
            isActive ? "border-cosmic bg-cosmic text-cream" : "border-gold/50 bg-cream/70 text-plum hover:border-plum")}>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

/* ───────────── Tips carousel ───────────── */

export function TipsCarousel() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % TIPS.length), 9000);
    return () => window.clearInterval(t);
  }, [paused]);
  const tip = TIPS[i];
  const go = (d: number) => { setPaused(true); setI((x) => (x + d + TIPS.length) % TIPS.length); };
  return (
    <section aria-roledescription="carousel" aria-label="Reading tips" className="card-cream relative overflow-hidden p-6" onMouseEnter={() => setPaused(true)} onFocus={() => setPaused(true)}>
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">Tip {i + 1} of {TIPS.length}</p>
        <div className="flex gap-1">
          <button onClick={() => go(-1)} aria-label="Previous tip" className="rounded-full border border-gold/50 p-1.5 text-plum hover:border-plum"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => go(1)} aria-label="Next tip" className="rounded-full border border-gold/50 p-1.5 text-plum hover:border-plum"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
      <div key={i} className="rise-in" aria-live="polite">
        <h3 className="mt-2 font-display text-2xl font-semibold text-plum">{tip.title}</h3>
        {tip.body.map((b) => <p key={b} className="mt-2 text-plum/80">{b}</p>)}
      </div>
      <div className="mt-4 flex gap-1.5" aria-hidden>
        {TIPS.map((_, j) => <span key={j} className={cn("h-1.5 rounded-full transition-all", j === i ? "w-6 bg-saffron" : "w-1.5 bg-gold/40")} />)}
      </div>
    </section>
  );
}

export function ArtCredit({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs text-plum/65", className)}>
      Card art: Rider–Waite–Smith deck, 1909 “Roses &amp; Lilies” printing, illustrated by Pamela Colman Smith. Public domain, scans via Wikimedia Commons.
      All interpretations are written for Astro Prophecies. Tarot is offered for reflection, not prediction.
    </p>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", value === o.id ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum hover:border-plum")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-plum">
      <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 rounded-full transition-colors", checked ? "bg-cosmic" : "bg-plum/25")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-cream shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </button>
      {children}
    </label>
  );
}
