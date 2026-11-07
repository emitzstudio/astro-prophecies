import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Gift, Plus, Printer, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { ADDONS, PACKAGES, PUJA_BY_SLUG, VENUES, packagePrice } from "@/data/puja";
import { closesAt, inr, keyToDay, longDate, newBookingId, nextDates, tithiLine, usePujaBookings, type Person, type PujaBooking } from "@/lib/puja";
import { BASE, Empty, LaunchNote, Wrap, usePujaTitle } from "@/components/puja/PujaShell";
import { RitualArt } from "@/components/puja/PujaArt";
import { BookingConfirm } from "@/components/puja/BookingConfirm";
import { DatePicker, PackagePicker } from "./PujaCatalog";
import { cn } from "@/lib/utils";

const STEPS = ["Date & package", "Sankalp", "Offerings", "Review"];
const KASHYAP = "Kashyap";
const PHONE = /^[+\d][\d\s-]{8,15}$/;

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block text-sm font-semibold text-[#3B1408]", className)}>
      {label}
      <span className="mt-1.5 block font-normal">{children}</span>
      {hint && <span className="mt-1 block text-xs font-normal text-[#3B1408]/55">{hint}</span>}
    </label>
  );
}

export default function PujaBook() {
  const { slug = "" } = useParams();
  const [sp] = useSearchParams();
  const p = PUJA_BY_SLUG.get(slug);
  usePujaTitle(p ? `Book ${p.name}` : "Booking");
  const { add } = usePujaBookings();
  const dates = useMemo(() => (p ? nextDates(p, 8) : []), [p]);
  const choose = !!p && "choose" in p.rule;
  const [step, setStep] = useState(0);
  const [date, setDate] = useState(() => { const d = sp.get("date") ?? ""; return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : dates[0]?.key ?? ""; });
  const [pkg, setPkg] = useState(() => (PACKAGES.some((k) => k.id === sp.get("pkg")) ? sp.get("pkg")! : "single"));
  const [people, setPeople] = useState<(Person & { unknown?: boolean })[]>([{ name: "", gotra: "" }]);
  const [gift, setGift] = useState(false);
  const [giftTo, setGiftTo] = useState("");
  const [giftNote, setGiftNote] = useState("");
  const [wish, setWish] = useState("");
  const [addons, setAddons] = useState<string[]>([]);
  const [contact, setContact] = useState({ name: "", phone: "", email: "" });
  const [address, setAddress] = useState("");
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState<PujaBooking | null>(null);

  if (!p) return <Wrap className="py-24"><Empty title="We couldn't find that puja"><Link to={`${BASE}/pujas`} className="btn-marigold mt-5">See all pujas</Link></Empty></Wrap>;
  if (done) return <Success b={done} />;

  const k = PACKAGES.find((x) => x.id === pkg)!;
  const day = date ? keyToDay(date) : undefined;
  const dateOk = !!day && closesAt(day).getTime() > Date.now();
  const base = packagePrice(p, k);
  const extras = ADDONS.filter((a) => addons.includes(a.id));
  const total = base + extras.reduce((s, a) => s + a.price, 0);
  const prasad = addons.includes("prasad");
  const named = people.filter((x) => x.name.trim());
  const valid = [
    dateOk,
    named.length > 0 && (!gift || giftTo.trim().length > 1),
    true,
    contact.name.trim().length > 1 && PHONE.test(contact.phone.trim()) && (!contact.email || /.+@.+\..+/.test(contact.email)) && (!prasad || address.trim().length > 10) && agree,
  ];
  const why = ["Choose an open date.", gift ? "Add at least one name and the recipient's name." : "Add at least one name for the sankalp.", "", "Fill in your name, a valid phone number" + (prasad ? ", the delivery address" : "") + " and tick the box."];

  const setPerson = (i: number, patch: Partial<Person & { unknown?: boolean }>) => setPeople((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const submit = () => {
    const b: PujaBooking = {
      id: newBookingId("puja"), createdAt: new Date().toISOString(), type: "puja", title: p.name, slug: p.slug, date, pkg,
      people: named.map((x) => ({ name: x.name.trim(), gotra: x.unknown || !x.gotra.trim() ? KASHYAP : x.gotra.trim() })),
      wish: wish.trim() || undefined, addons, lines: [`${k.name} package · ${inr(base)}`, ...extras.map((a) => `${a.name} · ${inr(a.price)}`)],
      gift: gift ? { to: giftTo.trim(), note: giftNote.trim() || undefined } : undefined,
      contact: { name: contact.name.trim(), phone: contact.phone.trim(), email: contact.email.trim() || undefined },
      address: prasad ? address.trim() : undefined, total, status: "Requested · awaiting confirmation",
    };
    add(b);
    setDone(b);
    window.scrollTo({ top: 0 });
    toast.success("Booking request saved");
  };
  const next = () => { if (!valid[step]) { toast.error(why[step]); return; } if (step === 3) submit(); else { setStep(step + 1); window.scrollTo({ top: 0, behavior: "smooth" }); } };

  return (
    <>
      <section className="pj-night pb-10 pt-14">
        <Wrap>
          <Link to={`${BASE}/p/${p.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FFF1DC]/70 hover:text-[#F7B32B]"><ArrowLeft className="h-4 w-4" /> {p.name}</Link>
          <h1 className="mt-3 font-display text-4xl font-semibold text-[#FFF1DC] md:text-5xl">Book {p.name}</h1>
          <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Steps">
            {STEPS.map((s, i) => (
              <li key={s}>
                <button onClick={() => i < step && setStep(i)} disabled={i > step} className="w-full text-left" aria-current={i === step ? "step" : undefined}>
                  <span className={cn("block h-1.5 rounded-full transition-colors", i <= step ? "bg-gradient-to-r from-[#F7B32B] to-[#EE8A12]" : "bg-white/15")} />
                  <span className={cn("mt-2 hidden text-xs font-semibold sm:block", i === step ? "text-[#F7B32B]" : i < step ? "text-[#FFF1DC]/80" : "text-[#FFF1DC]/40")}>{i + 1}. {s}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs font-semibold text-[#F7B32B] sm:hidden">Step {step + 1} of 4 · {STEPS[step]}</p>
        </Wrap>
      </section>

      <section className="pj-paper py-10">
        <Wrap className="grid gap-8 lg:grid-cols-[1fr_21rem]">
          <div className="pj-card p-5 sm:p-7">
            {step === 0 && (
              <div className="space-y-7">
                <div>
                  <h2 className="font-display text-3xl font-semibold">{choose ? "Choose your date" : "Choose a date"}</h2>
                  <p className="mt-1 text-sm text-[#3B1408]/65">{choose ? "This rite can be held on any day. Our priest will suggest the best muhurat." : `Held on ${p.occasion.split(" · ")[0]}. Dates from the Panchang at Ujjain sunrise.`}</p>
                  <div className="mt-4"><DatePicker dates={dates} value={date} onChange={setDate} choose={choose} /></div>
                </div>
                <div>
                  <h2 className="font-display text-3xl font-semibold">Who is it for?</h2>
                  <p className="mt-1 text-sm text-[#3B1408]/65">The package sets how many names are read in the sankalp.</p>
                  <div className="mt-4"><PackagePicker slug={p.slug} value={pkg} onChange={(id) => { setPkg(id); const n = PACKAGES.find((x) => x.id === id)!.people; setPeople((l) => l.slice(0, n)); }} /></div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-3xl font-semibold">Your sankalp</h2>
                  <p className="mt-1 text-sm text-[#3B1408]/65">The priest reads these names and gotras aloud at the start of the rite. Up to {k.people} {k.people === 1 ? "name" : "names"} with the {k.name} package.</p>
                </div>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Booking for">
                  {[[false, User, "For me and my family"], [true, Gift, "As a gift for someone"]].map(([v, I, l]) => {
                    const Icon = I as typeof User;
                    return (
                      <button key={String(v)} role="radio" aria-checked={gift === v} onClick={() => setGift(v as boolean)} className={cn("flex items-center gap-2 rounded-xl border p-3 text-left text-sm font-semibold", gift === v ? "border-[#7A1A0E] bg-[#7A1A0E] text-[#FFF1DC]" : "border-[#7A2A0C]/20 bg-[#FFFDF8]")}>
                        <Icon className="h-4 w-4 shrink-0" aria-hidden /> {l as string}
                      </button>
                    );
                  })}
                </div>
                {gift && (
                  <div className="grid gap-4 rounded-2xl bg-[#F7B32B]/10 p-4 sm:grid-cols-2">
                    <Field label="Recipient's name"><input className="pj-field" value={giftTo} onChange={(e) => setGiftTo(e.target.value)} placeholder="e.g. Sunita Sharma" /></Field>
                    <Field label="A short message (optional)"><input className="pj-field" value={giftNote} maxLength={140} onChange={(e) => setGiftNote(e.target.value)} placeholder="Sent with the recording" /></Field>
                  </div>
                )}
                <ul className="space-y-3">
                  {people.map((x, i) => (
                    <li key={i} className="grid gap-3 rounded-2xl border border-[#7A2A0C]/15 bg-[#FFFDF8] p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                      <Field label={i === 0 ? "Name" : `Name ${i + 1}`}><input className="pj-field" value={x.name} onChange={(e) => setPerson(i, { name: e.target.value })} placeholder="Full name" autoComplete="off" /></Field>
                      <Field label="Gotra">
                        <input className="pj-field disabled:opacity-50" value={x.unknown ? KASHYAP : x.gotra} disabled={x.unknown} onChange={(e) => setPerson(i, { gotra: e.target.value })} placeholder="e.g. Bharadwaj" />
                      </Field>
                      <div className="flex items-center gap-3 sm:pb-2.5">
                        <label className="flex items-center gap-1.5 text-xs font-semibold"><input type="checkbox" checked={!!x.unknown} onChange={(e) => setPerson(i, { unknown: e.target.checked })} className="h-4 w-4 accent-[#B3261E]" /> I don't know</label>
                        {i > 0 && <button onClick={() => setPeople((l) => l.filter((_, j) => j !== i))} aria-label={`Remove name ${i + 1}`} className="rounded-lg p-1.5 text-[#3B1408]/50 hover:bg-[#B3261E]/10 hover:text-[#B3261E]"><Trash2 className="h-4 w-4" /></button>}
                      </div>
                    </li>
                  ))}
                </ul>
                {people.length < k.people && <button onClick={() => setPeople((l) => [...l, { name: "", gotra: "" }])} className="btn-outline-ember !py-2 text-sm"><Plus className="h-4 w-4" /> Add a name</button>}
                <p className="text-xs text-[#3B1408]/55">Not sure of the gotra? Tradition allows Kashyap gotra, as the sage Kashyap is regarded as an ancestor of all.</p>
                <Field label="Your wish (optional)" hint="Spoken in the sankalp in simple words. Kept private, never published.">
                  <textarea className="pj-field min-h-24" value={wish} maxLength={240} onChange={(e) => setWish(e.target.value)} placeholder="e.g. For my mother's recovery after surgery" />
                </Field>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="font-display text-3xl font-semibold">Add offerings</h2>
                <p className="mt-1 text-sm text-[#3B1408]/65">Optional. Each is made on the same day, in the same names.</p>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {ADDONS.map((a) => {
                    const on = addons.includes(a.id);
                    return (
                      <li key={a.id}>
                        <button onClick={() => setAddons((l) => (on ? l.filter((x) => x !== a.id) : [...l, a.id]))} aria-pressed={on}
                          className={cn("flex h-full w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors", on ? "border-[#EE8A12] bg-[#F7B32B]/15 ring-2 ring-[#F7B32B]/40" : "border-[#7A2A0C]/15 bg-[#FFFDF8] hover:border-[#B3261E]/40")}>
                          <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border", on ? "border-[#EE8A12] bg-[#EE8A12] text-white" : "border-[#7A2A0C]/30")}>{on && <Check className="h-3.5 w-3.5" />}</span>
                          <span className="flex-1"><span className="block font-semibold">{a.name}</span><span className="text-xs text-[#3B1408]/60">{a.line}</span></span>
                          <span className="font-display text-lg font-semibold">+{inr(a.price)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-3xl font-semibold">Contact &amp; review</h2>
                  <p className="mt-1 text-sm text-[#3B1408]/65">We use these only to confirm your booking and send the recording.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Your name"><input className="pj-field" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} autoComplete="name" /></Field>
                  <Field label="WhatsApp / phone" hint="With country code if outside India"><input className="pj-field" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="+91 98xxx xxxxx" /></Field>
                  <Field label="Email (optional)" className="sm:col-span-2"><input className="pj-field" type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} autoComplete="email" /></Field>
                  {prasad && <Field label="Prasad delivery address" hint="India only. Include PIN code." className="sm:col-span-2"><textarea className="pj-field min-h-20" value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" /></Field>}
                </div>
                <dl className="divide-y divide-[#7A2A0C]/10 rounded-2xl border border-[#7A2A0C]/15 bg-[#FFFDF8] px-4 text-sm">
                  {[
                    ["Date", day ? `${longDate(day)} · ${tithiLine(day)}` : "—"],
                    ["Venue", `${VENUES[p.venue].city} (temple confirmed with your booking)`],
                    ["Sankalp", named.map((x) => `${x.name} (${x.unknown || !x.gotra ? KASHYAP : x.gotra})`).join(", ")],
                    ...(gift ? [["Gift for", giftTo]] : []),
                    ...(wish ? [["Wish", wish]] : []),
                  ].map(([a, b]) => <div key={a} className="flex gap-4 py-2.5"><dt className="w-20 shrink-0 text-[#3B1408]/55">{a}</dt><dd className="font-medium">{b}</dd></div>)}
                </dl>
                <label className="flex items-start gap-2.5 text-sm">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#B3261E]" />
                  <span>I understand this is a request: the team will confirm the temple, priest and final price before I pay, and a puja is an act of faith with no promised outcome.</span>
                </label>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#7A2A0C]/10 pt-5">
              {step > 0 ? <button onClick={() => setStep(step - 1)} className="btn-outline-ember"><ArrowLeft className="h-4 w-4" /> Back</button> : <span />}
              <button onClick={next} className={cn("btn-marigold", !valid[step] && "opacity-70")}>{step === 3 ? "Send booking request" : "Continue"} <ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>

          <aside>
            <div className="pj-card sticky top-[calc(var(--pj-top)+1.5rem)] overflow-hidden">
              <RitualArt symbol={p.symbol} tone={p.tone} className="h-28 w-full" />
              <div className="p-5">
                <p className="font-display text-2xl font-semibold">{p.name}</p>
                <p className="text-sm text-[#3B1408]/65">{day ? longDate(day) : "Date to choose"} · {VENUES[p.venue].city}</p>
                <ul className="mt-4 space-y-1.5 text-sm">
                  <li className="flex justify-between"><span>{k.name} package</span><span>{inr(base)}</span></li>
                  {extras.map((a) => <li key={a.id} className="flex justify-between text-[#3B1408]/75"><span>{a.name}</span><span>{inr(a.price)}</span></li>)}
                </ul>
                <div className="mt-3 flex items-end justify-between border-t border-[#7A2A0C]/10 pt-3">
                  <span className="text-sm font-semibold">Indicative total</span>
                  <span className="font-display text-3xl font-semibold">{inr(total)}</span>
                </div>
                <LaunchNote className="mt-4" />
              </div>
            </div>
          </aside>
        </Wrap>
      </section>
    </>
  );
}

export function Success({ b }: { b: PujaBooking }) {
  const day = b.date ? keyToDay(b.date) : undefined;
  return (
    <section className="pj-paper py-16">
      <Wrap className="max-w-3xl">
        <div className="pj-card overflow-hidden text-center">
          <div className="pj-night px-6 py-10">
            <CheckCircle2 className="mx-auto h-14 w-14 text-[#F7B32B]" aria-hidden />
            <h1 className="mt-4 font-display text-4xl font-semibold text-[#FFF1DC]">Your request is in</h1>
            <p className="mt-2 text-[#FFF1DC]/75">Reference <span className="font-mono font-bold text-[#F7B32B]">{b.id}</span></p>
          </div>
          <div className="p-6 text-left sm:p-8">
            <p className="font-display text-2xl font-semibold">{b.title}</p>
            {day && <p className="text-sm text-[#3B1408]/65">{longDate(day)} · {tithiLine(day)}</p>}
            {b.people.length > 0 && <p className="mt-2 text-sm">Sankalp: {b.people.map((x) => `${x.name} (${x.gotra})`).join(", ")}</p>}
            <ul className="mt-3 space-y-1 text-sm text-[#3B1408]/75">{b.lines.map((l) => <li key={l}>{l}</li>)}</ul>
            <p className="mt-3 font-display text-2xl font-semibold">Indicative total {inr(b.total)}</p>
            <h2 className="mt-6 font-semibold">What happens next</h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[#3B1408]/75">
              <li>Our team contacts you on {b.contact.phone} within a day.</li>
              <li>We confirm the temple, priest and final price in writing.</li>
              <li>You pay by UPI or bank transfer only after that, or cancel at no cost.</li>
              <li>After the rite you get the recording{b.addons.includes("prasad") ? " and your prasad box" : ""}.</li>
            </ol>
            <BookingConfirm b={b} />
            <p className="mt-4 rounded-xl bg-[#F7B32B]/12 p-3 text-xs text-[#5A1D0A]/80">This request is saved on this device. Keep the reference handy when we get in touch.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={`${BASE}/bookings`} className="btn-marigold">My bookings</Link>
              <button onClick={() => window.print()} className="btn-outline-ember"><Printer className="h-4 w-4" /> Print</button>
              <Link to={BASE} className="btn-outline-ember">Back to Puja &amp; Homam</Link>
            </div>
          </div>
        </div>
      </Wrap>
    </section>
  );
}
