import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ChakraIcon } from "@/components/studio/ChakraIcon";
import { Link, useSearchParams } from "react-router-dom";
import { Bot, UserRound, Send, Clock, MessageSquare, ShieldCheck, LogOut, ArrowLeft, Home, Hourglass, CheckCircle2, Loader2 } from "lucide-react";
import { BirthForm } from "@/components/forms/BirthForm";
import { EditBirthButton } from "@/components/forms/EditBirthButton";
import { useAuth } from "@/hooks/useAuth";
import { useLang, LANGS } from "@/lib/i18n";
import { api, chartSummary, QUESTION_CATEGORIES, MAX_CATEGORIES, normalizeCategories, FREE_PROMPTS, FREE_MINUTES, type QuestionCategory, type QuotaState } from "@/lib/chat";
import { ASTROLOGERS, personaPrompt, type Astrologer } from "@/data/astrologers";
import { AstrologerSabha, SabhaDisclaimer } from "@/components/chat/AstrologerSabha";
import type { BirthInput } from "@/lib/astro/time";
import { cn } from "@/lib/utils";
import { SignInCard, CreditsNeeded } from "@/components/chat/ChatParts";

type Step = "details" | "mode" | "list" | "ai" | "human";
type Msg = { role: "user" | "assistant"; content: string };
const DRAFT_KEY = "ap.chat.draft";

function useCountdown(endsAt: number | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  return endsAt ? Math.max(0, endsAt - now) : null;
}
const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
const when = (t: number) => new Date(t).toLocaleString(undefined, { hour: "numeric", minute: "2-digit", day: "numeric", month: "short" });

function AiChat({ birth, categories, firstQuestion, astro }: { birth: BirthInput; categories: QuestionCategory[]; firstQuestion: string; astro: Astrologer | null }) {
  const { user, getToken } = useAuth();
  const { lang } = useLang();
  const langName = LANGS.find((l) => l.code === lang)?.label ?? "English";
  const chart = useMemo(() => {
    try { return chartSummary(birth); } catch { return ""; }
  }, [birth]);
  const category = categories.length ? categories.join(", ") : "General guidance";
  const [quota, setQuota] = useState<QuotaState | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState(firstQuestion);
  const [sending, setSending] = useState(false);
  const [ended, setEnded] = useState<null | "time" | "prompts">(null);
  const endRef = useRef<HTMLDivElement>(null);

  const active = quota?.state === "active" ? quota : null;
  const left = useCountdown(active?.endsAt ?? null);
  useEffect(() => {
    if (active && left === 0) setEnded("time");
  }, [active, left]);

  const refresh = useCallback(async () => {
    setLoading(true);
    const r = await api<QuotaState & { message?: string }>("/chat/status", await getToken());
    if (r.ok) setQuota(r.data);
    else setErr((r.data as { message?: string }).message ?? "Could not check your allowance.");
    setLoading(false);
  }, [getToken]);

  useEffect(() => {
    if (user) void refresh();
  }, [user, refresh]);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [messages, sending]);

  const start = async () => {
    setLoading(true);
    setErr(null);
    const r = await api<QuotaState & { message?: string }>("/chat/start", await getToken(), { method: "POST", body: "{}" });
    setQuota(r.data);
    setLoading(false);
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || sending || !active || ended) return;
    const next: Msg[] = [...messages, { role: "user", content: q }];
    setMessages(next);
    setInput("");
    setSending(true);
    setErr(null);
    const r = await api<{ reply?: string; error?: string; message?: string; reason?: "time" | "prompts"; promptsLeft?: number; endsAt?: number; credits?: number }>(
      "/chat/message",
      await getToken(),
      { method: "POST", body: JSON.stringify({ sessionId: active.sessionId, chart, category, persona: astro ? personaPrompt(astro) : "", lang: langName, messages: next }) },
    );
    setSending(false);
    if (r.status === 402) {
      setEnded(r.data.reason ?? "prompts");
      setMessages(messages);
      setInput(q);
      return;
    }
    if (!r.ok || !r.data.reply) {
      setErr(r.data.message ?? "Something went wrong. Your prompt was not counted.");
      setMessages(messages);
      setInput(q);
      if (typeof r.data.promptsLeft === "number") setQuota({ ...active, promptsLeft: r.data.promptsLeft });
      return;
    }
    setMessages([...next, { role: "assistant", content: String(r.data.reply) }]);
    const pl = r.data.promptsLeft ?? 0;
    setQuota({ ...active, promptsLeft: pl });
    if (pl <= 0) setEnded("prompts");
  };

  if (!chart) return <p role="alert" className="py-8 text-center text-magenta">We couldn't read those birth details. Please go back and check the date, time and place.</p>;
  if (!user) return <SignInCard reason="The free AI astrologer needs a Google sign-in so each person gets one fair free session a day." />;
  if (loading && !quota) return <p className="flex items-center justify-center gap-2 py-10 text-plum/70"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Checking your free allowance…</p>;

  if (quota?.state === "available") {
    return (
      <div className="card-cream p-5 text-center">
        {astro ? <img loading="lazy" decoding="async" src={astro.img} alt="" className="mx-auto h-20 w-20 rounded-2xl object-cover ring-2 ring-gold/60 ring-offset-2" /> : <ChakraIcon className="mx-auto h-8 w-8 text-saffron"  />}
        <h2 className="mt-2 font-display text-2xl font-semibold text-plum">{astro ? <span>{astro.name} is ready</span> : <span>Your free session is ready</span>}</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-plum/75">{FREE_PROMPTS} questions or {FREE_MINUTES} minutes, whichever comes first. The timer starts when you begin.</p>
        <button type="button" onClick={() => void start()} disabled={loading} className="btn-saffron mx-auto mt-4">Start free session</button>
        {err && <p role="alert" className="mt-3 text-sm text-magenta">{err}</p>}
      </div>
    );
  }
  if (quota?.state === "ip_blocked") {
    return <CreditsNeeded title="Free session already used on this network" body={`Same IP used already today — come back after 24 hrs (from ${when(quota.resetAt)}) for your free ${FREE_MINUTES}-minute session, or purchase credits.`} />;
  }
  if (quota?.state === "used") {
    return <CreditsNeeded title="Today's free session is used" body={`Your next free session opens ${when(quota.resetAt)}. To keep chatting now, you'll need credits.`} />;
  }
  if (!active) return <p role="alert" className="py-8 text-center text-magenta">{err ?? "Could not start the chat."}</p>;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-xl bg-cosmic px-3 py-2 text-sm text-cream">
        {astro && <img loading="lazy" decoding="async" src={astro.img} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-gold" />}
        <span className="mr-auto flex items-center gap-1.5"><MessageSquare className="h-4 w-4 text-gold" aria-hidden /> <span>{ended ? 0 : active.promptsLeft} of {FREE_PROMPTS} left</span></span>
        <span className={cn("flex items-center gap-1.5 tabular-nums", left !== null && left < 60000 && "text-saffron")}><Clock className="h-4 w-4 text-gold" aria-hidden /> {left !== null ? mmss(left) : "--:--"}</span>
      </div>
      <div className="mt-3 flex-1 space-y-3 overflow-y-auto pb-2" aria-live="polite">
        <div className="rounded-2xl rounded-tl-sm bg-white/80 p-3 text-sm text-plum shadow-sm ring-1 ring-gold/30">
          <p className="font-semibold"><span>Namaste {birth.name ? `${birth.name} Ji` : "Ji"}.</span></p>
          <p className="mt-1 text-plum/80"><span>{astro ? `I'm ${astro.name}, an AI astrologer in the ${astro.title} style.` : "I'm an AI astrologer."}</span> Your chart was calculated by our engine{birth.timeUnknown ? " (birth time unknown, so no Lagna or houses)" : ""}; I'll interpret it for <b>{category.toLowerCase()}</b>. Ask your question below.</p>
        </div>
        {messages.map((m, i) => (
          <div key={i} data-no-translate className={cn("max-w-[88%] whitespace-pre-wrap rounded-2xl p-3 text-sm shadow-sm", m.role === "user" ? "ml-auto rounded-tr-sm bg-plum text-cream" : "rounded-tl-sm bg-white/80 text-plum ring-1 ring-gold/30")}>
            {m.content}
          </div>
        ))}
        {sending && <div className="flex w-fit items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-sm text-plum/70 ring-1 ring-gold/30"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Reading your chart…</div>}
        {err && <p role="alert" className="text-sm text-magenta">{err}</p>}
        {ended && <CreditsNeeded title={ended === "time" ? "Your 8 free minutes are up" : "You've used your 8 free questions"} body="Thank you for chatting. Credits are needed to continue; your next free session opens 24 hours after this one began." />}
        <div ref={endRef} />
      </div>
      {!ended && (
        <form onSubmit={send} className="sticky bottom-0 mt-2 flex items-end gap-2 bg-cream pt-2">
          <label htmlFor="chat-input" className="sr-only">Your question</label>
          <textarea id="chat-input" value={input} onChange={(e) => setInput(e.target.value)} rows={2} maxLength={1000}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
            className="field min-h-[48px] flex-1 resize-none" placeholder="Ask about your chart…" />
          <button type="submit" disabled={sending || !input.trim()} aria-label="Send" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-saffron text-white transition hover:bg-saffron-deep disabled:opacity-50">
            <Send className="h-5 w-5" aria-hidden />
          </button>
        </form>
      )}
      <p className="mt-2 text-center text-[11px] text-plum/55">AI guidance for reflection only — not medical, legal or financial advice. Messages are not stored.</p>
    </div>
  );
}

function HumanQueue({ category, question }: { category: string; question: string }) {
  const { user, getToken } = useAuth();
  const [notify, setNotify] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  if (!user) return <SignInCard reason="Sign in with Google so we can recognise your request when human astrologers open." />;
  const submit = async () => {
    setState("sending");
    const r = await api<{ ok?: boolean }>("/consult/request", await getToken(), { method: "POST", body: JSON.stringify({ category, question, notify }) });
    setState(r.ok ? "done" : "error");
  };
  return (
    <div className="card-cream p-5 text-center">
      {state === "done" ? (
        <>
          <CheckCircle2 className="mx-auto h-9 w-9 text-teal" aria-hidden />
          <h2 className="mt-2 font-display text-2xl font-semibold text-plum">Request queued</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-plum/75">{notify ? `We'll email ${user.email} when human consultations open.` : "We've noted your interest."} No payment has been taken.</p>
        </>
      ) : (
        <>
          <Hourglass className="mx-auto h-8 w-8 text-gold" aria-hidden />
          <h2 className="mt-2 font-display text-2xl font-semibold text-plum">Human astrologers — opening soon</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-plum/75">We're onboarding verified astrologers and haven't opened live consultations yet. Leave a request and we'll keep it for you.</p>
          <label className="mx-auto mt-4 flex max-w-sm items-start gap-2 text-left text-sm text-plum">
            <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="mt-1 h-4 w-4 accent-saffron" />
            Email me at {user.email} when consultations open.
          </label>
          <button type="button" onClick={() => void submit()} disabled={state === "sending"} className="btn-saffron mx-auto mt-4">Queue my request</button>
          {state === "error" && <p role="alert" className="mt-2 text-sm text-magenta">Couldn't save that. Please try again.</p>}
        </>
      )}
    </div>
  );
}

export default function ChatPage() {
  const { user, signOut } = useAuth();
  const draft = useMemo(() => {
    try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null") as { birth: BirthInput; category?: unknown; categories?: unknown; question: string; astroId?: number } | null; } catch { return null; }
  }, []);
  // ?with=ai|human comes from the Consult menu and skips the "choose astrologer" step.
  const [params] = useSearchParams();
  const want = params.get("with");
  const preferred: Step = want === "ai" ? "list" : want === "human" ? "human" : "mode";
  const [step, setStep] = useState<Step>(draft ? preferred : "details");
  useEffect(() => { setStep((s) => (s === "details" ? s : birth ? preferred : "details")); }, [preferred]); // eslint-disable-line react-hooks/exhaustive-deps
  const [birth, setBirth] = useState<BirthInput | null>(draft?.birth ?? null);
  const [categories, setCategories] = useState<QuestionCategory[]>(() => normalizeCategories(draft?.categories ?? draft?.category));
  const [astro, setAstro] = useState<Astrologer | null>(() => ASTROLOGERS.find((a) => a.id === draft?.astroId && a.rate <= 48) ?? null);
  const category = categories.join(", ") || "General guidance";
  const toggleCat = (c: QuestionCategory) =>
    setCategories((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : cur.length >= MAX_CATEGORIES ? cur : [...cur, c]));
  const pick = (a: Astrologer) => { if (a.rate > 48) return; setAstro(a); setStep("ai"); window.scrollTo({ top: 0 }); };
  const [question, setQuestion] = useState(draft?.question ?? "");

  useEffect(() => { document.title = "Chat with an astrologer | Astro Prophecies"; }, []);
  useEffect(() => {
    if (birth) sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ birth, categories, question, astroId: astro?.id }));
  }, [birth, categories, question, astro]);

  const back: Step | null = step === "ai" ? "list" : step === "list" || step === "human" ? "mode" : step === "mode" ? "details" : null;
  const wide = step === "list";

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="band-cosmic relative overflow-hidden px-4 py-3">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-saffron/30 blur-3xl" aria-hidden />
        <div className={cn("relative mx-auto flex items-center gap-3", wide ? "max-w-6xl" : "max-w-xl")}>
          {back ? (
            <button type="button" onClick={() => setStep(back)} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-cream hover:bg-white/20"><ArrowLeft className="h-5 w-5" aria-hidden /></button>
          ) : (
            <Link to="/" aria-label="Astro Prophecies home" title="Astro Prophecies home" className="shrink-0"><img loading="lazy" decoding="async" src="/brand/core-512.webp" alt="" className="h-9 w-9 rounded-full ring-1 ring-gold/60" /></Link>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-semibold leading-tight text-cream">{step === "ai" ? (astro ? astro.name : "Expert Digital Astrologer") : step === "list" ? "Guru Sabha · AI astrologers" : step === "human" ? "Expert Human Astrologer" : "Talk to an astrologer"}</p>
            <p className="truncate text-xs text-cream/70">{user ? `Signed in as ${user.email}` : "Astro Prophecies"}</p>
          </div>
          <Link to="/" aria-label="Astro Prophecies home" title="Astro Prophecies home" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-cream hover:bg-white/20"><Home className="h-4 w-4" aria-hidden /></Link>
          {user && <button type="button" onClick={signOut} aria-label="Sign out" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-cream hover:bg-white/20"><LogOut className="h-4 w-4" aria-hidden /></button>}
        </div>
      </header>

      <main id="main" className={cn("mx-auto flex w-full flex-1 flex-col px-4 py-5", wide ? "max-w-6xl" : "max-w-xl")}>
        <ol className="mx-auto mb-5 flex w-full max-w-xl items-center gap-2 text-xs font-semibold" aria-label="Steps">
          {["Your details", "Choose astrologer", "Chat"].map((s, i) => {
            const idx = step === "details" ? 0 : step === "mode" || step === "list" ? 1 : 2;
            return (
              <li key={s} className="flex flex-1 items-center gap-2" aria-current={i === idx ? "step" : undefined}>
                <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full", i <= idx ? "bg-saffron text-white" : "bg-plum/10 text-plum/50")}>{i + 1}</span>
                <span className={cn("truncate", i <= idx ? "text-plum" : "text-plum/50")}>{s}</span>
              </li>
            );
          })}
        </ol>

        {step === "details" && (
          <div className="space-y-4">
            <div className="card-cream space-y-3 p-4">
              <fieldset>
                <legend className="mb-1 flex w-full items-baseline justify-between gap-2 text-sm font-semibold text-plum">
                  <span>What is your question about?</span>
                  <span className={cn("text-xs font-normal", categories.length >= MAX_CATEGORIES ? "text-saffron-deep" : "text-plum/60")} aria-live="polite">{categories.length}/{MAX_CATEGORIES} chosen</span>
                </legend>
                <div className="grid grid-cols-2 gap-1.5">
                  {QUESTION_CATEGORIES.map((c) => {
                    const on = categories.includes(c);
                    const full = !on && categories.length >= MAX_CATEGORIES;
                    return (
                      <label key={c} className={cn("flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-[13px] leading-tight ring-1 transition", on ? "bg-saffron/10 font-semibold text-plum ring-saffron" : "bg-white/60 text-plum/85 ring-gold/30 hover:ring-saffron/60", full && "cursor-not-allowed opacity-45 hover:ring-gold/30")}>
                        <input type="checkbox" name="chat-cat" value={c} checked={on} disabled={full} onChange={() => toggleCat(c)} className="h-4 w-4 shrink-0 accent-saffron" />
                        <span>{c}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-1 text-xs text-plum/60">Pick up to {MAX_CATEGORIES}. We'll show astrologers strong in these first.</p>
              </fieldset>
              <div>
                <label htmlFor="chat-q" className="mb-1 block text-sm font-semibold text-plum">Your question <span className="font-normal text-plum/60">(optional)</span></label>
                <textarea id="chat-q" className="field min-h-[72px]" maxLength={1000} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. Is this a good year to change jobs?" />
              </div>
            </div>
            <div className="card-cream p-4">
              <p className="mb-3 text-sm font-semibold text-plum">Birth details</p>
              <BirthForm compact ownOnly idPrefix="chat" initial={birth ?? undefined} submitLabel="Continue" onSubmit={(b) => { setBirth(b); setStep(preferred); }} />
            </div>
          </div>
        )}

        {step === "mode" && birth && (
          <div className="space-y-3">
            <p className="text-sm text-plum/75">For <b className="text-plum">{birth.name || "you"}</b> · {birth.date}{birth.timeUnknown ? "" : ` ${birth.time}`} · {birth.place} — <span className="text-plum">{category}</span> <EditBirthButton birth={birth} variant="link" label="Edit" onSave={setBirth} className="ml-1 align-baseline" /></p>
            <button type="button" onClick={() => setStep("list")} className="card-cream group flex w-full items-center gap-4 p-4 text-left ring-saffron transition hover:-translate-y-0.5 hover:ring-2">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-saffron to-magenta text-white shadow-md"><Bot className="h-7 w-7" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-display text-2xl font-semibold text-plum">Expert Digital Astrologer <span className="badge-free">Free</span></span>
                <span className="block text-sm text-plum/75">Choose from {ASTROLOGERS.length} AI astrologers who read your calculated chart. Instant. {FREE_PROMPTS} questions or {FREE_MINUTES} minutes free each day, then credits.</span>
              </span>
            </button>
            <button type="button" onClick={() => setStep("human")} className="card-cream group flex w-full items-center gap-4 p-4 text-left ring-plum transition hover:-translate-y-0.5 hover:ring-2">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-plum text-gold shadow-md"><UserRound className="h-7 w-7" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-display text-2xl font-semibold text-plum">Expert Human Astrologer <span className="rounded-full bg-gold/20 px-2 py-0.5 font-sans text-xs font-bold uppercase tracking-wider text-plum">Opening soon</span></span>
                <span className="block text-sm text-plum/75">Verified astrologers. Queue a request today.</span>
              </span>
            </button>
            <p className="flex items-start gap-2 pt-2 text-xs text-plum/60"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden /> Both options need a Google sign-in. Your chart is calculated on this device; only a text summary is sent to the AI.</p>
          </div>
        )}

        {step === "list" && birth && (
          <>
            {!user && <div className="mx-auto mb-4 w-full max-w-xl"><SignInCard reason="Sign in with Google to start your free daily session with any astrologer below." /></div>}
            <AstrologerSabha categories={categories} onPick={pick} />
          </>
        )}
        {step === "ai" && birth && (
          <div className="flex flex-1 flex-col gap-3">
            {!astro && <button type="button" onClick={() => setStep("list")} className="text-left text-sm font-semibold text-saffron-deep underline">Choose an astrologer first →</button>}
            <AiChat birth={birth} categories={categories} firstQuestion={question} astro={astro} />
            <SabhaDisclaimer className="mt-1" />
          </div>
        )}
        {step === "human" && <HumanQueue category={category} question={question} />}
      </main>
    </div>
  );
}
