import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { RealmIcon } from "./RealmIcon";
import { cn } from "@/lib/utils";

export type PortalTone = "green" | "maroon" | "ink";

/** Gold zodiac-ring medallion (12 ticks, echoing the logo's ring) holding a line icon. */
function Medallion({ icon }: { icon: string }) {
  return (
    <span className="relative grid h-12 w-12 shrink-0 place-items-center sm:h-[52px] sm:w-[52px]">
      <svg viewBox="0 0 60 60" aria-hidden className="medallion-ring absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="pc-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F3DE9E" />
            <stop offset="1" stopColor="#C9A24B" />
          </linearGradient>
        </defs>
        <circle cx="30" cy="30" r="28.5" fill="none" stroke="url(#pc-gold)" strokeWidth="1.2" opacity="0.85" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          const r1 = i % 3 === 0 ? 23 : 24.5;
          return <line key={i} x1={30 + Math.cos(a) * r1} y1={30 + Math.sin(a) * r1} x2={30 + Math.cos(a) * 27} y2={30 + Math.sin(a) * 27} stroke="#E2C77E" strokeWidth={i % 3 === 0 ? 1.4 : 0.8} opacity="0.8" />;
        })}
        <circle cx="30" cy="30" r="21.5" fill="rgb(0 0 0 / 0.22)" stroke="#E2C77E" strokeOpacity="0.35" strokeWidth="0.8" />
      </svg>
      <RealmIcon name={icon} className="relative h-5 w-5 text-gold-soft drop-shadow-[0_0_8px_rgb(243_222_158/0.45)] transition-transform duration-500 group-hover:scale-110 sm:h-6 sm:w-6" />
    </span>
  );
}

export function PortalCard({ to, icon, title, caption, live, tone, delay, className }: {
  to: string; icon: string; title: string; caption: string; live?: string; tone: PortalTone; delay?: number; className?: string;
}) {
  return (
    <Link
      to={to}
      style={delay !== undefined ? { animationDelay: `${delay}s` } : undefined}
      className={cn(
        "portal group relative flex h-full overflow-hidden rounded-[14px] p-4 text-cream ring-1 ring-gold/30 sm:p-5",
        "shadow-[0_18px_34px_-20px_hsl(163_78%_6%/0.8)] transition-[transform,box-shadow] duration-300",
        "hover:-translate-y-1 hover:shadow-[0_26px_44px_-20px_hsl(163_78%_6%/0.9)] focus-visible:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold",
        `portal-${tone}`,
        delay !== undefined && "rise-in",
        className,
      )}
    >
      {/* ceremonial inner hairline + gold crest line */}
      <span aria-hidden className="pointer-events-none absolute inset-[5px] rounded-[12px] border border-gold/15" />
      <span aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold-soft/80 to-transparent" />

      <span className="relative flex min-h-full w-full flex-col items-start gap-2 sm:gap-2.5">
        <Medallion icon={icon} />
        <span className="mt-auto min-w-0 w-full">
          {live && (
            <span className="mb-1 inline-flex max-w-full items-center gap-1.5 rounded-full bg-gold-soft/15 px-2 py-0.5 text-[10px] font-semibold text-gold-soft ring-1 ring-gold-soft/30">
              <span className="relative flex h-1.5 w-1.5 shrink-0"><span className="absolute inset-0 animate-ping rounded-full bg-gold-soft opacity-70 motion-reduce:hidden" /><span className="relative h-1.5 w-1.5 rounded-full bg-gold-soft" /></span>
              <span className="truncate">{live}</span>
            </span>
          )}
          <span className="block font-display text-xl font-semibold leading-[1.1] sm:text-2xl">{title}</span>
          <span className="mt-1 block text-[10.5px] font-semibold uppercase leading-[1.4] tracking-[0.16em] text-gold-soft/80 sm:text-[11px]">{caption}</span>
        </span>
        <span aria-hidden className="absolute right-0 top-0 grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 ring-gold-soft/40 transition-colors duration-300 group-hover:bg-gold-soft group-hover:text-cosmic-deep">
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        </span>
      </span>
    </Link>
  );
}

/** Checkerboard tones for a 4-column grid so neighbours never match. */
export function checkerTone(i: number, start: PortalTone = "green"): PortalTone {
  const other: PortalTone = start === "green" ? "maroon" : "green";
  return (i + Math.floor(i / 4)) % 2 === 0 ? start : other;
}
