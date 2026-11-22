import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Compass, Home, UserRound, Sparkles, Grid3x3, Map as MapIcon, ListChecks, Printer, RotateCcw, X, Navigation } from "lucide-react";
import { SoftwareShell, ToolBtn, ToolSep, ToolSelect, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, FIELD, BTN, BTN_GHOST, Field, NumTile, Tone, MethodNote, P, H3 } from "@/components/studio/kit";
import { SavedChartSelect } from "@/components/forms/SavedChartSelect";
import { useLocalState } from "@/lib/storage";
import {
  ZONES, zoneAt, ROOMS, rate, KUA_DIRS, KUA_LABELS, KUA_GROUP, kuaNumber, annualCentre, flyingStars, STAR_INFO, BAGUA,
  PLOT_SHAPES, SLOPES, ROADS, ELEMENT_TIPS, type Tone as VTone,
} from "@/lib/vastu";
import { cn } from "@/lib/utils";
import { BrandWatermark } from "@/components/BrandWatermark";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "zones", label: "16 Zones", icon: Compass },
  { id: "rooms", label: "Room Checker", icon: Home },
  { id: "kua", label: "Kua & Directions", icon: UserRound },
  { id: "stars", label: "Flying Stars", icon: Sparkles },
  { id: "bagua", label: "Bagua Map", icon: Grid3x3 },
  { id: "plot", label: "Plot & Site", icon: MapIcon },
  { id: "compass", label: "Compass", icon: Navigation },
  { id: "plan", label: "Remedy Plan", icon: ListChecks },
] as const;
type TabId = (typeof TABS)[number]["id"];
const FENG: readonly TabId[] = ["kua", "stars", "bagua"];
const VASTU_TABS = TABS.filter((t) => !FENG.includes(t.id));
const FENG_TABS = TABS.filter((t) => FENG.includes(t.id));

const EL_FILL: Record<string, string> = { Water: "#E6EFE8", Air: "#EEF3DF", Fire: "#F8D9C4", Earth: "#EAD7B8", Space: "#F3EEE6" };
const T = (t: VTone) => (t === "ok" ? "mixed" : t);
const LBL: Record<VTone, string> = { good: "Ideal", ok: "Acceptable", bad: "Avoid" };
type Placement = Record<string, string>;
const ZONE_OPTS = [...ZONES.map((z) => ({ id: z.id, label: `${z.id} · ${z.name}` })), { id: "C", label: "C · Centre (Brahmasthan)" }];

export default function VastuStudio() {
  const nav = useNavigate();
  const { tab, go } = useShellTab<TabId>(TABS, "zones");
  const [place, setPlace] = useLocalState<Placement>("ap.vastu.rooms.v1", {});
  const [rot, setRot] = useLocalState("ap.vastu.rot.v1", 0);
  const [help, setHelp] = useState(false);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const filled = Object.values(place).filter(Boolean).length;
  const feng = FENG.includes(tab);
  const score = useMemo(() => {
    const list = ROOMS.filter((r) => place[r.id]);
    if (!list.length) return null;
    return Math.round((list.reduce((s, r) => s + ({ good: 2, ok: 1, bad: 0 })[rate(r, place[r.id])], 0) / (list.length * 2)) * 100);
  }, [place]);

  let content: ReactNode;
  if (tab === "zones") content = <ZonesTab place={place} rot={rot} setRot={setRot} />;
  else if (tab === "rooms") content = <RoomsTab place={place} setPlace={setPlace} score={score} />;
  else if (tab === "kua") content = <KuaTab />;
  else if (tab === "stars") content = <StarsTab year={year} setYear={setYear} />;
  else if (tab === "bagua") content = <BaguaTab />;
  else if (tab === "plot") content = <PlotTab />;
  else if (tab === "compass") content = <CompassTab />;
  else content = <PlanTab place={place} year={year} />;

  const menus: ShellMenu[] = [
    { label: "File", items: [
      { label: "Print remedy plan…", icon: Printer, onSelect: () => { go("plan"); window.setTimeout(() => window.print(), 150); } },
      { label: "Clear room placements", icon: RotateCcw, disabled: !filled, onSelect: () => { setPlace({}); toast.success("Room placements cleared"); } },
      "sep",
      { label: "Close software", icon: X, onSelect: () => nav("/software") },
    ] },
    { label: "Vastu", items: VASTU_TABS.map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Feng Shui", items: FENG_TABS.map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Help", items: [
      { label: "How to use Vastu & Feng Shui Studio", onSelect: () => setHelp(true) },
      { label: "Student's Corner (courses)", onSelect: () => nav("/university") },
      "sep",
      { label: "All software", onSelect: () => nav("/software") },
    ] },
  ];

  return (
    <SoftwareShell app="Vastu & Feng Shui Studio" docTitle={feng ? "Feng Shui" : "Vastu Shastra"} vars={feng ? APP_THEMES.fengshui : APP_THEMES.vastu} menus={menus} tabs={feng ? FENG_TABS : VASTU_TABS} tab={tab} onTab={(t) => go(t as TabId)}
      mark={<Compass className="h-6 w-6 rounded-full bg-[var(--st-title-ink)] p-1 text-[var(--st-title)]" aria-hidden />}
      toolbar={<>
        <div role="tablist" aria-label="Discipline" className="flex shrink-0 overflow-hidden rounded-md border border-[var(--st-line)] bg-[var(--st-pane)] p-0.5">
          {([["vastu", "Vastu", "zones"], ["feng", "Feng Shui", "kua"]] as const).map(([id, label, first]) => {
            const on = (id === "feng") === feng;
            return <button key={id} role="tab" aria-selected={on} onClick={() => { if (!on) go(first); }} className={cn("rounded px-3 py-1 text-[12.5px] font-bold transition-colors", on ? "bg-[var(--st-accent)] text-white shadow-sm" : "text-[var(--st-ink)]/70 hover:bg-[var(--st-head)]")}>{label}</button>;
          })}
        </div>
        <ToolSep />
        {feng ? <>
          <ToolBtn icon={UserRound} label="Kua" onClick={() => go("kua")} active={tab === "kua"} />
          <ToolBtn icon={Sparkles} label="Flying stars" onClick={() => go("stars")} active={tab === "stars"} />
          <ToolBtn icon={Grid3x3} label="Bagua" onClick={() => go("bagua")} active={tab === "bagua"} />
        </> : <>
        <ToolBtn icon={Home} label="Rooms" onClick={() => go("rooms")} active={tab === "rooms"} />
        <ToolBtn icon={Navigation} label="Compass" onClick={() => go("compass")} active={tab === "compass"} />
        <ToolBtn icon={ListChecks} label="Remedy plan" onClick={() => go("plan")} active={tab === "plan"} />
        </>}
        <ToolBtn icon={Printer} label="Print" onClick={() => window.print()} />
        <ToolSep />
        <ToolSelect<string> label="Flying-star year" value={String(year)} onChange={(v) => setYear(Number(v))} options={Array.from({ length: 9 }, (_, i) => new Date().getFullYear() - 1 + i).map((y) => ({ id: String(y), label: String(y) }))} />
        {score != null && <span className="ml-auto shrink-0 rounded-full bg-[var(--st-accent)] px-3 py-1 text-[12px] font-bold text-white">Home score {score}%</span>}
      </>}
      status={feng ? <><span>Feng Shui</span><span>· Annual centre star {annualCentre(year)} ({year})</span><span className="hidden sm:inline">· Eight Mansions Kua · Bagua</span></> : <><span>{filled} of {ROOMS.length} rooms placed</span><span className="hidden sm:inline">· Annual centre star {annualCentre(year)} ({year})</span><span className="hidden md:inline">· Simple fixes before purchases</span></>}
      disclaimer={disclaim("Vastu and Feng Shui are traditional design philosophies. Suggestions are for reflection; consult a qualified architect or engineer before structural changes.")}
      dialogs={<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Vastu & Feng Shui Studio" lines={[
        "Switch between the Vastu and Feng Shui sub-programs with the toggle at the left of the toolbar.",
        "Stand in the centre of your home with a compass (or use the Compass tab on a phone) to find north.",
        "Room Checker: choose the zone of each room — you get a rating, free fixes first and low-cost options after.",
        "16 Zones draws your placements on the zone wheel; rotate it to match your floor plan.",
        "Kua & Directions works out personal good and challenging directions from a birth date.",
        "Flying Stars shows the annual star chart; Bagua maps life areas onto your plan.",
        "Remedy Plan gathers every suggestion into one printable list. Nothing is uploaded.",
      ]} />}>
      {content}
    </SoftwareShell>
  );
}

/* ───────── Zones ───────── */

function ZoneWheel({ place, rot, sel, onSel, marker }: { place?: Placement; rot: number; sel?: string; onSel?: (id: string) => void; marker?: number }) {
  const R = 160, r0 = 52, cx = 180, cy = 180;
  const pt = (deg: number, rad: number) => [cx + rad * Math.sin(((deg - rot) * Math.PI) / 180), cy - rad * Math.cos(((deg - rot) * Math.PI) / 180)];
  const roomsIn = (z: string) => ROOMS.filter((r) => place?.[r.id] === z);
  return (
    <div className="relative mx-auto w-full max-w-[460px]">
    <svg viewBox="0 0 360 360" className="block w-full" role="img" aria-label="Sixteen Vastu zones">
      {ZONES.map((z) => {
        const a = z.from, b = z.from + 22.5;
        const [x1, y1] = pt(a, R), [x2, y2] = pt(b, R), [x3, y3] = pt(b, r0), [x4, y4] = pt(a, r0);
        const [lx, ly] = pt(a + 11.25, R - 18), [rx, ry] = pt(a + 11.25, (R + r0) / 2 - 6);
        const rs = roomsIn(z.id);
        const on = sel === z.id;
        return (
          <g key={z.id} onClick={() => onSel?.(z.id)} className={onSel ? "cursor-pointer" : ""}>
            <path d={`M${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2} L${x3},${y3} A${r0},${r0} 0 0 0 ${x4},${y4} Z`} fill={on ? "var(--st-accent)" : EL_FILL[z.element]} fillOpacity={on ? 0.85 : 1} stroke="var(--st-line)" strokeWidth={1} />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize={11} fontWeight={700} fill={on ? "#fff" : "var(--st-ink)"}>{z.id}</text>
            {rs.slice(0, 2).map((rm, i) => {
              const bad = rate(rm, z.id) === "bad";
              return <text key={rm.id} x={rx} y={ry + i * 10} textAnchor="middle" fontSize={7.5} fontWeight={600} fill={on ? "#fff" : bad ? "#B3261E" : "#1E6B3F"}>{rm.label.split(" ")[0]}</text>;
            })}
            {rs.length > 2 && <text x={rx} y={ry + 20} textAnchor="middle" fontSize={7} fill="var(--st-ink)">+{rs.length - 2}</text>}
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={r0} fill={sel === "C" ? "var(--st-accent)" : "#F7EBDA"} stroke="var(--st-line)" onClick={() => onSel?.("C")} className={onSel ? "cursor-pointer" : ""} />
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={10} fontWeight={700} fill={sel === "C" ? "#fff" : "var(--st-ink)"}>Brahmasthan</text>
      <text x={cx} y={cy + 8} textAnchor="middle" fontSize={8} fill={sel === "C" ? "#fff" : "var(--st-ink)"}>{ROOMS.filter((r) => place?.[r.id] === "C").map((r) => r.label.split(" ")[0]).join(", ") || "keep open"}</text>
      {(() => { const [nx, ny] = pt(0, R + 12); return <text x={nx} y={ny} textAnchor="middle" dominantBaseline="middle" fontSize={13} fontWeight={800} fill="var(--st-accent)">N</text>; })()}
      {marker != null && (() => { const [mx, my] = pt(marker, R - 2), [bx, by] = pt(marker, r0 - 6); return <line x1={bx} y1={by} x2={mx} y2={my} stroke="#B3171D" strokeWidth={3} strokeLinecap="round" />; })()}
    </svg>
    <BrandWatermark size={26} />
    </div>
  );
}

function ZonesTab({ place, rot, setRot }: { place: Placement; rot: number; setRot: (n: number) => void }) {
  const [sel, setSel] = useState("NE");
  const z = ZONES.find((x) => x.id === sel);
  const here = ROOMS.filter((r) => place[r.id] === sel);
  const suited = ROOMS.filter((r) => r.good.includes(sel));
  const avoid = ROOMS.filter((r) => r.bad.includes(sel));
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Pane title="Zone wheel" bodyClass="p-3">
        <ZoneWheel place={place} rot={rot} sel={sel} onSel={setSel} />
        <label className="mx-auto mt-2 flex max-w-sm items-center gap-2 text-[12px] font-semibold">Rotate to match your plan <input type="range" min={0} max={359} value={rot} onChange={(e) => setRot(Number(e.target.value))} className="flex-1 accent-[var(--st-accent)]" /> <span className="w-10 tabular-nums">{rot}°</span></label>
        <div className="mt-2 flex flex-wrap justify-center gap-2 text-[11px]">{Object.entries(EL_FILL).map(([e, c]) => <span key={e} className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm border border-[var(--st-line)]" style={{ background: c }} />{e}</span>)}</div>
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane wid="zone" title={z ? `${z.id} · ${z.name}` : "Centre · Brahmasthan"} bodyClass="p-3 space-y-2">
          {z ? <>
            <P><b>{z.theme}.</b> Element (commonly assigned): {z.element}. Degrees {z.from.toFixed(2)}°–{((z.from + 22.5) % 360).toFixed(2)}°.</P>
            <P><b>Suits:</b> {z.suits}. <b>Colours:</b> {z.colours}.</P>
            <P>{ELEMENT_TIPS[z.element]}</P>
          </> : <P>The centre of the home is kept open, light and uncluttered in Vastu. Avoid toilets, staircases, kitchens and heavy storage here.</P>}
          <H3>Placed here</H3>
          {here.length ? <ul className="space-y-1">{here.map((r) => <li key={r.id} className="flex items-center gap-2 text-[12.5px]"><Tone tone={T(rate(r, sel))}>{LBL[rate(r, sel)]}</Tone>{r.label}</li>)}</ul> : <P>No rooms placed in this zone yet — use Room Checker.</P>}
        </Pane>
        <Pane title="Rooms for this zone" bodyClass="p-3 grid gap-2 sm:grid-cols-2">
          <div><H3 className="text-[#1E8A4C]">Ideal</H3><P>{suited.map((r) => r.label).join(", ") || "—"}</P></div>
          <div><H3 className="text-[#B3261E]">Avoid</H3><P>{avoid.map((r) => r.label).join(", ") || "—"}</P></div>
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Rooms ───────── */

function RoomsTab({ place, setPlace, score }: { place: Placement; setPlace: (p: Placement) => void; score: number | null }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <Pane title="Where is each room?" bodyClass="p-0">
        <div className="divide-y divide-[var(--st-line)]/50">
          {ROOMS.map((r) => {
            const z = place[r.id] ?? "";
            const t = z ? rate(r, z) : null;
            return (
              <div key={r.id} className="px-2.5 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-[10rem] flex-1 text-[13px] font-semibold">{r.label}</span>
                  <select aria-label={`Zone of ${r.label}`} value={z} onChange={(e) => setPlace({ ...place, [r.id]: e.target.value })} className={cn(FIELD, "w-auto py-1")}>
                    <option value="">Not in this home / unknown</option>
                    {ZONE_OPTS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                  </select>
                  {t && <Tone tone={T(t)}>{LBL[t]}</Tone>}
                  {t && t !== "good" && <button onClick={() => setOpen(open === r.id ? null : r.id)} className="text-[12px] font-semibold text-[var(--st-accent)] underline-offset-2 hover:underline">{open === r.id ? "Hide fixes" : "Fixes"}</button>}
                </div>
                {t && t !== "good" && open === r.id && (
                  <div className="mt-1.5 space-y-1 rounded bg-[var(--st-head)]/50 p-2 text-[12px]">
                    <p><b>Free:</b> {r.free}</p>
                    <p><b>Low cost:</b> {r.low}</p>
                    <p className="opacity-75">Ideal zones: {r.good.join(", ")}.</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane title="Summary" bodyClass="p-3 space-y-2">
          {score == null ? <P>Choose the zone for each room to see a rating. Find zones by standing at the centre of the home with a compass.</P> : <>
            <NumTile label="Home score" value={`${score}%`} sub="Ideal = 2, acceptable = 1, avoid = 0" tone={score >= 70 ? "good" : score >= 45 ? "mixed" : "bad"} />
            <P>{score >= 70 ? "Most rooms sit in supportive zones." : score >= 45 ? "A mix — the fixes below are mostly free." : "Several rooms are in challenging zones; start with the free fixes."}</P>
          </>}
          <MethodNote>Ratings follow commonly taught 16-zone Vastu guidance. Schools differ — and many issues are balanced by how a room is used, not by rebuilding.</MethodNote>
        </Pane>
        <Pane title="Your plan" bodyClass="p-2"><ZoneWheel place={place} rot={0} /></Pane>
      </div>
    </div>
  );
}

/* ───────── Kua ───────── */

function KuaTab() {
  const [people, setPeople] = useLocalState<{ name: string; date: string; sex: "male" | "female" }[]>("ap.vastu.kua.v1", []);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [sex, setSex] = useState<"male" | "female">("female");
  const [sel, setSel] = useState(0);
  const add = () => { if (!date) return; setPeople([...people, { name: name || `Person ${people.length + 1}`, date, sex }]); setSel(people.length); setName(""); setDate(""); };
  const cur = people[sel] ?? people[0];
  const k = cur ? kuaNumber(cur.date, cur.sex) : null;
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
      <div className="grid content-start gap-2.5">
        <Pane title="Household members" bodyClass="p-2.5 space-y-2">
          <SavedChartSelect id="kua-saved" onPick={(b) => { setName(b.name); setDate(b.date); }} className="text-[12px]" selectClass={FIELD} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Name"><input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Date of birth"><input type="date" className={FIELD} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          </div>
          <Field label="Kua formula"><select className={FIELD} value={sex} onChange={(e) => setSex(e.target.value as "male" | "female")}><option value="female">Female formula</option><option value="male">Male formula</option></select></Field>
          <button onClick={add} disabled={!date} className={BTN}>Add person</button>
          {people.length > 0 && <ul className="space-y-1">{people.map((p, i) => { const kk = kuaNumber(p.date, p.sex).kua; return (
            <li key={i} className={cn("flex items-center gap-2 rounded border px-2 py-1 text-[12.5px]", i === sel ? "border-[var(--st-accent)] bg-[var(--st-accent)]/10" : "border-[var(--st-line)]")}>
              <button onClick={() => setSel(i)} className="flex-1 text-left"><b>{p.name}</b> · Kua {kk} · {KUA_GROUP(kk)} group</button>
              <button onClick={() => { setPeople(people.filter((_, j) => j !== i)); setSel(0); }} aria-label={`Remove ${p.name}`} className="opacity-60 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
            </li>); })}</ul>}
          {people.length > 1 && <MethodNote>{new Set(people.map((p) => KUA_GROUP(kuaNumber(p.date, p.sex).kua))).size === 1 ? "Everyone is in the same group — shared good directions are easy to find." : "Mixed East and West groups: give each person their own best directions for desks and sleeping."}</MethodNote>}
        </Pane>
      </div>
      <Pane wid="directions" title={cur && k ? `${cur.name} · Kua ${k.kua} (${KUA_GROUP(k.kua)} group)` : "Directions"} bodyClass="p-0">
        {!k ? <P className="p-3">Add a household member to see their four favourable and four challenging directions.</P> : <>
          <DataTable caption="Kua directions" head={["Direction", "Name", "Meaning", "Use"]} rows={KUA_DIRS[k.kua].map((d, i) => [<b key="d">{d}</b>, <span key="n" className="flex items-center gap-1.5"><Tone tone={KUA_LABELS[i].tone === "good" ? "good" : "bad"}>{i < 4 ? "Good" : "Avoid"}</Tone>{KUA_LABELS[i].name}</span>, KUA_LABELS[i].meaning, <span key="u" className="whitespace-normal">{KUA_LABELS[i].use}</span>])} />
          <MethodNote className="m-2">Eight Mansions method. The solar year starts at Lichun (about 4 February), so early-year birthdays count as the previous year (here {k.solarYear}). Kua 5 becomes 2 (male) or 8 (female).</MethodNote>
        </>}
      </Pane>
    </div>
  );
}

/* ───────── Flying stars ───────── */

function StarsTab({ year, setYear }: { year: number; setYear: (y: number) => void }) {
  const centre = annualCentre(year);
  const stars = flyingStars(centre);
  const [sel, setSel] = useState("C");
  const s = STAR_INFO[stars[sel]];
  const NAMES: Record<string, string> = { C: "Centre", N: "North", NE: "North-east", E: "East", SE: "South-east", S: "South", SW: "South-west", W: "West", NW: "North-west" };
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Pane title={`Annual flying stars ${year} (from about 4 Feb)`} right={<div className="flex gap-1"><button className="rounded px-1.5 text-[12px] font-bold hover:bg-[var(--st-pane)]" onClick={() => setYear(year - 1)} aria-label="Previous year">‹</button><button className="rounded px-1.5 text-[12px] font-bold hover:bg-[var(--st-pane)]" onClick={() => setYear(year + 1)} aria-label="Next year">›</button></div>} bodyClass="p-3">
        <p className="mb-2 text-center text-[11px] font-bold uppercase tracking-wider opacity-60">South at top (traditional Feng Shui view)</p>
        <div className="relative mx-auto grid max-w-[380px] grid-cols-3 gap-1.5">
          {["SE", "S", "SW", "E", "C", "W", "NE", "N", "NW"].map((p) => {
            const st = STAR_INFO[stars[p]];
            return (
              <button key={p} onClick={() => setSel(p)} className={cn("flex aspect-square flex-col items-center justify-center rounded border-2 transition", sel === p ? "border-[var(--st-accent)] ring-2 ring-[var(--st-accent)]/30" : "border-[var(--st-line)]", st.tone === "good" ? "bg-[#1E8A4C]/10" : "bg-[#B3261E]/10")}>
                <span className="text-[10.5px] font-bold opacity-60">{p}</span>
                <span className="font-display text-[34px] font-semibold leading-none">{stars[p]}</span>
                <span className="text-[10px] font-semibold">{st.name.split(" ")[1]}</span>
              </button>
            );
          })}
          <BrandWatermark size={60} />
        </div>
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane wid="star" title={`${NAMES[sel]} · star ${s.name}`} bodyClass="p-3 space-y-2">
          <Tone tone={s.tone === "good" ? "good" : "bad"}>{s.tone === "good" ? "Supportive" : "Challenging"}</Tone>
          <P><b>{s.theme}.</b> {s.tip}</P>
        </Pane>
        <Pane title="All palaces" bodyClass="p-0">
          <DataTable caption="Stars by palace" head={["Palace", "Star", "Theme"]} rows={["C", "N", "NE", "E", "SE", "S", "SW", "W", "NW"].map((p) => [NAMES[p], <b key="s">{STAR_INFO[stars[p]].name}</b>, <span key="t" className="whitespace-normal">{STAR_INFO[stars[p]].theme}</span>])} highlight={(i) => ["C", "N", "NE", "E", "SE", "S", "SW", "W", "NW"][i] === sel} />
          <MethodNote className="m-2">Annual chart only: the centre star falls by one each year (2026 = 1) and flies centre → NW → W → NE → S → N → SW → E → SE. Period and monthly stars are not included yet.</MethodNote>
        </Pane>
      </div>
    </div>
  );
}

/* ───────── Bagua ───────── */

function BaguaTab() {
  const [sel, setSel] = useState("SE");
  const b = BAGUA.find((x) => x.dir === sel)!;
  return (
    <div className="grid gap-2.5 xl:grid-cols-2">
      <Pane title="Bagua over your floor plan (compass school)" bodyClass="p-3">
        <div className="relative mx-auto grid max-w-[420px] grid-cols-3 gap-1">
          {["SE", "S", "SW", "E", "C", "W", "NE", "N", "NW"].map((d) => {
            const x = BAGUA.find((q) => q.dir === d)!;
            return <button key={d} onClick={() => setSel(d)} className={cn("flex aspect-square flex-col items-center justify-center rounded border p-1 text-center transition", sel === d ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-white" : "border-[var(--st-line)] bg-[var(--st-pane)] hover:border-[var(--st-accent)]")}>
              <span className="text-[10px] font-bold opacity-70">{d}</span><span className="text-[12px] font-bold leading-tight">{x.area}</span><span className="text-[10.5px] opacity-80">{x.element}</span>
            </button>;
          })}
          <BrandWatermark size={60} />
        </div>
        <p className="mt-2 text-center text-[11px] opacity-60">South at top and north at the bottom, as on traditional Feng Shui charts. The centre is health.</p>
      </Pane>
      <Pane wid="zone-detail" title={`${b.dir} · ${b.area}`} bodyClass="p-3 space-y-2">
        <P><b>Element:</b> {b.element}. <b>Colours:</b> {b.colours}.</P>
        <P><b>Simple enhancements:</b> {b.enhance}</P>
        <MethodNote>Start by decluttering and cleaning the area — it costs nothing and is the first step in every school. Use objects you already own before buying anything.</MethodNote>
      </Pane>
    </div>
  );
}

/* ───────── Plot ───────── */

function PlotTab() {
  const [shape, setShape] = useLocalState("ap.vastu.shape.v1", "square");
  const [slope, setSlope] = useLocalState("ap.vastu.slope.v1", 6);
  const [road, setRoad] = useLocalState("ap.vastu.road.v1", "N");
  const s = PLOT_SHAPES.find((x) => x.id === shape) ?? PLOT_SHAPES[0];
  const sl = SLOPES[slope] ?? SLOPES[6];
  const rd = ROADS.find((x) => x.id === road) ?? ROADS[0];
  return (
    <div className="grid gap-2.5 xl:grid-cols-3">
      {([["Plot shape", PLOT_SHAPES.map((p) => ({ id: p.id, label: p.label })), shape, setShape, s.tone, s.text, s.fix],
        ["Slope", SLOPES.map((p, i) => ({ id: String(i), label: p.dir })), String(slope), (v: string) => setSlope(Number(v)), sl.tone, sl.text, null],
        ["Roads", ROADS.map((p) => ({ id: p.id, label: p.label })), road, setRoad, rd.tone, rd.text, null]] as const).map(([title, opts, val, set, tone, text, fix]) => (
        <Pane key={title} title={title} bodyClass="p-2.5 space-y-2">
          <div className="grid gap-1">{opts.map((o) => <button key={o.id} onClick={() => (set as (v: string) => void)(o.id)} className={cn(BTN_GHOST, "justify-start py-1 text-left", val === o.id && "border-[var(--st-accent)] bg-[var(--st-accent)]/10")}>{o.label}</button>)}</div>
          <div className="rounded border border-[var(--st-line)] p-2"><Tone tone={T(tone)}>{LBL[tone]}</Tone><P className="mt-1">{text}</P>{fix && <P className="mt-1"><b>Correction:</b> {fix}</P>}</div>
        </Pane>
      ))}
    </div>
  );
}

/* ───────── Compass ───────── */

function CompassTab() {
  const [heading, setHeading] = useState<number | null>(null);
  const [manual, setManual] = useState(0);
  const [status, setStatus] = useState<"idle" | "live" | "denied" | "none">("idle");
  useEffect(() => {
    if (status !== "live") return;
    const on = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      if (typeof e.webkitCompassHeading === "number") setHeading(e.webkitCompassHeading);
      else if (e.absolute && e.alpha != null) setHeading((360 - e.alpha) % 360);
    };
    window.addEventListener("deviceorientationabsolute", on as EventListener);
    window.addEventListener("deviceorientation", on as EventListener);
    return () => { window.removeEventListener("deviceorientationabsolute", on as EventListener); window.removeEventListener("deviceorientation", on as EventListener); };
  }, [status]);
  const start = async () => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) { setStatus("none"); return; }
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    try {
      if (D.requestPermission) { const r = await D.requestPermission(); if (r !== "granted") { setStatus("denied"); return; } }
      setStatus("live");
      window.setTimeout(() => setHeading((h) => { if (h == null) setStatus("none"); return h; }), 2500);
    } catch { setStatus("denied"); }
  };
  const deg = heading ?? manual;
  const z = zoneAt(deg);
  return (
    <div className="grid gap-2.5 xl:grid-cols-2">
      <Pane title="Direction finder" bodyClass="p-3">
        <ZoneWheel rot={0} marker={deg} sel={z.id} />
        <p className="mt-1 text-center font-display text-3xl font-semibold tabular-nums">{Math.round(deg)}° <span className="text-[var(--st-accent)]">{z.id}</span></p>
      </Pane>
      <Pane title="Measure" bodyClass="p-3 space-y-2.5">
        <button onClick={start} className={BTN}><Navigation className="h-4 w-4" /> Use this phone's compass</button>
        {status === "live" && heading != null && <P>Live heading from your device. Point the top of the phone towards the wall or door you are measuring.</P>}
        {status === "denied" && <P>Compass permission was declined. You can enter a reading from any compass below.</P>}
        {status === "none" && <P>No compass sensor was found (common on laptops). Enter the reading from a phone or magnetic compass below.</P>}
        <label className="block text-[12px] font-semibold">Manual reading <input type="range" min={0} max={359} value={manual} onChange={(e) => { setHeading(null); setStatus("idle"); setManual(Number(e.target.value)); }} className="mt-1 w-full accent-[var(--st-accent)]" /></label>
        <P><b>{z.name}:</b> {z.theme}. Suits {z.suits.toLowerCase()}.</P>
        <MethodNote>Stand at the centre of the home, away from metal and electronics. Phone compasses show magnetic north, which can differ from true north by a few degrees.</MethodNote>
      </Pane>
    </div>
  );
}

/* ───────── Remedy plan ───────── */

function PlanTab({ place, year }: { place: Placement; year: number }) {
  const issues = ROOMS.filter((r) => place[r.id] && rate(r, place[r.id]) !== "good");
  const stars = flyingStars(annualCentre(year));
  const hard = Object.entries(stars).filter(([, n]) => STAR_INFO[n].tone === "bad");
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <Pane title={`Room fixes (${issues.length})`} bodyClass="p-2.5 space-y-2">
        {issues.length === 0 ? <P>No issues — either every placed room is ideal or no rooms are placed yet. Use Room Checker to add them.</P> : issues.map((r, i) => (
          <div key={r.id} className="rounded border border-[var(--st-line)] p-2.5">
            <div className="flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--st-accent)] text-[12px] font-bold text-white">{i + 1}</span><H3 className="flex-1">{r.label} in {place[r.id]}</H3><Tone tone={T(rate(r, place[r.id]))}>{LBL[rate(r, place[r.id])]}</Tone></div>
            <ol className="mt-1.5 list-decimal space-y-0.5 pl-9 text-[12.5px]">
              <li><b>Free:</b> {r.free}</li>
              <li><b>Free:</b> {ELEMENT_TIPS[ZONES.find((z) => z.id === place[r.id])?.element ?? "Space"] ?? "Keep the centre open and clean."}</li>
              <li><b>Low cost:</b> {r.low}</li>
              <li><b>Only if renovating anyway:</b> move it to {r.good.join(" or ")}.</li>
            </ol>
          </div>
        ))}
      </Pane>
      <Pane title={`This year's sensitive areas (${year})`} bodyClass="p-2.5 space-y-1.5">
        {hard.map(([p, n]) => <div key={p} className="rounded border border-[var(--st-line)] p-2 text-[12.5px]"><b>{p === "C" ? "Centre" : p} · {STAR_INFO[n].name}:</b> {STAR_INFO[n].tip}</div>)}
        <MethodNote>Free remedies come first throughout. No purchase is ever required, and no remedy can guarantee results.</MethodNote>
      </Pane>
    </div>
  );
}
