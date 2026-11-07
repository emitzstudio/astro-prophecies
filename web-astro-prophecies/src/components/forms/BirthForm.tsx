import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, User, ChevronDown, FolderOpen } from "lucide-react";
import { useSavedCharts } from "@/lib/storage";
import { CityPicker } from "./CityPicker";
import { DEFAULT_CITY, cityLabel } from "@/data/cities";
import type { BirthInput, TzMode } from "@/lib/astro/time";
import { resolveBirthTime } from "@/lib/astro/time";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";

export interface BirthFormProps {
  onSubmit: (b: BirthInput) => void;
  initial?: Partial<BirthInput>;
  submitLabel?: string;
  compact?: boolean;
  idPrefix?: string;
  requireConsent?: boolean;
  hideName?: boolean;
  /** Hide the "Use a saved chart" picker. */
  hideSaved?: boolean;
  /** Only list the visitor's own saved charts, not the built-in famous or country charts. */
  ownOnly?: boolean;
}

export function BirthForm({ onSubmit, initial, submitLabel, compact, idPrefix = "bf", requireConsent = true, hideName, hideSaved, ownOnly }: BirthFormProps) {
  const t = useT();
  const { charts: allCharts, own, signedIn } = useSavedCharts();
  const charts = ownOnly ? (signedIn ? own : []) : allCharts;
  const [savedId, setSavedId] = useState("");
  const [name, setName] = useState(initial?.name ?? "");
  const [date, setDate] = useState(initial?.date ?? "");
  const [time, setTime] = useState(initial?.time ?? "");
  const [timeUnknown, setTimeUnknown] = useState(initial?.timeUnknown ?? false);
  const [place, setPlace] = useState(initial?.place ?? "");
  const [lat, setLat] = useState(String(initial?.lat ?? DEFAULT_CITY.lat));
  const [lon, setLon] = useState(String(initial?.lon ?? DEFAULT_CITY.lon));
  const [tz, setTz] = useState(initial?.tz ?? DEFAULT_CITY.tz);
  const [tzMode, setTzMode] = useState<TzMode | "auto">(initial?.tzMode ?? "auto");
  const [offset, setOffset] = useState(String(initial?.offsetMinutes ?? 330));
  const [advanced, setAdvanced] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Terms are accepted once, for a new horoscope; a chart picked from the saved list is not new.
  const needConsent = requireConsent && !savedId;
  const year = Number(date.slice(0, 4));
  const effectiveMode: TzMode = tzMode === "auto" ? (year && year < 1900 ? "lmt" : "zone") : tzMode;

  const preview = useMemo(() => {
    const la = Number(lat), lo = Number(lon);
    if (!date || !Number.isFinite(la) || !Number.isFinite(lo)) return null;
    try {
      return resolveBirthTime({ name, date, time: time || "12:00", timeUnknown, place, lat: la, lon: lo, tz, tzMode: effectiveMode, offsetMinutes: Number(offset) });
    } catch {
      return null;
    }
  }, [date, time, timeUnknown, lat, lon, tz, effectiveMode, offset, name, place]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const la = Number(lat), lo = Number(lon);
    if (!date) return setError("Please enter a date of birth.");
    if (Number(date.slice(0, 4)) < 1000 || Number(date.slice(0, 4)) > 2200) return setError("Please enter a year between 1000 and 2200.");
    if (!timeUnknown && !time) return setError("Enter a birth time, or tick “I don't know my time”.");
    if (!place && !advanced) return setError("Please choose a place of birth, or enter exact coordinates.");
    if (!Number.isFinite(la) || la < -90 || la > 90 || !Number.isFinite(lo) || lo < -180 || lo > 180) return setError("Latitude must be −90 to 90 and longitude −180 to 180.");
    if (needConsent && !consent) return setError("Please confirm you have read the disclaimer to continue.");
    setError(null);
    onSubmit({
      name: name.trim(), date, time: timeUnknown ? "12:00" : time, timeUnknown,
      place: place || `${la.toFixed(3)}, ${lo.toFixed(3)}`, lat: la, lon: lo, tz, tzMode: effectiveMode,
      offsetMinutes: effectiveMode === "offset" ? Number(offset) : undefined,
    });
  };

  const id = (s: string) => `${idPrefix}-${s}`;
  const label = "mb-1.5 block text-sm font-medium text-plum";

  const pickSaved = (sid: string) => {
    setSavedId(sid);
    const s = charts.find((c) => c.id === sid)?.input;
    if (!s) return;
    setName(s.name ?? ""); setDate(s.date); setTime(s.timeUnknown ? "" : s.time); setTimeUnknown(s.timeUnknown);
    setPlace(s.place); setLat(String(s.lat)); setLon(String(s.lon)); setTz(s.tz); setTzMode(s.tzMode);
    if (s.offsetMinutes != null) setOffset(String(s.offsetMinutes));
    setError(null);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {!hideSaved && charts.length > 0 && (
        <div className="rounded-lg border border-gold/40 bg-gold/10 p-2.5">
          <label htmlFor={id("saved")} className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-plum"><FolderOpen className="h-4 w-4 text-saffron-deep" aria-hidden /> Use a saved chart</label>
          <select id={id("saved")} className="field" value={savedId} onChange={(e) => pickSaved(e.target.value)}>
            <option value="">Choose from {charts.length} saved {charts.length === 1 ? "chart" : "charts"}…</option>
            {charts.map((c) => <option key={c.id} value={c.id}>{c.input.name || "Unnamed"} · {c.input.date}{c.input.timeUnknown ? "" : ` ${c.input.time}`} · {c.input.place.split(",")[0]}</option>)}
          </select>
        </div>
      )}
      <div className={cn("grid gap-4", !compact && "sm:grid-cols-2")}>
        {!hideName && (
          <div>
            <label htmlFor={id("name")} className={label}>{t("form.name")} <span className="font-normal text-plum/55">{t("form.optional")}</span></label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/60" aria-hidden />
              <input id={id("name")} className="field pl-9" placeholder={t("form.namePh")} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} />
            </div>
          </div>
        )}
        <div>
          <label htmlFor={id("date")} className={label}>{t("form.date")}</label>
          <input id={id("date")} type="date" required className="field" value={date} min="1000-01-01" max="2200-12-31" onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor={id("time")} className={label}>{t("form.time")} <span className="font-normal text-plum/55">{t("form.hr24")}</span></label>
          <input id={id("time")} type="time" className="field disabled:opacity-50" value={timeUnknown ? "" : time} disabled={timeUnknown} onChange={(e) => setTime(e.target.value)} />
        </div>
        <div>
          <label htmlFor={id("place")} className={label}>{t("form.place")}</label>
          <CityPicker id={id("place")} value={place} onChange={(c) => { setPlace(cityLabel(c)); setLat(String(c.lat)); setLon(String(c.lon)); setTz(c.tz); }} />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-plum">
        <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--magenta))]" checked={timeUnknown} onChange={(e) => setTimeUnknown(e.target.checked)} />
        {t("form.unknownTime")}
      </label>
      {timeUnknown && <p className="rounded-lg bg-muted px-3 py-2 text-xs text-plum/80">We'll calculate for local noon, hide Lagna and houses, and show a Moon-based chart. Dashas and the Moon's nakshatra may be off near day boundaries.</p>}

      <div>
        <button type="button" onClick={() => setAdvanced((a) => !a)} aria-expanded={advanced} className="flex items-center gap-1 text-sm font-semibold text-teal-deep hover:underline">
          {t("form.advanced")} <ChevronDown className={cn("h-4 w-4 transition-transform", advanced && "rotate-180")} aria-hidden />
        </button>
        {advanced && (
          <div className="mt-3 grid gap-3 rounded-lg border border-border bg-white/40 p-3 sm:grid-cols-2">
            <div>
              <label htmlFor={id("lat")} className={label}>Latitude (° N +, S −)</label>
              <input id={id("lat")} inputMode="decimal" className="field" value={lat} onChange={(e) => setLat(e.target.value)} />
            </div>
            <div>
              <label htmlFor={id("lon")} className={label}>Longitude (° E +, W −)</label>
              <input id={id("lon")} inputMode="decimal" className="field" value={lon} onChange={(e) => setLon(e.target.value)} />
            </div>
            <div>
              <label htmlFor={id("tzmode")} className={label}>Time standard</label>
              <select id={id("tzmode")} className="field" value={tzMode} onChange={(e) => setTzMode(e.target.value as TzMode | "auto")}>
                <option value="auto">Automatic (LMT before 1900)</option>
                <option value="zone">Time zone database</option>
                <option value="lmt">Local Mean Time</option>
                <option value="offset">Manual UTC offset</option>
              </select>
            </div>
            {effectiveMode === "zone" && (
              <div>
                <label htmlFor={id("tz")} className={label}>IANA time zone</label>
                <input id={id("tz")} className="field" value={tz} onChange={(e) => setTz(e.target.value)} placeholder="Asia/Kolkata" />
              </div>
            )}
            {effectiveMode === "offset" && (
              <div>
                <label htmlFor={id("off")} className={label}>Offset in minutes (IST = 330)</label>
                <input id={id("off")} inputMode="numeric" className="field" value={offset} onChange={(e) => setOffset(e.target.value)} />
              </div>
            )}
            {preview && <p className="text-xs text-plum/75 sm:col-span-2">Resolved: {preview.offsetLabel} · {preview.modeLabel}</p>}
          </div>
        )}
      </div>

      {needConsent && (
        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-plum/85">
          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--magenta))]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{t("form.consent")} <Link to="/legal/terms" className="underline">Terms</Link> · <Link to="/legal/privacy" className="underline">Privacy</Link></span>
        </label>
      )}

      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}

      <button type="submit" className="btn-saffron w-full text-base">
        {submitLabel ?? t("form.submit")} <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    </form>
  );
}
