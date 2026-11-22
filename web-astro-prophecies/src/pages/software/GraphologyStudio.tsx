import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { PenLine, Eraser, Upload, Printer, X, ScanLine, FileText } from "lucide-react";
import HandwritingPane from "./HandwritingPane";
import { DISCLAIMER_SHORT } from "@/config/disclaimer";
import { SoftwareShell, ToolBtn, ToolSep, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane } from "@/components/studio/ui";
import { FIELD, BTN, BTN_GHOST, Field, MethodNote, P, H3, Tone } from "@/components/studio/kit";
import { Stars, Ring, Radar, Gauge, Meter, InkHeatmap, InfluenceMatrix, scoreColor, GOOD, WARN } from "@/components/studio/SignatureCharts";
import { scoreAreas, traitScores, type AreaScore } from "@/lib/graphology/scoring";
import { SignatureSuggestions } from "@/components/studio/SignatureSuggestions";
import { measure, type Metrics } from "@/lib/graphology/measure";
import { indicators, AREAS, type Indicator, type Lean, type SymbolInput, type Rect } from "@/lib/graphology/symbols";
import { SCHOOLS, GENRES, SOURCES, read, type Statement } from "@/lib/graphology/rules";
import { cn } from "@/lib/utils";

const THEME: Record<string, string> = {
  "--st-title": "#3B0F18", "--st-title-ink": "#F6E3B8", "--st-bg": "#FBF4E8", "--st-head": "#EFE0C6", "--st-pane": "#FFFBF3",
  "--st-sel": "#F3DFC0", "--st-line": "#D3B98C", "--st-ink": "#3A1A14", "--st-accent": "#7A1F2B", "--st-zebra": "#EEDDBF",
};

const TABS = [
  { id: "signature", label: "Signature analysis", icon: PenLine },
  { id: "handwriting", label: "Handwriting analysis", icon: FileText },
] as const;

type Kind = "signature" | "handwriting";
interface Sample { metrics: Metrics; preview: string; kind: Kind }

const MAXPX = 900;
const PAD_W = 900, PAD_H = 300;

export default function GraphologyStudio() {
  const nav = useNavigate();
  const [help, setHelp] = useState(false);
  const [tab, setTab] = useState<string>("signature");
  const [sample, setSample] = useState<Sample | null>(null);
  const [school, setSchool] = useState("trait");
  const [name, setName] = useState("");
  const [inp, setInp] = useState<SymbolInput>({ legibility: "auto", capCm: null });
  const resultsRef = useRef<HTMLDivElement>(null);

  const erase = useCallback(() => { setSample(null); toast.success("Sample erased from this page"); }, []);
  const take = useCallback((s: Sample) => {
    setSample(s);
    setSchool(s.kind === "signature" ? "signature" : "trait");
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  }, []);

  const menus: ShellMenu[] = [
    { label: "File", items: [
      { label: "Print reading…", icon: Printer, disabled: !sample, onSelect: () => window.print() },
      { label: "Erase this sample", icon: Eraser, disabled: !sample, onSelect: erase },
      "sep",
      { label: "Close software", icon: X, onSelect: () => nav("/software") },
    ] },
    { label: "Help", items: [
      { label: "How to use Graphology Studio", onSelect: () => setHelp(true) },
      { label: "All software", onSelect: () => nav("/software") },
    ] },
  ];

  return (
    <SoftwareShell app="Graphology Studio" docTitle="Handwriting & signature" vars={THEME} menus={menus} tabs={TABS} tab={tab} onTab={setTab}
      toolbar={<>
        <ToolBtn icon={Printer} label="Print" onClick={() => window.print()} disabled={!sample} />
        <ToolBtn icon={Eraser} label="Erase sample" onClick={erase} disabled={!sample} />
      </>}
      status={<><span>{tab === "handwriting" ? "Handwriting analysis" : sample ? "Signature sample loaded" : "No signature loaded"}</span><span className="hidden sm:inline">· Measured in your browser, never uploaded</span></>}
      disclaimer={DISCLAIMER_SHORT}
      dialogs={<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Graphology Studio" lines={[
        "Two tabs: Signature analysis (one signature) and Handwriting analysis (a page of ordinary writing, four or more lines).",
        "Type the person's name, then upload a clear photo of the signature or draw it on the pad.",
        "On the Handwriting tab, photograph a page written naturally in dark ink. You get a reading of mind, emotions, confidence, relationships, work, money, energy and calm, with good aspects, areas for gentle attention and exercises to improve.",
        "Everything appears on this one page: the signature with numbered arrows on each sign found, readings for money, career, confidence, relationships, mind, energy and strokes to refine, then corrections to try.",
        "Further down: suggested signatures for the name, readings through classical schools, and the measurements.",
        "Optional details (legibility, size in cm) sharpen a few signs.",
        "The picture is measured on this device and is never sent anywhere. Erase it any time.",
      ]} />}>
      {tab === "handwriting" ? <HandwritingPane /> : <div className="space-y-3 p-3">
        <InputPane name={name} setName={setName} inp={inp} setInp={setInp} onSample={take} />
        {sample && (
          <div ref={resultsRef} className="scroll-mt-3 space-y-3">
            <Results sample={sample} name={name} inp={inp} school={school} setSchool={setSchool} onErase={erase} />
          </div>
        )}
        {!sample && <SignatureSuggestions name={name} />}
      </div>}
    </SoftwareShell>
  );
}

/* ───────── Input ───────── */

function InputPane({ name, setName, inp, setInp, onSample }: { name: string; setName: (v: string) => void; inp: SymbolInput; setInp: (v: SymbolInput) => void; onSample: (s: Sample) => void }) {
  const kind: Kind = "signature";
  const [mode, setMode] = useState<"upload" | "pad">("upload");
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Pane title="About the signature" bodyClass="space-y-3 p-3">
        <Field label="Name of the person (as written in the signature)">
          <input className={FIELD} value={name} maxLength={60} placeholder="e.g. Vinod Kumar" onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="How will you add it?">
          <select className={FIELD} value={mode} onChange={(e) => setMode(e.target.value as "upload" | "pad")}>
            <option value="upload">Upload a photo or scan</option>
            <option value="pad">Draw on the pad</option>
          </select>
        </Field>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Optional: could a stranger read it?">
            <select className={FIELD} value={inp.legibility} onChange={(e) => setInp({ ...inp, legibility: e.target.value as SymbolInput["legibility"] })}>
              <option value="auto">Not sure</option><option value="easy">Easily</option><option value="partly">Partly</option><option value="scribble">No, it is a scribble</option>
            </select>
          </Field>
          <Field label="Optional: capital letter height in cm">
            <input className={FIELD} inputMode="decimal" placeholder="e.g. 1.5" value={inp.capCm ?? ""} onChange={(e) => { const v = parseFloat(e.target.value); setInp({ ...inp, capCm: Number.isFinite(v) && v > 0 && v < 20 ? v : null }); }} />
          </Field>
        </div>
        <P>The picture is measured on this device and is not uploaded or stored. Closing or refreshing the page erases it.</P>
      </Pane>
      <Pane title="The sample" bodyClass="space-y-3 p-3">
        {mode === "upload" ? <Upload3 kind={kind} onSample={onSample} /> : <Pad kind={kind} onSample={onSample} />}
        <P>Best results: dark ink on plain white paper, even light, the writing filling most of the picture, no lines or shadows. For a full page of handwriting, use the Handwriting analysis tab.</P>
      </Pane>
    </div>
  );
}

function fromCanvas(c: HTMLCanvasElement, kind: Kind, extra: Parameters<typeof measure>[1]): Sample | null {
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const m = measure(ctx.getImageData(0, 0, c.width, c.height), extra);
  if (!m) return null;
  return { metrics: m, preview: c.toDataURL("image/png"), kind };
}

function Upload3({ kind, onSample }: { kind: Kind; onSample: (s: Sample) => void }) {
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
      const s = fromCanvas(c, kind, {});
      if (!s) toast.error("No writing found", { description: "Try a darker, clearer picture with the writing filling the frame." });
      else onSample(s);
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
      <span className="text-[13px] font-bold text-[var(--st-ink)]">{busy ? "Measuring…" : "Choose a photo or scan"}</span>
      <span className="text-[11.5px] text-[var(--st-ink)]/65">JPG, PNG or WebP. Stays on this device.</span>
      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );
}

function Pad({ kind, onSample }: { kind: Kind; onSample: (s: Sample) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef({ down: false, x: 0, y: 0, t: 0, dist: 0, time: 0, strokes: 0, pSum: 0, pN: 0, pen: false });
  const [inked, setInked] = useState(false);

  const clear = useCallback(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    st.current = { ...st.current, dist: 0, time: 0, strokes: 0, pSum: 0, pN: 0, pen: false };
    setInked(false);
  }, []);
  useEffect(() => { clear(); }, [clear]);

  const pos = (e: React.PointerEvent) => {
    const c = ref.current as HTMLCanvasElement;
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height] as const;
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = pos(e);
    Object.assign(st.current, { down: true, x, y, t: e.timeStamp });
    st.current.strokes++;
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = st.current;
    const ctx = ref.current?.getContext("2d");
    if (!s.down || !ctx) return;
    const [x, y] = pos(e);
    const pen = e.pointerType === "pen" && e.pressure > 0;
    const w = pen ? 1.5 + e.pressure * 5 : 3.2;
    ctx.strokeStyle = "#111";
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    const dt = e.timeStamp - s.t;
    if (dt > 0 && dt < 200) { s.dist += Math.hypot(x - s.x, y - s.y); s.time += dt; }
    if (pen) { s.pSum += e.pressure; s.pN++; s.pen = true; }
    s.x = x; s.y = y; s.t = e.timeStamp;
    setInked(true);
  };
  const up = () => { st.current.down = false; };

  const analyse = () => {
    const c = ref.current;
    if (!c) return;
    const s = st.current;
    const out = fromCanvas(c, kind, {
      drawn: true, strokes: s.strokes,
      speed: s.time > 200 ? s.dist / s.time : undefined,
      penPressure: s.pen && s.pN > 5 ? s.pSum / s.pN : undefined,
    });
    if (!out) toast.error("Not enough writing on the pad", { description: "Write a little larger, then try again." });
    else onSample(out);
  };

  return (
    <div className="space-y-2">
      <canvas ref={ref} width={PAD_W} height={PAD_H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        className="block w-full touch-none rounded-lg border border-[var(--st-line)] bg-white shadow-inner" style={{ aspectRatio: `${PAD_W}/${PAD_H}`, cursor: "crosshair" }} aria-label="Drawing pad" />
      <div className="flex gap-2">
        <button className={BTN} disabled={!inked} onClick={analyse}><ScanLine className="h-4 w-4" aria-hidden />Measure</button>
        <button className={BTN_GHOST} onClick={clear}><Eraser className="h-4 w-4" aria-hidden />Clear</button>
      </div>
    </div>
  );
}

function Row({ k, v, hint }: { k: string; v: ReactNode; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[var(--st-line)]/50 py-1.5 last:border-0" title={hint}>
      <span className="text-[12.5px] text-[var(--st-ink)]/75">{k}</span>
      <span className="text-right text-[13px] font-bold text-[var(--st-ink)]">{v}</span>
    </div>
  );
}

function StatementCard({ s }: { s: Statement }) {
  return (
    <article className="rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-3 break-inside-avoid">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-[13px] font-bold text-[var(--st-ink)]">{s.label}</h4>
        <span className="rounded-full bg-[var(--st-head)] px-2 py-0.5 text-[11px] font-semibold text-[var(--st-ink)]/80">{s.found}</span>
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--st-ink)]"><b className="text-[#0B5A42]">Strength. </b>{s.strength}</p>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--st-ink)]/85"><b className="text-[#B4531A]">Growth edge. </b>{s.edge}</p>
    </article>
  );
}

/* ───────── Results ───────── */

const TONE: Record<Lean, string> = { good: "#0B5A42", watch: "#C2410C", neutral: "#8A6A00" };
const present = (i: Indicator) => i.status === "Identified" || i.status === "Partially present";

interface Mark { n: number; ind: Indicator }

function Annotated({ sample, marks }: { sample: Sample; marks: Mark[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const img = new Image();
    img.onload = () => {
      const W = img.naturalWidth, H = img.naturalHeight, box = sample.metrics.box;
      const fs = Math.max(13, Math.round(W / 56));
      const font = `700 ${fs}px "Source Sans 3", system-ui, sans-serif`;
      ctx.font = font;
      const pillH = Math.round(fs * 1.8), rowH = pillH + 8, gap = 28;
      interface It { mk: Mark; tx: number; ty: number; rect?: Rect; line?: { x1: number; y1: number; x2: number; y2: number }; side: "top" | "bottom"; label: string; w: number; px: number; row: number }
      const items: It[] = marks.map((mk) => {
        const a = mk.ind.at, l = mk.ind.line;
        const label = `${mk.n} · ${mk.ind.name.replace(/^The /, "")}`;
        const w = Math.ceil(ctx.measureText(label).width + fs * 1.4);
        if (a) {
          const side: "top" | "bottom" = a.y + a.h / 2 < box.y + box.h * 0.55 ? "top" : "bottom";
          return { mk, rect: a, side, label, w, tx: a.x + a.w / 2, ty: side === "top" ? a.y - 4 : a.y + a.h + 4, px: 0, row: 0 };
        }
        const ln = l as NonNullable<typeof l>;
        const useRight = mk.ind.id === "runway";
        return { mk, line: ln, side: "top" as const, label, w, tx: useRight ? ln.x2 : ln.x1, ty: useRight ? ln.y2 : ln.y1, px: 0, row: 0 };
      });
      const rowsOf = { top: 0, bottom: 0 };
      for (const side of ["top", "bottom"] as const) {
        const rows: { x0: number; x1: number }[][] = [];
        for (const it of items.filter((i) => i.side === side).sort((p, q) => p.tx - q.tx)) {
          it.px = Math.max(4, Math.min(W - it.w - 4, it.tx - it.w / 2));
          let r = 0;
          while (rows[r]?.some((o) => it.px < o.x1 + 6 && it.px + it.w > o.x0 - 6)) r++;
          (rows[r] ??= []).push({ x0: it.px, x1: it.px + it.w });
          it.row = r;
        }
        rowsOf[side] = rows.length;
      }
      const padT = rowsOf.top ? rowsOf.top * rowH + gap : 12;
      const padB = rowsOf.bottom ? rowsOf.bottom * rowH + gap : 12;
      c.width = W; c.height = H + padT + padB;
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, padT);
      ctx.font = font; ctx.textBaseline = "middle";
      const rr = (x: number, y: number, w: number, h: number, r: number) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
      for (const it of items) {
        const col = TONE[it.mk.ind.lean];
        ctx.strokeStyle = col; ctx.fillStyle = col;
        ctx.lineWidth = Math.max(2, W / 380);
        ctx.setLineDash([7, 4]);
        if (it.rect) {
          const a = it.rect, pad = 5;
          ctx.save(); ctx.globalAlpha = 0.1; rr(a.x - pad, a.y + padT - pad, a.w + pad * 2, a.h + pad * 2, 6); ctx.fill(); ctx.restore();
          rr(a.x - pad, a.y + padT - pad, a.w + pad * 2, a.h + pad * 2, 6); ctx.stroke();
        } else if (it.line) {
          const l = it.line;
          ctx.beginPath(); ctx.moveTo(l.x1, l.y1 + padT); ctx.lineTo(l.x2, l.y2 + padT); ctx.stroke();
        }
        ctx.setLineDash([]);
        const py = it.side === "top" ? padT - gap - it.row * rowH - pillH : padT + H + gap + it.row * rowH;
        const ax = Math.max(it.px + 10, Math.min(it.px + it.w - 10, it.tx));
        const ay = it.side === "top" ? py + pillH : py;
        const ty = it.ty + padT;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(it.tx, ty); ctx.stroke();
        const ang = Math.atan2(ty - ay, it.tx - ax), hs = fs * 0.75;
        ctx.beginPath(); ctx.moveTo(it.tx, ty);
        ctx.lineTo(it.tx - hs * Math.cos(ang - 0.45), ty - hs * Math.sin(ang - 0.45));
        ctx.lineTo(it.tx - hs * Math.cos(ang + 0.45), ty - hs * Math.sin(ang + 0.45));
        ctx.closePath(); ctx.fill();
        rr(it.px, py, it.w, pillH, pillH / 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillText(it.label, it.px + fs * 0.7, py + pillH / 2 + 1);
      }
    };
    img.src = sample.preview;
  }, [sample, marks]);
  return <canvas ref={ref} className="block w-full rounded border border-[var(--st-line)] bg-white" aria-label="Your signature with numbered arrows pointing at each sign found" />;
}

const CHIP: Record<Indicator["status"], string> = {
  Identified: "bg-[#0B5A42] text-white", "Partially present": "bg-[#B07C00] text-white", Absent: "bg-[var(--st-head)] text-[var(--st-ink)]", "Not assessed": "bg-[var(--st-head)] text-[var(--st-ink)]",
};

function IndicatorCard({ i, n }: { i: Indicator; n?: number }) {
  return (
    <article className="rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-3 break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-[13px] font-bold text-[var(--st-ink)]">
          {n != null && <span className="grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold text-white" style={{ background: TONE[i.lean] }}>{n}</span>}
          {i.name}
        </h4>
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", CHIP[i.status])}>{i.status}</span>
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--st-ink)]/85"><b>Seen. </b>{i.evidence}</p>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--st-ink)]"><b className={i.lean === "watch" ? "text-[#B4531A]" : "text-[#0B5A42]"}>Indicates. </b>{i.meaning}</p>
      {i.src && <p className="mt-1.5 text-[11px] italic text-[var(--st-ink)]/55">Basis: {i.src}</p>}
      {i.fix && <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--st-ink)]"><b className="text-[var(--st-accent)]">Adjust. </b>{i.fix}</p>}
    </article>
  );
}

function AreaCard({ a, refName }: { a: AreaScore; refName: (c: { id: string; name: string }) => string }) {
  const col = scoreColor(a.stars);
  return (
    <Pane title={a.def.label} right={<span className="flex items-center gap-2"><Stars value={a.stars} size={14} /><b style={{ color: col }}>{a.pct}%</b></span>} bodyClass="p-3">
      <div className="grid items-start gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-1"><Ring pct={a.pct} stars={a.stars} size={104} /><span className="text-[12px] font-extrabold" style={{ color: col }}>{a.label}</span></div>
        <div className="space-y-2">
          <p className="text-[12px] italic text-[var(--st-ink)]/70">{a.def.asks}</p>
          <p className="text-[13px] leading-relaxed text-[var(--st-ink)]"><b>Prediction. </b>{a.text}</p>
          <div className="flex flex-wrap gap-1.5">
            {a.up.map((c) => <span key={c.id} className="rounded-full px-2.5 py-1 text-[11.5px] font-bold text-white" style={{ background: GOOD }} title={c.ind.evidence}>+ {refName(c)}</span>)}
            {a.down.map((c) => <span key={c.id} className="rounded-full px-2.5 py-1 text-[11.5px] font-bold text-white" style={{ background: WARN }} title={c.ind.evidence}>− {refName(c)}</span>)}
            {!a.up.length && !a.down.length && <span className="text-[12px] text-[var(--st-ink)]/65">No strong sign pulls this area either way.</span>}
          </div>
          {a.down.some((c) => c.ind.fix) && <p className="text-[12.5px] text-[var(--st-ink)]"><b className="text-[var(--st-accent)]">To improve. </b>{a.down.find((c) => c.ind.fix)?.ind.fix}</p>}
        </div>
      </div>
    </Pane>
  );
}

function Results({ sample, name, inp, school, setSchool, onErase }: { sample: Sample; name: string; inp: SymbolInput; school: string; setSchool: (s: string) => void; onErase: () => void }) {
  const m = sample.metrics;
  const q = m.quality;
  const list = useMemo(() => indicators(m, inp).sort((a, b) => AREAS.findIndex((x) => x.id === a.area) - AREAS.findIndex((x) => x.id === b.area)), [m, inp]);
  const marks = useMemo<Mark[]>(() => list.filter((i) => present(i) && (i.at || i.line)).map((ind, k) => ({ n: k + 1, ind })), [list]);
  const num = useMemo(() => new Map(marks.map((k) => [k.ind.id, k.n])), [marks]);
  const good = list.filter((i) => i.lean === "good" && present(i));
  const watch = list.filter((i) => i.lean === "watch" && i.fix);
  const nm = name.trim();
  const sc = useMemo(() => scoreAreas(list, m), [list, m]);
  const traits = useMemo(() => traitScores(sc.values), [sc]);
  const ov = sc.overall;
  const ref = (c: { id: string; name: string }) => `${num.get(c.id) ? `#${num.get(c.id)} ` : ""}${c.name}`;
  const slantV = Math.max(-1, Math.min(1, m.slant / 40));
  const riseV = m.baseline == null ? 0 : Math.max(-1, Math.min(1, (m.baseline - 5) / 35));
  const sizeP = Math.round(Math.min(1, m.midRel / 0.35) * 100);
  const gapV = m.gapRel == null ? 0 : Math.max(-1, Math.min(1, (m.gapRel - 0.6) / 0.8));

  return (
    <>
      <Pane title={nm ? `Signature of ${nm}, with the signs found` : "Your signature, with the signs found"} bodyClass="space-y-3 p-3">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          <div className="space-y-2">
            <Annotated sample={sample} marks={marks} />
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--st-ink)]/80">
              <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full" style={{ background: TONE.good }} />Favourable sign</span>
              <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full" style={{ background: TONE.neutral }} />Neutral sign</span>
              <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full" style={{ background: TONE.watch }} />Stroke to refine</span>
              <span>Each number matches a sign below.</span>
            </p>
          </div>
          <div className="space-y-2">
            <H3>Reading confidence</H3>
            <Tone tone={q.level === "high" ? "good" : q.level === "medium" ? "mixed" : "bad"}>{q.level === "high" ? "High" : q.level === "medium" ? "Medium" : "Low"}</Tone>
            {q.notes.length ? <ul className="list-disc space-y-1 pl-4 text-[12px] text-[var(--st-ink)]/80">{q.notes.map((x) => <li key={x}>{x}</li>)}</ul> : <P>The sample looks clean enough to measure well.</P>}
            <P>{marks.length} sign{marks.length === 1 ? "" : "s"} marked on the picture. Signs with no fixed place (slant of the whole name, size, spacing) are described in the cards.</P>
            <button className={BTN_GHOST} onClick={onErase}><Eraser className="h-4 w-4" aria-hidden />Erase this sample</button>
          </div>
        </div>
        <MethodNote>These signs come from signature symbolism, found by simple shape tests on your picture, so "Partially present" often means "unclear". They are indications for reflection, not financial advice and not a forecast. Guidance, not a guarantee.</MethodNote>
      </Pane>

      <Pane title={nm ? `Overall Signature of ${nm}` : "Overall Signature"} bodyClass="space-y-4 p-3">
        <div className="grid items-center gap-4 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col items-center gap-1">
            <Ring pct={ov.pct} stars={ov.stars} size={150} />
            <Stars value={ov.stars} size={22} />
            <span className="text-[13px] font-extrabold" style={{ color: scoreColor(ov.stars) }}>{ov.label}</span>
          </div>
          <div className="space-y-2">
            <H3>What the signature suggests</H3>
            <p className="text-[13.5px] leading-relaxed text-[var(--st-ink)]">{ov.text}</p>
            <div>
              <p className="text-[12px] font-bold" style={{ color: GOOD }}>Why the stars are up</p>
              <ul className="list-disc pl-4 text-[12.5px] text-[var(--st-ink)]">{ov.up.length ? ov.up.map((c) => <li key={c.id}>{ref(c)}: {c.ind.evidence}</li>) : <li>No strong favourable sign was found.</li>}</ul>
            </div>
            <div>
              <p className="text-[12px] font-bold" style={{ color: WARN }}>What holds them back</p>
              <ul className="list-disc pl-4 text-[12.5px] text-[var(--st-ink)]">{ov.down.length ? ov.down.map((c) => <li key={c.id}>{ref(c)}: {c.ind.evidence}</li>) : <li>No stroke stands out as needing refinement.</li>}</ul>
            </div>
          </div>
          <Radar areas={sc.areas} />
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Gauge v={slantV} title="Slant" value={`${m.slant > 0 ? "+" : ""}${m.slant}°`} note={m.slant > 4 ? "Warm, outgoing" : m.slant < -4 ? "Private, guarded" : "Balanced"} zones={["#B07C00", "#0B5A42", "#7A1F2B"]} />
          <Gauge v={riseV} title="Line direction" value={m.baseline == null ? "n/a" : `${m.baseline > 0 ? "+" : ""}${m.baseline.toFixed(0)}°`} note={m.baseline == null ? "Too short" : m.baseline > 35 ? "Over-reaching" : m.baseline >= 8 ? "Optimistic, rising" : m.baseline < -3 ? "Tired, low mood" : "Level, steady"} zones={["#C2410C", "#B07C00", "#0B5A42"]} />
          <Gauge v={sizeP / 50 - 1} title="Size" value={`${sizeP}%`} note={sizeP > 60 ? "Bold presence" : sizeP < 28 ? "Modest, inward" : "Adaptable"} zones={["#B07C00", "#0B5A42", "#7A1F2B"]} />
          <Gauge v={gapV} title="Spacing" value={m.gapRel == null ? "n/a" : `${Math.round(m.gapRel * 100)}%`} note={m.gapRel == null ? "Too short" : m.gapRel < 0.3 ? "Close, clingy" : m.gapRel > 0.9 ? "Needs room" : "Comfortable"} zones={["#B07C00", "#0B5A42", "#B07C00"]} />
        </div>
      </Pane>

      <Pane title="Life-area scorecard" bodyClass="space-y-3 p-3">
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

      {sc.areas.map((a) => <AreaCard key={a.def.id} a={a} refName={ref} />)}

      <Pane title="Ink heat map and zones" bodyClass="space-y-3 p-3"><InkHeatmap m={m} preview={sample.preview} /></Pane>
      <Pane title="Which signs shaped which score" bodyClass="space-y-3 p-3"><InfluenceMatrix areas={sc.areas} nums={num} /></Pane>

      <details className="rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-3">
        <summary className="cursor-pointer text-[13px] font-bold text-[var(--st-ink)]">All signs found, with explanation cards</summary>
        <div className="mt-3 space-y-3">
      {AREAS.map((a) => {
        const own = list.filter((i) => i.area === a.id);
        const shown = own.filter(present);
        const hidden = own.filter((i) => !present(i));
        const elsewhere = a.id === "Strokes to Refine" ? list.filter((i) => i.lean === "watch" && i.area !== a.id && present(i)) : [];
        return (
          <Pane key={a.id} title={a.id} bodyClass="space-y-3 p-3">
            <P>{a.blurb}</P>
            {shown.length > 0 && <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shown.map((i) => <IndicatorCard key={i.id} i={i} n={num.get(i.id)} />)}</div>}
            {shown.length === 0 && <P><b>No signs found here in this sample.</b></P>}
            {elsewhere.length > 0 && (
              <p className="rounded border border-[#C2410C]/40 bg-[#F26B1D]/10 p-2 text-[12.5px] text-[var(--st-ink)]">
                <b>Also flagged in other areas:</b> {elsewhere.map((i) => `${num.get(i.id) ? `#${num.get(i.id)} ` : ""}${i.name} (${i.area})`).join("; ")}.
              </p>
            )}
            {hidden.length > 0 && (
              <p className="text-[12px] leading-relaxed text-[var(--st-ink)]/70"><b>Checked, not found or not assessed:</b> {hidden.map((i) => `${i.name} (${i.evidence.replace(/\.$/, "")})`).join(" · ")}</p>
            )}
          </Pane>
        );
      })}

        </div>
      </details>

      <Pane title="Graphotherapy Recommendation Dashboard" bodyClass="space-y-3 p-3">
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <H3>What is working</H3>
            {good.length ? <ul className="mt-1 list-disc space-y-1 pl-4 text-[12.5px] text-[var(--st-ink)]">{good.map((i) => <li key={i.id}><b>{num.get(i.id) ? `#${num.get(i.id)} ` : ""}{i.name}</b> ({i.area}). {i.meaning}</li>)}</ul> : <P>No strong favourable signs were found. That is common, and says little.</P>}
          </div>
          <div>
            <H3>Corrections to try</H3>
            {watch.length ? <ol className="mt-1 list-decimal space-y-1.5 pl-4 text-[12.5px] text-[var(--st-ink)]">{watch.map((i) => <li key={i.id}><b>{num.get(i.id) ? `#${num.get(i.id)} ` : ""}{i.name}</b> ({i.area}). {i.fix}</li>)}</ol> : <P>No correction is suggested for this sample.</P>}
          </div>
        </div>
        <MethodNote>Graphotherapy is a folk practice: the idea is that slowly changing a stroke can shift how you feel about yourself. There is no scientific proof that it changes your confidence, relationships or finances. Treat it as a calm daily habit, not a remedy. Keep your bank and legal signature as registered.</MethodNote>
      </Pane>

      <SignatureSuggestions name={name} current={{ list, m }} />
    </>
  );
}
