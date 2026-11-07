import { cn } from "@/lib/utils";

/**
 * Faint Astro Prophecies emblem laid over a chart or chart-like visual (tarot card, Vastu wheel,
 * Lo Shu grid, BaZi pillars…). The parent must be `relative`; the emblem is centred and sized
 * as a share of the parent's width so it scales with every chart.
 */
export function BrandWatermark({ size = 58, dark, className }: { size?: number; dark?: boolean; className?: string }) {
  return (
    <img src="/brand/core-256.webp" alt="" aria-hidden draggable={false} loading="lazy" decoding="async"
      style={{ width: `${size}%`, height: `${size}%` }}
      className={cn("pointer-events-none absolute left-1/2 top-1/2 z-[1] -translate-x-1/2 -translate-y-1/2 select-none object-contain print:hidden",
        dark ? "opacity-[0.09] mix-blend-screen" : "opacity-[0.07] mix-blend-multiply grayscale-[35%]", className)} />
  );
}
