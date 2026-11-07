import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Bookmark, BookmarkCheck, Check, ChevronLeft, ChevronRight, LayoutGrid, Link2, List, RefreshCw, Sparkles, Trash2, X } from "lucide-react";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { useLocalState } from "@/lib/storage";
import { useVaultList } from "@/hooks/useAccount";
import {
  CARD_BY_SLUG, DECK, READINGS, READING_BY_ID, SUITS, TOPICS, coinFlip, decodeDraw, encodeDraw, interpret, poolFor, randomInt, shuffleCards,
  type Drawn, type Reading, type Suit, type TarotCard, type Topic,
} from "@/lib/tarot";
import { ArtCredit, BACKS, CardBack, CardFace, FACES, Segmented, TarotNav, TipsCarousel, Toggle, useTarotSettings } from "@/components/tarot/TarotParts";
import { cn } from "@/lib/utils";

const TAROT_DISCLAIMER = "Tarot readings are for reflection and entertainment. They are not predictions and are no substitute for medical, legal, financial or psychological advice.";
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const useDaily = () => useLocalState<{ date: string; code: string } | null>("ap.tarot.daily.v1", null);

interface SavedReading { id: string; reading: string; code: string; at: string; q?: string }
const useSavedReadings = () => useVaultList<SavedReading>("tarot.saved", "Sign in with Google to save this reading. Saved readings are private to your account.");

const resultPath = (r: Reading, d: Drawn[]) => `/tarot/reading/${r.id}?c=${encodeDraw(d)}`;

/* ═════════════════════════ Hub ═════════════════════════ */

export function TarotHub() {
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [view, setView] = useLocalState<"grid" | "list">("ap.tarot.view.v1", "grid");
  const [saved, setSaved] = useSavedReadings();
  const [daily] = useDaily();
  const [settings] = useTarotSettings();
  const shown = READINGS.filter((r) => topic === "all" || r.topic === topic);
  const todayDone = daily?.date === todayKey() ? decodeDraw(daily.code) : null;

  return (
    <PageShell realm="realm-noir" title="Free Tarot Readings" disclaimer={TAROT_DISCLAIMER}>
      <PageHeader title="Free Tarot Readings" crumbs={[]} side={["Shuffle", "Choose", "Reflect"]}
        subtitle="Free, private and ad-free. Choose a reading, pick your own cards from the deck and get a meaning written for each position.">
        <TarotNav />
      </PageHeader>

      <section className="band-cosmic py-10">
        <Container className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <div className="relative overflow-hidden rounded-2xl border border-gold/40 bg-cosmic-deep/60 p-6 sm:p-8">
            <p className="eyebrow text-gold-soft">Our most popular reading</p>
            <h2 className="mt-2 font-display text-4xl font-bold text-cream">Six-Card Snapshot</h2>
            <p className="mt-3 max-w-md text-cream/80 xl:max-w-[55%]">Six Major Arcana cards answer six plain questions: how you see yourself, what you want, what you fear, what helps, what hinders, and where it is heading.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/tarot/read/snapshot" className="btn-saffron">Start my free reading <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/tarot/learn" className="btn-outline-gold">New to tarot?</Link>
            </div>
            <div aria-hidden className="pointer-events-none absolute -bottom-8 right-0 hidden h-48 w-64 xl:block">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="absolute bottom-0 left-1/2 w-20 origin-bottom" style={{ transform: `translateX(-50%) rotate(${(i - 2.5) * 11}deg)` }}>
                  <CardBack design={settings.back} className="drop-shadow-lg" />
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-5 rounded-2xl border border-gold/40 bg-cosmic-deep/60 p-6 sm:p-8">
            <div className="w-24 shrink-0 sm:w-28">
              {todayDone ? <CardFace card={todayDone[0].card} reversed={todayDone[0].reversed} face={settings.face} /> : <CardBack design={settings.back} className="drop-shadow-lg" />}
            </div>
            <div className="min-w-0">
              <p className="eyebrow text-gold-soft">Card of the Day</p>
              <h2 className="mt-1 font-display text-3xl font-bold text-cream">{todayDone ? todayDone[0].card.name : "What does today hold?"}</h2>
              <p className="mt-2 text-sm text-cream/80">{todayDone ? todayDone[0].card.major?.daily ?? todayDone[0].card.advice : "One card each morning with a note for life, love and work. Your card stays the same all day."}</p>
              <Link to={todayDone ? resultPath(READING_BY_ID.get("daily")!, todayDone) : "/tarot/read/daily"} className="btn-saffron mt-4">
                {todayDone ? "Open today's card" : "Draw today's card"} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <Container className="py-12">
        <SectionTitle title="Choose a reading" sub="Every reading is free. Pick a topic or browse them all."
          action={
            <div className="flex gap-1" role="radiogroup" aria-label="View">
              <button role="radio" aria-checked={view === "grid"} aria-label="Grid view" onClick={() => setView("grid")} className={cn("rounded-lg border p-2", view === "grid" ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum")}><LayoutGrid className="h-4 w-4" /></button>
              <button role="radio" aria-checked={view === "list"} aria-label="List view" onClick={() => setView("list")} className={cn("rounded-lg border p-2", view === "list" ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum")}><List className="h-4 w-4" /></button>
            </div>
          } />
        <div className="mt-5"><Segmented<Topic | "all"> label="Topic" value={topic} options={TOPICS} onChange={setTopic} /></div>
        <div className={cn("mt-6", view === "grid" ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-3")}>
          {shown.map((r) => <ReadingTile key={r.id} r={r} list={view === "list"} />)}
        </div>
      </Container>

      {saved.length > 0 && (
        <section className="border-y border-gold/25 bg-gold/5 py-10">
          <Container>
            <SectionTitle title="My saved readings" sub="Private to your account. Nobody else can see them." />
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {saved.map((s) => {
                const r = READING_BY_ID.get(s.reading); const d = decodeDraw(s.code);
                if (!r || !d) return null;
                return (
                  <li key={s.id} className="card-cream flex items-center gap-3 p-3">
                    <div className="flex w-20 shrink-0 -space-x-6">{d.slice(0, 3).map((x, i) => <CardFace key={i} card={x.card} reversed={x.reversed} className="w-9 shrink-0" />)}</div>
                    <Link to={resultPath(r, d)} className="min-w-0 flex-1">
                      <p className="font-semibold text-plum">{r.name}</p>
                      <p className="truncate text-sm text-plum/70">{s.q ? `“${s.q}”` : new Date(s.at).toLocaleDateString()}</p>
                    </Link>
                    <button aria-label={`Delete saved ${r.name}`} onClick={() => setSaved((l) => l.filter((x) => x.id !== s.id))} className="rounded p-1.5 text-plum/60 hover:text-magenta"><Trash2 className="h-4 w-4" /></button>
                  </li>
                );
              })}
            </ul>
          </Container>
        </section>
      )}

      <Container className="py-12">
        <SectionTitle title="Go deeper" sub="Learn what the cards mean and test yourself." />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { to: "/tarot/cards", t: "Card meanings", d: "All 78 cards, upright and reversed, in love, work and as advice.", c: DECK[17] },
            { to: "/tarot/learn", t: "Learn tarot", d: "Eight short lessons, from the structure of the deck to reading a spread.", c: DECK[2] },
            { to: "/tarot/quiz", t: "Three-minute quiz", d: "Ten quick questions. How well do you know the cards?", c: DECK[1] },
            { to: "/software/numerology", t: "Numerology", d: "Find your life path and name numbers, a natural companion to tarot.", c: DECK[10] },
          ].map((x) => (
            <Link key={x.to} to={x.to} className="card-cream group flex gap-4 p-4 transition-transform hover:-translate-y-0.5">
              <CardFace card={x.c} className="w-14 shrink-0" face={settings.face} />
              <div><p className="font-display text-xl font-semibold text-plum group-hover:text-magenta">{x.t}</p><p className="mt-1 text-sm text-plum/75">{x.d}</p></div>
            </Link>
          ))}
        </div>
      </Container>

      <section className="band-cream border-t border-gold/25 py-12">
        <Container className="grid gap-8 lg:grid-cols-3">
          {[
            ["How our readings work", "You choose the reading, we shuffle the deck in your browser using cryptographic randomness, and you pick the cards yourself from a face-down spread. Each card is then read for its exact position, so the same card says something different as 'what you fear' than as 'where this is heading'."],
            ["What tarot can and cannot do", "Tarot is a mirror for thinking. The pictures and their traditional meanings help you look at a situation from new angles. It does not predict fixed events, and it should never replace a doctor, lawyer, counsellor or financial adviser."],
            ["Private by design", "There are no ads or trackers on our tarot pages. Any question you type stays on your device and is never added to links you share. Saving a reading needs a Google sign-in, and saved readings are private to your account."],
          ].map(([t, d]) => <div key={t}><h2 className="font-display text-2xl font-semibold text-plum">{t}</h2><p className="mt-2 text-plum/80">{d}</p></div>)}
        </Container>
        <Container className="mt-8"><ArtCredit /></Container>
      </section>
    </PageShell>
  );
}

function ReadingTile({ r, list }: { r: Reading; list: boolean }) {
  const pool = poolFor(r);
  const sample = [pool[(r.id.length * 7) % pool.length], pool[(r.id.length * 13 + 3) % pool.length], pool[(r.id.length * 5 + 9) % pool.length]].slice(0, Math.min(3, r.positions.length));
  return (
    <Link to={`/tarot/read/${r.id}`} className={cn("card-cream group flex gap-4 p-4 transition-transform hover:-translate-y-0.5", list ? "items-center" : "flex-col")}>
      <div className={cn("flex justify-center", list ? "w-24 shrink-0 -space-x-7" : "-space-x-8 rounded-xl bg-cosmic-deep/90 px-4 py-5")}>
        {sample.map((c, i) => <CardFace key={c.id} card={c} className={cn("shrink-0", list ? "w-11" : "w-16", sample.length === 3 && i === 1 && !list && "-translate-y-2")} />)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-xl font-semibold text-plum group-hover:text-magenta">{r.name}</h3>
          <span className="badge-free">Free</span>
        </div>
        <p className="mt-1 text-sm text-plum/75">{r.tagline}</p>
        <p className="mt-2 text-xs font-medium uppercase tracking-wide text-plum/60">{r.positions.length} {r.positions.length === 1 ? "card" : "cards"} · {r.pool === "major" ? "Major Arcana" : "Full deck"}</p>
      </div>
      {list && <ArrowRight className="h-5 w-5 shrink-0 text-plum/50 group-hover:text-magenta" aria-hidden />}
    </Link>
  );
}

/* ═════════════════════════ Read flow ═════════════════════════ */

interface Slot { card: TarotCard; reversed: boolean }

export function TarotRead() {
  const { id = "" } = useParams();
  const r = READING_BY_ID.get(id);
  if (!r) return <NotFoundReading />;
  return <ReadFlow key={r.id} r={r} />;
}

function ReadFlow({ r }: { r: Reading }) {
  const nav = useNavigate();
  const [settings, setSettings] = useTarotSettings();
  const [daily, setDaily] = useDaily();
  const need = r.positions.length;
  const [deck, setDeck] = useState<{ slots: Slot[]; times: number }>(() => deal(r, settings.reversals));
  const [fanned, setFanned] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [question, setQuestion] = useState("");
  const left = need - picked.length;
  const todayDone = r.id === "daily" && daily?.date === todayKey() ? decodeDraw(daily.code) : null;

  function deal(rd: Reading, rev: boolean) {
    const times = 7 + randomInt(18);
    return { times, slots: shuffleCards(poolFor(rd), times).map((card) => ({ card, reversed: rev && coinFlip() })) };
  }
  const reshuffle = () => { setDeck(deal(r, settings.reversals)); setPicked([]); setFanned(false); };
  useEffect(() => { setDeck(deal(r, settings.reversals)); setPicked([]); /* reshuffle when reversals setting changes */ }, [settings.reversals]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (i: number) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : p.length < need ? [...p, i] : p));
  const finish = () => {
    const drawn = picked.map((i) => deck.slots[i]);
    try { sessionStorage.setItem("ap.tarot.q", JSON.stringify({ code: encodeDraw(drawn), q: question.trim() })); } catch { /* ignore */ }
    if (r.id === "daily") setDaily({ date: todayKey(), code: encodeDraw(drawn) });
    nav(resultPath(r, drawn));
  };

  return (
    <PageShell realm="realm-noir" title={r.name} disclaimer={TAROT_DISCLAIMER}>
      <PageHeader title={r.name} crumbs={[{ label: "Tarot", to: "/tarot" }]} subtitle={<>{r.tagline}. <span className="font-semibold text-cosmic">Free, no sign-up, no ads.</span></>}>
        <TarotNav />
      </PageHeader>

      <section className="band-cosmic relative py-8 sm:py-10">
        <Container>
          {todayDone ? (
            <div className="mx-auto flex max-w-xl flex-col items-center py-6 text-center">
              <div className="w-32"><CardFace card={todayDone[0].card} reversed={todayDone[0].reversed} face={settings.face} /></div>
              <h2 className="mt-5 font-display text-3xl font-semibold text-cream">You have drawn today's card</h2>
              <p className="mt-2 text-cream/80">Today's card is {todayDone[0].card.name}. A new card will be waiting tomorrow.</p>
              <Link to={resultPath(r, todayDone)} className="btn-saffron mt-5">Read today's card <ArrowRight className="h-4 w-4" /></Link>
            </div>
          ) : (
            <>
              <div className="mx-auto max-w-2xl text-center">
                <label htmlFor="tarot-q" className="eyebrow text-gold-soft">Your question (optional)</label>
                <input id="tarot-q" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={140}
                  placeholder={r.id === "yes-no" ? "e.g. Should I apply for the new role?" : "e.g. What do I need to understand right now?"}
                  className="mt-2 w-full rounded-xl border border-gold/50 bg-cream/95 px-4 py-3 text-plum placeholder:text-plum/45 realm-field focus:outline-none focus:ring-2 focus:ring-saffron" />
                <p className="mt-1.5 text-xs text-cream/60">Kept only on this device. Never added to links.</p>
                <p className="mt-5 text-lg text-cream" aria-live="polite">
                  We shuffled the {r.pool === "major" ? "22 Major Arcana" : "78 cards"} {deck.times} times.{" "}
                  {!fanned ? <>Now tap the deck and choose {need} {need === 1 ? "card" : "cards"}, or </> : <>Choose {need} {need === 1 ? "card" : "cards"} that draw your eye, or </>}
                  <button onClick={reshuffle} className="inline-flex items-center gap-1 font-semibold text-gold-soft underline underline-offset-4 hover:text-cream"><RefreshCw className="h-4 w-4" /> shuffle again</button>.
                </p>
              </div>

              {!fanned ? (
                <div className="flex justify-center py-8">
                  <button onClick={() => setFanned(true)} aria-label="Tap the deck to spread the cards" className="group relative h-64 w-40 transition-transform hover:-translate-y-1 focus-visible:-translate-y-1">
                    {[4, 3, 2, 1, 0].map((i) => (
                      <span key={i} className="absolute inset-0" style={{ transform: `translate(${i * 2}px, ${-i * 2}px) rotate(${(i - 2) * 1.2}deg)` }}><CardBack design={settings.back} className="drop-shadow-xl" /></span>
                    ))}
                    <span className="absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-saffron px-4 py-1.5 text-sm font-semibold text-cream shadow-lg group-hover:bg-saffron-deep">Tap the deck</span>
                  </button>
                </div>
              ) : (
                <div className="mt-8">
                  <div className="flex flex-wrap justify-center gap-y-5 pl-5 sm:pl-7" role="group" aria-label={`Face-down cards, choose ${need}`}>
                    {deck.slots.map((s, i) => {
                      const order = picked.indexOf(i);
                      const on = order >= 0;
                      return (
                        <button key={`${deck.times}-${i}`} onClick={() => toggle(i)} aria-pressed={on}
                          aria-label={on ? `Card ${i + 1}, chosen as card ${order + 1}. Tap to put back` : `Face-down card ${i + 1}`}
                          disabled={!on && left === 0}
                          className={cn("rise-in relative -ml-5 w-11 shrink-0 transition-transform duration-200 sm:-ml-7 sm:w-[60px]", on ? "z-10 -translate-y-4" : "hover:-translate-y-2 focus-visible:-translate-y-2 disabled:hover:translate-y-0", !on && left === 0 && "opacity-60")}
                          style={{ animationDelay: `${Math.min(i, 40) * 12}ms`, rotate: `${((i % 9) - 4) * 0.8}deg` }}>
                          <CardBack design={settings.back} className={cn("drop-shadow-md", on && "rounded-[9px] ring-2 ring-saffron ring-offset-2 ring-offset-cosmic-deep")} />
                          {on && <span className="absolute -top-3 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-saffron text-xs font-bold text-cream shadow">{order + 1}</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="sticky bottom-3 z-20 mx-auto mt-8 flex max-w-xl flex-wrap items-center justify-center gap-3 rounded-2xl border border-gold/40 bg-cosmic-deep/90 p-3 backdrop-blur">
                    <div className="flex gap-1.5" aria-hidden>{r.positions.map((_, i) => <span key={i} className={cn("h-2.5 w-2.5 rounded-full", i < picked.length ? "bg-saffron" : "bg-cream/25")} />)}</div>
                    <p className="text-sm font-semibold text-cream" aria-live="polite">{left > 0 ? `Choose ${left} more ${left === 1 ? "card" : "cards"}` : "All cards chosen"}</p>
                    <button className="btn-saffron disabled:cursor-not-allowed disabled:opacity-50" disabled={left > 0} onClick={finish}><Sparkles className="h-4 w-4" /> Get my reading</button>
                    {picked.length > 0 && <button onClick={() => setPicked([])} className="text-sm text-cream/70 underline hover:text-cream">Clear</button>}
                  </div>
                </div>
              )}
            </>
          )}
        </Container>
      </section>

      <Container className="py-8">
        <div className="card-cream flex flex-col gap-5 p-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <p className="eyebrow">Card design</p>
            <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Card back">
              {BACKS.map((b) => (
                <button key={b.id} role="radio" aria-checked={settings.back === b.id} onClick={() => setSettings({ ...settings, back: b.id })}
                  className={cn("flex items-center gap-2 rounded-xl border p-1.5 pr-3 text-sm font-medium text-plum", settings.back === b.id ? "border-plum bg-plum/5" : "border-gold/40 hover:border-plum")}>
                  <span className="w-7"><CardBack design={b.id} /></span>{b.label}{settings.back === b.id && <Check className="h-4 w-4 text-cosmic" />}
                </button>
              ))}
            </div>
            <Segmented label="Card faces" value={settings.face} options={FACES} onChange={(face) => setSettings({ ...settings, face })} />
          </div>
          <div className="flex flex-col gap-3">
            <Toggle checked={settings.reversals} onChange={(reversals) => setSettings({ ...settings, reversals })}>Include reversed cards</Toggle>
            <Toggle checked={settings.calm} onChange={(calm) => setSettings({ ...settings, calm })}>Calm mode (hide tips and notes)</Toggle>
          </div>
        </div>
      </Container>

      {!settings.calm && (
        <Container className="grid gap-6 pb-12 lg:grid-cols-[1fr_1.2fr]">
          <TipsCarousel />
          <section className="card-cream p-6">
            <p className="eyebrow">About this reading</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-plum">{r.name}</h2>
            {r.about.map((p) => <p key={p} className="mt-2 text-plum/80">{p}</p>)}
            <ol className="mt-4 space-y-2">
              {r.positions.map((p, i) => (
                <li key={p.label} className="flex gap-3 text-sm"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cosmic text-xs font-bold text-cream">{i + 1}</span><span><b className="text-plum">{p.label}.</b> <span className="text-plum/75">{p.hint}</span></span></li>
              ))}
            </ol>
          </section>
        </Container>
      )}
    </PageShell>
  );
}

function NotFoundReading() {
  return (
    <PageShell realm="realm-noir" title="Reading not found">
      <PageHeader title="Reading not found" crumbs={[{ label: "Tarot", to: "/tarot" }]} subtitle="That reading does not exist, or the link is incomplete." />
      <Container className="py-12"><Link to="/tarot" className="btn-saffron">See all readings <ArrowRight className="h-4 w-4" /></Link></Container>
    </PageShell>
  );
}

/* ═════════════════════════ Result ═════════════════════════ */

export function TarotResult() {
  const { id = "" } = useParams();
  const [sp] = useSearchParams();
  const r = READING_BY_ID.get(id);
  const code = sp.get("c");
  const drawn = decodeDraw(code);
  const [settings] = useTarotSettings();
  const [saved, setSaved] = useSavedReadings();
  const [copied, setCopied] = useState(false);
  const question = useMemo(() => {
    try { const v = JSON.parse(sessionStorage.getItem("ap.tarot.q") ?? "null") as { code: string; q: string } | null; return v && v.code === code ? v.q : ""; } catch { return ""; }
  }, [code]);
  if (!r || !drawn || drawn.length !== r.positions.length) return <NotFoundReading />;
  const isSaved = saved.some((s) => s.code === code && s.reading === r.id);
  const save = () => {
    if (isSaved) setSaved((l) => l.filter((s) => !(s.code === code && s.reading === r.id)));
    else setSaved((l) => l.some((s) => s.code === code && s.reading === r.id) ? l : [{ id: crypto.randomUUID(), reading: r.id, code: code!, at: new Date().toISOString(), q: question || undefined }, ...l].slice(0, 30));
  };
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };
  const verdict = r.id === "yes-no" ? interpret(drawn[0].card, drawn[0].reversed, "yesno") : null;

  return (
    <PageShell realm="realm-noir" title={`${r.name} reading`} disclaimer={TAROT_DISCLAIMER}>
      <PageHeader title={`Your ${r.name} reading`} crumbs={[{ label: "Tarot", to: "/tarot" }, { label: r.name, to: `/tarot/read/${r.id}` }]}
        subtitle={question ? <>You asked: <i>“{question}”</i></> : r.tagline}>
        <div className="flex flex-wrap gap-2">
          <button onClick={save} className="btn-outline-plum">{isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />} {isSaved ? "Saved" : "Save reading"}</button>
          <button onClick={share} className="btn-outline-plum"><Link2 className="h-4 w-4" /> {copied ? "Link copied" : "Copy link"}</button>
          {r.id !== "daily" && <Link to={`/tarot/read/${r.id}`} className="btn-saffron"><RefreshCw className="h-4 w-4" /> New reading</Link>}
          <Link to="/tarot" className="btn-outline-plum">Other readings</Link>
        </div>
      </PageHeader>

      <section className="band-cosmic py-10">
        <Container>
          {verdict && (
            <div className="mx-auto mb-8 max-w-md text-center">
              <p className="eyebrow text-gold-soft">The cards lean</p>
              <p className={cn("flip-in font-display text-7xl font-bold", verdict.verdict === "yes" ? "text-[#8EE3B5]" : verdict.verdict === "no" ? "text-[#FF9C84]" : "text-gold-soft")}>{verdict.lead}</p>
            </div>
          )}
          {r.layout === "cross" ? <CrossLayout r={r} drawn={drawn} face={settings.face} /> : (
            <div className={cn("mx-auto grid justify-center gap-4", drawn.length === 1 ? "max-w-[180px] grid-cols-1" : drawn.length <= 3 ? "max-w-[560px] grid-cols-3" : drawn.length === 4 ? "max-w-[720px] grid-cols-2 sm:grid-cols-4" : "max-w-[960px] grid-cols-3 sm:grid-cols-6 [&>*:nth-child(n+4)]:col-span-1")}>
              {drawn.map((d, i) => (
                <a key={i} href={`#card-${i + 1}`} className="flip-in group block text-center" style={{ animationDelay: `${i * 120}ms` }}>
                  <CardFace card={d.card} reversed={d.reversed} face={settings.face} eager />
                  <span className="mt-2 block text-xs font-semibold text-gold-soft group-hover:text-cream">{i + 1}. {r.positions[i].label}</span>
                </a>
              ))}
            </div>
          )}
        </Container>
      </section>

      <Container className="py-10">
        <div className="mx-auto max-w-4xl space-y-6">
          {drawn.map((d, i) => {
            const pos = r.positions[i];
            const t = pos.facet === "yesno" ? verdict! : interpret(d.card, d.reversed, pos.facet);
            return (
              <article key={i} id={`card-${i + 1}`} className="card-cream scroll-mt-24 grid gap-5 p-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:p-6">
                <div className="mx-auto w-32 sm:w-full"><CardFace card={d.card} reversed={d.reversed} face={settings.face} /></div>
                <div className="min-w-0">
                  <p className="eyebrow">Card {i + 1}: {pos.label} »</p>
                  <h2 className="mt-1 font-display text-3xl font-semibold text-plum">{d.card.name}{d.reversed && <span className="ml-2 align-middle text-base font-medium text-magenta">reversed</span>}</h2>
                  <p className="mt-1 text-sm text-plum/65">{(d.reversed ? d.card.rkw : d.card.kw).join(" · ")}</p>
                  {t.lead && pos.facet !== "yesno" && <p className="mt-3 rounded-lg bg-cosmic/5 px-3 py-2 text-sm text-plum/85">{t.lead}</p>}
                  {t.paras.map((p, j) => <p key={j} className={cn("mt-3 leading-relaxed", j === 0 ? "text-lg text-plum" : "text-plum/80")}>{p}</p>)}
                  <Link to={`/tarot/card/${d.card.slug}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-cosmic hover:text-magenta">Full meaning of {d.card.name} <ChevronRight className="h-4 w-4" /></Link>
                </div>
              </article>
            );
          })}
          <div className="card-cream p-5 text-sm text-plum/80">
            <p className="font-semibold text-plum">Reflecting on your reading</p>
            <p className="mt-1">Read it through once, then again a little later. Notice which sentence stayed with you; that is usually the part worth thinking about. If a card felt uncomfortable, ask what it might be inviting you to change rather than what it is warning you about.</p>
          </div>
          <ArtCredit />
        </div>
      </Container>
    </PageShell>
  );
}

function CrossLayout({ r, drawn, face }: { r: Reading; drawn: Drawn[]; face: "classic" | "minimal" }) {
  // Grid areas: cross on the left (positions 1-6), staff on the right (7-10).
  const cell: string[] = ["col-start-2 row-start-2", "col-start-2 row-start-2", "col-start-2 row-start-3", "col-start-1 row-start-2", "col-start-2 row-start-1", "col-start-3 row-start-2", "col-start-5 row-start-4", "col-start-5 row-start-3", "col-start-5 row-start-2", "col-start-5 row-start-1"];
  return (
    <div className="mx-auto grid max-w-[460px] grid-cols-[repeat(3,minmax(0,1fr))_12px_minmax(0,1fr)] grid-rows-4 gap-x-3 gap-y-2 sm:gap-x-5">
      {drawn.map((d, i) => (
        <a key={i} href={`#card-${i + 1}`} className={cn("flip-in relative block", cell[i], i === 1 && "z-10 flex items-center justify-center", i === 2 && "row-span-1")} style={{ animationDelay: `${i * 90}ms` }} title={`${i + 1}. ${r.positions[i].label}`}>
          <div className={cn(i === 1 ? "w-[78%] rotate-90" : "w-full")}><CardFace card={d.card} reversed={d.reversed} face={face} eager /></div>
          <span className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-saffron text-[10px] font-bold text-cream shadow">{i + 1}</span>
        </a>
      ))}
    </div>
  );
}

/* ═════════════════════════ Card meanings ═════════════════════════ */

const SUIT_GROUPS: { id: string; label: string; blurb: string; cards: TarotCard[] }[] = [
  { id: "major", label: "Major Arcana", blurb: "The 22 trump cards: life's big lessons and turning points, from The Fool to The World.", cards: DECK.slice(0, 22) },
  ...SUITS.map((s) => ({ id: s.id.toLowerCase(), label: s.id, blurb: s.blurb, cards: DECK.filter((c) => c.suit === s.id) })),
];

export function TarotCards() {
  const { suit } = useParams();
  const [settings] = useTarotSettings();
  const group = suit ? SUIT_GROUPS.find((g) => g.id === suit) : undefined;
  if (suit && !group) return <NotFoundReading />;
  return (
    <PageShell realm="realm-noir" title={group ? `${group.label} card meanings` : "Tarot card meanings"} disclaimer={TAROT_DISCLAIMER}>
      <PageHeader title={group ? group.label : "Tarot card meanings"} crumbs={group ? [{ label: "Tarot", to: "/tarot" }, { label: "Card meanings", to: "/tarot/cards" }] : [{ label: "Tarot", to: "/tarot" }]}
        subtitle={group ? group.blurb : "Step 1: choose a group. Step 2: choose a card to see its meaning upright and reversed, in love and work, and as advice."}>
        <TarotNav />
      </PageHeader>
      <Container className="py-10">
        <div className="mb-8 flex flex-wrap gap-2" role="navigation" aria-label="Card groups">
          {SUIT_GROUPS.map((g) => (
            <Link key={g.id} to={`/tarot/cards/${g.id}`} aria-current={g.id === suit ? "page" : undefined}
              className={cn("rounded-full border px-4 py-2 text-sm font-semibold", g.id === suit ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum hover:border-plum")}>{g.label}</Link>
          ))}
        </div>
        {!group ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {SUIT_GROUPS.map((g, gi) => (
              <Link key={g.id} to={`/tarot/cards/${g.id}`} className="card-cream group flex flex-col p-4 transition-transform hover:-translate-y-0.5">
                <div className="flex justify-center -space-x-8 rounded-xl bg-cosmic-deep/90 py-5">
                  {(gi === 0 ? [g.cards[0], g.cards[19], g.cards[21]] : [g.cards[0], g.cards[12], g.cards[13]]).map((c, i) => <CardFace key={c.id} card={c} face={settings.face} className={cn("w-14 shrink-0", i === 1 && "-translate-y-2")} />)}
                </div>
                <p className="mt-3 font-display text-2xl font-semibold text-plum group-hover:text-magenta">{g.label}</p>
                <p className="mt-1 text-sm text-plum/75">{g.blurb}</p>
                <p className="mt-auto pt-3 text-xs font-semibold uppercase tracking-wide text-cosmic">{g.cards.length} cards »</p>
              </Link>
            ))}
          </div>
        ) : (
          <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
            {group.cards.map((c) => (
              <li key={c.id}>
                <Link to={`/tarot/card/${c.slug}`} className="group block text-center">
                  <CardFace card={c} face={settings.face} className="transition-transform group-hover:-translate-y-1" />
                  <span className="mt-2 block text-sm font-semibold leading-tight text-plum group-hover:text-magenta">{c.name}</span>
                  <span className="block text-xs text-plum/60">{c.kw.slice(0, 2).join(", ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <ArtCredit className="mt-10" />
      </Container>
    </PageShell>
  );
}

const FACET_LABELS: [keyof NonNullable<TarotCard["major"]>, string][] = [["self", "As how you see yourself"], ["want", "As what you want"], ["fear", "As what you fear"], ["help", "As what helps you"], ["hinder", "As what holds you back"], ["outcome", "As the outcome"], ["daily", "As your card of the day"]];

export function TarotCardDetail() {
  const { slug = "" } = useParams();
  const [settings] = useTarotSettings();
  const card = CARD_BY_SLUG.get(slug);
  if (!card) return <NotFoundReading />;
  const idx = DECK.indexOf(card);
  const prev = DECK[(idx + DECK.length - 1) % DECK.length];
  const next = DECK[(idx + 1) % DECK.length];
  const group = card.arcana === "Major" ? SUIT_GROUPS[0] : SUIT_GROUPS.find((g) => g.label === card.suit)!;
  const suitInfo = card.suit ? SUITS.find((s) => s.id === (card.suit as Suit)) : undefined;
  const yn = { yes: "Leans yes", no: "Leans no", maybe: "Not yet / unclear" }[card.yn];
  return (
    <PageShell realm="realm-noir" title={`${card.name} tarot meaning`} disclaimer={TAROT_DISCLAIMER}>
      <PageHeader title={card.name} crumbs={[{ label: "Tarot", to: "/tarot" }, { label: "Card meanings", to: "/tarot/cards" }, { label: group.label, to: `/tarot/cards/${group.id}` }]}
        subtitle={card.arcana === "Major" ? `Major Arcana, card ${card.number}` : `${card.suit} · element of ${suitInfo?.element} · ${suitInfo?.domain}`}>
        <TarotNav />
      </PageHeader>
      <Container className="py-10">
        <div className="grid gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[260px] lg:sticky lg:top-24 lg:self-start">
            <CardFace key={card.id} card={card} face={settings.face} eager className="flip-in" />
            <div className="mt-4 flex items-center justify-between gap-2 text-sm">
              <Link to={`/tarot/card/${prev.slug}`} className="inline-flex items-center gap-1 font-semibold text-plum hover:text-magenta"><ChevronLeft className="h-4 w-4" /> {prev.name}</Link>
              <Link to={`/tarot/card/${next.slug}`} className="inline-flex items-center gap-1 text-right font-semibold text-plum hover:text-magenta">{next.name} <ChevronRight className="h-4 w-4" /></Link>
            </div>
          </div>
          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap gap-2">
              {card.kw.map((k) => <span key={k} className="rounded-full bg-cosmic/10 px-3 py-1 text-sm font-medium text-cosmic">{k}</span>)}
              <span className="rounded-full bg-gold/15 px-3 py-1 text-sm font-medium text-plum">Yes/No: {yn}</span>
            </div>
            <MeaningBlock title="Upright meaning" body={card.upright} />
            <MeaningBlock title="Reversed meaning" body={card.reversed} extra={`Reversed keywords: ${card.rkw.join(", ")}`} />
            <div className="grid gap-5 md:grid-cols-2">
              <MeaningBlock title="In love and relationships" body={card.love} />
              <MeaningBlock title="In work and money" body={card.work} />
            </div>
            <MeaningBlock title="As advice" body={card.advice} />
            {card.major && (
              <section className="card-cream p-5">
                <h2 className="font-display text-2xl font-semibold text-plum">{card.name} in a Six-Card Snapshot</h2>
                <dl className="mt-3 space-y-3">
                  {FACET_LABELS.map(([k, label]) => <div key={k}><dt className="text-sm font-semibold text-cosmic">{label}</dt><dd className="text-plum/85">{card.major![k] as string}</dd></div>)}
                </dl>
              </section>
            )}
            <div className="flex flex-wrap gap-3">
              <Link to={card.arcana === "Major" ? "/tarot/read/snapshot" : "/tarot/read/three-card"} className="btn-saffron">Try a reading <ArrowRight className="h-4 w-4" /></Link>
              <Link to={`/tarot/cards/${group.id}`} className="btn-outline-plum">All {group.label}</Link>
            </div>
            <ArtCredit />
          </div>
        </div>
      </Container>
    </PageShell>
  );
}

function MeaningBlock({ title, body, extra }: { title: string; body: string; extra?: string }) {
  return (
    <section className="card-cream p-5">
      <h2 className="font-display text-2xl font-semibold text-plum">{title}</h2>
      <p className="mt-2 leading-relaxed text-plum/85">{body}</p>
      {extra && <p className="mt-2 text-sm text-plum/60">{extra}</p>}
    </section>
  );
}

/* ═════════════════════════ Learn ═════════════════════════ */

const LESSONS: { id: string; title: string; paras: string[]; cards?: string[] }[] = [
  { id: "deck", title: "1. Meet the deck", cards: ["M0", "Cups1", "Swords10"], paras: [
    "A standard tarot deck has 78 cards in two parts. The 22 Major Arcana are named, numbered picture cards such as The Fool, The Lovers and The World. They stand for big themes and turning points.",
    "The 56 Minor Arcana are split into four suits of fourteen cards: Ace to Ten, then Page, Knight, Queen and King. They describe the everyday situations, moods and people that fill a life.",
  ] },
  { id: "journey", title: "2. The Fool's journey", cards: ["M0", "M10", "M21"], paras: [
    "Read in order, the Major Arcana tell one story. The Fool sets out, meets teachers and partners, faces hardship, loses and rebuilds, and arrives at The World, complete and ready to begin again.",
    "When a Major card appears in a reading, ask which stage of that journey you are in. It usually signals something significant, not a passing mood.",
  ] },
  { id: "suits", title: "3. The four suits", cards: ["Wands1", "Cups1", "Swords1", "Pentacles1"], paras: [
    "Wands (fire) are energy, ambition and creativity. Cups (water) are feelings, love and intuition. Swords (air) are thoughts, words and conflict. Pentacles (earth) are work, money, the body and home.",
    "A reading full of one suit tells you where the action is. Lots of Cups? It is an emotional matter, whatever it looks like on the surface.",
  ] },
  { id: "numbers", title: "4. Numbers and court cards", cards: ["Wands2", "Cups5", "Pentacles10"], paras: [
    "Numbers follow a rhythm in every suit: Aces begin, Twos choose, Threes grow, Fours settle, Fives disrupt, Sixes recover, Sevens test, Eights move, Nines near completion, Tens complete.",
    "Court cards can be people in your life or sides of yourself. Pages are curious learners, Knights are active and sometimes extreme, Queens are mature and inward, Kings are mature and outward.",
  ] },
  { id: "reversals", title: "5. Reversed cards", cards: ["M16", "M17"], paras: [
    "A card that lands upside down is called reversed. Many readers ignore reversals; others read them as the card's energy being blocked, delayed, overdone or turned inward.",
    "On this site reversals are off by default. Switch them on in the card settings when you feel comfortable with the upright meanings.",
  ] },
  { id: "spreads", title: "6. Positions and spreads", cards: ["M2", "M3", "M4"], paras: [
    "A spread gives each card a job. The same card means different things as 'the past' and as 'the outcome'. Always read a card through its position first.",
    "Start with one-card and three-card readings. Move to the Celtic Cross when you can comfortably link cards into a story.",
  ] },
  { id: "story", title: "7. Reading cards together", cards: ["Cups2", "Swords3", "Cups10"], paras: [
    "Look for patterns: repeated suits or numbers, many Major cards, or figures facing towards or away from each other. These connections are often where the real insight is.",
    "Try telling the reading aloud as one short story, beginning with 'Once…'. It is surprisingly effective.",
  ] },
  { id: "practice", title: "8. A daily practice", cards: ["M9", "M14"], paras: [
    "The fastest way to learn is one card a day. Draw it in the morning, read the meaning, and in the evening note where you saw that theme during the day.",
    "Keep a simple journal. After a month you will know many cards by heart, in your own words.",
  ] },
];

export function TarotLearn() {
  const [settings] = useTarotSettings();
  return (
    <PageShell realm="realm-noir" title="Learn tarot" disclaimer={TAROT_DISCLAIMER}>
      <PageHeader title="Learn tarot" crumbs={[{ label: "Tarot", to: "/tarot" }]} subtitle="Eight short lessons, about five minutes each. Read one a day, then test yourself with the quiz.">
        <TarotNav />
      </PageHeader>
      <Container className="grid gap-8 py-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Lessons" className="lg:sticky lg:top-24 lg:self-start">
          <ol className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1">
            {LESSONS.map((l) => <li key={l.id} className="shrink-0"><a href={`#${l.id}`} className="block rounded-lg px-3 py-2 text-sm font-medium text-plum hover:bg-gold/10 hover:text-magenta">{l.title}</a></li>)}
          </ol>
        </nav>
        <div className="space-y-6">
          {LESSONS.map((l) => (
            <article key={l.id} id={l.id} className="card-cream scroll-mt-24 p-6">
              <h2 className="font-display text-3xl font-semibold text-plum">{l.title}</h2>
              {l.cards && <div className="my-4 flex gap-3">{l.cards.map((cid) => { const c = DECK.find((x) => x.id === cid)!; return <Link key={cid} to={`/tarot/card/${c.slug}`} className="w-16 sm:w-20" title={c.name}><CardFace card={c} face={settings.face} /></Link>; })}</div>}
              {l.paras.map((p) => <p key={p} className="mt-3 leading-relaxed text-plum/85">{p}</p>)}
            </article>
          ))}
          <div className="flex flex-wrap gap-3">
            <Link to="/tarot/quiz" className="btn-saffron">Take the quiz <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/tarot/read/daily" className="btn-outline-plum">Draw today's card</Link>
          </div>
          <ArtCredit />
        </div>
      </Container>
    </PageShell>
  );
}

/* ═════════════════════════ Quiz ═════════════════════════ */

interface Q { card: TarotCard; kind: "name" | "meaning"; options: TarotCard[] }
function makeQuiz(): Q[] {
  return shuffleCards(DECK).slice(0, 10).map((card, i) => {
    const others = shuffleCards(DECK.filter((c) => c.id !== card.id)).slice(0, 3);
    return { card, kind: i % 2 ? "meaning" : "name", options: shuffleCards([card, ...others]) };
  });
}

export function TarotQuiz() {
  const [settings] = useTarotSettings();
  const [quiz, setQuiz] = useState<Q[]>(() => makeQuiz());
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>(() => Array(10).fill(null));
  const done = i >= quiz.length;
  const score = answers.filter((a, j) => a === quiz[j]?.card.id).length;
  const restart = () => { setQuiz(makeQuiz()); setI(0); setAnswers(Array(10).fill(null)); };
  const q = quiz[Math.min(i, quiz.length - 1)];
  const chosen = answers[i] ?? null;

  return (
    <PageShell realm="realm-noir" title="Tarot quiz" disclaimer={TAROT_DISCLAIMER}>
      <PageHeader title="Three-minute tarot quiz" crumbs={[{ label: "Tarot", to: "/tarot" }]} subtitle="Ten questions: match each card to its keywords, and each set of keywords to its card.">
        <TarotNav />
      </PageHeader>
      <section className="band-cosmic py-10">
        <Container className="max-w-3xl">
          {done ? (
            <div className="flip-in text-center">
              <p className="eyebrow text-gold-soft">Your score</p>
              <p className="font-display text-7xl font-bold text-cream">{score}<span className="text-3xl text-cream/60"> / 10</span></p>
              <p className="mt-2 text-cream/80">{score >= 9 ? "Superb. You know your deck." : score >= 6 ? "Good work. A few more lessons and you will have them all." : "A fine start. The lessons and a daily card will help these stick."}</p>
              <div className="mt-6 grid grid-cols-5 gap-2 sm:grid-cols-10">
                {quiz.map((x, j) => (
                  <Link key={j} to={`/tarot/card/${x.card.slug}`} className="relative" title={x.card.name}>
                    <CardFace card={x.card} face={settings.face} />
                    <span className={cn("absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full text-cream", answers[j] === x.card.id ? "bg-teal" : "bg-magenta")}>{answers[j] === x.card.id ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}</span>
                  </Link>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button onClick={restart} className="btn-saffron"><RefreshCw className="h-4 w-4" /> Try again</button>
                <Link to="/tarot/learn" className="btn-outline-gold">Review the lessons</Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-[180px_minmax(0,1fr)]">
              <div className="mx-auto w-36 sm:w-full">
                {q.kind === "meaning" ? <CardFace key={q.card.id} card={q.card} face="classic" eager className="flip-in" /> : (
                  <div key={q.card.id} className="flip-in flex aspect-[120/200] flex-col items-center justify-center gap-2 rounded-xl border border-gold/50 bg-cosmic-deep/70 p-4 text-center">
                    {q.card.kw.map((k) => <span key={k} className="font-display text-lg leading-tight text-cream">{k}</span>)}
                  </div>
                )}
              </div>
              <div>
                <p className="eyebrow text-gold-soft">Question {i + 1} of {quiz.length}</p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-cream">{q.kind === "meaning" ? `Which keywords belong to ${q.card.name}?` : "Which card carries these keywords?"}</h2>
                <div className="mt-4 grid gap-2">
                  {q.options.map((o) => {
                    const right = o.id === q.card.id; const mine = chosen === o.id;
                    return (
                      <button key={o.id} disabled={chosen !== null} onClick={() => setAnswers((a) => a.map((x, j) => (j === i ? o.id : x)))}
                        className={cn("rounded-xl border px-4 py-3 text-left font-medium transition-colors",
                          chosen === null ? "border-gold/40 bg-cream/95 text-plum hover:border-saffron" : right ? "border-teal bg-teal text-cream" : mine ? "border-magenta bg-magenta text-cream" : "border-gold/20 bg-cream/60 text-plum/60")}>
                        {q.kind === "name" ? o.name : o.kw.slice(0, 3).join(", ")}
                      </button>
                    );
                  })}
                </div>
                {chosen !== null && (
                  <div className="rise-in mt-4 rounded-xl bg-cream/10 p-4 text-sm text-cream/90">
                    <p><b>{chosen === q.card.id ? "Correct." : `It was ${q.kind === "name" ? q.card.name : q.card.kw.slice(0, 3).join(", ")}.`}</b> {q.card.upright}</p>
                    <button onClick={() => setI(i + 1)} className="btn-saffron mt-3">{i + 1 < quiz.length ? "Next question" : "See my score"} <ArrowRight className="h-4 w-4" /></button>
                  </div>
                )}
              </div>
            </div>
          )}
        </Container>
      </section>
      <Container className="py-8"><ArtCredit /></Container>
    </PageShell>
  );
}
