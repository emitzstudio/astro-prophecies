import { useEffect, useMemo, useState } from "react";
import { MapPin, Check, Search, Globe2, Loader2 } from "lucide-react";
import { CITIES, cityLabel, type City } from "@/data/cities";
import { searchPlaces, listCountries, listStates, listCities, fold, type CountryOption } from "@/lib/geo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function useDebounced<T>(v: T, ms = 180) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

function SearchPane({ value, pick }: { value: string; pick: (c: City) => void }) {
  const t = useT();
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [res, setRes] = useState<City[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  useEffect(() => {
    let live = true;
    if (fold(dq).replace(/[^a-z]/g, "").length < 2) { setRes(null); return; }
    setLoading(true);
    searchPlaces(dq).then((r) => { if (live) { setRes(r); setActive(0); } }).catch(() => live && setRes([])).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [dq]);
  const list = res ?? CITIES.slice(0, 30);
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-border px-3">
        <Search className="h-4 w-4 shrink-0 text-plum/50" aria-hidden />
        <input
          autoFocus value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, list.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter" && list[active]) { e.preventDefault(); pick(list[active]); }
          }}
          placeholder={t("place.searchPh")} aria-label={t("place.search")} role="combobox" aria-expanded aria-controls="place-results"
          className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-plum/45"
        />
        {loading && <Loader2 className="h-4 w-4 animate-spin text-plum/50" aria-hidden />}
      </div>
      <p className="px-3 pt-2 text-[11px] uppercase tracking-wider text-plum/50">{res ? t("place.results") : t("place.popular")}</p>
      <ul id="place-results" role="listbox" className="max-h-72 overflow-y-auto p-1">
        {list.map((c, i) => {
          const label = cityLabel(c);
          return (
            <li key={`${label}-${c.lat}-${c.lon}`} role="option" aria-selected={i === active}>
              <button type="button" onMouseEnter={() => setActive(i)} onClick={() => pick(c)}
                className={cn("flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm", i === active ? "bg-gold/15" : "")}>
                <Check className={cn("h-4 w-4 shrink-0 text-magenta", value === label ? "opacity-100" : "opacity-0")} />
                <span className="flex-1"><span className="font-semibold text-plum">{c.name}</span><span className="text-plum/65">{c.region && c.region !== c.name ? `, ${c.region}` : ""}, {c.country}</span></span>
              </button>
            </li>
          );
        })}
        {res && !res.length && !loading && <li className="px-3 py-4 text-sm text-plum/70">{t("place.none")}</li>}
      </ul>
    </div>
  );
}

function BrowsePane({ pick }: { pick: (c: City) => void }) {
  const t = useT();
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [cc, setCc] = useState("IN");
  const [states, setStates] = useState<{ code: string; name: string }[]>([]);
  const [st, setSt] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [filter, setFilter] = useState("");
  useEffect(() => { listCountries().then(setCountries).catch(() => setCountries([])); }, []);
  useEffect(() => { setSt(""); setCities([]); listStates(cc).then(setStates).catch(() => setStates([])); }, [cc]);
  useEffect(() => { setFilter(""); if (st) listCities(cc, st).then(setCities).catch(() => setCities([])); else setCities([]); }, [cc, st]);
  const shown = useMemo(() => (filter ? cities.filter((c) => fold(c.name).includes(fold(filter))) : cities), [cities, filter]);
  const sel = "field h-10 py-0 text-sm";
  return (
    <div className="space-y-2 p-3">
      <label className="block text-xs font-semibold text-plum/70">{t("place.country")}
        <select className={sel} value={cc} onChange={(e) => setCc(e.target.value)}>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
      </label>
      <label className="block text-xs font-semibold text-plum/70">{t("place.state")}
        <select className={sel} value={st} onChange={(e) => setSt(e.target.value)} disabled={!states.length}>
          <option value="">{t("place.chooseState")}</option>
          {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
      </label>
      {st && (
        <div>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("place.filterCity")} aria-label={t("place.filterCity")} className={sel} />
          <ul className="mt-1 max-h-52 overflow-y-auto rounded-md border border-border bg-white p-1">
            {shown.map((c) => (
              <li key={`${c.name}-${c.lat}`}>
                <button type="button" onClick={() => pick(c)} className="w-full rounded px-2 py-1.5 text-left text-sm text-plum hover:bg-gold/15 focus-visible:bg-gold/15">{c.name}</button>
              </li>
            ))}
            {!shown.length && <li className="px-2 py-2 text-sm text-plum/60">{cities.length ? t("place.none") : "…"}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

export function CityPicker({ value, onChange, id, className }: { value: string; onChange: (c: City) => void; id?: string; className?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"search" | "browse">("search");
  const pick = (c: City) => { onChange(c); setOpen(false); };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button id={id} type="button" role="combobox" aria-expanded={open} className={cn("field flex items-center gap-2 text-left", className)}>
          <MapPin className="h-4 w-4 shrink-0 text-plum/60" aria-hidden />
          <span className={cn("truncate", !value && "text-plum/50")}>{value || t("place.placeholder")}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[300px] p-0" align="start">
        <div className="grid grid-cols-2 border-b border-border p-1" role="tablist">
          {([["search", Search, t("place.modeSearch")], ["browse", Globe2, t("place.modeBrowse")]] as const).map(([m, I, l]) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
              className={cn("flex items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-semibold", mode === m ? "bg-plum text-cream" : "text-plum/70 hover:bg-muted")}>
              <I className="h-3.5 w-3.5" aria-hidden /> {l}
            </button>
          ))}
        </div>
        {mode === "search" ? <SearchPane value={value} pick={pick} /> : <BrowsePane pick={pick} />}
        <p className="border-t border-border px-3 py-1.5 text-[10px] text-plum/50">{t("place.attrib")} <a href="https://www.geonames.org/" target="_blank" rel="noreferrer" className="underline">GeoNames</a> (CC-BY 4.0)</p>
      </PopoverContent>
    </Popover>
  );
}
