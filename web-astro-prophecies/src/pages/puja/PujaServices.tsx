import { useMemo, useState } from "react";
import { Clock, Languages, MapPin, Minus, Plus, ShoppingBasket, Users } from "lucide-react";
import { toast } from "sonner";
import { CITIES, HOME_RITES, LANGUAGES, OFFERINGS } from "@/data/puja";
import { dayInfo, inr, istToday, newBookingId, usePujaBookings, type PujaBooking } from "@/lib/puja";
import { LaunchNote, SectionHead, Wrap, usePujaTitle } from "@/components/puja/PujaShell";
import { RitualArt } from "@/components/puja/PujaArt";
import { Field, Success } from "./PujaBook";
import { cn } from "@/lib/utils";

const PHONE = /^[+\d][\d\s-]{8,15}$/;

function Hero({ eyebrow, title, sub, art }: { eyebrow: string; title: string; sub: string; art: React.ReactNode }) {
  return (
    <section className="pj-night overflow-hidden pb-12 pt-16">
      <Wrap className="grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
        <div className="pj-rise">
          <p className="pj-eyebrow">{eyebrow}</p>
          <h1 className="mt-3 font-display text-5xl font-semibold leading-[1.02] text-[#FFF1DC] md:text-6xl">{title}</h1>
          <p className="mt-4 max-w-xl text-lg text-[#FFF1DC]/72">{sub}</p>
        </div>
        <div className="pj-rise mx-auto w-full max-w-xs" style={{ animationDelay: ".1s" }}>{art}</div>
      </Wrap>
    </section>
  );
}

/* ───────── Chadhava ───────── */

export function Chadhava() {
  usePujaTitle("Chadhava offerings");
  const { add } = usePujaBookings();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [name, setName] = useState(""), [gotra, setGotra] = useState(""), [phone, setPhone] = useState("");
  const [done, setDone] = useState<PujaBooking | null>(null);
  const lines = OFFERINGS.filter((o) => qty[o.id]);
  const total = lines.reduce((s, o) => s + o.price * qty[o.id], 0);
  const bump = (id: string, d: number) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(11, (q[id] ?? 0) + d)) }));
  if (done) return <Success b={done} />;

  const submit = () => {
    if (!lines.length) return toast.error("Choose at least one offering.");
    if (name.trim().length < 2 || !PHONE.test(phone.trim())) return toast.error("Add your name and a valid phone number.");
    const b: PujaBooking = {
      id: newBookingId("chadhava"), createdAt: new Date().toISOString(), type: "chadhava", title: lines.length === 1 ? lines[0].name : `${lines.length} offerings`,
      people: [{ name: name.trim(), gotra: gotra.trim() || "Kashyap" }], addons: [], lines: lines.map((o) => `${o.name} × ${qty[o.id]} · ${o.deity}, ${o.day} · ${inr(o.price * qty[o.id])}`),
      contact: { name: name.trim(), phone: phone.trim() }, total, status: "Requested · awaiting confirmation",
    };
    add(b); setDone(b); window.scrollTo({ top: 0 }); toast.success("Offering request saved");
  };

  return (
    <>
      <Hero eyebrow="Chadhava" title="A single offering, made in your name" sub="Choose what to offer and we arrange it at a temple or ghat on that deity's day, with your name spoken as it is given. A photo or short video is sent once it is done." art={<RitualArt symbol="lotus" tone="lotus" className="aspect-square w-full rounded-full ring-1 ring-[#F6CF6A]/30" />} />
      <section className="pj-paper py-12">
        <Wrap className="grid gap-8 lg:grid-cols-[1fr_21rem]">
          <div>
            <SectionHead eyebrow="Offerings" title="Choose your offerings" sub="Each is offered on the next day traditionally kept for that deity." />
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {OFFERINGS.map((o) => {
                const n = qty[o.id] ?? 0;
                return (
                  <li key={o.id} className={cn("pj-card flex overflow-hidden transition-shadow", n > 0 && "ring-2 ring-[#F7B32B]")}>
                    <RitualArt symbol={o.symbol} tone={o.tone} className="w-24 shrink-0 sm:w-28" />
                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-xs font-semibold text-[#B3261E]">{o.deity} · {o.day}</p>
                      <h3 className="font-display text-xl font-semibold leading-tight">{o.name}</h3>
                      <p className="mt-1 text-xs text-[#3B1408]/65">{o.line}</p>
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <span className="text-sm"><span className="font-display text-xl font-semibold">{inr(o.price)}</span> <span className="text-[#3B1408]/55">/ {o.unit}</span></span>
                        {n === 0 ? (
                          <button onClick={() => bump(o.id, 1)} className="btn-outline-ember !px-3 !py-1.5 text-sm"><Plus className="h-4 w-4" /> Add</button>
                        ) : (
                          <span className="flex items-center gap-1 rounded-full bg-[#7A1A0E] p-1 text-[#FFF1DC]">
                            <button onClick={() => bump(o.id, -1)} aria-label={`One less ${o.name}`} className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/15"><Minus className="h-4 w-4" /></button>
                            <span className="w-5 text-center text-sm font-bold" aria-live="polite">{n}</span>
                            <button onClick={() => bump(o.id, 1)} aria-label={`One more ${o.name}`} className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/15"><Plus className="h-4 w-4" /></button>
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <aside>
            <div className="pj-card sticky top-[calc(var(--pj-top)+1.5rem)] p-5">
              <h2 className="flex items-center gap-2 font-display text-2xl font-semibold"><ShoppingBasket className="h-5 w-5 text-[#B3261E]" aria-hidden /> Your thali</h2>
              {lines.length ? (
                <ul className="mt-3 space-y-1.5 text-sm">{lines.map((o) => <li key={o.id} className="flex justify-between gap-2"><span>{o.name} × {qty[o.id]}</span><span>{inr(o.price * qty[o.id])}</span></li>)}</ul>
              ) : <p className="mt-2 text-sm text-[#3B1408]/60">Nothing added yet.</p>}
              <div className="mt-3 flex items-end justify-between border-t border-[#7A2A0C]/10 pt-3"><span className="text-sm font-semibold">Indicative total</span><span className="font-display text-3xl font-semibold">{inr(total)}</span></div>
              <div className="mt-4 space-y-3">
                <Field label="Name to offer in"><input className="pj-field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
                <Field label="Gotra (optional)" hint="Left blank, Kashyap is used."><input className="pj-field" value={gotra} onChange={(e) => setGotra(e.target.value)} /></Field>
                <Field label="WhatsApp / phone"><input className="pj-field" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" /></Field>
              </div>
              <button onClick={submit} className="btn-marigold mt-4 w-full">Send offering request</button>
              <LaunchNote className="mt-4" />
            </div>
          </aside>
        </Wrap>
      </section>
    </>
  );
}

/* ───────── Pandit at home ───────── */

const SLOTS = ["Early morning", "Morning", "Afternoon", "Evening", "Priest's muhurat"];

export function Pandit() {
  usePujaTitle("Pandit at home");
  const { add } = usePujaBookings();
  const groups = useMemo(() => [...new Set(HOME_RITES.map((r) => r.group))], []);
  const [rite, setRite] = useState("");
  const [f, setF] = useState({ city: "", language: "Hindi", date: "", slot: "Priest's muhurat", area: "", name: "", phone: "", notes: "" });
  const [done, setDone] = useState<PujaBooking | null>(null);
  const r = HOME_RITES.find((x) => x.id === rite);
  const { y, m, d } = istToday();
  const min = dayInfo(y, m, d + 3).key;
  if (done) return <Success b={done} />;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const submit = () => {
    if (!r) return toast.error("Choose a ceremony first.");
    if (!f.city) return toast.error("Choose your city.");
    if (f.name.trim().length < 2 || !PHONE.test(f.phone.trim())) return toast.error("Add your name and a valid phone number.");
    const online = f.city.startsWith("Online");
    const b: PujaBooking = {
      id: newBookingId("pandit"), createdAt: new Date().toISOString(), type: "pandit", title: `${r.name} · pandit at home`, date: f.date || undefined,
      people: [], addons: [], wish: f.notes.trim() || undefined,
      lines: [`${f.city} · ${f.language}`, `${f.date ? f.date : "Date to suggest"} · ${f.slot}`, `${r.pandits} ${r.pandits === 1 ? "pandit" : "pandits"} · ${r.hours}`, "Samagri list sent on confirmation"],
      contact: { name: f.name.trim(), phone: f.phone.trim() }, address: online ? undefined : f.area.trim() || undefined, total: r.from, status: "Requested · matching a pandit",
    };
    add(b); setDone(b); window.scrollTo({ top: 0 }); toast.success("Pandit request saved");
  };

  return (
    <>
      <Hero eyebrow="Pandit at home" title="A pandit for your ceremony" sub="From a griha pravesh to a wedding. Tell us the ceremony, your city, the date and the language you'd like, and we match a pandit and send the samagri list ahead of time." art={<RitualArt symbol="kalash" tone="turmeric" className="aspect-square w-full rounded-full ring-1 ring-[#F6CF6A]/30" />} />
      <section className="pj-paper py-12">
        <Wrap className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-10">
            {groups.map((g) => (
              <div key={g}>
                <h2 className="pj-eyebrow">{g}</h2>
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {HOME_RITES.filter((x) => x.group === g).map((x) => (
                    <li key={x.id}>
                      <button onClick={() => setRite(x.id)} aria-pressed={rite === x.id} className={cn("pj-card flex h-full w-full items-start gap-3 p-3 text-left transition-shadow", rite === x.id && "ring-2 ring-[#EE8A12]")}>
                        <RitualArt symbol={x.symbol} tone={x.tone} className="h-16 w-16 shrink-0 rounded-xl" />
                        <span className="flex-1">
                          <span className="block font-display text-xl font-semibold leading-tight">{x.name}</span>
                          <span className="block text-xs text-[#3B1408]/65">{x.line}</span>
                          <span className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-[#3B1408]/55">
                            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />{x.hours}</span>
                            <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" aria-hidden />{x.pandits}</span>
                            <span className="font-semibold text-[#7A1A0E]">from {inr(x.from)}</span>
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <aside>
            <div className="pj-card sticky top-[calc(var(--pj-top)+1.5rem)] space-y-3 p-5">
              <h2 className="font-display text-2xl font-semibold">{r ? r.name : "Choose a ceremony"}</h2>
              {r && <p className="text-sm text-[#3B1408]/65">{r.pandits} {r.pandits === 1 ? "pandit" : "pandits"} · {r.hours} · from {inr(r.from)} including dakshina</p>}
              <Field label="City"><span className="relative block"><MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3B1408]/40" /><select className="pj-field !pl-9" value={f.city} onChange={set("city")}><option value="">Select</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></span></Field>
              <Field label="Language"><span className="relative block"><Languages className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3B1408]/40" /><select className="pj-field !pl-9" value={f.language} onChange={set("language")}>{LANGUAGES.map((c) => <option key={c}>{c}</option>)}</select></span></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date" hint="Blank: we suggest a muhurat"><input type="date" min={min} className="pj-field" value={f.date} onChange={set("date")} /></Field>
                <Field label="Time"><select className="pj-field" value={f.slot} onChange={set("slot")}>{SLOTS.map((c) => <option key={c}>{c}</option>)}</select></Field>
              </div>
              {!f.city.startsWith("Online") && <Field label="Area / locality"><input className="pj-field" value={f.area} onChange={set("area")} placeholder="e.g. Kothrud, Pune" /></Field>}
              <Field label="Your name"><input className="pj-field" value={f.name} onChange={set("name")} autoComplete="name" /></Field>
              <Field label="WhatsApp / phone"><input className="pj-field" value={f.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" /></Field>
              <Field label="Anything we should know? (optional)"><textarea className="pj-field min-h-16" value={f.notes} onChange={set("notes")} placeholder="Family traditions, number of guests…" /></Field>
              <button onClick={submit} className="btn-marigold w-full">Request a pandit</button>
              <LaunchNote />
            </div>
          </aside>
        </Wrap>
      </section>
    </>
  );
}
