import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, ShieldCheck, Users, Wallet, Clock } from "lucide-react";
import { toast } from "sonner";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { useLocalState } from "@/lib/storage";
import { ORDER_EMAIL } from "@/data/shop";
import type { Application } from "@/components/shop/ShopParts";
import { cn } from "@/lib/utils";

const TRADITIONS = ["Vedic / Parashari", "KP", "Nadi", "Jaimini", "Lal Kitab", "Prashna / horary", "Western", "Numerology", "Tarot", "Vastu", "Palmistry", "Chinese BaZi"];
const LANGS = ["English", "Hindi", "Tamil", "Telugu", "Kannada", "Malayalam", "Marathi", "Bengali", "Gujarati", "Punjabi", "Odia"];
const AREAS = ["Career", "Marriage & relationships", "Muhurta", "Kundli matching", "Education", "Business", "Spiritual growth", "Vastu for homes"];
const MODES = ["Chat", "Voice call", "Video call", "In person"];
const CODE = [
  "I will recommend free remedies (conduct, mantra, charity) before any paid item.",
  "I will not use fear — curses, doshas or disaster — to sell rituals, stones or sessions.",
  "I will not give medical, legal or financial advice, and will refer clients to professionals.",
  "I will not predict death, serious illness or the outcome of legal cases.",
  "I agree to identity and experience verification before being listed.",
];
const STEPS = ["About you", "Your practice", "Credentials", "Sessions & fees", "Code of conduct"];

type V = Record<string, string>;

function Chips({ options, value, onChange, label }: { options: string[]; value: string[]; onChange: (v: string[]) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o);
        return <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium transition-colors", on ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum hover:border-plum")}>{o}</button>;
      })}
    </div>
  );
}

export default function Enroll() {
  const [apps, setApps] = useLocalState<Application[]>("ap.applications.v1", []);
  const [draft, setDraft] = useLocalState<{ v: V; lists: Record<string, string[]>; step: number }>("ap.enroll.draft.v1", { v: {}, lists: {}, step: 0 });
  const [errors, setErrors] = useState<V>({});
  const [done, setDone] = useState<Application | null>(null);
  const { v, lists, step } = draft;
  const set = (k: string, val: string) => { setDraft({ ...draft, v: { ...v, [k]: val } }); setErrors((e) => ({ ...e, [k]: "" })); };
  const setList = (k: string, val: string[]) => { setDraft({ ...draft, lists: { ...lists, [k]: val } }); setErrors((e) => ({ ...e, [k]: "" })); };
  const go = (s: number) => { setDraft({ ...draft, step: s }); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const validate = (s: number) => {
    const e: V = {};
    const req = (k: string) => { if (!(v[k] ?? "").trim()) e[k] = "Required"; };
    if (s === 0) { ["name", "email", "phone", "city"].forEach(req); if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) e.email = "Enter a valid email"; if (v.phone && v.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a 10-digit mobile"; }
    if (s === 1) { req("years"); if (!lists.traditions?.length) e.traditions = "Choose at least one"; if (!lists.langs?.length) e.langs = "Choose at least one"; }
    if (s === 2) { req("training"); req("approach"); }
    if (s === 3) { if (!lists.modes?.length) e.modes = "Choose at least one"; req("fee"); req("hours"); }
    if (s === 4) { if ((lists.code ?? []).length < CODE.length) e.code = "Please agree to every point to continue"; }
    setErrors(e);
    return !Object.values(e).some(Boolean);
  };
  const next = () => { if (validate(step)) go(step + 1); else toast.error("Please complete the highlighted fields"); };
  const submit = () => {
    if (!validate(4)) { toast.error("Please agree to the code of conduct"); return; }
    const values: V = { ...v, ...Object.fromEntries(Object.entries(lists).map(([k, l]) => [k, l.join(", ")])) };
    const a: Application = { id: `AST-${Date.now().toString(36).toUpperCase()}`, kind: "Astrologer enrolment", createdAt: new Date().toISOString(), values };
    setApps([a, ...apps]);
    setDraft({ v: {}, lists: {}, step: 0 });
    setDone(a);
  };

  const field = (k: string, label: string, opts: { type?: string; ph?: string; area?: boolean; full?: boolean; req?: boolean } = {}) => (
    <div className={opts.full || opts.area ? "sm:col-span-2" : ""}>
      <label htmlFor={`en-${k}`} className="text-sm font-semibold text-plum">{label}{opts.req !== false && <span className="text-saffron-deep"> *</span>}</label>
      {opts.area
        ? <textarea id={`en-${k}`} rows={4} value={v[k] ?? ""} placeholder={opts.ph} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} className={cn("field mt-1", errors[k] && "border-destructive")} />
        : <input id={`en-${k}`} type={opts.type ?? "text"} value={v[k] ?? ""} placeholder={opts.ph} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} className={cn("field mt-1", errors[k] && "border-destructive")} />}
      {errors[k] && <p className="mt-1 text-xs font-semibold text-destructive">{errors[k]}</p>}
    </div>
  );
  const err = (k: string) => errors[k] ? <p className="mt-1 text-xs font-semibold text-destructive">{errors[k]}</p> : null;

  return (
    <PageShell title="Enroll as an Astrologer">
      <PageHeader title="Enroll as an Astrologer" subtitle="Join the Astro Prophecies consultant panel. We verify every astrologer and hold everyone to a no-fear, free-remedies-first code." crumbs={[{ label: "For Astrologers", to: "/astrologers/enroll" }]} side={["Verified", "Ethical", "Fair pay"]} />
      <Container className="grid gap-8 pb-14 pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          {done ? (
            <div role="status" className="card-cream rise-in p-8 text-center">
              <CheckCircle2 className="mx-auto h-14 w-14 text-teal" aria-hidden />
              <h2 className="mt-3 font-display text-3xl font-semibold text-plum">Application received</h2>
              <p className="mt-1 text-plum/75">Reference <strong>{done.id}</strong>. It is saved on this device. Our team will contact you for an identity check and a short sample consultation.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {ORDER_EMAIL && <a className="btn-saffron" href={`mailto:${ORDER_EMAIL}?subject=${encodeURIComponent("Astrologer enrolment " + done.id)}&body=${encodeURIComponent(Object.entries(done.values).map(([k, x]) => `${k}: ${x}`).join("\n"))}`}><Mail className="h-4 w-4" /> Email a copy</a>}
                <button type="button" className="btn-outline-plum" onClick={() => window.print()}>Print / save as PDF</button>
                <Link to="/consult" className="btn-outline-plum">Back to Consult</Link>
              </div>
            </div>
          ) : (
            <>
              <ol className="mb-5 flex gap-1.5" aria-label="Progress">
                {STEPS.map((s, i) => (
                  <li key={s} className="flex-1">
                    <button type="button" disabled={i > step} onClick={() => go(i)} aria-current={i === step ? "step" : undefined} className="w-full text-left disabled:cursor-default">
                      <span className={cn("block h-1.5 rounded-full transition-colors", i <= step ? "bg-cosmic" : "bg-plum/15")} />
                      <span className={cn("mt-1.5 hidden text-xs font-semibold sm:block", i === step ? "text-plum" : "text-plum/50")}>{i + 1}. {s}</span>
                    </button>
                  </li>
                ))}
              </ol>
              <p className="mb-3 text-sm text-plum/60 sm:hidden">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
              <div key={step} className="card-cream rise-in grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                <h2 className="font-display text-2xl font-semibold text-plum sm:col-span-2">{STEPS[step]}</h2>
                {step === 0 && <>{field("name", "Full name (as on ID)", { full: true })}{field("email", "Email", { type: "email" })}{field("phone", "Mobile", { type: "tel" })}{field("city", "City & state")}{field("site", "Website or social profile", { type: "url", req: false })}</>}
                {step === 1 && <>
                  <div className="sm:col-span-2"><p className="mb-2 text-sm font-semibold text-plum">Traditions you practise <span className="text-saffron-deep">*</span></p><Chips label="Traditions" options={TRADITIONS} value={lists.traditions ?? []} onChange={(l) => setList("traditions", l)} />{err("traditions")}</div>
                  <div className="sm:col-span-2"><p className="mb-2 text-sm font-semibold text-plum">Languages you consult in <span className="text-saffron-deep">*</span></p><Chips label="Languages" options={LANGS} value={lists.langs ?? []} onChange={(l) => setList("langs", l)} />{err("langs")}</div>
                  <div className="sm:col-span-2"><p className="mb-2 text-sm font-semibold text-plum">Areas of focus</p><Chips label="Areas" options={AREAS} value={lists.areas ?? []} onChange={(l) => setList("areas", l)} /></div>
                  {field("years", "Years in practice", { type: "number" })}
                </>}
                {step === 2 && <>
                  {field("training", "Training — guru, institution or course", { full: true, ph: "e.g. 4 years under a guru; diploma from …" })}
                  {field("approach", "How do you approach a first consultation?", { area: true, ph: "A few lines on your method and how you discuss remedies" })}
                  {field("certs", "Certificates or memberships (optional)", { full: true, req: false })}
                </>}
                {step === 3 && <>
                  <div className="sm:col-span-2"><p className="mb-2 text-sm font-semibold text-plum">Session formats <span className="text-saffron-deep">*</span></p><Chips label="Session formats" options={MODES} value={lists.modes ?? []} onChange={(l) => setList("modes", l)} />{err("modes")}</div>
                  {field("fee", "Your fee per 30-minute session (₹)", { type: "number" })}
                  {field("hours", "Hours available per week", { type: "number" })}
                  {field("notes", "Anything else", { area: true, req: false })}
                </>}
                {step === 4 && <div className="sm:col-span-2 space-y-2">
                  {CODE.map((c) => {
                    const on = (lists.code ?? []).includes(c);
                    return <label key={c} className={cn("flex cursor-pointer gap-3 rounded-xl border p-3", on ? "border-teal bg-teal/5" : "border-gold/40")}><input type="checkbox" checked={on} onChange={() => setList("code", on ? (lists.code ?? []).filter((x) => x !== c) : [...(lists.code ?? []), c])} className="mt-1 h-4 w-4 accent-[#1E7A5C]" /><span className="text-plum/85">{c}</span></label>;
                  })}
                  {err("code")}
                </div>}
                <div className="flex items-center justify-between gap-3 border-t border-gold/30 pt-4 sm:col-span-2">
                  {step > 0 ? <button type="button" className="btn-outline-plum" onClick={() => go(step - 1)}><ArrowLeft className="h-4 w-4" /> Back</button> : <span className="text-xs text-plum/55">Your progress is saved on this device.</span>}
                  {step < STEPS.length - 1 ? <button type="button" className="btn-saffron" onClick={next}>Continue <ArrowRight className="h-4 w-4" /></button> : <button type="button" className="btn-saffron" onClick={submit}>Submit application</button>}
                </div>
              </div>
            </>
          )}
        </div>
        <aside className="h-fit space-y-3 lg:sticky lg:top-[90px]">
          {([[ShieldCheck, "Verified listing", "ID and experience checked; no invented reviews or follower counts."], [Wallet, "You set your fee", "Shown upfront to clients, with no hidden add-ons."], [Clock, "Your hours", "Consult when you are available."], [Users, "Supply partner pricing", "Optional access to lab-reported remedies."]] as [typeof Users, string, string][]).map(([I, t, d]) => (
            <div key={t} className="card-cream flex gap-3 p-4"><I className="h-6 w-6 shrink-0 text-cosmic" strokeWidth={1.5} aria-hidden /><div><p className="font-semibold text-plum">{t}</p><p className="text-sm text-plum/70">{d}</p></div></div>
          ))}
          <Link to="/business/partner/astrologers" className="block text-sm font-semibold text-saffron-deep hover:underline">Only want supply pricing? Astrologer Supply Partnership →</Link>
        </aside>
      </Container>
    </PageShell>
  );
}
