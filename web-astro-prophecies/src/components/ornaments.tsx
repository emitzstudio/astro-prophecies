import { SIGN_GLYPHS } from "@/lib/astro/constants";
import { cn } from "@/lib/utils";

/** Four-pointed gold star used as a decorative ornament. */
export function Sparkle({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" width={size} height={size} className={cn("text-gold", className)}>
      <path d="M20 0 L22.6 17.4 L40 20 L22.6 22.6 L20 40 L17.4 22.6 L0 20 L17.4 17.4 Z" fill="currentColor" />
      <path d="M20 8 L21 19 L32 20 L21 21 L20 32 L19 21 L8 20 L19 19 Z" fill="hsl(var(--cream))" opacity="0.35" />
    </svg>
  );
}

/** Thin gold zodiac ring line-art. */
export function ZodiacRing({ className, stroke = "hsl(var(--gold))", opacity = 1 }: { className?: string; stroke?: string; opacity?: number }) {
  const r1 = 190, r2 = 150, r3 = 140;
  return (
    <svg aria-hidden viewBox="-200 -200 400 400" className={className} style={{ opacity }}>
      <circle r={r1} fill="none" stroke={stroke} strokeWidth="1.2" />
      <circle r={r1 - 6} fill="none" stroke={stroke} strokeWidth="0.5" />
      <circle r={r2} fill="none" stroke={stroke} strokeWidth="1" />
      <circle r={r3} fill="none" stroke={stroke} strokeWidth="0.4" strokeDasharray="2 4" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const g = ((i * 30 + 15) * Math.PI) / 180;
        return (
          <g key={i}>
            <line x1={Math.cos(a) * r2} y1={Math.sin(a) * r2} x2={Math.cos(a) * (r1 - 6)} y2={Math.sin(a) * (r1 - 6)} stroke={stroke} strokeWidth="0.8" />
            <text x={Math.cos(g) * 168} y={Math.sin(g) * 168} fill={stroke} fontSize="18" textAnchor="middle" dominantBaseline="central" fontFamily="serif">
              {SIGN_GLYPHS[i]}{"\uFE0E"}
            </text>
          </g>
        );
      })}
      {Array.from({ length: 72 }, (_, i) => {
        const a = (i * 5 * Math.PI) / 180;
        return <line key={i} x1={Math.cos(a) * (r1 - 6)} y1={Math.sin(a) * (r1 - 6)} x2={Math.cos(a) * (r1 - 11)} y2={Math.sin(a) * (r1 - 11)} stroke={stroke} strokeWidth="0.5" />;
      })}
    </svg>
  );
}

/** A small stacked uppercase ornament block, e.g. "Sidereal · Tropical · Lunar". Purely descriptive, never a quote. */
export function SideOrnament({ lines, className, light }: { lines: string[]; className?: string; light?: boolean }) {
  return (
    <div aria-hidden className={cn("hidden xl:flex flex-col items-center gap-3 text-center", className)}>
      <div className={cn("eyebrow leading-6", light ? "text-gold-soft" : "text-gold")}>
        {lines.map((l) => <div key={l}>{l}</div>)}
      </div>
      <div className="h-px w-10 bg-gold/60" />
      <Sparkle size={30} className="twinkle" />
    </div>
  );
}
