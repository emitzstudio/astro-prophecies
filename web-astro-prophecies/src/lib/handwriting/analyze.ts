/**
 * Handwriting page measurements. Runs only in the browser on a canvas the user chose.
 * It finds the ink, separates it into lines of writing, and measures slant, baseline, size,
 * spacing, margins and stroke weight. Nothing is uploaded.
 */

export interface HLine {
  n: number;
  /** raw picture box of the line */
  x0: number; x1: number; y0: number; y1: number;
  /** baseline in picture pixels: y = by + slope * (x - W/2) */
  by: number; slope: number;
  slopeDeg: number | null;
  wobble: number | null;
  xh: number;
  slant: number | null;
  pieces: number;
  comps: number;
}

export interface HandMetrics {
  w: number; h: number;
  lines: HLine[];
  comps: number;
  tilt: number;
  slant: number | null;
  slantSd: number | null;
  slopeDeg: number | null;
  wobble: number | null;
  xh: number;
  fill: number | null;
  sizeCv: number | null;
  pitchRel: number | null;
  pitchCv: number | null;
  marginL: number;
  marginR: number;
  marginTop: number;
  startSd: number | null;
  drift: number | null;
  wordGap: number | null;
  breaks: number | null;
  asc: number | null;
  desc: number | null;
  stroke: number;
  dark: number;
  widthRatio: number | null;
  guides: { left: number; right: number };
  quality: { level: "high" | "medium" | "low"; notes: string[] };
}

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((p, q) => p - q);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (a: number[]) => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : 0);
const sd = (a: number[]) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((p, q) => p + (q - m) ** 2, 0) / a.length);
};
const pct = (a: number[], p: number) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))];
};

function theilSen(pts: { x: number; y: number }[]): number | null {
  if (pts.length < 4) return null;
  let p = pts;
  if (p.length > 70) { const st = p.length / 70; p = Array.from({ length: 70 }, (_, i) => pts[Math.floor(i * st)]); }
  const sl: number[] = [];
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
    const dx = p[j].x - p[i].x;
    if (Math.abs(dx) > 3) sl.push((p[j].y - p[i].y) / dx);
  }
  return sl.length ? median(sl) : null;
}

function shearSlant(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  if (n < 250) return null;
  let best = -1, bestA = 0, flat = 0;
  for (let a = -45; a <= 45; a += 3) {
    const t = Math.tan((a * Math.PI) / 180);
    const hist = new Map<number, number>();
    for (let i = 0; i < n; i++) {
      const k = Math.round(xs[i] + ys[i] * t);
      hist.set(k, (hist.get(k) ?? 0) + 1);
    }
    let sc = 0;
    hist.forEach((v) => { sc += v * v; });
    if (a === 0) flat = sc;
    if (sc > best) { best = sc; bestA = a; }
  }
  if (flat > 0 && best / flat < 1.02) return 0;
  return bestA;
}

export function analyzePage(img: ImageData, opts: { ruled?: boolean } = {}): HandMetrics | null {
  const W = img.width, H = img.height, N = W * H;
  if (W < 60 || H < 60) return null;
  const d = img.data;
  const g = new Float32Array(N);
  for (let i = 0; i < N; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];

  /* local-mean threshold copes with shadows and uneven light */
  const S = W + 1;
  const I = new Float64Array(S * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) { row += g[y * W + x]; I[(y + 1) * S + x + 1] = I[y * S + x + 1] + row; }
  }
  const r = Math.max(10, Math.round(Math.min(W, H) / 24));
  const k = opts.ruled ? 0.72 : 0.8;
  const mask = new Uint8Array(N);
  let inkCount = 0;
  for (let y = 0; y < H; y++) {
    const ya = Math.max(0, y - r), yb = Math.min(H, y + r + 1);
    for (let x = 0; x < W; x++) {
      const xa = Math.max(0, x - r), xb = Math.min(W, x + r + 1);
      const area = (xb - xa) * (yb - ya);
      const m = (I[yb * S + xb] - I[ya * S + xb] - I[yb * S + xa] + I[ya * S + xa]) / area;
      if (g[y * W + x] < m * k && g[y * W + x] < 205) { mask[y * W + x] = 1; inkCount++; }
    }
  }
  if (inkCount < 150 || inkCount / N > 0.3) return null;

  /* connected pieces of ink */
  const lab = new Int32Array(N);
  interface C { id: number; area: number; x0: number; x1: number; y0: number; y1: number; sx: number; sy: number; keep: boolean }
  const all: C[] = [];
  const stack: number[] = [];
  for (let s = 0; s < N; s++) {
    if (!mask[s] || lab[s]) continue;
    const id = all.length + 1;
    const c: C = { id, area: 0, x0: W, x1: 0, y0: H, y1: 0, sx: 0, sy: 0, keep: true };
    stack.push(s); lab[s] = id;
    while (stack.length) {
      const p = stack.pop() as number;
      const x = p % W, y = (p - x) / W;
      c.area++; c.sx += x; c.sy += y;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (mask[q] && !lab[q]) { lab[q] = id; stack.push(q); }
      }
    }
    all.push(c);
  }
  const minArea = Math.max(8, Math.round(N * 8e-6));
  for (const c of all) {
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
    const edge = c.x0 <= 1 || c.y0 <= 1 || c.x1 >= W - 2 || c.y1 >= H - 2;
    if (c.area < minArea) c.keep = false;
    else if (bw / bh > 18 && bw > 0.15 * W) c.keep = false;
    else if (bh / bw > 18 && bh > 0.15 * H) c.keep = false;
    else if (edge && (bw > 0.4 * W || bh > 0.4 * H)) c.keep = false;
    else if (bh > 0.45 * H || c.area > 0.12 * N) c.keep = false;
  }
  const cs = all.filter((c) => c.keep);
  if (cs.length < 8) return null;

  const bodyArea = median(cs.map((c) => c.area));
  const body = cs.filter((c) => c.area >= bodyArea * 0.3);
  const bodyH = Math.max(6, median(body.map((c) => c.y1 - c.y0 + 1)));

  /* page tilt from the centres of the pieces */
  const cx = (c: C) => c.sx / c.area, cy = (c: C) => c.sy / c.area;
  let tilt = 0, tiltBest = -1;
  const bin = Math.max(2, Math.round(bodyH / 4));
  for (let a = -8; a <= 8; a += 0.5) {
    const t = Math.tan((a * Math.PI) / 180);
    const hist = new Map<number, number>();
    for (const c of body) { const kk = Math.round((cy(c) - cx(c) * t) / bin); hist.set(kk, (hist.get(kk) ?? 0) + c.area); }
    let sc = 0; hist.forEach((v) => { sc += v * v; });
    if (sc > tiltBest) { tiltBest = sc; tilt = a; }
  }
  const tt = Math.tan((tilt * Math.PI) / 180);

  /* group into lines by a histogram of vertical positions */
  const yp = (c: C) => cy(c) - cx(c) * tt;
  const ymin = Math.min(...cs.map(yp)), ymax = Math.max(...cs.map(yp));
  const nb = Math.max(3, Math.ceil((ymax - ymin) / bin) + 3);
  const hist = new Float64Array(nb);
  for (const c of cs) hist[Math.round((yp(c) - ymin) / bin) + 1] += c.area;
  const sm = new Float64Array(nb);
  const wts = [1, 2, 3, 2, 1];
  for (let i = 0; i < nb; i++) { let s = 0, ws = 0; for (let j = -2; j <= 2; j++) { const q = i + j; if (q >= 0 && q < nb) { s += hist[q] * wts[j + 2]; ws += wts[j + 2]; } } sm[i] = s / ws; }
  const hmax = Math.max(...sm);
  let peaks: number[] = [];
  for (let i = 1; i < nb - 1; i++) if (sm[i] >= sm[i - 1] && sm[i] > sm[i + 1] && sm[i] >= hmax * 0.15) peaks.push(i);
  const minSep = Math.max(2, Math.round((bodyH * 0.95) / bin));
  const merged: number[] = [];
  for (const p of peaks) {
    const last = merged[merged.length - 1];
    if (last != null && p - last < minSep) { if (sm[p] > sm[last]) merged[merged.length - 1] = p; } else merged.push(p);
  }
  peaks = merged;
  if (!peaks.length) return null;
  const cuts: number[] = [];
  for (let i = 0; i < peaks.length - 1; i++) {
    let v = peaks[i];
    for (let j = peaks[i]; j <= peaks[i + 1]; j++) if (sm[j] < sm[v] || v === peaks[i]) v = sm[j] <= sm[v] ? j : v;
    cuts.push(v);
  }
  const lineOfComp = new Map<number, number>();
  const groups: C[][] = peaks.map(() => []);
  for (const c of cs) {
    const bi = Math.round((yp(c) - ymin) / bin) + 1;
    let li = 0;
    while (li < cuts.length && bi > cuts[li]) li++;
    groups[li].push(c);
    lineOfComp.set(c.id, li);
  }
  const keepIdx = groups.map((gp, i) => (gp.length >= 3 ? i : -1)).filter((i) => i >= 0);
  if (!keepIdx.length) return null;
  const remap = new Map(keepIdx.map((gi, ni) => [gi, ni]));

  /* ink pixels per line (every second pixel) and edge counts */
  const px: number[][] = keepIdx.map(() => []);
  const py: number[][] = keepIdx.map(() => []);
  const keepComp = new Set(cs.map((c) => c.id));
  let kept = 0, edge = 0, darkSum = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x, id = lab[p];
    if (!id || !keepComp.has(id)) continue;
    kept++;
    darkSum += 1 - g[p] / 255;
    if (!mask[p - 1] || !mask[p + 1] || !mask[p - W] || !mask[p + W]) edge++;
    const li = remap.get(lineOfComp.get(id) as number);
    if (li != null && ((x + y) & 1) === 0) { px[li].push(x); py[li].push(y); }
  }

  const lines: HLine[] = [];
  const allPieces: number[] = [];
  const wordGaps: number[] = [];
  const ascs: number[] = [], descs: number[] = [], wr: number[] = [], rel: number[] = [];
  keepIdx.forEach((gi, li) => {
    const gp = groups[gi].sort((a, b) => a.x0 - b.x0);
    const bots = gp.map((c) => ({ x: (c.x0 + c.x1) / 2, y: c.y1 }));
    const s0 = theilSen(bots);
    const s = s0 == null ? 0 : s0;
    /* row profile after removing the line's own slope */
    const adj = py[li].map((y, i) => y - s * (px[li][i] - W / 2));
    const lo = Math.floor(Math.min(...adj)), hi = Math.ceil(Math.max(...adj));
    const prof = new Float64Array(hi - lo + 2);
    for (const a of adj) prof[Math.round(a) - lo]++;
    const ps = new Float64Array(prof.length);
    for (let i = 0; i < prof.length; i++) { let sum = 0, n = 0; for (let j = -1; j <= 1; j++) { const q = i + j; if (q >= 0 && q < prof.length) { sum += prof[q]; n++; } } ps[i] = sum / n; }
    const pk = Math.max(...ps);
    const pi = ps.indexOf(pk);
    let a = pi, b = pi;
    while (a > 0 && ps[a - 1] >= pk * 0.5) a--;
    while (b < ps.length - 1 && ps[b + 1] >= pk * 0.5) b++;
    const xTop = lo + a, xBot = lo + b;
    const xh = Math.max(4, xBot - xTop + 1);
    const resid = bots.filter((p) => { const yy = xBot + s * (p.x - W / 2); return Math.abs(p.y - yy) < 0.6 * xh; }).map((p) => (p.y - (xBot + s * (p.x - W / 2))) / xh);
    const wobble = resid.length >= 4 ? 1.4826 * median(resid.map((v) => Math.abs(v - median(resid)))) : null;
    /* ascenders and descenders */
    for (const c of gp) {
      const bl = xBot + s * ((c.x0 + c.x1) / 2 - W / 2);
      const top = c.y0 - s * ((c.x0 + c.x1) / 2 - W / 2);
      if (xTop - top > 0.5 * xh) ascs.push((xTop - top) / xh);
      if (c.y1 - bl > 0.4 * xh) descs.push((c.y1 - bl) / xh);
      const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
      if (bh > 0.5 * xh && bh < 1.5 * xh && bw < 3 * xh) { wr.push(bw / bh); rel.push(bh / xh); }
    }
    /* spacing */
    let reach = gp[0].x1;
    const gaps: number[] = [];
    for (let i = 1; i < gp.length; i++) { const gap = gp[i].x0 - reach; if (gap > 0) gaps.push(gap); reach = Math.max(reach, gp[i].x1); }
    const wg = gaps.filter((v) => v > 0.6 * xh);
    wg.forEach((v) => wordGaps.push(v / xh));
    const x0 = gp[0].x0, x1 = Math.max(...gp.map((c) => c.x1));
    const pieces = gp.length / Math.max(1, (x1 - x0) / xh);
    allPieces.push(pieces);
    const slant = shearSlant(px[li], py[li]);
    lines.push({
      n: li + 1, x0, x1, y0: Math.min(...gp.map((c) => c.y0)), y1: Math.max(...gp.map((c) => c.y1)),
      by: xBot, slope: s, slopeDeg: s0 == null ? null : (Math.atan(s0) * 180) / Math.PI,
      wobble, xh, slant, pieces, comps: gp.length,
    });
  });

  const xh = median(lines.map((l) => l.xh));
  const slantAll = (() => {
    const xs: number[] = [], ys: number[] = [];
    px.forEach((a, i) => a.forEach((x, j) => { if (j % Math.max(1, Math.floor(a.length / 6000)) === 0) { xs.push(x); ys.push(py[i][j]); } }));
    return shearSlant(xs, ys);
  })();
  const slants = lines.map((l) => l.slant).filter((v): v is number => v != null);
  const baselines = lines.map((l) => l.by);
  const pitches: number[] = [];
  for (let i = 1; i < baselines.length; i++) pitches.push(baselines[i] - baselines[i - 1]);
  const pitch = pitches.length ? median(pitches) : null;
  const starts = lines.map((l) => l.x0), ends = lines.map((l) => l.x1);
  let drift: number | null = null;
  if (lines.length >= 3) {
    const n = lines.length, mx = (n - 1) / 2, my = mean(starts);
    let nu = 0, de = 0;
    starts.forEach((v, i) => { nu += (i - mx) * (v - my); de += (i - mx) ** 2; });
    drift = de ? nu / de / W : null;
  }
  const slopes = lines.map((l) => l.slopeDeg).filter((v): v is number => v != null);
  const wobs = lines.map((l) => l.wobble).filter((v): v is number => v != null);
  const sizeCv = rel.length >= 12 ? sd(rel) / mean(rel) : null;

  const notes: string[] = [];
  let level: "high" | "medium" | "low" = "high";
  const down = (to: "medium" | "low") => { if (level === "high" || to === "low") level = to; };
  if (lines.length < 3) { notes.push(lines.length < 2 ? "Only one line was found. Several lines (a short paragraph) give a much fuller reading." : "Only two lines were found. Four or more lines read better."); down(lines.length < 2 ? "low" : "medium"); }
  if (cs.length < 40) { notes.push("Very little writing was found, so some signs are estimates."); down("medium"); }
  if (Math.abs(tilt) >= 2.5) { notes.push(`The page looks tilted by about ${Math.abs(tilt).toFixed(1)} degrees. Line direction is measured against the picture, so keep the paper straight to the camera.`); down("medium"); }
  if (inkCount / N > 0.18) { notes.push("A lot of the picture counted as ink (dark paper or heavy shadows). A plain white page works best."); down("medium"); }
  if (xh < 8) { notes.push("The writing is small in the picture. Move closer so the letters are larger."); down("medium"); }

  return {
    w: W, h: H, lines, comps: cs.length, tilt,
    slant: slantAll, slantSd: slants.length >= 2 ? sd(slants) : null,
    slopeDeg: slopes.length ? median(slopes) : null,
    wobble: wobs.length ? median(wobs) : null,
    xh,
    fill: pitch ? xh / pitch : null,
    sizeCv,
    pitchRel: pitch ? pitch / xh : null,
    pitchCv: pitches.length >= 2 ? sd(pitches) / mean(pitches) : null,
    marginL: median(starts) / W,
    marginR: (W - pct(ends, 0.75)) / W,
    marginTop: Math.min(...lines.map((l) => l.y0)) / H,
    startSd: lines.length >= 3 ? sd(starts) / W : null,
    drift,
    wordGap: wordGaps.length >= 2 ? median(wordGaps) : null,
    breaks: allPieces.length ? median(allPieces) : null,
    asc: ascs.length >= 3 ? median(ascs) : null,
    desc: descs.length >= 3 ? median(descs) : null,
    stroke: edge ? Math.min(0.6, (2 * kept) / edge / Math.max(1, xh)) : 0,
    dark: kept ? darkSum / kept : 0,
    widthRatio: wr.length >= 8 ? median(wr) : null,
    guides: { left: median(starts), right: pct(ends, 0.75) },
    quality: { level, notes },
  };
}
