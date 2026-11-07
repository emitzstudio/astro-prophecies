// Builds the 12 contact-sheet prompts (3x3 portraits each) for the 108 AI astrologer
// personas in src/data/astrologers.ts. Usage: node scripts/astrologer-sheets.mjs > /tmp/sheets.json
// After generation, scripts/crop-astrologers.py cuts each sheet into public/astrologers/aNNN.webp.
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../src/data/astrologers.ts", import.meta.url), "utf8");
const rows = src.split("const ROWS = `")[1].split("`;")[0].trim().split("\n");
const looks = rows.map((r) => r.split("|")[11]);
const pos = ["top-left", "top-centre", "top-right", "middle-left", "centre", "middle-right", "bottom-left", "bottom-centre", "bottom-right"];
const sheets = [];
for (let s = 0; s < looks.length / 9; s++) {
  const people = looks.slice(s * 9, s * 9 + 9).map((l, i) => `${i + 1}. (${pos[i]}) ${l}`).join("\n");
  sheets.push({
    assetName: `astrologer_sheet_${String(s + 1).padStart(2, "0")}`,
    prompt: `A precise 3x3 grid of nine separate square portrait photographs, equal cells, separated by thin plain white gutters, no text, no labels, no numbers, no watermark. Each cell is a candid head-and-shoulders documentary photograph of a different real-looking Indian person, face centred in the cell, looking warmly into the camera. Shot on a full-frame camera with an 85mm lens at f/2, soft natural window or daylight, warm neutral tones, shallow depth of field with a softly blurred real background (temple, home, ashram, study or street as fits the person). Natural skin texture with pores, wrinkles, uneven tone and stray hairs; no airbrushing, no plastic skin, no illustration, no CGI look. Dignified, trustworthy, calm expressions. Absolutely no blue clothing.\nPeople in reading order:\n${people}`,
  });
}
console.log(JSON.stringify(sheets, null, 1));
