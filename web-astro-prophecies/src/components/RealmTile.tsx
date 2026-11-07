import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Realm } from "@/data/realms";
import { RealmIcon } from "./RealmIcon";
import { cn } from "@/lib/utils";

const TONE: Record<Realm["tone"], string> = {
  purple: "bg-[linear-gradient(160deg,hsl(163_78%_10%),hsl(162_68%_18%)_70%,hsl(150_45%_22%))] text-cream",
  saffron: "bg-[linear-gradient(135deg,hsl(22_88%_44%),hsl(18_85%_38%))] text-white",
  magenta: "bg-[linear-gradient(135deg,hsl(350_64%_28%),hsl(350_64%_20%))] text-white",
};

export function RealmTile({ realm, tagline }: { realm: Realm; tagline?: string }) {
  return (
    <Link
      to={realm.path}
      className={cn(
        "group relative flex items-center gap-4 overflow-hidden rounded-[14px] px-5 py-5 shadow-[0_14px_30px_-18px_hsl(350_64%_15%/0.7)] transition-transform duration-300 hover:-translate-y-1 focus-visible:-translate-y-1",
        TONE[realm.tone],
      )}
    >
      <span aria-hidden className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/5 transition-transform duration-500 group-hover:scale-125" />
      <RealmIcon name={realm.icon} className="h-12 w-12 shrink-0 text-gold-soft transition-transform duration-500 group-hover:rotate-6" />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-2xl font-semibold leading-tight">{realm.name}</span>
        <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.2em] opacity-85">{tagline ?? realm.sub}</span>
      </span>
      <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}
