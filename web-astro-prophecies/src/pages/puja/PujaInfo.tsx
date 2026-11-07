import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Flame, Printer, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { GLOSSARY, KINDS, PUJAS, PUJA_BY_SLUG, SAMAGRI, UPACHARAS } from "@/data/puja";
import { dayInfo, inr, istToday, keyToDay, longDate, matches, REF, tithiLine, upcomingFestivals, usePujaBookings, vratsOn, type FestDay, type PDay } from "@/lib/puja";
import { BASE, Empty, SectionHead, Wrap, usePujaTitle } from "@/components/puja/PujaShell";
import { DiyaMark, RitualArt } from "@/components/puja/PujaArt";
import { useLocalState } from "@/lib/storage";
import { BookingConfirm } from "@/components/puja/BookingConfirm";
import { cn } from "@/lib/utils";

const MONTHS = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* ───────── Calendar ───────── */

export function PujaCalendar() {
  usePujaTitle("Festival & vrat calendar");
  const t = istToday();
  const [offset, setOffset] = useState(0);
  const fests = useMemo(() => upcomingFestivals(150), []);
  const byKey = useMemo(() => { const m = new Map<string, FestDay[]>(); fests.forEach((f) => m.set(f.day.key, [...(m.get(f.day.key) ?? []), f])); return m; }, [fests]);
  const today = dayInfo(t.y, t.m, t.d);
  const [sel, setSel] = useState(today.key);
  const first = new Date(Date.UTC(t.y, t.m + offset, 1));
  const Y = first.getUTCFullYear(), M = first.getUTCMonth();
  const len = new Date(Date.UTC(Y, M + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const days = useMemo(() => Array.from({ length: len }, (_, i) => dayInfo(Y, M, i + 1)), [Y, M, len]);
  const s = keyToDay(sel);
  const selFests = byKey.get(sel) ?? [];
  const selPujas = PUJAS.filter((p) => matches(p, s));
  const monthFests = fests.filter((f) => f.day.y === Y && f.day.m === M);

  return (
    <>
      <section className="pj-night pb-12 pt-16">
        <Wrap>
          <p className="pj-eyebrow">Calendar</p>
          <h1 className="mt-3 font-display text-5xl font-semibold text-[#FFF1DC] md:text-6xl">Festivals &amp; vrats</h1>
          <p className="mt-3 max-w-2xl text-[#FFF1DC]/72">The coming months from the Panchang, calculated for sunrise at {REF.name}. Festivals observed in the evening or at midnight follow the tithi in force at that hour. Regional calendars can differ by a day; our priests confirm each muhurat.</p>
        </Wrap>
      </section>
      <section className="pj-paper py-10">
        <Wrap className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div className="pj-card p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <button onClick={() => setOffset(offset - 1)} disabled={offset === 0} className="grid h-10 w-10 place-items-center rounded-full hover:bg-[#7A1A0E]/8 disabled:opacity-30" aria-label="Previous month"><ChevronLeft className="h-5 w-5" /></button>
              <h2 className="font-display text-3xl font-semibold">{MONTHS.format(first)}</h2>
              <button onClick={() => setOffset(offset + 1)} disabled={offset >= 4} className="grid h-10 w-10 place-items-center rounded-full hover:bg-[#7A1A0E]/8 disabled:opacity-30" aria-label="Next month"><ChevronRight className="h-5 w-5" /></button>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[0.7rem] font-bold uppercase tracking-wider text-[#3B1408]/50">{WD.map((w) => <div key={w}>{w}</div>)}</div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {Array.from({ length: lead }, (_, i) => <div key={`l${i}`} />)}
              {days.map((d) => {
                const f = byKey.get(d.key);
                const v = vratsOn(d);
                const on = d.key === sel, isToday = d.key === today.key;
                const full = d.tithi === 14, nm = d.tithi === 29;
                return (
                  <button key={d.key} onClick={() => setSel(d.key)} aria-pressed={on} aria-label={`${longDate(d)}, ${tithiLine(d)}${f ? ", " + f.map((x) => x.f.name).join(", ") : ""}`}
                    className={cn("relative flex aspect-square flex-col items-center justify-start rounded-xl p-1 text-left transition-colors sm:aspect-[1/1.05] sm:p-1.5",
                      on ? "bg-[#7A1A0E] text-[#FFF1DC]" : f ? "bg-[#B3261E]/10 hover:bg-[#B3261E]/20" : "hover:bg-[#F7B32B]/15",
                      isToday && !on && "ring-2 ring-[#EE8A12]")}>
                    <span className="font-display text-lg font-semibold leading-none sm:text-xl">{d.d}</span>
                    <span className={cn("mt-0.5 hidden text-[0.6rem] leading-tight sm:block", on ? "text-[#F6CF6A]" : "text-[#3B1408]/55")}>{full ? "Purnima" : nm ? "Amavasya" : d.tithiName}</span>
                    <span className="absolute bottom-1 flex gap-0.5">
                      {full && <span className="h-1.5 w-1.5 rounded-full border border-[#EE8A12] bg-[#FFF6E6]" />}
                      {nm && <span className="h-1.5 w-1.5 rounded-full bg-[#1A0805]" />}
                      {v.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-[#EE8A12]" />}
                      {f && <span className="h-1.5 w-1.5 rounded-full bg-[#B3261E]" />}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#3B1408]/60">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#B3261E]" />Festival</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#EE8A12]" />Vrat</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full border border-[#EE8A12]" />Purnima</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#1A0805]" />Amavasya</span>
            </div>
          </div>
          <div className="space-y-4">
            <div className="pj-card overflow-hidden">
              <div className="pj-night p-5">
                <p className="pj-eyebrow">{s.key === today.key ? "Today" : "Selected day"}</p>
                <p className="mt-1 font-display text-3xl font-semibold">{longDate(s)}</p>
                <p className="text-sm text-[#FFF1DC]/70">{tithiLine(s)} · {s.paksha} paksha</p>
              </div>
              <div className="space-y-4 p-5">
                {selFests.map(({ f, month }) => (
                  <div key={f.id}>
                    <p className="font-display text-2xl font-semibold text-[#B3261E]">{f.name}</p>
                    <p className="text-sm text-[#3B1408]/70">{f.line} <span className="text-[#3B1408]/50">({month})</span></p>
                    {f.at && f.at !== "sunrise" && <p className="mt-1 text-xs text-[#3B1408]/55">Observed {f.at === "evening" ? "in the evening" : "at midnight"}; the date follows the tithi at that hour.</p>}
                  </div>
                ))}
                {vratsOn(s).length > 0 && <p className="text-sm"><span className="font-semibold">Vrat: </span>{vratsOn(s).map((v) => v.name).join(", ")}</p>}
                {selPujas.length ? (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#3B1408]/55">Pujas held on this day</p>
                    <ul className="mt-2 space-y-1.5">{selPujas.map((p) => <li key={p.slug}><Link to={`${BASE}/p/${p.slug}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 font-semibold hover:bg-[#F7B32B]/15">{p.name}<ArrowRight className="h-4 w-4 text-[#B3261E]" /></Link></li>)}</ul>
                  </div>
                ) : !selFests.length && <p className="text-sm text-[#3B1408]/60">No scheduled puja on this day. Rites marked “your date” can be booked for any day.</p>}
              </div>
            </div>
            <div className="pj-card p-5">
              <h2 className="font-display text-2xl font-semibold">This month</h2>
              {monthFests.length ? (
                <ul className="mt-3 divide-y divide-[#7A2A0C]/10">
                  {monthFests.map(({ f, day }) => (
                    <li key={f.id + day.key}><button onClick={() => setSel(day.key)} className="flex w-full items-baseline gap-3 py-2 text-left hover:text-[#B3261E]"><span className="w-8 font-display text-2xl font-semibold text-[#B3261E]">{day.d}</span><span className="flex-1 font-semibold">{f.name}</span><span className="text-xs text-[#3B1408]/50">{tithiLine(day)}</span></button></li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-sm text-[#3B1408]/60">No major festivals listed this month.</p>}
            </div>
          </div>
        </Wrap>
      </section>
    </>
  );
}

/* ───────── Guide ───────── */

export function PujaGuide() {
  usePujaTitle("Puja guide");
  const [have, setHave] = useLocalState<string[]>("ap.puja.samagri.v1", []);
  const toc = [["kinds", "Kinds of rite"], ["upachara", "The 16 offerings"], ["sankalp", "Sankalp & gotra"], ["home", "A home puja"], ["samagri", "Samagri checklist"], ["glossary", "Glossary"]];
  return (
    <>
      <section className="pj-night pb-12 pt-16">
        <Wrap className="grid items-center gap-8 md:grid-cols-[1.5fr_1fr]">
          <div>
            <p className="pj-eyebrow">Puja guide</p>
            <h1 className="mt-3 font-display text-5xl font-semibold text-[#FFF1DC] md:text-6xl">Understand what is done for you</h1>
            <p className="mt-3 max-w-2xl text-[#FFF1DC]/72">A short, plain guide to Vedic worship: the kinds of rite, the steps a priest follows, what the sankalp says, and how to keep a simple practice at home. No booking needed for any of it.</p>
          </div>
          <svg viewBox="0 0 200 120" className="mx-auto w-full max-w-xs" aria-hidden>
            {[30, 60, 90, 120, 150, 170].map((x, i) => <DiyaMark key={x} x={x} y={90 - (i % 2) * 14} s={2} delay={i * 0.3} />)}
          </svg>
        </Wrap>
      </section>
      <nav className="sticky top-[var(--pj-top)] z-30 border-b border-[#7A2A0C]/10 bg-[#FFF6E6]/90 backdrop-blur" aria-label="On this page">
        <Wrap className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
          {toc.map(([id, l]) => <a key={id} href={`#${id}`} className="shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold text-[#5A1D0A]/80 hover:bg-[#7A1A0E]/8 hover:text-[#7A1A0E]">{l}</a>)}
        </Wrap>
      </nav>
      <div className="pj-paper py-12">
        <Wrap className="max-w-4xl space-y-16">
          <section id="kinds" className="scroll-mt-40">
            <SectionHead eyebrow="Kinds of rite" title="Puja, homam, abhishek, jaap, path" />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {KINDS.map((k) => {
                const ex = PUJAS.filter((p) => p.kind === k.id).slice(0, 3);
                return (
                  <div key={k.id} className="pj-card p-5">
                    <h3 className="font-display text-2xl font-semibold">{k.id}</h3>
                    <p className="mt-1 text-sm text-[#3B1408]/70">{k.line}</p>
                    <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">{ex.map((p) => <Link key={p.slug} to={`${BASE}/p/${p.slug}`} className="font-semibold text-[#B3261E] hover:underline">{p.name}</Link>)}</p>
                  </div>
                );
              })}
            </div>
          </section>
          <section id="upachara" className="scroll-mt-40">
            <SectionHead eyebrow="Shodashopachara" title="The sixteen offerings" sub="A full puja honours the deity as a beloved guest, in sixteen courtesies. Shorter pujas use five (panchopachara): fragrance, flowers, incense, lamp and food." />
            <ol className="mt-6 grid gap-2 sm:grid-cols-2">
              {UPACHARAS.map((u, i) => (
                <li key={u.n} className="flex gap-3 rounded-xl border border-[#7A2A0C]/12 bg-[#FFFBF3] p-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#7A1A0E] font-display text-base font-bold text-[#F7B32B]">{i + 1}</span>
                  <span><span className="block font-semibold">{u.n}</span><span className="text-sm text-[#3B1408]/65">{u.d}</span></span>
                </li>
              ))}
            </ol>
          </section>
          <section id="sankalp" className="scroll-mt-40">
            <SectionHead eyebrow="Sankalp & gotra" title="Why your name is spoken" />
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="space-y-3 text-[1.02rem] leading-relaxed text-[#3B1408]/80">
                <p>Every Vedic rite opens with a sankalp: a formal statement of who is performing it, where, when and why. The priest places the rite in time, naming the era, year, month, fortnight, tithi and weekday, and in place, naming the land and river nearby.</p>
                <p>Then come the names and gotras of the people it is for, and their intention. That is why we ask for them: when the names are read, the rite becomes yours even if you are far away.</p>
                <p>The gotra is a family lineage traced to a Vedic sage and passed down the father's line. A married woman traditionally takes her husband's gotra. If you don't know yours, Kashyap is used.</p>
              </div>
              <figure className="pj-night rounded-2xl p-6">
                <p className="pj-eyebrow">The shape of a sankalp</p>
                <ol className="mt-3 space-y-2 text-sm text-[#FFF1DC]/85">
                  {["Time: the era, year, season, month, paksha, tithi and day", "Place: the land, region and sacred river nearby", "Person: name, gotra and family", "Intention: the wish, said simply", "Rite: “I perform this puja, as best I am able”"].map((x, i) => <li key={x} className="flex gap-2"><span className="font-display text-lg text-[#F7B32B]">{i + 1}</span>{x}</li>)}
                </ol>
              </figure>
            </div>
          </section>
          <section id="home" className="scroll-mt-40">
            <SectionHead eyebrow="At home" title="A five-minute home puja" sub="Worship needs no booking. This is a simple daily practice anyone can keep." />
            <ol className="mt-6 space-y-3">
              {["Choose a clean, quiet corner. The north-east is traditional, but any calm place will do.", "Wash your hands and face, and sit comfortably.", "Light a lamp or candle. Offer a flower, a little water or simply your attention.", "Recite a mantra you know, or pray in your own words.", "Sit in silence for a minute, then put the flame out safely."].map((x, i) => (
                <li key={x} className="pj-card flex items-center gap-4 p-4"><Flame className="h-5 w-5 shrink-0 text-[#EE8A12]" aria-hidden /><span><span className="font-semibold">Step {i + 1}. </span>{x}</span></li>
              ))}
            </ol>
            <Link to="/remedies?r=home-puja" className="mt-4 inline-flex items-center gap-1 font-semibold text-[#B3261E] hover:underline">Open in the Remedies Centre <ArrowRight className="h-4 w-4" /></Link>
          </section>
          <section id="samagri" className="scroll-mt-40">
            <SectionHead eyebrow="Samagri" title="Checklist for a home puja" sub="Tick what you have. Your list is saved on this device." action={have.length > 0 && <button onClick={() => setHave([])} className="btn-outline-ember shrink-0 !py-2 text-sm">Clear ticks</button>} />
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {SAMAGRI.map((g) => (
                <div key={g.group} className="pj-card p-5">
                  <h3 className="font-display text-xl font-semibold">{g.group}</h3>
                  <ul className="mt-3 space-y-2">
                    {g.items.map((it) => {
                      const on = have.includes(it);
                      return (
                        <li key={it}>
                          <button onClick={() => setHave(on ? have.filter((x) => x !== it) : [...have, it])} aria-pressed={on} className="flex w-full items-start gap-2 text-left text-sm">
                            <span className={cn("mt-0.5 grid h-[1.1rem] w-[1.1rem] shrink-0 place-items-center rounded border", on ? "border-[#3F7A2C] bg-[#3F7A2C] text-white" : "border-[#7A2A0C]/35")}>{on && <Check className="h-3 w-3" />}</span>
                            <span className={cn(on && "text-[#3B1408]/50 line-through")}>{it}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            <Link to="/shop/c/puja" className="mt-4 inline-flex items-center gap-1 font-semibold text-[#B3261E] hover:underline">Puja essentials in the Shop <ArrowRight className="h-4 w-4" /></Link>
          </section>
          <section id="glossary" className="scroll-mt-40">
            <SectionHead eyebrow="Glossary" title="Words you'll meet" />
            <dl className="mt-6 grid gap-x-8 sm:grid-cols-2">
              {GLOSSARY.map(([w, d]) => <div key={w} className="border-b border-[#7A2A0C]/10 py-3"><dt className="font-display text-xl font-semibold">{w}</dt><dd className="text-sm text-[#3B1408]/70">{d}</dd></div>)}
            </dl>
          </section>
        </Wrap>
      </div>
    </>
  );
}

/* ───────── My bookings ───────── */

export function PujaBookings() {
  usePujaTitle("My bookings");
  const { list, update, remove } = usePujaBookings();
  const label = { puja: "Puja", chadhava: "Chadhava", pandit: "Pandit at home" };
  return (
    <>
      <section className="pj-night pb-10 pt-16">
        <Wrap>
          <p className="pj-eyebrow">My bookings</p>
          <h1 className="mt-3 font-display text-5xl font-semibold text-[#FFF1DC]">Your requests</h1>
          <p className="mt-3 max-w-2xl text-[#FFF1DC]/72">Saved on this device only. Our team confirms each request before any payment; cancel any time before you pay.</p>
        </Wrap>
      </section>
      <section className="pj-paper py-10">
        <Wrap className="max-w-4xl">
          {list.length ? (
            <ul className="space-y-4">
              {list.map((b) => {
                const p = b.slug ? PUJA_BY_SLUG.get(b.slug) : undefined;
                const day: PDay | undefined = b.date ? keyToDay(b.date) : undefined;
                const cancelled = b.status === "Cancelled";
                return (
                  <li key={b.id} className={cn("pj-card flex flex-col overflow-hidden sm:flex-row", cancelled && "opacity-60")}>
                    <RitualArt symbol={p?.symbol ?? (b.type === "pandit" ? "kalash" : "lotus")} tone={p?.tone ?? (b.type === "pandit" ? "turmeric" : "lotus")} className="h-24 w-full sm:h-auto sm:w-36" />
                    <div className="flex-1 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-[#B3261E]">{label[b.type]} · <span className="font-mono">{b.id}</span></p>
                          <h2 className="font-display text-2xl font-semibold">{b.title}</h2>
                          {day && <p className="text-sm text-[#3B1408]/65">{longDate(day)} · {tithiLine(day)}</p>}
                        </div>
                        <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", cancelled ? "bg-[#3B1408]/10 text-[#3B1408]/70" : "bg-[#F7B32B]/25 text-[#7A1A0E]")}>{b.status}</span>
                      </div>
                      {b.people.length > 0 && <p className="mt-2 text-sm">Sankalp: {b.people.map((x) => `${x.name} (${x.gotra})`).join(", ")}</p>}
                      <ul className="mt-1 text-sm text-[#3B1408]/70">{b.lines.map((l) => <li key={l}>{l}</li>)}</ul>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="font-display text-2xl font-semibold">{b.type === "pandit" ? "from " : ""}{inr(b.total)}</span>
                        <span className="flex flex-wrap gap-2">
                          {!cancelled && <BookingConfirm b={b} compact />}
                          <button onClick={() => window.print()} className="btn-outline-ember !px-3 !py-1.5 text-sm"><Printer className="h-4 w-4" /> Print</button>
                          {!cancelled ? (
                            <button onClick={() => { update(b.id, { status: "Cancelled" }); toast("Request cancelled"); }} className="btn-outline-ember !px-3 !py-1.5 text-sm"><XCircle className="h-4 w-4" /> Cancel</button>
                          ) : (
                            <button onClick={() => { remove(b.id); toast("Removed"); }} className="btn-outline-ember !px-3 !py-1.5 text-sm"><Trash2 className="h-4 w-4" /> Remove</button>
                          )}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="No bookings yet">
              <p className="mt-2 max-w-sm text-sm text-[#3B1408]/65">When you book a puja, an offering or a pandit, your request appears here with its reference.</p>
              <Link to={`${BASE}/pujas`} className="btn-marigold mt-5">Browse pujas</Link>
            </Empty>
          )}
        </Wrap>
      </section>
    </>
  );
}
