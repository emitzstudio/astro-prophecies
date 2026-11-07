import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { SiteHeader } from "./SiteHeader";
import { TopMenu } from "./TopMenu";
import { SiteFooter, DisclaimerStrip } from "./SiteFooter";
import { Sparkle, SideOrnament } from "@/components/ornaments";
import { cn } from "@/lib/utils";

export function PageShell({ children, title, disclaimer = true, realm, top }: { top?: ReactNode; children: ReactNode; title?: string | false; disclaimer?: boolean | string; realm?: string }) {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    // `false`: the page sets its own document title.
    if (title === false) return;
    document.title = title ? `${title} | Astro Prophecies` : "Astro Prophecies — Vedic, Western, Chinese & more, read with care";
  }, [title]);
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) { setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 50); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className={cn("flex min-h-screen flex-col bg-cream [--nav-h:calc(104px+var(--dock-h,0px))] lg:[--nav-h:calc(76px+var(--dock-h,0px))]", top && "[--dock-h:78px]", realm === "realm-library" && "realm-library")}>
      {top}
      <SiteHeader />
      <TopMenu />
      <main id="main" className={cn("flex-1", realm)}>{children}</main>
      {disclaimer && <DisclaimerStrip text={typeof disclaimer === "string" ? disclaimer : undefined} />}
      <SiteFooter hideDisclaimer={!!disclaimer} />
    </div>
  );
}

export interface Crumb { label: string; to?: string }

export function PageHeader({
  title, subtitle, crumbs = [], side, children, className,
}: { title: string; subtitle?: ReactNode; crumbs?: Crumb[]; side?: string[]; children?: ReactNode; className?: string }) {
  const back = crumbs.length ? crumbs[crumbs.length - 1] : undefined;
  return (
    <section className={cn("band-cream relative overflow-hidden border-b border-gold/25", className)}>
      <div aria-hidden className="dawn-line" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_92%_-10%,hsl(var(--saffron)/0.16),transparent_50%),radial-gradient(ellipse_at_70%_-30%,hsl(var(--gold)/0.22),transparent_55%)]" />
      <div className="relative mx-auto flex max-w-[1320px] items-start gap-6 px-4 pb-8 pt-6 sm:px-6 lg:px-10">
        <div className="min-w-0 flex-1">
          <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-sm text-plum/80">
            {back?.to && <Link to={back.to} aria-label={`Back to ${back.label}`} className="mr-1 rounded p-0.5 hover:text-magenta"><ArrowLeft className="h-4 w-4" /></Link>}
            <Link to="/" className="hover:text-magenta">Home</Link>
            {crumbs.map((c) => (
              <span key={c.label} className="flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden />
                {c.to ? <Link to={c.to} className="hover:text-magenta">{c.label}</Link> : <span>{c.label}</span>}
              </span>
            ))}
            <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden />
            <span aria-current="page" className="font-medium text-plum">{title}</span>
          </nav>
          <div className="flex items-start gap-3">
            <Sparkle size={26} className="mt-3 hidden shrink-0 sm:block" />
            <div className="min-w-0">
              <h1 className="font-display text-4xl font-bold leading-[1.05] text-plum sm:text-[3.4rem]">{title}</h1>
              {subtitle && <p className="mt-2 max-w-2xl text-base text-plum/80 sm:text-lg">{subtitle}</p>}
            </div>
          </div>
          {children && <div className="mt-6">{children}</div>}
        </div>
        {side && <SideOrnament lines={side} className="pt-6" />}
      </div>
    </section>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-[1320px] px-4 sm:px-6", className)}>{children}</div>;
}

export function SectionTitle({ title, sub, light, action }: { title: string; sub?: string; light?: boolean; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className={cn("font-display text-3xl font-semibold sm:text-4xl", light ? "text-cream" : "text-plum")}>{title}</h2>
        {sub && <p className={cn("mt-1", light ? "text-cream/80" : "text-plum/75")}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}
