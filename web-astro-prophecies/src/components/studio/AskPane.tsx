// Inline "Ask the AI" for Jyotish Studio: the same sign-in, free quota, countdown, chart
// facts, suggested questions, language and conversation as the /ask page, docked in a pane.
import { useEffect, useRef, type FormEvent } from "react";
import { ChakraIcon } from "@/components/studio/ChakraIcon";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Loader2, MessageSquare, Send, ShieldCheck, X } from "lucide-react";
import { SignInCard, CreditsNeeded, RichText } from "@/components/chat/ChatParts";
import { FREE_PROMPTS, FREE_MINUTES } from "@/lib/chat";
import { ordinal } from "@/lib/ask";
import { mmss, when, type AskChat } from "@/lib/useAskChat";
import { useLang, LANGS, type Lang } from "@/lib/i18n";
import { PLANET_NAMES, SIGNS, VEDIC_PLANETS } from "@/lib/astro/constants";
import type { BirthInput } from "@/lib/astro/time";
import { Pane } from "./ui";
import { cn } from "@/lib/utils";

const SEL = "min-w-0 rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-1.5 py-[3px] text-[11.5px] font-semibold text-[var(--st-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--st-accent)]/40";

export function AskPane({ chat, birth, params, onTopic, onClose, className }: {
  chat: AskChat;
  birth: BirthInput;
  /** Current topic: ch, h or pl, ctx. */
  params: URLSearchParams;
  onTopic: (p: URLSearchParams) => void;
  onClose?: () => void;
  className?: string;
}) {
  const { topic, ctx, quota, checking, messages, input, setInput, sending, err, ended, needSignIn, signedIn, left, promptsLeft, ask } = chat;
  const { lang, setLang } = useLang();
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = boxRef.current;
    if (box && (messages.length || sending)) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);
  // A new topic from a chart tap scrolls back to its facts and questions.
  const topicKey = params.toString();
  useEffect(() => { boxRef.current?.scrollTo({ top: 0 }); }, [topicKey]);

  if (!topic || !ctx) return null;
  const curH = params.get("h") ?? "";
  const curP = params.get("pl") ?? "";
  const ch = params.get("ch") ?? "D1";
  const pick = (k: "h" | "pl" | null, v?: string) => {
    const p = new URLSearchParams();
    if (k && v) { p.set("ch", "D1"); p.set(k, v); }
    onTopic(p);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); void ask(input); };
  const lower = topic.title.replace("Your ", "your ");

  return (
    <Pane id="ask-ai" label="Ask AI" noClose boardSize={{ w: 14, h: 80 }} className={cn("h-full", className)} bodyClass="flex min-h-0 flex-col"
      title={<span className="flex items-center gap-1.5"><ChakraIcon className="h-3 w-3 text-[var(--st-accent)]"  />Ask AI · <span className="normal-case tracking-normal">{topic.title}{ch !== "D1" && (curH || curP) ? ` (${ch})` : ""}</span></span>}
      right={onClose && <button type="button" onClick={onClose} aria-label="Close Ask AI" title="Close" className="rounded p-0.5 text-[var(--st-ink)]/60 hover:bg-[var(--st-pane)] hover:text-[var(--st-ink)]"><X className="h-3.5 w-3.5" /></button>}>
      {/* Topic picker */}
      <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-[var(--st-line)]/70 bg-[var(--st-head)]/45 px-2 py-1.5">
        <button type="button" onClick={() => pick(null)} aria-pressed={!curH && !curP}
          className={cn("rounded px-2 py-[3px] text-[11.5px] font-semibold", !curH && !curP ? "bg-[var(--st-ink)] text-[var(--st-pane)]" : "text-[var(--st-ink)]/75 hover:bg-[var(--st-pane)]")}>General</button>
        <label className="sr-only" htmlFor="ask-house">House</label>
        <select id="ask-house" className={SEL} value={curH} onChange={(e) => (e.target.value ? pick("h", e.target.value) : pick(null))}>
          <option value="">House…</option>
          {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{ordinal(i + 1)} · {SIGNS[(ctx.lagnaSign + i) % 12]}</option>)}
        </select>
        <label className="sr-only" htmlFor="ask-planet">Planet</label>
        <select id="ask-planet" className={SEL} value={curP} onChange={(e) => (e.target.value ? pick("pl", e.target.value) : pick(null))}>
          <option value="">Planet…</option>
          {VEDIC_PLANETS.map((id) => <option key={id} value={id}>{PLANET_NAMES[id]}</option>)}
        </select>
        <label className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-[var(--st-ink)]/65">
          Reply in
          <select className={SEL} value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </label>
      </div>

      {/* Quota */}
      <div className="flex shrink-0 items-center gap-2 border-b border-[var(--st-line)]/70 px-2 py-1 text-[11.5px] text-[var(--st-ink)]/80">
        {signedIn ? (
          checking && !quota ? <span className="flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Checking your free questions…</span> : (
            <>
              <span className="flex items-center gap-1 font-semibold"><MessageSquare className="h-3.5 w-3.5 text-[var(--st-accent)]" aria-hidden />{promptsLeft ?? 0} of {FREE_PROMPTS} free left</span>
              {left !== null && !ended && <span className={cn("flex items-center gap-1 tabular-nums", left < 60000 && "font-bold text-[var(--st-accent)]")}><Clock className="h-3.5 w-3.5" aria-hidden />{mmss(left)}</span>}
            </>
          )
        ) : <span>{FREE_PROMPTS} questions or {FREE_MINUTES} minutes a day, free with a Google sign-in. The timer starts with your first question.</span>}
      </div>

      {/* Facts, questions and the conversation */}
      <div ref={boxRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-2 [scrollbar-width:thin]" aria-live="polite">
        <div className="rounded-[5px] border border-[var(--st-line)]/70 bg-[var(--st-head)]/35 p-2">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--st-ink)]/55">{topic.eyebrow} · facts sent to the AI</p>
          <p className="font-display text-[15px] italic leading-snug text-[var(--st-ink)]">{topic.theme}</p>
          <ul className="mt-1 flex flex-wrap gap-1">
            {topic.facts.map((f) => <li key={f} className="rounded-full border border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-0.5 text-[11px] text-[var(--st-ink)]/85">{f}</li>)}
          </ul>
          {ctx.fromMoon && <p className="mt-1 text-[11px] text-[var(--st-ink)]/60">Birth time unknown: houses are counted from the Moon.</p>}
        </div>

        <div>
          <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--st-accent)]">Suggested questions</p>
          <ul className="grid gap-1">
            {topic.prompts.map((q) => (
              <li key={q}>
                <button type="button" onClick={() => void ask(q)} disabled={sending}
                  className="group flex w-full items-start justify-between gap-2 rounded-[5px] border border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-1.5 text-left text-[12px] font-semibold text-[var(--st-ink)] transition hover:border-[var(--st-accent)] hover:bg-[var(--st-accent)]/[0.06] disabled:opacity-60">
                  {q}
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--st-accent)] transition-transform group-hover:translate-x-0.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {messages.map((m, i) => (
          <div key={i}>
            {m.role === "user" && m.topic && messages.findIndex((x) => x.role === "user") !== i && messages.slice(0, i).reverse().find((x) => x.role === "user")?.topic !== m.topic && (
              <p className="my-1 text-center text-[10.5px] font-semibold uppercase tracking-wider text-[var(--st-ink)]/50">Now asking about {m.topic.replace("Your ", "your ")}</p>
            )}
            <div data-no-translate className={cn("max-w-[92%] whitespace-pre-wrap rounded-xl p-2 text-[13px] leading-relaxed", m.role === "user" ? "ml-auto rounded-tr-sm bg-[var(--st-ink)] text-[var(--st-pane)]" : "rounded-tl-sm border border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)]")}>
              {m.role === "assistant" ? <RichText text={m.content} /> : m.content}
            </div>
          </div>
        ))}
        {sending && <div className="flex w-fit items-center gap-2 rounded-xl border border-[var(--st-line)] px-2.5 py-1.5 text-[12px] text-[var(--st-ink)]/70"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Reading your chart…</div>}
        {err && <p role="alert" className="text-[12px] font-semibold text-[var(--st-accent)]">{err}</p>}

        {needSignIn && !signedIn ? (
          <SignInCard title="Sign in for your free questions" reason={`AI predictions need a Google sign-in so everyone gets a fair ${FREE_PROMPTS} free questions a day. Your question is kept for you.`} />
        ) : quota?.state === "ip_blocked" ? (
          <CreditsNeeded title="Free questions already used on this network" body={`This network has used today's free session. It renews at ${when(quota.resetAt)}, or continue with credits.`} />
        ) : quota?.state === "used" ? (
          <CreditsNeeded title="Today's free questions are used" body={`Your next free session opens at ${when(quota.resetAt)}. To keep asking now, choose an option below.`} />
        ) : ended ? (
          <CreditsNeeded title={ended === "time" ? `Your ${FREE_MINUTES} free minutes are up` : `You've used your ${FREE_PROMPTS} free questions`} body="Thank you for asking. To continue now you'll need credits or a plan; your next free session opens 24 hours after this one began." />
        ) : null}
        <div ref={endRef} />
      </div>

      {!(needSignIn && !signedIn) && quota?.state !== "ip_blocked" && quota?.state !== "used" && !ended && (
        <form onSubmit={submit} className="flex shrink-0 items-end gap-1.5 border-t border-[var(--st-line)] p-1.5">
          <label htmlFor="studio-ask-input" className="sr-only">Your question</label>
          <textarea id="studio-ask-input" value={input} onChange={(e) => setInput(e.target.value)} rows={2} maxLength={1000}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
            className="min-h-[44px] flex-1 resize-none rounded-[5px] border border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-1.5 text-[12.5px] text-[var(--st-ink)] placeholder:text-[var(--st-ink)]/45 focus:outline-none focus:ring-2 focus:ring-[var(--st-accent)]/40"
            placeholder={topic.focus ? `Ask anything about ${lower}…` : "Ask anything about this chart…"} />
          <button type="submit" disabled={sending || !input.trim()} aria-label="Send" className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-[var(--st-accent)] text-white shadow transition hover:brightness-110 disabled:opacity-50">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
          </button>
        </form>
      )}
      <p className="flex shrink-0 items-start gap-1 border-t border-[var(--st-line)]/60 px-2 py-1 text-[10.5px] leading-snug text-[var(--st-ink)]/55">
        <ShieldCheck className="mt-px h-3 w-3 shrink-0" aria-hidden />
        <span>For {birth.name || "this chart"}. Only a text summary of the chart is sent; conversations are not stored. For reflection only, not medical, legal or financial advice. <Link to="/consult" className="underline">Ask a person</Link></span>
      </p>
    </Pane>
  );
}
