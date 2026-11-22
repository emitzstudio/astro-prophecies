// Nation and state charts: founding moments of political entities, from public
// record only. Dates are the legally documented ones (independence, republic,
// statehood acts). A clock time is shown only where the record itself fixes one;
// otherwise the chart is calculated for local noon and Lagna/houses are withheld.
// Facts for study only: no forecasts about any country, state, government or person.

import type { Source } from "./famous";
import { disclaim } from "@/config/disclaimer";

export interface Nation {
  slug: string;
  name: string;
  kind: "Country" | "Indian state" | "Political party";
  event: string; // what the date marks
  date: string; // YYYY-MM-DD
  time?: string;
  place: string;
  lat: number;
  lon: number;
  tz: string;
  reliability: "B" | "C";
  note: string;
  sources: Source[];
}

const wiki = (t: string): Source => ({ label: `Wikipedia: ${t.replace(/_/g, " ")}`, url: `https://en.wikipedia.org/wiki/${t}` });
const DATE_ONLY = "Only the date is fixed by the public record. Positions are calculated for local noon; Lagna and houses are withheld, and the Moon sign may be uncertain.";

type C = [slug: string, name: string, event: string, date: string, place: string, lat: number, lon: number, tz: string, article: string, time?: string, note?: string];
const countries: C[] = [
  ["india", "India", "Independence", "1947-08-15", "New Delhi, India", 28.6139, 77.209, "Asia/Kolkata", "Indian_Independence_Act_1947", "00:00", "Independence took effect at the stroke of midnight, 14 to 15 August 1947 (the Indian Independence Act 1947 and the Constituent Assembly's midnight session). The exact minute is conventional."],
  ["india-republic", "India (Republic)", "Constitution came into force", "1950-01-26", "New Delhi, India", 28.6139, 77.209, "Asia/Kolkata", "Constitution_of_India"],
  ["usa", "United States", "Declaration of Independence adopted", "1776-07-04", "Philadelphia, USA", 39.9526, -75.1652, "America/New_York", "United_States_Declaration_of_Independence"],
  ["pakistan", "Pakistan", "Independence", "1947-08-14", "Karachi, Pakistan", 24.8607, 67.0011, "Asia/Karachi", "Pakistan"],
  ["bangladesh", "Bangladesh", "Declaration of Independence", "1971-03-26", "Dhaka, Bangladesh", 23.8103, 90.4125, "Asia/Dhaka", "Bangladeshi_Declaration_of_Independence"],
  ["sri-lanka", "Sri Lanka", "Independence (as Ceylon)", "1948-02-04", "Colombo, Sri Lanka", 6.9271, 79.8612, "Asia/Colombo", "Sri_Lanka"],
  ["nepal", "Nepal", "Declared a federal democratic republic", "2008-05-28", "Kathmandu, Nepal", 27.7172, 85.324, "Asia/Kathmandu", "Nepal"],
  ["singapore", "Singapore", "Independence", "1965-08-09", "Singapore", 1.3521, 103.8198, "Asia/Singapore", "Singapore"],
  ["china", "China (PRC)", "People's Republic proclaimed", "1949-10-01", "Beijing, China", 39.9042, 116.4074, "Asia/Shanghai", "People's_Republic_of_China", "15:00", "The proclamation at Tiananmen is widely reported as 3 p.m. local time; sources vary on exact minutes."],
  ["israel", "Israel", "Declaration of Independence", "1948-05-14", "Tel Aviv, Israel", 32.0853, 34.7818, "Asia/Jerusalem", "Israeli_Declaration_of_Independence", "16:00", "The declaration ceremony began at 4 p.m. local time, as recorded in the Israeli archives."],
  ["uae", "United Arab Emirates", "Federation formed", "1971-12-02", "Abu Dhabi, UAE", 24.4539, 54.3773, "Asia/Dubai", "United_Arab_Emirates"],
  ["australia", "Australia", "Federation of the colonies", "1901-01-01", "Sydney, Australia", -33.8688, 151.2093, "Australia/Sydney", "Federation_of_Australia"],
  ["canada", "Canada", "Confederation", "1867-07-01", "Ottawa, Canada", 45.4215, -75.6972, "America/Toronto", "Canadian_Confederation"],
  ["uk", "United Kingdom", "Union of Great Britain and Ireland", "1801-01-01", "London, UK", 51.5072, -0.1276, "Europe/London", "Acts_of_Union_1800"],
  ["germany", "Germany", "Reunification", "1990-10-03", "Berlin, Germany", 52.52, 13.405, "Europe/Berlin", "German_reunification"],
  ["russia", "Russia", "Soviet Union dissolved", "1991-12-25", "Moscow, Russia", 55.7558, 37.6173, "Europe/Moscow", "Dissolution_of_the_Soviet_Union"],
  ["brazil", "Brazil", "Independence", "1822-09-07", "São Paulo, Brazil", -23.5505, -46.6333, "America/Sao_Paulo", "Independence_of_Brazil"],
  ["south-africa", "South Africa", "Became a republic", "1961-05-31", "Pretoria, South Africa", -25.7479, 28.2293, "Africa/Johannesburg", "South_Africa"],
  ["ghana", "Ghana", "Independence", "1957-03-06", "Accra, Ghana", 5.6037, -0.187, "Africa/Accra", "Ghana"],
  ["nigeria", "Nigeria", "Independence", "1960-10-01", "Lagos, Nigeria", 6.5244, 3.3792, "Africa/Lagos", "Nigeria"],
  ["kenya", "Kenya", "Independence", "1963-12-12", "Nairobi, Kenya", -1.2921, 36.8219, "Africa/Nairobi", "Kenya"],
];

type S = [slug: string, name: string, event: string, date: string, place: string, lat: number, lon: number, article: string];
const states: S[] = [
  ["uttar-pradesh", "Uttar Pradesh", "Name adopted under the Constitution", "1950-01-24", "Lucknow", 26.8467, 80.9462, "Uttar_Pradesh"],
  ["rajasthan", "Rajasthan", "Greater Rajasthan formed", "1949-03-30", "Jaipur", 26.9124, 75.7873, "Rajasthan"],
  ["west-bengal", "West Bengal", "Formed at Partition", "1947-08-15", "Kolkata", 22.5726, 88.3639, "West_Bengal"],
  ["bihar", "Bihar", "Province of Bihar and Orissa created", "1912-03-22", "Patna", 25.5941, 85.1376, "Bihar"],
  ["odisha", "Odisha", "Province of Orissa created", "1936-04-01", "Bhubaneswar", 20.2961, 85.8245, "Odisha"],
  ["andhra-pradesh", "Andhra Pradesh", "States Reorganisation (Andhra State merged with Telangana)", "1956-11-01", "Hyderabad", 17.385, 78.4867, "Andhra_Pradesh"],
  ["karnataka", "Karnataka", "States Reorganisation (as Mysore State)", "1956-11-01", "Bengaluru", 12.9716, 77.5946, "Karnataka"],
  ["kerala", "Kerala", "States Reorganisation", "1956-11-01", "Thiruvananthapuram", 8.5241, 76.9366, "Kerala"],
  ["tamil-nadu", "Tamil Nadu", "States Reorganisation (as Madras State)", "1956-11-01", "Chennai", 13.0827, 80.2707, "Tamil_Nadu"],
  ["madhya-pradesh", "Madhya Pradesh", "States Reorganisation", "1956-11-01", "Bhopal", 23.2599, 77.4126, "Madhya_Pradesh"],
  ["gujarat", "Gujarat", "Bombay State split", "1960-05-01", "Gandhinagar", 23.2156, 72.6369, "Gujarat"],
  ["maharashtra", "Maharashtra", "Bombay State split", "1960-05-01", "Mumbai", 19.076, 72.8777, "Maharashtra"],
  ["nagaland", "Nagaland", "Statehood", "1963-12-01", "Kohima", 25.6751, 94.1086, "Nagaland"],
  ["punjab", "Punjab", "Reorganised on linguistic lines", "1966-11-01", "Chandigarh", 30.7333, 76.7794, "Punjab,_India"],
  ["haryana", "Haryana", "Carved out of Punjab", "1966-11-01", "Chandigarh", 30.7333, 76.7794, "Haryana"],
  ["himachal-pradesh", "Himachal Pradesh", "Full statehood", "1971-01-25", "Shimla", 31.1048, 77.1734, "Himachal_Pradesh"],
  ["meghalaya", "Meghalaya", "Full statehood", "1972-01-21", "Shillong", 25.5788, 91.8933, "Meghalaya"],
  ["manipur", "Manipur", "Full statehood", "1972-01-21", "Imphal", 24.817, 93.9368, "Manipur"],
  ["tripura", "Tripura", "Full statehood", "1972-01-21", "Agartala", 23.8315, 91.2868, "Tripura"],
  ["sikkim", "Sikkim", "Became a state of India", "1975-05-16", "Gangtok", 27.3389, 88.6065, "Sikkim"],
  ["goa", "Goa", "Statehood", "1987-05-30", "Panaji", 15.4909, 73.8278, "Goa"],
  ["mizoram", "Mizoram", "Statehood", "1987-02-20", "Aizawl", 23.7271, 92.7176, "Mizoram"],
  ["arunachal-pradesh", "Arunachal Pradesh", "Statehood", "1987-02-20", "Itanagar", 27.0844, 93.6053, "Arunachal_Pradesh"],
  ["chhattisgarh", "Chhattisgarh", "Formed from Madhya Pradesh", "2000-11-01", "Raipur", 21.2514, 81.6296, "Chhattisgarh"],
  ["uttarakhand", "Uttarakhand", "Formed from Uttar Pradesh", "2000-11-09", "Dehradun", 30.3165, 78.0322, "Uttarakhand"],
  ["jharkhand", "Jharkhand", "Formed from Bihar", "2000-11-15", "Ranchi", 23.3441, 85.3096, "Jharkhand"],
  ["telangana", "Telangana", "Formed from Andhra Pradesh", "2014-06-02", "Hyderabad", 17.385, 78.4867, "Telangana"],
];

export const NATIONS: Nation[] = [
  ...countries.map(([slug, name, event, date, place, lat, lon, tz, art, time, note]): Nation => ({
    slug, name, kind: "Country", event, date, time, place, lat, lon, tz,
    reliability: time ? "B" : "C",
    note: note ?? DATE_ONLY,
    sources: [wiki(art)],
  })),
  ...states.map(([slug, name, event, date, place, lat, lon, art]): Nation => ({
    slug, name, kind: "Indian state", event, date, place: `${place}, India`, lat, lon, tz: "Asia/Kolkata",
    reliability: "C", note: DATE_ONLY, sources: [wiki(art)],
  })),
];

export const NATIONS_DISCLAIMER =
  disclaim("Charts are for study from public-record dates only; no forecasts about any country, state, party or person. We never invent a birth time.");
export const PARTIES_DISCLAIMER =
  disclaim("Party charts are for study from public-record founding dates only; no forecasts about any party, leader, election or person. We never invent a time.");
