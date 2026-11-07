import { useState } from "react";
import { FolderOpen } from "lucide-react";
import { useSavedCharts } from "@/lib/storage";
import type { BirthInput } from "@/lib/astro/time";
import { cn } from "@/lib/utils";

/** "Use a saved chart" dropdown for forms that only need some birth details (e.g. name and date). Hidden when nothing is saved. */
export function SavedChartSelect({ onPick, id = "saved-chart", className, label = "Use a saved chart", selectClass }: { onPick: (b: BirthInput) => void; id?: string; className?: string; label?: string; selectClass?: string }) {
  const { charts } = useSavedCharts();
  const [v, setV] = useState("");
  if (!charts.length) return null;
  return (
    <label htmlFor={id} className={cn("block text-sm font-semibold", className)}>
      <span className="mb-1 flex items-center gap-1.5"><FolderOpen className="h-4 w-4 opacity-80" aria-hidden /> {label}</span>
      <select id={id} value={v} className={cn("field mt-0", selectClass)}
        onChange={(e) => { setV(e.target.value); const c = charts.find((x) => x.id === e.target.value); if (c) onPick(c.input); }}>
        <option value="">{charts.length} saved {charts.length === 1 ? "chart" : "charts"}…</option>
        {charts.map((c) => <option key={c.id} value={c.id}>{c.input.name || "Unnamed"} · {c.input.date}</option>)}
      </select>
    </label>
  );
}
