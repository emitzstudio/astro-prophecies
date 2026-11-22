import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Columns4, Flame, Route, CalendarRange, GitCompareArrows, HeartHandshake, PawPrint, Printer, Info } from "lucide-react";
import { SoftwareShell, ToolSep, ToolSelect, useBirthStudio, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, FIELD, Field, NumTile, Tone, MethodNote, Meter, P, H3 } from "@/components/studio/kit";
import { useLocalState, useSavedCharts } from "@/lib/storage";
import { resolveBirthTime, parseLocal, type BirthInput } from "@/lib/astro/time";
import { fourPillars, STEMS, STEMS_HAN, BRANCHES, BRANCHES_HAN, ANIMALS, ELEMENTS, type Element, type Pillar } from "@/lib/astro/bazi";
import {
  HIDDEN, tenGod, TEN_GOD_TEXT, strength, luckPillars, yearPillar, branchRel, REL_TEXT, REL_TONE, natalInteractions, ANIMAL_TRAITS, ELEMENT_ADVICE, stemEl, type TenGod,
} from "@/lib/astro/bazi-pro";
import { ELEMENT_NOTES } from "@/data/interp";
import { cn } from "@/lib/utils";
import { BrandWatermark } from "@/components/BrandWatermark";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "pillars", label: "Four Pillars", icon: Columns4 },
  { id: "elements", label: "Day Master", icon: Flame },
  { id: "luck", label: "Luck Pillars", icon: Route },
  { id: "annual", label: "Annual Forecast", icon: CalendarRange },
  { id: "interactions", label: "Interactions", icon: GitCompareArrows },
  { id: "match", label: "Compatibility", icon: HeartHandshake },
  { id: "zodiac", label: "Zodiac", icon: PawPrint },
] as const;
type TabId = (typeof TABS)[number]["id"];
type Sex = "male" | "female";
const EL_BG: Record<Element, string> = { Wood: "bg-[#DCEBD2] text-[#2D5A1E]", Fire: "bg-[#F6D3C8] text-[#8E1D12]", Earth: "bg-[#F1E2BE] text-[#6E4B12]", Metal: "bg-[#ECE8E0] text-[#4A4540]", Water: "bg-[#D9DDD6] text-[#1F2A24]" };

function compute(birth: BirthInput) {
  const r = resolveBirthTime(birth);
  const { y, m, d, h, mi } = parseLocal(birth.date, birth.timeUnknown ? "12:00" : birth.time);
  return { res: fourPillars(r.utc, y, h, mi, new Date(Date.UTC(y, m - 1, d)), !birth.timeUnknown), utc: r.utc, year: y };
}

export default function BaziStudio() {
  const nav = useNavigate();
  const { tab, go } = useShellTab<TabId>(TABS, "pillars");
  const S = useBirthStudio("/software/chinese", { defaultTab: "pillars", appName: "BaZi Four Pillars", tab });
  const [sex, setSex] = useLocalState<Sex>("ap.bazi.sex.v1", "male");
  const [help, setHelp] = useState(false);
  const data = useMemo(() => { try { return S.birth ? compute(S.birth) : null; } catch { return null; } }, [S.birth]);

  let content: ReactNode;
  if (!data || !S.birth) content = S.welcome("Enter birth details to open the Four Pillars of Destiny with hidden stems, Ten Gods, luck pillars and yearly forecasts.");
  else {
    const p = data.res.pillars;
    if (tab === "pillars") content = <PillarsTab p={p} animal={data.res.animal} solarYear={data.res.solarYear} />;
    else if (tab === "elements") content = <ElementsTab p={p} />;
    else if (tab === "luck") content = <LuckTab p={p} utc={data.utc} sex={sex} year={data.year} />;
    else if (tab === "annual") content = <AnnualTab p={p} />;
    else if (tab === "interactions") content = <InterTab p={p} />;
    else if (tab === "match") content = <MatchTab p={p} name={S.birth.name} />;
    else content = <ZodiacTab branch={p[0].branch} />;
  }

  const menus: ShellMenu[] = [
    { label: "File", items: [...S.fileMenu.slice(0, 6), { label: "Print", icon: Printer, onSelect: () => window.print() }, ...S.fileMenu.slice(6)] },
    { label: "Chart", items: TABS.slice(0, 2).concat(TABS.slice(4, 5)).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Forecast", items: TABS.slice(2, 4).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Relationships", items: TABS.slice(5).map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Help", items: [{ label: "How to use BaZi Four Pillars", icon: Info, onSelect: () => setHelp(true) }, { label: "Student's Corner (courses)", onSelect: () => nav("/university") }, "sep", { label: "All software", onSelect: () => nav("/software") }] },
  ];

  return (
    <SoftwareShell app="BaZi Four Pillars" docTitle={S.birth?.name} vars={APP_THEMES.chinese} menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      mark={<span lang="zh" className="flex h-6 w-6 items-center justify-center rounded bg-[#B3171D] text-[13px] font-bold text-[#F7DE9A]">命</span>}
      toolbar={<>{S.toolbar}<ToolSep /><ToolSelect<Sex> label="Luck direction for" value={sex} onChange={setSex} options={[{ id: "male", label: "Male" }, { id: "female", label: "Female" }]} /></>}
      status={data ? <><span>Year of the {data.res.animal} · solar year {data.res.solarYear}</span><span className="hidden sm:inline">· Day Master {STEMS[data.res.dayMaster.stem]} {data.res.dayMaster.stemElement}</span>{S.birth?.timeUnknown && <span>· No hour pillar</span>}</> : <span>No chart open</span>}
      disclaimer={disclaim("BaZi describes traditional symbolism, not fixed fate. It is not a substitute for professional advice.")}
      dialogs={<>{S.dialogs}<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use BaZi Four Pillars" lines={[
        "Open a chart from the welcome screen, File › New chart, or a saved chart.",
        "Four Pillars shows stems, branches, hidden stems and the Ten Gods relative to your Day Master.",
        "Day Master rates strength and suggests favourable elements, colours and habits.",
        "Luck Pillars run in 10-year steps; the direction depends on the year stem and the sex chosen in the toolbar.",
        "Annual Forecast and Interactions show clashes and harmonies; Compatibility compares saved charts.",
      ]} /></>}>
      {content}
    </SoftwareShell>
  );
}

/* ───────── Pillars ───────── */

function StemCell({ s, sub }: { s: number; sub?: ReactNode }) {
  return <div className={cn("rounded px-2 py-2 text-center", EL_BG[stemEl(s)])}><p lang="zh" className="text-[34px] font-bold leading-none">{STEMS_HAN[s]}</p><p className="mt-1 text-[11px] font-semibold">{STEMS[s]} · {s % 2 ? "Yin" : "Yang"} {stemEl(s)}</p>{sub}</div>;
}
function BranchCell({ p }: { p: Pillar }) {
  return <div className={cn("rounded px-2 py-2 text-center", EL_BG[p.branchElement])}><p lang="zh" className="text-[34px] font-bold leading-none">{BRANCHES_HAN[p.branch]}</p><p className="mt-1 text-[11px] font-semibold">{BRANCHES[p.branch]} · {ANIMALS[p.branch]} · {p.branchElement}</p></div>;
}

function PillarsTab({ p, animal, solarYear }: { p: Pillar[]; animal: string; solarYear: number }) {
  const dm = p[2].stem;
  const [sel, setSel] = useState<TenGod | null>(null);
  const order = [...p].reverse();
  const gods = useMemo(() => {
    const m = new Map<TenGod, number>();
    p.forEach((x, i) => { if (i !== 2) m.set(tenGod(dm, x.stem), (m.get(tenGod(dm, x.stem)) ?? 0) + 1); HIDDEN[x.branch].forEach((h, j) => m.set(tenGod(dm, h), (m.get(tenGod(dm, h)) ?? 0) + (j === 0 ? 1 : 0.5))); });
    return [...m].sort((a, b) => b[1] - a[1]);
  }, [p, dm]);
  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Pane title={`Four Pillars · Year of the ${animal} (${solarYear})`} bodyClass="p-3">
        <div className={cn("relative grid gap-2", order.length === 4 ? "grid-cols-4" : "grid-cols-3")}>
          {order.map((x) => (
            <div key={x.label} className={cn("space-y-1.5 rounded-md border p-1.5", x.label === "Day" ? "border-[#B3171D] shadow-[0_0_0_2px_#B3171D33]" : "border-[var(--st-line)]")}>
              <p className="text-center text-[11px] font-bold uppercase tracking-wider text-[var(--st-accent)]">{x.label}{x.label === "Day" && " · Self"}</p>
              <p className="text-center text-[10.5px] opacity-75">{x.label === "Day" ? "Day Master" : tenGod(dm, x.stem)}</p>
              <StemCell s={x.stem} />
              <BranchCell p={x} />
              <div className="space-y-0.5 pt-1">
                {HIDDEN[x.branch].map((h, j) => (
                  <button key={h} onClick={() => setSel(tenGod(dm, h))} className={cn("flex w-full justify-between rounded px-1 text-[10.5px] hover:bg-[var(--st-head)]", j > 0 && "opacity-70")}>
                    <span lang="zh">{STEMS_HAN[h]} {STEMS[h]}</span><span>{tenGod(dm, h)}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          {p.length < 4 && <div className="col-span-full rounded border border-dashed border-[var(--st-line)] p-2 text-center text-[12px] opacity-70">The hour pillar needs a birth time.</div>}
          <BrandWatermark size={44} />
        </div>
        <MethodNote className="mt-3">Year turns at Lichun (Sun 315°); months follow the solar terms; the day uses the continuous 60-day cycle with 23:00 counted as the next day. Hidden stems listed main qi first.</MethodNote>
      </Pane>
      <div className="space-y-3">
        <Pane title="Ten Gods in your chart" bodyClass="space-y-1.5 p-3">
          {gods.map(([g, n]) => <button key={g} onClick={() => setSel(g)} className="block w-full text-left"><Meter label={g} value={n} max={gods[0][1]} right={n % 1 ? n.toFixed(1) : n} /></button>)}
        </Pane>
        <Pane wid="ten-god" title={sel ?? "Select a Ten God"} bodyClass="p-3">
          <P>{sel ? TEN_GOD_TEXT[sel] : "Click a Ten God or a hidden stem to read its meaning. The Ten Gods describe how each element relates to you (the Day Master)."}</P>
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Day Master & elements ───────── */

function ElementsTab({ p }: { p: Pillar[] }) {
  const st = strength(p);
  const dm = p[2];
  const tot = Object.values(st.score).reduce((a, b) => a + b, 0);
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-3">
      <Pane title="Day Master" bodyClass="space-y-2 p-3">
        <StemCell s={dm.stem} />
        <NumTile label="Strength" value={st.label} sub={`${Math.round(st.ratio * 100)}% support`} tone={st.strong ? "good" : "mixed"} />
        <P>{dm.stemElement} self: {ELEMENT_NOTES[dm.stemElement].toLowerCase()}. {st.strong ? "A strong Day Master has plenty of its own energy and benefits from outlets — expression, work and responsibility." : "A weaker Day Master benefits from support — rest, learning, mentors and allies."}</P>
      </Pane>
      <Pane title="Element weights" bodyClass="space-y-2 p-3">
        {ELEMENTS.map((e) => <Meter key={e} label={e} value={st.score[e]} max={tot} right={st.score[e].toFixed(1)} />)}
        <MethodNote>Visible stems count 1, main hidden stems 1, minor hidden stems 0.3; the month branch counts double. Schools weigh these differently.</MethodNote>
      </Pane>
      <Pane title="Favourable elements" bodyClass="space-y-2 p-3">
        {st.useful.map((e) => <div key={e} className="space-y-0.5"><Tone tone="good">{e}</Tone><P>Colours: {ELEMENT_ADVICE[e].colours}. Directions: {ELEMENT_ADVICE[e].dirs}. Habits: {ELEMENT_ADVICE[e].habits}.</P></div>)}
        <H3>Use in moderation</H3>
        <P>{st.avoid.join(" and ")} — not bad, simply less needed right now.</P>
      </Pane>
    </div>
  );
}

/* ───────── Luck pillars ───────── */

function LuckTab({ p, utc, sex, year }: { p: Pillar[]; utc: Date; sex: Sex; year: number }) {
  const L = useMemo(() => luckPillars(p, utc, sex === "male", year), [p, utc, sex, year]);
  const now = new Date().getFullYear();
  const curIdx = L.list.findIndex((x, i) => now >= x.year && (i === L.list.length - 1 || now < L.list[i + 1].year));
  const [sel, setSel] = useState(Math.max(0, curIdx));
  const cur = L.list[sel];
  const dm = p[2].stem;
  return (
    <div className="space-y-3 p-3">
      <Pane title={`10-year luck pillars · ${L.forward ? "forward" : "backward"} · start age ${L.startAge.toFixed(1)}`} bodyClass="overflow-x-auto p-3">
        <div className="flex gap-2">
          {L.list.map((x, i) => (
            <button key={i} onClick={() => setSel(i)} className={cn("w-[92px] shrink-0 space-y-1 rounded-md border p-1.5 text-center transition", sel === i ? "border-[var(--st-accent)] bg-[var(--st-head)]" : "border-[var(--st-line)]", i === curIdx && "ring-2 ring-[#B3171D]/40")}>
              <p className="text-[11px] font-bold">Age {x.age}</p>
              <p className="text-[10px] opacity-70">{x.year}–{x.year + 9}</p>
              <p lang="zh" className={cn("rounded text-[24px] font-bold", EL_BG[stemEl(x.stem)])}>{STEMS_HAN[x.stem]}</p>
              <p lang="zh" className="rounded bg-[var(--st-head)] text-[24px] font-bold">{BRANCHES_HAN[x.branch]}</p>
              <p className="text-[10px]">{tenGod(dm, x.stem)}</p>
              {i === curIdx && <p className="text-[10px] font-bold text-[#B3171D]">Now</p>}
            </button>
          ))}
        </div>
      </Pane>
      {cur && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Pane wid="luck-pillar" title={`${STEMS[cur.stem]} ${BRANCHES[cur.branch]} · ages ${cur.age}–${cur.age + 9}`} bodyClass="space-y-2 p-3">
            <P><b>Stem ({stemEl(cur.stem)}, {tenGod(dm, cur.stem)}):</b> {TEN_GOD_TEXT[tenGod(dm, cur.stem)]}</P>
            <P><b>Branch ({ANIMALS[cur.branch]}, main qi {tenGod(dm, HIDDEN[cur.branch][0])}):</b> {TEN_GOD_TEXT[tenGod(dm, HIDDEN[cur.branch][0])]}</P>
            {strength(p).useful.includes(stemEl(cur.stem)) ? <Tone tone="good">Brings a favourable element</Tone> : <Tone tone="neutral">A neutral-to-demanding element for your chart</Tone>}
          </Pane>
          <Pane title="Interaction with your natal branches" bodyClass="p-0">
            <DataTable caption="Luck pillar interactions" head={["Natal pillar", "Relation", "Meaning"]} rows={p.map((x) => { const r = branchRel(cur.branch, x.branch); return [x.label, <Tone key="t" tone={REL_TONE[r]}>{r}</Tone>, REL_TEXT[r]]; })} />
          </Pane>
        </div>
      )}
      <MethodNote>Direction: forward for a Yang year with male, or Yin year with female; otherwise backward. Start age = days to the next (or previous) monthly solar term ÷ 3. Ages are rounded.</MethodNote>
    </div>
  );
}

/* ───────── Annual ───────── */

function AnnualTab({ p }: { p: Pillar[] }) {
  const start = new Date().getFullYear();
  const dm = p[2].stem;
  const useful = strength(p).useful;
  const rows = Array.from({ length: 12 }, (_, i) => {
    const y = start + i, yp = yearPillar(y);
    const rels = p.map((x) => ({ l: x.label, r: branchRel(yp.branch, x.branch) })).filter((x) => x.r !== "Neutral");
    const clash = rels.find((x) => x.r === "Clash");
    const good = useful.includes(stemEl(yp.stem));
    return { y, yp, rels, tone: (clash ? (good ? "mixed" : "bad") : good ? "good" : "neutral") as "good" | "bad" | "mixed" | "neutral" };
  });
  return (
    <div className="space-y-3 p-3">
      <Pane title="Year-by-year outlook" bodyClass="p-0">
        <DataTable caption="Annual pillars" head={["Year", "Pillar", "Animal", "Ten God", "With your chart", "Tone"]} highlight={(i) => i === 0}
          rows={rows.map((r) => [r.y, <span key="p" lang="zh" className="text-[16px] font-bold">{STEMS_HAN[r.yp.stem]}{BRANCHES_HAN[r.yp.branch]}</span>, ANIMALS[r.yp.branch], tenGod(dm, r.yp.stem),
            r.rels.map((x) => `${x.r} ${x.l}`).join(", ") || "—", <Tone key="t" tone={r.tone}>{r.tone === "good" ? "Supportive" : r.tone === "bad" ? "Changeable" : r.tone === "mixed" ? "Mixed" : "Steady"}</Tone>])} />
      </Pane>
      <div className="grid gap-3 md:grid-cols-2">
        <Pane wid="year-animal" title={`${rows[0].y}: ${ANIMALS[rows[0].yp.branch]} year`} bodyClass="space-y-1.5 p-3">
          <P>The year's stem is {tenGod(dm, rows[0].yp.stem)} for you: {TEN_GOD_TEXT[tenGod(dm, rows[0].yp.stem)]}</P>
          {rows[0].rels.map((x) => <P key={x.l}><b>{x.r} with your {x.l} pillar:</b> {REL_TEXT[x.r]}</P>)}
        </Pane>
        <MethodNote>A clash with the Day pillar is traditionally read as personal change; with the Year pillar, family and social change; with the Month pillar, work and environment; with the Hour pillar, plans and children. Change is not misfortune.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Interactions ───────── */

function InterTab({ p }: { p: Pillar[] }) {
  const it = natalInteractions(p);
  const stemCombos = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]];
  const sc: string[] = [];
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (stemCombos.some(([a, b]) => (p[i].stem === a && p[j].stem === b) || (p[i].stem === b && p[j].stem === a))) sc.push(`${p[i].label} and ${p[j].label}`);
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-2">
      <Pane title="Branch interactions" bodyClass="p-0">
        {it.pairs.length ? <DataTable caption="Branch interactions" head={["Pillars", "Relation", "Meaning"]} rows={it.pairs.map((x) => [`${x.a} – ${x.b}`, <Tone key="t" tone={REL_TONE[x.rel]}>{x.rel}</Tone>, REL_TEXT[x.rel]])} /> : <P className="p-3">No clashes, harmonies or trines among your branches — a steady structure.</P>}
      </Pane>
      <div className="space-y-3">
        <Pane title="Three Harmony frames" bodyClass="p-3"><P>{it.fullTrines.length ? `A complete ${it.fullTrines.join(" and ")} frame: that element is greatly strengthened in your chart.` : "No complete three-branch frame."}</P></Pane>
        <Pane title="Stem combinations" bodyClass="p-3"><P>{sc.length ? `Heavenly stems combine between ${sc.join("; ")} — attraction and cooperation between those areas of life.` : "No heavenly stem combinations."}</P></Pane>
        <MethodNote>Covers clashes, Six Harmonies, harms, trines and stem combinations. Punishments and destructions are not shown.</MethodNote>
      </div>
    </div>
  );
}

/* ───────── Compatibility ───────── */

function MatchTab({ p, name }: { p: Pillar[]; name: string }) {
  const { charts } = useSavedCharts();
  const [id, setId] = useState("");
  const other = charts.find((x) => x.id === id);
  const op = useMemo(() => { try { return other ? compute(other.input).res.pillars : null; } catch { return null; } }, [other]);
  const rows = op ? [["Year (animal signs)", 0], ["Day (spouse palace)", 2]].map(([l, i]) => { const r = branchRel(p[i as number].branch, op[i as number].branch); return { l: l as string, r }; }) : [];
  const dmA = stemEl(p[2].stem), dmB = op ? stemEl(op[2].stem) : null;
  const cycle = dmB ? ((ELEMENTS.indexOf(dmB) - ELEMENTS.indexOf(dmA) + 5) % 5) : 0;
  const elRel = ["the same element — natural understanding", "you nourish them", "you shape or guide them", "they shape or guide you", "they nourish you"][cycle];
  const score = rows.reduce((s, x) => s + ({ good: 2, mixed: 1, neutral: 1, bad: 0 })[REL_TONE[x.r]], 0) + (cycle === 1 || cycle === 4 ? 2 : cycle === 0 ? 1 : 0);
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Pane title="Compare with" bodyClass="space-y-3 p-3">
        {charts.length ? <Field label="Saved chart"><select className={FIELD} value={id} onChange={(e) => setId(e.target.value)}><option value="">Choose…</option>{charts.map((x) => <option key={x.id} value={x.id}>{x.input.name || "Unnamed"} · {x.input.date}</option>)}</select></Field> : <P>Save another person's chart first; it will appear here.</P>}
        {op && <NumTile label="Harmony score" value={`${score}/6`} tone={score >= 4 ? "good" : score >= 2 ? "mixed" : "bad"} />}
      </Pane>
      {op && other && (
        <div className="space-y-3">
          <Pane wid="pair" title={`${name || "You"} & ${other.input.name || "partner"}`} bodyClass="p-0">
            <DataTable caption="Compatibility" head={["Compared", "You", "Them", "Relation"]} rows={[
              ...rows.map((x, k) => [x.l, ANIMALS[p[k === 0 ? 0 : 2].branch], ANIMALS[op[k === 0 ? 0 : 2].branch], <Tone key="t" tone={REL_TONE[x.r]}>{x.r}</Tone>]),
              ["Day Masters", `${STEMS[p[2].stem]} ${dmA}`, `${STEMS[op[2].stem]} ${dmB}`, elRel],
            ]} />
          </Pane>
          <Pane title="Reading" bodyClass="space-y-1.5 p-3">{rows.map((x) => <P key={x.l}><b>{x.l}:</b> {REL_TEXT[x.r]}</P>)}<P><b>Day Masters:</b> {elRel}.</P></Pane>
          <MethodNote>A simple comparison of year and day branches plus the Day Master element cycle. Real relationships depend on far more than any chart.</MethodNote>
        </div>
      )}
    </div>
  );
}

/* ───────── Zodiac ───────── */

function ZodiacTab({ branch }: { branch: number }) {
  const [sel, setSel] = useState(branch);
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Pane title="The twelve animals" bodyClass="grid grid-cols-3 gap-2 p-3 sm:grid-cols-4 md:grid-cols-6">
        {ANIMALS.map((a, i) => {
          const r = branchRel(branch, i);
          return (
            <button key={a} onClick={() => setSel(i)} className={cn("rounded border p-2 text-center transition", sel === i ? "border-[var(--st-accent)] bg-[var(--st-head)]" : "border-[var(--st-line)]")}>
              <span lang="zh" className="block text-[26px] font-bold leading-none">{BRANCHES_HAN[i]}</span>
              <span className="block text-[12px] font-semibold">{a}</span>
              <span className="block text-[10px] opacity-70">{i === branch ? "Your sign" : r}</span>
            </button>
          );
        })}
      </Pane>
      <Pane wid="animal" title={`${ANIMALS[sel]} (${BRANCHES[sel]})`} bodyClass="space-y-2 p-3">
        <P>{ANIMAL_TRAITS[sel]}</P>
        <P><b>With your {ANIMALS[branch]}:</b> {REL_TEXT[branchRel(branch, sel)]}</P>
        <H3>Recent years</H3>
        <P>{Array.from({ length: 8 }, (_, k) => new Date().getFullYear() - 60 + k * 12 + ((sel - yearPillar(new Date().getFullYear() - 60).branch + 12) % 12)).join(", ")}</P>
        <MethodNote>Each animal year starts at Lichun (about 4 February), not 1 January.</MethodNote>
      </Pane>
    </div>
  );
}
