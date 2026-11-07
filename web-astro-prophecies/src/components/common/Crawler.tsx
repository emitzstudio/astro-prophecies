import { Fragment } from "react";
import { cn } from "@/lib/utils";

/**
 * A dark marquee band: phrases separated by gold diamonds drift left in a seamless loop.
 * The second copy is aria-hidden so screen readers hear each phrase once.
 */
export function Crawler({ items, label, className }: { items: string[]; label: string; className?: string }) {
  const row = (hidden: boolean) => (
    <div aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((t) => (
        <Fragment key={t}>
          <span className="whitespace-nowrap px-5 font-display text-[17px] font-semibold tracking-wide text-[#F1D9A0]">{t}</span>
          <span aria-hidden className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[#C9A24E]" />
        </Fragment>
      ))}
    </div>
  );
  return (
    <section aria-label={label} className={cn("crawl relative overflow-hidden rounded-2xl border border-[#C9A24E]/35 bg-[#2A0C14] py-3.5 shadow-[inset_0_1px_0_rgba(241,217,160,0.12)]", className)}>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#2A0C14] to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#2A0C14] to-transparent" />
      <div className="crawl-track flex w-max">{row(false)}{row(true)}</div>
    </section>
  );
}
