import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock, Hash, MapPin, Search, Users, X } from "lucide-react";
import { FAQS, GOALS, INCLUDED, KINDS, PACKAGES, PUJAS, PUJA_BY_SLUG, VENUES, packagePrice, processSteps, type Goal, type PujaKind } from "@/data/puja";
import { closesAt, dayInfo, inr, istToday, keyToDay, longDate, nextDates, shortDate, tithiLine, type PDay } from "@/lib/puja";
import { BASE, Countdown, Empty, KindBadge, LaunchNote, PujaCard, SectionHead, Wrap, usePujaTitle } from "@/components/puja/PujaShell";
import { RitualArt, TONES } from "@/components/puja/PujaArt";
import { cn } from "@/lib/utils";

const SORTS = [["soon", "Soonest"], ["price", "Price: low to high"], ["name", "A to Z"]] as const;

/* ───────── List ───────── */

export function PujaList() {
  usePujaTitle("All pujas and homams");
  const [sp, setSp] = useSearchParams();
  const q = sp.get("q") ?? "", kind = sp.get("kind") ?? "", goal = sp.get("goal") ?? "", deity = sp.get("deity") ?? "", city = sp.get("city") ?? "", sort = sp.get("sort") ?? "soon";
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); };
  const nexts = useMemo(() => new Map(PUJAS.map((p) => [p.slug, nextDates(p, 1)[0]])), []);
  const deities = useMemo(() => [...new Set(PUJAS.map((p) => p.deity))].sort(), []);
  const cities = useMemo(() => [...new Set(PUJAS.map((p) => VENUES[p.venue].city))].sort(), []);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const r = PUJAS.filter((p) =>
      (!kind || p.kind === kind) && (!goal || p.goals.includes(goal as Goal)) && (!deity || p.deity === deity) && (!city || VENUES[p.venue].city === city) &&
      (!t || `${p.name} ${p.deity} ${p.line} ${p.occasion}`.toLowerCase().includes(t)));
    const when = (s: string) => nexts.get(s)?.sunrise.getTime() ?? Number.MAX_SAFE_INTEGER - 1;
    return r.sort((a, b) => sort === "price" ? a.price - b.price : sort === "name" ? a.name.localeCompare(b.name) : when(a.slug) - when(b.slug));
  }, [q, kind, goal, deity, city, sort, nexts]);
  const active = [kind, goal, deity, city, q].filter(Boolean).length;
  const g = GOALS.find((x) => x.id === goal);

  return (
    <>
      <section className="pj-night pb-12 pt-16">
        <Wrap>
          <p className="pj-eyebrow">The catalogue</p>
          <h1 className="mt-3 font-display text-5xl font-semibold text-[#FFF1DC] md:text-6xl">{g ? g.name : "Pujas & Homams"}</h1>
          <p className="mt-3 max-w-2xl text-[#FFF1DC]/70">{g ? `${g.line}. ` : ""}{PUJAS.length} rites across {Object.keys(VENUES).length} temple cities, each on the date its tradition sets.</p>
          <label className="relative mt-7 block max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3B1408]/50" aria-hidden />
            <span className="sr-only">Search pujas</span>
            <input value={q} onChange={(e) => set("q", e.target.value)} placeholder="Search by name, deity or occasion" className="pj-field rounded-full !py-3.5 !pl-12 text-base" />
          </label>
        </Wrap>
      </section>
      <section className="pj-paper py-10">
        <Wrap>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Kind">
            <button className="pj-chip" data-on={!kind} onClick={() => set("kind", "")}>All</button>
            {KINDS.map((k) => <button key={k.id} className="pj-chip" data-on={kind === k.id} title={k.line} onClick={() => set("kind", kind === k.id ? "" : k.id)}>{k.id === "Path" ? "Path (recitation)" : k.id === "Homam" ? "Homam (fire)" : k.id}</button>)}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([["goal", "Intention", goal, GOALS.map((x) => [x.id, x.name])], ["deity", "Deity", deity, deities.map((d) => [d, d])], ["city", "City", city, cities.map((c) => [c, c])], ["sort", "Sort", sort, SORTS.map((s) => [s[0], s[1]])]] as [string, string, string, string[][]][]).map(([k, label, val, opts]) => (
              <label key={k} className="text-xs font-semibold uppercase tracking-wider text-[#3B1408]/60">
                {label}
                <select value={val} onChange={(e) => set(k, e.target.value === "soon" && k === "sort" ? "" : e.target.value)} className="pj-field mt-1 font-sans text-sm normal-case tracking-normal">
                  {k !== "sort" && <option value="">Any</option>}
                  {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between text-sm text-[#3B1408]/65">
            <span>{list.length} {list.length === 1 ? "rite" : "rites"}</span>
            {active > 0 && <button onClick={() => setSp({}, { replace: true })} className="inline-flex items-center gap-1 font-semibold text-[#B3261E] hover:underline"><X className="h-4 w-4" /> Clear filters</button>}
          </div>
          {list.length ? (
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((p) => <PujaCard key={p.slug} puja={p} day={nexts.get(p.slug)} />)}
            </div>
          ) : (
            <Empty title="No rite matches those filters"><button onClick={() => setSp({}, { replace: true })} className="btn-outline-ember mt-5">Clear filters</button></Empty>
          )}
          <LaunchNote className="mt-8" />
        </Wrap>
      </section>
    </>
  );
}

/* ───────── Detail ───────── */

function tomorrowKey(offset = 2) {
  const { y, m, d } = istToday();
  return dayInfo(y, m, d + offset).key;
}

export function DatePicker({ dates, value, onChange, choose }: { dates: PDay[]; value: string; onChange: (k: string) => void; choose: boolean }) {
  if (choose) {
    return (
      <label className="block text-sm font-semibold">
        Choose your date
        <input type="date" value={value} min={tomorrowKey()} onChange={(e) => onChange(e.target.value)} className="pj-field mt-1.5" />
        {value && <span className="mt-1.5 block text-xs font-normal text-[#3B1408]/60">{longDate(keyToDay(value))} · {tithiLine(keyToDay(value))}. A priest suggests the best muhurat on this day.</span>}
      </label>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Date">
      {dates.map((d) => (
        <button key={d.key} role="radio" aria-checked={value === d.key} onClick={() => onChange(d.key)}
          className={cn("rounded-xl border px-3 py-2.5 text-left transition-colors", value === d.key ? "border-[#7A1A0E] bg-[#7A1A0E] text-[#FFF1DC]" : "border-[#7A2A0C]/20 bg-[#FFFDF8] hover:border-[#B3261E]/60")}>
          <span className="block font-display text-lg font-semibold leading-tight">{shortDate(d)}</span>
          <span className={cn("block text-[0.7rem]", value === d.key ? "text-[#F6CF6A]" : "text-[#3B1408]/55")}>{tithiLine(d)}</span>
        </button>
      ))}
    </div>
  );
}

export function PackagePicker({ slug, value, onChange }: { slug: string; value: string; onChange: (id: string) => void }) {
  const p = PUJA_BY_SLUG.get(slug)!;
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Package">
      {PACKAGES.map((k) => (
        <button key={k.id} role="radio" aria-checked={value === k.id} onClick={() => onChange(k.id)}
          className={cn("relative rounded-xl border p-3 text-left transition-colors", value === k.id ? "border-[#EE8A12] bg-[#F7B32B]/15 ring-2 ring-[#F7B32B]/50" : "border-[#7A2A0C]/20 bg-[#FFFDF8] hover:border-[#B3261E]/50")}>
          <span className="flex items-center justify-between">
            <span className="font-semibold">{k.name}</span>
            <span className="font-display text-xl font-semibold">{inr(packagePrice(p, k))}</span>
          </span>
          <span className="mt-0.5 block text-xs text-[#3B1408]/60">{k.extra}</span>
          {value === k.id && <Check className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full bg-[#EE8A12] p-0.5 text-white" />}
        </button>
      ))}
    </div>
  );
}

export function PujaDetail() {
  const { slug = "" } = useParams();
  return <DetailPage key={slug} slug={slug} />;
}

function DetailPage({ slug }: { slug: string }) {
  const p = PUJA_BY_SLUG.get(slug);
  usePujaTitle(p?.name ?? "Puja not found");
  const nav = useNavigate();
  const dates = useMemo(() => (p ? nextDates(p, 8) : []), [p]);
  const choose = !!p && "choose" in p.rule;
  const [date, setDate] = useState(() => dates[0]?.key ?? "");
  const [pkg, setPkg] = useState("single");
  if (!p) return <Wrap className="py-24"><Empty title="We couldn't find that puja"><Link to={`${BASE}/pujas`} className="btn-marigold mt-5">See all pujas</Link></Empty></Wrap>;

  const v = VENUES[p.venue];
  const k = PACKAGES.find((x) => x.id === pkg)!;
  const price = packagePrice(p, k);
  const day = date ? keyToDay(date) : undefined;
  const open = !!day && closesAt(day).getTime() > Date.now();
  const book = () => nav(`${BASE}/book/${p.slug}?date=${date}&pkg=${pkg}`);
  const related = PUJAS.filter((x) => x.slug !== p.slug && (x.deity === p.deity || x.goals.some((g) => p.goals.includes(g)))).slice(0, 3);
  const sections = [["about", "About"], ["benefits", "Benefits"], ["process", "Process"], ["venue", "Venue"], ["packages", "Packages"], ["faqs", "FAQs"]];
  const t = TONES[p.tone];

  return (
    <>
      <section className="pj-night pb-14 pt-14">
        <Wrap>
          <Link to={`${BASE}/pujas`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FFF1DC]/70 hover:text-[#F7B32B]"><ArrowLeft className="h-4 w-4" /> All pujas</Link>
          <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_1.05fr]">
            <div className="pj-rise">
              <div className="relative overflow-hidden rounded-[1.75rem] ring-1 ring-[#F6CF6A]/25">
                <RitualArt symbol={p.symbol} tone={p.tone} className="aspect-[16/11] w-full" />
                <KindBadge kind={p.kind} className="absolute left-4 top-4" />
              </div>
              {p.mantra && (
                <figure className="pj-card-dark mt-4 p-5 text-center">
                  <p className="pj-deva text-3xl text-[#F7B32B]">{p.mantra.dev}</p>
                  <p className="mt-1 text-sm italic text-[#FFF1DC]/85">{p.mantra.roman}</p>
                  <figcaption className="mt-1 text-xs text-[#FFF1DC]/60">{p.mantra.meaning}</figcaption>
                </figure>
              )}
            </div>
            <div className="pj-rise" style={{ animationDelay: ".1s" }}>
              <p className="pj-eyebrow">{p.deity} · {p.occasion}</p>
              <h1 className="mt-3 font-display text-5xl font-semibold leading-[1.02] text-[#FFF1DC] md:text-6xl">{p.name}</h1>
              <p className="mt-3 text-lg text-[#FFF1DC]/75">{p.line}</p>
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#FFF1DC]/75">
                <li className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-[#F7B32B]" aria-hidden />{v.city}, {v.region}</li>
                <li className="flex items-center gap-1.5"><Users className="h-4 w-4 text-[#F7B32B]" aria-hidden />{p.priests} priests</li>
                <li className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-[#F7B32B]" aria-hidden />{p.duration}</li>
                {p.count && <li className="flex items-center gap-1.5"><Hash className="h-4 w-4 text-[#F7B32B]" aria-hidden />{p.count}</li>}
              </ul>
              <div className="mt-7 rounded-2xl bg-[#FFF6E6] p-5 text-[#3B1408] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 font-semibold"><CalendarDays className="h-4 w-4 text-[#B3261E]" aria-hidden /> {choose ? "Pick a date" : "Next dates"}</h2>
                  {day && open && !choose && <Countdown day={day} />}
                </div>
                <div className="mt-3"><DatePicker dates={dates} value={date} onChange={setDate} choose={choose} /></div>
                <h2 className="mt-5 flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-[#B3261E]" aria-hidden /> Who is it for?</h2>
                <div className="mt-3"><PackagePicker slug={p.slug} value={pkg} onChange={setPkg} /></div>
                <div className="mt-5 flex items-center justify-between gap-4">
                  <span><span className="block text-xs text-[#3B1408]/55">Indicative price</span><span className="font-display text-3xl font-semibold">{inr(price)}</span></span>
                  <button onClick={book} disabled={!open} className="btn-marigold">Book this puja <ArrowRight className="h-4 w-4" /></button>
                </div>
                {!open && <p className="mt-2 text-xs text-[#B3261E]">{choose ? "Choose a date at least two days ahead." : "Pick a date to continue."}</p>}
              </div>
            </div>
          </div>
        </Wrap>
      </section>

      <nav className="sticky top-[var(--pj-top)] z-30 border-b border-[#7A2A0C]/10 bg-[#FFF6E6]/90 backdrop-blur" aria-label="On this page">
        <Wrap className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
          {sections.map(([id, l]) => <a key={id} href={`#${id}`} className="shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold text-[#5A1D0A]/80 hover:bg-[#7A1A0E]/8 hover:text-[#7A1A0E]">{l}</a>)}
        </Wrap>
      </nav>

      <div className="pj-paper pb-28 pt-4 lg:pb-16">
        <Wrap className="grid gap-12 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-14">
            <section id="about" className="scroll-mt-40 pt-8">
              <SectionHead eyebrow="About" title={`About the ${p.kind.toLowerCase()}`} />
              <div className="mt-4 space-y-4 text-[1.05rem] leading-relaxed text-[#3B1408]/80">{p.about.map((x) => <p key={x.slice(0, 20)}>{x}</p>)}</div>
            </section>
            <section id="benefits" className="scroll-mt-40">
              <SectionHead eyebrow="In tradition" title="Why families offer it" sub="What scripture and custom associate with this rite. It is an act of devotion, not a guarantee of any result." />
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {p.benefits.map((b) => (
                  <div key={b.t} className="pj-card p-5" style={{ borderTop: `3px solid ${t.a}` }}>
                    <h3 className="font-display text-xl font-semibold">{b.t}</h3>
                    <p className="mt-1.5 text-sm text-[#3B1408]/70">{b.d}</p>
                  </div>
                ))}
              </div>
            </section>
            <section id="process" className="scroll-mt-40">
              <SectionHead eyebrow="Process" title="What the priests will do" />
              <ol className="mt-6 space-y-0">
                {processSteps(p).map((s, i, a) => (
                  <li key={s.t} className="relative flex gap-4 pb-6">
                    {i < a.length - 1 && <span className="absolute left-[1.05rem] top-9 h-[calc(100%-2rem)] w-px bg-gradient-to-b from-[#EE8A12] to-[#B3261E]/20" aria-hidden />}
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#7A1A0E] font-display text-lg font-bold text-[#F7B32B]">{i + 1}</span>
                    <div className="pt-1"><h3 className="font-semibold">{s.t}</h3><p className="text-sm text-[#3B1408]/70">{s.d}</p></div>
                  </li>
                ))}
              </ol>
            </section>
            <section id="venue" className="scroll-mt-40">
              <SectionHead eyebrow="Venue" title={v.city} />
              <div className="pj-card mt-5 flex flex-col gap-4 overflow-hidden sm:flex-row">
                <RitualArt symbol="diya" tone="ember" className="h-40 w-full sm:h-auto sm:w-48" />
                <div className="p-5">
                  <p className="text-[#3B1408]/80">{v.line}</p>
                  <p className="mt-3 text-sm text-[#3B1408]/65">The rite is performed by Vedic priests at a temple or ghat in {v.city}. We confirm the exact temple and the priest's name with your booking and print both on your receipt.</p>
                </div>
              </div>
            </section>
            <section id="packages" className="scroll-mt-40">
              <SectionHead eyebrow="Packages" title="What every booking includes" />
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {INCLUDED.map((x) => <li key={x} className="flex gap-2 text-[#3B1408]/80"><Check className="mt-0.5 h-5 w-5 shrink-0 text-[#3F7A2C]" aria-hidden />{x}</li>)}
              </ul>
              <div className="mt-6"><PackagePicker slug={p.slug} value={pkg} onChange={setPkg} /></div>
              <LaunchNote className="mt-4" />
            </section>
            <section id="faqs" className="scroll-mt-40">
              <SectionHead eyebrow="FAQs" title="Common questions" />
              <dl className="mt-5 divide-y divide-[#7A2A0C]/10">
                {FAQS.slice(0, 5).map(([q, a]) => <div key={q} className="py-4"><dt className="font-semibold">{q}</dt><dd className="mt-1 text-sm text-[#3B1408]/70">{a}</dd></div>)}
              </dl>
            </section>
          </div>
          <aside className="hidden lg:block">
            <div className="pj-card sticky top-[calc(var(--pj-top)+4.5rem)] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#3B1408]/55">Your selection</p>
              <p className="mt-1 font-display text-2xl font-semibold">{p.name}</p>
              <p className="mt-1 text-sm text-[#3B1408]/70">{day ? `${longDate(day)} · ${tithiLine(day)}` : "Choose a date"}</p>
              <p className="text-sm text-[#3B1408]/70">{k.name} · {k.people} {k.people === 1 ? "name" : "names"}</p>
              <p className="mt-3 font-display text-3xl font-semibold">{inr(price)}</p>
              <button onClick={book} disabled={!open} className="btn-marigold mt-4 w-full">Book this puja</button>
              <p className="mt-3 text-center text-xs text-[#3B1408]/55">No payment now. We confirm first.</p>
            </div>
          </aside>
        </Wrap>

        {related.length > 0 && (
          <Wrap className="mt-16">
            <SectionHead eyebrow="You may also consider" title="Related rites" />
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <PujaCard key={r.slug} puja={r} day={nextDates(r, 1)[0]} />)}</div>
          </Wrap>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#F6CF6A]/20 bg-[#1A0805]/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <span className="min-w-0 flex-1 text-[#FFF1DC]">
            <span className="block truncate text-xs text-[#FFF1DC]/60">{day ? shortDate(day) : "Choose a date"} · {k.name}</span>
            <span className="font-display text-2xl font-semibold">{inr(price)}</span>
          </span>
          <button onClick={book} disabled={!open} className="btn-marigold">Book <ArrowRight className="h-4 w-4" /></button>
        </div>
      </div>
    </>
  );
}
