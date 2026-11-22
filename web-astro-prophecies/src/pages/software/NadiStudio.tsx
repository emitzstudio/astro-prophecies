import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Link2, UserRound, TrendingUp, Orbit, Crosshair, ScrollText, Printer, Info, ShieldAlert } from "lucide-react";
import { SoftwareShell, useBirthStudio, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, NumTile, Tone, MethodNote, P, H3 } from "@/components/studio/kit";
import { Chips } from "@/components/studio/kpTables";
import { useComputedChart } from "@/lib/useBirth";
import { computeChart, planet, nakshatraOf, type ChartData } from "@/lib/astro/engine";
import { DEFAULT_SETTINGS } from "@/lib/astro/engine";
import { SIGNS, PLANET_NAMES, VEDIC_PLANETS, NAKSHATRAS, formatDeg, degInSign, signOf, norm360, type PlanetId } from "@/lib/astro/constants";
import { cn } from "@/lib/utils";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "links", label: "Planet Links", icon: Link2 },
  { id: "karakas", label: "Karakas", icon: UserRound },
  { id: "progression", label: "Jupiter Progression", icon: TrendingUp },
  { id: "transits", label: "Transit Links", icon: Orbit },
  { id: "bindu", label: "Bhrigu Bindu", icon: Crosshair },
  { id: "leaves", label: "Palm Leaves", icon: ScrollText },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** Sign distances counted as a link, and their names. Offsets are from the planet's own sign (0 = same sign). */
const LINKS: { off: number; name: string; short: string }[] = [
  { off: 0, name: "Same sign", short: "1" },
  { off: 4, name: "5th (trine)", short: "5" },
  { off: 8, name: "9th (trine)", short: "9" },
  { off: 1, name: "2nd (ahead)", short: "2" },
  { off: 11, name: "12th (behind)", short: "12" },
  { off: 6, name: "7th (opposite)", short: "7" },
];

/** Natural significators as commonly used in Nadi-style reading. Phrased as themes, not predictions. */
const KARAKA: Record<string, { role: string; themes: string }> = {
  Su: { role: "Father, soul, authority", themes: "status, father, government, vitality" },
  Mo: { role: "Mother, mind", themes: "mother, feelings, home comforts, travel by water" },
  Ma: { role: "Brothers, land, energy", themes: "siblings, property, courage, technical skill" },
  Me: { role: "Intellect, friends, trade", themes: "learning, speech, commerce, friends" },
  Ju: { role: "The native (male chart), wisdom", themes: "self, children, teachers, dharma, wealth" },
  Ve: { role: "The native (female chart), wife", themes: "partner, arts, comforts, vehicles" },
  Sa: { role: "Career, karma", themes: "work, duty, discipline, longevity of effort" },
  Ra: { role: "Amplifier, the foreign", themes: "ambition, foreign links, unusual paths" },
  Ke: { role: "Detachment, the spiritual", themes: "renunciation, research, sudden breaks" },
};

type Pos = { id: PlanetId; sign: number };
const linksOf = (sign: number, all: Pos[], skip?: PlanetId) =>
  LINKS.map((l) => ({ ...l, ids: all.filter((p) => p.id !== skip && p.sign === (sign + l.off) % 12).map((p) => p.id) }));
const yearsBetween = (a: Date, b: Date) => (b.getTime() - a.getTime()) / (365.2422 * 86400000);

export default function NadiStudio() {
  const nav = useNavigate();
  const { tab, go } = useShellTab<TabId>(TABS, "links");
  const S = useBirthStudio("/software/nadi", { defaultTab: "links", appName: "Nadi Studio", tab });
  const data = useComputedChart(S.birth, DEFAULT_SETTINGS);
  const [chartFor, setChartFor] = useState<"male" | "female">("male");
  const [help, setHelp] = useState(false);

  let content: ReactNode;
  if (tab === "leaves") content = <LeavesTab />;
  else if (!data || !S.birth) content = S.welcome("Enter birth details to read the chart by planetary links in the Nadi manner. Links use signs only, so an approximate birth time is enough.");
  else {
    const c = data.chart;
    const pos: Pos[] = VEDIC_PLANETS.map((id) => ({ id, sign: planet(c, id).sign }));
    if (tab === "links") content = <LinksTab pos={pos} />;
    else if (tab === "karakas") content = <KarakaTab pos={pos} chartFor={chartFor} setChartFor={setChartFor} />;
    else if (tab === "progression") content = <ProgressionTab pos={pos} utc={data.resolved.utc} />;
    else if (tab === "transits") content = <TransitTab c={c} pos={pos} />;
    else content = <BinduTab c={c} />;
  }

  const menus: ShellMenu[] = [
    { label: "File", items: [...S.fileMenu.slice(0, 6), { label: "Print", icon: Printer, onSelect: () => window.print() }, ...S.fileMenu.slice(6)] },
    { label: "Read", items: TABS.slice(0, 2).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Timing", items: TABS.slice(2, 5).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Help", items: [{ label: "How to use Nadi Studio", icon: Info, onSelect: () => setHelp(true) }, { label: "About palm-leaf readings", icon: ShieldAlert, onSelect: () => go("leaves") }, "sep", { label: "Vedic Jyotish overview", onSelect: () => nav("/vedic") }, { label: "All software", onSelect: () => nav("/software") }] },
  ];

  return (
    <SoftwareShell app="Nadi Studio" docTitle={S.birth?.name} vars={APP_THEMES.nadi} menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      mark={<ScrollText className="h-5 w-5 text-[var(--st-title-ink)]" aria-hidden />}
      toolbar={S.toolbar}
      status={data ? <><span>Sidereal (Lahiri) · sign-based links</span><span className="hidden sm:inline">· Mean nodes</span></> : <span>No chart open</span>}
      disclaimer={disclaim("Nadi techniques are shown for study and reflection. Astro Prophecies does not offer palm-leaf readings.")}
      dialogs={<>{S.dialogs}<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Nadi Studio" lines={[
        "Planet Links: every planet with the planets in the same sign, in trine (5th, 9th), and next to it (2nd, 12th) and opposite (7th).",
        "Karakas: the natural significators, and which other planets touch them.",
        "Jupiter Progression: Jupiter moves one sign per year of life from its birth sign; see which planets it activates now.",
        "Transit Links and Bhrigu Bindu: where Jupiter and Saturn are today, measured against your chart.",
      ]} /></>}>
      {content}
    </SoftwareShell>
  );
}

function LinksTab({ pos }: { pos: Pos[] }) {
  return (
    <div className="space-y-3 p-3">
      <Pane title="Planet link grid" bodyClass="p-0 overflow-x-auto">
        <DataTable caption="Planet links" head={["Planet", "Sign", ...LINKS.map((l) => l.name)]}
          rows={pos.map((p) => { const ls = linksOf(p.sign, pos, p.id); return [<strong key="p">{PLANET_NAMES[p.id]}</strong>, SIGNS[p.sign], ...ls.map((l) => <Chips key={l.off} ids={l.ids} />)]; })} />
      </Pane>
      <div className="grid gap-3 md:grid-cols-3">
        {pos.slice(0, 9).map((p) => {
          const ids = [...new Set(linksOf(p.sign, pos, p.id).flatMap((l) => l.ids))];
          return (
            <Pane key={p.id} title={`${PLANET_NAMES[p.id]} · ${KARAKA[p.id].role}`} bodyClass="p-3">
              <P>{ids.length ? <>Linked with {ids.map((i) => PLANET_NAMES[i]).join(", ")}. Themes of {KARAKA[p.id].themes} combine with {ids.map((i) => KARAKA[i].themes.split(",")[0]).join(", ")}.</> : <>No links: {PLANET_NAMES[p.id]} stands alone, so its themes ({KARAKA[p.id].themes}) are read on their own.</>}</P>
            </Pane>
          );
        })}
      </div>
      <MethodNote>Links follow the Bhrigu Nandi Nadi approach: signs, not houses, decide which planets work together. Some readers also count a retrograde planet from the sign behind it and add exchanges of sign; those refinements are not applied here.</MethodNote>
    </div>
  );
}

function KarakaTab({ pos, chartFor, setChartFor }: { pos: Pos[]; chartFor: "male" | "female"; setChartFor: (v: "male" | "female") => void }) {
  const self: PlanetId = chartFor === "male" ? "Ju" : "Ve";
  const focus: PlanetId[] = [self, chartFor === "male" ? "Ve" : "Ma", "Sa", "Su", "Mo"];
  const label: Record<string, string> = { [self]: "Self", Ve: "Partner", Ma: "Partner", Sa: "Career", Su: "Father", Mo: "Mother" };
  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center gap-2 text-[12.5px]" role="radiogroup" aria-label="Chart of">
        <span className="font-semibold">Chart of a</span>
        {(["male", "female"] as const).map((v) => (
          <button key={v} role="radio" aria-checked={chartFor === v} onClick={() => setChartFor(v)} className={cn("rounded border px-2.5 py-1", chartFor === v ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-white" : "border-[var(--st-line)] bg-[var(--st-pane)]")}>{v === "male" ? "Man (Jupiter = self)" : "Woman (Venus = self)"}</button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {focus.map((k) => {
          const p = pos.find((x) => x.id === k)!;
          const ls = linksOf(p.sign, pos, k).filter((l) => l.ids.length);
          return (
            <Pane key={k} title={`${label[k] ?? KARAKA[k].role} · ${PLANET_NAMES[k]} in ${SIGNS[p.sign]}`} bodyClass="p-3 space-y-2">
              <P className="opacity-75">{KARAKA[k].themes}</P>
              {ls.length ? ls.map((l) => (
                <div key={l.off} className="flex items-baseline gap-2 text-[12.5px]"><span className="w-24 shrink-0 font-semibold opacity-70">{l.name}</span><span>{l.ids.map((i) => `${PLANET_NAMES[i]} (${KARAKA[i].themes.split(",")[0]})`).join(", ")}</span></div>
              )) : <P><Tone tone="neutral">No links</Tone> — read through the sign alone.</P>}
            </Pane>
          );
        })}
      </div>
      <MethodNote>Nadi readers take Jupiter as the native in a man's chart and Venus in a woman's; Saturn shows career. Planets linked to a karaka colour that part of life. We list the links; we do not turn them into fixed predictions.</MethodNote>
    </div>
  );
}

function ProgressionTab({ pos, utc }: { pos: Pos[]; utc: Date }) {
  const ju = pos.find((p) => p.id === "Ju")!.sign;
  const age = Math.max(0, Math.floor(yearsBetween(utc, new Date())));
  const sign = (ju + age) % 12;
  const ls = linksOf(sign, pos).filter((l) => l.ids.length);
  const years = Array.from({ length: 12 }, (_, i) => age + i);
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <NumTile label="Running year" value={age + 1} sub={`age ${age}`} />
          <NumTile label="Progressed Jupiter" value={<span className="text-[20px]">{SIGNS[sign]}</span>} sub={`natal in ${SIGNS[ju]}`} />
          <NumTile label="Planets touched" value={new Set(ls.flatMap((l) => l.ids)).size} sub="by link" />
        </div>
        <Pane title="Activated this year" bodyClass="p-3 space-y-1.5">
          {ls.length ? ls.map((l) => <div key={l.off} className="flex items-baseline gap-2 text-[12.5px]"><span className="w-24 shrink-0 font-semibold opacity-70">{l.name}</span><span>{l.ids.map((i) => `${PLANET_NAMES[i]} — ${KARAKA[i].themes.split(",").slice(0, 2).join(",")}`).join(" · ")}</span></div>) : <P>No natal planets link to {SIGNS[sign]} this year.</P>}
        </Pane>
      </div>
      <Pane title="Next 12 years" bodyClass="p-0 overflow-x-auto">
        <DataTable caption="Jupiter progression" head={["Age", "Jupiter in", "Same sign", "Trines", "2nd / 12th", "7th"]} highlight={(i) => i === 0}
          rows={years.map((a) => { const s = (ju + a) % 12; const l = linksOf(s, pos); const ids = (offs: number[]) => l.filter((x) => offs.includes(x.off)).flatMap((x) => x.ids);
            return [a, SIGNS[s], <Chips key="1" ids={ids([0])} />, <Chips key="t" ids={ids([4, 8])} />, <Chips key="a" ids={ids([1, 11])} />, <Chips key="o" ids={ids([6])} />]; })} />
      </Pane>
      <MethodNote className="xl:col-span-2">In this Nadi timing method Jupiter advances one sign for each completed year of life, returning to its birth sign at 12, 24, 36 and so on. It is a symbolic progression, not Jupiter's real position — see Transit Links for that.</MethodNote>
    </div>
  );
}

function TransitTab({ c, pos }: { c: ChartData; pos: Pos[] }) {
  const [at] = useState(() => new Date());
  const now = useMemo(() => computeChart(at, c.lat, c.lon, DEFAULT_SETTINGS, true), [at, c]);
  const movers: PlanetId[] = ["Ju", "Sa", "Ra", "Ke"];
  return (
    <div className="space-y-3 p-3">
      <Pane wid="transits" title={`Transits on ${at.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`} bodyClass="p-0 overflow-x-auto">
        <DataTable caption="Transit links" head={["Transit", "Now in", ...LINKS.map((l) => l.name)]}
          rows={movers.map((m) => { const s = planet(now, m).sign; return [<strong key="m">{PLANET_NAMES[m]}</strong>, SIGNS[s], ...linksOf(s, pos).map((l) => <Chips key={l.off} ids={l.ids} />)]; })} />
      </Pane>
      <MethodNote>Real positions today (sidereal, Lahiri) compared with your natal signs. Slow planets crossing natal planets by sign are the main Nadi timing triggers: Jupiter about a year per sign, Saturn about two and a half years.</MethodNote>
    </div>
  );
}

function BinduTab({ c }: { c: ChartData }) {
  const mo = planet(c, "Mo").lon, ra = planet(c, "Ra").lon;
  const bb = norm360(ra + norm360(mo - ra) / 2);
  const nk = nakshatraOf(bb);
  const [at] = useState(() => new Date());
  const now = useMemo(() => computeChart(at, c.lat, c.lon, DEFAULT_SETTINGS, true), [at, c]);
  const gap = (id: PlanetId) => { const d = norm360(planet(now, id).lon - bb); return d > 180 ? d - 360 : d; };
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <NumTile label="Bhrigu Bindu" value={<span className="text-[20px]">{SIGNS[signOf(bb)]}</span>} sub={formatDeg(degInSign(bb))} />
          <NumTile label="Nakshatra" value={<span className="text-[18px]">{NAKSHATRAS[nk.index]}</span>} sub={`pada ${nk.pada}`} />
          <NumTile label="House" value={c.timeKnown ? ((signOf(bb) - signOf(c.ascendant) + 12) % 12) + 1 : "—"} sub={c.timeKnown ? "whole sign" : "needs time"} />
        </div>
        <Pane title="How it is found" bodyClass="p-3"><P>The Bhrigu Bindu is the midpoint of the Moon and Rahu, measured forward from Rahu to the Moon: Rahu {formatDeg(degInSign(ra))} {SIGNS[signOf(ra)]}, Moon {formatDeg(degInSign(mo))} {SIGNS[signOf(mo)]}.</P></Pane>
      </div>
      <Pane title="Slow planets against the Bindu today" bodyClass="p-0">
        <DataTable caption="Transits to Bhrigu Bindu" head={["Planet", "Position", "Distance", ""]}
          rows={(["Ju", "Sa", "Ra", "Ke"] as PlanetId[]).map((id) => { const g = gap(id); const p = planet(now, id); return [PLANET_NAMES[id], `${formatDeg(degInSign(p.lon))} ${SIGNS[p.sign]}`, `${g >= 0 ? "+" : ""}${g.toFixed(1)}°`, Math.abs(g) <= 3 ? <Tone key="t" tone="mixed">Crossing</Tone> : ""]; })} />
      </Pane>
      <MethodNote className="lg:col-span-2">Popularised in modern Nadi study, the Bindu is watched for the years when Jupiter or Saturn crosses it. We flag a crossing within 3°; what it means is left to your own reflection.</MethodNote>
      <H3 className="sr-only">End</H3>
    </div>
  );
}

function LeavesTab() {
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-2">
      <Pane title="The palm-leaf tradition" bodyClass="p-4 space-y-2">
        <P>Nadi readers, many around Vaitheeswaran Koil in Tamil Nadu, say that sages recorded individual lives on palm leaves. A thumb impression is used to search bundles, which are read aloud in Tamil.</P>
        <P>The age and authenticity of the leaves have never been independently established. Leaf readings cannot be computed from a birth chart, so this studio does not attempt them.</P>
      </Pane>
      <Pane title="Protect yourself" bodyClass="p-4">
        <ul className="list-disc space-y-1.5 pl-4 text-[12.5px]">
          <li>Do not share your thumbprint or ID documents with anyone you cannot verify.</li>
          <li>Ask for the full price in writing first, and refuse sudden "remedy" fees.</li>
          <li>No genuine reading requires expensive rituals to avert harm. Fear-based selling is a red flag.</li>
          <li>Free remedies come first: kindness, routine, prayer or quiet reflection in your own tradition.</li>
        </ul>
      </Pane>
      <MethodNote className="lg:col-span-2">Astro Prophecies is not affiliated with any Nadi centre and does not offer leaf readings.</MethodNote>
    </div>
  );
}
