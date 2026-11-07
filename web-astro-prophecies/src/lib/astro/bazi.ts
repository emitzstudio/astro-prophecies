// Chinese Four Pillars (BaZi). Year and month pillars follow the solar terms
// (year begins at Lichun, Sun at 315° tropical); the day pillar uses the
// continuous sexagenary day count; the hour pillar uses local clock time.
import * as A from "astronomy-engine";
import { norm360 } from "./constants";

export const STEMS = ["Jia", "Yi", "Bing", "Ding", "Wu", "Ji", "Geng", "Xin", "Ren", "Gui"];
export const STEMS_HAN = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
export const BRANCHES = ["Zi", "Chou", "Yin", "Mao", "Chen", "Si", "Wu", "Wei", "Shen", "You", "Xu", "Hai"];
export const BRANCHES_HAN = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
export const ANIMALS = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];
export const ELEMENTS = ["Wood", "Fire", "Earth", "Metal", "Water"] as const;
export type Element = (typeof ELEMENTS)[number];
const STEM_ELEMENT: Element[] = ["Wood", "Wood", "Fire", "Fire", "Earth", "Earth", "Metal", "Metal", "Water", "Water"];
const BRANCH_ELEMENT: Element[] = ["Water", "Earth", "Wood", "Wood", "Earth", "Fire", "Fire", "Earth", "Metal", "Metal", "Earth", "Water"];

export interface Pillar { label: string; stem: number; branch: number; stemElement: Element; branchElement: Element; yin: boolean }

const mk = (label: string, stem: number, branch: number): Pillar => ({
  label, stem: ((stem % 10) + 10) % 10, branch: ((branch % 12) + 12) % 12,
  stemElement: STEM_ELEMENT[((stem % 10) + 10) % 10], branchElement: BRANCH_ELEMENT[((branch % 12) + 12) % 12], yin: (((stem % 10) + 10) % 10) % 2 === 1,
});

export function fourPillars(utc: Date, localYear: number, localHour: number, localMinute: number, localDateUtcMidnight: Date, hourKnown: boolean) {
  const sunLon = norm360(A.SunPosition(utc).elon);
  // Solar year: before Lichun (Sun < 315° in Jan/Feb) counts as previous year
  let year = localYear;
  if (utc.getUTCMonth() <= 1 && sunLon < 315 && sunLon > 270) year -= 1;
  const yStem = (year - 4) % 10;
  const yBranch = (year - 4) % 12;
  // Month index: 0 = Yin month (Sun 315°–345°)
  const mIdx = Math.floor(norm360(sunLon - 315) / 30);
  const mBranch = (2 + mIdx) % 12;
  const mStem = ((yStem % 5) * 2 + 2 + mIdx) % 10;
  // Day pillar from Julian Day Number of the local civil date (23:00 rolls to next day)
  const jdn = Math.floor(localDateUtcMidnight.getTime() / 86400000 + 2440587.5 + 0.5) + (hourKnown && localHour >= 23 ? 1 : 0);
  const dayIdx = (((jdn + 49) % 60) + 60) % 60;
  const dStem = dayIdx % 10, dBranch = dayIdx % 12;
  const pillars = [mk("Year", yStem, yBranch), mk("Month", mStem, mBranch), mk("Day", dStem, dBranch)];
  if (hourKnown) {
    const hBranch = Math.floor(((localHour * 60 + localMinute + 60) % 1440) / 120);
    const hStem = (dStem % 5) * 2 + hBranch;
    pillars.push(mk("Hour", hStem, hBranch));
  }
  const counts: Record<Element, number> = { Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0 };
  pillars.forEach((p) => { counts[p.stemElement]++; counts[p.branchElement]++; });
  return { pillars, counts, dayMaster: pillars[2], animal: ANIMALS[((yBranch % 12) + 12) % 12], solarYear: year };
}
