import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { Container } from "@/components/layout/PageShell";

type Stats = { visitors: number; visits: number; today: number };
const KEY = "ap.visitor.id";

function visitorId() {
  let id = localStorage.getItem(KEY);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(KEY, id); }
  return id;
}

/** Anonymous visitor counter: one random id per browser, counted once per day. No account or personal data. */
export function VisitorCount() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/~api/visitors/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: visitorId() }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Stats | null) => { if (alive && d) setS(d); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!s) return null;
  const n = (v: number) => v.toLocaleString("en-IN");
  return (
    <section className="band-cream border-t border-gold/25 py-6" aria-label="Visitor count">
      <Container className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-center">
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-plum/70"><Eye className="h-4 w-4 text-saffron" aria-hidden />Visitors</span>
        <span className="font-display text-4xl font-semibold leading-none text-plum">{n(s.visitors)}<span className="ml-2 font-sans text-xs font-semibold uppercase tracking-wider text-plum/60">unique</span></span>
        <span className="text-sm text-plum/75"><b className="font-semibold text-plum">{n(s.today)}</b> today · <b className="font-semibold text-plum">{n(s.visits)}</b> total visits</span>
      </Container>
    </section>
  );
}
