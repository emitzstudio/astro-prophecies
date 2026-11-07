// Hand-drawn SVG art for the Puja & Homam world: symbols only, no depicted deities.
import { useId, type ReactNode } from "react";
import type { ArtSymbol, Tone } from "@/data/puja";
import { cn } from "@/lib/utils";

const useUid = () => useId().replace(/:/g, "");

export const TONES: Record<Tone, { a: string; b: string; ink: string; label: string }> = {
  ember: { a: "#6A220A", b: "#1E0804", ink: "#F6CF6A", label: "Ember" },
  sindoor: { a: "#B0301C", b: "#3E0B06", ink: "#FFE1A6", label: "Sindoor" },
  turmeric: { a: "#D69214", b: "#5A2E04", ink: "#FFF4DA", label: "Turmeric" },
  tulsi: { a: "#4A7A34", b: "#142612", ink: "#F6E7A8", label: "Tulsi" },
  ash: { a: "#6E5E54", b: "#1C1512", ink: "#F3E3C4", label: "Vibhuti" },
  lotus: { a: "#C24A72", b: "#3E0C1E", ink: "#FFE6C8", label: "Lotus" },
};

/** Flame drawn with its base at (x, y); flickers unless motion is reduced. */
export function Flame({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="-5" rx="9" ry="11" fill="#F7B32B" opacity="0.18" className="pj-shimmer" style={{ animationDelay: `${delay}s` }} />
      <path className="pj-flame" style={{ animationDelay: `${delay}s` }} d="M0 0 C-4 -2 -4.5 -7 0 -14 C4.5 -7 4 -2 0 0 Z" fill="#F7B32B" />
      <path className="pj-flame" style={{ animationDelay: `${delay + 0.3}s` }} d="M0 -1 C-2 -2 -2.2 -5 0 -9 C2.2 -5 2 -2 0 -1 Z" fill="#FFF3C4" />
    </g>
  );
}

/** Small clay diya with a flame. */
export function DiyaMark({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-9 0 C-7 5 7 5 9 0 Z" fill="#C2541A" />
      <path d="M-9 0 H9" stroke="#F7B32B" strokeWidth="0.8" />
      <Flame x={2} y={-0.5} s={0.55} delay={delay} />
    </g>
  );
}

/* ───────── Hero: a temple on the ghats at dusk ───────── */

export function TempleScene({ className }: { className?: string }) {
  const id = useUid();
  const steps = [334, 346, 358, 370, 382, 394];
  const lamps = [
    [62, 334], [128, 346], [196, 334], [250, 358], [520, 346], [586, 334], [640, 358], [704, 346], [748, 370], [96, 382], [300, 382], [458, 370], [668, 394],
  ];
  return (
    <svg viewBox="0 0 800 520" className={className} role="img" aria-label="A temple tower on river steps at dusk, lit by oil lamps">
      <defs>
        <linearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A0805" />
          <stop offset="0.45" stopColor="#5A1A0A" />
          <stop offset="0.78" stopColor="#C2501A" />
          <stop offset="1" stopColor="#F7A43A" />
        </linearGradient>
        <radialGradient id={`sun${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFE7A8" />
          <stop offset="0.5" stopColor="#F7B32B" />
          <stop offset="1" stopColor="#F7B32B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`river${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7A2A0C" />
          <stop offset="0.35" stopColor="#3A1208" />
          <stop offset="1" stopColor="#140503" />
        </linearGradient>
        <linearGradient id={`rim${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F7B32B" stopOpacity="0" />
          <stop offset="0.5" stopColor="#F7B32B" stopOpacity="0.9" />
          <stop offset="1" stopColor="#F7B32B" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="800" height="340" fill={`url(#sky${id})`} />
      {[[70, 40], [160, 90], [250, 30], [610, 50], [700, 110], [760, 34], [520, 22], [380, 60]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 ? 1 : 1.6} fill="#FFE7C4" className="pj-shimmer" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
      <circle cx="560" cy="300" r="120" fill={`url(#sun${id})`} opacity="0.75" />
      <circle cx="560" cy="300" r="34" fill="#FFD27A" />
      {/* distant hills */}
      <path d="M0 300 C80 270 140 290 210 276 C290 260 340 292 420 284 C520 272 600 292 680 270 C740 256 780 276 800 270 V340 H0 Z" fill="#3A1208" opacity="0.7" />
      {/* temple */}
      <g fill="#1A0805">
        {/* mandapa */}
        <path d="M228 334 V286 H346 V334 Z" />
        <path d="M218 288 L287 236 L356 288 Z" />
        <path d="M254 252 L287 214 L320 252 Z" />
        <circle cx="287" cy="210" r="5" />
        {/* side towers */}
        <path d="M352 334 V250 C352 214 360 190 372 176 C384 190 392 214 392 250 V334 Z" />
        <path d="M478 334 V250 C478 214 486 190 498 176 C510 190 518 214 518 250 V334 Z" />
        {/* main shikhara */}
        <path d="M380 334 V214 C380 150 400 104 435 80 C470 104 490 150 490 214 V334 Z" />
        <ellipse cx="435" cy="76" rx="20" ry="7" />
        <ellipse cx="435" cy="68" rx="11" ry="4" />
        <path d="M430 66 C430 56 440 56 440 66 Z" />
        <rect x="433.5" y="22" width="3" height="40" />
      </g>
      <g className="pj-sway"><path d="M436.5 24 L476 34 L436.5 46 Z" fill="#E0541A" /><path d="M436.5 24 L476 34 L436.5 46 Z" fill="none" stroke="#F7B32B" strokeWidth="0.8" /></g>
      {/* courses on the shikhara and rim light */}
      {[120, 150, 180, 210, 240, 270, 300].map((y) => <path key={y} d={`M${y < 150 ? 404 : 384} ${y} H${y < 150 ? 466 : 486}`} stroke="#4A1A0A" strokeWidth="2" />)}
      <path d="M490 214 C490 150 470 104 435 80" fill="none" stroke="#F7B32B" strokeOpacity="0.7" strokeWidth="1.6" />
      <path d="M518 250 C518 214 510 190 498 176" fill="none" stroke="#F7B32B" strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M268 334 V306 C268 296 306 296 306 306 V334" fill="#F7B32B" opacity="0.55" />
      <path d="M422 334 V300 C422 288 448 288 448 300 V334" fill="#FFC861" opacity="0.7" />
      {/* bells strung across the mandapa */}
      <path d="M232 290 Q287 302 342 290" fill="none" stroke="#F6CF6A" strokeOpacity="0.6" strokeWidth="0.8" />
      {[248, 268, 287, 306, 326].map((x) => <circle key={x} cx={x} cy={295.5 - Math.abs(287 - x) * 0.08} r="2" fill="#F6CF6A" />)}
      {/* ghat steps */}
      {steps.map((y, i) => (
        <g key={y}>
          <rect x="0" y={y} width="800" height="12" fill={i % 2 ? "#3A1208" : "#46170A"} />
          <rect x="0" y={y} width="800" height="1" fill={`url(#rim${id})`} opacity="0.5" />
        </g>
      ))}
      {lamps.map(([x, y], i) => <DiyaMark key={i} x={x} y={y} s={1.05} delay={(i * 0.37) % 1.6} />)}
      {/* river with reflections */}
      <rect x="0" y="406" width="800" height="114" fill={`url(#river${id})`} />
      <g opacity="0.8">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect key={i} x={540 - i * 4} y={414 + i * 14} width={40 + i * 8} height="2.4" rx="1.2" fill="#F7B32B" className="pj-shimmer" style={{ animationDelay: `${i * 0.35}s` }} />
        ))}
        {[0, 1, 2, 3].map((i) => <rect key={`t${i}`} x={420 - i * 2} y={420 + i * 18} width={30 + i * 4} height="1.6" rx="0.8" fill="#FFC861" opacity="0.5" />)}
      </g>
      {[[150, 452], [250, 480], [660, 470], [720, 440], [90, 500]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x - 12} ${y} Q${x} ${y + 7} ${x + 12} ${y} Z`} fill="#2F5A22" />
          <DiyaMark x={x} y={y - 1} s={0.8} delay={i * 0.5} />
          <ellipse cx={x} cy={y + 12} rx="10" ry="2" fill="#F7B32B" opacity="0.25" className="pj-shimmer" />
        </g>
      ))}
    </svg>
  );
}

/* ───────── Marigold toran with mango leaves ───────── */

export function Toran({ className }: { className?: string }) {
  const id = useUid();
  const dots = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return [t * 80, 4 + Math.sin(Math.PI * t) * 14];
  });
  return (
    <svg className={cn("block h-8 w-full", className)} aria-hidden preserveAspectRatio="none">
      <defs>
        <pattern id={`tor${id}`} width="80" height="32" patternUnits="userSpaceOnUse">
          <path d="M0 4 Q40 34 80 4" fill="none" stroke="#7A2A0C" strokeWidth="1" />
          {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 3.6 : 4.2} fill={i % 3 === 1 ? "#E0541A" : "#F7B32B"} stroke="#B8620C" strokeWidth="0.6" />)}
          <path d="M40 18 C34 22 35 30 40 32 C45 30 46 22 40 18 Z" fill="#3F7A2C" />
          <path d="M40 19 V31" stroke="#9FCB6B" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="100%" height="32" fill={`url(#tor${id})`} />
    </svg>
  );
}

/* ───────── Symbols (drawn in a 40×40 box) ───────── */

function Glyph({ symbol, ink }: { symbol: ArtSymbol; ink: string }) {
  const st = { fill: "none", stroke: ink, strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const g: Record<ArtSymbol, ReactNode> = {
    om: <text x="20" y="31" textAnchor="middle" fontSize="30" fill={ink} className="pj-deva">ॐ</text>,
    trishul: (
      <g {...st}>
        <path d="M20 38 V7" />
        <path d="M20 4 L17.5 9 H22.5 Z" fill={ink} />
        <path d="M11 9 C11 19 14 22 20 22 C26 22 29 19 29 9" />
        <path d="M11 9 L9.5 12 M11 9 L12.8 11.6 M29 9 L30.5 12 M29 9 L27.2 11.6" />
        <path d="M16.5 27 C16.5 25 23.5 25 23.5 27 L21 29.5 L23.5 32 C23.5 34 16.5 34 16.5 32 L19 29.5 Z" fill={ink} fillOpacity="0.25" />
        <path d="M13 17 H27" strokeWidth="2.6" strokeOpacity="0.5" />
      </g>
    ),
    lotus: (
      <g {...st}>
        <path d="M20 31 C14 25 14 15 20 7 C26 15 26 25 20 31 Z" fill={ink} fillOpacity="0.2" />
        <path d="M20 31 C12 29 8 21 9 14 C15 16 19 22 20 31 Z" />
        <path d="M20 31 C28 29 32 21 31 14 C25 16 21 22 20 31 Z" />
        <path d="M20 31 C12 32 5 28 3 23 C9 22 15 25 20 31 Z" />
        <path d="M20 31 C28 32 35 28 37 23 C31 22 25 25 20 31 Z" />
        <path d="M8 35 Q20 31 32 35" />
      </g>
    ),
    kalash: (
      <g {...st}>
        <circle cx="20" cy="9" r="4.5" fill={ink} fillOpacity="0.25" />
        <path d="M15.5 13 C11 11 8 12 6 15 M24.5 13 C29 11 32 12 34 15 M17 13 C15 15 12 16 10 16 M23 13 C25 15 28 16 30 16" />
        <path d="M14 15 H26 L24 18 C31 20 33 25 31 30 C29 35 11 35 9 30 C7 25 9 20 16 18 Z" fill={ink} fillOpacity="0.15" />
        <path d="M10 25 H30" />
        <path d="M17 25 L20 29 L23 25" />
        <path d="M14 35 H26" />
      </g>
    ),
    flame: (
      <g {...st}>
        <path d="M20 26 C13 23 13 15 20 5 C22 11 27 13 27 19 C27 23 24 26 20 26 Z" fill={ink} fillOpacity="0.25" />
        <path d="M20 26 C17 24 17 20 20 15 C23 20 23 24 20 26 Z" />
        <path d="M7 27 H33 L30 31 H10 Z" fill={ink} fillOpacity="0.2" />
        <path d="M10 31 H30 L27.5 35 H12.5 Z" />
      </g>
    ),
    navagraha: (
      <g {...st}>
        {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => (
          <circle key={`${r}${c}`} cx={9 + c * 11} cy={9 + r * 11} r={r === 1 && c === 1 ? 4.6 : 3} fill={r === 1 && c === 1 ? ink : "none"} fillOpacity={r === 1 && c === 1 ? 0.5 : 0} />
        )))}
        <rect x="3" y="3" width="34" height="34" rx="2" strokeOpacity="0.5" />
      </g>
    ),
    gada: (
      <g {...st}>
        <path d="M14 35 L22 21" strokeWidth="2.6" />
        <ellipse cx="26" cy="14" rx="8" ry="9.5" transform="rotate(30 26 14)" fill={ink} fillOpacity="0.22" />
        <path d="M19.5 10 L32 18 M21 6.8 L30.5 22" strokeOpacity="0.6" />
        <circle cx="30.5" cy="6" r="1.6" fill={ink} />
        <path d="M12 38 L14 35" strokeWidth="3" />
      </g>
    ),
    sun: (
      <g {...st}>
        <circle cx="20" cy="20" r="7.5" fill={ink} fillOpacity="0.3" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6, r1 = 11, r2 = i % 2 ? 15 : 17.5;
          return <path key={i} d={`M${20 + Math.cos(a) * r1} ${20 + Math.sin(a) * r1} L${20 + Math.cos(a) * r2} ${20 + Math.sin(a) * r2}`} />;
        })}
      </g>
    ),
    chakra: (
      <g {...st}>
        <circle cx="20" cy="20" r="13" />
        <circle cx="20" cy="20" r="3.5" fill={ink} fillOpacity="0.4" />
        {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <path key={i} d={`M${20 + Math.cos(a) * 3.5} ${20 + Math.sin(a) * 3.5} L${20 + Math.cos(a) * 13} ${20 + Math.sin(a) * 13}`} />; })}
        {Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return <path key={`t${i}`} d={`M${20 + Math.cos(a) * 13} ${20 + Math.sin(a) * 13} L${20 + Math.cos(a + 0.12) * 17} ${20 + Math.sin(a + 0.12) * 17}`} />; })}
      </g>
    ),
    flute: (
      <g {...st}>
        <path d="M5 33 L31 9" strokeWidth="3.2" />
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={11 + i * 3.7} cy={27.5 - i * 3.4} r="0.7" fill={ink} />)}
        <path d="M31 9 C33 4 38 4 37 9 C36.5 13 32 13 31 9 Z" fill={ink} fillOpacity="0.25" />
        <circle cx="34" cy="8.6" r="1.6" fill={ink} />
        <path d="M27 13 C30 16 30 20 26 22" strokeOpacity="0.7" />
      </g>
    ),
    crescent: (
      <g {...st}>
        <path d="M27 7 A14 14 0 1 0 31 30 A11 11 0 1 1 27 7 Z" fill={ink} fillOpacity="0.3" />
        <path d="M31 12 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1 Z" fill={ink} />
      </g>
    ),
    modak: (
      <g {...st}>
        <path d="M20 5 C21 9 31 18 31 26 C31 32 26 35 20 35 C14 35 9 32 9 26 C9 18 19 9 20 5 Z" fill={ink} fillOpacity="0.22" />
        <path d="M20 8 C18 16 15 24 15 34 M20 8 C22 16 25 24 25 34 M20 8 V35 M20 8 C14 16 11 22 10 30 M20 8 C26 16 29 22 30 30" strokeOpacity="0.7" strokeWidth="1.1" />
      </g>
    ),
    yantra: (
      <g {...st}>
        <path d="M3 3 H15 V6 H25 V3 H37 V15 H34 V25 H37 V37 H25 V34 H15 V37 H3 V25 H6 V15 H3 Z" strokeWidth="1.2" />
        <circle cx="20" cy="20" r="12" />
        <path d="M20 10 L29 26 H11 Z" fill={ink} fillOpacity="0.18" />
        <path d="M20 30 L11 14 H29 Z" />
        <circle cx="20" cy="20" r="1.4" fill={ink} />
      </g>
    ),
    serpent: (
      <g {...st}>
        <path d="M20 6 C12 6 10 14 13 19 L16 24 C17 26 23 26 24 24 L27 19 C30 14 28 6 20 6 Z" fill={ink} fillOpacity="0.22" />
        <circle cx="17.5" cy="13" r="0.9" fill={ink} /><circle cx="22.5" cy="13" r="0.9" fill={ink} />
        <path d="M18 18 Q20 20 22 18" />
        <path d="M20 25 V28 C20 31 8 30 8 34 C8 37 32 37 32 33 C32 30 22 31 22 34" />
      </g>
    ),
    crow: (
      <g {...st}>
        <path d="M6 22 C10 14 18 12 24 14 L30 10 L29 15 C33 18 34 22 31 25 L22 27 L12 30 L14 26 Z" fill={ink} fillOpacity="0.3" />
        <circle cx="27" cy="15" r="0.9" fill={ink} />
        <path d="M30 10 L36 11 L30.5 13" />
        <path d="M18 27 V33 M22 27 V33 M16 33 H20 M20 33 H24" />
        <path d="M12 21 C16 19 20 20 23 23" strokeOpacity="0.6" />
      </g>
    ),
    damaru: (
      <g {...st}>
        <path d="M9 6 H31 L22 20 L31 34 H9 L18 20 Z" fill={ink} fillOpacity="0.2" />
        <path d="M9 6 H31 M9 34 H31" strokeWidth="2.4" />
        <path d="M18 20 H22" strokeWidth="2.4" />
        <path d="M18 20 C12 22 8 26 6 30 M22 20 C28 18 32 14 34 10" />
        <circle cx="6" cy="31" r="1.6" fill={ink} /><circle cx="34" cy="9" r="1.6" fill={ink} />
      </g>
    ),
    book: (
      <g {...st}>
        <path d="M20 12 C14 9 8 9 4 11 V32 C8 30 14 30 20 33 C26 30 32 30 36 32 V11 C32 9 26 9 20 12 Z" fill={ink} fillOpacity="0.15" />
        <path d="M20 12 V33" />
        <path d="M8 16 H16 M8 20 H16 M8 24 H14 M24 16 H32 M24 20 H32 M24 24 H30" strokeOpacity="0.6" strokeWidth="1.1" />
        <path d="M20 5 l0.8 2 2 0.8 -2 0.8 -0.8 2 -0.8 -2 -2 -0.8 2 -0.8 Z" fill={ink} />
      </g>
    ),
    diya: (
      <g {...st}>
        <path d="M20 22 C15 20 15 13 20 4 C25 13 25 20 20 22 Z" fill={ink} fillOpacity="0.3" />
        <path d="M6 24 C9 33 31 33 34 24 Z" fill={ink} fillOpacity="0.2" />
        <path d="M6 24 H34" />
        <path d="M14 34 H26" />
      </g>
    ),
  };
  return <>{g[symbol]}</>;
}

/** Card art: a toned panel with a faint mandala, rays and the deity's symbol in gold. */
export function RitualArt({ symbol, tone, className, glyphOnly }: { symbol: ArtSymbol; tone: Tone; className?: string; glyphOnly?: boolean }) {
  const id = useUid();
  const t = TONES[tone];
  if (glyphOnly) return <svg viewBox="0 0 40 40" className={className} aria-hidden><Glyph symbol={symbol} ink="currentColor" /></svg>;
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <radialGradient id={`bg${id}`} cx="0.5" cy="0.55" r="0.75">
          <stop offset="0" stopColor={t.a} />
          <stop offset="1" stopColor={t.b} />
        </radialGradient>
        <radialGradient id={`glow${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={t.ink} stopOpacity="0.35" />
          <stop offset="1" stopColor={t.ink} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="160" height="100" fill={`url(#bg${id})`} />
      <g stroke={t.ink} fill="none" opacity="0.16">
        {Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; return <path key={i} d={`M${80 + Math.cos(a) * 30} ${50 + Math.sin(a) * 30} L${80 + Math.cos(a) * 120} ${50 + Math.sin(a) * 120}`} strokeWidth="0.6" />; })}
        <circle cx="80" cy="50" r="30" />
        <circle cx="80" cy="50" r="38" strokeDasharray="1.5 3" />
        {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <ellipse key={`p${i}`} cx={80 + Math.cos(a) * 34} cy={50 + Math.sin(a) * 34} rx="4" ry="2" transform={`rotate(${(i * 30)} ${80 + Math.cos(a) * 34} ${50 + Math.sin(a) * 34})`} />; })}
      </g>
      <circle cx="80" cy="50" r="30" fill={`url(#glow${id})`} />
      <g transform="translate(58 28) scale(1.1)"><Glyph symbol={symbol} ink={t.ink} /></g>
      <path d="M0 92 Q80 82 160 92 V100 H0 Z" fill="#000" opacity="0.18" />
    </svg>
  );
}

/** Stepped havan kund with a living fire and drifting smoke. */
export function HavanKund({ className }: { className?: string }) {
  const id = useUid();
  return (
    <svg viewBox="0 0 240 220" className={className} role="img" aria-label="A fire offering burning in a stepped havan kund">
      <defs>
        <radialGradient id={`fire${id}`} cx="0.5" cy="0.8" r="0.6">
          <stop offset="0" stopColor="#FFE7A8" />
          <stop offset="0.4" stopColor="#F7B32B" />
          <stop offset="1" stopColor="#E0541A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="120" cy="120" r="100" fill={`url(#fire${id})`} opacity="0.35" className="pj-shimmer" />
      {[0, 1, 2].map((i) => <circle key={i} cx={112 + i * 8} cy="70" r={10 + i * 3} fill="#FFF1DC" opacity="0.18" className="pj-smoke" style={{ animationDelay: `${i * 2}s` }} />)}
      <g>
        <path className="pj-flame" d="M120 150 C92 140 92 104 120 52 C130 84 150 96 148 124 C147 140 136 150 120 150 Z" fill="#E0541A" />
        <path className="pj-flame" style={{ animationDelay: ".4s" }} d="M120 150 C100 142 100 116 118 80 C126 104 140 112 138 130 C137 142 130 150 120 150 Z" fill="#F7B32B" />
        <path className="pj-flame" style={{ animationDelay: ".8s" }} d="M120 150 C110 145 110 130 120 110 C128 128 132 134 130 142 C128 148 124 150 120 150 Z" fill="#FFF3C4" />
        <path className="pj-flame" style={{ animationDelay: ".2s" }} d="M96 152 C84 146 86 130 96 116 C100 130 108 136 106 146 Z" fill="#F7B32B" opacity="0.9" />
        <path className="pj-flame" style={{ animationDelay: "1s" }} d="M146 152 C158 146 156 130 146 116 C142 130 134 136 136 146 Z" fill="#F7B32B" opacity="0.9" />
      </g>
      <path d="M58 150 H182 L174 166 H66 Z" fill="#B8620C" />
      <path d="M66 166 H174 L166 182 H74 Z" fill="#8A3A0A" />
      <path d="M74 182 H166 L158 198 H82 Z" fill="#5A1D0A" />
      <path d="M58 150 H182" stroke="#F6CF6A" strokeWidth="1.5" />
      {[78, 100, 140, 162].map((x) => <path key={x} d={`M${x} 158 l4 -4 l4 4 l-4 4 Z`} fill="#F6CF6A" opacity="0.7" />)}
      <path d="M40 205 H200" stroke="#F6CF6A" strokeOpacity="0.3" />
    </svg>
  );
}

/** Thin mandala ornament used to frame section heads. */
export function Rosette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1">
        {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="20" cy="11" rx="3.5" ry="8" transform={`rotate(${i * 45} 20 20)`} />)}
        <circle cx="20" cy="20" r="3" fill="currentColor" />
      </g>
    </svg>
  );
}
