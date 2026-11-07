import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Hand, Eraser, Upload, Printer, X, RotateCcw, Trash2 } from "lucide-react";
import { SoftwareShell, ToolBtn, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane } from "@/components/studio/ui";
import { FIELD, BTN, BTN_GHOST, Field, MethodNote, P, H3 } from "@/components/studio/kit";
import { Stars, Ring, Radar, Meter, InfluenceMatrix, scoreColor } from "@/components/studio/SignatureCharts";
import { scoreAreas, type AreaScore } from "@/lib/graphology/scoring";
import { prepare, fitHand, type Prepared, type HandFit } from "@/lib/palmistry/measure";
import { ANCHOR_STEPS, LINES, MOUNTS, type P as Pt } from "@/lib/palmistry/template";
import { palmSigns, PALM_AREAS, palmTraits, compareNotes, eventWindows, lineValue, LINE_TEXT, mountText, mountLabel, type HandId } from "@/lib/palmistry/signs";
import { cn } from "@/lib/utils";

const THEME: Record<string, string> = {
  "--st-title": "#3B0F18", "--st-title-ink": "#F6E3B8", "--st-bg": "#FBF4E8", "--st-head": "#EFE0C6", "--st-pane": "#FFFBF3",
  "--st-sel": "#F3DFC0", "--st-line": "#D3B98C", "--st-ink": "#3A1A14", "--st-accent": "#7A1F2B", "--st-zebra": "#EEDDBF",
};
const TABS = [{ id: "reading", label: "Palm reading", icon: Hand }] as const;
const DISCLAIMER = "This reading draws on knowledge from the shastras and classic books of palmistry handed down by sages and gurus. Please take it as directional information only, for reflection. We do not claim that any event will happen as written. It is not medical, legal or financial advice.";

interface HandState { prep: Prepared; pts: Pt[]; fit: HandFit | null }
const HANDS: { id: HandId; label: string; note: string }[] = [
  { id: "right", label: "Right hand", note: "Traditionally shows what life has shaped" },
  { id: "left", label: "Left hand", note: "Traditionally shows natural gifts" },
];

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("bad image")); };
    img.src = url;
  });
}

export default function PalmistryStudio() {
  const nav = useNavigate();
  const [help, setHelp] = useState(false);
  const [name, setName] = useState("");
  const [hands, setHands] = useState<Partial<Record<HandId, HandState>>>({});
  const resultsRef = useRef<HTMLDivElement>(null);
  const loaded = Object.keys(hands).length;
  const fits = useMemo(() => ({ left: hands.left?.fit ?? undefined, right: hands.right?.fit ?? undefined }), [hands]);
  const hasFit = !!(fits.left || fits.right);

  const upload = async (id: HandId, e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const img = await loadImage(f);
      const prep = prepare(img);
      setHands((h) => ({ ...h, [id]: { prep, pts: [], fit: null } }));
    } catch { toast.error("That file could not be opened as a photo."); }
  };
  const tap = (id: HandId, p: Pt) => setHands((h) => {
    const cur = h[id];
    if (!cur || cur.pts.length >= 3) return h;
    const pts = [...cur.pts, p];
    const fit = pts.length === 3 ? fitHand(cur.prep, pts) : null;
    if (fit) window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
    return { ...h, [id]: { ...cur, pts, fit } };
  });
  const redo = (id: HandId) => setHands((h) => (h[id] ? { ...h, [id]: { ...h[id]!, pts: [], fit: null } } : h));
  const remove = (id: HandId) => setHands((h) => { const n = { ...h }; delete n[id]; return n; });
  const eraseAll = () => { setHands({}); toast.success("Photos erased from this page"); };

  const menus: ShellMenu[] = [
    { label: "File", items: [
      { label: "Print reading…", icon: Printer, disabled: !hasFit, onSelect: () => window.print() },
      { label: "Erase both photos", icon: Eraser, disabled: !loaded, onSelect: eraseAll },
      "sep",
      { label: "Close software", icon: X, onSelect: () => nav("/software") },
    ] },
    { label: "Help", items: [
      { label: "How to use Palmistry Studio", onSelect: () => setHelp(true) },
      { label: "All software", onSelect: () => nav("/software") },
    ] },
  ];

  return (
    <SoftwareShell app="Palmistry Studio" docTitle="Palm reading" vars={THEME} menus={menus} tabs={TABS} tab="reading" onTab={() => undefined}
      toolbar={<>
        <ToolBtn icon={Printer} label="Print" onClick={() => window.print()} disabled={!hasFit} />
        <ToolBtn icon={Eraser} label="Erase photos" onClick={eraseAll} disabled={!loaded} />
      </>}
      status={<><span>{loaded ? `${loaded} palm photo${loaded > 1 ? "s" : ""} loaded` : "No palm photo loaded"}</span><span className="hidden sm:inline">· Measured in your browser, never uploaded</span></>}
      disclaimer={DISCLAIMER}
      dialogs={<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Palmistry Studio" lines={[
        "Take a clear photo of each open palm in daylight, fingers slightly apart, palm facing the camera. Both hands give the fullest reading; one is enough.",
        "Tap three points on each photo: the wrist centre, the base of the index finger and the base of the little finger. The classical lines and mounts are then laid over your photo.",
        "Below you will find a numbered picture, a reading for each line and mount, a life-area scorecard, and approximate timing windows.",
        "The photo is measured on this device and never sent anywhere. Erase it any time.",
        "The reading is a template-fit estimate from a photo, so a clearer photo gives a more faithful result.",
      ]} />}>
      <div className="space-y-3 p-3">
        <Pane title="Palm photos" bodyClass="space-y-3 p-3">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="space-y-3">
              <Field label="Name of the person (optional)">
                <input className={FIELD} value={name} maxLength={60} placeholder="e.g. Vinod Kumar" onChange={(e) => setName(e.target.value)} />
              </Field>
              <P>Open the palm flat, fingers slightly apart, in soft daylight. Keep the whole palm and the wrist in the frame. Your photos stay on this device.</P>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {HANDS.map((h) => (
                <label key={h.id} className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-[var(--st-line)] bg-[var(--st-head)]/40 p-4 text-center transition hover:border-[var(--st-accent)]">
                  <Upload className="h-5 w-5 text-[var(--st-accent)]" aria-hidden />
                  <span className="text-[13px] font-bold text-[var(--st-ink)]">{hands[h.id] ? `Replace ${h.label.toLowerCase()}` : `Add ${h.label.toLowerCase()}`}</span>
                  <span className="text-[11.5px] text-[var(--st-ink)]/65">{h.note}</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(h.id, e)} />
                </label>
              ))}
            </div>
          </div>
        </Pane>

        {HANDS.filter((h) => hands[h.id]).map((h) => {
          const st = hands[h.id]!;
          return (
            <Pane key={h.id} title={`${h.label} · ${st.pts.length < 3 ? `step ${st.pts.length + 1} of 3` : "lines placed"}`}
              right={<span className="flex gap-1.5"><button className={BTN_GHOST} onClick={() => redo(h.id)}><RotateCcw className="h-3.5 w-3.5" aria-hidden />Redo points</button><button className={BTN_GHOST} onClick={() => remove(h.id)}><Trash2 className="h-3.5 w-3.5" aria-hidden />Remove</button></span>} bodyClass="space-y-2 p-3">
              {st.pts.length < 3 && <p className="rounded bg-[var(--st-accent)] px-3 py-1.5 text-[12.5px] font-bold text-white">{ANCHOR_STEPS[st.pts.length]}</p>}
              <div className="mx-auto max-w-[520px]"><HandCanvas st={st} onTap={(p) => tap(h.id, p)} /></div>
              {st.fit && <Legend fit={st.fit} />}
            </Pane>
          );
        })}

        {hasFit && <div ref={resultsRef} className="scroll-mt-3 space-y-3"><Results name={name} fits={fits} /></div>}
        {!hasFit && (
          <Pane title="What you will see" bodyClass="space-y-2 p-3">
            <P>Your palm with the Life, Head, Heart, Fate, Sun and Health lines and the eight mounts marked and numbered, a gentle reading of each, a scorecard for nine areas of life, left and right hand comparison and approximate timing windows.</P>
          </Pane>
        )}
      </div>
    </SoftwareShell>
  );
}

function HandCanvas({ st, onTap }: { st: HandState; onTap: (p: Pt) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [ready, setReady] = useState(0);
  useEffect(() => {
    const img = new Image();
    img.onload = () => { imgRef.current = img; setReady((n) => n + 1); };
    img.src = st.prep.url;
  }, [st.prep]);
  useEffect(() => {
    const c = ref.current, img = imgRef.current;
    if (!c || !img) return;
    const { w, h } = st.prep;
    c.width = w; c.height = h;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0, w, h);
    const fs = Math.max(12, w / 38);
    if (st.fit) {
      g.lineCap = "round"; g.lineJoin = "round";
      for (const m of st.fit.mounts) { g.strokeStyle = "rgba(255,255,255,0.75)"; g.setLineDash([4, 4]); g.lineWidth = 1.5; g.beginPath(); g.arc(m.at.x, m.at.y, m.r, 0, Math.PI * 2); g.stroke(); }
      g.setLineDash([]);
      st.fit.lines.forEach((l, k) => {
        const ln = LINES[k];
        g.strokeStyle = "rgba(0,0,0,0.55)"; g.lineWidth = 6;
        g.beginPath(); l.pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke();
        g.strokeStyle = ln.color; g.lineWidth = 3.5; g.stroke();
        const mid = l.pts[Math.floor(l.pts.length * 0.4)];
        g.fillStyle = ln.color; g.beginPath(); g.arc(mid.x, mid.y, fs * 0.8, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke();
        g.fillStyle = "#fff"; g.font = `bold ${fs}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(k + 1), mid.x, mid.y + 1);
      });
    }
    st.pts.forEach((q, k) => {
      g.fillStyle = "#FACC15"; g.strokeStyle = "#3B0F18"; g.lineWidth = 2;
      g.beginPath(); g.arc(q.x, q.y, fs * 0.55, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = "#3B0F18"; g.font = `bold ${fs * 0.75}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(["W", "I", "L"][k], q.x, q.y + 1);
    });
  }, [st, ready]);
  const click = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = ref.current;
    if (!c || st.pts.length >= 3) return;
    const r = c.getBoundingClientRect();
    onTap({ x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height });
  };
  return <canvas ref={ref} onClick={click} className={cn("block w-full rounded border border-[var(--st-line)] bg-white", st.pts.length < 3 && "cursor-crosshair")} aria-label="Your palm photo. Tap the three guide points; the classical lines are then drawn over it." />;
}

function Legend({ fit }: { fit: HandFit }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[var(--st-ink)]">
      {LINES.map((l, k) => <span key={l.id} className="inline-flex items-center gap-1.5"><b className="grid h-4 w-4 place-items-center rounded-full text-[10px] text-white" style={{ background: l.color }}>{k + 1}</b>{l.name}</span>)}
      <span className="text-[var(--st-ink)]/60">Photo fit confidence: {fit.overall > 0.4 ? "good" : fit.overall > 0.25 ? "fair" : "low (a brighter, sharper photo may help)"}</span>
    </div>
  );
}

const sec = (title: string, children: ReactNode) => <Pane title={title} bodyClass="space-y-3 p-3">{children}</Pane>;

function AreaCard({ a }: { a: AreaScore }) {
  const col = scoreColor(a.stars);
  return (
    <Pane title={a.def.label} right={<span className="flex items-center gap-2"><Stars value={a.stars} size={14} /><b style={{ color: col }}>{a.pct}%</b></span>} bodyClass="p-3">
      <div className="grid items-start gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-1"><Ring pct={a.pct} stars={a.stars} size={96} /><span className="text-[12px] font-extrabold" style={{ color: col }}>{a.label}</span></div>
        <div className="space-y-2">
          <p className="text-[12px] italic text-[var(--st-ink)]/70">{a.def.asks}</p>
          <p className="text-[13px] leading-relaxed text-[var(--st-ink)]">{a.text}</p>
          <div className="flex flex-wrap gap-1.5">
            {a.up.map((c) => <span key={c.id} className="rounded-full bg-[#0B5A42] px-2.5 py-1 text-[11.5px] font-bold text-white">{c.name}</span>)}
          </div>
        </div>
      </div>
    </Pane>
  );
}

function Results({ name, fits }: { name: string; fits: { left?: HandFit; right?: HandFit } }) {
  const list = useMemo(() => palmSigns(fits), [fits]);
  const sc = useMemo(() => scoreAreas(list, null as never, undefined, PALM_AREAS), [list]);
  const traits = useMemo(() => palmTraits(sc.values), [sc]);
  const notes = useMemo(() => compareNotes(fits), [fits]);
  const wins = useMemo(() => eventWindows(fits), [fits]);
  const nums = useMemo(() => new Map(LINES.map((l, k) => [l.id, k + 1])), []);
  const nm = name.trim();
  const ref = fits.right ?? fits.left!;
  const lineSigns = list.filter((i) => LINES.some((l) => l.id === i.id));
  const mountSigns = list.filter((i) => MOUNTS.some((m) => m.id === i.id));
  const ov = sc.overall;
  const only = !fits.left || !fits.right ? (fits.right ? "right" : "left") : null;
  return (
    <>
      {sec(nm ? `Palm reading for ${nm}` : "Palm reading", <>
        <div className="grid items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div className="flex flex-col items-center gap-1"><Ring pct={ov.pct} stars={ov.stars} size={120} /><span className="text-[13px] font-extrabold" style={{ color: scoreColor(ov.stars) }}>{ov.label}</span></div>
          <div className="space-y-2">
            <P>{ov.text}</P>
            <P>This is a gentle summary of how clearly the classical lines and mounts show on {only ? `the ${only} hand` : "both hands"}. It describes tendencies for reflection, never a forecast.</P>
            {only && <P>Adding the {only === "right" ? "left" : "right"} palm as well gives a fuller picture and a hand comparison.</P>}
          </div>
        </div>
        <div className="mx-auto max-w-[360px]"><Radar areas={sc.areas} /></div>
      </>)}

      {sec("The lines of your palm", <div className="grid gap-3 lg:grid-cols-2">
        {lineSigns.map((i) => {
          const ln = LINES.find((l) => l.id === i.id)!;
          return (
            <article key={i.id} className="break-inside-avoid rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-3">
              <h4 className="flex items-center gap-2 text-[13px] font-bold text-[var(--st-ink)]"><span className="grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold text-white" style={{ background: ln.color }}>{nums.get(i.id)}</span>{i.name}</h4>
              <p className="mt-1 text-[12px] italic text-[var(--st-ink)]/65">{LINE_TEXT[i.id].role}</p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--st-ink)]/85"><b>Seen. </b>{i.evidence}</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--st-ink)]"><b className="text-[#0B5A42]">Indicates. </b>{i.meaning}</p>
              {i.fix && <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--st-ink)]"><b className="text-[var(--st-accent)]">Nourish. </b>{i.fix}</p>}
              {i.src && <p className="mt-1.5 text-[11px] italic text-[var(--st-ink)]/55">Basis: {i.src}</p>}
            </article>
          );
        })}
      </div>)}

      {sec("The mounts", <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {mountSigns.map((i) => {
          const d = ref.mounts.find((m) => m.id === i.id)!.density;
          return (
            <article key={i.id} className="rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-2.5">
              <h4 className="text-[12.5px] font-bold text-[var(--st-ink)]">{i.name}</h4>
              <span className="text-[11px] font-bold text-[var(--st-accent)]">{mountLabel(d)}</span>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--st-ink)]/85">{mountText(i.id, d)}</p>
            </article>
          );
        })}
      </div>)}

      {sec("Nine areas of life", <div className="grid gap-3 lg:grid-cols-2">{sc.areas.map((a) => <AreaCard key={a.def.id} a={a} />)}</div>)}

      {sec("Temperament meters", <div className="grid gap-3 sm:grid-cols-2">{traits.map((t) => <Meter key={t.id} label={t.label} pct={t.pct} />)}</div>)}

      {sec("Which marks support which areas", <InfluenceMatrix areas={sc.areas} nums={nums} />)}

      {notes.length > 0 && sec("Left and right hand compared", <>
        <P>In the classical view the left hand shows natural gifts and the right hand shows what life and effort have shaped.</P>
        <ul className="list-disc space-y-1 pl-5 text-[12.5px] text-[var(--st-ink)]">{notes.map((n) => <li key={n.name}><b>{n.name}. </b>{n.text}</li>)}</ul>
      </>)}

      {sec("Timing windows (approximate)", <>
        <P>Classical authors read a line from one end to the other on a scale of about 70 years. These windows follow that scale and are only a rough guide, give or take about five years, because authors differ. They describe themes, not events.</P>
        {wins.length ? (
          <ol className="space-y-1.5">{wins.map((w, k) => (
            <li key={k} className="flex gap-3 rounded border border-[var(--st-line)] bg-[var(--st-pane)] p-2 text-[12.5px] text-[var(--st-ink)]">
              <span className={cn("h-fit shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold text-white", w.kind === "strong" ? "bg-[#0B5A42]" : "bg-[#B07C00]")}>Ages {w.from}–{w.to}</span>
              <span><b>{w.line}. </b>{w.text}</span>
            </li>
          ))}</ol>
        ) : <P>The lines appear even and continuous, so no distinct windows stand out in this photo.</P>}
        <div className="rounded border border-[var(--st-line)] bg-[var(--st-head)]/40 p-2" aria-hidden>
          <div className="relative h-6">
            {wins.map((w, k) => <span key={k} className={cn("absolute top-0 h-6 rounded opacity-80", w.kind === "strong" ? "bg-[#0B5A42]" : "bg-[#B07C00]")} style={{ left: `${(w.from / 70) * 100}%`, width: `${Math.max(1.5, ((w.to - w.from) / 70) * 100)}%` }} />)}
          </div>
          <div className="mt-1 flex justify-between text-[10.5px] text-[var(--st-ink)]/60"><span>0</span><span>20</span><span>35</span><span>50</span><span>70</span></div>
        </div>
      </>)}

      <MethodNote>Lines are traced from your photo by fitting a standard palm template, then measuring how clearly each line shows. It is an estimate, not an exact scan, and a sharper photo in daylight gives a truer fit. Readings follow the classical palmistry of Cheiro (Language of the Hand) and Benham (The Laws of Scientific Hand Reading), read in a gentle, tentative way. Palmistry is a traditional practice and is not scientifically validated.</MethodNote>
    </>
  );
}
