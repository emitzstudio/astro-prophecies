"""Crop a 3x3 replacement sheet into specific portrait slots (used to replace lookalike faces).
Usage: python3 scripts/replace-astrologers.py sheet.png 65 68 69 71 72 101 104 81 103
The nine ids map to the cells in reading order."""
import sys, os, importlib.util
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("crop", os.path.join(here, "crop-astrologers.py"))
src, ids = sys.argv[1], [int(x) for x in sys.argv[2:]]
assert len(ids) == 9, "give exactly 9 ids"
# reuse the gutter detection without running the batch loop
code = open(os.path.join(here, "crop-astrologers.py")).read().split("for s in range(1, 13):")[0]
ns = {"__file__": os.path.join(here, "crop-astrologers.py")}
sys_argv, sys.argv = sys.argv, ["x", "/nonexistent"]
exec(code, ns)
sys.argv = sys_argv
out = os.path.join(here, "..", "public", "astrologers")
im = Image.open(src).convert("RGB")
xs, ys = ns["bands"](im, 0), ns["bands"](im, 1)
for r in range(3):
    for c in range(3):
        x0, x1 = xs[c]; y0, y1 = ys[r]
        x0 += 4; y0 += 4; x1 -= 4; y1 -= 4
        side = min(x1 - x0, y1 - y0)
        cx = (x0 + x1) // 2
        box = (cx - side // 2, y0, cx - side // 2 + side, y0 + side)
        im.crop(box).resize((320, 320), Image.LANCZOS).save(os.path.join(out, f"a{ids[r * 3 + c]:03d}.webp"), "WEBP", quality=80, method=6)
print("replaced", ids, xs, ys)
