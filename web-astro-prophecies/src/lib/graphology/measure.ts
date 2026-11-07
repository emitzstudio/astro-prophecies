/**
 * Handwriting measurement, done entirely in the browser.
 * Takes the pixels of a signature or a line of handwriting and returns plain numbers
 * (slant, baseline, size, zones, stroke weight, spacing...). No image ever leaves the device.
 * These are heuristics, good for reflection; they are not forensic measurements.
 */

export interface Extra {
  /** The image came from the drawing pad, so ink darkness says nothing about pressure. */
  drawn?: boolean;
  /** Average pen speed in pixels per millisecond (drawing pad only). */
  speed?: number;
  strokes?: number;
  /** Average stylus pressure, 0 to 1, when a pressure-sensitive pen was used. */
  penPressure?: number;
}

export interface Metrics {
  frameW: number;
  frameH: number;
  box: { x: number; y: number; w: number; h: number };
  /** Absolute rows: top of ink, start and end of the main (middle) band, bottom of ink. */
  zones: { top: number; m1: number; m2: number; bottom: number };
  upperRatio: number;
  midRatio: number;
  lowerRatio: number;
  /** Height of the middle band relative to the frame height. */
  midRel: number;
  /** Degrees, positive = leaning right. */
  slant: number;
  slantConf: number;
  /** Degrees, positive = rising to the right. */
  baseline: number | null;
  /** Rise of the last fifth of the writing relative to the rest, in middle-band heights (positive = rising). */
  ending: number | null;
  /** 0..1 darkness of the ink against the paper (scans and photos only). */
  darkness: number | null;
  /** Stroke width relative to the middle band height. */
  strokeRel: number;
  components: number;
  /** Separate pen-lifts per middle-band width: low means mostly joined. */
  breaks: number;
  /** Mean white gap between pieces, relative to middle band height. */
  gapRel: number | null;
  margins: { left: number; right: number; top: number; bottom: number };
  underline: boolean;
  quality: { level: "low" | "medium" | "high"; notes: string[] };
  extra: Extra;
  /** Cleaned ink mask (1 = ink), frameW x frameH. */
  mask: Uint8Array;
}

function otsu(gray: Uint8Array): number {
  const hist = new Array<number>(256).fill(0);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  const total = gray.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0, wB = 0, best = 0, thr = 127;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB, mF = (sum - sumB) / wF;
    const v = wB * wF * (mB - mF) * (mB - mF);
    if (v > best) { best = v; thr = t; }
  }
  return thr;
}

export function measure(img: ImageData, extra: Extra = {}): Metrics | null {
  const w = img.width, h = img.height, n = w * h;
  const gray = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const a = img.data[i * 4 + 3];
    const l = a < 128 ? 255 : Math.round(0.299 * img.data[i * 4] + 0.587 * img.data[i * 4 + 1] + 0.114 * img.data[i * 4 + 2]);
    gray[i] = l;
  }
  const thr = otsu(gray);
  let ink = new Uint8Array(n);
  let cnt = 0;
  for (let i = 0; i < n; i++) if (gray[i] <= thr) { ink[i] = 1; cnt++; }
  if (cnt > n * 0.5) {
    cnt = 0;
    for (let i = 0; i < n; i++) { ink[i] = ink[i] ? 0 : 1; cnt += ink[i]; }
  }

  // Connected pieces; drop specks.
  const label = new Int32Array(n);
  const keep = new Uint8Array(n);
  const minArea = Math.max(10, Math.round(n * 0.00004));
  let comps = 0;
  const stack: number[] = [];
  for (let s = 0; s < n; s++) {
    if (!ink[s] || label[s]) continue;
    const id = comps + 1;
    label[s] = id;
    stack.length = 0;
    stack.push(s);
    const members: number[] = [];
    while (stack.length) {
      const p = stack.pop() as number;
      members.push(p);
      const x = p % w, y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w || (!dx && !dy)) continue;
          const q = yy * w + xx;
          if (ink[q] && !label[q]) { label[q] = id; stack.push(q); }
        }
      }
    }
    if (members.length >= minArea) {
      comps++;
      for (const m of members) keep[m] = 1;
    }
  }

  const xs: number[] = [], ys: number[] = [];
  let minX = w, maxX = 0, minY = h, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!keep[y * w + x]) continue;
      xs.push(x); ys.push(y);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (xs.length < 150 || comps < 1) return null;
  const W = maxX - minX + 1, H = maxY - minY + 1;

  // Zones from the row profile.
  const rows = new Array<number>(H).fill(0);
  for (const y of ys) rows[y - minY]++;
  const sm = rows.map((_, i) => ((rows[i - 1] ?? rows[i]) + rows[i] + (rows[i + 1] ?? rows[i])) / 3);
  let pk = 0;
  for (let i = 1; i < H; i++) if (sm[i] > sm[pk]) pk = i;
  let a = pk, b = pk;
  while (a > 0 && sm[a - 1] >= sm[pk] * 0.4) a--;
  while (b < H - 1 && sm[b + 1] >= sm[pk] * 0.4) b++;
  const m1 = minY + a, m2 = minY + b;
  const midH = Math.max(m2 - m1 + 1, 1);

  // Slant: the shear that makes the strokes most upright.
  const cy = (minY + maxY) / 2;
  const pad = Math.ceil((H / 2) * 0.9) + 3;
  let bestA = 0, bestS = -1, sumS = 0, cntS = 0;
  for (let ang = -40; ang <= 40; ang += 2) {
    const t = Math.tan((ang * Math.PI) / 180);
    const bins = new Int32Array(W + pad * 2 + 2);
    for (let i = 0; i < xs.length; i++) bins[Math.round(xs[i] - (cy - ys[i]) * t - minX + pad)]++;
    let sc = 0;
    for (let i = 0; i < bins.length; i++) sc += bins[i] * bins[i];
    sumS += sc; cntS++;
    if (sc > bestS) { bestS = sc; bestA = ang; }
  }
  const slantConf = bestS / (sumS / cntS);

  // Baseline and ending from the centre of ink in the middle band, column by column.
  const colSum = new Float64Array(W), colN = new Int32Array(W);
  for (let i = 0; i < xs.length; i++) {
    if (ys[i] >= m1 && ys[i] <= m2) { colSum[xs[i] - minX] += ys[i]; colN[xs[i] - minX]++; }
  }
  const px: number[] = [], py: number[] = [];
  for (let x = 0; x < W; x++) if (colN[x] > 0) { px.push(x); py.push(colSum[x] / colN[x]); }
  let baseline: number | null = null, ending: number | null = null;
  if (px.length >= 8 && W > 2 * midH) {
    const mx = px.reduce((s, v) => s + v, 0) / px.length, my = py.reduce((s, v) => s + v, 0) / py.length;
    let num = 0, den = 0;
    for (let i = 0; i < px.length; i++) { num += (px[i] - mx) * (py[i] - my); den += (px[i] - mx) ** 2; }
    baseline = den ? (-Math.atan(num / den) * 180) / Math.PI : 0;
    const early: number[] = [], late: number[] = [];
    for (let i = 0; i < px.length; i++) (px[i] > W * 0.8 ? late : px[i] > W * 0.2 ? early : []).push(py[i]);
    if (late.length >= 3 && early.length >= 3) {
      ending = (early.reduce((s, v) => s + v, 0) / early.length - late.reduce((s, v) => s + v, 0) / late.length) / midH;
    }
  }

  // Stroke width: area over half the outline length.
  let edge = 0, inkSum = 0, bgSum = 0, bgN = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (!keep[p]) { bgSum += gray[p]; bgN++; continue; }
      inkSum += gray[p];
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || !keep[p - 1] || !keep[p + 1] || !keep[p - w] || !keep[p + w]) edge++;
    }
  }
  const strokeW = edge ? (2 * xs.length) / edge : 1;
  const bg = bgN ? bgSum / bgN : 255, inkMean = inkSum / xs.length;
  const darkness = extra.drawn ? null : Math.max(0, Math.min(1, (bg - inkMean) / Math.max(bg, 1)));

  // Gaps between pieces.
  const occ = new Uint8Array(W);
  for (const x of xs) occ[x - minX] = 1;
  const gaps: number[] = [];
  let run = 0;
  for (let x = 0; x < W; x++) {
    if (occ[x]) { if (run) gaps.push(run); run = 0; } else run++;
  }
  const gapRel = gaps.length ? gaps.reduce((s, v) => s + v, 0) / gaps.length / midH : null;

  // Underline: a long unbroken horizontal run low in the writing.
  let underline = false;
  if (W >= 40) {
    for (let y = minY + Math.floor(H * 0.55); y <= maxY && !underline; y++) {
      let r = 0, best = 0;
      for (let x = minX; x <= maxX; x++) {
        if (keep[y * w + x]) { r++; if (r > best) best = r; } else r = 0;
      }
      if (best >= W * 0.5) underline = true;
    }
  }

  const notes: string[] = [];
  if (Math.min(w, h) < 200) notes.push("The picture is small; a larger one reads more reliably.");
  if (!extra.drawn && bg - inkMean < 60) notes.push("Low contrast between ink and paper.");
  if (W < 80 || H < 25) notes.push("Very little writing was found.");
  if (comps > 300) notes.push("Many specks or lines were found; use a clean, evenly lit sample on plain paper.");
  if (slantConf < 1.15) notes.push("The slant is hard to tell for this sample.");
  const level = notes.length === 0 ? "high" : notes.length === 1 ? "medium" : "low";

  return {
    frameW: w, frameH: h,
    box: { x: minX, y: minY, w: W, h: H },
    zones: { top: minY, m1, m2, bottom: maxY },
    upperRatio: (m1 - minY) / H, midRatio: midH / H, lowerRatio: (maxY - m2) / H,
    midRel: midH / h,
    slant: bestA, slantConf,
    baseline, ending,
    darkness, strokeRel: strokeW / midH,
    components: comps, breaks: comps / Math.max(W / midH, 1),
    gapRel,
    margins: { left: minX / w, right: (w - maxX - 1) / w, top: minY / h, bottom: (h - maxY - 1) / h },
    underline,
    quality: { level, notes },
    extra,
    mask: keep,
  };
}
