import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { BATCHES, UNI, applications, durationLabel, fee, fmtDate, inr, nextBatch, type Application, type Course } from "@/data/university";
import { Crest } from "./Crest";

function starts(n = 3) {
  const out: Date[] = [];
  let d = nextBatch();
  for (let i = 0; i < n; i++) { out.push(d); d = nextBatch(new Date(d.getFullYear(), d.getMonth(), 15)); }
  return out;
}

function mailto(c: Course, a: Application) {
  const body = [
    `Application ${a.id}`, "", `Course: ${c.name} (${c.code})`, `Fee: ${inr(fee(c))}`,
    `Batch: ${a.batch}`, `Preferred start: ${a.start}`, "", `Name: ${a.name}`, `Email: ${a.email}`, `Phone / WhatsApp: ${a.phone}`,
  ].join("\n");
  return `mailto:${UNI.email}?subject=${encodeURIComponent(`Admission: ${c.code} — ${a.name}`)}&body=${encodeURIComponent(body)}`;
}

export function EnrollDialog({ course: c, open, onOpenChange }: { course: Course; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { user } = useAuth();
  const dates = starts();
  const [form, setForm] = useState({ name: user?.name ?? "", email: user?.email ?? "", phone: "", batch: BATCHES[0].label as string, start: fmtDate(dates[0]), agree: false });
  const [done, setDone] = useState<Application | null>(null);
  const set = (k: keyof typeof form, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const valid = form.name.trim().length > 1 && /\S+@\S+\.\S+/.test(form.email) && form.phone.replace(/\D/g, "").length >= 10 && form.agree;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const a: Application = {
      id: `UAP-${String(new Date().getFullYear()).slice(2)}${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      slug: c.slug, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), batch: form.batch, start: form.start, at: Date.now(),
    };
    applications.add(a);
    setDone(a);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setDone(null); }}>
      <DialogContent className="uap-world max-h-[92vh] max-w-lg overflow-y-auto rounded-3xl border-[#7C3AED]/15 p-0">
        <div className="uap-mist border-b border-[#7C3AED]/10 px-6 pb-5 pt-6">
          <div className="flex items-center gap-3">
            <Crest className="h-12" />
            <div className="min-w-0">
              <DialogTitle className="font-display text-2xl font-semibold leading-tight text-[#1C1230]">{done ? "Application received" : "Apply for admission"}</DialogTitle>
              <DialogDescription className="text-sm text-[#1C1230]/65">{c.name}</DialogDescription>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-white px-3 py-1 text-[#5B21B6] ring-1 ring-[#7C3AED]/15">{durationLabel(c.weeks)}</span>
            <span className="rounded-full bg-white px-3 py-1 text-[#5B21B6] ring-1 ring-[#7C3AED]/15">Sat {c.sat}h · Sun {c.sun}h</span>
            <span className="rounded-full bg-[#2A1259] px-3 py-1 text-[#E9D9A6]">Fee {inr(fee(c))}</span>
          </div>
        </div>

        {done ? (
          <div className="px-6 pb-6 pt-5">
            <div className="flex items-start gap-3 rounded-2xl bg-[#F5F3FF] p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED]" aria-hidden />
              <div className="text-sm leading-relaxed text-[#1C1230]/80">
                Your application number is <b className="text-[#2A1259]">{done.id}</b>. It is saved on this device under <Link to={`${UNI.base}/admissions#applications`} onClick={() => onOpenChange(false)} className="font-semibold text-[#7C3AED] underline">My applications</Link>.
              </div>
            </div>
            <ol className="mt-5 space-y-3 text-sm text-[#1C1230]/80">
              <li><b className="text-[#2A1259]">1. Send it to admissions.</b> Tap the button below — your email app opens with every detail filled in.</li>
              <li><b className="text-[#2A1259]">2. We confirm your seat.</b> The admissions team replies with your batch, start date and fee, and how to pay by UPI or bank transfer.</li>
              <li><b className="text-[#2A1259]">3. Welcome pack.</b> After payment you receive your class link, timetable and study material.</li>
            </ol>
            <a href={mailto(c, done)} className="uap-btn mt-6 w-full"><Mail className="h-4 w-4" aria-hidden /> Email my application to admissions</a>
            <p className="mt-3 text-center text-xs text-[#1C1230]/55">Or write to <a href={`mailto:${UNI.email}`} className="font-semibold text-[#7C3AED]">{UNI.email}</a> quoting {done.id}.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 px-6 pb-6 pt-5">
            <label className="block text-sm font-semibold text-[#2A1259]">Full name (as it should appear on your certificate)
              <input className="uap-field mt-1.5" value={form.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" required />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-[#2A1259]">Email
                <input type="email" className="uap-field mt-1.5" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" required />
              </label>
              <label className="block text-sm font-semibold text-[#2A1259]">Phone / WhatsApp
                <input type="tel" className="uap-field mt-1.5" value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" placeholder="+91" required />
              </label>
            </div>
            <fieldset>
              <legend className="text-sm font-semibold text-[#2A1259]">Weekend batch</legend>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                {BATCHES.map((b) => (
                  <label key={b.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#7C3AED]/20 px-3 py-2.5 text-sm has-[:checked]:border-[#7C3AED] has-[:checked]:bg-[#F5F3FF]">
                    <input type="radio" name="batch" checked={form.batch === b.label} onChange={() => set("batch", b.label)} className="accent-[#7C3AED]" />
                    <span><b className="text-[#2A1259]">{b.label}</b><span className="block text-xs text-[#1C1230]/60">Sat & Sun from {b.start} IST</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block text-sm font-semibold text-[#2A1259]">Preferred start
              <select className="uap-field mt-1.5" value={form.start} onChange={(e) => set("start", e.target.value)}>
                {dates.map((d) => <option key={d.toISOString()} value={fmtDate(d)}>{fmtDate(d)}</option>)}
              </select>
            </label>
            <label className="flex items-start gap-2.5 text-sm text-[#1C1230]/75">
              <input type="checkbox" checked={form.agree} onChange={(e) => set("agree", e.target.checked)} className="mt-1 accent-[#7C3AED]" />
              I understand this certificate is issued by Astro Prophecies and is not a government-recognised degree, and that astrology offers guidance, not guarantees.
            </label>
            <p className="flex items-start gap-2 rounded-xl bg-[#F5F3FF] px-3.5 py-2.5 text-xs leading-relaxed text-[#4C1D95]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Nothing is charged on this website. The admissions team confirms your seat by email first, then shares UPI or bank details.
            </p>
            <button type="submit" disabled={!valid} className="uap-btn w-full disabled:cursor-not-allowed disabled:opacity-50">Submit application</button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
