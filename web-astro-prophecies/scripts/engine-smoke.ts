// Smoke test for the calculation engine: bun run scripts/engine-smoke.ts
import { computeChart } from "../src/lib/astro/engine";
import { formatLon, SIGNS } from "../src/lib/astro/constants";
import { vimshottari, currentDasha, ashtakavarga } from "../src/lib/astro/vedic";
import { computePanchang } from "../src/lib/astro/panchang";
import { fourPillars } from "../src/lib/astro/bazi";

// 2000-01-01 00:00 UTC, compare with published Lahiri ephemeris (astro-seek):
// Sun 16°00' Sg, Moon 13°26' Sc, Mercury ~7°15' Sg ...
const c = computeChart(new Date(Date.UTC(2000, 0, 1, 0, 0)), 28.6139, 77.209, { ayanamsa: "lahiri", houses: "placidus", node: "mean" });
console.log("ayanamsa", c.ayanamsa.toFixed(4));
for (const p of c.planets) console.log(p.id, formatLon(p.lon), p.retro ? "R" : "");
console.log("Asc", formatLon(c.ascendant), "MC", formatLon(c.mc));
console.log("cusps", c.cusps.map((x) => formatLon(x)).join(" | "));
const d = vimshottari(c); const cur = currentDasha(d.periods);
console.log("dasha balance", d.balance, cur.md?.lord, cur.ad?.lord);
console.log("SAV total", ashtakavarga(c).sav.reduce((a, b) => a + b, 0));
const pc = computePanchang(new Date(), 28.6139, 77.209, "Asia/Kolkata");
console.log(pc.tithi, pc.nakshatra.name, pc.yoga.name, pc.karana.name, pc.vara, pc.sunrise?.toISOString(), pc.rahuKalam?.start.toISOString());
const bz = fourPillars(new Date(Date.UTC(2000,0,1,6,30)), 2000, 12, 0, new Date(Date.UTC(2000,0,1)), true);
console.log(bz.pillars.map(p => p.label + ":" + p.stem + "/" + p.branch).join(" "), bz.animal, bz.solarYear);
