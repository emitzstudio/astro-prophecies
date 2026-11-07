import { LayoutGrid } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CHART_STYLES, type ChartStyle } from "./ChartView";
import { cn } from "@/lib/utils";

interface Props {
  value: ChartStyle;
  onChange: (s: ChartStyle) => void;
  styles?: ChartStyle[];
  /** "dark" sits on the bottle-green bands, "light" on cream. */
  tone?: "dark" | "light";
  className?: string;
}

/** The one chart-style picker used across the site (North / South / East / West / Wheel). */
export function ChartStyleSelect({ value, onChange, styles, tone = "dark", className }: Props) {
  const list = CHART_STYLES.filter((s) => !styles || styles.includes(s.id));
  return (
    <Select value={value} onValueChange={(v) => onChange(v as ChartStyle)}>
      <SelectTrigger
        aria-label="Chart style"
        className={cn(
          "h-10 w-auto min-w-[188px] gap-2 rounded-lg text-[15px] font-medium focus:ring-offset-0",
          tone === "dark"
            ? "border-gold/45 bg-cosmic-deep/60 text-cream focus:ring-gold/60 [&>svg]:text-gold [&>svg]:opacity-100"
            : "border-border bg-white text-plum focus:ring-saffron/50 [&>svg]:text-saffron-deep [&>svg]:opacity-100",
          className,
        )}
      >
        <span className="flex items-center gap-2">
          <LayoutGrid className={cn("h-4 w-4 shrink-0", tone === "dark" ? "text-gold" : "text-saffron-deep")} aria-hidden />
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent className="border-gold/40 bg-cream">
        {list.map((s) => (
          <SelectItem key={s.id} value={s.id} className="text-[15px] text-plum focus:bg-saffron/15 focus:text-plum">{s.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
