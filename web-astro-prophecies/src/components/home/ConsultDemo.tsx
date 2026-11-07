import { useEffect, useRef, useState } from "react";
import { ChakraIcon } from "@/components/studio/ChakraIcon";
import { Link } from "react-router-dom";
import { ArrowRight, Check, User, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

type Line = { who: "ast" | "you"; text: string; audio: string };
const SCRIPT: Line[] = [
  { who: "ast", audio: "/audio/consult-1.mp3", text: "Namaste! I have your birth chart open in front of me. What would you like to ask today?" },
  { who: "you", audio: "/audio/consult-2.mp3", text: "I have a job offer in another city. Is this a good time to move?" },
  { who: "ast", audio: "/audio/consult-3.mp3", text: "Let me look at your running dasha and the 10th house. Saturn's period favours steady, planned moves." },
  { who: "you", audio: "/audio/consult-4.mp3", text: "And which months should I keep in mind?" },
  { who: "ast", audio: "/audio/consult-5.mp3", text: "I will mark the supportive windows on your chart and send them to you as a short note." },
];
const GAP = 2300;

function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

export function ConsultDemo() {
  const [ref, inView] = useInView<HTMLElement>();
  const [shown, setShown] = useState(0);
  const [secs, setSecs] = useState(0);
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Voice mode: started by the visitor (browsers block autoplay). The audio drives the script, one line per clip.
  const [voice, setVoice] = useState(false);
  const runRef = useRef(0);
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const bufRef = useRef<Map<string, AudioBuffer>>(new Map());
  const [voiceErr, setVoiceErr] = useState(false);
  const stopSound = () => {
    try { srcRef.current?.stop(); } catch { /* already stopped */ }
    srcRef.current = null;
    try { window.speechSynthesis?.cancel(); } catch { /* none */ }
  };
  const stopVoice = () => { runRef.current++; stopSound(); setVoice(false); };

  // Clips are decoded and played through the Web Audio API (more dependable across browsers than a bare <audio> tag).
  // The audio context is created and resumed inside the tap, so later lines are not blocked by autoplay rules.
  const loadBuf = async (ctx: AudioContext, url: string) => {
    const hit = bufRef.current.get(url);
    if (hit) return hit;
    const res = await fetch(url);
    if (!res.ok) throw new Error("load");
    const buf = await ctx.decodeAudioData(await res.arrayBuffer());
    bufRef.current.set(url, buf);
    return buf;
  };
  const playLine = async (i: number, run: number) => {
    const ctx = ctxRef.current;
    if (!ctx || runRef.current !== run) return;
    if (i >= SCRIPT.length) { window.setTimeout(() => { if (runRef.current === run) setVoice(false); }, 1200); return; }
    setShown(i + 1);
    let advanced = false;
    const next = () => { if (advanced || runRef.current !== run) return; advanced = true; window.setTimeout(() => { void playLine(i + 1, run); }, 600); };
    // If the recorded clip cannot be played, the browser's own voice reads the line instead.
    const speak = () => {
      if (advanced || runRef.current !== run) return;
      const ss = window.speechSynthesis;
      if (!ss || typeof SpeechSynthesisUtterance === "undefined") { setVoiceErr(true); stopVoice(); return; }
      ss.cancel();
      const u = new SpeechSynthesisUtterance(SCRIPT[i].text);
      u.lang = "en-IN"; u.rate = 0.95; u.onend = next; u.onerror = next;
      ss.speak(u);
    };
    try {
      if (ctx.state !== "running") await ctx.resume();
      const buf = await loadBuf(ctx, SCRIPT[i].audio);
      if (runRef.current !== run) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const gain = ctx.createGain(); gain.gain.value = 1;
      src.connect(gain); gain.connect(ctx.destination);
      src.onended = next;
      srcRef.current = src;
      src.start();
    } catch { speak(); }
  };
  const toggleVoice = () => {
    if (voice) { stopVoice(); return; }
    setVoiceErr(false);
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) { setVoiceErr(true); return; }
    if (!ctxRef.current) ctxRef.current = new AC();
    const ctx = ctxRef.current;
    void ctx.resume();
    // A one-sample silent blip inside the tap unlocks output on strict browsers.
    const blip = ctx.createBufferSource(); blip.buffer = ctx.createBuffer(1, 1, 22050); blip.connect(ctx.destination); blip.start();
    const run = ++runRef.current;
    setVoice(true); setShown(0); setSecs(0);
    void playLine(0, run);
  };
  useEffect(() => {
    const el = ref.current;
    if (!voice || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) stopVoice(); }, { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [voice]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { stopSound(); void ctxRef.current?.close(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (voice) return;
    if (reduce) { setShown(SCRIPT.length); return; }
    if (!inView) return;
    const t = window.setInterval(() => {
      setShown((n) => (n >= SCRIPT.length + 2 ? 0 : n + 1));
    }, GAP);
    return () => window.clearInterval(t);
  }, [inView, reduce, voice]);
  useEffect(() => {
    if (reduce || !inView) return;
    const t = window.setInterval(() => setSecs((s) => (s + 1) % 60), 1000);
    return () => window.clearInterval(t);
  }, [inView, reduce]);

  const visible = SCRIPT.slice(0, Math.min(shown, SCRIPT.length));
  const next = SCRIPT[Math.min(shown, SCRIPT.length - 1)];
  const typing = voice ? null : shown < SCRIPT.length ? next.who : null;
  const speaker: "ast" | "you" | null = typing ?? (visible.length ? visible[visible.length - 1].who : null);
  const mm = `0:${String(secs).padStart(2, "0")}`;

  return (
    <section ref={ref} aria-labelledby="consult-demo-h" className="relative overflow-hidden bg-[#14070B]">
      <div className="mx-auto grid max-w-[1400px] lg:grid-cols-[1fr_1.05fr]">
        <div className="relative min-h-[320px] lg:min-h-[640px]">
          <img src="/brand/consult-astrologer.webp" alt="An astrologer at his desk with a birth chart, brass lamps and marigolds" width={1100} height={733} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[28%_50%]" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#14070B] via-transparent to-[#14070B]/20 lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#14070B]" />
          <div className="absolute bottom-5 left-5 flex gap-1.5 sm:left-8" aria-hidden>
            {SCRIPT.map((_, i) => <span key={i} className="h-[3px] w-12 overflow-hidden rounded-full bg-white/20"><span className={cn("block h-full bg-[#F2D58A] transition-all duration-700", i < shown ? "w-full" : "w-0")} /></span>)}
          </div>
        </div>

        <div className="px-5 py-10 sm:px-8 lg:py-14 lg:pr-12">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#F2D58A]">Sample session · Ask AI Astrologer</p>
          <h2 id="consult-demo-h" className="mt-3 font-display text-4xl font-semibold leading-[1.02] text-[#FFF3DC] sm:text-[2.9rem]">
            You and your astrologer, <span className="italic text-[#F2D58A]">in conversation</span>
          </h2>
          <p className="mt-3 max-w-lg text-[0.98rem] leading-relaxed text-[#FFF3DC]/70">Ask in your own words. The astrologer reads your chart and answers in plain language, step by step.</p>

          <div className="mt-7 overflow-hidden rounded-3xl border border-[#F2D58A]/20 bg-[#1D0A10]/90 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.9)] backdrop-blur">
            <div className="flex items-center gap-3.5 border-b border-white/10 px-5 py-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1E8A63] text-white"><Check className="h-5 w-5" strokeWidth={3} aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7FD9B2]">Session connected</p>
                <p className="truncate font-semibold text-[#FFF3DC]">Your astrologer is on the call</p>
              </div>
              <button type="button" onClick={toggleVoice} aria-pressed={voice} aria-label={voice ? "Stop the voice" : "Play the conversation with voice"} className={cn("inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-transform hover:-translate-y-0.5", voice ? "bg-[#F26B1D] text-white" : "bg-[#F2D58A] text-[#2A0C14] shadow-[0_0_0_4px_rgba(242,213,138,0.22)]")}>
                {voice ? <VolumeX className="h-4 w-4" aria-hidden /> : <Volume2 className="h-4 w-4" aria-hidden />}{voice ? "Stop" : "Hear it"} <span className="tabular-nums text-xs font-semibold opacity-70">{mm}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className={cn("grid h-11 w-11 place-items-center rounded-full border-2 text-[#FFF3DC] transition-colors", speaker === "you" ? "border-[#F2D58A]" : "border-white/30")}><User className="h-5 w-5" aria-hidden /></span>
                <span className="leading-tight"><b className="block text-[0.95rem] text-[#FFF3DC]">You</b><span className="text-xs text-[#FFF3DC]/60">{speaker === "you" ? "Speaking…" : "Listening"}</span></span>
              </div>
              <div className="flex h-8 items-center gap-[3px]" aria-hidden>
                {Array.from({ length: 22 }).map((_, i) => (
                  <span key={i} className={cn("w-[3px] rounded-full bg-[#F2D58A]/80", speaker && !reduce ? "consult-bar" : "")} style={{ height: speaker ? undefined : 6, animationDelay: `${(i * 83) % 700}ms`, ["--h" as string]: `${10 + ((i * 37) % 22)}px` }} />
                ))}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-right leading-tight"><b className="block text-[0.95rem] text-[#FFF3DC]">Astrologer</b><span className="text-xs text-[#FFF3DC]/60">{speaker === "ast" ? "Answering…" : "Listening"}</span></span>
                <span className={cn("grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-[#C9A24B] to-[#F26B1D] text-[#2A0C14] transition-shadow", speaker === "ast" && "shadow-[0_0_0_4px_rgba(242,213,138,0.25)]")}><ChakraIcon className="h-5 w-5"  /></span>
              </div>
            </div>

            <div className="flex min-h-[19rem] flex-col gap-3 px-5 py-5" aria-live="off">
              {visible.map((l, i) => (
                <p key={i} className={cn("consult-pop max-w-[88%] rounded-2xl px-4 py-3 text-[0.95rem] leading-snug", l.who === "ast" ? "self-start border border-[#F2D58A]/25 bg-[#5A1420] text-[#FFF3DC]" : "self-end border border-white/10 bg-white/10 text-[#FFF3DC]")}>{l.text}</p>
              ))}
              {typing && (
                <span className={cn("flex items-center gap-1.5 rounded-2xl px-4 py-3.5", typing === "ast" ? "self-start bg-[#5A1420]/70" : "self-end bg-white/10")} aria-hidden>
                  {[0, 1, 2].map((d) => <span key={d} className="consult-dot h-1.5 w-1.5 rounded-full bg-[#F2D58A]" style={{ animationDelay: `${d * 160}ms` }} />)}
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            {voiceErr && <span role="status" className="text-xs text-[#F2D58A]">Your browser blocked the sound. Check that this tab is not muted and tap again.</span>}
            <Link to="/chat?with=ai" className="inline-flex items-center gap-2 rounded-full bg-[#F2D58A] px-6 py-3 text-sm font-bold text-[#2A0C14] transition-transform hover:-translate-y-0.5">Ask AI Astrologer <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            <p className="text-xs text-[#FFF3DC]/55">An example conversation, not a real client. Astrology is guidance, not a guarantee.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
