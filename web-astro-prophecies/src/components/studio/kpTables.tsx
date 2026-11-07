// Themed KP tables shared by the KP Studio and the Prashna Studio.
import type { ChartData } from "@/lib/astro/engine";
import { planet } from "@/lib/astro/engine";
import { SIGNS, PLANET_NAMES, NAKSHATRAS, VEDIC_PLANETS, formatDeg, degInSign, signOf, type PlanetId } from "@/lib/astro/constants";
import { kpLords, kpHouseSignificators, rulingPlanets } from "@/lib/astro/vedic";
import { nakshatraOf } from "@/lib/astro/engine";
import { DataTable } from "./ui";

const L = (p: PlanetId) => <span title={PLANET_NAMES[p]} className="font-semibold">{p}</span>;
export const Chips = ({ ids }: { ids: PlanetId[] }) =>
  ids.length ? <span className="inline-flex flex-wrap gap-1">{ids.map((id) => <span key={id} title={PLANET_NAMES[id]} className="rounded bg-[var(--st-accent)]/12 px-1.5 py-px text-[11.5px] font-bold text-[var(--st-accent)]">{id}</span>)}</span> : <span className="opacity-40">—</span>;

/** Twelve cusps with sign, degree, star, sub and sub-sub lords. */
export function CuspTable({ c, highlight }: { c: ChartData; highlight?: number }) {
  return (
    <DataTable caption="KP cusps" head={["Cusp", "Sign", "Degree", "Nakshatra", "Sign L", "Star L", "Sub L", "Sub-sub"]} highlight={highlight ? (i) => i === highlight - 1 : undefined}
      rows={c.cusps.map((cu, i) => { const k = kpLords(cu); return [i + 1, SIGNS[signOf(cu)], formatDeg(degInSign(cu)), NAKSHATRAS[nakshatraOf(cu).index], L(k.signLord), L(k.starLord), L(k.subLord), L(k.subSubLord)]; })} />
  );
}

/** Nine planets with house, star, sub and sub-sub lords. */
export function PlanetKpTable({ c }: { c: ChartData }) {
  return (
    <DataTable caption="KP planets" head={["Planet", "Sign", "Degree", "House", "Star L", "Sub L", "Sub-sub"]}
      rows={VEDIC_PLANETS.map((id) => { const p = planet(c, id); const k = kpLords(p.lon); return [`${PLANET_NAMES[id]}${p.retro && id !== "Ra" && id !== "Ke" ? " (R)" : ""}`, SIGNS[p.sign], formatDeg(p.deg), c.houseOf[id], L(k.starLord), L(k.subLord), L(k.subSubLord)]; })} />
  );
}

/** Four-level significators of every house. */
export function SignificatorTable({ c }: { c: ChartData }) {
  const sig = kpHouseSignificators(c);
  return (
    <DataTable caption="House significators" head={["House", "A · in star of occupants", "B · occupants", "C · in star of owner", "D · owner"]}
      rows={sig.map((s) => [s.house, <Chips key="a" ids={s.a} />, <Chips key="b" ids={s.b} />, <Chips key="c" ids={s.c} />, <Chips key="d" ids={s.d} />])} />
  );
}

/** The seven ruling-planet slots for a moment. */
export function RulingTable({ c, tz }: { c: ChartData; tz: string }) {
  const rp = rulingPlanets(c, tz);
  const rows: [string, PlanetId][] = [["Day lord", rp.day], ["Moon sign lord", rp.moonSign], ["Moon star lord", rp.moonStar], ["Moon sub lord", rp.moonSub], ["Lagna sign lord", rp.lagnaSign], ["Lagna star lord", rp.lagnaStar], ["Lagna sub lord", rp.lagnaSub]];
  const unique = Array.from(new Set(rows.map((r) => r[1])));
  return (
    <div>
      <DataTable caption="Ruling planets" head={["Slot", "Planet"]} rows={rows.map(([l, p]) => [l, PLANET_NAMES[p]])} />
      <p className="px-2 py-2 text-[12px] text-[var(--st-ink)]"><span className="font-semibold">Ruling planets:</span> <Chips ids={unique} /></p>
    </div>
  );
}
