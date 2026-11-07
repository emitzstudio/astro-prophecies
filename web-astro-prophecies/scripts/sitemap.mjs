// Writes public/sitemap.xml with static + data-driven URLs. Run: bun scripts/sitemap.mjs
// Locked/admin routes (puja, shop, astrologers, business, reports, consult, chat, admin) are excluded on purpose.
import { writeFileSync } from "node:fs";
import { FAMOUS } from "../src/data/famous.ts";
import { NATIONS } from "../src/data/nations.ts";
import { PARTIES } from "../src/data/parties.ts";
import { CALCULATORS } from "../src/data/calculators.ts";
import { LIBRARY } from "../src/data/library.ts";
import { YOGA_DETAILS as YOGAS } from "../src/data/yogas.ts";
const SITE = "https://astroprophecies.com";
const today = new Date().toISOString().slice(0, 10);
const stat = [
  ["/", 1], ["/software", 0.9], ...["astrology","numerology","graphology","palmistry","vastu","tarot","western","chinese","hellenistic","matching","prashna","kp","varshaphal","lalkitab","nadi"].map((s) => ["/software/" + s, 0.9]),
  ["/panchang", 0.8], ["/calculators", 0.8], ["/chakras", 0.6], ["/tarot", 0.8], ["/tarot/cards", 0.6], ["/tarot/learn", 0.6], ["/tarot/quiz", 0.5], ["/vedic", 0.7],
  ["/nations", 0.7], ["/parties", 0.6], ["/famous", 0.7], ["/remedies", 0.6], ["/library", 0.6], ["/university", 0.7], ["/university/courses", 0.6],
  ["/university/certificates", 0.5], ["/university/admissions", 0.5], ["/legal", 0.3], ["/ask", 0.5],
];
const dyn = (arr, pre, pri) => (arr ?? []).filter((x) => x.slug).map((x) => [`${pre}/${x.slug}`, pri]);
const all = [...stat, ...dyn(FAMOUS, "/famous", 0.5), ...dyn(NATIONS, "/nations", 0.5), ...dyn(PARTIES, "/parties", 0.4), ...dyn(CALCULATORS, "/calculators", 0.6),
  ...dyn(LIBRARY, "/library", 0.4), ...dyn(YOGAS, "/yogas", 0.5)];
const seen = new Set();
const rows = all.filter(([p]) => !seen.has(p) && seen.add(p));
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.map(([p, pr]) => `  <url><loc>${SITE}${p}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join("\n")}\n</urlset>\n`;
writeFileSync(new URL("../public/sitemap.xml", import.meta.url), xml);
console.log(rows.length, "urls");
