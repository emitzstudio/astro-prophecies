# Derives transparent brand assets from the owner's logo (FLogo.png).
from PIL import Image, ImageDraw, ImageFilter
import sys
src = Image.open(sys.argv[1]).convert("RGB")
out = sys.argv[2]
def wordmark(color, name):
    crop = src.crop((40, 670, 975, 835))
    w, h = crop.size
    res = Image.new("RGBA", (w, h))
    px = crop.load(); rp = res.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            lum = 0.299*r + 0.587*g + 0.114*b
            a = 255 if lum < 80 else (0 if lum > 125 else int(255*(125-lum)/45))
            if r - b > 25 and g > b: a = 0  # drop gold ring linework
            rp[x, y] = (*color, a)
    res = res.resize((720, int(720*h/w)), Image.LANCZOS)
    res.save(f"{out}/{name}")
wordmark((58, 26, 85), "wordmark-plum.png")
wordmark((251, 243, 226), "wordmark-cream.png")
# circular emblem
crop = src.crop((205, 70, 825, 690)).resize((512, 512), Image.LANCZOS).convert("RGBA")
mask = Image.new("L", (512, 512), 0)
ImageDraw.Draw(mask).ellipse((6, 6, 506, 506), fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(3))
crop.putalpha(mask)
crop.save(f"{out}/emblem.png")
crop.resize((160, 160), Image.LANCZOS).save(f"{out}/emblem-sm.png")
