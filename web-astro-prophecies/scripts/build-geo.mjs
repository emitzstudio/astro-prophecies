// Builds the place database in public/geo/ from GeoNames (CC-BY 4.0, https://www.geonames.org/).
// Inputs (download first): cities1000.txt, admin1CodesASCII.txt, countryInfo.txt in GEO_SRC (default /tmp/geo).
// Outputs:
//   public/geo/meta.json         { tz: string[], countries: {code: [name, {admin1Code: name}]} }
//   public/geo/c/<CC>.json        [name, admin1Code, lat, lon, tzIdx, pop][] for country → state → city browsing
//   public/geo/s/<xx>.json        [name, admin1Code, CC, lat, lon, tzIdx, pop][] sharded by the first two letters for search
import fs from "node:fs";
import path from "node:path";

const SRC = process.env.GEO_SRC || "/tmp/geo";
const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../public/geo");
const SKIP = new Set(["PPLX", "PPLH", "PPLQ", "PPLW", "PPLCH"]);

const fold = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const shardKey = (s) => { const k = fold(s).replace(/[^a-z]/g, "").slice(0, 2); return k.length === 2 ? k : (k + "_").slice(0, 2) || "__"; };

const countries = {};
for (const line of fs.readFileSync(path.join(SRC, "countryInfo.txt"), "utf8").split("\n")) {
  if (!line || line.startsWith("#")) continue;
  const f = line.split("\t");
  countries[f[0]] = [f[4], {}];
}
for (const line of fs.readFileSync(path.join(SRC, "admin1CodesASCII.txt"), "utf8").split("\n")) {
  if (!line) continue;
  const [code, name] = line.split("\t");
  const [cc, a1] = code.split(".");
  if (countries[cc]) countries[cc][1][a1] = name;
}

const tz = [];
const tzIdx = new Map();
const byCountry = {};
const shards = {};
for (const line of fs.readFileSync(path.join(SRC, "cities1000.txt"), "utf8").split("\n")) {
  if (!line) continue;
  const f = line.split("\t");
  if (SKIP.has(f[7])) continue;
  const name = f[1], lat = +(+f[4]).toFixed(4), lon = +(+f[5]).toFixed(4), cc = f[8], a1 = f[10], pop = +f[14] || 0, zone = f[17];
  if (!countries[cc] || !zone) continue;
  if (!tzIdx.has(zone)) { tzIdx.set(zone, tz.length); tz.push(zone); }
  const t = tzIdx.get(zone);
  (byCountry[cc] ||= []).push([name, a1, lat, lon, t, pop]);
  const keys = new Set([shardKey(name), shardKey(f[2])]);
  for (const k of keys) (shards[k] ||= []).push([name, a1, cc, lat, lon, t, pop]);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "c"), { recursive: true });
fs.mkdirSync(path.join(OUT, "s"), { recursive: true });
const used = Object.fromEntries(Object.entries(countries).filter(([cc]) => byCountry[cc]));
fs.writeFileSync(path.join(OUT, "meta.json"), JSON.stringify({ source: "GeoNames, CC-BY 4.0", tz, countries: used }));
for (const [cc, list] of Object.entries(byCountry)) {
  list.sort((a, b) => b[5] - a[5]);
  fs.writeFileSync(path.join(OUT, "c", `${cc}.json`), JSON.stringify(list));
}
for (const [k, list] of Object.entries(shards)) {
  list.sort((a, b) => b[6] - a[6]);
  fs.writeFileSync(path.join(OUT, "s", `${k}.json`), JSON.stringify(list));
}
console.log("countries", Object.keys(used).length, "shards", Object.keys(shards).length, "tz", tz.length);
