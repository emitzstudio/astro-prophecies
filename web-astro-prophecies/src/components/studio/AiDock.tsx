// Floating "Sudarshan Chakra" assistant for Jyotish Studio: a draggable bubble that opens a chat panel.
// Everything runs in the browser (see lib/sage.ts): no cloud, no account, no cost.
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ArrowUp, Minus } from "lucide-react";
import { ChakraIcon } from "./ChakraIcon";
import { askSage, SAGE_STARTERS, type SageAction, type SageContext, type SageReply } from "@/lib/sage";
import { cn } from "@/lib/utils";

export type DockMode = "open" | "min";
interface Msg { id: number; who: "me" | "sage"; text: string; actions?: SageAction[]; follow?: string[] }

const SIZE = 56;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The chakra always lives in the bottom-right corner; it can be dragged for the session but never remembered. */
function defaultPos() { return { x: window.innerWidth - SIZE - 24, y: window.innerHeight - SIZE - 40 }; }
function fit(p: { x: number; y: number }) { return { x: clamp(p.x, 8, window.innerWidth - SIZE - 8), y: clamp(p.y, 8, window.innerHeight - SIZE - 8) }; }

/** **bold**, _italic_ and "• " bullet lines. */
function Rich({ text }: { text: string }) {
  const inline = (s: string) => s.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).map((part, i) =>
    part.startsWith("**") ? <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>
      : part.startsWith("_") && part.endsWith("_") && part.length > 2 ? <em key={i} className="opacity-70">{part.slice(1, -1)}</em> : <Fragment key={i}>{part}</Fragment>);
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = () => { if (bullets.length) { blocks.push(<ul key={`u${blocks.length}`} className="my-1 space-y-0.5 pl-3.5">{bullets.map((b, i) => <li key={i} className="relative before:absolute before:-left-3 before:top-[0.55em] before:h-1 before:w-1 before:rotate-45 before:bg-[var(--st-accent)]">{inline(b)}</li>)}</ul>); bullets = []; } };
  text.split("\n").forEach((l) => {
    if (l.startsWith("• ")) bullets.push(l.slice(2));
    else { flush(); if (l.trim()) blocks.push(<p key={`p${blocks.length}`} className="my-1 first:mt-0 last:mb-0">{inline(l)}</p>); }
  });
  flush();
  return <>{blocks}</>;
}

export function AiDock({ mode, ctx, ask, onMode, onAction }: {
  mode: DockMode;
  ctx: SageContext;
  /** A question sent from elsewhere (a double-clicked chart); `n` changes for each new one. */
  ask: { q: string; n: number } | null;
  onMode: (m: DockMode) => void;
  onAction: (a: SageAction) => void;
}) {
  const [pos, setPos] = useState(defaultPos);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const bubble = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const seq = useRef(0);
  const ctxRef = useRef(ctx);
  useLayoutEffect(() => { ctxRef.current = ctx; });
  const open = mode === "open";

  useEffect(() => {
    const on = () => setPos((p) => fit(p));
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const send = useCallback((q: string) => {
    const text = q.trim();
    if (!text) return;
    const me: Msg = { id: ++seq.current, who: "me", text };
    setMsgs((m) => [...m, me]);
    setDraft("");
    setThinking(true);
    window.setTimeout(() => {
      let r: SageReply;
      try { r = askSage(text, ctxRef.current); } catch { r = { text: "Something went wrong reading that. Try asking in a different way." }; }
      setMsgs((m) => [...m, { id: ++seq.current, who: "sage", ...r }]);
      setThinking(false);
    }, 380);
  }, []);

  const lastAsk = useRef(0);
  useEffect(() => {
    if (ask && ask.n !== lastAsk.current) { lastAsk.current = ask.n; send(ask.q); }
  }, [ask, send]);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [msgs, thinking, open]);
  useEffect(() => { if (open) window.setTimeout(() => input.current?.focus(), 60); }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && panel.current?.contains(document.activeElement)) onMode("min"); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, onMode]);

  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    drag.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
    d.moved = true;
    setPos(fit({ x: d.ox + e.clientX - d.sx, y: d.oy + e.clientY - d.sy }));
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved) return;
    onMode(open ? "min" : "open");
  };

  // Panel opens towards the middle of the screen from wherever the bubble sits.
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280, vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const W = Math.min(392, vw - 24), H = Math.min(580, vh - 120);
  const right = pos.x + SIZE / 2 > vw / 2, bottom = pos.y + SIZE / 2 > vh / 2;
  // Above or below the bubble when there is room; otherwise beside it, so the bubble never sits on the panel.
  const vertical = bottom ? pos.y - H - 12 >= 12 : pos.y + SIZE + 12 + H <= vh - 12;
  const left = vertical ? clamp(right ? pos.x + SIZE - W : pos.x, 12, vw - W - 12) : clamp(right ? pos.x - W - 12 : pos.x + SIZE + 12, 12, vw - W - 12);
  const top = vertical ? (bottom ? pos.y - H - 12 : pos.y + SIZE + 12) : clamp(bottom ? pos.y + SIZE - H : pos.y, 12, vh - H - 12);
  const origin = `${right ? "right" : "left"} ${bottom ? "bottom" : "top"}`;
  const starters = ctx.c ? SAGE_STARTERS : ["How do I open a chart?", "What can this software do?", "How do I change the theme?"];

  return (
    <div className="print:hidden">
      {open && (
        <div ref={panel} role="dialog" aria-label="Sudarshan Chakra, the studio assistant" style={{ left, top, width: W, height: H, transformOrigin: origin }}
          className="sage-pop fixed z-[70] flex flex-col overflow-hidden rounded-2xl border border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)] shadow-[0_30px_80px_-24px_rgba(0,0,0,0.55),0_0_0_1px_rgba(0,0,0,0.04)]">
          <header className="relative flex shrink-0 items-center gap-2.5 overflow-hidden px-3 py-2.5 text-[var(--st-wh-ink)]" style={{ background: "linear-gradient(120deg, var(--st-wh) 0%, var(--st-wb) 100%)" }}>
            <span aria-hidden className="pointer-events-none absolute -right-6 -top-10 h-28 w-28 rounded-full bg-[var(--st-wh-accent)] opacity-20 blur-2xl" />
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--st-wh-ink)]/12 ring-1 ring-[var(--st-wh-accent)]/50"><ChakraIcon spin className="h-5 w-5 text-[var(--st-wh-accent)]" /></span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[13.5px] font-bold tracking-wide">Sudarshan Chakra</p>
              <p className="truncate text-[11px] opacity-75">{ctx.c ? `Reading ${ctx.name || "this chart"} · in your browser` : "Studio guide · in your browser"}</p>
            </div>
            <button type="button" onClick={() => onMode("min")} title="Minimise" aria-label="Minimise Sudarshan Chakra" className="grid h-7 w-7 place-items-center rounded-md opacity-80 transition hover:bg-white/15 hover:opacity-100"><Minus className="h-4 w-4" /></button>
          </header>

          <div ref={list} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3 text-[12.8px] leading-relaxed [scrollbar-width:thin]" aria-live="polite">
            {msgs.length === 0 && (
              <div className="rounded-xl border border-dashed border-[var(--st-line)] bg-[var(--st-head)]/50 p-3">
                <p className="font-bold">Namaste {ctx.name ? `${ctx.name} Ji, your chart is open` : "Ji"}.</p>
                <p className="mt-1 opacity-80">Ask about career, marriage, a house, a planet, your dasha or Sade Sati, or how to do anything in the studio. Double-click a house or planet in any chart to ask about it.</p>
              </div>
            )}
            {msgs.map((m) => (
              <div key={m.id} className={cn("flex", m.who === "me" ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[88%] rounded-2xl px-3 py-2", m.who === "me" ? "rounded-br-md bg-[var(--st-accent)] font-medium text-white" : "rounded-bl-md border border-[var(--st-line)] bg-[var(--st-head)]/60")}>
                  {m.who === "me" ? m.text : <Rich text={m.text} />}
                  {m.actions && m.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.actions.map((a) => (
                        <button key={a.label} type="button" onClick={() => onAction(a)} className="rounded-full border border-[var(--st-accent)]/60 px-2.5 py-0.5 text-[11.5px] font-bold text-[var(--st-accent)] transition hover:bg-[var(--st-accent)] hover:text-white active:scale-95">{a.label} →</button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex gap-1 px-1 py-2" aria-label="Sudarshan Chakra is thinking">
                {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--st-accent)]" style={{ animationDelay: `${i * 120}ms` }} />)}
              </div>
            )}
          </div>

          <div className="shrink-0 border-t border-[var(--st-line)] bg-[var(--st-head)]/40 px-2.5 pb-2 pt-2">
            <div className="mb-2 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {(msgs.length && msgs[msgs.length - 1].follow?.length ? msgs[msgs.length - 1].follow! : starters).map((s) => (
                <button key={s} type="button" onClick={() => send(s)} disabled={thinking} className="shrink-0 rounded-full border border-[var(--st-line)] bg-[var(--st-pane)] px-2.5 py-1 text-[11.5px] font-semibold transition hover:border-[var(--st-accent)] hover:text-[var(--st-accent)] disabled:opacity-50">{s}</button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(draft); }} className="flex items-end gap-2 rounded-xl border border-[var(--st-line)] bg-[var(--st-pane)] p-1.5 focus-within:border-[var(--st-accent)]">
              <textarea ref={input} id="studio-ask-input" value={draft} rows={1} onChange={(e) => setDraft(e.target.value)} placeholder="Ask Sudarshan Chakra anything…" aria-label="Ask Sudarshan Chakra"
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(draft); } }}
                className="max-h-24 min-h-[28px] flex-1 resize-none bg-transparent px-1.5 py-1 text-[13px] text-[var(--st-ink)] placeholder:text-[var(--st-ink)]/45 focus:outline-none" />
              <button type="submit" disabled={!draft.trim() || thinking} aria-label="Send" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--st-accent)] text-white transition active:scale-90 disabled:opacity-35"><ArrowUp className="h-4 w-4" /></button>
            </form>
            <p className="mt-1.5 text-center text-[10.5px] opacity-55">Runs entirely in your browser — no cloud, no cost.</p>
          </div>
        </div>
      )}

      <div className="group/bub fixed z-[71]" style={{ left: pos.x, top: pos.y, width: SIZE, height: SIZE }}>
        <button ref={bubble} type="button" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onMode(open ? "min" : "open"); } }}
          aria-label={open ? "Minimise Sudarshan Chakra" : "Open Sudarshan Chakra, the studio assistant"} aria-expanded={open} title="Sudarshan Chakra · drag to move"
          className="relative grid h-full w-full touch-none cursor-grab place-items-center rounded-full outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-[var(--st-accent)] active:cursor-grabbing active:scale-95">
          {!open && <span aria-hidden className="sage-ping absolute inset-[10%] rounded-full ring-2 ring-[#E8B84A]/80" />}
          {/* The bubble is the Sudarshan Chakra itself: a gold wheel that keeps turning, faster while the chat is open. */}
          <ChakraIcon spin className={cn("h-full w-full text-[#D9A227] [--chakra-hub:#7A1F12] [filter:drop-shadow(0_1px_0.5px_rgba(70,22,10,0.9))_drop-shadow(0_5px_6px_rgba(0,0,0,0.35))_drop-shadow(0_0_6px_rgba(242,193,78,0.5))]", open && "[animation-duration:3s]")} />
        </button>
      </div>
    </div>
  );
}
