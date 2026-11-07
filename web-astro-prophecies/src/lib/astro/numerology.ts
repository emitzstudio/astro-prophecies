// Pythagorean and Chaldean numerology plus the Lo Shu grid. Pure arithmetic.

export const PYTH: Record<string, number> = {};
"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((c, i) => (PYTH[c] = (i % 9) + 1));
export const CHALDEAN: Record<string, number> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1, B: 2, K: 2, R: 2, C: 3, G: 3, L: 3, S: 3, D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5, U: 6, V: 6, W: 6, O: 7, Z: 7, F: 8, P: 8,
};
export const VOWELS = new Set(["A", "E", "I", "O", "U"]);

export function reduce(n: number, keepMasters = true): number {
  while (n > 9 && !(keepMasters && (n === 11 || n === 22 || n === 33))) {
    n = String(n).split("").reduce((a, d) => a + Number(d), 0);
  }
  return n;
}

export const letters = (name: string) => name.toUpperCase().normalize("NFD").replace(/[^A-Z]/g, "").split("");

export function nameNumbers(name: string) {
  const L = letters(name);
  const sum = (arr: string[], table: Record<string, number>) => arr.reduce((a, c) => a + (table[c] || 0), 0);
  const vowels = L.filter((c) => VOWELS.has(c));
  const consonants = L.filter((c) => !VOWELS.has(c));
  return {
    expression: reduce(sum(L, PYTH)),
    soulUrge: reduce(sum(vowels, PYTH)),
    personality: reduce(sum(consonants, PYTH)),
    chaldeanCompound: sum(L, CHALDEAN),
    chaldean: reduce(sum(L, CHALDEAN), false),
  };
}

export function lifePath(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return reduce(reduce(y) + reduce(m) + reduce(d));
}

export function personalYear(date: string, year = new Date().getFullYear()): number {
  const [, m, d] = date.split("-").map(Number);
  return reduce(reduce(m) + reduce(d) + reduce(year), false);
}

export function loShu(date: string) {
  const digits = date.replace(/\D/g, "").split("").map(Number).filter((n) => n > 0);
  const counts = Array(10).fill(0);
  digits.forEach((n) => counts[n]++);
  // Traditional Lo Shu layout: 4 9 2 / 3 5 7 / 8 1 6
  const layout = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
  const planes = [
    { name: "Mental plane", nums: [4, 9, 2] }, { name: "Emotional plane", nums: [3, 5, 7] }, { name: "Practical plane", nums: [8, 1, 6] },
    { name: "Thought plane", nums: [4, 3, 8] }, { name: "Will plane", nums: [9, 5, 1] }, { name: "Action plane", nums: [2, 7, 6] },
    { name: "Golden Yoga (diagonal)", nums: [4, 5, 6] }, { name: "Silver Yoga (diagonal)", nums: [2, 5, 8] },
  ];
  return { counts, layout, complete: planes.filter((p) => p.nums.every((n) => counts[n] > 0)).map((p) => p.name), missing: [1,2,3,4,5,6,7,8,9].filter((n) => counts[n] === 0) };
}

export const NUMBER_THEMES: Record<number, { title: string; keywords: string }> = {
  1: { title: "The Initiator", keywords: "Independence, leadership, new beginnings, self-reliance" },
  2: { title: "The Peacemaker", keywords: "Cooperation, sensitivity, diplomacy, partnership" },
  3: { title: "The Communicator", keywords: "Expression, creativity, sociability, optimism" },
  4: { title: "The Builder", keywords: "Order, discipline, steady work, foundations" },
  5: { title: "The Explorer", keywords: "Freedom, change, curiosity, adaptability" },
  6: { title: "The Nurturer", keywords: "Responsibility, care, home, service" },
  7: { title: "The Seeker", keywords: "Reflection, study, inner life, analysis" },
  8: { title: "The Achiever", keywords: "Ambition, management, material mastery, endurance" },
  9: { title: "The Humanitarian", keywords: "Compassion, completion, generosity, wisdom" },
  11: { title: "Master Number 11", keywords: "Intuition, inspiration, heightened sensitivity" },
  22: { title: "Master Number 22", keywords: "Large-scale building, vision made practical" },
  33: { title: "Master Number 33", keywords: "Compassionate teaching, selfless service" },
};
