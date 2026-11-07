import type { ReactNode } from "react";
import type { ChartData } from "@/lib/astro/engine";
import { planet } from "@/lib/astro/engine";
import { signOf } from "@/lib/astro/constants";
import { ChartView, type ChartStyle } from "./ChartView";
import { chartFor, vedicBodies } from "@/components/kundli/Sections";
import { cn } from "@/lib/utils";

function Frame({ label, sub, children, className }: { label: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <figure className={cn("relative min-w-0 aspect-square rounded-2xl border border-gold/35 bg-cosmic-deep/45 p-2.5 shadow-[inset_0_1px_0_hsl(42_70%_74%/0.12)] sm:p-3", className)}>
      <figcaption className="absolute -top-3 left-3 z-10 flex items-center gap-1.5 rounded-full border border-gold/50 bg-cosmic-deep px-2.5 py-0.5 text-[12px] font-semibold tracking-wide text-gold-soft shadow">
        {label}{sub && <span className="font-normal text-cream/60">{sub}</span>}
      </figcaption>
      {children}
    </figure>
  );
}

/**
 * D1 large on the left, D1-Chalit and D9 stacked on the right. A 3x2 grid keeps
 * the three squares exactly aligned: D1 spans two columns and both rows.
 */
export function ChartTrio({ c, style, footer, ask }: { c: ChartData; style: ChartStyle; footer?: ReactNode; /** Enable Ask-the-AI on the charts. */ ask?: boolean }) {
  const ascSign = c.timeKnown ? signOf(c.ascendant) : planet(c, "Mo").sign;
  const first = c.timeKnown ? "Lagna" : "Chandra Lagna";
  const chalit = chartFor(c, "Chalit");
  const d9 = chartFor(c, "D9");
  return (
    <div>
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-4 gap-y-6 sm:grid-cols-[repeat(3,minmax(0,1fr))] sm:grid-rows-2 sm:gap-5">
        <Frame label="D1 · Rasi" sub={c.timeKnown ? undefined : "Chandra Lagna"} className="col-span-2 sm:row-span-2">
          <ChartView style={style} bodies={vedicBodies(c)} ascSign={ascSign} ascLon={c.timeKnown ? c.ascendant : null} cusps={c.timeKnown ? c.cusps : null} dark firstLabel={first} ask={ask ? "D1" : undefined} className="h-full w-full" />
        </Frame>
        <Frame label="D1-Chalit" sub="Bhava">
          {chalit.available
            ? <ChartView compact style={style} bodies={chalit.bodies} ascSign={chalit.ascSign} ascLon={null} dark firstLabel={first} centerTitle="Chalit" ask={ask ? "Chalit" : undefined} className="h-full w-full" />
            : <p className="flex h-full items-center justify-center px-3 text-center text-sm text-cream/75">Bhava Chalit needs a known birth time.</p>}
        </Frame>
        <Frame label="D9 · Navamsa">
          <ChartView compact style={style} bodies={d9.bodies} ascSign={d9.ascSign} ascLon={null} dark firstLabel={first} centerTitle="D9" ask={ask ? "D9" : undefined} className="h-full w-full" />
        </Frame>
      </div>
      {ask && <p className="mt-4 text-center text-[13px] text-gold-soft">Tap a sign to rotate the chart · <b className="font-semibold text-cream">double-tap a house or planet</b> (or use Ask AI) for an AI prediction</p>}
      {footer && <div className={cn("text-center text-xs text-cream/70", ask ? "mt-1" : "mt-4")}>{footer}</div>}
    </div>
  );
}
