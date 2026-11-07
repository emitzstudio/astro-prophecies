import { useMemo, useState } from "react";
import { ChakraIcon } from "@/components/studio/ChakraIcon";
import { Search, ShieldCheck, Languages, MessageCircle, Phone, Flame, X, Lock } from "lucide-react";
import { ASTROLOGERS, GROUP_LABEL, FREE_MAX_RATE, isFreeAstro, type Astrologer, type AstroGroup } from "@/data/astrologers";
import { FREE_MINUTES, FREE_PROMPTS, type QuestionCategory } from "@/lib/chat";
import { cn } from "@/lib/utils";

type Sort = "match" | "exp" | "low" | "high";
const GROUPS = Object.keys(GROUP_LABEL) as AstroGroup[];

export function SabhaDisclaimer({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl bg-white/70 p-3 text-[13px] leading-snug text-plum/80 ring-1 ring-gold/40", className)}>
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal" aria-hidden />
      <p>
        <b className="text-plum">Every astrologer here is an AI agent.</b> Names, faces and years are character profiles. Each is trained across Jyotish and other occult sciences and tries to be as accurate as possible. Astrology shows direction, not certainty — even seasoned human astrologers are thought to be right around 70–80% of the time — so please don't expect 100%.
      </p>
    </div>
  );
}

export function MotivationBar() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-3">
      <p className="pointer-events-auto flex max-w-2xl items-center gap-2 rounded-full bg-plum/95 px-4 py-2 text-center text-[13px] text-cream shadow-xl ring-1 ring-gold/50 backdrop-blur">
        <Flame className="h-4 w-4 shrink-0 animate-pulse text-saffron" aria-hidden />
        <span><b className="text-gold">A 10-minute chat can show you the next step.</b> Those who try give themselves a chance — try once and see.</span>
      </p>
    </div>
  );
}

function AstroCard({ a, matched, onPick }: { a: Astrologer; matched: number; onPick: (a: Astrologer) => void }) {
  return (
    <li className="group relative flex flex-col rounded-2xl bg-white/85 p-3 shadow-[0_10px_30px_-22px_rgba(90,20,32,0.6)] ring-1 ring-gold/30 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(90,20,32,0.55)] hover:ring-saffron/60">
      <div className="flex gap-3">
        <div className="relative shrink-0">
          <img src={a.img} alt={`Portrait of ${a.name} (AI character)`} loading="lazy" width={68} height={68}
            className="h-[68px] w-[68px] rounded-2xl object-cover ring-2 ring-gold/60 ring-offset-2 ring-offset-white transition group-hover:ring-saffron" />
          <span className="absolute -bottom-1 -right-1 rounded-md bg-cosmic px-1 text-[9px] font-bold uppercase tracking-wider text-cream ring-2 ring-white">AI</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[17px] font-semibold leading-tight text-plum" title={a.name}>{a.name}</p>
          <p className="truncate text-xs text-plum/70">{a.title} · {a.place}</p>
          <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-teal">
            <span className={`h-1.5 w-1.5 rounded-full ${isFreeAstro(a) ? "bg-teal" : "bg-gold"}`} aria-hidden /> {isFreeAstro(a) ? "Available now" : "Paid sessions"} · {a.exp} yrs exp.
          </p>
        </div>
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-1" aria-label="Specialities">
        {a.specs.map((s) => (
          <li key={s} className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-medium text-plum/80 ring-1 ring-gold/30">{s}</li>
        ))}
      </ul>
      <p className="mt-2 flex items-center gap-1 truncate text-[11px] text-plum/60"><Languages className="h-3 w-3 shrink-0" aria-hidden /> {a.langs.join(", ")} · {a.methods.join(", ")}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-2 pt-3">
        <p className="leading-none">
          <span className="font-display text-xl font-bold text-plum">₹{a.rate}</span><span className="text-xs text-plum/60">/min</span>
          {matched > 0 && <span className="ml-1.5 rounded-full bg-saffron/15 px-1.5 py-0.5 align-middle text-[10px] font-bold text-saffron-deep">{matched === 1 ? "Match" : `${matched} matches`}</span>}
        </p>
        <div className="ml-auto flex items-center gap-1.5">
        <button type="button" disabled aria-label={`Call ${a.name} (coming soon)`} title="Voice call: coming soon"
          className="flex cursor-not-allowed items-center gap-1 rounded-full bg-plum/10 px-3 py-1.5 text-sm font-bold text-plum/50 ring-1 ring-plum/15">
          <Phone className="h-4 w-4" aria-hidden /> Call
        </button>
        {isFreeAstro(a) ? (
          <button type="button" onClick={() => onPick(a)} aria-label={`Chat with ${a.name}`}
            className="flex items-center gap-1 rounded-full bg-saffron px-3.5 py-1.5 text-sm font-bold text-white shadow-md shadow-saffron/30 transition hover:bg-saffron-deep active:scale-95">
            <MessageCircle className="h-4 w-4" aria-hidden /> Chat
          </button>
        ) : (
          <button type="button" disabled aria-label={`${a.name} opens with payment`} title="Not part of the free daily chat. Opens with payment."
            className="flex cursor-not-allowed items-center gap-1 rounded-full bg-plum/10 px-3 py-1.5 text-xs font-bold text-plum/60 ring-1 ring-plum/15">
            <Lock className="h-3.5 w-3.5" aria-hidden /> Paid only
          </button>
        )}
        </div>
      </div>
    </li>
  );
}

export function AstrologerSabha({ categories, onPick }: { categories: QuestionCategory[]; onPick: (a: Astrologer) => void }) {
  const [group, setGroup] = useState<AstroGroup | "all">("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("match");
  const [onlyMatch, setOnlyMatch] = useState(categories.length > 0);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const rows = ASTROLOGERS.map((a) => ({ a, m: a.specs.filter((s) => categories.includes(s)).length }))
      .filter(({ a, m }) => (group === "all" || a.group === group) && (!onlyMatch || !categories.length || m > 0))
      .filter(({ a }) => !term || [a.name, a.title, a.place, ...a.langs, ...a.methods, ...a.specs].join(" ").toLowerCase().includes(term));
    const by: Record<Sort, (x: typeof rows[number], y: typeof rows[number]) => number> = {
      match: (x, y) => y.m - x.m || y.a.exp - x.a.exp,
      exp: (x, y) => y.a.exp - x.a.exp,
      low: (x, y) => x.a.rate - y.a.rate,
      high: (x, y) => y.a.rate - x.a.rate,
    };
    return rows.sort(by[sort]);
  }, [categories, group, q, sort, onlyMatch]);

  const faces = ASTROLOGERS.filter((_, i) => i % 9 === 4).slice(0, 8);

  return (
    <div className="space-y-4 pb-20">
      <section className="band-cosmic relative overflow-hidden rounded-3xl px-5 py-6 sm:px-8">
        <div className="pointer-events-none absolute -left-10 bottom-0 h-40 w-40 rounded-full bg-saffron/30 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute right-10 -top-10 h-40 w-40 rounded-full bg-gold/25 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow text-gold">Guru Sabha</p>
            <h2 className="mt-1 font-display text-3xl font-semibold leading-tight text-cream sm:text-4xl">Choose who you'd like to sit with</h2>
            <p className="mt-1 max-w-xl text-sm text-cream/80">{ASTROLOGERS.length} AI astrologers from every corner of India — pandits, sages, monks, mata jis, teachers and researchers. Bring your question with a calm mind.</p>
          </div>
          <div className="flex shrink-0 items-center">
            {faces.map((a) => (
              <img loading="lazy" decoding="async" key={a.id} src={a.img} alt="" className="-ml-3 h-11 w-11 rounded-full object-cover ring-2 ring-cosmic first:ml-0" />
            ))}
          </div>
        </div>
        <p className="relative mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs text-cream ring-1 ring-gold/40">
          <ChakraIcon className="h-3.5 w-3.5 text-gold"  /> Your free daily session — {FREE_PROMPTS} questions or {FREE_MINUTES} minutes — works with astrologers at ₹{FREE_MAX_RATE}/min or less. Higher-rate astrologers open only with payment; nothing is charged today.
        </p>
      </section>

      <SabhaDisclaimer />

      <div className="sticky top-0 z-20 -mx-4 space-y-2 bg-cream/95 px-4 py-2 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-[200px] flex-1">
            <span className="sr-only">Search astrologers</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, city, language, method…" className="field !pl-9" />
          </label>
          <label className="flex items-center gap-2 text-sm text-plum">
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field !w-auto">
              <option value="match">Best match</option>
              <option value="exp">Most experienced</option>
              <option value="low">Rate: low to high</option>
              <option value="high">Rate: high to low</option>
            </select>
          </label>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Tradition">
          {(["all", ...GROUPS] as const).map((g) => (
            <button key={g} type="button" onClick={() => setGroup(g)} aria-pressed={group === g}
              className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1 transition", group === g ? "bg-plum text-cream ring-plum" : "bg-white/70 text-plum/80 ring-gold/40 hover:ring-saffron")}>
              {g === "all" ? "All traditions" : GROUP_LABEL[g]}
            </button>
          ))}
        </div>
        {categories.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-plum/70">
            <button type="button" onClick={() => setOnlyMatch((v) => !v)} aria-pressed={onlyMatch}
              className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ring-1", onlyMatch ? "bg-saffron text-white ring-saffron" : "bg-white/70 text-plum ring-gold/40")}>
              {onlyMatch ? <X className="h-3 w-3" aria-hidden /> : null} Only for: {categories.join(", ")}
            </button>
            <span>{list.length} astrologers</span>
          </p>
        )}
      </div>

      {list.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map(({ a, m }) => <AstroCard key={a.id} a={a} matched={m} onPick={onPick} />)}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-plum/70">No one matches that search. Try another word or tradition.</p>
      )}
      <MotivationBar />
    </div>
  );
}
