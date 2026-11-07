import { Link } from "react-router-dom";
import { ArrowRight, MonitorCog } from "lucide-react";
import { Crawler } from "@/components/common/Crawler";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { RealmIcon } from "@/components/RealmIcon";
import { StudioWindowMock, StateBadge } from "@/components/home/SoftwareShowcase";
import { SOFTWARE_MODULES, STUDIO_FEATURES } from "@/data/software";

export default function SoftwareHub() {
  const astro = SOFTWARE_MODULES[0];
  const rest = SOFTWARE_MODULES.slice(1);
  return (
    <PageShell title="Software">
      <PageHeader title="Software" subtitle="Astrology software that runs online, in a desktop-style window. Pick a module to open it." side={["Jyotish", "Ank", "Vastu", "Tarot"]} />
      <Container className="py-10">
        <section aria-labelledby="astro-sw" className="card-cream grid items-center gap-8 overflow-hidden p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div>
            <h2 id="astro-sw" className=" font-display text-4xl font-bold text-plum">{astro.name} · {astro.sub}</h2>
            <p className="mt-3 text-plum/80">{astro.blurb}</p>
            <ul className="mt-4 grid gap-1.5 text-[14.5px] text-plum/85">
              {STUDIO_FEATURES.map((f) => (
                <li key={f.tab} className="flex flex-wrap items-center gap-2">
                  <Link to={`/software/astrology?tab=${f.tab}`} className="font-semibold hover:text-magenta">{f.title}</Link>
                  {f.badge && <StateBadge state={f.state}>{f.badge}</StateBadge>}
                </li>
              ))}
            </ul>
            <Link to={astro.path} className="btn-saffron mt-6"><MonitorCog className="h-4 w-4" aria-hidden /> Open Jyotish Studio</Link>
          </div>
          <Link to={astro.path} aria-label="Open Jyotish Studio" className="block rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-saffron/50"><StudioWindowMock /></Link>
        </section>

        <section className="mt-14">
          <SectionTitle title="More programs" sub="Every module now opens as its own software window, each with its own colours and tools." />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((m) => (
              <li key={m.id}>
                <Link to={m.path} className="card-cream group flex h-full flex-col p-5 transition-all hover:-translate-y-0.5">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-b from-gold-soft/70 to-gold/40 ring-1 ring-gold/50"><RealmIcon name={m.icon} className="h-5 w-5 text-plum" /></span>
                    <span className="min-w-0">
                      <span className="block font-display text-xl font-semibold text-plum">{m.name}</span>
                      <span className="block text-[13px] text-plum/60">{m.sub}</span>
                    </span>
                  </div>
                  <p className="mt-3 flex-1 text-[14.5px] text-plum/80">{m.blurb}</p>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <StateBadge state="ready">Open {m.sub}</StateBadge>
                    <ArrowRight className="h-4 w-4 text-saffron-deep transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <Crawler className="mt-14" label="About the software" items={[
          "Nothing to install — runs in any modern browser",
          "Private by design — charts are calculated on your device",
          "Sign in with Google to save charts, privately, on any device",
          "Print the parts you choose, with your own name and contact details",
          "Use full screen for a desktop feel",
        ]} />
      </Container>
    </PageShell>
  );
}
