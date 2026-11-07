import { useEffect, useRef } from "react";
import { Star } from "lucide-react";
import type { Metrics } from "@/lib/graphology/measure";
import type { AreaScore, Contribution } from "@/lib/graphology/scoring";

export const GOOD = "#0B5A42", WARN = "#C2410C", GOLD = "#B07C00", MAROON = "#5A1420";
export const scoreColor = (stars: number) => (stars >= 4 ? GOOD : stars >= 3 ? GOLD : stars >= 2.5 ? "#D98A1F" : WARN);

export function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const f = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star width={size} height={size} className="absolute inset-0 text-[#D3B98C]" strokeWidth={1.5} aria-hidden />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${f * 100}%` }}>
              <Star width={size} height={size} fill="#E0A100" className="text-[#B07C00]" strokeWidth={1.5} aria-hidden />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Ring showing a percentage, with the stars score in the middle. */
export function Ring({ pct, stars, size = 120 }: { pct: number; stars: number; size?: number }) {
  const r = size / 2 - 9, c = 2 * Math.PI * r, col = scoreColor(stars);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${pct} percent`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EADBC0" strokeWidth={10} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={col} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${(c * pct) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: "stroke-dasharray .8s ease" }} />
      <text x="50%" y="47%" textAnchor="middle" dominantBaseline="central" fontSize={size * 0.26} fontWeight={800} fill="#3A1A14">{stars.toFixed(1)}</text>
      <text x="50%" y="68%" textAnchor="middle" fontSize={size * 0.12} fontWeight={700} fill="#7A5A44">{pct}%</text>
    </svg>
  );
}

export function Radar({ areas, compare, size = 320 }: { areas: AreaScore[]; compare?: AreaScore[]; size?: number }) {
  const n = areas.length, cx = size / 2, cy = size / 2, R = size / 2 - 78;
  const pt = (i: number, v: number) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return [cx + R * v * Math.cos(a), cy + R * v * Math.sin(a)] as const; };
  const poly = areas.map((a, i) => pt(i, a.pct / 100).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-[420px] overflow-visible" role="img" aria-label="Radar chart of all life areas">
      {[0.2, 0.4, 0.6, 0.8, 1].map((g) => <polygon key={g} points={areas.map((_, i) => pt(i, g).join(",")).join(" ")} fill={g === 1 ? "#FFFBF3" : "none"} stroke="#D3B98C" strokeWidth={g === 1 ? 1.2 : 0.7} strokeDasharray={g === 1 ? undefined : "3 3"} />)}
      {areas.map((_, i) => { const [x, y] = pt(i, 1); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#D3B98C" strokeWidth={0.7} />; })}
      {compare && <polygon points={compare.map((c, i) => pt(i, c.pct / 100).join(",")).join(" ")} fill="#8A7A6A" fillOpacity={0.25} stroke="#6B5B4B" strokeWidth={2} strokeDasharray="5 3" strokeLinejoin="round" />}
      <polygon points={poly} fill={compare ? "#0B5A42" : "#7A1F2B"} fillOpacity={0.22} stroke={compare ? "#0B5A42" : "#7A1F2B"} strokeWidth={2.4} strokeLinejoin="round" />
      {areas.map((a, i) => { const [x, y] = pt(i, a.pct / 100); return <circle key={a.def.id} cx={x} cy={y} r={4.5} fill={scoreColor(a.stars)} stroke="#fff" strokeWidth={1.5} />; })}
      {areas.map((a, i) => { const [x, y] = pt(i, 1.14); return <text key={a.def.id} x={x} y={y} textAnchor={x < cx - 6 ? "end" : x > cx + 6 ? "start" : "middle"} dominantBaseline="central" fontSize={11} fontWeight={700} fill="#3A1A14">{a.def.short}</text>; })}
    </svg>
  );
}

/** Semicircle dial. `v` runs from -1 (left end) to 1 (right end). */
export function Gauge({ v, title, value, note, zones }: { v: number; title: string; value: string; note: string; zones?: [string, string, string] }) {
  const vv = Math.max(-1, Math.min(1, v)), a = Math.PI * (1 - (vv + 1) / 2);
  const cx = 70, cy = 66, R = 52;
  const arc = (f: number, t: number) => { const a1 = Math.PI * (1 - f), a2 = Math.PI * (1 - t); return `M ${cx + R * Math.cos(a1)} ${cy - R * Math.sin(a1)} A ${R} ${R} 0 0 1 ${cx + R * Math.cos(a2)} ${cy - R * Math.sin(a2)}`; };
  const z = zones ?? ["#C2410C", "#0B5A42", "#B07C00"];
  return (
    <div className="rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] p-2 text-center">
      <svg viewBox="0 0 140 80" className="mx-auto w-full max-w-[160px]" role="img" aria-label={`${title}: ${value}`}>
        <path d={arc(0, 0.3)} stroke={z[0]} strokeWidth={9} fill="none" opacity={0.85} />
        <path d={arc(0.3, 0.7)} stroke={z[1]} strokeWidth={9} fill="none" opacity={0.85} />
        <path d={arc(0.7, 1)} stroke={z[2]} strokeWidth={9} fill="none" opacity={0.85} />
        <line x1={cx} y1={cy} x2={cx + (R - 6) * Math.cos(a)} y2={cy - (R - 6) * Math.sin(a)} stroke="#3A1A14" strokeWidth={3} strokeLinecap="round" style={{ transition: "all .8s ease" }} />
        <circle cx={cx} cy={cy} r={5} fill="#3A1A14" />
      </svg>
      <div className="text-[12px] font-bold text-[var(--st-ink)]">{title}</div>
      <div className="text-[15px] font-extrabold text-[var(--st-accent)]">{value}</div>
      <div className="text-[11px] text-[var(--st-ink)]/70">{note}</div>
    </div>
  );
}

export function Meter({ label, pct }: { label: string; pct: number }) {
  const col = pct >= 66 ? GOOD : pct >= 40 ? GOLD : WARN;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[12px] font-bold text-[var(--st-ink)]"><span>{label}</span><span style={{ color: col }}>{pct}%</span></div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#EADBC0]"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${col}99, ${col})`, transition: "width .8s ease" }} /></div>
    </div>
  );
}

const HEAT = ["#FFF3D6", "#F3D27A", "#E3A02F", "#E4631B", "#9B2A22", "#5A1420"];
const heat = (t: number) => HEAT[Math.min(HEAT.length - 1, Math.floor(t * HEAT.length))];

/** Where the ink sits: a heat map of the ink density over the signature, with zone shares. */
export function InkHeatmap({ m, preview }: { m: Metrics; preview: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const img = new Image();
    img.onload = () => {
      const { box } = m, pad = 6;
      const cw = box.w + pad * 2, ch = box.h + pad * 2;
      c.width = cw; c.height = ch;
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cw, ch);
      const GX = 32, GY = Math.max(8, Math.round((GX * box.h) / box.w));
      const cell = new Array<number>(GX * GY).fill(0);
      for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) if (m.mask[(box.y + y) * m.frameW + box.x + x]) cell[Math.floor((y / box.h) * GY) * GX + Math.floor((x / box.w) * GX)]++;
      const sorted = [...cell].filter((v) => v > 0).sort((a, b) => a - b);
      const mx = sorted[Math.floor(sorted.length * 0.95)] || 1;
      for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
        const v = cell[gy * GX + gx];
        if (!v) { ctx.fillStyle = "#FBF4E8"; } else ctx.fillStyle = heat(Math.min(1, v / mx));
        ctx.fillRect(pad + (gx * box.w) / GX, pad + (gy * box.h) / GY, box.w / GX + 1, box.h / GY + 1);
      }
      ctx.globalAlpha = 0.35; ctx.drawImage(img, box.x, box.y, box.w, box.h, pad, pad, box.w, box.h); ctx.globalAlpha = 1;
      ctx.setLineDash([6, 4]); ctx.strokeStyle = "#3A1A14"; ctx.lineWidth = 1.2;
      for (const y of [m.zones.m1, m.zones.m2 + 1]) { ctx.beginPath(); ctx.moveTo(0, y - box.y + pad); ctx.lineTo(cw, y - box.y + pad); ctx.stroke(); }
    };
    img.src = preview;
  }, [m, preview]);
  const z = [["Upper zone", m.upperRatio, "Ideas and aims"], ["Middle zone", m.midRatio, "Everyday self"], ["Lower zone", m.lowerRatio, "Drive and instinct"]] as const;
  const tot = z.reduce((a, b) => a + b[1], 0) || 1;
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="space-y-1.5">
        <canvas ref={ref} className="block w-full rounded border border-[var(--st-line)]" aria-label="Heat map of where the ink is densest" />
        <div className="flex items-center gap-2 text-[11px] text-[var(--st-ink)]/75"><span>Lighter</span><span className="h-2.5 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${HEAT.join(",")})` }} /><span>Heavier ink</span></div>
      </div>
      <div className="space-y-2.5">
        <div className="flex h-5 overflow-hidden rounded-full border border-[var(--st-line)]">
          {z.map((s, i) => <div key={s[0]} style={{ width: `${(s[1] / tot) * 100}%`, background: ["#B07C00", "#7A1F2B", "#0B5A42"][i] }} />)}
        </div>
        {z.map((s, i) => (
          <div key={s[0]} className="flex items-center gap-2 text-[12px] text-[var(--st-ink)]">
            <i className="h-3 w-3 shrink-0 rounded-sm" style={{ background: ["#B07C00", "#7A1F2B", "#0B5A42"][i] }} />
            <span className="font-bold">{s[0]}</span><span className="ml-auto font-extrabold">{Math.round((s[1] / tot) * 100)}%</span>
            <span className="hidden text-[var(--st-ink)]/65 xl:inline">· {s[2]}</span>
          </div>
        ))}
        <p className="text-[11.5px] leading-snug text-[var(--st-ink)]/70">Dashed lines mark the middle band. Dense dark cells show where pressure and energy gather; a balanced signature spreads its weight.</p>
      </div>
    </div>
  );
}

/** Matrix of signs against life areas: green helps, orange pulls down. */
export function InfluenceMatrix({ areas, nums }: { areas: AreaScore[]; nums: Map<string, number> }) {
  const rows = new Map<string, Contribution>();
  for (const a of areas) for (const c of a.matrix) if (Math.abs(c.value) > 0.05 && !rows.has(c.id)) rows.set(c.id, c);
  const list = [...rows.values()].sort((a, b) => (nums.get(a.id) ?? 99) - (nums.get(b.id) ?? 99));
  const cell = (c: Contribution | undefined) => {
    if (!c || Math.abs(c.value) < 0.05) return { bg: "transparent", t: "" };
    const k = Math.min(1, Math.abs(c.c) / 3);
    return { bg: c.c > 0 ? `rgba(11,90,66,${0.15 + 0.75 * k})` : `rgba(194,65,12,${0.15 + 0.75 * k})`, t: `${c.name}: ${c.c > 0 ? "+" : ""}${c.c.toFixed(1)}` };
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate text-[11.5px]" style={{ borderSpacing: 2 }}>
        <thead>
          <tr><th className="text-left font-bold text-[var(--st-ink)]">Sign</th>{areas.map((a) => <th key={a.def.id} className="px-0.5 text-center font-bold text-[var(--st-ink)]" title={a.def.label}>{a.def.short}</th>)}</tr>
        </thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap pr-2 text-[var(--st-ink)]">{nums.get(r.id) ? <b>#{nums.get(r.id)} </b> : null}{r.name}</td>
              {areas.map((a) => { const c = a.matrix.find((x) => x.id === r.id); const s = cell(c); return <td key={a.def.id} title={s.t || undefined} className="h-6 min-w-[34px] rounded" style={{ background: s.bg, outline: s.t ? undefined : "1px solid #EADBC0" }} />; })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 flex flex-wrap items-center gap-3 text-[11.5px] text-[var(--st-ink)]/75"><span className="inline-flex items-center gap-1"><i className="h-3 w-5 rounded" style={{ background: "rgba(11,90,66,.7)" }} />Lifts the area</span><span className="inline-flex items-center gap-1"><i className="h-3 w-5 rounded" style={{ background: "rgba(194,65,12,.7)" }} />Pulls it down</span><span>Deeper colour means a stronger effect. Hover a cell for the number.</span></p>
    </div>
  );
}
