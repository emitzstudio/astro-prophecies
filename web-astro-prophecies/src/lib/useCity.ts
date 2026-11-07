import { DEFAULT_CITY, type City } from "@/data/cities";
import { useLocalState } from "./storage";

/** The user's preferred city for daily Panchang (stored locally). */
export function useHomeCity() {
  return useLocalState<City>("ap.city.v1", DEFAULT_CITY);
}
