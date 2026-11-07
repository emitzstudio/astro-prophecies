// Prints the computed festival and puja dates so they can be checked against a published Panchang.
// Run: bun x esbuild scripts/check-puja-dates.ts --bundle --platform=node --alias:@=./src --outfile=/tmp/cpd.js && node /tmp/cpd.js
import { upcomingFestivals, nextOfEach, yearDate, tithiLine } from "../src/lib/puja";
const t = Date.now();
for (const x of upcomingFestivals()) console.log(yearDate(x.day), "·", x.f.name, "·", x.month, tithiLine(x.day));
console.log("---");
for (const u of nextOfEach().slice(0, 8)) console.log(yearDate(u.day), u.puja.name, tithiLine(u.day));
console.log("ms", Date.now() - t);
