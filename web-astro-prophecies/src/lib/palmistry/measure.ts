/** In-browser line detection: a difference-of-Gaussians "valley" map, then a search for the best fit of each template line. */
import { LINES, MOUNTS, makeTransform, resample, type P } from "./template";

export interface Prepared { w: number; h: number; valley: Float32Array; url: string }
const MAXSIDE = 680;
const N = 36;

function blur(src: Float32Array, w: number, h: number, sigma: number): Float32Array {
  const r = Math.ceil(sigma * 3);
  const k: number[] = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) { const v = Math.exp(-(i * i) / (2 * sigma * sigma)); k.push(v); sum += v; }
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let a = 0;
    for (let i = -r; i <= r; i++) a += k[i + r] * src[y * w + Math.min(w - 1, Math.max(0, x + i))];
    tmp[y * w + x] = a;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let a = 0;
    for (let i = -r; i <= r; i++) a += k[i + r] * tmp[Math.min(h - 1, Math.max(0, y + i)) * w + x];
    out[y * w + x] = a;
  }
  return out;
}

/** Draws the photo at a working size and builds the line-ness map (0..1). The photo never leaves the browser. */
export function prepare(img: HTMLImageElement): Prepared {
  const sc = Math.min(1, MAXSIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * sc), h = Math.round(img.naturalHeight * sc);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const fine = blur(gray, w, h, 1.4), wide = blur(gray, w, h, 4.5);
  const valley = new Float32Array(w * h);
  const pos: number[] = [];
  for (let i = 0; i < w * h; i++) { const v = Math.max(0, wide[i] - fine[i]); valley[i] = v; if (v > 0.5) pos.push(v); }
  pos.sort((a, b) => a - b);
  const p95 = pos.length ? pos[Math.floor(pos.length * 0.95)] : 1;
  for (let i = 0; i < w * h; i++) valley[i] = Math.min(1, valley[i] / Math.max(1, p95));
  return { w, h, valley, url: c.toDataURL("image/jpeg", 0.85) };
}

function near(pr: Prepared, x: number, y: number, r: number): number {
  let m = 0;
  const x0 = Math.max(0, Math.round(x - r)), x1 = Math.min(pr.w - 1, Math.round(x + r));
  const y0 = Math.max(0, Math.round(y - r)), y1 = Math.min(pr.h - 1, Math.round(y + r));
  for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) { const v = pr.valley[yy * pr.w + xx]; if (v > m) m = v; }
  return m;
}

export interface LineFit {
  id: string;
  pts: P[];            // photo coordinates, start to end
  s: number[];         // strength 0..1 at each sample
  depth: number;       // mean strength
  cont: number;        // share of samples above the threshold
  conf: number;        // how well the template met a visible line
  weak: { from: number; to: number }[]; // fractions along the line with faint stretches
  strong: { from: number; to: number } | null;
}
export interface MountFit { id: string; at: P; r: number; density: number }
export interface HandFit { lines: LineFit[]; mounts: MountFit[]; palmW: number; overall: number }

const THR = 0.3;

export function fitHand(pr: Prepared, anchors: P[]): HandFit {
  const tf = makeTransform(anchors);
  const palmW = Math.hypot(anchors[1].x - anchors[2].x, anchors[1].y - anchors[2].y);
  const rad = Math.max(2, palmW * 0.022);
  const offs = [-0.07, -0.035, 0, 0.035, 0.07];
  const lines: LineFit[] = LINES.map((ln) => {
    const base = resample(ln.pts, N);
    let best = { sc: -1, pts: [] as P[], s: [] as number[] };
    for (const dx of offs) for (const dy of offs) {
      const pts = base.map((q) => tf({ x: q.x + dx, y: q.y + dy }));
      const s = pts.map((q) => near(pr, q.x, q.y, rad));
      const sc = s.reduce((a, b) => a + b, 0) / N - 0.15 * (Math.abs(dx) + Math.abs(dy));
      if (sc > best.sc) best = { sc, pts, s };
    }
    const s = best.s;
    const depth = s.reduce((a, b) => a + b, 0) / N;
    const cont = s.filter((v) => v >= THR).length / N;
    const weak: { from: number; to: number }[] = [];
    let st = -1;
    for (let k = 0; k <= N; k++) {
      const low = k < N && s[k] < THR;
      if (low && st < 0) st = k;
      if (!low && st >= 0) { if (k - st >= 3) weak.push({ from: st / (N - 1), to: (k - 1) / (N - 1) }); st = -1; }
    }
    let strong: { from: number; to: number } | null = null, bs = 0;
    for (let k = 0; k + 6 <= N; k++) { const a = s.slice(k, k + 6).reduce((x, y) => x + y, 0); if (a > bs) { bs = a; strong = { from: k / (N - 1), to: (k + 5) / (N - 1) }; } }
    if (bs / 6 < THR) strong = null;
    return { id: ln.id, pts: best.pts, s, depth, cont, conf: depth, weak, strong };
  });
  const mounts: MountFit[] = MOUNTS.map((m) => {
    const at = tf(m.at), r = palmW * 0.12;
    let hit = 0, tot = 0;
    for (let y = Math.max(0, Math.round(at.y - r)); y <= Math.min(pr.h - 1, Math.round(at.y + r)); y++)
      for (let x = Math.max(0, Math.round(at.x - r)); x <= Math.min(pr.w - 1, Math.round(at.x + r)); x++) {
        if (Math.hypot(x - at.x, y - at.y) > r) continue;
        tot++; if (pr.valley[y * pr.w + x] > 0.4) hit++;
      }
    return { id: m.id, at, r, density: tot ? hit / tot : 0 };
  });
  const overall = lines.reduce((a, l) => a + l.conf, 0) / lines.length;
  return { lines, mounts, palmW, overall };
}
