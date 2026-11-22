import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Sunrise, Dices, Crown, RotateCw, Layers, Hourglass, Landmark, Printer, Info } from "lucide-react";
import { SoftwareShell, ToolSep, ToolSelect, useBirthStudio, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, NumTile, Tone, MethodNote, P, H3 } from "@/components/studio/kit";
import { ChartView } from "@/components/charts/ChartView";
import { useComputedChart } from "@/lib/useBirth";
import { useLocalState } from "@/lib/storage";
import { planet, type ChartData } from "@/lib/astro/engine";
import { SIGNS, SIGN_GLYPHS, PLANET_GLYPHS, formatLon, signOf, norm360, type PlanetId } from "@/lib/astro/constants";
import {
  SEVEN, isDay, lots, dignity, boundLord, decanLord, domicileLord, exaltLord, tripLords, JOYS, WS_HOUSE, HOUSE_TOPICS, zrL1, zrL2, firdaria, P_NAME, P_SIG, MINOR_YEARS, type ZRPeriod,
} from "@/lib/astro/hellenistic-pro";
import { cn } from "@/lib/utils";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "chart", label: "Chart & Sect", icon: Sunrise },
  { id: "lots", label: "Lots", icon: Dices },
  { id: "dignities", label: "Dignities", icon: Crown },
  { id: "houses", label: "Places", icon: Landmark },
  { id: "profections", label: "Profections", icon: RotateCw },
  { id: "zr", label: "Zodiacal Releasing", icon: Layers },
  { id: "firdaria", label: "Firdaria", icon: Hourglass },
] as const;
type TabId = (typeof TABS)[number]["id"];
const SETTINGS = { ayanamsa: "tropical" as const, houses: "whole" as const, node: "mean" as const };
const ageYears = (utc: Date, at = new Date()) => (at.getTime() - utc.getTime()) / (365.2422 * 86400000);

export default function HellenisticStudio() {
  const nav = useNavigate();
  const { tab, go } = useShellTab<TabId>(TABS, "chart");
  const S = useBirthStudio("/software/hellenistic", { defaultTab: "chart", appName: "Hellenistic Studio", tab });
  const data = useComputedChart(S.birth, SETTINGS);
  const [help, setHelp] = useState(false);
  const [zrLot, setZrLot] = useLocalState<"spirit" | "fortune">("ap.hel.zr.v1", "spirit");

  let content: ReactNode;
  if (!data || !S.birth) content = S.welcome("Enter birth details to open a whole-sign Hellenistic chart with sect, Lots, dignities, profections, zodiacal releasing and firdaria.");
  else if (!data.chart.timeKnown) content = <div className="p-3"><Pane title="Birth time needed" bodyClass="p-4"><P>Sect, the Lots, the places and every timing technique here depend on the Ascendant, so a birth time is required. Use Edit birth to add one.</P></Pane></div>;
  else {
    const c = data.chart, utc = data.resolved.utc;
    if (tab === "chart") content = <ChartTab c={c} />;
    else if (tab === "lots") content = <LotsTab c={c} />;
    else if (tab === "dignities") content = <DignityTab c={c} />;
    else if (tab === "houses") content = <PlacesTab c={c} />;
    else if (tab === "profections") content = <ProfTab c={c} utc={utc} />;
    else if (tab === "zr") content = <ZRTab c={c} utc={utc} lot={zrLot} />;
    else content = <FirdTab c={c} utc={utc} />;
  }

  const menus: ShellMenu[] = [
    { label: "File", items: [...S.fileMenu.slice(0, 6), { label: "Print", icon: Printer, onSelect: () => window.print() }, ...S.fileMenu.slice(6)] },
    { label: "Natal", items: TABS.slice(0, 4).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Timing", items: TABS.slice(4).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Help", items: [{ label: "How to use Hellenistic Studio", icon: Info, onSelect: () => setHelp(true) }, { label: "Student's Corner (courses)", onSelect: () => nav("/university") }, "sep", { label: "All software", onSelect: () => nav("/software") }] },
  ];

  return (
    <SoftwareShell app="Hellenistic Studio" docTitle={S.birth?.name} vars={APP_THEMES.hellenistic} menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      className="font-[Georgia,serif]"
      mark={<span className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--st-title-ink)] text-[12px] font-bold text-[var(--st-title-ink)]">⊗</span>}
      toolbar={<>{S.toolbar}<ToolSep /><ToolSelect<"spirit" | "fortune"> label="Release from" value={zrLot} onChange={(v) => { setZrLot(v); go("zr"); }} options={[{ id: "spirit", label: "Lot of Spirit (career)" }, { id: "fortune", label: "Lot of Fortune (body)" }]} /></>}
      status={data?.chart.timeKnown ? <><span>{isDay(data.chart) ? "Day chart" : "Night chart"}</span><span>· Tropical · Whole-sign places</span><span className="hidden sm:inline">· Traditional seven planets</span></> : <span>{data ? "Birth time needed" : "No chart open"}</span>}
      disclaimer={disclaim("Hellenistic astrology is a historical tradition presented for study and reflection, not prediction.")}
      dialogs={<>{S.dialogs}<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Hellenistic Studio" lines={[
        "Open a chart with a birth time; saved charts are shared with every program.",
        "Chart & Sect: day or night chart, benefic and malefic of the sect, and planetary condition.",
        "Lots: Fortune, Spirit and five more Lots with their places and lords.",
        "Dignities: domicile, exaltation, triplicity, bounds and decans for each planet.",
        "Profections, Zodiacal Releasing and Firdaria are classical timing methods — pick a period to read it.",
      ]} /></>}>
      {content}
    </SoftwareShell>
  );
}

/* ───────── Chart & sect ───────── */

function ChartTab({ c }: { c: ChartData }) {
  const day = isDay(c);
  const L = lots(c);
  const sun = planet(c, "Su");
  const bodies = [...SEVEN.map((id) => { const p = planet(c, id); return { id, label: id, lon: p.lon, retro: p.retro }; }), { id: "Fo", label: "⊗", lon: L[0].lon }, { id: "Sp", label: "Sp", lon: L[1].lon }];
  const cond = SEVEN.map((id) => {
    const p = planet(c, id);
    const ofSect = id === "Me" ? "Neutral" : (day ? ["Su", "Ju", "Sa"] : ["Mo", "Ve", "Ma"]).includes(id) ? "Of sect" : "Contrary";
    const beams = id !== "Su" && Math.abs(norm360(p.lon - sun.lon + 180) - 180) < 15;
    const h = WS_HOUSE(c, p.lon);
    const angular = [1, 4, 7, 10].includes(h), succ = [2, 5, 8, 11].includes(h);
    return { id, p, ofSect, beams, h, place: angular ? "Angular" : succ ? "Succedent" : "Cadent", joy: JOYS[id] === h };
  });
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <Pane title="Whole-sign chart" bodyClass="p-3">
        <ChartView style="wheel" bodies={bodies} ascSign={signOf(c.ascendant)} ascLon={c.ascendant} cusps={null} firstLabel="Asc" className="mx-auto max-w-[480px]" ask="Hellenistic" />
      </Pane>
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <NumTile label="Sect" value={day ? "Day" : "Night"} sub={`${day ? "Sun" : "Moon"} is the sect light`} />
          <NumTile label="Benefic of sect" value={day ? "Jupiter" : "Venus"} tone="good" sub="most helpful" />
          <NumTile label="Malefic contrary" value={day ? "Mars" : "Saturn"} tone="bad" sub="most challenging" />
        </div>
        <Pane title="Planetary condition" bodyClass="p-0">
          <DataTable caption="Condition" head={["Planet", "Sign", "Place", "Sect", "Notes"]} rows={cond.map((x) => [
            `${PLANET_GLYPHS[x.id]} ${P_NAME[x.id]}`, `${SIGN_GLYPHS[x.p.sign]} ${SIGNS[x.p.sign]}`, `${x.h} · ${x.place}`,
            <Tone key="s" tone={x.ofSect === "Of sect" ? "good" : x.ofSect === "Contrary" ? "mixed" : "neutral"}>{x.ofSect}</Tone>,
            [x.p.retro && "Retrograde", x.beams && "Under the beams", x.joy && "In its joy"].filter(Boolean).join(", ") || "—",
          ])} />
        </Pane>
        <MethodNote>Day chart when the Sun is above the horizon. Planets of the sect: Sun, Jupiter, Saturn by day; Moon, Venus, Mars by night; Mercury joins either. Under the beams: within 15° of the Sun.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Lots ───────── */

function LotsTab({ c }: { c: ChartData }) {
  const L = lots(c);
  const [sel, setSel] = useState(0);
  const lot = L[sel], s = signOf(lot.lon), lord = domicileLord(s);
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <Pane title="The seven Hermetic Lots" bodyClass="p-0">
        <DataTable caption="Lots" head={["Lot", "Position", "Place", "Lord", "Lord in"]} highlight={(i) => i === sel}
          rows={L.map((l, i) => [<button key="b" className="font-semibold underline-offset-2 hover:underline" onClick={() => setSel(i)}>{l.name}</button>, formatLon(l.lon), WS_HOUSE(c, l.lon), P_NAME[domicileLord(signOf(l.lon))], `place ${WS_HOUSE(c, planet(c, domicileLord(signOf(l.lon))).lon)}`])} />
      </Pane>
      <Pane wid="lot" title={`Lot of ${lot.name}`} bodyClass="space-y-2 p-3">
        <P>Signifies {lot.theme}.</P>
        <P>It falls in {SIGNS[s]}, place {WS_HOUSE(c, lot.lon)} ({HOUSE_TOPICS[WS_HOUSE(c, lot.lon) - 1]}), linking these themes to that area of life.</P>
        <P>Its lord {P_NAME[lord]} sits in place {WS_HOUSE(c, planet(c, lord).lon)}; the condition of the lord shows how readily the Lot's matters are supported. {P_NAME[lord]} signifies {P_SIG[lord]}.</P>
        <MethodNote>Fortune = Asc + Moon − Sun by day (reversed at night); Spirit is its mirror. Eros, Necessity, Courage, Victory and Nemesis follow the Hermetic formulas, each reversed at night.</MethodNote>
      </Pane>
    </div>
  );
}

/* ───────── Dignities ───────── */

function DignityTab({ c }: { c: ChartData }) {
  const day = isDay(c);
  const rows = SEVEN.map((id) => { const p = planet(c, id); return { id, p, d: dignity(id, p.lon, day) }; });
  return (
    <div className="space-y-3 p-3">
      <Pane title="Essential dignities" bodyClass="p-0">
        <DataTable caption="Dignities" head={["Planet", "Position", "Domicile lord", "Exaltation", "Triplicity (D/N/P)", "Bound", "Decan", "Dignity", "Score"]} rows={rows.map(({ id, p, d }) => {
          const s = p.sign, t = tripLords(s);
          return [`${PLANET_GLYPHS[id]} ${P_NAME[id]}`, formatLon(p.lon), P_NAME[domicileLord(s)], exaltLord(s) ? P_NAME[exaltLord(s)!] : "—", t.map((x) => P_NAME[x].slice(0, 3)).join(" / "),
            P_NAME[boundLord(p.lon)], P_NAME[decanLord(p.lon)], d.tags.join(", "), <Tone key="t" tone={d.score > 0 ? "good" : d.score < 0 ? "bad" : "neutral"}>{d.score > 0 ? `+${d.score}` : d.score}</Tone>];
        })} />
      </Pane>
      <div className="grid gap-3 md:grid-cols-2">
        <Pane title="Strongest and weakest" bodyClass="space-y-1.5 p-3">
          {[...rows].sort((a, b) => b.d.score - a.d.score).slice(0, 1).map((r) => <P key={r.id}><b>{P_NAME[r.id]}</b> is best placed ({r.d.tags.join(", ")}): its significations — {P_SIG[r.id]} — tend to work smoothly.</P>)}
          {[...rows].sort((a, b) => a.d.score - b.d.score).slice(0, 1).map((r) => <P key={r.id}><b>{P_NAME[r.id]}</b> has the least essential support ({r.d.tags.join(", ")}): {P_SIG[r.id]} may take extra effort.</P>)}
        </Pane>
        <MethodNote>Egyptian bounds; Chaldean decans from Aries; Dorothean triplicity rulers (day, night, participating). Scores use the common 5/4/3/2/1 weighting with −5 detriment and −4 fall — a later convention, shown only as a summary.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Places ───────── */

function PlacesTab({ c }: { c: ChartData }) {
  const asc = signOf(c.ascendant);
  return (
    <div className="space-y-3 p-3">
      <Pane title="The twelve places (whole sign)" bodyClass="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 12 }, (_, i) => {
          const s = (asc + i) % 12, inside = SEVEN.filter((id) => planet(c, id).sign === s), lord = domicileLord(s);
          const joy = (Object.entries(JOYS).find(([, h]) => h === i + 1)?.[0]) as PlanetId | undefined;
          return (
            <div key={i} className="rounded border border-[var(--st-line)] bg-[var(--st-pane)] p-2.5">
              <H3>{i + 1}. {SIGN_GLYPHS[s]} {SIGNS[s]}</H3>
              <p className="text-[11.5px] italic opacity-75">{HOUSE_TOPICS[i]}</p>
              <p className="mt-1 text-[12px]">Lord: {P_NAME[lord]} (in place {WS_HOUSE(c, planet(c, lord).lon)}){joy && ` · Joy of ${P_NAME[joy]}`}</p>
              <p className="text-[12px]">Planets: {inside.map((x) => P_NAME[x]).join(", ") || "—"}</p>
            </div>
          );
        })}
      </Pane>
      <MethodNote>Place names follow the traditional Greek titles in translation. Each sign is one whole place counted from the rising sign.</MethodNote>
    </div>
  );
}

/* ───────── Profections ───────── */

function ProfTab({ c, utc }: { c: ChartData; utc: Date }) {
  const age = Math.max(0, Math.floor(ageYears(utc)));
  const asc = signOf(c.ascendant);
  const s = (asc + age) % 12, lord = domicileLord(s);
  const lp = planet(c, lord);
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <NumTile label="Age" value={age} />
          <NumTile label="Profected place" value={(age % 12) + 1} sub={SIGNS[s]} />
          <NumTile label="Lord of the year" value={P_NAME[lord]} />
        </div>
        <Pane title={`This year: ${SIGNS[s]}`} bodyClass="space-y-1.5 p-3">
          <P>Place {(age % 12) + 1} is activated — {HOUSE_TOPICS[age % 12].split(": ")[1]}.</P>
          <P>{P_NAME[lord]} rules the year. Natally it sits in place {WS_HOUSE(c, lp.lon)} ({HOUSE_TOPICS[WS_HOUSE(c, lp.lon) - 1].split(": ")[1]}), so those matters come forward. Its transits this year are worth watching.</P>
          <P>Planets natally in {SIGNS[s]}: {SEVEN.filter((id) => planet(c, id).sign === s).map((x) => P_NAME[x]).join(", ") || "none"}.</P>
        </Pane>
        <MethodNote>Annual profections move the Ascendant forward one whole sign per year of life, beginning at birth.</MethodNote>
      </div>
      <Pane title="Profection table (ages 0–95)" bodyClass="max-h-[560px] overflow-y-auto p-0">
        <DataTable caption="Profections" head={["Ages", "Place", "Sign", "Lord"]} highlight={(i) => i === age % 12}
          rows={Array.from({ length: 12 }, (_, i) => [Array.from({ length: 8 }, (_, k) => i + 12 * k).join(", "), i + 1, `${SIGN_GLYPHS[(asc + i) % 12]} ${SIGNS[(asc + i) % 12]}`, P_NAME[domicileLord((asc + i) % 12)]])} />
      </Pane>
    </div>
  );
}

/* ───────── Zodiacal releasing ───────── */

const fmtDay = (utc: Date, d: number) => new Date(utc.getTime() + d * 86400000).toLocaleDateString(undefined, { year: "numeric", month: "short" });

function ZRTab({ c, utc, lot }: { c: ChartData; utc: Date; lot: "spirit" | "fortune" }) {
  const L = lots(c), lotLon = L[lot === "spirit" ? 1 : 0].lon, ls = signOf(lotLon);
  const l1 = useMemo(() => zrL1(ls, 100), [ls]);
  const nowD = (Date.now() - utc.getTime()) / 86400000;
  const curIdx = Math.max(0, l1.findIndex((p) => nowD >= p.start && nowD < p.end));
  const [sel, setSel] = useState(curIdx);
  const l2 = useMemo(() => zrL2(l1[sel], ls), [l1, sel, ls]);
  const row = (p: ZRPeriod) => [`${SIGN_GLYPHS[p.sign]} ${SIGNS[p.sign]}`, fmtDay(utc, p.start), fmtDay(utc, p.end), `${(p.start / 365.25).toFixed(1)}`, P_NAME[domicileLord(p.sign)],
    [p.peak && "Peak (angular to Lot)", p.lb && "Loosing of the bond"].filter(Boolean).join(", ") || "—"];
  return (
    <div className="space-y-3 p-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <NumTile label={`Releasing from ${lot === "spirit" ? "Spirit" : "Fortune"}`} value={`${SIGN_GLYPHS[ls]} ${SIGNS[ls]}`} />
        <NumTile label="Current L1" value={SIGNS[l1[curIdx].sign]} sub={`${MINOR_YEARS[l1[curIdx].sign]}-year period`} />
        <NumTile label="L1 lord" value={P_NAME[domicileLord(l1[curIdx].sign)]} />
        <NumTile label="Peak period?" value={l1[curIdx].peak ? "Yes" : "No"} tone={l1[curIdx].peak ? "good" : undefined} />
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <Pane title="Level 1 (major periods)" bodyClass="max-h-[460px] overflow-y-auto p-0">
          <table className="w-full text-[12px]"><thead className="sticky top-0 bg-[var(--st-head)]"><tr>{["Sign", "From", "To", "Age", "Lord", "Notes"].map((h) => <th key={h} className="px-2 py-1 text-left">{h}</th>)}</tr></thead>
            <tbody>{l1.map((p, i) => (
              <tr key={i} onClick={() => setSel(i)} className={cn("cursor-pointer border-t border-[var(--st-line)] hover:bg-[var(--st-head)]", i === sel && "bg-[var(--st-head)] font-semibold", i === curIdx && "outline outline-1 outline-[var(--st-accent)]")}>
                {row(p).map((x, k) => <td key={k} className="px-2 py-1">{x}</td>)}
              </tr>))}</tbody></table>
        </Pane>
        <Pane wid="level2" title={`Level 2 inside ${SIGNS[l1[sel].sign]}`} bodyClass="max-h-[460px] overflow-y-auto p-0">
          <DataTable caption="Level 2" head={["Sign", "From", "To", "Age", "Lord", "Notes"]} highlight={(i) => nowD >= l2[i].start && nowD < l2[i].end} rows={l2.map(row)} />
        </Pane>
      </div>
      <MethodNote>Valens' minor years per sign with 360-day years; level-2 periods use the same numbers as 30-day months. After twelve sub-periods the sequence jumps to the sign opposite (loosing of the bond). Peaks are signs angular to the Lot. Dates are approximate.</MethodNote>
    </div>
  );
}

/* ───────── Firdaria ───────── */

function FirdTab({ c, utc }: { c: ChartData; utc: Date }) {
  const day = isDay(c);
  const F = useMemo(() => firdaria(day), [day]);
  const age = ageYears(utc);
  const cur = F.find((f) => age >= f.from && age < f.to) ?? F[0];
  const sub = cur.subs.find((s) => age >= s.from && age < s.to);
  const y = (a: number) => new Date(utc.getTime() + a * 365.2422 * 86400000).getFullYear();
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Pane title={`Firdaria (${day ? "day" : "night"} sequence)`} bodyClass="max-h-[560px] overflow-y-auto p-0">
        <DataTable caption="Firdaria" head={["Lord", "Ages", "Years"]} highlight={(i) => F[i] === cur}
          rows={F.map((f) => [P_NAME[f.lord], `${f.from}–${f.to}`, `${y(f.from)}–${y(f.to)}`])} />
      </Pane>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <NumTile label="Major lord" value={P_NAME[cur.lord]} sub={`ages ${cur.from}–${cur.to}`} />
          <NumTile label="Sub-lord" value={sub ? P_NAME[sub.lord] : "—"} sub={sub ? `until ${y(sub.to)}` : "nodes have no sub-periods"} />
        </div>
        <Pane title="Reading the period" bodyClass="space-y-1.5 p-3">
          <P>{P_NAME[cur.lord]} governs this chapter: {P_SIG[cur.lord]}.{cur.lord !== "NN" && cur.lord !== "SN" && ` Natally it sits in place ${WS_HOUSE(c, planet(c, cur.lord as PlanetId).lon)}, bringing ${HOUSE_TOPICS[WS_HOUSE(c, planet(c, cur.lord as PlanetId).lon) - 1].split(": ")[1]} into focus.`}</P>
          {sub && <P>The sub-period of {P_NAME[sub.lord]} adds {P_SIG[sub.lord]}.</P>}
        </Pane>
        {cur.subs.length > 0 && <Pane title="Sub-periods" bodyClass="p-0"><DataTable caption="Sub-periods" head={["Sub-lord", "From", "To"]} highlight={(i) => cur.subs[i] === sub} rows={cur.subs.map((s) => [P_NAME[s.lord], y(s.from), y(s.to)])} /></Pane>}
        <MethodNote>Persian-medieval firdaria (75-year cycle, repeating). Nodes placed at the end of the sequence for both sects; some authors place them after Mars in night charts. Each planetary period has seven equal sub-periods in Chaldean order.</MethodNote>
      </div>
    </div>
  );
}
