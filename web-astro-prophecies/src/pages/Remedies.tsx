import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Clock, Flame, Gem, Gift, HeartHandshake, Hexagon, RotateCcw, Search, Undo2, UtensilsCrossed, X, AlertTriangle, BookOpen } from "lucide-react";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LADDER, REMEDIES, CONCERNS, JAPA_MANTRAS, type Remedy, type Cost } from "@/data/remedies";
import { PLANET_NAMES, VEDIC_PLANETS, type PlanetId } from "@/lib/astro/constants";
import { useLocalState } from "@/lib/storage";
import { cn } from "@/lib/utils";

const STEP_ICONS = [HeartHandshake, null, Gift, UtensilsCrossed, Hexagon, Flame, Gem];

function StepIcon({ step, className }: { step: number; className?: string }) {
  const I = STEP_ICONS[step - 1];
  if (!I) return <span className={cn("font-display text-3xl leading-none", className)} aria-hidden>ॐ</span>;
  return <I className={className} strokeWidth={1.4} aria-hidden />;
}

function CostBadge({ cost }: { cost: Cost }) {
  return <span className={cn("rounded-md px-2 py-0.5 text-xs font-bold", cost === "Free" ? "badge-free" : cost === "Low cost" ? "bg-gold/25 text-plum" : "bg-plum/10 text-plum")}>{cost}</span>;
}

function RemedyCard({ r, onOpen }: { r: Remedy; onOpen: () => void }) {
  return (
    <article className="card-cream relative flex flex-col p-5">
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-cosmic text-gold"><StepIcon step={r.step} className="h-7 w-7" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><CostBadge cost={r.cost} /><span className="text-xs text-plum/60">Step {r.step} · {LADDER[r.step - 1].name}</span></div>
          <h3 className="mt-1 font-display text-xl font-semibold leading-tight text-plum">{r.title}</h3>
          {r.minutes > 0 && <p className="flex items-center gap-1 text-sm font-semibold text-teal-deep"><Clock className="h-3.5 w-3.5" aria-hidden /> {r.minutes} min</p>}
        </div>
      </div>
      <p className="mt-3 flex-1 text-sm text-plum/80">{r.summary}</p>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-plum/55">{r.planets.length > 3 ? "All grahas" : r.planets.map((p) => PLANET_NAMES[p]).join(", ")}</span>
        <button onClick={onOpen} className="inline-flex items-center gap-1 text-sm font-semibold text-saffron-deep hover:underline">How to do it <ArrowRight className="h-4 w-4" /></button>
      </div>
    </article>
  );
}

function Japa() {
  const [state, setState] = useLocalState("ap.japa.v1", { count: 0, rounds: 0, target: 16, mantra: JAPA_MANTRAS[0] });
  const bead = state.count % 108;
  const tap = () => {
    navigator.vibrate?.(bead === 107 ? [30, 60, 30] : 8);
    setState((s) => { const c = s.count + 1; return { ...s, count: c, rounds: Math.floor(c / 108) }; });
  };
  const undo = () => setState((s) => { const c = Math.max(0, s.count - 1); return { ...s, count: c, rounds: Math.floor(c / 108) }; });
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.code === "Space" && document.activeElement?.id === "japa-tap") return;
      if (e.code === "Space" && t.closest("#japa") && !["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(t.tagName)) { e.preventDefault(); tap(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });
  const N = 54; // drawn beads (each = 2 counts)
  return (
    <section id="japa" aria-labelledby="japa-h" className="scroll-mt-24 py-10">
      <Container>
        <div className="band-cosmic grid gap-8 rounded-3xl p-6 sm:p-8 lg:grid-cols-[260px_1fr_280px]">
          <div>
            <h2 id="japa-h" className="font-display text-4xl font-semibold text-cream">Japa Counter</h2>
            <p className="mt-1 text-cream/80">Chant with focus. Tap the mala or press the button for each repetition.</p>
            <div className="mt-4 h-px w-12 bg-gold" />
            <p className="mt-4 text-sm text-cream/65">Your count is saved on this device only.</p>
          </div>
          <button id="japa-tap" onClick={tap} aria-label={`Count one repetition. ${bead} of 108 in round ${state.rounds + 1}`} className="group relative mx-auto aspect-[2/1] w-full max-w-[520px] rounded-[50%] focus-visible:outline-none">
            <svg viewBox="0 0 400 200" className="absolute inset-0 h-full w-full" aria-hidden>
              {Array.from({ length: N }, (_, i) => {
                const a = Math.PI / 2 + (i / N) * Math.PI * 2;
                const x = 200 + 185 * Math.cos(a), y = 100 + 85 * Math.sin(a);
                const done = i < Math.floor(bead / 2);
                return <circle key={i} cx={x} cy={y} r={6} fill={done ? "#E0601F" : "transparent"} stroke={done ? "#F5A25A" : "#C9A24B"} strokeWidth={1.4} />;
              })}
              <circle cx={200} cy={190} r={11} fill="#063A2B" stroke="#C9A24B" strokeWidth={2} />
              <text x={200} y={191} textAnchor="middle" dominantBaseline="central" fill="#E8C979" fontSize={12}>ॐ</text>
            </svg>
            <span className="relative flex h-full flex-col items-center justify-center">
              <span className="text-cream/80">Round {state.rounds + 1} of {state.target}</span>
              <span className="font-display text-6xl font-semibold tabular-nums text-cream transition-transform group-active:scale-95">{bead} / 108</span>
              <span className="text-xs text-gold-soft">Total {state.count}</span>
            </span>
          </button>
          <div className="flex flex-col gap-3">
            <button onClick={tap} className="btn-saffron justify-center py-3 text-lg">Count +1</button>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={undo} className="btn-outline-gold justify-center"><Undo2 className="h-4 w-4" /> Undo</button>
              <button onClick={() => { if (confirm("Reset the counter to zero?")) setState((s) => ({ ...s, count: 0, rounds: 0 })); }} className="btn-outline-gold justify-center"><RotateCcw className="h-4 w-4" /> Reset</button>
            </div>
            <label className="mt-2 text-sm text-cream/80">Chant
              <select className="mt-1 w-full rounded-lg border border-gold/40 bg-cosmic-deep px-3 py-2 text-cream" value={state.mantra} onChange={(e) => setState((s) => ({ ...s, mantra: e.target.value }))}>
                {JAPA_MANTRAS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </label>
            <label className="text-sm text-cream/80">Rounds goal
              <select className="mt-1 w-full rounded-lg border border-gold/40 bg-cosmic-deep px-3 py-2 text-cream" value={state.target} onChange={(e) => setState((s) => ({ ...s, target: Number(e.target.value) }))}>
                {[1, 3, 5, 11, 16, 21, 27].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default function Remedies() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [planetF, setPlanetF] = useState<PlanetId | "">("");
  const [concern, setConcern] = useState(params.get("c") ?? "");
  const [step, setStep] = useState<number | "">("");
  const [cost, setCost] = useState<Cost | "">("");
  const openId = params.get("r");
  const open = REMEDIES.find((r) => r.id === openId) ?? null;
  const setOpen = (id: string | null) => { const p = new URLSearchParams(params); if (id) p.set("r", id); else p.delete("r"); setParams(p, { replace: !id }); };

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return REMEDIES.filter((r) =>
      (!t || [r.title, r.summary, ...r.concerns, ...r.planets.map((p) => PLANET_NAMES[p])].join(" ").toLowerCase().includes(t)) &&
      (!planetF || r.planets.includes(planetF)) && (!concern || r.concerns.includes(concern)) && (!step || r.step === step) && (!cost || r.cost === cost),
    ).sort((a, b) => a.step - b.step);
  }, [q, planetF, concern, step, cost]);
  const filtering = !!(q || planetF || concern || step || cost);
  const list = filtering ? filtered : filtered.filter((r) => r.cost === "Free").slice(0, 6);
  const sel = "field w-auto min-w-[140px] py-2.5";

  return (
    <PageShell title="Remedies Centre">
      <PageHeader title="Remedies Centre" subtitle="Traditional practices, ordered from free and simple to optional and costly. Start at the bottom of the ladder." side={["Small steps", "Free first", "No fear"]}>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
            <input aria-label="Search remedies" className="field pl-9 pr-9" placeholder="e.g. remedy for weak Moon" value={q} onChange={(e) => setQ(e.target.value)} />
            {q && <button aria-label="Clear search" onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-plum/60"><X className="h-4 w-4" /></button>}
          </div>
          <select aria-label="Planet" className={sel} value={planetF} onChange={(e) => setPlanetF(e.target.value as PlanetId | "")}><option value="">Any planet</option>{VEDIC_PLANETS.map((p) => <option key={p} value={p}>{PLANET_NAMES[p]}</option>)}</select>
          <select aria-label="Concern" className={sel} value={concern} onChange={(e) => setConcern(e.target.value)}><option value="">Any concern</option>{CONCERNS.map((c) => <option key={c}>{c}</option>)}</select>
          <select aria-label="Ladder step" className={sel} value={step} onChange={(e) => setStep(e.target.value ? Number(e.target.value) : "")}><option value="">Any step</option>{LADDER.map((l) => <option key={l.step} value={l.step}>{l.step}. {l.name}</option>)}</select>
          <select aria-label="Cost" className={sel} value={cost} onChange={(e) => setCost(e.target.value as Cost | "")}><option value="">Any cost</option>{(["Free", "Low cost", "Optional paid"] as Cost[]).map((c) => <option key={c}>{c}</option>)}</select>
        </div>
      </PageHeader>

      <section aria-labelledby="ladder-h" className="band-cosmic py-10">
        <Container className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <div>
            <h2 id="ladder-h" className="font-display text-4xl font-semibold text-cream">The Remedy Ladder</h2>
            <p className="mt-1 text-cream/80">A step-by-step path, free practices first.</p>
            <div className="my-4 h-px w-12 bg-gold" />
            <p className="text-sm text-cream/75">Begin with conduct and mantra. Go further only if you wish. Nothing here is urgent, and no remedy guarantees an outcome.</p>
          </div>
          <ol className="relative grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-7">
            <span aria-hidden className="absolute left-[7%] right-[7%] top-[58px] hidden h-px bg-gradient-to-r from-gold/20 via-gold to-gold/20 lg:block" />
            {LADDER.map((l) => (
              <li key={l.step}>
                <button onClick={() => { setStep(step === l.step ? "" : l.step); document.getElementById("list-h")?.scrollIntoView({ behavior: "smooth" }); }} aria-pressed={step === l.step} className="group relative flex w-full flex-col items-center text-center" title={l.note}>
                  <span className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-saffron text-sm font-bold text-white">{l.step}</span>
                  <span className={cn("flex h-16 w-16 items-center justify-center rounded-full border-2 bg-cosmic-deep text-gold-soft shadow-[0_0_24px_hsl(var(--saffron)/0.35)] transition-transform group-hover:scale-105", step === l.step ? "border-saffron" : "border-gold")}><StepIcon step={l.step} className="h-8 w-8" /></span>
                  <span className="mt-2 font-semibold text-cream">{l.name}</span>
                  <span className="text-xs text-cream/70">{l.line}</span>
                </button>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <Container className="py-10">
        <h2 id="list-h" className="sr-only">Remedy list</h2>
        <SectionTitle
          title={filtering ? `${filtered.length} remedies` : "Popular free remedies"}
          sub={filtering ? "Ordered by ladder step — simplest first." : "Simple, widely followed practices that cost nothing."}
          action={filtering ? <button className="text-sm font-semibold text-saffron-deep hover:underline" onClick={() => { setQ(""); setPlanetF(""); setConcern(""); setStep(""); setCost(""); }}>Clear filters</button> : <button className="inline-flex items-center gap-1 text-sm font-semibold text-plum hover:text-magenta" onClick={() => setCost("Free")}>View all free remedies <ArrowRight className="h-4 w-4" /></button>}
        />
        {list.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((r) => <RemedyCard key={r.id} r={r} onOpen={() => setOpen(r.id)} />)}</div>
        ) : (
          <p className="text-plum/70">No remedies match. Try fewer filters.</p>
        )}
      </Container>

      <Japa />

      <Container className="pb-10">
        <div className="card-cream flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <AlertTriangle className="h-6 w-6 shrink-0 text-saffron-deep" aria-hidden />
          <p className="flex-1 text-sm text-plum/80">Remedies are traditional spiritual practices, not treatment. Never stop medical care, and walk away from anyone who uses fear to sell you a ritual or stone.</p>
          <Link to="/legal/remedy-ethics" className="btn-outline-plum shrink-0">Our remedy ethics</Link>
        </div>
      </Container>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <DialogContent className="max-h-[90vh] overflow-y-auto border-gold/40 bg-cream sm:max-w-lg">
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2"><CostBadge cost={open.cost} /><span className="text-xs text-plum/60">Step {open.step} · {LADDER[open.step - 1].name}</span></div>
              <DialogTitle className="font-display text-3xl text-plum">{open.title}</DialogTitle>
              <DialogDescription className="text-plum/80">{open.summary}</DialogDescription>
            </DialogHeader>
            {open.mantra && (
              <div className="rounded-xl bg-cosmic p-4 text-center">
                <p className="eyebrow text-gold-soft">Mantra</p>
                <p className="mt-1 font-display text-2xl text-cream">{open.mantra}</p>
              </div>
            )}
            <div>
              <h3 className="font-semibold text-plum">How to do it</h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-plum/85">{open.how.map((h) => <li key={h}>{h}</li>)}</ol>
            </div>
            {open.caution && <p className="flex gap-2 rounded-lg bg-magenta/10 p-3 text-sm text-plum"><AlertTriangle className="h-4 w-4 shrink-0 text-magenta" aria-hidden /> {open.caution}</p>}
            {open.mantra && <a href="#japa" onClick={() => setOpen(null)} className="btn-saffron justify-center">Open the japa counter</a>}
          </DialogContent>
        )}
      </Dialog>
    </PageShell>
  );
}
