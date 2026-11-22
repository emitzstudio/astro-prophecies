import { useEffect, useRef, type FormEvent } from "react";
import { ChakraIcon } from "@/components/studio/ChakraIcon";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Clock, Loader2, MessageSquare, Send, ShieldCheck, UserRound } from "lucide-react";
import { PageShell, Container } from "@/components/layout/PageShell";
import { BirthForm } from "@/components/forms/BirthForm";
import { EditBirthButton } from "@/components/forms/EditBirthButton";
import { ChartView } from "@/components/charts/ChartView";
import { vedicBodies } from "@/components/kundli/Sections";
import { SignInCard, CreditsNeeded, RichText } from "@/components/chat/ChatParts";
import { useBirthFromQuery } from "@/lib/useBirth";
import { encodeBirth } from "@/lib/astro/time";
import { FREE_PROMPTS, FREE_MINUTES } from "@/lib/chat";
import { ordinal } from "@/lib/ask";
import { useAskChat, mmss, when } from "@/lib/useAskChat";
import { PLANET_NAMES, SIGNS, VEDIC_PLANETS } from "@/lib/astro/constants";
import { cn } from "@/lib/utils";
import { disclaim } from "@/config/disclaimer";

export default function AskPage() {
  const birth = useBirthFromQuery();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  if (!birth) {
    return (
      <PageShell title="AI prediction">
        <section className="band-cosmic relative overflow-hidden">
          <Container className="py-10">
            <p className="eyebrow text-gold-soft">AI prediction</p>
            <h1 className="mt-1 font-display text-4xl font-semibold text-cream sm:text-5xl">Ask the AI about your chart</h1>
            <p className="mt-2 max-w-xl text-cream/80">Enter your birth details. We calculate the chart on this device, then the AI reads the house or planet you pick.</p>
          </Container>
        </section>
        <Container className="py-8">
          <div className="card-cream mx-auto max-w-xl p-5">
            <BirthForm idPrefix="ask" submitLabel="Continue" onSubmit={(b) => {
              const p = new URLSearchParams(encodeBirth(b));
              ["h", "pl", "ch"].forEach((k) => { const v = params.get(k); if (v) p.set(k, v); });
              navigate(`/ask?${p.toString()}`);
            }} />
          </div>
        </Container>
      </PageShell>
    );
  }
  return <AskInner key={encodeBirth(birth)} />;
}

function AskInner() {
  const birth = useBirthFromQuery()!;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const chat = useAskChat(birth, params);
  const { quota, checking, messages, input, setInput, sending, err, ended, needSignIn, left, promptsLeft, ask } = chat;
  const ctx = chat.ctx!;
  const topic = chat.topic!;
  const user = chat.signedIn;
  const birthQ = encodeBirth(birth);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (messages.length || sending) endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages, sending]);

  const submit = (e: FormEvent) => { e.preventDefault(); void ask(input); };

  const href = (k: "h" | "pl", v: string) => {
    const p = new URLSearchParams(birthQ);
    p.set("ch", "D1");
    p.set(k, v);
    return `/ask?${p.toString()}`;
  };
  const curH = params.get("h");
  const curP = params.get("pl");

  return (
    <PageShell title={`${topic.title} · AI prediction`} disclaimer={disclaim("AI predictions interpret a chart calculated by our engine. They are for reflection only — not medical, legal or financial advice.")}>
      <section className="band-cosmic relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_10%,hsl(var(--saffron)/0.28),transparent_55%),radial-gradient(ellipse_at_10%_100%,hsl(var(--magenta)/0.22),transparent_50%)]" />
        <Container className="relative grid items-center gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:py-10">
          <div className="rise-in">
            <p className="eyebrow flex items-center gap-1.5 text-gold-soft"><ChakraIcon className="h-3.5 w-3.5"  /> {topic.eyebrow}</p>
            <h1 className="mt-1 font-display text-4xl font-semibold leading-tight text-cream sm:text-6xl">{topic.title}</h1>
            <p className="mt-1 font-display text-xl italic text-gold-soft">{topic.theme}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {topic.facts.map((f) => <li key={f} className="rounded-full border border-gold/40 bg-cosmic-deep/50 px-3 py-1 text-sm text-cream/90">{f}</li>)}
            </ul>
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-cream/70">
              <span>For <b className="text-cream">{birth.name || "you"}</b> · {birth.date}{birth.timeUnknown ? " · time unknown" : ` ${birth.time}`} · {birth.place}</span>
              <EditBirthButton birth={birth} variant="link" label="Edit" className="!text-gold-soft" onSave={(b) => { const p = new URLSearchParams(encodeBirth(b)); ["h", "pl"].forEach((k) => { const v = params.get(k); if (v) p.set(k, v); }); navigate(`/ask?${p.toString()}`); }} />
              <Link to={`/kundli?${birthQ}`} className="inline-flex items-center gap-1 font-semibold text-gold-soft hover:underline">Full Kundli <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></Link>
            </p>
          </div>
          <figure className="mx-auto w-full max-w-[340px] rounded-2xl border border-gold/35 bg-cosmic-deep/45 p-3">
            <ChartView style="north" dark bodies={vedicBodies(ctx.chart)} ascSign={ctx.lagnaSign} ascLon={ctx.fromMoon ? null : ctx.chart.ascendant} firstLabel={ctx.fromMoon ? "Chandra Lagna" : "Lagna"} ask="D1" className="aspect-square w-full" />
            <figcaption className="mt-2 text-center text-xs text-cream/65">Double-tap a house or planet to change the question</figcaption>
          </figure>
        </Container>
      </section>

      <nav aria-label="Choose a house or planet" className="sticky top-[var(--nav-h)] z-20 border-b border-gold/30 bg-cream/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1320px] items-center gap-1 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
          <Link to={`/ask?${birthQ}`} aria-current={!curH && !curP ? "page" : undefined} className={cn("shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold", !curH && !curP ? "bg-plum text-cream" : "text-plum/75 hover:bg-plum/10")}>General</Link>
          <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-gold/50" />
          {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((h) => (
            <Link key={h} to={href("h", h)} aria-label={`${ordinal(Number(h))} house`} aria-current={curH === h ? "page" : undefined}
              className={cn("flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full px-2 text-sm font-semibold tabular-nums", curH === h ? "bg-plum text-cream" : "text-plum/75 hover:bg-plum/10")}>
              {h}<span className="sr-only">{` (${SIGNS[(ctx.lagnaSign + Number(h) - 1) % 12]})`}</span>
            </Link>
          ))}
          <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-gold/50" />
          {VEDIC_PLANETS.map((id) => (
            <Link key={id} to={href("pl", id)} aria-current={curP === id ? "page" : undefined}
              className={cn("shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold", curP === id ? "bg-plum text-cream" : "text-plum/75 hover:bg-plum/10")}>
              {PLANET_NAMES[id]}
            </Link>
          ))}
        </div>
      </nav>

      <Container className="grid gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label="Conversation" className="card-cream flex min-h-[520px] flex-col p-4 sm:p-5">
          <div className="flex gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-saffron to-magenta text-white shadow"><ChakraIcon className="h-5 w-5"  /></span>
            <div className="rounded-2xl rounded-tl-sm bg-white/85 p-3 text-sm text-plum shadow-sm ring-1 ring-gold/30">
              <p className="font-semibold">Namaste {birth.name ? `${birth.name} Ji` : "Ji"}.</p>
              <p className="mt-1 text-plum/80">
                {topic.focus ? <>I've opened <b>{topic.title.replace("Your ", "your ")}</b> in your chart. </> : null}
                Pick one of the top questions or write your own. {ctx.fromMoon && "Your birth time is unknown, so houses are counted from the Moon. "}
                You get {FREE_PROMPTS} free questions (or {FREE_MINUTES} minutes) every day.
              </p>
            </div>
          </div>

          <div className="mt-4">
            <p className="eyebrow mb-2 text-saffron-deep">Top questions</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {topic.prompts.map((q) => (
                <li key={q}>
                  <button type="button" onClick={() => void ask(q)} disabled={sending}
                    className="group flex h-full w-full items-start justify-between gap-2 rounded-xl border border-gold/45 bg-white/70 px-3 py-2.5 text-left text-sm font-semibold text-plum transition hover:-translate-y-0.5 hover:border-saffron hover:bg-white hover:shadow-md disabled:opacity-60">
                    {q}
                    <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-saffron transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 flex-1 space-y-3" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i}>
                {m.role === "user" && m.topic && messages.findIndex((x) => x.role === "user") !== i && messages.slice(0, i).reverse().find((x) => x.role === "user")?.topic !== m.topic && (
                  <p className="my-2 text-center text-[11px] font-semibold uppercase tracking-wider text-plum/50">Now asking about {m.topic.replace("Your ", "your ")}</p>
                )}
                <div data-no-translate className={cn("max-w-[88%] whitespace-pre-wrap rounded-2xl p-3 text-[15px] leading-relaxed shadow-sm", m.role === "user" ? "ml-auto rounded-tr-sm bg-plum text-cream" : "rounded-tl-sm bg-white/90 text-plum ring-1 ring-gold/30")}>
                  {m.role === "assistant" ? <RichText text={m.content} /> : m.content}
                </div>
              </div>
            ))}
            {sending && <div className="flex w-fit items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-sm text-plum/70 ring-1 ring-gold/30"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Reading your chart…</div>}
            {err && <p role="alert" className="text-sm text-magenta">{err}</p>}
            <div ref={endRef} />
          </div>

          <div className="mt-4">
            {needSignIn && !user ? (
              <SignInCard title="Sign in for your free questions" reason={`AI predictions need a Google sign-in so everyone gets a fair ${FREE_PROMPTS} free questions a day. Your question is kept for you.`} />
            ) : quota?.state === "ip_blocked" ? (
              <CreditsNeeded title="Free questions already used on this network" body={`This network has used today's free session. It renews at ${when(quota.resetAt)}, or continue with credits.`} />
            ) : quota?.state === "used" ? (
              <CreditsNeeded title="Today's free questions are used" body={`Your next free session opens at ${when(quota.resetAt)}. To keep asking now, choose an option below.`} />
            ) : ended ? (
              <CreditsNeeded title={ended === "time" ? `Your ${FREE_MINUTES} free minutes are up` : `You've used your ${FREE_PROMPTS} free questions`} body="Thank you for asking. To continue now you'll need credits or a plan; your next free session opens 24 hours after this one began." />
            ) : (
              <form onSubmit={submit} className="flex items-end gap-2">
                <label htmlFor="ask-input" className="sr-only">Your question</label>
                <textarea id="ask-input" ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} rows={2} maxLength={1000}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                  className="field min-h-[52px] flex-1 resize-none" placeholder={topic.focus ? `Ask anything about ${topic.title.replace("Your ", "your ")}…` : "Ask anything about your chart…"} />
                <button type="submit" disabled={sending || !input.trim()} aria-label="Send" className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-saffron text-white shadow transition hover:bg-saffron-deep disabled:opacity-50">
                  {sending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
                </button>
              </form>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <div className="band-cosmic rounded-2xl p-4">
            <p className="eyebrow text-gold-soft">Free today</p>
            {user ? (
              checking && !quota ? <p className="mt-2 flex items-center gap-2 text-sm text-cream/75"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Checking…</p> : (
                <div className="mt-2 flex items-end justify-between gap-3">
                  <p className="flex items-baseline gap-1.5 font-display text-4xl font-semibold text-cream"><MessageSquare className="h-5 w-5 self-center text-gold" aria-hidden />{promptsLeft ?? 0}<span className="text-base font-normal text-cream/65">of {FREE_PROMPTS} left</span></p>
                  {left !== null && !ended && <p className={cn("flex items-center gap-1 text-sm tabular-nums text-cream/80", left < 60000 && "text-saffron")}><Clock className="h-4 w-4 text-gold" aria-hidden />{mmss(left)}</p>}
                </div>
              )
            ) : <p className="mt-2 text-sm text-cream/80">{FREE_PROMPTS} questions or {FREE_MINUTES} minutes a day, free with a Google sign-in. The timer starts with your first question.</p>}
          </div>
          <div className="card-cream p-4 text-sm text-plum/80">
            <p className="font-display text-xl font-semibold text-plum">How it works</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              <li>Our engine calculates your chart, today's transits and the facts for the house or planet you chose.</li>
              <li>The AI interprets only those facts; it never recalculates positions.</li>
              <li>After the free questions, continue with credits or a plan, or ask a human astrologer.</li>
            </ol>
            <p className="mt-3 flex items-start gap-2 text-xs text-plum/60"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden /> Only a text summary of your chart is sent. Conversations are not stored.</p>
          </div>
          <Link to="/consult" className="card-cream flex items-center gap-3 p-4 transition hover:-translate-y-0.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-plum text-gold"><UserRound className="h-5 w-5" aria-hidden /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold text-plum">Prefer a person?</span><span className="block text-xs text-plum/65">Consult a verified astrologer</span></span>
            <ArrowRight className="h-4 w-4 text-saffron" aria-hidden />
          </Link>
        </aside>
      </Container>
    </PageShell>
  );
}
