// Shared "Ask the AI" chat state: sign-in, daily free quota and countdown, the chart
// facts sent with each question, language and the conversation itself. Used by the
// /ask page and by the inline Ask AI pane inside Jyotish Studio.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useLang, LANGS } from "@/lib/i18n";
import { encodeBirth, type BirthInput } from "@/lib/astro/time";
import { api, chartSummary, type QuotaState } from "@/lib/chat";
import { askContext, topicFor, transitLine, type Topic, type AskContext } from "@/lib/ask";

export type AskMsg = { role: "user" | "assistant"; content: string; topic?: string };
export const PENDING_KEY = "ap.ask.pending";

export function useCountdown(endsAt: number | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  return endsAt ? Math.max(0, endsAt - now) : null;
}
export const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
export const when = (t: number) => new Date(t).toLocaleString(undefined, { hour: "numeric", minute: "2-digit", day: "numeric", month: "short" });

export interface AskChat {
  ctx: AskContext | null;
  topic: Topic | null;
  quota: QuotaState | null;
  checking: boolean;
  messages: AskMsg[];
  input: string;
  setInput: (v: string) => void;
  sending: boolean;
  err: string | null;
  ended: null | "time" | "prompts";
  needSignIn: boolean;
  signedIn: boolean;
  left: number | null;
  promptsLeft: number | null;
  ask: (q: string) => Promise<void>;
}

/** `params` carries the topic: ch (chart name), h (house) or pl (planet), ctx (chart as seen). */
export function useAskChat(birth: BirthInput | null, params: URLSearchParams): AskChat {
  const { user, getToken } = useAuth();
  const { lang } = useLang();
  const langName = LANGS.find((l) => l.code === lang)?.label ?? "English";

  const ctx = useMemo(() => (birth ? askContext(birth) : null), [birth]);
  const topic = useMemo(() => (ctx ? topicFor(ctx, params) : null), [ctx, params]);
  const baseSummary = useMemo(() => (birth ? chartSummary(birth) : ""), [birth]);
  const transits = useMemo(() => (ctx && birth ? transitLine(ctx, birth) : ""), [ctx, birth]);

  const [quota, setQuota] = useState<QuotaState | null>(null);
  const [checking, setChecking] = useState(false);
  const [messages, setMessages] = useState<AskMsg[]>([]);
  const [input, setInput] = useState(() => sessionStorage.getItem(PENDING_KEY) ?? "");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ended, setEnded] = useState<null | "time" | "prompts">(null);
  const [needSignIn, setNeedSignIn] = useState(false);

  // A different person starts a fresh conversation (the daily quota is per account, not per chart).
  const birthKey = birth ? encodeBirth(birth) : "";
  const [lastBirth, setLastBirth] = useState(birthKey);
  if (lastBirth !== birthKey) { setLastBirth(birthKey); setMessages([]); setErr(null); }

  const topicKey = `${params.get("ch") ?? ""}|${params.get("h") ?? ""}|${params.get("pl") ?? ""}`;
  const [lastTopic, setLastTopic] = useState(topicKey);
  if (lastTopic !== topicKey) { setLastTopic(topicKey); setErr(null); }

  const active = quota?.state === "active" ? quota : null;
  const left = useCountdown(active?.endsAt ?? null);
  useEffect(() => { if (active && left === 0) setEnded("time"); }, [active, left]);

  const refresh = useCallback(async () => {
    setChecking(true);
    const r = await api<QuotaState & { message?: string }>("/chat/status", await getToken());
    if (r.ok) setQuota(r.data);
    setChecking(false);
  }, [getToken]);
  useEffect(() => { if (user) { setNeedSignIn(false); void refresh(); } }, [user, refresh]);

  const blocked = quota?.state === "used" || quota?.state === "ip_blocked" || !!ended;

  const ask = async (raw: string) => {
    const q = raw.trim();
    if (!q || sending || !topic) return;
    if (!user) { sessionStorage.setItem(PENDING_KEY, q); setInput(q); setNeedSignIn(true); return; }
    if (blocked) return;
    setErr(null);
    setSending(true);
    const token = await getToken();
    let session = active;
    if (!session) {
      const st = await api<QuotaState & { message?: string }>("/chat/start", token, { method: "POST", body: "{}" });
      setQuota(st.data);
      if (st.data.state !== "active") { setSending(false); setInput(q); return; }
      session = st.data;
    }
    const next: AskMsg[] = [...messages, { role: "user", content: q, topic: topic.title }];
    setMessages(next);
    setInput("");
    sessionStorage.removeItem(PENDING_KEY);
    const chart = [baseSummary, transits, topic.focus ? `\nFOCUS OF THIS QUESTION (the user tapped this in their chart; answer about it unless they ask otherwise):\n${topic.focus}` : ""].filter(Boolean).join("\n");
    const r = await api<{ reply?: string; message?: string; reason?: "time" | "prompts"; promptsLeft?: number }>("/chat/message", token, {
      method: "POST",
      body: JSON.stringify({ sessionId: session.sessionId, chart, category: topic.category, lang: langName, messages: next.map(({ role, content }) => ({ role, content })) }),
    });
    setSending(false);
    if (r.status === 402) { setEnded(r.data.reason ?? "prompts"); setMessages(messages); setInput(q); return; }
    if (!r.ok || !r.data.reply) {
      setErr(r.data.message ?? "Something went wrong. Your question was not counted.");
      setMessages(messages);
      setInput(q);
      return;
    }
    setMessages([...next, { role: "assistant", content: r.data.reply }]);
    const pl = r.data.promptsLeft ?? 0;
    setQuota({ ...session, promptsLeft: pl });
    if (pl <= 0) setEnded("prompts");
  };

  const promptsLeft = ended ? 0 : active ? active.promptsLeft : quota?.state === "available" ? quota.promptsLeft : null;
  return { ctx, topic, quota, checking, messages, input, setInput, sending, err, ended, needSignIn, signedIn: !!user, left, promptsLeft, ask };
}
