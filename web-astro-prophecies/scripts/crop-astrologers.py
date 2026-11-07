"""Cut 3x3 portrait contact sheets into public/astrologers/aNNN.webp.
Usage: python3 scripts/crop-astrologers.py /tmp/sheets   (expects s01.png .. s12.png)
Detects the white gutters per sheet, so slightly uneven grids still crop cleanly."""
import sys, os
from PIL import Image

src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), "..", "public", "astrologers")
os.makedirs(out, exist_ok=True)

def bands(img, axis):
    g = img.convert("L"); w, h = g.size; px = g.load()
    n = w if axis == 0 else h
    white = []
    for i in range(n):
        vals = [px[i, j] for j in range(0, h, 4)] if axis == 0 else [px[j, i] for j in range(0, w, 4)]
        white.append(sum(v > 238 for v in vals) / len(vals) > 0.93)
    # find the two gutter centres nearest to 1/3 and 2/3
    cuts = []
    for t in (n / 3, 2 * n / 3):
        cand = [i for i in range(int(t - n * 0.08), int(t + n * 0.08)) if white[i]]
        if cand:
            lo, hi = min(cand, key=lambda i: abs(i - t)), None
            a = b = lo
            while a > 0 and white[a - 1]: a -= 1
            while b < n - 1 and white[b + 1]: b += 1
            cuts.append((a, b))
        else:
            cuts.append((int(t), int(t)))
    e0 = 0
    while e0 < n // 10 and white[e0]: e0 += 1
    e1 = n - 1
    while e1 > n - n // 10 and white[e1]: e1 -= 1
    return [(e0, cuts[0][0]), (cuts[0][1] + 1, cuts[1][0]), (cuts[1][1] + 1, e1 + 1)]

for s in range(1, 13):
    f = os.path.join(src, f"s{s:02d}.png")
    if not os.path.exists(f):
        print("missing", f); continue
    im = Image.open(f).convert("RGB")
    xs, ys = bands(im, 0), bands(im, 1)
    for r in range(3):
        for c in range(3):
            x0, x1 = xs[c]; y0, y1 = ys[r]
            inset = 4
            x0 += inset; y0 += inset; x1 -= inset; y1 -= inset
            side = min(x1 - x0, y1 - y0)
            cx = (x0 + x1) // 2
            box = (cx - side // 2, y0, cx - side // 2 + side, y0 + side)  # keep top (faces sit high)
            idx = (s - 1) * 9 + r * 3 + c + 1
            im.crop(box).resize((320, 320), Image.LANCZOS).save(os.path.join(out, f"a{idx:03d}.webp"), "WEBP", quality=80, method=6)
    print("sheet", s, xs, ys)
