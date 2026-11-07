import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { decodeBirth, resolveBirthTime, type BirthInput } from "@/lib/astro/time";
import { computeChart, DEFAULT_SETTINGS, type ChartSettings } from "@/lib/astro/engine";
import { useLocalState } from "./storage";
import type { ChartStyle } from "@/components/charts/ChartView";

export function useBirthFromQuery(): BirthInput | null {
  const { search } = useLocation();
  return useMemo(() => decodeBirth(search), [search]);
}

export function useChartSettings(key = "vedic", initial: ChartSettings = DEFAULT_SETTINGS) {
  return useLocalState<ChartSettings>(`ap.settings.${key}.v1`, initial);
}

export function useChartStyle(key = "vedic", initial: ChartStyle = "north") {
  return useLocalState<ChartStyle>(`ap.style.${key}.v1`, initial);
}

export function useComputedChart(birth: BirthInput | null, settings: ChartSettings) {
  return useMemo(() => {
    if (!birth) return null;
    try {
      const resolved = resolveBirthTime(birth);
      const chart = computeChart(resolved.utc, birth.lat, birth.lon, settings, !birth.timeUnknown);
      return { resolved, chart };
    } catch (e) {
      console.error("Chart computation failed", e);
      return null;
    }
  }, [birth, settings]);
}
