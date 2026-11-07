import { Link } from "react-router-dom";
import { PageShell, Container } from "@/components/layout/PageShell";
import { ZodiacRing } from "@/components/ornaments";

const NotFound = () => (
  <PageShell title="Page not found" disclaimer={false}>
    <section className="band-cosmic relative overflow-hidden">
      <ZodiacRing className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 slow-spin" opacity={0.35} />
      <Container className="relative flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <p className="eyebrow text-gold-soft">Lost among the stars</p>
        <h1 className="mt-3 font-display text-6xl font-semibold text-cream sm:text-7xl">404</h1>
        <p className="mt-3 max-w-md text-cream/80">This page is not in our sky. It may have moved, or the link may be mistyped.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-saffron">Return home</Link>
          <Link to="/software/astrology" className="btn-outline-gold">Make a free Kundli</Link>
        </div>
      </Container>
    </section>
  </PageShell>
);

export default NotFound;
