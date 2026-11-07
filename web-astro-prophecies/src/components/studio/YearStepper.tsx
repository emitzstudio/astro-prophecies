import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Varshaphal year stepper for the toolbar, after the Time stepper: ◀ and ▶ move the annual chart one year
 * back or forward, and the dropdown jumps to any year from the first birthday to age 100.
 */
export function YearStepper({ year, birthYear, onYear, disabled }: { year: number; birthYear: number; onYear: (y: number) => void; disabled?: boolean }) {
  const min = birthYear + 1, max = Math.min(birthYear + 100, 2200);
  const years = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const btn = "grid h-7 w-7 place-items-center rounded-[5px] border border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)] transition-colors hover:bg-[var(--st-head)] disabled:opacity-40";
  return (
    <div role="group" aria-label="Varshaphal year" className={cn("flex shrink-0 items-center gap-1", disabled && "pointer-events-none opacity-50")}>
      <button type="button" aria-label="Previous year" title="Previous year (Varsha)" className={btn} disabled={year <= min} onClick={() => onYear(year - 1)}><ChevronLeft className="h-4 w-4" /></button>
      <select aria-label="Choose the Varsha year" value={year} onChange={(e) => onYear(Number(e.target.value))}
        className="h-7 min-w-[8.5rem] rounded-[5px] border border-[var(--st-line)] bg-[var(--st-pane)] px-1.5 text-[12px] font-semibold text-[var(--st-ink)]">
        {years.map((y) => <option key={y} value={y}>{y} · age {y - birthYear}</option>)}
      </select>
      <button type="button" aria-label="Next year" title="Next year (Varsha)" className={btn} disabled={year >= max} onClick={() => onYear(year + 1)}><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}
