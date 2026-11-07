import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { computeChart, planet, type ChartData } from "@/lib/astro/engine";
import { NAKSHATRAS, PLANET_NAMES, SIGN_SHORT, SIGNS, VEDIC_PLANETS, norm360, signOf, type PlanetId } from "@/lib/astro/constants";
import { Pane } from "./ui";
import { labelFor, type StudioPrefs } from "./prefs";
import { cn } from "@/lib/utils";
import { BrandWatermark } from "@/components/BrandWatermark";
import { ChandraKalanala, Kakshya, Kurma, NakshatraDik, SaptaNadi, Shatapada, Trinadi } from "./ChakrasMore";

/* 28 nakshatras including Abhijit (276°40′ – 280°53′20″ sidereal). */
export const NAK28 = [...NAKSHATRAS.slice(0, 21), "Abhijit", ...NAKSHATRAS.slice(21)];
export function nak28(lon: number) {
  const l = norm360(lon);
  if (l >= 276 + 40 / 60 && l < 280 + 53 / 60 + 20 / 3600) return 21;
  const i = Math.floor(l / (360 / 27));
  return i <= 20 ? i : i + 1;
}

/** Border cell [row, col] of each of the 28 nakshatras on the 9×9 Sarvatobhadra grid. */
const SBC_POS: [number, number][] = (() => {
  const pos: [number, number][] = Array(28);
  for (let k = 0; k < 7; k++) {
    pos[2 + k] = [0, 1 + k]; // East (top): Krittika → Ashlesha
    pos[9 + k] = [1 + k, 8]; // South (right): Magha → Vishakha
    pos[16 + k] = [8, 7 - k]; // West (bottom): Anuradha → Shravana
  }
  [23, 24, 25, 26, 27, 0, 1].forEach((idx, k) => (pos[idx] = [7 - k, 0])); // North (left): Dhanishta → Bharani
  return pos;
})();
const cellNak = new Map(SBC_POS.map(([r, c], i) => [`${r},${c}`, i]));

function vedhaCells(r: number, c: number): { front: number[]; left: number[]; right: number[] } {
  const hits = (dr: number, dc: number) => {
    let y = r + dr, x = c + dc;
    while (y > 0 && y < 8 && x > 0 && x < 8) { y += dr; x += dc; }
    const k = cellNak.get(`${y},${x}`);
    return k === undefined ? [] : [k];
  };
  let front: number[] = [], left: number[] = [], right: number[] = [];
  if (r === 0) { front = hits(1, 0); left = hits(1, -1); right = hits(1, 1); }
  else if (r === 8) { front = hits(-1, 0); left = hits(-1, 1); right = hits(-1, -1); }
  else if (c === 0) { front = hits(0, 1); left = hits(1, 1); right = hits(-1, 1); }
  else { front = hits(0, -1); left = hits(-1, -1); right = hits(1, -1); }
  return { front, left, right };
}

export function useTransit(c: ChartData) {
  return useMemo(() => computeChart(new Date(), c.lat, c.lon, c.settings, true), [c]);
}

export function Sarvatobhadra({ c, prefs }: { c: ChartData; prefs: StudioPrefs }) {
  const tr = useTransit(c);
  const natal = useMemo(() => { const m = new Map<number, PlanetId[]>(); VEDIC_PLANETS.forEach((id) => { const k = nak28(planet(c, id).lon); m.set(k, [...(m.get(k) ?? []), id]); }); return m; }, [c]);
  const trans = useMemo(() => { const m = new Map<number, PlanetId[]>(); VEDIC_PLANETS.forEach((id) => { const k = nak28(planet(tr, id).lon); m.set(k, [...(m.get(k) ?? []), id]); }); return m; }, [tr]);
  const janma = nak28(planet(c, "Mo").lon);
  const [sel, setSel] = useState<number>(janma);
  const [r0, c0] = SBC_POS[sel];
  const v = vedhaCells(r0, c0);
  const struck = new Set([...v.front, ...v.left, ...v.right]);
  const hitters = [...struck].flatMap((k) => (trans.get(k) ?? []).map((p) => ({ p, k })));
  const dirs: Record<string, string> = { "0,0": "NE", "0,8": "SE", "8,8": "SW", "8,0": "NW" };
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Pane title="Sarvatobhadra Chakra · nakshatra ring" bodyClass="p-2">
        <div className="relative mx-auto grid aspect-square max-w-[620px] grid-cols-9 gap-px rounded border border-[var(--st-line)] bg-[var(--st-line)]" role="grid" aria-label="Sarvatobhadra chakra">
          {Array.from({ length: 81 }, (_, i) => {
            const r = Math.floor(i / 9), col = i % 9;
            const k = cellNak.get(`${r},${col}`);
            const corner = dirs[`${r},${col}`];
            if (k === undefined) return (
              <div key={i} className={cn("flex items-center justify-center text-[10px] font-bold", corner ? "bg-[var(--st-head)] text-[var(--st-ink)]/60" : r === 4 && col === 4 ? "bg-[var(--st-head)]/70 text-[var(--st-ink)]/50" : "bg-[var(--st-pane)]")}>
                {corner ?? (r === 4 && col === 4 ? "☉☽" : "")}
              </div>
            );
            const on = k === sel, hit = struck.has(k);
            return (
              <button key={i} role="gridcell" onClick={() => setSel(k)} aria-label={`${NAK28[k]}${natal.get(k) ? ", natal " + natal.get(k)!.map((p) => PLANET_NAMES[p]).join(", ") : ""}`}
                className={cn("flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden p-0.5 text-center leading-tight transition-colors",
                  on ? "bg-[var(--st-accent)] text-white" : hit ? "bg-[var(--st-accent)]/18 text-[var(--st-ink)]" : k === janma ? "bg-[var(--st-head)] text-[var(--st-ink)]" : "bg-[var(--st-pane)] text-[var(--st-ink)] hover:bg-[var(--st-head)]")}>
                <span className="w-full truncate text-[8.5px] font-semibold sm:text-[10px]">{NAK28[k].replace("Purva ", "P.").replace("Uttara ", "U.")}</span>
                <span className="flex flex-wrap justify-center gap-x-0.5 text-[9px] font-bold sm:text-[10.5px]">
                  {(natal.get(k) ?? []).map((p) => <span key={p}>{labelFor(p, prefs.labels)}</span>)}
                  {(trans.get(k) ?? []).map((p) => <span key={"t" + p} className={on ? "text-white/80" : "text-[var(--st-accent)]"}>{labelFor(p, prefs.labels).toLowerCase()}</span>)}
                </span>
              </button>
            );
          })}
          <BrandWatermark size={44} />
        </div>
        <p className="mt-2 text-center text-[11px] text-[var(--st-ink)]/65">East at the top, as drawn in the texts. <b>Bold</b> = natal planets, <span className="text-[var(--st-accent)]">lower-case</span> = transits now. Click any nakshatra to see its vedha (obstruction) lines.</p>
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane title={`Vedha from ${NAK28[sel]}`} bodyClass="p-3 text-[12.5px] text-[var(--st-ink)]">
          <dl className="space-y-1">
            <div className="flex justify-between gap-2"><dt className="opacity-70">Front line</dt><dd className="font-semibold">{v.front.map((k) => NAK28[k]).join(", ") || "—"}</dd></div>
            <div className="flex justify-between gap-2"><dt className="opacity-70">Left diagonal</dt><dd className="font-semibold">{v.left.map((k) => NAK28[k]).join(", ") || "corner"}</dd></div>
            <div className="flex justify-between gap-2"><dt className="opacity-70">Right diagonal</dt><dd className="font-semibold">{v.right.map((k) => NAK28[k]).join(", ") || "corner"}</dd></div>
          </dl>
          <p className="mt-2 border-t border-[var(--st-line)] pt-2">{hitters.length ? <>Transits on those lines now: <b>{hitters.map((h) => `${PLANET_NAMES[h.p]} in ${NAK28[h.k]}`).join("; ")}</b>. Benefic vedha supports matters of this nakshatra; malefic vedha calls for caution.</> : "No transiting planet sits on these lines right now."}</p>
        </Pane>
        <Pane title="Key nakshatras" bodyClass="p-3 text-[12.5px] text-[var(--st-ink)]">
          <p>Janma (Moon): <b>{NAK28[janma]}</b></p>
          <p>Lagna: <b>{c.timeKnown ? NAK28[nak28(c.ascendant)] : "needs birth time"}</b></p>
          <p className="mt-2 text-[11.5px] opacity-70">Method: the 28-nakshatra outer ring (Abhijit 276°40′–280°53′20″) with straight and diagonal vedha. Traditionally the front line always applies; which diagonal applies depends on the planet's motion. The inner rings of letters, signs, tithis and weekdays are being added after verification.</p>
        </Pane>
      </div>
    </div>
  );
}

const KOTA_RINGS = ["Bahya", "Prakara", "Madhya", "Stambha", "Madhya", "Prakara", "Bahya"];
const DIRS = ["East", "South", "West", "North"];
export function Kota({ c }: { c: ChartData }) {
  const tr = useTransit(c);
  const janma = nak28(planet(c, "Mo").lon);
  const where = (ch: ChartData) => { const m = new Map<number, PlanetId[]>(); VEDIC_PLANETS.forEach((id) => { const k = nak28(planet(ch, id).lon); m.set(k, [...(m.get(k) ?? []), id]); }); return m; };
  const nat = useMemo(() => where(c), [c]);
  const trn = useMemo(() => where(tr), [tr]);
  const MAL: PlanetId[] = ["Su", "Ma", "Sa", "Ra", "Ke"];
  const stambha: { p: PlanetId; t: boolean }[] = [];
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Pane title={`Kota Chakra · from ${NAK28[janma]}`} bodyClass="p-2 overflow-x-auto">
        <table className="w-full border-collapse text-[12px] text-[var(--st-ink)]">
          <caption className="sr-only">Kota chakra</caption>
          <thead><tr><th className="px-2 py-1 text-left text-[11px] uppercase opacity-60">Ring</th>{DIRS.map((d) => <th key={d} className="px-2 py-1 text-left text-[11px] uppercase opacity-60">{d}</th>)}</tr></thead>
          <tbody>
            {KOTA_RINGS.map((ring, i) => (
              <tr key={i} className={cn("border-t border-[var(--st-line)]/60", ring === "Stambha" && "bg-[var(--st-accent)]/10")}>
                <td className="px-2 py-1.5 font-bold">{ring}</td>
                {DIRS.map((_, d) => {
                  const k = (janma + d * 7 + i) % 28;
                  const np = nat.get(k) ?? [], tp = trn.get(k) ?? [];
                  if (ring === "Stambha") { np.forEach((p) => stambha.push({ p, t: false })); tp.forEach((p) => stambha.push({ p, t: true })); }
                  return (
                    <td key={d} className="px-2 py-1.5 align-top">
                      <span className={cn("block", k === janma && "font-bold text-[var(--st-accent)]")}>{NAK28[k]}</span>
                      <span className="text-[11px] font-bold">{np.join(" ")}</span> <span className="text-[11px] font-semibold text-[var(--st-accent)]">{tp.map((p) => p.toLowerCase()).join(" ")}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[11px] text-[var(--st-ink)]/65"><b>Bold</b> natal, <span className="text-[var(--st-accent)]">lower-case</span> transit now. Seven nakshatras per direction from the Janma nakshatra, read as the outer (Bahya), wall (Prakara), middle (Madhya) and inner pillar (Stambha) of the fort.</p>
      </Pane>
      <Pane title="Reading the fort" bodyClass="p-3 text-[12.5px] text-[var(--st-ink)]">
        <p>Planets in the Stambha (inner pillar):</p>
        <p className="mt-1 font-semibold">{stambha.length ? stambha.map((s) => `${PLANET_NAMES[s.p]}${s.t ? " (transit)" : ""}`).join(", ") : "None"}</p>
        <p className="mt-2">{stambha.some((s) => s.t && MAL.includes(s.p)) ? "A malefic transit is inside the fort — a traditional signal to take extra care with health and disputes for now." : "No malefic transit inside the fort right now."}</p>
        <p className="mt-2 text-[11.5px] opacity-70">Method: common layout counting the 28 nakshatras (with Abhijit) from the Janma nakshatra. Schools differ on the Kota Swami and Kota Pala, which are not shown yet.</p>
      </Pane>
    </div>
  );
}

export function Sudarshana({ c, prefs }: { c: ChartData; prefs: StudioPrefs }) {
  const refs = [
    { label: "Sun", sign: planet(c, "Su").sign, r: [210, 270] },
    { label: "Moon", sign: planet(c, "Mo").sign, r: [150, 210] },
    { label: c.timeKnown ? "Lagna" : "Lagna (time unknown: Moon)", sign: c.timeKnown ? signOf(c.ascendant) : planet(c, "Mo").sign, r: [80, 150] },
  ];
  const age = (Date.now() - c.date.getTime()) / (365.25 * 86400000);
  const yearHouse = Math.floor(age) % 12;
  const bySign = new Map<number, PlanetId[]>();
  VEDIC_PLANETS.forEach((id) => { const s = planet(c, id).sign; bySign.set(s, [...(bySign.get(s) ?? []), id]); });
  const C = 280;
  const pt = (rad: number, a: number) => [C + rad * Math.cos(a), C + rad * Math.sin(a)];
  // House 1 on the left (east), houses run anticlockwise as in a South-style wheel.
  const ang = (h: number) => Math.PI - (h * Math.PI) / 6;
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Pane title="Sudarshana Chakra · Lagna, Moon, Sun" bodyClass="p-2">
        <div className="relative mx-auto w-full max-w-[600px]">
        <svg viewBox="0 0 560 560" className="block w-full" role="img" aria-label="Sudarshana chakra">
          {refs.map((ring, ri) => Array.from({ length: 12 }, (_, h) => {
            const a0 = ang(h) + Math.PI / 12, a1 = ang(h) - Math.PI / 12;
            const [x0, y0] = pt(ring.r[1], a0), [x1, y1] = pt(ring.r[1], a1), [x2, y2] = pt(ring.r[0], a1), [x3, y3] = pt(ring.r[0], a0);
            const s = (ring.sign + h) % 12;
            const [tx, ty] = pt((ring.r[0] + ring.r[1]) / 2, ang(h));
            const pl = bySign.get(s) ?? [];
            return (
              <g key={`${ri}-${h}`}>
                <path d={`M${x0},${y0} A${ring.r[1]},${ring.r[1]} 0 0 1 ${x1},${y1} L${x2},${y2} A${ring.r[0]},${ring.r[0]} 0 0 0 ${x3},${y3} Z`}
                  fill={h === yearHouse ? "var(--st-accent)" : ri % 2 ? "var(--st-head)" : "var(--st-pane)"} fillOpacity={h === yearHouse ? 0.22 : 1} stroke="var(--st-line)" />
                <text x={tx} y={ty - (pl.length ? 7 : 0)} textAnchor="middle" dominantBaseline="middle" fontSize="11" fill="var(--st-ink)" opacity="0.7">{SIGN_SHORT[s]}{ri === 2 ? ` ${h + 1}` : ""}</text>
                {pl.length > 0 && <text x={tx} y={ty + 8} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="700" fill="var(--st-ink)">{pl.map((p) => labelFor(p, prefs.labels)).join(" ")}</text>}
              </g>
            );
          }))}
          <circle cx={C} cy={C} r={78} fill="var(--st-pane)" stroke="var(--st-line)" />
          <text x={C} y={C - 8} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--st-ink)">Sudarshana</text>
          <text x={C} y={C + 12} textAnchor="middle" fontSize="11" fill="var(--st-ink)" opacity="0.7">inner Lagna · Moon · outer Sun</text>
        </svg>
        <BrandWatermark size={50} />
        </div>
      </Pane>
      <Pane title="This year" bodyClass="p-3 text-[12.5px] text-[var(--st-ink)]">
        <p>Age {Math.floor(age)} → Sudarshana year of <b>house {yearHouse + 1}</b> (shaded).</p>
        <ul className="mt-2 space-y-1">
          {refs.map((r) => <li key={r.label}>From {r.label.split(" ")[0]}: <b>{SIGNS[(r.sign + yearHouse) % 12]}</b></li>)}
        </ul>
        <p className="mt-2 text-[11.5px] opacity-70">Each ring counts the 12 houses from its own reference — Lagna (body), Moon (mind) and Sun (soul). A house that is strong in all three rings gives its results most clearly. The year dasha is listed under Dasha › Sudarshana Chakra.</p>
      </Pane>
    </div>
  );
}

export const CHAKRA_LIST: { name: string; ready: boolean }[] = [
  "Sarvatobhadra", "Kota", "Sudarshana", "Shatapada", "Trinadi", "Sapta Nadi", "Chandra Kalanala", "Kurma", "Kakshya", "Nakshatra Dik",
].map((name) => ({ name, ready: true }));

export function ChakrasView({ c, prefs }: { c: ChartData; prefs: StudioPrefs }) {
  const [params] = useSearchParams();
  const asked = params.get("chakra");
  const known = asked && CHAKRA_LIST.some((ch) => ch.name === asked) ? asked : null;
  const [cur, setCur] = useState(known ?? "Sarvatobhadra");
  useEffect(() => { if (known) setCur(known); }, [known]);
  return (
    <div className="grid gap-2.5 lg:grid-cols-[210px_minmax(0,1fr)]">
      <Pane title={`Chakras (${CHAKRA_LIST.length})`} bodyClass="p-1">
        <ul role="listbox" aria-label="Chakra" className="max-h-[72vh] overflow-auto">
          {CHAKRA_LIST.map((ch) => (
            <li key={ch.name}>
              <button role="option" aria-selected={cur === ch.name} onClick={() => setCur(ch.name)}
                className={cn("flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[12.5px] text-[var(--st-ink)]", cur === ch.name ? "bg-[var(--st-accent)]/12 font-bold" : "hover:bg-[var(--st-head)]")}>
                <span className="truncate">{ch.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </Pane>
      {cur === "Sarvatobhadra" ? <Sarvatobhadra c={c} prefs={prefs} /> : cur === "Kota" ? <Kota c={c} /> : cur === "Sudarshana" ? <Sudarshana c={c} prefs={prefs} />
        : cur === "Shatapada" ? <Shatapada c={c} prefs={prefs} /> : cur === "Trinadi" ? <Trinadi c={c} prefs={prefs} /> : cur === "Sapta Nadi" ? <SaptaNadi c={c} prefs={prefs} />
        : cur === "Chandra Kalanala" ? <ChandraKalanala c={c} /> : cur === "Kurma" ? <Kurma c={c} prefs={prefs} /> : cur === "Kakshya" ? <Kakshya c={c} /> : <NakshatraDik c={c} prefs={prefs} />}
    </div>
  );
}
