import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { RotateCcw, Save, MapPin } from "lucide-react";
import { AYANAMSA_LABELS, AYANAMSA_NOTES, ayanamsaValue, HOUSE_LABELS, DEFAULT_SETTINGS, type Ayanamsa, type HouseSystem, type ChartData } from "@/lib/astro/engine";
import { CHART_STYLES, type ChartStyle } from "@/components/charts/ChartView";
import { zoneOffsetMinutes, formatOffset, type BirthInput } from "@/lib/astro/time";
import { loadMeta, searchPlaces } from "@/lib/geo";
import type { City } from "@/data/cities";
import { Pane, StatusBadge } from "./ui";
import { DEFAULT_PREFS, THEMES, THEME_ORDER, SANSKRIT_SHORT, CHART_LINES, resetKundliLayout, type StudioPrefs, type PrintPart, type ChartLine } from "./prefs";
import { cn } from "@/lib/utils";

type Setter = <K extends keyof StudioPrefs>(k: K, v: StudioPrefs[K]) => void;
interface Props { prefs: StudioPrefs; set: Setter; replace: (p: StudioPrefs) => void; section: string; onSection: (s: string) => void; c: ChartData | null; birth: BirthInput | null }

export const CALC_ITEMS: [string, string][] = [
  ["calc-siddhanta", "Siddhanta"], ["calc-ayanamsa", "Ayanamsa"], ["calc-planets", "Planet calculation options"], ["calc-houses", "House (bhava) system"],
  ["calc-upagraha", "Upagraha calculation options"], ["calc-varga", "Divisional chart calculation options"], ["calc-karaka", "Chara karaka scheme"],
  ["calc-sunrise", "Sunrise, sunset & special lagnas"], ["calc-hora", "Hora, kaala & weekday"], ["calc-av", "Ashtakavarga"], ["calc-dasha", "Dasha options"],
  ["calc-lunar", "Lunar calendar options"], ["calc-location", "Atlas, time zones & default location"], ["calc-planned", "More options (planned)"],
];
export const DISPLAY_ITEMS: [string, string][] = [
  ["disp-style", "Chart style"], ["disp-labels", "Planet labels"], ["disp-colours", "Colour scheme"], ["disp-text", "Text size"],
  ["disp-window", "Window sizes"], ["disp-dates", "Date format"], ["disp-print", "Pages to include in printouts"], ["disp-astrologer", "Astrologer's details for printouts"],
];

function Radio<T extends string | number>({ name, value, options, onChange }: { name: string; value: T; options: { v: T; label: ReactNode; note?: string; disabled?: boolean }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={name} className="grid gap-1">
      {options.map((o) => (
        <label key={String(o.v)} className={cn("flex cursor-pointer items-start gap-2.5 rounded px-2 py-1.5 text-[13px] text-[var(--st-ink)] transition-colors hover:bg-[var(--st-head)]", value === o.v && "bg-[var(--st-accent)]/[0.08]", o.disabled && "cursor-not-allowed opacity-55 hover:bg-transparent")}>
          <input type="radio" name={name} checked={value === o.v} disabled={o.disabled} onChange={() => onChange(o.v)} className="mt-[3px] accent-[var(--st-accent)]" />
          <span><span className="font-semibold">{o.label}</span>{o.note && <span className="block text-[11.5px] opacity-65">{o.note}</span>}</span>
        </label>
      ))}
    </div>
  );
}

function Check({ label, checked, onChange, note }: { label: string; checked: boolean; onChange: (v: boolean) => void; note?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded px-2 py-1.5 text-[13px] text-[var(--st-ink)] hover:bg-[var(--st-head)]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-[3px] accent-[var(--st-accent)]" />
      <span><span className="font-semibold">{label}</span>{note && <span className="block text-[11.5px] opacity-65">{note}</span>}</span>
    </label>
  );
}

function Info({ children }: { children: ReactNode }) {
  return <div className="space-y-2 text-[13px] leading-relaxed text-[var(--st-ink)]/85">{children}</div>;
}
function Method({ label, children }: { label: string; children: ReactNode }) {
  return <p className="rounded border border-[var(--st-line)] bg-[var(--st-head)]/45 px-3 py-2"><b className="text-[11px] uppercase tracking-wider opacity-70">{label}</b><br />{children}</p>;
}

/** Atlas & time-zone database: the offline GeoNames atlas plus the browser's IANA rules. */
function AtlasPanel({ birth, onDefault }: { birth: BirthInput | null; onDefault: (c: City) => void }) {
  const [stats, setStats] = useState<{ countries: number; zones: number } | null>(null);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<City[]>([]);
  useEffect(() => { loadMeta().then((m) => setStats({ countries: Object.keys(m.countries).length, zones: m.tz.length })).catch(() => setStats(null)); }, []);
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) return;
    let live = true;
    const h = window.setTimeout(() => { searchPlaces(t, 6).then((r) => live && setRes(r)).catch(() => live && setRes([])); }, 220);
    return () => { live = false; window.clearTimeout(h); };
  }, [q]);
  const birthMs = birth ? Date.parse(`${birth.date}T${birth.timeUnknown ? "12:00" : birth.time}:00Z`) : null;
  const off = (tz: string, ms: number) => { try { return formatOffset(zoneOffsetMinutes(tz, ms)); } catch { return "—"; } };
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const shown = q.trim().length < 2 ? [] : res;
  return (
    <div className="mt-3 space-y-2 border-t border-[var(--st-line)] pt-3">
      <p className="text-[11px] font-bold uppercase tracking-wider opacity-60">Atlas & time-zone database</p>
      <Method label="Atlas">GeoNames world gazetteer (CC-BY 4.0), stored with the program and searched offline{stats ? ` — ${stats.countries} countries and territories, ${stats.zones} time zones` : ""}. Every place carries latitude, longitude and its IANA zone.</Method>
      <Method label="Time-zone rules">IANA tz database built into your browser, including historical daylight-saving and war-time changes, so a 1942 Kolkata or a 1975 London birth gets the offset in force that day. Your device zone: {browserTz}. A fixed offset can be set per chart in the birth form.</Method>
      <label className="block text-[12.5px] font-semibold" htmlFor="atlas-q">Look up a place</label>
      <input id="atlas-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a city, e.g. Varanasi" className="w-full max-w-md rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-2.5 py-1.5 text-[13px] outline-none focus:border-[var(--st-ink)]/60" />
      {shown.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[12px]">
            <thead className="text-[10.5px] uppercase tracking-wider opacity-60"><tr><th className="py-1 pr-2">Place</th><th className="pr-2">Lat / Lon</th><th className="pr-2">Zone</th><th className="pr-2">Now</th>{birthMs && <th className="pr-2">On birth date</th>}<th /></tr></thead>
            <tbody>
              {shown.map((x) => (
                <tr key={`${x.name}-${x.lat}-${x.lon}`} className="border-t border-[var(--st-line)]">
                  <td className="py-1 pr-2"><b>{x.name}</b> <span className="opacity-60">{[x.region, x.country].filter(Boolean).join(", ")}</span></td>
                  <td className="pr-2 font-mono">{x.lat.toFixed(2)}, {x.lon.toFixed(2)}</td>
                  <td className="pr-2">{x.tz}</td>
                  <td className="pr-2 font-mono">{off(x.tz, Date.now())}</td>
                  {birthMs && <td className="pr-2 font-mono">{off(x.tz, birthMs)}</td>}
                  <td><button onClick={() => onDefault(x)} className="whitespace-nowrap text-[11.5px] font-semibold text-[var(--st-accent)] hover:underline">Set as default</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Section({ id, p, set, c, birth }: { id: string; p: Props["prefs"] } & Omit<Props, "section" | "onSection" | "replace" | "prefs">) {
  const s = p.settings;
  switch (id) {
    case "calc-siddhanta": return (
      <Radio name="Siddhanta" value="drik" onChange={() => undefined} options={[
        { v: "drik", label: "Drik (modern ephemeris)", note: "Positions from an open-source astronomical ephemeris, accurate to about an arc-minute." },
        { v: "surya", label: "Surya Siddhanta", note: "Planned. Not available yet.", disabled: true },
      ]} />
    );
    case "calc-ayanamsa": return (
      <>
        <Radio<Ayanamsa> name="Ayanamsa" value={s.ayanamsa} onChange={(v) => set("settings", { ...s, ayanamsa: v })}
          options={(Object.keys(AYANAMSA_LABELS) as Ayanamsa[]).map((a) => ({ v: a, label: <>{AYANAMSA_LABELS[a]}{c && a !== "tropical" && <span className="ml-1.5 font-mono text-[11px] font-normal opacity-60">{ayanamsaValue(c.date, a).toFixed(4)}°</span>}</>, note: AYANAMSA_NOTES[a] }))} />
        {c && <p className="mt-2 px-2 text-[12px] opacity-70">Value for the open chart: {c.ayanamsa.toFixed(4)}° (mean value beside each option; the chart adds nutation).</p>}
        <p className="mt-1 px-2 text-[11.5px] opacity-60">Each ayanamsa is its J2000 value carried forward with IAU general precession. Values match the Swiss Ephemeris to within a few arc-seconds for modern dates.</p>
      </>
    );
    case "calc-planets": return (
      <>
        <Method label="Mathematical system">Drik (observational) positions, sidereal zodiac by the chosen ayanamsa — {AYANAMSA_LABELS[s.ayanamsa]}. Chitrapaksha is available as Lahiri (standard) or True Chitrapaksha (Spica at 180°) under Ayanamsa.</Method>
        <p className="px-2 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider opacity-60">Rahu and Ketu</p>
        <Radio name="Nodes" value={s.node} onChange={(v) => set("settings", { ...s, node: v })} options={[
          { v: "mean", label: "Mean node", note: "Smooth average motion. The usual choice in Parashari software." },
          { v: "true", label: "True node", note: "Includes the Moon's wobble; can be briefly direct." },
        ]} />
        <p className="px-2 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider opacity-60">Tables</p>
        <Check label="Show Uranus, Neptune and Pluto in the planet table" checked={p.showOuter} onChange={(v) => set("showOuter", v)} note="They are never placed in the Vedic charts." />
      </>
    );
    case "calc-houses": return (
      <Radio<HouseSystem> name="House system" value={s.houses} onChange={(v) => set("settings", { ...s, houses: v })}
        options={(Object.keys(HOUSE_LABELS) as HouseSystem[]).map((h) => ({ v: h, label: HOUSE_LABELS[h], note: h === "whole" ? "Default. Each sign is one house." : h === "placidus" ? "Falls back to Porphyry at very high latitudes." : undefined }))} />
    );
    case "calc-upagraha": return (
      <Info>
        <Method label="Current method">Gulika rises at the start of Saturn's eighth part of the day (or night); Maandi at the middle of that part. Both use the ascendant at that moment.</Method>
        <p>Choices for other Gulika and Maandi definitions, and the Sun-based upagrahas (Dhuma, Vyatipata, Parivesha, Indrachapa, Upaketu), are planned.</p>
      </Info>
    );
    case "calc-varga": return (
      <Info>
        <Method label="Current method">Standard Parashari divisions for all 16 vargas (D1 to D60), including the odd/even and movable/fixed/dual rules for D3, D7, D9, D10, D12, D16, D20, D24, D27, D30, D40, D45 and D60.</Method>
        <p>Alternative methods (for example Parivritti or Somanatha) are planned.</p>
      </Info>
    );
    case "calc-karaka": return (
      <Radio<7 | 8> name="Chara karaka scheme" value={p.karaka} onChange={(v) => set("karaka", v)} options={[
        { v: 8, label: "8 karakas (Parashara)", note: "Includes Rahu, counted backwards, and adds Pitrikaraka." },
        { v: 7, label: "7 karakas (Jaimini Sutras)", note: "Sun to Saturn only." },
      ]} />
    );
    case "calc-sunrise": return (
      <Info>
        <Method label="Current method">Sunrise and sunset when the top edge of the Sun touches the horizon, with standard atmospheric refraction. Bhava, Hora and Ghati Lagna move from the Sun's position at sunrise at 1 sign per 2 hours, 1 hour and 24 minutes.</Method>
        <p>A choice of disc centre and no refraction is planned.</p>
      </Info>
    );
    case "calc-hora": return <Info><Method label="Current method">The Vedic weekday runs from sunrise to sunrise. Horas divide day and night into 12 parts each, starting with the weekday lord.</Method></Info>;
    case "calc-av": return <Info><Method label="Current method">Parashari bhinnashtakavarga for the seven planets with the Lagna as a contributor. Sarvashtakavarga is the sum of the seven (total 337); the Lagna's own bindus are not added.</Method><p>Reductions (Trikona and Ekadhipatya shodhana) are planned.</p></Info>;
    case "calc-dasha": return <Info><Method label="Current method">Vimshottari from the Moon's nakshatra, 365.25-day years, five levels down to Prana.</Method><p>Year-length choices (360-day savana, sidereal year) and the other 14 dasha systems are being added in the Dasha tab.</p></Info>;
    case "calc-lunar": return (
      <Radio name="Lunar month" value={p.lunar} onChange={(v) => set("lunar", v)} options={[
        { v: "amanta", label: "Amanta", note: "Month ends on the new Moon (South and West India)." },
        { v: "purnimanta", label: "Purnimanta", note: "Month ends on the full Moon (North India)." },
      ]} />
    );
    case "calc-location": return (
      <Info>
        <p>New charts and "Chart for now" start from this place.</p>
        <Method label="Default location">{p.defaultPlace ? `${p.defaultPlace.place} (${p.defaultPlace.lat.toFixed(2)}, ${p.defaultPlace.lon.toFixed(2)}, ${p.defaultPlace.tz})` : "Not set: your home city from the Panchang is used."}</Method>
        <div className="flex flex-wrap gap-2">
          <button disabled={!birth} onClick={() => { if (birth) { set("defaultPlace", { place: birth.place, lat: birth.lat, lon: birth.lon, tz: birth.tz }); toast.success(`Default location set to ${birth.place}`); } }}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-3 py-1.5 text-[12.5px] font-semibold hover:border-[var(--st-ink)]/50 disabled:opacity-50"><MapPin className="h-3.5 w-3.5" /> Use the open chart's place</button>
          {p.defaultPlace && <button onClick={() => set("defaultPlace", null)} className="rounded px-3 py-1.5 text-[12.5px] font-semibold text-[var(--st-accent)] hover:underline">Clear</button>}
        </div>
        <AtlasPanel birth={birth} onDefault={(x) => { set("defaultPlace", { place: `${x.name}, ${x.region ? `${x.region}, ` : ""}${x.country}`, lat: x.lat, lon: x.lon, tz: x.tz }); toast.success(`Default location set to ${x.name}`); }} />
      </Info>
    );
    case "calc-planned": return (
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {["Nodal exaltation & debilitation", "Vaiseshikamsa", "Tithi Pravesha", "Solar calendar options", "Mrityu Bhaga", "Pushkara Bhaga", "Arudha Pada exceptions", "Life cycle length"].map((n) => (
          <li key={n} className="flex items-center justify-between gap-2 rounded border border-[var(--st-line)] px-2 py-1.5 text-[12.5px]">{n}<StatusBadge>Planned</StatusBadge></li>
        ))}
      </ul>
    );
    case "disp-style": return (
      <>
        <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider opacity-60">Main chart (Rasi)</p>
        <Radio<ChartStyle> name="Main chart style" value={p.style} onChange={(v) => set("style", v)} options={CHART_STYLES.map((x) => ({ v: x.id, label: x.label }))} />
        <p className="px-2 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider opacity-60">Use of two chart styles: small and divisional charts</p>
        <Radio<ChartStyle | "same"> name="Small chart style" value={p.style2} onChange={(v) => set("style2", v)} options={[{ v: "same" as const, label: "Same as main chart" }, ...CHART_STYLES.filter((x) => x.id !== "wheel").map((x) => ({ v: x.id, label: x.label }))]} />
      </>
    );
    case "disp-labels": return (
      <>
      <Radio name="Planet labels" value={p.labels} onChange={(v) => set("labels", v)} options={[
        { v: "en", label: "English short (Su Mo Ma Me Ju Ve Sa Ra Ke)" },
        { v: "sa", label: `Sanskrit short (${["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"].map((k) => SANSKRIT_SHORT[k]).join(" ")})`, note: "Surya, Chandra, Mangal, Budha, Guru, Shukra, Shani, Rahu, Ketu" },
      ]} />
      <p className="px-2 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider opacity-60">In the charts</p>
      <Check label="Show planet degrees" checked={p.degrees} onChange={(v) => set("degrees", v)} note="Degree and minute within the sign under each planet, for example Su 29°41′." />
      </>
    );
    case "disp-colours": return (
      <>
      <div role="radiogroup" aria-label="Colour scheme" className="grid gap-2 sm:grid-cols-3">
        {THEME_ORDER.map((k) => {
          const t = THEMES[k].vars;
          return (
            <button key={k} role="radio" aria-checked={p.theme === k} onClick={() => set("theme", k)}
              className={cn("overflow-hidden rounded-md border text-left transition-shadow", p.theme === k ? "border-[var(--st-accent)] ring-2 ring-[var(--st-accent)]/40" : "border-[var(--st-line)] hover:shadow-md")}>
              <span className="block h-4" style={{ background: t["--st-title"] }} />
              <span className="block h-3" style={{ background: t["--st-menu"] }} />
              <span className="flex gap-1 p-1.5" style={{ background: t["--st-canvas"] }}>
                {[t["--st-wh"], t["--st-wb"]].map((h, i) => (
                  <span key={i} className="flex h-8 flex-1 flex-col overflow-hidden rounded-sm border" style={{ background: t["--st-pane"], borderColor: t["--st-line"] }}>
                    <span className="h-2 w-full" style={{ background: h }} />
                    <span className="m-1 h-1 w-2/3 rounded-full" style={{ background: t["--st-ink"], opacity: 0.5 }} />
                  </span>
                ))}
              </span>
              <span className="flex items-center gap-1.5 bg-[var(--st-pane)] px-2 py-1.5 text-[12px] font-semibold text-[var(--st-ink)]"><span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: t["--st-accent"] }} />{THEMES[k].label}<span className="ml-auto text-[10px] font-medium opacity-55">{THEMES[k].group}</span></span>
            </button>
          );
        })}
      </div>
      <p className="px-2 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider opacity-60">Chart lines</p>
      <Radio<ChartLine> name="Chart line colour" value={p.chartLine} onChange={(v) => set("chartLine", v)} options={CHART_LINES.map((l) => ({ v: l.id, label: l.label, note: l.id === "theme" ? `Currently ${(THEMES[p.theme] ?? THEMES.ivory).label}` : undefined }))} />
      </>
    );
    case "disp-text": return (
      <Radio name="Text size" value={p.textSize} onChange={(v) => set("textSize", v)} options={[{ v: "s", label: "Small" }, { v: "m", label: "Medium (default)" }, { v: "l", label: "Large" }]} />
    );
    case "disp-window": return (
      <>
        <Radio name="Lower window height" value={p.chartSize} onChange={(v) => set("chartSize", v)} options={[
          { v: "compact", label: "Compact", note: "Fits more on one screen." }, { v: "standard", label: "Standard (default)" }, { v: "large", label: "Large", note: "Longer tables without scrolling." },
        ]} />
        <p className="px-2 pt-2 text-[12px] opacity-70">Sets the height of the Key information, Running dasha and Mahadasha windows. You can also drag any window&apos;s bottom-right corner; sizes you drag are remembered on this device.</p>
        <div className="mt-3 flex flex-wrap gap-2 px-2">
          <button onClick={() => { set("savedChartSize", p.chartSize); toast.success("Current window sizes saved"); }} className="inline-flex items-center gap-1.5 rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-3 py-1.5 text-[12.5px] font-semibold hover:border-[var(--st-ink)]/50"><Save className="h-3.5 w-3.5" /> Save current window sizes</button>
          <button onClick={() => { set("chartSize", p.savedChartSize ?? "standard"); toast.success(p.savedChartSize ? "Saved window sizes restored" : "Default window sizes restored"); }} className="inline-flex items-center gap-1.5 rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-3 py-1.5 text-[12.5px] font-semibold hover:border-[var(--st-ink)]/50"><RotateCcw className="h-3.5 w-3.5" /> {p.savedChartSize ? "Restore saved sizes" : "Switch back to default sizes"}</button>
          <button onClick={() => { resetKundliLayout(); toast.success("Dragged pane sizes cleared"); }} className="inline-flex items-center gap-1.5 rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-3 py-1.5 text-[12.5px] font-semibold hover:border-[var(--st-ink)]/50"><RotateCcw className="h-3.5 w-3.5" /> Reset dragged pane sizes</button>
        </div>
      </>
    );
    case "disp-dates": return (
      <Radio name="Date format" value={p.dateFmt} onChange={(v) => set("dateFmt", v)} options={[{ v: "dmy", label: "27 Oct 2026" }, { v: "mdy", label: "10/27/2026" }, { v: "iso", label: "2026-10-27" }]} />
    );
    case "disp-print": {
      const parts: [PrintPart, string][] = [["d1", "Rasi chart (D1)"], ["d9", "Navamsa (D9)"], ["chalit", "D1-Chalit"], ["positions", "Positions & key information"], ["sav", "Sarvashtakavarga"], ["dasha", "Mahadashas and running periods"]];
      return (
        <>
          {parts.map(([k, l]) => <Check key={k} label={l} checked={p.print[k]} onChange={(v) => set("print", { ...p.print, [k]: v })} />)}
          <p className="px-2 pt-2 text-[11.5px] opacity-65">Used by File › Print on the Kundli tab.</p>
        </>
      );
    }
    case "disp-astrologer": {
      const a = p.astrologer;
      const f = (k: keyof typeof a, label: string, multi?: boolean) => (
        <label className="grid gap-1 text-[12px] font-semibold">
          {label}
          {multi
            ? <textarea value={a[k]} onChange={(e) => set("astrologer", { ...a, [k]: e.target.value })} rows={3} className="rounded border border-[var(--st-line)] bg-white px-2 py-1.5 text-[13px] font-normal focus:outline-none focus:ring-2 focus:ring-[var(--st-accent)]/40" />
            : <input value={a[k]} onChange={(e) => set("astrologer", { ...a, [k]: e.target.value })} className="rounded border border-[var(--st-line)] bg-white px-2 py-1.5 text-[13px] font-normal focus:outline-none focus:ring-2 focus:ring-[var(--st-accent)]/40" />}
        </label>
      );
      return (
        <div className="grid max-w-lg gap-2.5">
          {f("name", "Name")}{f("address", "Address", true)}{f("phone", "Phone")}{f("email", "Email")}
          <p className="text-[11.5px] opacity-65">Printed at the top of every printout. Kept on this device only.</p>
        </div>
      );
    }
    default: return null;
  }
}

export function SettingsTab({ prefs, set, replace, section, onSection, c, birth }: Props) {
  const all = [...CALC_ITEMS, ...DISPLAY_ITEMS];
  const cur = all.find(([id]) => id === section) ?? CALC_ITEMS[1];
  const isCalc = cur[0].startsWith("calc");
  const navBtn = ([id, label]: [string, string]) => (
    <li key={id}>
      <button onClick={() => onSection(id)} aria-current={id === cur[0] ? "true" : undefined}
        className={cn("w-full rounded px-2 py-1.5 text-left text-[12.5px] text-[var(--st-ink)] transition-colors", id === cur[0] ? "bg-[var(--st-accent)]/12 font-bold" : "hover:bg-[var(--st-head)]")}>{label}</button>
    </li>
  );
  return (
    <div className="grid gap-2.5 lg:grid-cols-[280px_minmax(0,1fr)]">
      <Pane title="Preferences" bodyClass="p-1.5">
        <nav aria-label="Preferences">
          <p className="px-2 pb-1 pt-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--st-accent)]">Related to calculations</p>
          <ul>{CALC_ITEMS.map(navBtn)}</ul>
          <p className="px-2 pb-1 pt-3 text-[10.5px] font-bold uppercase tracking-wider text-[var(--st-accent)]">Related to display</p>
          <ul>{DISPLAY_ITEMS.map(navBtn)}</ul>
        </nav>
      </Pane>
      <div className="grid content-start gap-2.5">
        <Pane wid="settings-page" title={`${isCalc ? "Calculations" : "Display"} › ${cur[1]}`} bodyClass="p-3">
          <Section id={cur[0]} p={prefs} set={set} c={c} birth={birth} />
        </Pane>
        <div className="flex flex-wrap items-center gap-2 rounded-[6px] border border-[var(--st-line)] bg-[var(--st-pane)] px-3 py-2 text-[12px] text-[var(--st-ink)]">
          <span className="opacity-70">Changes apply at once and are saved on this device.</span>
          <button onClick={() => toast.success("Preferences saved on this device")} className="ml-auto inline-flex items-center gap-1.5 rounded border border-[var(--st-line)] px-3 py-1.5 font-semibold hover:border-[var(--st-ink)]/50"><Save className="h-3.5 w-3.5" /> Save preferences</button>
          <button onClick={() => {
            if (isCalc) replace({ ...prefs, settings: DEFAULT_SETTINGS, karaka: DEFAULT_PREFS.karaka, lunar: DEFAULT_PREFS.lunar, showOuter: DEFAULT_PREFS.showOuter });
            else replace({ ...prefs, style: DEFAULT_PREFS.style, style2: DEFAULT_PREFS.style2, labels: DEFAULT_PREFS.labels, theme: DEFAULT_PREFS.theme, textSize: DEFAULT_PREFS.textSize, chartSize: DEFAULT_PREFS.chartSize, dateFmt: DEFAULT_PREFS.dateFmt, print: DEFAULT_PREFS.print });
            toast.success(`Default ${isCalc ? "calculation" : "display"} options restored`);
          }} className="inline-flex items-center gap-1.5 rounded border border-[var(--st-line)] px-3 py-1.5 font-semibold hover:border-[var(--st-ink)]/50"><RotateCcw className="h-3.5 w-3.5" /> Restore default {isCalc ? "calculation" : "display"} options</button>
        </div>
      </div>
    </div>
  );
}
