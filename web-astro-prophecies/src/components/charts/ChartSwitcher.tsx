import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftRight, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FAMOUS } from "@/data/famous";
import { NATIONS } from "@/data/nations";
import { PARTIES } from "@/data/parties";
import { cn } from "@/lib/utils";

interface Item { to: string; name: string; sub: string; group: "Famous people" | "Countries" | "Indian states" | "Political parties" }

/** One-tap jump to any chart in Important Charts, keeping the tab you are on. */
export function ChartSwitcher({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const { search } = useLocation();
  const items = useMemo<Item[]>(() => {
    const seen = new Set<string>();
    const out: Item[] = FAMOUS.map((f) => ({ to: `/famous/${f.slug}`, name: f.name, sub: f.role, group: "Famous people" as const }));
    for (const n of [...NATIONS, ...PARTIES]) {
      const party = n.kind === "Political party";
      const to = party ? `/parties/${n.slug}` : `/nations/${n.slug}`;
      if (seen.has(to)) continue;
      seen.add(to);
      out.push({ to, name: n.name, sub: n.event, group: party ? "Political parties" : n.kind === "Country" ? "Countries" : "Indian states" });
    }
    return out;
  }, []);
  const needle = q.trim().toLowerCase();
  const list = items.filter((i) => !needle || `${i.name} ${i.sub}`.toLowerCase().includes(needle));
  const groups = (["Famous people", "Countries", "Indian states", "Political parties"] as const).map((g) => ({ g, rows: list.filter((i) => i.group === g) })).filter((x) => x.rows.length);
  const go = (to: string) => { setOpen(false); setQ(""); nav(`${to}${search}`); window.scrollTo({ top: 0 }); };
  return (
    <>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger className="inline-flex items-center gap-2 rounded-lg border border-gold/40 bg-cosmic-deep/60 px-3 py-2 text-sm text-cream hover:border-gold focus:border-gold focus:outline-none">
            <ArrowLeftRight className="h-4 w-4" aria-hidden /> Switch chart
          </PopoverTrigger>
          <PopoverContent align="end" side="bottom" collisionPadding={12} avoidCollisions className="flex max-h-[min(30rem,var(--radix-popover-content-available-height))] w-[22rem] max-w-[92vw] flex-col border-plum/15 bg-cream p-2 text-plum">
            <div className="relative mb-2 shrink-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
              <input autoFocus aria-label="Search all charts" className="field pl-9" placeholder="Search name, party, country or state" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="min-h-0 flex-1 overflow-auto pr-1">
              {groups.map(({ g, rows }) => (
                <div key={g} className="mb-2">
                  <p className="eyebrow sticky top-0 bg-cream py-1 text-magenta">{g}</p>
                  <ul>
                    {rows.map((i) => (
                      <li key={i.to}>
                        <button type="button" onClick={() => go(i.to)} className={cn("block w-full rounded-md px-2 py-1.5 text-left hover:bg-plum/5", i.to.endsWith(`/${current}`) && "bg-saffron/10")}>
                          <span className="block text-sm font-semibold leading-tight">{i.name}</span>
                          <span className="block truncate text-xs text-plum/60">{i.sub}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {groups.length === 0 && <p className="px-2 py-3 text-sm text-plum/70">No chart matches.</p>}
            </div>
          </PopoverContent>
        </Popover>
    </>
  );
}
