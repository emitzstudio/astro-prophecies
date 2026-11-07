import type { CSSProperties, ReactNode } from "react";
import "@fontsource/great-vibes/latin-400.css";
import "@fontsource/mrs-saint-delafield/latin-400.css";
import "@fontsource/allura/latin-400.css";
import "@fontsource/herr-von-muellerhoff/latin-400.css";
import "@fontsource/mr-dafoe/latin-400.css";
import { Pane } from "@/components/studio/ui";
import { MethodNote, P } from "@/components/studio/kit";
import { Stars, Radar, scoreColor, GOOD } from "@/components/studio/SignatureCharts";
import { scoreAreas, type AreaScore } from "@/lib/graphology/scoring";
import type { Indicator } from "@/lib/graphology/symbols";
import type { Metrics } from "@/lib/graphology/measure";

const INK = "#1a1412";

const cap = (w: string) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w);
function parse(raw: string) {
  const words = raw.trim().split(/\s+/).filter(Boolean).map((w) => (w === w.toUpperCase() || w === w.toLowerCase() ? cap(w) : w));
  return { first: words[0] ?? "", last: words.length > 1 ? words[words.length - 1] : "", all: words };
}

interface Style {
  id: string;
  title: string;
  font: string;
  size: number;
  rotate: number;
  underline: boolean;
  swoosh: boolean;
  bigInitial: boolean;
  text: (n: ReturnType<typeof parse>) => string;
  why: string[];
  how: string;
  /** Sign values this signature would reach, from -1 (caution) to 1 (favourable). */
  set: Record<string, number>;
  fixes: string[];
}

const STYLES: Style[] = [
  {
    id: "rise", title: "The Rising Executive", font: "'Mrs Saint Delafield'", size: 76, rotate: -8, underline: true, swoosh: false, bigInitial: false,
    text: (n) => n.all.join(" "),
    set: { runway: 1, underline: 1, closing: 1 }, fixes: ["Rising line", "One firm underline", "Upward ending"], why: ["Rising Runway: a steady 10° to 30° climb reads as optimism and growth.", "Supporting Underline: one firm line reads as self-reliance and leadership."],
    how: "Sign the full name in one flowing motion, climbing gently to the right. Start the underline beneath the first letter and stop beneath the last.",
  },
  {
    id: "loop", title: "The Prosperity Loop", font: "'Great Vibes'", size: 54, rotate: -5, underline: false, swoosh: false, bigInitial: true,
    text: (n) => n.all.join(" "),
    set: { bag: 1, initial: 1 }, fixes: ["Closed money loops", "Taller first letter"], why: ["Money Bag: round, fully closed loops are read as keeping what you earn.", "Dominant Initial: a taller first letter reads as pride in your name and a leader's presence."],
    how: "Make every loop in your name (g, j, y, z, or a round capital) full and closed. Make the first letter about one and a half times taller than the rest.",
  },
  {
    id: "open", title: "The Open Horizon", font: "'Allura'", size: 58, rotate: -6, underline: false, swoosh: true, bigInitial: false,
    text: (n) => n.all.join(" "),
    set: { closing: 1, cocoon: 0, runway: 0.6 }, fixes: ["Upward ending", "Open, not wrapped", "Gentle rise"], why: ["Closing Stroke: an upward finish reads as hope and reaching toward people.", "No Cocoon: an open ending avoids the defensive, wrapped-in look."],
    how: "End with a stroke that lifts up and away to the right. Never curl it back around the name.",
  },
  {
    id: "bold", title: "The Bold Presence", font: "'Mr Dafoe'", size: 52, rotate: -3, underline: true, swoosh: false, bigInitial: true,
    text: (n) => (n.last ? `${n.first} ${n.last}` : n.first),
    set: { size: 0.8, weight: 0.6, initial: 1, underline: 1 }, fixes: ["Larger size", "Firmer pressure", "Taller first letter", "One underline"], why: ["Signature Size: larger, heavier writing reads as a confident public image.", "Underline and Dominant Initial: together read as leadership and self-assurance."],
    how: "Sign a little larger than you do now with a firm, even pressure. Use first name and surname only, and one underline.",
  },
  {
    id: "mono", title: "The Compact Monogram", font: "'Herr Von Muellerhoff'", size: 92, rotate: -6, underline: false, swoosh: false, bigInitial: false,
    text: (n) => (n.last ? `${n.first[0]}. ${n.last}` : n.first),
    set: { steady: 0.8, embellish: 1, legible: 1, rhythm: 0.6 }, fixes: ["Even baseline", "No tangled flourish", "Easy to read", "Even rhythm"], why: ["Compact and consistent: easy to repeat the same way every time.", "Reads as focused and composed, with a clear first letter."],
    how: "Use the first initial and the full surname. Keep it small and neat, and sign it the same way each time.",
  },
];

function Sig({ s, n }: { s: Style; n: ReturnType<typeof parse> }) {
  const t = s.text(n);
  const base: CSSProperties = { fontFamily: `${s.font}, cursive`, fontSize: s.size, lineHeight: 1.15, color: INK, whiteSpace: "nowrap" };
  let body: ReactNode = t;
  if (s.bigInitial && t) body = <><span style={{ fontSize: "1.5em", lineHeight: 0 }}>{t[0]}</span>{t.slice(1)}</>;
  return (
    <div className="grid min-h-[150px] place-items-center overflow-hidden rounded-lg border border-[var(--st-line)] bg-white px-6 py-8">
      <div className="relative inline-block max-w-full" style={{ transform: `rotate(${s.rotate}deg)`, transformOrigin: "left center" }}>
        <span style={base}>{body}</span>
        {s.underline && (
          <svg aria-hidden className="absolute left-0 right-0" style={{ bottom: -8 }} width="100%" height="10" viewBox="0 0 100 10" preserveAspectRatio="none">
            <path d="M0 7 Q50 2 100 5" stroke={INK} strokeWidth="2.2" fill="none" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          </svg>
        )}
        {s.swoosh && (
          <svg aria-hidden className="absolute" style={{ right: -52, bottom: -6 }} width="120" height="44" viewBox="0 0 120 44">
            <path d="M2 38 C 40 40, 84 32, 116 6" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </svg>
        )}
      </div>
    </div>
  );
}

interface Current { list: Indicator[]; m: Metrics }

function Compare({ base, next }: { base: AreaScore[]; next: AreaScore[] }) {
  const rows = next.map((a, i) => ({ a, b: base[i], d: a.stars - base[i].stars })).filter((r) => r.d > 0.01).sort((x, y) => y.d - x.d);
  if (!rows.length) return <p className="text-[12px] text-[var(--st-ink)]/70">No life area rises noticeably with this style for your signature.</p>;
  return (
    <div className="space-y-1.5">
      {rows.map(({ a, b, d }) => (
        <div key={a.def.id}>
          <div className="flex items-center justify-between text-[11.5px] font-bold text-[var(--st-ink)]"><span>{a.def.short}</span><span style={{ color: GOOD }}>{b.stars.toFixed(1)} → {a.stars.toFixed(1)} (+{d.toFixed(1)}★)</span></div>
          <div className="relative mt-0.5 h-2.5 overflow-hidden rounded-full bg-[#EADBC0]">
            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${a.pct}%`, background: GOOD }} />
            <div className="absolute inset-y-0 left-0 rounded-full bg-[#8A7A6A]" style={{ width: `${b.pct}%` }} />
          </div>
        </div>
      ))}
      <p className="flex items-center gap-3 text-[10.5px] text-[var(--st-ink)]/65"><span className="inline-flex items-center gap-1"><i className="h-2 w-4 rounded bg-[#8A7A6A]" />Your signature now</span><span className="inline-flex items-center gap-1"><i className="h-2 w-4 rounded" style={{ background: GOOD }} />With this signature</span></p>
    </div>
  );
}

export function SignatureSuggestions({ name, current }: { name: string; current?: Current }) {
  const n = parse(name);
  const latin = /^[\u0020-\u024F]*$/.test(name);
  const proj = (() => {
    if (!current) return null;
    const base = scoreAreas(current.list, current.m);
    const watch: Record<string, number> = {};
    for (const i of current.list) if (i.lean === "watch" && (i.status === "Identified" || i.status === "Partially present")) watch[i.id] = 0.6;
    const mine: Style | null = Object.keys(watch).length ? {
      id: "mine", title: "Your signature, corrected", font: "'Mrs Saint Delafield'", size: 76, rotate: -7, underline: true, swoosh: false, bigInitial: true,
      text: (x) => x.all.join(" "), set: watch,
      fixes: current.list.filter((i) => watch[i.id] != null).map((i) => i.name),
      why: current.list.filter((i) => watch[i.id] != null).map((i) => `${i.name}: ${i.fix ?? i.meaning}`),
      how: "Keep your own style, and change only the strokes to refine listed here, one at a time. Practise ten slow signatures a day for 21 days.",
    } : null;
    const all = (mine ? [mine, ...STYLES] : STYLES).map((s) => ({ s, r: scoreAreas(current.list, current.m, s.set) }));
    return { base, all };
  })();
  const items = proj ? proj.all : STYLES.map((s) => ({ s, r: null }));
  const best = proj ? [...proj.all].sort((a, b) => b.r.overall.stars - a.r.overall.stars)[0] : null;
  return (
    <Pane title="Suggested signatures for your name" bodyClass="space-y-3 p-3">
      {!n.first ? (
        <P>Type the name in the box at the top of this page and the suggestions will appear here.</P>
      ) : !latin ? (
        <P>Please type the name in English letters (for example "Vinod Kumar") to see signature styles.</P>
      ) : (
        <>
          <P>Ways to sign <b>{n.all.join(" ")}</b>, each built from the signs that read well in this tradition.{proj ? " Each one shows how your star ratings would change compared with your uploaded signature." : " Upload a signature above to see how each one would change your star ratings."}</P>
          {proj && best && (
            <div className="grid gap-4 rounded-lg border border-[var(--st-line)] bg-[var(--st-head)]/50 p-3 lg:grid-cols-2">
              <div className="space-y-3">
                <h4 className="text-[13px] font-bold text-[var(--st-ink)]">Overall stars: now and with each suggestion</h4>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[12px]"><span className="w-40 shrink-0 truncate font-bold text-[var(--st-ink)]">Your signature now</span><div className="h-3 flex-1 overflow-hidden rounded-full bg-[#EADBC0]"><div className="h-full rounded-full bg-[#8A7A6A]" style={{ width: `${proj.base.overall.pct}%` }} /></div><b className="w-8 text-right">{proj.base.overall.stars.toFixed(1)}</b></div>
                  {proj.all.map(({ s, r }) => (
                    <div key={s.id} className="flex items-center gap-2 text-[12px]"><span className="w-40 shrink-0 truncate text-[var(--st-ink)]">{s.title}</span><div className="h-3 flex-1 overflow-hidden rounded-full bg-[#EADBC0]"><div className="h-full rounded-full" style={{ width: `${r.overall.pct}%`, background: scoreColor(r.overall.stars), transition: "width .8s ease" }} /></div><b className="w-8 text-right" style={{ color: GOOD }}>{r.overall.stars.toFixed(1)}</b></div>
                  ))}
                </div>
                <p className="text-[12.5px] text-[var(--st-ink)]">Biggest lift: <b>{best.s.title}</b>, from {proj.base.overall.stars.toFixed(1)}★ to {best.r.overall.stars.toFixed(1)}★ overall.</p>
              </div>
              <div>
                <h4 className="text-center text-[13px] font-bold text-[var(--st-ink)]">All areas: now (grey) and with {best.s.title} (green)</h4>
                <Radar areas={best.r.areas} compare={proj.base.areas} />
              </div>
            </div>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {items.map(({ s, r }) => (
              <article key={s.id} className="space-y-2 rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-3 break-inside-avoid">
                <h4 className="text-[13px] font-bold text-[var(--st-ink)]">{s.title}</h4>
                <Sig s={s} n={n} />
                {r && proj && (
                  <div className="space-y-2 rounded-md border border-[var(--st-line)] bg-white p-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Stars value={proj.base.overall.stars} size={14} /><span className="text-[12px] font-bold">{proj.base.overall.stars.toFixed(1)}</span>
                      <span aria-hidden className="font-bold text-[var(--st-ink)]/60">→</span>
                      <Stars value={r.overall.stars} size={14} /><span className="text-[12px] font-extrabold" style={{ color: GOOD }}>{r.overall.stars.toFixed(1)}</span>
                      <span className="ml-auto rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white" style={{ background: r.overall.stars > proj.base.overall.stars ? GOOD : "#8A7A6A" }}>{r.overall.stars > proj.base.overall.stars ? "+" : ""}{(r.overall.stars - proj.base.overall.stars).toFixed(1)}★</span>
                    </div>
                    <p className="text-[12px] text-[var(--st-ink)]"><b>It improves: </b>{s.fixes.join(", ")}.</p>
                    <Compare base={proj.base.areas} next={r.areas} />
                  </div>
                )}
                <ul className="list-disc space-y-1 pl-4 text-[12.5px] leading-relaxed text-[var(--st-ink)]">{s.why.map((w) => <li key={w}>{w}</li>)}</ul>
                <p className="text-[12.5px] leading-relaxed text-[var(--st-ink)]"><b className="text-[var(--st-accent)]">How to sign it. </b>{s.how}</p>
              </article>
            ))}
          </div>
          <MethodNote>The projected stars assume you actually sign with the listed strokes, scored by the same model as your current signature. They are an illustration, not a forecast. The preview is a computer-drawn script, so your own hand will look different. Changing a signature is a folk practice with no proof it changes luck. Keep your bank and legal signature as registered.</MethodNote>
        </>
      )}
    </Pane>
  );
}
