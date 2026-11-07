// Downloads freely licensed portraits (Wikimedia Commons, via Wikipedia's
// pageimages API with pilicense=free) for Famous Charts, with attribution data.
// Usage: node scripts/fetch-famous-photos.mjs
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const src = fs.readFileSync(path.join(root, "src/data/famous.ts"), "utf8");
const people = [...src.matchAll(/slug: "([^"]+)"[\s\S]*?wiki\("([^"]+)"\)/g)].map((m) => ({ slug: m[1], title: m[2] }));
const UA = { "User-Agent": "AstroProphecies/1.0 (educational site; attribution kept)" };
const outDir = path.join(root, "public/famous");
fs.mkdirSync(outDir, { recursive: true });
const strip = (h = "") => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const outJson = path.join(root, "src/data/famous-photos.json");
const result = fs.existsSync(outJson) ? JSON.parse(fs.readFileSync(outJson, "utf8")) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJson(url) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, { headers: UA });
    const t = await r.text();
    try { return JSON.parse(t); } catch { await sleep(4000 * (i + 1)); }
  }
  throw new Error("rate limited: " + url);
}

for (const p of people) {
  if (result[p.slug]) continue;
  const api = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail|name&pithumbsize=360&pilicense=free&redirects=1&titles=${encodeURIComponent(p.title)}`;
  const j = await getJson(api);
  const page = Object.values(j.query?.pages ?? {})[0];
  if (!page?.thumbnail || !page.pageimage) { console.log("no free image:", p.slug); continue; }
  const file = page.pageimage;
  const infoUrl = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata|url&titles=File:${encodeURIComponent(file)}`;
  const ij = await getJson(infoUrl);
  const ii = Object.values(ij.query?.pages ?? {})[0]?.imageinfo?.[0];
  const md = ii?.extmetadata ?? {};
  const license = strip(md.LicenseShortName?.value) || "Free licence";
  if (!/public domain|^pd|cc0|cc[- ]by|godl/i.test(license)) { console.log("skip licence", p.slug, license); continue; }
  const img = await fetch(page.thumbnail.source, { headers: UA });
  if (!img.ok) { console.log("download failed", p.slug); continue; }
  const ext = page.thumbnail.source.toLowerCase().includes(".png") ? "png" : "jpg";
  fs.writeFileSync(path.join(outDir, `${p.slug}.${ext}`), Buffer.from(await img.arrayBuffer()));
  result[p.slug] = {
    src: `/famous/${p.slug}.${ext}`,
    artist: strip(md.Artist?.value).slice(0, 120) || "Unknown author",
    license,
    licenseUrl: md.LicenseUrl?.value || null,
    filePage: ii?.descriptionurl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`,
  };
  console.log("ok", p.slug, license);
    fs.writeFileSync(outJson, JSON.stringify(result, null, 2) + "\n");
  await sleep(1500);
}
fs.writeFileSync(outJson, JSON.stringify(result, null, 2) + "\n");
