import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChartView, ChartEnv, type ChartEnvValue } from "@/components/charts/ChartView";
import type { Block, ChartSpec, ReportPage } from "@/lib/reports/types";
import type { Report } from "@/lib/reports/index";

const INK = "#3A1410", MAROON = "#5A1420", GOLD = "#C9A24B", SAFFRON = "#F26B1D", GREEN = "#0B5A42", PAPER = "#FFF8DC", MUSTARD = "#E1AD01";
const ENV: ChartEnvValue = { logo: true, watermark: true, ink: INK, paper: PAPER };
const LOSHU = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];

function Chart({ c, big, tiny }: { c: ChartSpec; big: boolean; tiny?: boolean }) {
  return (
    <figure className="m-0 text-center" style={{ breakInside: "avoid" }}>
      <div style={{ width: big ? "118mm" : "100%", margin: "0 auto" }}>
        <ChartView bodies={c.bodies} ascSign={c.asc} style={c.style ?? "north"} static compact={!big} firstLabel={c.first ?? "Lagna"} />
      </div>
      <figcaption style={{ fontSize: tiny ? "9px" : "10.5px", color: MAROON, fontWeight: 700 }}>{c.title}{c.sub && !tiny && <span style={{ fontWeight: 400, color: INK }}> — {c.sub}</span>}</figcaption>
    </figure>
  );
}

function LoShu({ counts, label }: { counts: number[]; label?: string }) {
  return (
    <div style={{ width: "86mm", margin: "2mm auto", position: "relative" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", border: `1.5px solid ${MAROON}`, background: "#FFF6E3" }}>
        {LOSHU.flat().map((n, i) => (
          <div key={n} style={{ aspectRatio: "1", display: "flex", alignItems: "center", justifyContent: "center", borderRight: i % 3 < 2 ? `1px solid ${GOLD}` : 0, borderBottom: i < 6 ? `1px solid ${GOLD}` : 0, position: "relative" }}>
            <span style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "2px", color: counts[n] ? MAROON : "#C9B79A" }}>{counts[n] ? String(n).repeat(counts[n]) : "·"}</span>
            <span style={{ position: "absolute", top: 2, left: 4, fontSize: "8px", color: GOLD }}>{n}</span>
          </div>
        ))}
      </div>
      <img src="/brand/core-256.webp" alt="" aria-hidden style={{ position: "absolute", left: "50%", top: "50%", width: "40%", transform: "translate(-50%,-50%)", opacity: 0.1, pointerEvents: "none" }} />
      {label && <div style={{ textAlign: "center", fontSize: "10px", marginTop: 3, color: MAROON }}>{label}</div>}
    </div>
  );
}

const STAR_PTS = "5,0.4 6.5,3.5 9.8,4 7.4,6.4 8,9.7 5,8.1 2,9.7 2.6,6.4 0.2,4 3.5,3.5";
/** Five stars, filled to `v` of 5 (half steps). Gold fill, grey remainder. */
function Stars({ v, width, x, y, h }: { v: number; width?: string | number; x?: number; y?: number; h?: number }) {
  const id = useId().replace(/:/g, "");
  const p = Math.max(0, Math.min(1, v / 5)) * 50;
  return (
    <svg viewBox="0 0 50 10" width={width} height={h} x={x} y={y} role="img" aria-label={`${v} of 5 stars`} style={{ display: "block", overflow: "visible" }}>
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="50" y1="0" y2="0"><stop offset={`${p * 2}%`} stopColor="#D9A21B" /><stop offset={`${p * 2}%`} stopColor="#E3D6BC" /></linearGradient></defs>
      {[0, 1, 2, 3, 4].map((i) => <polygon key={i} points={STAR_PTS} transform={`translate(${i * 10} 0)`} fill={`url(#${id})`} />)}
    </svg>
  );
}

/** North Indian kundli with one number per house (and stars), house 1 at the top. */
const HC: [number, number][] = [[200, 108], [100, 42], [40, 100], [100, 204], [40, 300], [100, 366], [200, 306], [300, 366], [360, 300], [300, 204], [360, 100], [300, 42]];
const HP: string[] = ["200,0 100,100 200,200 300,100", "0,0 200,0 100,100", "0,0 100,100 0,200", "0,200 100,100 200,200 100,300", "0,200 100,300 0,400", "0,400 100,300 200,400", "200,200 100,300 200,400 300,300", "200,400 300,300 400,400", "400,400 300,300 400,200", "400,200 300,300 200,200 300,100", "400,0 300,100 400,200", "200,0 300,100 400,0"];
function Kundli({ k, big }: { k: import("@/lib/reports/types").KundliSpec; big: boolean }) {
  const col = k.color ?? MAROON;
  const hi = k.high ?? Infinity, lo = k.low ?? -Infinity;
  const gid = useId().replace(/:/g, "");
  return (
    <figure className="m-0 text-center" style={{ breakInside: "avoid", margin: 0 }}>
      <div style={{ width: big ? "112mm" : "100%", margin: "0 auto" }}>
        <svg viewBox="-4 -4 408 408" width="100%" role="img" aria-label={k.title} style={{ display: "block" }}>
          <rect x="0" y="0" width="400" height="400" fill={PAPER} />
          <image href="/brand/core-256.webp" x="40" y="40" width="320" height="320" opacity="0.06" />
          {HP.map((pts, i) => {
            const sign = (k.asc + i) % 12, v = k.values[sign];
            const fill = v >= hi ? "rgba(11,90,66,.13)" : v <= lo ? "rgba(242,107,29,.16)" : "none";
            return <polygon key={i} points={pts} fill={fill} stroke="none" />;
          })}
          <g fill="none" stroke={col} strokeWidth="2.2"><rect x="0" y="0" width="400" height="400" /><line x1="0" y1="0" x2="400" y2="400" /><line x1="400" y1="0" x2="0" y2="400" /><polygon points="200,0 400,200 200,400 0,200" /></g>
          <image href="/brand/core-96.webp" x="172" y="172" width="56" height="56" opacity="0.55" />
          {HC.map(([cx, cy], i) => {
            const sign = (k.asc + i) % 12;
            return (
              <g key={i}>
                <text x={cx} y={cy - 24} textAnchor="middle" fontSize="13" fill="#8A6A55" fontFamily="Georgia, serif">{sign + 1}</text>
                <text x={cx} y={cy + 4} textAnchor="middle" fontSize="32" fontWeight="700" fill={col} fontFamily="Georgia, serif">{k.values[sign]}</text>
                {k.stars && <Stars v={k.stars[sign]} x={cx - 25} y={cy + 14} width={50} h={10} />}
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption style={{ fontSize: big ? "10.5px" : "9.5px", color: MAROON, fontWeight: 700 }}>{k.title}{k.sub && <span style={{ fontWeight: 400, color: INK }}> — {k.sub}</span>}</figcaption>
      <span hidden>{gid}</span>
    </figure>
  );
}

function Bars({ b }: { b: Extract<Block, { k: "bars" }> }) {
  const max = b.max ?? Math.max(1, ...b.values);
  return (
    <div style={{ margin: "2mm 0", breakInside: "avoid" }}>
      <div style={{ fontSize: "10.5px", fontWeight: 700, color: MAROON, marginBottom: 3 }}>{b.title}</div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: b.values.length > 20 ? 1.5 : 5, height: b.stars ? "46mm" : "34mm", borderBottom: `1px solid ${MAROON}`, padding: "0 2px" }}>
        {b.values.map((v, i) => (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%", alignItems: "center", minWidth: 0 }}>
            {b.stars && <div style={{ width: "100%", maxWidth: "15mm", marginBottom: 2 }}><Stars v={b.stars[i]} width="100%" /></div>}
            {b.values.length <= 14 && <span style={{ fontSize: "8.5px", color: INK }}>{v}</span>}
            <div style={{ width: "100%", height: `${Math.max(2, (v / max) * (b.stars ? 74 : 88))}%`, background: b.colors?.[i] ?? (v / max >= 0.6 ? GREEN : v / max >= 0.35 ? SAFFRON : GOLD), borderRadius: "1px 1px 0 0" }} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: b.values.length > 20 ? 1.5 : 5, padding: "0 2px" }}>
        {b.labels.map((l, i) => <span key={i} style={{ flex: 1, fontSize: "8px", textAlign: "center", color: INK, minWidth: 0, overflow: "visible", whiteSpace: "nowrap" }}>{l}</span>)}
      </div>
    </div>
  );
}

function Blk({ b }: { b: Block }) {
  switch (b.k) {
    case "h": return <h3 style={{ fontSize: "13px", fontWeight: 700, color: MAROON, margin: "3mm 0 1mm" }}>{b.text}</h3>;
    case "p": return <p style={{ fontSize: b.small ? "10px" : "11.5px", lineHeight: 1.5, margin: "0 0 2.5mm", color: INK }}>{b.text}</p>;
    case "list": return <ul style={{ margin: "0 0 2.5mm", paddingLeft: "5mm", fontSize: "11px", lineHeight: 1.5, color: INK }}>{b.items.map((t, i) => <li key={i} style={{ marginBottom: "1.2mm" }}>{t}</li>)}</ul>;
    case "kv": return (
      <table style={{ width: "100%", borderCollapse: "collapse", margin: "0 0 3mm", fontSize: "11px" }}><tbody>
        {b.rows.map(([k, v], i) => <tr key={i} style={{ borderBottom: "0.5px solid #E4D2B0" }}><th style={{ textAlign: "left", width: "38%", padding: "1.4mm 2mm 1.4mm 0", color: MAROON, fontWeight: 600, verticalAlign: "top" }}>{k}</th><td style={{ padding: "1.4mm 0", color: INK }}>{v}</td></tr>)}
      </tbody></table>
    );
    case "table": {
      const fs = b.small ? "9.5px" : "10.5px";
      return (
        <table style={{ width: "100%", borderCollapse: "collapse", margin: "0 0 3mm", fontSize: fs, lineHeight: 1.35, color: INK }}>
          <thead><tr>{b.head.map((h, i) => <th key={i} style={{ background: MAROON, color: "#FFE9B8", padding: "1.2mm 1.5mm", textAlign: b.align?.[i] === "c" ? "center" : b.align?.[i] === "r" ? "right" : "left", fontWeight: 600 }}>{h}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, ri) => <tr key={ri} style={{ background: ri % 2 ? "#FFF6E6" : "transparent", breakInside: "avoid" }}>{r.map((c, ci) => <td key={ci} style={{ padding: "0.9mm 1.5mm", borderBottom: "0.5px solid #EBDCBE", textAlign: b.align?.[ci] === "c" ? "center" : b.align?.[ci] === "r" ? "right" : "left", verticalAlign: "top" }}>{c}</td>)}</tr>)}</tbody>
        </table>
      );
    }
    case "charts": {
      const n = b.items.length;
      return (
        <ChartEnv.Provider value={ENV}>
          <div style={{ display: "grid", gridTemplateColumns: n === 1 ? "1fr" : n > 4 ? "repeat(4, 1fr)" : "1fr 1fr", gap: "4mm", margin: "1mm 0 3mm" }}>
            {b.items.map((c, i) => <Chart key={i} c={c} big={n === 1} tiny={n > 4} />)}
          </div>
        </ChartEnv.Provider>
      );
    }
    case "tags": return (
      <div style={{ display: "grid", gap: "2.2mm", margin: "0 0 3mm" }}>
        {b.items.map((t, i) => (
          <div key={i} style={{ borderLeft: `3px solid ${i % 2 ? SAFFRON : GOLD}`, background: "#FFF8EA", padding: "2mm 3mm", breakInside: "avoid" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: MAROON }}>{t.tag}</div>
            <div style={{ fontSize: "10.5px", lineHeight: 1.5, color: INK, marginTop: 1 }}>{t.text}</div>
          </div>
        ))}
      </div>
    );
    case "kundli": {
      const n = b.items.length;
      return <div style={{ display: "grid", gridTemplateColumns: n === 1 ? "1fr" : "1fr 1fr", gap: "3mm", margin: "1mm 0 3mm" }}>{b.items.map((k, i) => <Kundli key={i} k={k} big={n === 1} />)}</div>;
    }
    case "loshu": return <LoShu counts={b.counts} label={b.label} />;
    case "bars": return <Bars b={b} />;
    case "note": return <p style={{ fontSize: "9.5px", fontStyle: "italic", color: "#6B4A3A", border: `0.5px dashed ${GOLD}`, padding: "1.8mm 2.5mm", margin: "0 0 3mm", lineHeight: 1.45 }}>{b.text}</p>;
    case "synth": return (
      <div style={{ border: `1.2px solid ${GREEN}`, background: "#EEF7F1", padding: "2.5mm 3.5mm", margin: "0 0 3mm", breakInside: "avoid" }}>
        <div style={{ fontSize: "10px", letterSpacing: ".08em", textTransform: "uppercase", color: GREEN, fontWeight: 700 }}>{b.title}</div>
        <div style={{ fontSize: "11px", lineHeight: 1.5, color: INK, marginTop: 1 }}>{b.text}</div>
      </div>
    );
  }
}

/** Sacred border: double frame with a band of swastikas (the auspicious, clockwise form), repeated on every page. */
const SW = "M5 0V10M0 5H10M5 0H9M10 5V9M5 10H1M0 5V1";
function Swastika({ cx, cy, s }: { cx: number; cy: number; s: number }) {
  return <path d={SW} transform={`translate(${cx - s / 2} ${cy - s / 2}) scale(${s / 10})`} fill="none" stroke={MAROON} strokeWidth={1.35} strokeLinecap="square" />;
}
function Border({ strong }: { strong?: boolean }) {
  const W = 210, H = 297, o = 4, i = 10.5, mid = (o + i) / 2;
  const nx = 20, ny = 29;
  const xs = Array.from({ length: nx }, (_, k) => 17 + (k * (W - 34)) / (nx - 1));
  const ys = Array.from({ length: ny }, (_, k) => 17 + (k * (H - 34)) / (ny - 1));
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
      <path fillRule="evenodd" fill={strong ? "rgba(90,20,32,0.10)" : "rgba(201,162,75,0.16)"} d={`M${o} ${o}H${W - o}V${H - o}H${o}Z M${i} ${i}H${W - i}V${H - i}H${i}Z`} />
      <rect x={o} y={o} width={W - 2 * o} height={H - 2 * o} fill="none" stroke={MAROON} strokeWidth={0.8} />
      <rect x={i} y={i} width={W - 2 * i} height={H - 2 * i} fill="none" stroke={MAROON} strokeWidth={0.4} />
      <rect x={o - 1.6} y={o - 1.6} width={W - 2 * (o - 1.6)} height={H - 2 * (o - 1.6)} fill="none" stroke={GOLD} strokeWidth={0.5} />
      {xs.map((x, k) => <g key={`h${k}`}><Swastika cx={x} cy={mid} s={4.2} /><Swastika cx={x} cy={H - mid} s={4.2} /></g>)}
      {ys.map((y, k) => <g key={`v${k}`}><Swastika cx={mid} cy={y} s={4.2} /><Swastika cx={W - mid} cy={y} s={4.2} /></g>)}
      {[[mid, mid], [W - mid, mid], [mid, H - mid], [W - mid, H - mid]].map(([x, y], k) => <g key={k}><rect x={x - 3.6} y={y - 3.6} width={7.2} height={7.2} fill={MUSTARD} stroke={MAROON} strokeWidth={0.5} transform={`rotate(45 ${x} ${y})`} /><Swastika cx={x} cy={y} s={4.4} /></g>)}
    </svg>
  );
}

/** One A4 sheet: header, footer, watermark, page number. Content shrinks to fit if it would overflow. */
function Sheet({ n, total, section, who, title, kicker, children, lazy, domId, sample }: { n: number; total: number; section: string; who: string; title: string; kicker?: string; children: ReactNode; lazy: boolean; domId?: string; sample?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(!lazy);
  useEffect(() => {
    if (!lazy || near || !ref.current) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "1200px 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [lazy, near]);
  useLayoutEffect(() => {
    const box = ref.current?.querySelector<HTMLElement>("[data-fit]"); const el = inner.current;
    if (!near || !box || !el) return;
    el.style.zoom = "1";
    const over = () => el.scrollHeight - box.clientHeight;
    let z = 1;
    for (let i = 0; i < 6 && over() > 1 && z > 0.55; i++) { z = Math.max(0.55, z * (box.clientHeight / el.scrollHeight) * 0.99); el.style.zoom = String(z); }
  });
  return (
    <section ref={ref} id={domId} className="report-sheet" data-page={n} aria-label={`Page ${n} of ${total}: ${title}`}
      style={{ width: "210mm", height: "297mm", background: PAPER, position: "relative", overflow: "hidden", color: INK, fontFamily: "Georgia, 'Times New Roman', serif", boxSizing: "border-box", padding: "17mm 19mm 16mm", display: "flex", flexDirection: "column" }}>
      <Border />
      {near && <>
        <img src="/brand/core-256.webp" alt="" aria-hidden style={{ position: "absolute", left: "50%", top: "52%", width: "120mm", transform: "translate(-50%,-50%)", opacity: 0.06, pointerEvents: "none", filter: "grayscale(30%)" }} />
        {sample && <div aria-hidden style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%) rotate(-30deg)", fontSize: "70px", fontWeight: 800, letterSpacing: ".2em", color: "rgba(90,20,32,0.07)", whiteSpace: "nowrap", pointerEvents: "none" }}>SAMPLE</div>}
        <header style={{ display: "flex", alignItems: "center", gap: "3mm", borderBottom: `0.4mm solid ${GOLD}`, paddingBottom: "2mm", marginBottom: "3mm", position: "relative" }}>
          <img src="/brand/core-96.webp" alt="" style={{ width: "9mm", height: "9mm" }} />
          <div style={{ flex: 1, lineHeight: 1.15 }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: MAROON, letterSpacing: ".06em" }}>ASTRO PROPHECIES</div>
            <div style={{ fontSize: "8.5px", color: "#7A5A48" }}>{section}</div>
          </div>
          <div style={{ fontSize: "9px", color: "#7A5A48", textAlign: "right" }}>{who}</div>
        </header>
        <div data-fit style={{ flex: 1, minHeight: 0, overflow: "hidden", position: "relative" }}>
          <div ref={inner}>
            {kicker && <div style={{ fontSize: "9px", letterSpacing: ".14em", textTransform: "uppercase", color: SAFFRON, fontWeight: 700 }}>{kicker}</div>}
            <h2 style={{ fontSize: "19px", fontWeight: 700, color: MAROON, margin: "0 0 3mm", lineHeight: 1.2 }}>{title}</h2>
            {children}
          </div>
        </div>
        <footer style={{ display: "flex", justifyContent: "space-between", borderTop: `0.4mm solid ${GOLD}`, paddingTop: "1.6mm", marginTop: "2mm", fontSize: "8.5px", color: "#7A5A48", position: "relative" }}>
          <span>Astro Prophecies · guidance, not a guarantee</span>
          <span>Page {n} of {total}</span>
        </footer>
      </>}
    </section>
  );
}

const SHEET = { width: "210mm", height: "297mm", position: "relative", overflow: "hidden", boxSizing: "border-box", fontFamily: "Georgia, 'Times New Roman', serif" } as const;
const MUSTARD_BG = `radial-gradient(ellipse at 50% 40%, #F2C21F 0%, ${MUSTARD} 58%, #C99700 100%)`;

/** Page 1: the pantheon. Ganesha, Lakshmi and Saraswati at the centre, the other deities in rings around them. */
function Pantheon({ total, domId }: { total: number; domId?: string }) {
  return (
    <section id={domId} className="report-sheet" data-page={1} aria-label={`Cover, page 1 of ${total}`} style={{ ...SHEET, background: MUSTARD_BG, color: MAROON, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "17mm 19mm 16mm" }}>
      <Border strong />
      <img src="/brand/core-256.webp" alt="" aria-hidden style={{ position: "absolute", left: "50%", top: "50%", width: "170mm", transform: "translate(-50%,-50%)", opacity: 0.08, pointerEvents: "none" }} />
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: "3mm", marginTop: "1mm" }}>
        <img src="/brand/core-96.webp" alt="Astro Prophecies logo" style={{ width: "14mm", height: "14mm" }} />
        <div style={{ textAlign: "left", lineHeight: 1.2 }}>
          <div style={{ fontSize: "15px", fontWeight: 700, letterSpacing: ".22em" }}>ASTRO PROPHECIES</div>
          <div style={{ fontSize: "9.5px", letterSpacing: ".12em", fontStyle: "italic" }}>Guidance, not a guarantee</div>
        </div>
      </div>
      <div style={{ position: "relative", marginTop: "5mm", fontSize: "15px", letterSpacing: ".18em", fontWeight: 700 }}>|| SHREE GANESHAYA NAMAH ||</div>
      <div style={{ position: "relative", flex: 1, width: "100%", display: "grid", placeItems: "center", minHeight: 0 }}>
        <img src="/report/cover-pantheon.webp" alt="Ganesha, Lakshmi and Saraswati at the centre, with Shiva and Parvati, Vishnu, Krishna, Khatu Shyam, Ramdev Baba, Maa Kalka, Hanuman, Bhairav Baba, Golu Devta, Dada Dev Maharaj, Maa Baglamukhi, Ram, Sita and Lakshman, Narasimha and the seven Mother Goddesses around them" style={{ width: "166mm", height: "166mm", objectFit: "contain" }} />
      </div>
      <div style={{ position: "relative", fontSize: "11px", letterSpacing: ".16em", fontWeight: 700, marginBottom: "2mm" }}>MAY THE DIVINE BLESS YOUR PATH</div>
    </section>
  );
}

/** Page 2: the title page, on the same mustard as the cover. */
function Cover({ r, born, total, made, lazy, domId }: { r: Report; born: string; total: number; made: string; lazy: boolean; domId?: string }) {
  void lazy;
  return (
    <section id={domId} className="report-sheet" data-page={2} aria-label={`Title page, page 2 of ${total}`}
      style={{ ...SHEET, background: MUSTARD_BG, color: INK, padding: "20mm 22mm 18mm", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      <Border strong />
      <img src="/brand/core-256.webp" alt="" aria-hidden style={{ position: "absolute", left: "50%", top: "47%", width: "165mm", transform: "translate(-50%,-50%)", opacity: 0.1, pointerEvents: "none" }} />
      <img src="/brand/core-512.webp" alt="Astro Prophecies emblem" style={{ width: "46mm", height: "46mm", marginTop: "8mm", position: "relative" }} />
      <div style={{ letterSpacing: ".4em", fontSize: "13px", marginTop: "6mm", color: MAROON, fontWeight: 700, position: "relative" }}>ASTRO PROPHECIES</div>
      <div style={{ width: "40mm", height: "0.5mm", background: MAROON, margin: "9mm 0 8mm", position: "relative" }} />
      <div style={{ fontSize: "10.5px", letterSpacing: ".3em", textTransform: "uppercase", color: MAROON, position: "relative" }}>{r.sample ? "Free sample" : "Personal report"}</div>
      <h1 style={{ fontSize: "36px", lineHeight: 1.15, margin: "4mm 0 2mm", fontWeight: 700, color: INK, maxWidth: "140mm", position: "relative" }}>{r.title}</h1>
      <div style={{ fontSize: "16px", color: MAROON, fontStyle: "italic", position: "relative" }}>{r.subtitle}</div>
      <div style={{ width: "40mm", height: "0.5mm", background: MAROON, margin: "9mm 0 7mm", position: "relative" }} />
      <div style={{ fontSize: "10px", letterSpacing: ".2em", textTransform: "uppercase", color: MAROON, position: "relative" }}>Prepared for</div>
      <div style={{ fontSize: "26px", fontWeight: 700, margin: "2mm 0", color: INK, position: "relative" }}>{r.name}</div>
      <div style={{ fontSize: "12px", color: INK, maxWidth: "130mm", lineHeight: 1.5, position: "relative" }}>{born}</div>
      <div style={{ flex: 1 }} />
      <div style={{ fontSize: "10px", color: INK, lineHeight: 1.55, maxWidth: "135mm", position: "relative" }}>
        {r.sample ? `Sample of ${r.fullPages} pages` : `${total} pages`} · prepared {made}<br />
        Generated by software from your birth details. Guidance for reflection, not a guarantee, and not medical, legal or financial advice.
      </div>
    </section>
  );
}

export function ReportDoc({ report, born, made, eager }: { report: Report; born: string; made: string; eager?: boolean }) {
  const total = report.sample ? report.pages.length + 3 : report.fullPages;
  const lazy = !eager;
  const ip = eager ? "rpp" : "rp";
  const link = (page: number) => (report.sample ? undefined : `#${ip}-${page}`);
  const A = ({ page, children }: { page: number; children: ReactNode }) => (link(page) ? <a href={link(page)} style={{ color: "inherit", textDecoration: "none" }}>{children}</a> : <>{children}</>);
  return (
    <ChartEnv.Provider value={ENV}>
      <div className="report-pages" style={{ display: "flex", flexDirection: "column", gap: "8mm", alignItems: "center" }}>
        <Pantheon total={total} domId={`${ip}-1`} />
        <Cover r={report} born={born} total={total} made={made} lazy={lazy} domId={`${ip}-2`} />
        <Sheet n={3} total={total} section={report.title} who={report.name} title="Contents" lazy={lazy} domId={`${ip}-3`} sample={report.sample}>
          {report.sample && <p style={{ fontSize: "10.5px", color: MAROON, border: `0.5px solid ${GOLD}`, background: "#FFF6E3", padding: "2mm 3mm", margin: "0 0 3mm", lineHeight: 1.5 }}>This is a free sample: the covers, this contents page and one chart page. The full report below has {report.fullPages} pages.</p>}
          <div style={{ columnCount: report.fullPages > 60 ? 3 : 2, columnGap: "5mm", fontSize: "8.5px", lineHeight: 1.5 }}>
            {report.contents.map((s) => (
              <div key={s.title} style={{ marginBottom: "2mm", breakInside: "avoid" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, color: MAROON, fontSize: "10px", borderBottom: `0.5px dotted ${GOLD}` }}><A page={s.page}><span>{s.title}</span></A><span>{s.page}</span></div>
                {s.pages.map((p) => <div key={p.page} style={{ display: "flex", justifyContent: "space-between", gap: 4 }}><A page={p.page}><span>{p.title}</span></A><span style={{ color: "#7A5A48" }}>{p.page}</span></div>)}
              </div>
            ))}
          </div>
          <p style={{ fontSize: "10px", color: "#6B4A3A", marginTop: "4mm", lineHeight: 1.5 }}>Every number and chart in this report is calculated from your birth details. Click a title to jump to its page.</p>
        </Sheet>
        {report.pages.map((p: ReportPage, i) => (
          <Sheet key={i} n={i + 4} total={total} section={p.section ?? report.title} who={report.name} title={p.title} kicker={p.kicker} lazy={lazy} domId={report.sample ? undefined : `${ip}-${i + 4}`} sample={report.sample}>
            {p.blocks.map((b, j) => <Blk key={j} b={b} />)}
          </Sheet>
        ))}
      </div>
    </ChartEnv.Provider>
  );
}
