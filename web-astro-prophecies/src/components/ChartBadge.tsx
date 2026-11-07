import { Globe2 } from "lucide-react";
import type { Nation } from "@/data/nations";
import { PARTY_SHORT, PARTY_LOGOS } from "@/data/parties";
import { STATE_MAPS } from "@/data/state-maps";
import { cn } from "@/lib/utils";

export const ISO: Record<string, string> = {
  india: "in", "india-republic": "in", usa: "us", pakistan: "pk", bangladesh: "bd", "sri-lanka": "lk", nepal: "np", singapore: "sg", china: "cn",
  israel: "il", uae: "ae", australia: "au", canada: "ca", uk: "gb", germany: "de", russia: "ru", brazil: "br", "south-africa": "za", ghana: "gh", nigeria: "ng", kenya: "ke",
};
export function Flag({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const c = ISO[slug];
  if (!c) return null;
  return <img src={`https://flagcdn.com/w160/${c}.png`} alt={`Flag of ${name}`} loading="lazy" className={cn("rounded-sm object-cover shadow-sm ring-1 ring-plum/15", className)} />;
}
export function StateMap({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const m = STATE_MAPS[slug];
  if (!m) return null;
  return (
    <svg viewBox={`-3 -3 ${m.w + 6} ${m.h + 6}`} role="img" aria-label={`Map of ${name}`} className={className}>
      <path d={m.d} fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}
export function Badge({ n, className }: { n: Nation; className?: string }) {
  if (n.kind === "Political party" && PARTY_LOGOS.has(n.slug)) return <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-white p-1.5 shadow-sm ring-1 ring-plum/15", className)}><img src={`/parties/${n.slug}.png`} alt={`${n.name} logo`} loading="lazy" className="h-full w-full object-contain" /></span>;
  if (n.kind === "Political party") return <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-plum px-1 text-center font-display font-bold leading-none text-gold-soft", className)}>{PARTY_SHORT[n.slug]}</span>;
  if (STATE_MAPS[n.slug]) return <StateMap slug={n.slug} name={n.name} className={cn("text-plum", className)} />;
  if (ISO[n.slug]) return <Flag slug={n.slug} name={n.name} className={className} />;
  return <Globe2 className={cn("text-plum", className)} aria-hidden />;
}
