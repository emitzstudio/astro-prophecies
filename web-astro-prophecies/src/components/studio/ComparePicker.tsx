import { useState } from "react";
import { Globe2, Search, Star } from "lucide-react";
import { SignInButton } from "@/components/account/AccountParts";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BirthForm } from "@/components/forms/BirthForm";
import { useSavedCharts } from "@/lib/storage";
import type { BirthInput } from "@/lib/astro/time";
import { cn } from "@/lib/utils";

/** Pick a chart for one side of the side-by-side view: a saved/famous/country chart, or fresh birth details. */
export function ComparePicker({ open, title, initial, onPick, onClose }: { open: boolean; title: string; initial: { place: string; lat: number; lon: number; tz: string }; onPick: (b: BirthInput) => void; onClose: () => void }) {
  const { charts, signedIn } = useSavedCharts();
  const [mode, setMode] = useState<"saved" | "new">("saved");
  const [q, setQ] = useState("");
  const shown = charts.filter((s) => (s.input.name || "Unnamed").toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-gold/50 bg-cream sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-plum">{title}</DialogTitle>
          <DialogDescription>Choose a saved, famous, country or state chart, or enter birth details.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-1.5" role="tablist" aria-label="Source">
          {([["saved", "Saved charts"], ["new", "New birth details"]] as const).map(([id, l]) => (
            <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", mode === id ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum hover:border-plum")}>{l}</button>
          ))}
        </div>
        {mode === "saved" ? (
          !signedIn ? <SignInButton reason="Sign in with Google to use your saved charts, or enter new birth details instead." /> : (
            <div className="space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
                <input aria-label="Search charts" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search charts by name" className="h-10 w-full rounded-md border border-gold/50 bg-white pl-8 pr-2 text-sm text-plum outline-none focus:border-plum" />
              </div>
              <ul className="max-h-80 divide-y divide-gold/30 overflow-auto rounded-lg border border-gold/40 bg-white">
                {shown.length === 0 && <li className="px-3 py-3 text-sm text-plum/70">No chart matches that name.</li>}
                {shown.map((s) => (
                  <li key={s.id}>
                    <button onClick={() => onPick(s.input)} className="block w-full px-3 py-2 text-left hover:bg-gold/10">
                      <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-plum">
                        {s.famous && <Star className="h-3.5 w-3.5 shrink-0 fill-gold text-gold" aria-label="Famous chart" />}
                        {s.nation && <Globe2 className="h-3.5 w-3.5 shrink-0 text-gold" aria-label="Country or state chart" />}
                        {s.input.name || "Unnamed"}
                      </span>
                      <span className="block truncate text-xs text-plum/60">{s.input.date} {s.input.timeUnknown ? "" : s.input.time} · {s.input.place}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        ) : (
          <BirthForm idPrefix="cmp-new" compact hideSaved initial={initial} submitLabel="Use these details" onSubmit={onPick} />
        )}
      </DialogContent>
    </Dialog>
  );
}
