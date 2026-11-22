import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Eraser, Upload, ScanLine } from "lucide-react";
import { Pane } from "@/components/studio/ui";
import { FIELD, BTN, BTN_GHOST, Field, MethodNote, P, H3, Tone } from "@/components/studio/kit";
import { Stars, Ring, Radar, Meter, scoreColor, GOOD, WARN } from "@/components/studio/SignatureCharts";
import { scoreAreas, type AreaScore } from "@/lib/graphology/scoring";
import type { Indicator, Lean } from "@/lib/graphology/symbols";
import { analyzePage, type HandMetrics } from "@/lib/handwriting/analyze";
import { handSigns, handTraits, HAND_AREAS, AREA_TIPS, PRACTICE } from "@/lib/handwriting/signs";
import { cn } from "@/lib/utils";

interface Sample { metrics: HandMetrics; preview: string }

const MAXPX = 1400;
const PAD_W = 1000, PAD_H = 640;
const TONE: Record<Lean, string> = { good: "#0B5A42", watch: "#C2410C", neutral: "#8A6A00" };

export default function HandwritingPane() {
  const [name, setName] = useState("");
  const [whole, setWhole] = useState(true);
  const [ruled, setRuled] = useState(false);
  const [mode, setMode] = useState<"upload" | "pad">("upload");
  const [sample, setSample] = useState<Sample | null>(null);
  const [asked, setAsked] = useState({ whole: true, name: "" });
  const resultsRef = useRef<HTMLDivElement>(null);

  const take = useCallback((c: HTMLCanvasElement) => {
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const m = analyzePage(ctx.getImageData(0, 0, c.width, c.height), { ruled });
    if (!m) {
      toast.error("Not enough handwriting found", { description: "Use dark ink on plain paper with at least a few lines, filling most of the picture." });
      return;
    }
    setAsked({ whole, name });
    setSample({ metrics: m, preview: c.toDataURL("image/jpeg", 0.85) });
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  }, [ruled, whole, name]);

  return (
    <div className="space-y-3 p-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Pane title="About the handwriting" bodyClass="space-y-3 p-3">
          <Field label="Name of the writer (optional)">
            <input className={FIELD} value={name} maxLength={60} placeholder="e.g. Vinod Kumar" onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="How will you add it?">
              <select className={FIELD} value={mode} onChange={(e) => setMode(e.target.value as "upload" | "pad")}>
                <option value="upload">Upload a photo or scan</option>
                <option value="pad">Write on the pad</option>
              </select>
            </Field>
            <Field label="Is the whole page in the picture?">
              <select className={FIELD} value={whole ? "yes" : "no"} onChange={(e) => setWhole(e.target.value === "yes")}>
                <option value="yes">Yes, edge to edge</option>
                <option value="no">No, it is cropped</option>
              </select>
            </Field>
          </div>
          <Field label="Is it written on ruled paper?">
            <select className={FIELD} value={ruled ? "yes" : "no"} onChange={(e) => setRuled(e.target.value === "yes")}>
              <option value="no">Plain paper</option>
              <option value="yes">Ruled paper</option>
            </select>
          </Field>
          <P>The picture is measured on this device. It is not uploaded or stored, and refreshing the page erases it.</P>
        </Pane>
        <Pane title="The handwriting sample" bodyClass="space-y-3 p-3">
          {mode === "upload" ? <Upload3 onCanvas={take} /> : <Pad onCanvas={take} />}
          <P>Best results: a natural paragraph of at least four lines in dark ink on plain paper, in even light, with the page held straight to the camera. Write the way you normally do, not your best handwriting.</P>
        </Pane>
      </div>
      {sample && (
        <div ref={resultsRef} className="scroll-mt-3 space-y-3">
          <Results sample={sample} name={asked.name} whole={asked.whole} onErase={() => { setSample(null); toast.success("Sample erased from this page"); }} />
        </div>
      )}
    </div>
  );
}

function Upload3({ onCanvas }: { onCanvas: (c: HTMLCanvasElement) => void }) {
  const [busy, setBusy] = useState(false);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) { toast.error("Please choose an image file"); return; }
    setBusy(true);
    const url = URL.createObjectURL(f);
    try {
      const img = new Image();
      await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("load")); img.src = url; });
      const sc = Math.min(1, MAXPX / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * sc));
      c.height = Math.max(1, Math.round(img.naturalHeight * sc));
      const ctx = c.getContext("2d");
      if (!ctx) throw new Error("ctx");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      await new Promise((r) => window.setTimeout(r, 30));
      onCanvas(c);
    } catch {
      toast.error("That image could not be opened");
    } finally {
      URL.revokeObjectURL(url);
      setBusy(false);
    }
  };
  return (
    <label className="grid cursor-pointer place-items-center gap-2 rounded-lg border-2 border-dashed border-[var(--st-line)] bg-[var(--st-head)]/40 p-8 text-center transition hover:border-[var(--st-accent)]">
      <Upload className="h-7 w-7 text-[var(--st-accent)]" aria-hidden />
      <span className="text-[13px] font-bold text-[var(--st-ink)]">{busy ? "Measuring…" : "Choose a photo or scan of the page"}</span>
      <span className="text-[11.5px] text-[var(--st-ink)]/65">JPG, PNG or WebP. Stays on this device.</span>
      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );
}

function Pad({ onCanvas }: { onCanvas: (c: HTMLCanvasElement) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef({ down: false, x: 0, y: 0 });
  const [inked, setInked] = useState(false);
  const clear = useCallback(() => {
    const c = ref.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    setInked(false);
  }, []);
  useEffect(() => { clear(); }, [clear]);
  const pos = (e: React.PointerEvent) => {
    const c = ref.current as HTMLCanvasElement, r = c.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height] as const;
  };
  return (
    <div className="space-y-2">
      <canvas ref={ref} width={PAD_W} height={PAD_H}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = pos(e); Object.assign(st.current, { down: true, x, y }); }}
        onPointerMove={(e) => {
          const s = st.current, ctx = ref.current?.getContext("2d");
          if (!s.down || !ctx) return;
          const [x, y] = pos(e);
          ctx.strokeStyle = "#111"; ctx.lineWidth = e.pointerType === "pen" && e.pressure > 0 ? 1.5 + e.pressure * 4 : 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round";
          ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(x, y); ctx.stroke();
          s.x = x; s.y = y; setInked(true);
        }}
        onPointerUp={() => { st.current.down = false; }} onPointerCancel={() => { st.current.down = false; }}
        className="block w-full touch-none rounded-lg border border-[var(--st-line)] bg-white shadow-inner" style={{ aspectRatio: `${PAD_W}/${PAD_H}`, cursor: "crosshair" }} aria-label="Writing pad" />
      <div className="flex gap-2">
        <button className={BTN} disabled={!inked} onClick={() => ref.current && onCanvas(ref.current)}><ScanLine className="h-4 w-4" aria-hidden />Measure</button>
        <button className={BTN_GHOST} onClick={clear}><Eraser className="h-4 w-4" aria-hidden />Clear</button>
      </div>
      <P>Write four or more lines across the pad, with a finger, mouse or stylus.</P>
    </div>
  );
}

/* ───────── Results ───────── */

function Annotated({ sample, whole }: { sample: Sample; whole: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const m = sample.metrics;
    const img = new Image();
    img.onload = () => {
      c.width = m.w; c.height = m.h;
      ctx.drawImage(img, 0, 0, m.w, m.h);
      const lw = Math.max(2, m.w / 420), fs = Math.max(13, Math.round(m.w / 60));
      ctx.font = `700 ${fs}px "Source Sans 3", system-ui, sans-serif`;
      ctx.textBaseline = "middle";
      if (whole) {
        ctx.setLineDash([8, 6]); ctx.strokeStyle = "#5A1420"; ctx.lineWidth = lw * 0.8;
        for (const x of [m.guides.left, m.guides.right]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, m.h); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      for (const l of m.lines) {
        const pad = Math.round(l.xh * 0.25);
        ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = "#F26B1D"; ctx.fillRect(l.x0 - pad, l.y0 - pad, l.x1 - l.x0 + pad * 2, l.y1 - l.y0 + pad * 2); ctx.restore();
        ctx.strokeStyle = "#C9A24B"; ctx.lineWidth = lw; ctx.strokeRect(l.x0 - pad, l.y0 - pad, l.x1 - l.x0 + pad * 2, l.y1 - l.y0 + pad * 2);
        ctx.strokeStyle = "#0B5A42"; ctx.lineWidth = lw * 1.3;
        ctx.beginPath(); ctx.moveTo(l.x0, l.by + l.slope * (l.x0 - m.w / 2)); ctx.lineTo(l.x1, l.by + l.slope * (l.x1 - m.w / 2)); ctx.stroke();
        const r = fs * 0.75, bx = Math.max(r + 2, l.x0 - pad - r - 4), by = (l.y0 + l.y1) / 2;
        ctx.fillStyle = "#5A1420"; ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(String(l.n), bx, by + 1);
      }
    };
    img.src = sample.preview;
  }, [sample, whole]);
  return <canvas ref={ref} className="block w-full rounded border border-[var(--st-line)] bg-white" aria-label="Your handwriting with the lines, baselines and margins found" />;
}

const CHIP: Record<Indicator["status"], string> = {
  Identified: "bg-[#0B5A42] text-white", "Partially present": "bg-[#B07C00] text-white", Absent: "bg-[var(--st-head)] text-[var(--st-ink)]", "Not assessed": "bg-[var(--st-head)] text-[var(--st-ink)]",
};

function SignCard({ i }: { i: Indicator }) {
  const na = i.status === "Not assessed";
  return (
    <article className="rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-3 break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-[13px] font-bold text-[var(--st-ink)]">
          <i className="h-2.5 w-2.5 rounded-full" style={{ background: na ? "#B9A88A" : TONE[i.lean] }} />{i.name}
        </h4>
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", CHIP[i.status])}>{na ? "Not assessed" : i.lean === "good" ? "Favourable" : i.lean === "watch" ? "Room to grow" : "Neutral"}</span>
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--st-ink)]/85"><b>{na ? "Why not. " : "Seen. "}</b>{i.evidence}</p>
      {!na && <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--st-ink)]"><b className={i.lean === "watch" ? "text-[#B4531A]" : "text-[#0B5A42]"}>Indicates. </b>{i.meaning}</p>}
      {i.fix && <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--st-ink)]"><b className="text-[var(--st-accent)]">To improve. </b>{i.fix}</p>}
    </article>
  );
}

function AreaCard({ a }: { a: AreaScore }) {
  const col = scoreColor(a.stars);
  const tips = AREA_TIPS[a.def.id] ?? [];
  const fix = a.down.find((c) => c.ind.fix)?.ind.fix;
  return (
    <Pane title={a.def.label} right={<span className="flex items-center gap-2"><Stars value={a.stars} size={14} /><b style={{ color: col }}>{a.pct}%</b></span>} bodyClass="p-3">
      <div className="grid items-start gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-1"><Ring pct={a.pct} stars={a.stars} size={104} /><span className="text-[12px] font-extrabold" style={{ color: col }}>{a.label}</span></div>
        <div className="space-y-2">
          <p className="text-[12px] italic text-[var(--st-ink)]/70">{a.def.asks}</p>
          <p className="text-[13px] leading-relaxed text-[var(--st-ink)]"><b>Reading. </b>{a.text}</p>
          <div className="flex flex-wrap gap-1.5">
            {a.up.map((c) => <span key={c.id} className="rounded-full px-2.5 py-1 text-[11.5px] font-bold text-white" style={{ background: GOOD }} title={c.ind.evidence}>+ {c.name}</span>)}
            {a.down.map((c) => <span key={c.id} className="rounded-full px-2.5 py-1 text-[11.5px] font-bold text-white" style={{ background: WARN }} title={c.ind.evidence}>− {c.name}</span>)}
            {!a.up.length && !a.down.length && <span className="text-[12px] text-[var(--st-ink)]/65">No strong sign pulls this area either way.</span>}
          </div>
          {fix && <p className="text-[12.5px] text-[var(--st-ink)]"><b className="text-[var(--st-accent)]">Handwriting exercise. </b>{fix}</p>}
          {tips.length > 0 && (
            <div>
              <p className="text-[12px] font-bold text-[var(--st-accent)]">Everyday habits that may help</p>
              <ul className="list-disc pl-4 text-[12.5px] text-[var(--st-ink)]">{tips.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          )}
        </div>
      </div>
    </Pane>
  );
}

function Results({ sample, name, whole, onErase }: { sample: Sample; name: string; whole: boolean; onErase: () => void }) {
  const m = sample.metrics;
  const list = useMemo(() => handSigns(m, { wholePage: whole }), [m, whole]);
  const sc = useMemo(() => scoreAreas(list, null as never, undefined, HAND_AREAS), [list]);
  const traits = useMemo(() => handTraits(sc.values), [sc]);
  const nm = name.trim();
  const ov = sc.overall;
  const shown = list.filter((i) => i.status !== "Not assessed");
  const good = shown.filter((i) => i.lean === "good");
  const watch = shown.filter((i) => i.lean === "watch" && i.fix);
  const q = m.quality;
  const strong = [...sc.areas].sort((a, b) => b.stars - a.stars).slice(0, 3);
  const focus = [...sc.areas].sort((a, b) => a.stars - b.stars).slice(0, 3).filter((a) => a.stars < 3.5);

  return (
    <>
      <Pane title={nm ? `Handwriting of ${nm}, with the lines found` : "Your handwriting, with the lines found"} bodyClass="space-y-3 p-3">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          <div className="space-y-2">
            <Annotated sample={sample} whole={whole} />
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--st-ink)]/80">
              <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-[#5A1420]" />Line number</span>
              <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-[#0B5A42]" />Baseline found</span>
              <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-[#C9A24B]" />Line area</span>
              {whole && <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-[#5A1420]/60" />Margin guides (dashed)</span>}
            </p>
          </div>
          <div className="space-y-2">
            <H3>Reading confidence</H3>
            <Tone tone={q.level === "high" ? "good" : q.level === "medium" ? "mixed" : "bad"}>{q.level === "high" ? "High" : q.level === "medium" ? "Medium" : "Low"}</Tone>
            {q.notes.length ? <ul className="list-disc space-y-1 pl-4 text-[12px] text-[var(--st-ink)]/80">{q.notes.map((x) => <li key={x}>{x}</li>)}</ul> : <P>The page looks clean enough to measure well.</P>}
            <P>{m.lines.length} line{m.lines.length === 1 ? "" : "s"} and {m.comps} pieces of writing found. Wrong lines? Try a straighter, evenly lit photo.</P>
            <button className={BTN_GHOST} onClick={onErase}><Eraser className="h-4 w-4" aria-hidden />Erase this sample</button>
          </div>
        </div>
      </Pane>

      <Pane title={nm ? `Overall handwriting reading for ${nm}` : "Overall handwriting reading"} bodyClass="space-y-4 p-3">
        <div className="grid items-center gap-4 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col items-center gap-1">
            <Ring pct={ov.pct} stars={ov.stars} size={150} />
            <Stars value={ov.stars} size={22} />
            <span className="text-[13px] font-extrabold" style={{ color: scoreColor(ov.stars) }}>{ov.label}</span>
          </div>
          <div className="space-y-2">
            <H3>Good aspects</H3>
            <ul className="list-disc pl-4 text-[12.5px] text-[var(--st-ink)]">{strong.map((a) => <li key={a.def.id}><b>{a.def.label}</b> ({a.pct}%). {a.up[0] ? a.up[0].ind.evidence : a.text}</li>)}</ul>
            <H3>Areas for gentle attention</H3>
            {focus.length ? <ul className="list-disc pl-4 text-[12.5px] text-[var(--st-ink)]">{focus.map((a) => <li key={a.def.id}><b>{a.def.label}</b> ({a.pct}%). {a.down[0] ? a.down[0].ind.evidence : a.text}</li>)}</ul> : <P>No area stands out as needing attention in this sample.</P>}
          </div>
          <Radar areas={sc.areas} />
        </div>
      </Pane>

      <Pane title="Life-area scorecard and character meters" bodyClass="space-y-3 p-3">
        <div className="grid gap-x-6 gap-y-2.5 md:grid-cols-2">
          {sc.areas.map((a) => (
            <div key={a.def.id}>
              <div className="flex items-center justify-between gap-2 text-[12.5px] font-bold text-[var(--st-ink)]"><span>{a.def.label}</span><span className="flex items-center gap-2"><Stars value={a.stars} size={14} /><span style={{ color: scoreColor(a.stars) }}>{a.pct}%</span></span></div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#EADBC0]"><div className="h-full rounded-full" style={{ width: `${a.pct}%`, background: scoreColor(a.stars), transition: "width .8s ease" }} /></div>
            </div>
          ))}
        </div>
        <H3>Character meters</H3>
        <div className="grid gap-x-6 gap-y-2.5 md:grid-cols-2">{traits.map((t) => <Meter key={t.id} label={t.label} pct={t.pct} />)}</div>
      </Pane>

      <Pane title="Line by line" bodyClass="p-3">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-[12.5px] text-[var(--st-ink)]">
            <thead><tr className="border-b border-[var(--st-line)] text-[11.5px] uppercase tracking-wide text-[var(--st-ink)]/65"><th className="py-1.5 pr-3">Line</th><th className="pr-3">Slant</th><th className="pr-3">Direction</th><th className="pr-3">Letter height</th><th>Pieces</th></tr></thead>
            <tbody>
              {m.lines.map((l) => (
                <tr key={l.n} className="border-b border-[var(--st-line)]/50 last:border-0">
                  <td className="py-1.5 pr-3 font-bold">{l.n}</td>
                  <td className="pr-3">{l.slant == null ? "n/a" : `${l.slant > 0 ? "+" : ""}${l.slant}°`}</td>
                  <td className="pr-3">{l.slopeDeg == null ? "n/a" : `${l.slopeDeg > 0 ? "+" : ""}${l.slopeDeg.toFixed(1)}°`}</td>
                  <td className="pr-3">{Math.round(l.xh)} px</td>
                  <td>{l.comps}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Pane>

      {sc.areas.map((a) => <AreaCard key={a.def.id} a={a} />)}

      <details className="rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-3">
        <summary className="cursor-pointer text-[13px] font-bold text-[var(--st-ink)]">All signs measured, with explanation cards</summary>
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{list.map((i) => <SignCard key={i.id} i={i} />)}</div>
      </details>

      <Pane title="Improvement plan" bodyClass="space-y-3 p-3">
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <H3>What is working</H3>
            {good.length ? <ul className="mt-1 list-disc space-y-1 pl-4 text-[12.5px] text-[var(--st-ink)]">{good.map((i) => <li key={i.id}><b>{i.name}.</b> {i.meaning}</li>)}</ul> : <P>No strong favourable sign was found. That is common and says little.</P>}
          </div>
          <div>
            <H3>Exercises to try</H3>
            {watch.length ? <ol className="mt-1 list-decimal space-y-1.5 pl-4 text-[12.5px] text-[var(--st-ink)]">{watch.map((i) => <li key={i.id}><b>{i.name}.</b> {i.fix}</li>)}</ol> : <P>No specific exercise is suggested for this sample.</P>}
          </div>
        </div>
        <H3>A gentle 30-day routine</H3>
        <ol className="list-decimal space-y-1 pl-4 text-[12.5px] text-[var(--st-ink)]">{PRACTICE.map((p) => <li key={p}>{p}</li>)}</ol>
        <MethodNote>Handwriting analysis (graphology) is a traditional practice and is not scientifically validated. Changing how you write is a calm daily habit, not a remedy, and does not alter your circumstances. Readings describe tendencies for reflection only and are not advice of any kind.</MethodNote>
      </Pane>
    </>
  );
}
