import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import { FileText, Printer, Lock, Loader2, Check, Info, Star, CalendarDays, Hash, Grid3x3, Compass, Hourglass, HeartHandshake, CircleHelp, Sparkles, Eye } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { SignInButton } from "@/components/account/AccountParts";
import { BirthForm } from "@/components/forms/BirthForm";
import { SavedChartSelect } from "@/components/forms/SavedChartSelect";
import { ReportDoc } from "@/components/reports/ReportDoc";
import { useAuth } from "@/hooks/useAuth";
import { useComputedChart } from "@/lib/useBirth";
import { DEFAULT_SETTINGS } from "@/lib/astro/engine";
import { formatDate, type BirthInput } from "@/lib/astro/time";
import { REPORT_TYPES, TIER_LIST, PRICING, tierOf, inr, type ReportId, type TierId } from "@/config/reports";
import { buildReport, type Report } from "@/lib/reports";
import { cn } from "@/lib/utils";

const ICONS = { natal: Star, year: CalendarDays, num: Hash, grid: Grid3x3, kp: Compass, dasha: Hourglass, match: HeartHandshake, ask: CircleHelp, bazi: Sparkles };
const A4_PX = 793.7;

function Gate() {
  return (
    <Container className="py-12">
      <div className="card-cream mx-auto max-w-xl p-8 text-center" role="alert">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#0B5A42] text-cream"><Lock className="h-6 w-6" aria-hidden /></span>
        <h2 className="mt-4 font-display text-3xl font-semibold text-plum">Please log in to open Reports</h2>
        <p className="mt-2 text-plum/80">The Reports section is for signed-in visitors. Log in with your Google (Gmail) account to build your personal reports, then print or save them as PDF.</p>
        <SignInButton className="mt-5 flex justify-center" />
        <p className="mt-4 text-sm text-plum/65">Signing in is free. We use it only to keep your charts private to you.</p>
        <Link to="/" className="mt-5 inline-block text-sm font-semibold text-plum underline-offset-4 hover:underline">Back to the home page</Link>
      </div>
    </Container>
  );
}

function Fit({ children }: { children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [z, setZ] = useState(1);
  useLayoutEffect(() => {
    const el = wrap.current; if (!el) return;
    const f = () => setZ(Math.min(1, (el.clientWidth - 8) / A4_PX));
    f();
    const ro = new ResizeObserver(f); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div ref={wrap} className="report-fit w-full overflow-x-hidden" style={{ ["--rz" as string]: z }}><div className="report-zoom" style={{ zoom: z }}>{children}</div></div>;
}

export default function Reports() {
  const { user, isLoading } = useAuth();
  const [qs] = useSearchParams();
  const first = REPORT_TYPES.find((r) => r.id === qs.get("r") && r.ready)?.id ?? null;
  const [pick, setPick] = useState<ReportId | null>(first);
  const [tier, setTier] = useState<TierId>(([1, 2, 3] as TierId[]).find((t) => String(t) === qs.get("tier")) ?? 1);
  const [birth, setBirth] = useState<BirthInput | null>(() => {
    try { const raw = sessionStorage.getItem("report-birth"); sessionStorage.removeItem("report-birth"); return raw ? (JSON.parse(raw) as BirthInput) : null; } catch { return null; }
  });
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [printing, setPrinting] = useState(false);
  const data = useComputedChart(birth, DEFAULT_SETTINGS);
  const type = REPORT_TYPES.find((r) => r.id === pick);
  const T = tierOf(tier);

  const generate = (sample: boolean) => {
    if (!birth || !data || !pick) return;
    setBusy(true); setReport(null);
    setTimeout(() => {
      try { setReport(buildReport(pick, tier, { birth, chart: data.chart, now: new Date() }, { sample })); }
      catch (e) { console.error(e); } finally { setBusy(false); }
    }, 30);
  };
  useEffect(() => { setReport(null); }, [pick, tier]);
  useEffect(() => { if (report) document.getElementById("report-out")?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [report]);

  const tz = birth && birth.tzMode === "zone" ? birth.tz : undefined;
  const born = birth ? `Born ${data ? formatDate(data.chart.date, tz) : birth.date}${birth.timeUnknown ? ", time unknown" : ` at ${birth.time}`} · ${birth.place}` : "";
  const made = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  useEffect(() => {
    if (!printing) return;
    document.body.classList.add("report-print-mode");
    const done = () => { document.body.classList.remove("report-print-mode"); setPrinting(false); };
    window.addEventListener("afterprint", done, { once: true });
    const t = setTimeout(() => window.print(), 700);
    return () => { clearTimeout(t); window.removeEventListener("afterprint", done); };
  }, [printing]);

  const printHost = useMemo(() => {
    if (!printing) return null;
    let h = document.getElementById("report-print-root");
    if (!h) { h = document.createElement("div"); h.id = "report-print-root"; document.body.appendChild(h); }
    return h;
  }, [printing]);
  const gstText = PRICING.gstNote[PRICING.gst];

  return (
    <PageShell title="Reports" disclaimer="Reports are guidance for reflection, never a guarantee, and not medical, legal or financial advice.">
      <PageHeader title="Reports" crumbs={[]} subtitle="Personal, printable A4 reports from your birth details, in three depths: Basic, Intermediate and Advanced." />
      {isLoading ? <Container className="py-16"><Loader2 className="mx-auto h-6 w-6 animate-spin text-plum" aria-label="Loading" /></Container> : !user ? <Gate /> : (
        <Container className="grid gap-6 py-8">
          <section aria-labelledby="r-pick" className="card-cream p-5 sm:p-6">
            <h2 id="r-pick" className="font-display text-2xl font-semibold text-plum">1. Choose a report</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {REPORT_TYPES.map((r) => {
                const Icon = ICONS[r.icon];
                const on = pick === r.id;
                return (
                  <button key={r.id} type="button" disabled={!r.ready} onClick={() => setPick(r.id)} aria-pressed={on} data-testid={`rt-${r.id}`}
                    className={cn("rounded-xl border p-4 text-left transition active:scale-[.99]", r.ready ? (on ? "border-[#0B5A42] bg-[#0B5A42]/8 ring-2 ring-[#0B5A42]/40" : "border-gold/40 bg-white/70 hover:border-gold") : "cursor-not-allowed border-gold/25 bg-white/40 opacity-70")}>
                    <span className="flex items-center gap-2 font-display text-lg font-semibold text-plum"><Icon className="h-4 w-4 text-[#F26B1D]" aria-hidden />{r.title}{on && <Check className="ml-auto h-4 w-4 text-[#0B5A42]" aria-hidden />}</span>
                    <span className="mt-1 block text-sm text-plum/75">{r.blurb}</span>
                    {!r.ready && <span className="mt-2 inline-block rounded-full bg-[#C9A24B]/25 px-2.5 py-0.5 text-xs font-semibold text-[#5A1420]">Next phase</span>}
                  </button>
                );
              })}
            </div>
          </section>

          {type && (
            <section aria-labelledby="r-tier" className="card-cream p-5 sm:p-6">
              <h2 id="r-tier" className="font-display text-2xl font-semibold text-plum">2. Choose the depth for {type.title}</h2>
              <div className="mt-3 grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Report depth">
                {TIER_LIST.map((t) => (
                  <div key={t.id} className={cn("flex flex-col rounded-xl border p-4 transition", tier === t.id ? "border-[#F26B1D] bg-[#F26B1D]/10 ring-2 ring-[#F26B1D]/40" : "border-gold/40 bg-white/70")}>
                    <button type="button" role="radio" aria-checked={tier === t.id} onClick={() => setTier(t.id)} data-testid={`tier-${t.id}`} className="text-left">
                      <span className="flex items-baseline justify-between"><span className="font-display text-xl font-semibold text-plum">{t.name}</span><span className="text-xs font-semibold uppercase tracking-wider text-[#0B5A42]">About {t.pages} pages</span></span>
                      <ul className="mt-2 space-y-1 text-sm text-plum/80">{t.natal.map((x) => <li key={x} className="flex gap-1.5"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5A42]" aria-hidden />{x}</li>)}</ul>
                      {t.references && <p className="mt-2 text-xs text-plum/65">Names the classical texts where a combination is described there.</p>}
                    </button>
                    <div className="mt-auto pt-4">
                      <div className="flex items-baseline justify-between border-t border-gold/40 pt-3"><span className="text-sm text-plum/75">PDF</span><span className="font-display text-xl font-semibold text-[#5A1420]">{inr(t.pdf)}</span></div>
                      <div className="flex items-baseline justify-between"><span className="text-sm text-plum/75">Hard copy + PDF</span><span className="font-display text-xl font-semibold text-[#5A1420]">{inr(t.hard)}</span></div>
                      <p className="mt-1 text-xs text-plum/60">Hard copy: available once ordering opens.</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-xs text-plum/70"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />{[gstText, PRICING.hardCopyNote, PRICING.internationalShipping].filter(Boolean).join(" · ")}. Payment is not switched on yet, so reports are free to preview while we finish.</p>
            </section>
          )}

          {type && (
            <section aria-labelledby="r-who" className="card-cream p-5 sm:p-6">
              <h2 id="r-who" className="font-display text-2xl font-semibold text-plum">3. Birth details</h2>
              <p className="mt-1 text-sm text-plum/75">{birth ? <>Using <b>{birth.name || "your chart"}</b>, {birth.date}, {birth.place}. Change them below if needed.</> : "Pick a saved chart or enter birth details."}</p>
              <SavedChartSelect onPick={setBirth} className="mt-3" />
              <div className="mt-4"><BirthForm key={birth ? `${birth.name}|${birth.date}|${birth.time}|${birth.place}` : "none"} idPrefix="rep" submitLabel="Use these details" initial={birth ?? undefined} hideSaved onSubmit={setBirth} /></div>
            </section>
          )}

          {type && (
            <section className="card-cream flex flex-wrap items-center gap-4 p-5 sm:p-6">
              <div className="min-w-0 flex-1">
                <p className="font-display text-2xl font-semibold text-plum">{type.title} · {T.name} <span className="text-[#5A1420]">{inr(T.pdf)}</span></p>
                <p className="mt-1 text-sm text-plum/75">The free sample is 4 pages: cover, title page, contents and the Lagna chart. The full report is about {T.pages} pages.</p>
              </div>
              <button type="button" onClick={() => generate(true)} disabled={!birth || !data || busy} data-testid="gen-sample"
                className="inline-flex items-center gap-2 rounded-full border border-[#0B5A42] px-5 py-3 font-semibold text-[#0B5A42] transition hover:bg-[#0B5A42]/10 active:scale-[.98] disabled:opacity-50"><Eye className="h-4 w-4" aria-hidden />Free sample</button>
              <button type="button" onClick={() => generate(false)} disabled={!birth || !data || busy} data-testid="gen-full"
                className="inline-flex items-center gap-2 rounded-full bg-[#0B5A42] px-6 py-3 font-semibold text-cream shadow-md transition hover:brightness-110 active:scale-[.98] disabled:opacity-50">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <FileText className="h-4 w-4" aria-hidden />}{busy ? "Preparing…" : "Generate full report"}
              </button>
            </section>
          )}

          {report && (
            <section id="report-out" aria-label="Your report" className="scroll-mt-28">
              <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-gold/40 bg-white/80 p-3">
                <p className="flex-1 text-sm font-semibold text-plum" data-testid="report-count">{report.title}, {tierOf(report.tier).name}: {report.sample ? `sample of ${report.pages.length + 3} pages (full report ${report.fullPages})` : `${report.fullPages} A4 pages, including the cover`}.</p>
                <button type="button" onClick={() => setPrinting(true)} className="inline-flex items-center gap-2 rounded-full bg-[#5A1420] px-5 py-2.5 font-semibold text-[#FFE9B8] transition active:scale-[.98]"><Printer className="h-4 w-4" aria-hidden />Print / Save as PDF</button>
              </div>
              <Fit><ReportDoc report={report} born={born} made={made} /></Fit>
            </section>
          )}
        </Container>
      )}
      {printing && report && printHost && createPortal(<ReportDoc report={report} born={born} made={made} eager />, printHost)}
    </PageShell>
  );
}
