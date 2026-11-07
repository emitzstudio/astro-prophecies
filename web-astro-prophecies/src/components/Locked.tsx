import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { PageShell, Container } from "@/components/layout/PageShell";
import { ZodiacRing } from "@/components/ornaments";
import { cn } from "@/lib/utils";

/** Shown for every URL inside a closed section. Reveals nothing about what is inside. */
export function LockedPage() {
  return (
    <PageShell title="Being prepared" disclaimer={false}>
      <section className="band-cosmic relative overflow-hidden">
        <ZodiacRing className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 slow-spin" opacity={0.3} />
        <Container className="relative flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 ring-1 ring-gold/50">
            <Lock className="h-7 w-7 text-gold-soft" aria-hidden />
          </span>
          <p className="eyebrow mt-5 text-gold-soft">Opening soon</p>
          <h1 className="mt-3 font-display text-5xl font-semibold text-cream sm:text-6xl">Being prepared</h1>
          <p className="mt-3 max-w-md text-cream/80">This section is closed while we finish it. It will open here when it is ready.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/" className="btn-saffron">Return home</Link>
            <Link to="/software/astrology" className="btn-outline-gold">Make a free Kundli</Link>
          </div>
        </Container>
      </section>
    </PageShell>
  );
}

/** Inactive menu text for a closed section: visible, not clickable, not focusable. */
export function LockedText({ children, className, tag = true, title = "Opening soon", tagText = "Soon" }: { children: React.ReactNode; className?: string; tag?: boolean; title?: string; tagText?: string }) {
  return (
    <span aria-disabled="true" title={title} className={cn("cursor-not-allowed select-none opacity-45", className)}>
      {children}
      {tag && <span className="ml-1.5 rounded-full border border-current px-1.5 py-px align-middle text-[9px] font-bold uppercase tracking-wider opacity-80">{tagText}</span>}
    </span>
  );
}
