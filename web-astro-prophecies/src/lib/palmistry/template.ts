/**
 * Canonical palm template in normalised coordinates, plus the transform that lays it over a photo.
 * x runs 0 (index-finger side) to 1 (little-finger side), y runs 0 (wrist) to 1 (finger-base line).
 * The positions are an approximate classical layout, so every reading is a template-fit estimate.
 */
export interface P { x: number; y: number }
export interface TLine { id: string; name: string; short: string; color: string; pts: P[]; timed: boolean }
export interface TMount { id: string; name: string; at: P; quality: string }

const p = (x: number, y: number): P => ({ x, y });

export const LINES: TLine[] = [
  { id: "life", name: "Life line", short: "Life", color: "#E11D48", timed: true, pts: [p(-0.1, 0.78), p(-0.2, 0.6), p(-0.22, 0.42), p(-0.12, 0.22), p(0.1, 0.05)] },
  { id: "head", name: "Head line", short: "Head", color: "#0B8A5F", timed: false, pts: [p(-0.08, 0.76), p(0.15, 0.68), p(0.45, 0.58), p(0.75, 0.5), p(1.0, 0.4)] },
  { id: "heart", name: "Heart line", short: "Heart", color: "#C026D3", timed: false, pts: [p(1.0, 0.76), p(0.8, 0.8), p(0.55, 0.82), p(0.3, 0.85), p(0.12, 0.9)] },
  { id: "fate", name: "Fate line", short: "Fate", color: "#EA580C", timed: true, pts: [p(0.45, 0.05), p(0.45, 0.3), p(0.43, 0.55), p(0.4, 0.8)] },
  { id: "sun", name: "Sun line", short: "Sun", color: "#CA8A04", timed: true, pts: [p(0.62, 0.45), p(0.63, 0.65), p(0.64, 0.85)] },
  { id: "merc", name: "Health line", short: "Health", color: "#0891B2", timed: false, pts: [p(0.8, 0.2), p(0.8, 0.45), p(0.85, 0.75)] },
];

export const MOUNTS: TMount[] = [
  { id: "jup", name: "Mount of Jupiter", at: p(0.1, 0.9), quality: "leadership, aim and self-belief" },
  { id: "sat", name: "Mount of Saturn", at: p(0.38, 0.92), quality: "patience, discipline and steadiness" },
  { id: "apo", name: "Mount of Apollo (Sun)", at: p(0.64, 0.9), quality: "creativity, charm and recognition" },
  { id: "mer", name: "Mount of Mercury", at: p(0.9, 0.88), quality: "communication, wit and business sense" },
  { id: "marsU", name: "Upper Mars", at: p(1.0, 0.62), quality: "courage and calm resilience" },
  { id: "marsL", name: "Lower Mars", at: p(-0.05, 0.72), quality: "healthy assertiveness" },
  { id: "luna", name: "Mount of Luna (Moon)", at: p(0.9, 0.25), quality: "imagination, intuition and empathy" },
  { id: "ven", name: "Mount of Venus", at: p(-0.1, 0.3), quality: "warmth, affection and vitality" },
];

/** Where the three tapped points sit in the template. */
export const ANCHORS: P[] = [p(0.45, 0), p(0.1, 0.9), p(0.9, 0.88)];
export const ANCHOR_STEPS = [
  "Tap the centre of the wrist, just below the palm (where the palm meets the arm).",
  "Tap the base of the index (pointing) finger, where it joins the palm.",
  "Tap the base of the little finger, where it joins the palm.",
];

export type Transform = (q: P) => P;

/** Affine map from the template to the photo, through the three tapped points. */
export function makeTransform(pts: P[]): Transform {
  const [w, i, l] = pts;
  const [t0, t1, t2] = ANCHORS;
  const ux = t1.x - t0.x, uy = t1.y - t0.y, vx = t2.x - t0.x, vy = t2.y - t0.y;
  const det = ux * vy - uy * vx;
  return (q) => {
    const dx = q.x - t0.x, dy = q.y - t0.y;
    const a = (dx * vy - dy * vx) / det, b = (ux * dy - uy * dx) / det;
    return { x: w.x + a * (i.x - w.x) + b * (l.x - w.x), y: w.y + a * (i.y - w.y) + b * (l.y - w.y) };
  };
}

/** Evenly spaced points along a polyline (by length). */
export function resample(poly: P[], n: number): P[] {
  const len = [0];
  for (let k = 1; k < poly.length; k++) len.push(len[k - 1] + Math.hypot(poly[k].x - poly[k - 1].x, poly[k].y - poly[k - 1].y));
  const total = len[len.length - 1];
  const out: P[] = [];
  for (let s = 0; s < n; s++) {
    const d = (total * s) / (n - 1);
    let k = 1;
    while (k < len.length - 1 && len[k] < d) k++;
    const f = (d - len[k - 1]) / Math.max(1e-9, len[k] - len[k - 1]);
    out.push({ x: poly[k - 1].x + f * (poly[k].x - poly[k - 1].x), y: poly[k - 1].y + f * (poly[k].y - poly[k - 1].y) });
  }
  return out;
}
