// Political parties: founding dates from the public record only. No party has a
// documented founding clock time, so every chart is a date-only (local noon) chart,
// rating C, with Lagna and houses withheld. Study only: no forecasts about any
// party, leader, election or person.
import type { Nation } from "./nations";

const wiki = (t: string) => ({ label: `Wikipedia: ${t.replace(/_/g, " ")}`, url: `https://en.wikipedia.org/wiki/${t}` });
const NOTE = "Only the date is fixed by the public record; no founding time is documented. Positions are calculated for local noon; Lagna and houses are withheld, and the Moon sign may be uncertain.";

type P = [slug: string, name: string, short: string, event: string, date: string, place: string, lat: number, lon: number, tz: string, article: string, extra?: string];
const list: P[] = [
  ["inc", "Indian National Congress", "INC", "First session, founding", "1885-12-28", "Mumbai, India", 18.9608, 72.812, "Asia/Kolkata", "Indian_National_Congress"],
  ["bjp", "Bharatiya Janata Party", "BJP", "Party founded", "1980-04-06", "New Delhi, India", 28.6139, 77.209, "Asia/Kolkata", "Bharatiya_Janata_Party"],
  ["cpi", "Communist Party of India", "CPI", "Party founded (Kanpur conference)", "1925-12-26", "Kanpur, India", 26.4499, 80.3319, "Asia/Kolkata", "Communist_Party_of_India", "The party's founding year is itself disputed; some sources date it to 1920 in Tashkent. This chart uses the Kanpur conference date."],
  ["cpim", "Communist Party of India (Marxist)", "CPI(M)", "Party founded", "1964-11-07", "Kolkata, India", 22.5726, 88.3639, "Asia/Kolkata", "Communist_Party_of_India_(Marxist)"],
  ["aap", "Aam Aadmi Party", "AAP", "Party founded", "2012-11-26", "New Delhi, India", 28.6139, 77.209, "Asia/Kolkata", "Aam_Aadmi_Party"],
  ["tmc", "All India Trinamool Congress", "TMC", "Party founded", "1998-01-01", "Kolkata, India", 22.5726, 88.3639, "Asia/Kolkata", "All_India_Trinamool_Congress"],
  ["shiv-sena", "Shiv Sena", "SHS", "Party founded", "1966-06-19", "Mumbai, India", 19.0178, 72.8478, "Asia/Kolkata", "Shiv_Sena"],
  ["ncp", "Nationalist Congress Party", "NCP", "Party founded", "1999-06-10", "New Delhi, India", 28.6139, 77.209, "Asia/Kolkata", "Nationalist_Congress_Party"],
  ["dmk", "Dravida Munnetra Kazhagam", "DMK", "Party founded", "1949-09-17", "Chennai, India", 13.0827, 80.2707, "Asia/Kolkata", "Dravida_Munnetra_Kazhagam"],
  ["aiadmk", "All India Anna Dravida Munnetra Kazhagam", "AIADMK", "Party founded", "1972-10-17", "Chennai, India", 13.0827, 80.2707, "Asia/Kolkata", "All_India_Anna_Dravida_Munnetra_Kazhagam"],
  ["sp", "Samajwadi Party", "SP", "Party founded", "1992-10-04", "Lucknow, India", 26.8467, 80.9462, "Asia/Kolkata", "Samajwadi_Party"],
  ["bsp", "Bahujan Samaj Party", "BSP", "Party founded", "1984-04-14", "New Delhi, India", 28.6139, 77.209, "Asia/Kolkata", "Bahujan_Samaj_Party"],
  ["tdp", "Telugu Desam Party", "TDP", "Party founded", "1982-03-29", "Hyderabad, India", 17.385, 78.4867, "Asia/Kolkata", "Telugu_Desam_Party"],
  ["rjd", "Rashtriya Janata Dal", "RJD", "Party founded", "1997-07-05", "Patna, India", 25.5941, 85.1376, "Asia/Kolkata", "Rashtriya_Janata_Dal"],
  ["labour-uk", "Labour Party (United Kingdom)", "LAB", "Founded as the Labour Representation Committee", "1900-02-27", "London, United Kingdom", 51.5072, -0.1276, "Europe/London", "Labour_Party_(UK)"],
  ["republican-us", "Republican Party (United States)", "GOP", "Party founded", "1854-03-20", "Ripon, Wisconsin, USA", 43.8422, -88.8359, "America/Chicago", "Republican_Party_(United_States)", "Sources differ: the Ripon, Wisconsin meeting is dated 20 March 1854 here; some accounts cite an earlier local meeting."],
  ["ccp", "Chinese Communist Party", "CCP", "First National Congress", "1921-07-23", "Shanghai, China", 31.2304, 121.4737, "Asia/Shanghai", "Chinese_Communist_Party"],
];

export const PARTY_SHORT: Record<string, string> = Object.fromEntries(list.map((p) => [p[0], p[2]]));
export const PARTIES: Nation[] = list.map(([slug, name, , event, date, place, lat, lon, tz, art, extra]): Nation => ({
  slug, name, kind: "Political party", event, date, place, lat, lon, tz, reliability: "C",
  note: extra ? `${extra} ${NOTE}` : NOTE, sources: [wiki(art)],
}));

const COUNTRY_OF: Record<string, string> = { "India": "India", "United Kingdom": "United Kingdom", "USA": "United States", "China": "China" };
export const PARTY_COUNTRY: Record<string, string> = Object.fromEntries(list.map((p) => [p[0], COUNTRY_OF[p[5].split(", ").pop() as string] ?? (p[5].split(", ").pop() as string)]));
export const PARTY_COUNTRIES: string[] = Array.from(new Set(Object.values(PARTY_COUNTRY))).sort((a, b) => (a === "India" ? -1 : b === "India" ? 1 : a.localeCompare(b)));
// Logos fetched into public/parties (see scripts/fetch-party-logos.py); others show an initials badge.
export const PARTY_LOGOS = new Set(["inc","bjp","cpi","cpim","aap","tmc","shiv-sena","ncp","dmk","aiadmk","sp","bsp","tdp","rjd","ccp"]);
