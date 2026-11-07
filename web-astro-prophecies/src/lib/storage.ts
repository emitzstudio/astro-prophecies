import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { BirthInput } from "@/lib/astro/time";
import { useVaultList } from "@/hooks/useAccount";
import { FAMOUS } from "@/data/famous";
import { NATIONS } from "@/data/nations";

/** `famous` charts are the shared, read-only Famous Charts every signed-in member sees. */
export interface SavedChart { id: string; input: BirthInput; savedAt: string; famous?: true; nation?: true }

const FAMOUS_CHARTS: SavedChart[] = FAMOUS.map((f) => ({
  id: `famous:${f.slug}`,
  savedAt: "",
  famous: true,
  input: {
    name: f.name, date: f.born, time: f.time ?? "12:00", timeUnknown: !f.time, place: f.birthPlace,
    lat: f.lat, lon: f.lon, tz: f.tz, tzMode: f.timeStd ?? (Number(f.born.slice(0, 4)) < 1900 ? "lmt" : "zone"), offsetMinutes: f.offsetMinutes,
  },
}));

/** Founding charts of countries and states: shared, read-only, like the Famous Charts. */
const NATION_CHARTS: SavedChart[] = NATIONS.map((n) => ({
  id: `nation:${n.slug}`,
  savedAt: "",
  nation: true,
  input: {
    name: n.name, date: n.date, time: n.time ?? "12:00", timeUnknown: !n.time, place: n.place,
    lat: n.lat, lon: n.lon, tz: n.tz, tzMode: Number(n.date.slice(0, 4)) < 1900 ? "lmt" : "zone",
  },
}));

const SAVE_REASON = "Sign in with Google to save this chart. Charts you save are private to your account.";

/**
 * Saved charts. Signed in: your own private charts first, then the Famous Charts.
 * Signed out: nothing, and saving asks you to sign in.
 */
export function useSavedCharts() {
  const [own, setOwn, status] = useVaultList<SavedChart>("charts", SAVE_REASON);
  const signedIn = status === "ready";
  const charts = useMemo(() => (signedIn ? [...own, ...FAMOUS_CHARTS, ...NATION_CHARTS] : []), [own, signedIn]);
  const save = useCallback((input: BirthInput) => {
    setOwn((list) => {
      const dup = list.find((c) => c.input.date === input.date && c.input.time === input.time && c.input.name === input.name && c.input.place === input.place);
      if (dup) { toast("Already in My charts"); return list; }
      toast.success("Saved to My charts (private to your account)");
      return [{ id: crypto.randomUUID(), input, savedAt: new Date().toISOString() }, ...list].slice(0, 500);
    });
  }, [setOwn]);
  const remove = useCallback((id: string) => { if (!id.startsWith("famous:") && !id.startsWith("nation:")) setOwn((l) => l.filter((c) => c.id !== id)); }, [setOwn]);
  const clear = useCallback(() => setOwn(() => []), [setOwn]);
  return { charts, own, famous: signedIn ? FAMOUS_CHARTS : [], nations: signedIn ? NATION_CHARTS : [], signedIn, status, save, remove, clear };
}

export function useLocalState<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full or disabled */ }
  }, [key, v]);
  return [v, setV] as const;
}
