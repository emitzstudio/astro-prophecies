import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Globe2, Star } from "lucide-react";
import { SignInButton } from "@/components/account/AccountParts";
import { BirthForm } from "./BirthForm";
import { Container } from "@/components/layout/PageShell";
import { useBirthFromQuery } from "@/lib/useBirth";
import { useSavedCharts } from "@/lib/storage";
import { encodeBirth, type BirthInput } from "@/lib/astro/time";

/**
 * Shows a birth-details form until the URL carries a birth record,
 * then renders the realm's chart view. Saved charts can be reused in one tap.
 */
export function ChartGate({ children, intro, submitLabel, hideName }: { children: (b: BirthInput) => ReactNode; intro?: ReactNode; submitLabel?: string; hideName?: boolean }) {
  const birth = useBirthFromQuery();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const { charts, signedIn } = useSavedCharts();
  if (birth) return <>{children(birth)}</>;
  return (
    <Container className="grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="card-cream p-6">
        {intro && <div className="mb-5 text-plum/80">{intro}</div>}
        <BirthForm idPrefix={pathname.replace(/\W/g, "") || "g"} submitLabel={submitLabel} hideName={hideName} onSubmit={(b) => nav(`${pathname}?${encodeBirth(b)}`)} />
      </div>
      <aside className="card-cream h-fit p-6">
        <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-plum"><Bookmark className="h-5 w-5 text-gold" aria-hidden /> My charts</h2>
        {charts.length ? (
          <ul className="mt-3 divide-y divide-border">
            {charts.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link to={`${pathname}?${encodeBirth(c.input)}`} className="block py-2.5 hover:text-magenta">
                  <span className="block font-semibold text-plum">{c.famous && <Star className="mr-1 inline h-3.5 w-3.5 -translate-y-px fill-gold text-gold" aria-label="Famous chart" />}{c.nation && <Globe2 className="mr-1 inline h-3.5 w-3.5 -translate-y-px text-gold" aria-label="Country or state chart" />}{c.input.name || "Unnamed chart"}</span>
                  <span className="text-sm text-plum/65">{c.input.date} · {c.input.timeUnknown ? "time unknown" : c.input.time} · {c.input.place}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          signedIn
            ? <p className="mt-3 text-sm text-plum/70">Charts you save from a Kundli appear here for one-tap reuse.</p>
            : <><p className="mt-3 text-sm text-plum/70">Sign in to reuse your saved charts and the Famous Charts in one tap. Saved charts are private to you.</p><SignInButton compact className="mt-3" /></>
        )}
      </aside>
    </Container>
  );
}
