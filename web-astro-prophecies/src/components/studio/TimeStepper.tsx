import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { encodeBirth, type BirthInput } from "@/lib/astro/time";
import { BIRTH_KEYS } from "@/components/forms/EditBirthButton";
import { cn } from "@/lib/utils";

export type StepUnit = "min" | "hour" | "day" | "month" | "year";
const UNITS: { id: StepUnit; label: string; long: string }[] = [
  { id: "min", label: "Min", long: "minute" },
  { id: "hour", label: "Hour", long: "hour" },
  { id: "day", label: "Day", long: "day" },
  { id: "month", label: "Mon", long: "month" },
  { id: "year", label: "Year", long: "year" },
];

const pad = (n: number) => String(n).padStart(2, "0");
const daysIn = (y: number, m0: number) => new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();

/**
 * Moves the birth date and time on the local wall clock (the zone is applied afterwards by the
 * chart), so stepping one hour always shows the next clock hour. Month and year steps keep the
 * day, or use the last day of a shorter month.
 */
export function shiftBirth(b: BirthInput, unit: StepUnit, n: number): BirthInput {
  const [y, mo, d] = b.date.split("-").map(Number);
  const [h, mi, s] = b.time.split(":").map(Number);
  let t: Date;
  if (unit === "month" || unit === "year") {
    const total = y * 12 + (mo - 1) + (unit === "year" ? 12 * n : n);
    const ny = Math.floor(total / 12), nm = total - ny * 12;
    t = new Date(Date.UTC(2000, nm, Math.min(d, daysIn(ny, nm)), h || 0, mi || 0, s || 0));
    t.setUTCFullYear(ny);
  } else {
    const ms = unit === "min" ? 60_000 : unit === "hour" ? 3_600_000 : 86_400_000;
    t = new Date(Date.UTC(2000, mo - 1, d, h || 0, mi || 0, s || 0));
    t.setUTCFullYear(y);
    t = new Date(t.getTime() + n * ms);
  }
  const yy = t.getUTCFullYear();
  if (yy < 1000 || yy > 2200) return b;
  const date = `${String(yy).padStart(4, "0")}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
  const time = `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}${b.time.split(":").length > 2 ? `:${pad(t.getUTCSeconds())}` : ""}`;
  return { ...b, date, time };
}

const UNIT_KEY = "ap.stepper.unit";

/**
 * Compact birth-time stepper for the toolbar, after Jagannatha Hora's time buttons:
 * ◀ and ▶ move the chart back or forward by one unit (hold to repeat, Shift for ×10),
 * the middle picks the unit, and ↺ returns to the time the stepping started from.
 */
export function TimeStepper({ birth }: { birth: BirthInput | null }) {
  const nav = useNavigate();
  const loc = useLocation();
  const [unit, setUnit] = useState<StepUnit>(() => {
    try { return (localStorage.getItem(UNIT_KEY) as StepUnit) || "min"; } catch { return "min"; }
  });
  const [origin, setOrigin] = useState<{ from: BirthInput; seen: string[] } | null>(null);
  const cur = useRef<BirthInput | null>(birth);
  const loop = useRef<{ t: number; i: number }>({ t: 0, i: 0 });

  const enc = birth ? encodeBirth(birth) : "";
  // The reset button shows only while the open chart is one the stepper produced.
  const active = origin && origin.seen.includes(enc) ? origin : null;

  const write = (b: BirthInput) => {
    const { pathname, search, hash } = loc;
    const q = new URLSearchParams(search);
    BIRTH_KEYS.forEach((k) => q.delete(k));
    const next = new URLSearchParams(encodeBirth(b));
    q.forEach((v, k) => next.set(k, v));
    nav(`${pathname}?${next.toString()}${hash}`, { replace: true });
  };

  const step = (dir: 1 | -1, big: boolean) => {
    const base = cur.current;
    if (!base) return;
    const nb = shiftBirth(base, unit, dir * (big ? 10 : 1));
    cur.current = nb;
    const e = encodeBirth(nb);
    setOrigin((o) => (o && o.seen.includes(encodeBirth(base)) ? { from: o.from, seen: [...o.seen.slice(-6), e] } : { from: base, seen: [e] }));
    write(nb);
  };

  const stop = () => { window.clearTimeout(loop.current.t); window.clearInterval(loop.current.i); };
  useEffect(() => stop, []);
  const start = (dir: 1 | -1) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    cur.current = birth;
    const big = e.shiftKey;
    step(dir, big);
    stop();
    loop.current.t = window.setTimeout(() => { loop.current.i = window.setInterval(() => step(dir, big), 110); }, 420);
  };

  const u = UNITS.find((x) => x.id === unit) ?? UNITS[0];
  const btn = "grid h-[26px] w-6 shrink-0 place-items-center text-[var(--st-accent)] transition-colors hover:bg-[var(--st-head)] active:bg-[var(--st-accent)]/15 disabled:pointer-events-none disabled:opacity-40";
  const when = birth ? `${birth.date} ${birth.time}` : "";
  return (
    <div role="group" aria-label="Step the birth time" title={birth ? `Birth time ${when}. Hold to repeat, Shift for ×10` : "Open a chart to step its time"}
      className={cn("flex shrink-0 items-center overflow-hidden rounded border border-[var(--st-line)] bg-[var(--st-pane)]", !birth && "opacity-50")}>
      <button type="button" disabled={!birth} aria-label={`Back one ${u.long}`} className={btn}
        onPointerDown={start(-1)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
        onClick={(e) => { if (e.detail === 0) { cur.current = birth; step(-1, e.shiftKey); } }}>
        <ChevronLeft className="h-4 w-4" strokeWidth={2.4} aria-hidden />
      </button>
      <select value={unit} disabled={!birth} aria-label="Step unit"
        onChange={(e) => { const v = e.target.value as StepUnit; setUnit(v); try { localStorage.setItem(UNIT_KEY, v); } catch { /* private mode */ } }}
        className="h-[26px] cursor-pointer appearance-none border-x border-[var(--st-line)] bg-transparent px-1.5 text-center text-[11.5px] font-bold uppercase tracking-wide text-[var(--st-ink)] [text-align-last:center] hover:bg-[var(--st-head)] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--st-accent)]/50">
        {UNITS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
      </select>
      <button type="button" disabled={!birth} aria-label={`Forward one ${u.long}`} className={btn}
        onPointerDown={start(1)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
        onClick={(e) => { if (e.detail === 0) { cur.current = birth; step(1, e.shiftKey); } }}>
        <ChevronRight className="h-4 w-4" strokeWidth={2.4} aria-hidden />
      </button>
      {active && (
        <button type="button" aria-label={`Back to ${active.from.date} ${active.from.time}`} title={`Back to ${active.from.date} ${active.from.time}`}
          onClick={() => { stop(); setOrigin(null); cur.current = active.from; write(active.from); }}
          className="grid h-[26px] w-6 shrink-0 place-items-center border-l border-[var(--st-line)] text-[var(--st-ink)]/70 hover:bg-[var(--st-head)] hover:text-[var(--st-accent)]">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}
