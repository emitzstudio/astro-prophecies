// Place lookup over the GeoNames database in public/geo (CC-BY 4.0, built by scripts/build-geo.mjs).
import type { City } from "@/data/cities";

interface Meta { tz: string[]; countries: Record<string, [string, Record<string, string>]> }
type CountryRow = [string, string, number, number, number, number];
type ShardRow = [string, string, string, number, number, number, number];

const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { cache.delete(url); throw e; }));
  }
  return cache.get(url) as Promise<T>;
}

export const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const loadMeta = () => load<Meta>("/geo/meta.json");

export interface CountryOption { code: string; name: string }
export async function listCountries(): Promise<CountryOption[]> {
  const m = await loadMeta();
  return Object.entries(m.countries).map(([code, [name]]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name));
}

export async function listStates(cc: string): Promise<{ code: string; name: string }[]> {
  const [m, rows] = await Promise.all([loadMeta(), load<CountryRow[]>(`/geo/c/${cc}.json`)]);
  const names = m.countries[cc]?.[1] ?? {};
  const codes = new Set(rows.map((r) => r[1]));
  return [...codes].map((code) => ({ code, name: names[code] ?? (code === "00" || !code ? "Other" : code) })).sort((a, b) => a.name.localeCompare(b.name));
}

export async function listCities(cc: string, state: string): Promise<City[]> {
  const [m, rows] = await Promise.all([loadMeta(), load<CountryRow[]>(`/geo/c/${cc}.json`)]);
  const [country, admins] = m.countries[cc];
  return rows.filter((r) => r[1] === state).map((r) => ({ name: r[0], region: admins[r[1]] ?? "", country, lat: r[2], lon: r[3], tz: m.tz[r[4]] }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Search "bhiwani", "bhiwani, haryana" or "bhiwani haryana india". */
export async function searchPlaces(query: string, limit = 40): Promise<City[]> {
  const parts = query.split(",").map(fold).filter(Boolean);
  if (!parts.length) return [];
  let name = parts[0];
  let qualifiers = parts.slice(1);
  const key = name.replace(/[^a-z]/g, "").slice(0, 2);
  if (key.length < 2) return [];
  const [m, rows] = await Promise.all([loadMeta(), load<ShardRow[]>(`/geo/s/${key}.json`).catch(() => [] as ShardRow[])]);
  const label = (r: ShardRow) => {
    const [country, admins] = m.countries[r[2]] ?? ["", {}];
    return { country, region: admins[r[1]] ?? "" };
  };
  const match = (r: ShardRow, n: string, quals: string[]) => {
    if (!fold(r[0]).startsWith(n)) return false;
    if (!quals.length) return true;
    const { country, region } = label(r);
    const hay = `${fold(region)} ${fold(country)} ${r[2].toLowerCase()}`;
    return quals.every((q) => hay.includes(q));
  };
  let hits = rows.filter((r) => match(r, name, qualifiers));
  // "bhiwani haryana" without commas: try progressively shorter names
  if (!hits.length && !qualifiers.length && name.includes(" ")) {
    const words = name.split(/\s+/);
    for (let i = words.length - 1; i >= 1 && !hits.length; i--) {
      name = words.slice(0, i).join(" ");
      qualifiers = words.slice(i);
      hits = rows.filter((r) => match(r, name, qualifiers));
    }
  }
  const exact = (r: ShardRow) => (fold(r[0]) === name ? 1 : 0);
  hits.sort((a, b) => exact(b) - exact(a) || b[6] - a[6]);
  return hits.slice(0, limit).map((r) => ({ name: r[0], ...label(r), lat: r[3], lon: r[4], tz: m.tz[r[5]] }));
}
