#!/usr/bin/env python3
"""
University of Astro Prophecies - promo video renderer ("liquid glass" edition).

Renders four 1920x1080 / 30 fps H.264 + AAC promos into public/university/video/:
  1  uap-promo-01-tour-v1.mp4      A tour of the university (~61 s)
  2  uap-promo-02-why-v1.mp4       Why learn astrology (~47 s)
  3  uap-promo-03-courses-v1.mp4   The courses in short, with fees (~52 s)
  4  uap-promo-04-weekend-v1.mp4   Short enrol call to action (~34 s)
plus a .webp poster for each.

Every course fact (fees, durations, batches, motto, email) is read from
src/data/university.ts and src/data/university-courses.ts, so the videos never
drift from the website. Fees always come from the same duration matrix as feeFor().

Usage:
  python3 scripts/promo/make_promos.py            # render all four
  python3 scripts/promo/make_promos.py 1 3        # render a subset
  python3 scripts/promo/make_promos.py 2 --check 3.5,20   # write still frames only (QA)

Inputs: generated host stills, the tour clip and voice-overs are downloaded into
$UAP_PROMO_CACHE (default /tmp/uappromo/cache) from the project asset store.
music_classical.mp3, sample_cert.png (certificate capture) and coursepage.png
(course page capture) are local captures that must be placed in the cache.
Fonts (Google Fonts, OFL) live in $UAP_FONTS (default /tmp/uapvid/fonts):
Cinzel-VF, CormorantGaramond-VF, CormorantGaramond-Italic-VF, SourceSans3-VF,
TiroDevanagariHindi-Regular.
"""
import math
import os
import random
import re
import subprocess
import sys
import urllib.request

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

W, H, FPS = 1920, 1080, 30
LEAD = 0.5   # seconds of picture before the voice starts
XF = 0.6     # scene cross-fade
END = 5.0    # end card length

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, "..", ".."))
PUB = os.path.join(APP, "public", "university")
OUT = os.path.join(PUB, "video")
CACHE = os.environ.get("UAP_PROMO_CACHE", "/tmp/uappromo/cache")
FONTS = os.environ.get("UAP_FONTS", "/tmp/uapvid/fonts")
CHECK_DIR = os.environ.get("UAP_PROMO_CHECK", "/tmp/uappromo/check")

ASSET = "https://c7oi8xwbvmyqmdwypgl42.rork.app/~assets"
REMOTE = {
    "welcome.png": ASSET + "/img/ce96ec93-9efd-4785-b3a7-033209775c8b.png",
    "chart.png": ASSET + "/img/03b26a4f-60e1-4c66-a145-6be261daacc6.png",
    "tour.png": ASSET + "/img/49776c95-e5f4-4bfe-b2c9-730b35a25507.png",
    "live.png": ASSET + "/img/3c06da49-a170-4b10-9899-79573bdbd01b.png",
    "cert.png": ASSET + "/img/b1bd5b22-c8e5-4d23-aef5-565e2fffb74e.png",
    "tour.mp4": ASSET + "/vid/aef75fdc-daea-4175-bec7-fc13514ae149.mp4",
    "vo1.mp3": ASSET + "/aud/72e83738-7cb4-47d0-afee-80d0970dbcbb.mp3",
    "vo2.mp3": ASSET + "/aud/09d69c95-8faa-4cc8-8ba7-9faf72804c5f.mp3",
    "vo3.mp3": ASSET + "/aud/1f55acb2-0bb7-4407-8105-ba8fefc191cd.mp3",
    "vo4.mp3": ASSET + "/aud/be6ba515-a52f-48ba-b679-5a17e803ab22.mp3",
    "bright.mp3": ASSET + "/aud/0061b70f-64f0-4013-9952-92d8510b6841.mp3",
}

# University palette (DESIGN.md)
INK = (28, 18, 48)
INK2 = (66, 52, 92)
VIOLET = (124, 58, 237)
VIOLET_D = (109, 40, 217)
VIOLET_L = (139, 92, 246)
LILAC = (196, 181, 253)
MIST = (245, 243, 255)
DEEP = (42, 18, 89)
DEEP2 = (76, 29, 149)
GOLD = (201, 162, 75)
GOLD_L = (233, 217, 166)
GOLD_D = (142, 107, 34)
WHITE = (255, 255, 255)


def src(name):
    p = os.path.join(CACHE, name)
    if os.path.exists(p):
        return p
    if name in REMOTE:
        os.makedirs(CACHE, exist_ok=True)
        urllib.request.urlretrieve(REMOTE[name], p)
        return p
    raise SystemExit(f"missing input: {p}")


def pub(rel):
    p = os.path.join(PUB, rel)
    if not os.path.exists(p):
        raise SystemExit(f"missing public asset: {p}")
    return p


def duration(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path])
    return float(out.strip())


# ───────────────────────── facts from the site data ─────────────────────────
class Facts:
    def __init__(self):
        uni = open(os.path.join(APP, "src/data/university.ts"), encoding="utf-8").read()
        cat = open(os.path.join(APP, "src/data/university-courses.ts"), encoding="utf-8").read()
        self.tiers = [(int(a), int(b)) for a, b in re.findall(r"upTo:\s*(\d+),\s*fee:\s*(\d+)", uni)]
        assert len(self.tiers) == 4, self.tiers
        self.batches = dict(re.findall(r'id:\s*"(\w+)",\s*label:\s*"[^"]+",\s*start:\s*"([^"]+)"', uni))
        self.motto = re.search(r'motto:\s*"([^"]+)"', uni).group(1)
        self.motto_en = re.search(r'mottoEn:\s*"([^"]+)"', uni).group(1)
        self.email = re.search(r'email:\s*"([^"]+)"', uni).group(1)
        rows = re.findall(r'slug:\s*"([^"]+)"[^\n]*?kind:\s*"([^"]+)".*?\n\s*weeks:\s*(\d+),\s*sat:', cat, re.S)
        self.courses = [(s, k, int(w)) for s, k, w in rows]
        self.by_kind = {}
        for s, k, w in self.courses:
            self.by_kind.setdefault(k, []).append(w)
        assert len(self.by_kind.get("certificate", [])) == 16, self.by_kind
        assert len(self.by_kind.get("diploma", [])) == 3, self.by_kind
        assert len(self.by_kind.get("pg-diploma", [])) == 2, self.by_kind

    def fee_for(self, weeks):
        # mirrors monthsOf()/feeFor() in src/data/university.ts
        m = math.floor((weeks / (52 / 12)) * 10 + 0.5) / 10
        for up, fee in self.tiers:
            if m <= up:
                return fee
        return self.tiers[-1][1]

    @staticmethod
    def inr(n):
        return "\u20b9" + f"{n:,}"

    def fee_range(self, kind):
        fees = sorted({self.fee_for(w) for w in self.by_kind[kind]})
        return self.inr(fees[0]) if len(fees) == 1 else f"{self.inr(fees[0])} \u2013 {self.inr(fees[-1])}"

    def weeks_range(self, kind):
        ws = self.by_kind[kind]
        return f"{min(ws)}\u2013{max(ws)} weeks" if min(ws) != max(ws) else f"{ws[0]} weeks"

    def months_range(self, kind):
        ms = sorted({round(w / (52 / 12)) for w in self.by_kind[kind]})
        if ms == [12]:
            return "1 year"
        return f"{ms[0]}\u2013{ms[-1]} months" if len(ms) > 1 else f"{ms[0]} months"

    def min_fee(self):
        return self.inr(min(self.fee_for(w) for _, _, w in self.courses))


# ───────────────────────── fonts & text helpers ─────────────────────────
_FONTS = {}


def font(file, size, var=None):
    k = (file, size, var)
    if k not in _FONTS:
        f = ImageFont.truetype(os.path.join(FONTS, file), size, layout_engine=ImageFont.Layout.RAQM)
        if var:
            f.set_variation_by_name(var)
        _FONTS[k] = f
    return _FONTS[k]


def CIN(s, v="Bold"):
    return font("Cinzel-VF.ttf", s, v)


def CORI(s, v="Medium Italic"):
    return font("CormorantGaramond-Italic-VF.ttf", s, v)


def SANS(s, v="Regular"):
    return font("SourceSans3-VF.ttf", s, v)


def DEVA(s):
    return font("TiroDevanagariHindi-Regular.ttf", s)


def rgba(c, a):
    return (c[0], c[1], c[2], max(0, min(255, int(255 * a))))


def tracked_width(text, f, track):
    return sum(f.getlength(ch) for ch in text) + track * max(0, len(text) - 1)


def draw_tracked(d, x, y, text, f, fill, track):
    for ch in text:
        d.text((x, y), ch, font=f, fill=fill)
        x += f.getlength(ch) + track


def wrap(text, f, width):
    words, lines, cur = text.split(), [], ""
    for w_ in words:
        t = (cur + " " + w_).strip()
        if f.getlength(t) <= width or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def ease(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def ease_io(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


# ───────────────────────── liquid glass ─────────────────────────
_GC = {}


def rr_mask(w, h, r):
    k = ("m", w, h, r)
    if k not in _GC:
        m = Image.new("L", (w * 2, h * 2), 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, w * 2 - 1, h * 2 - 1], r * 2, fill=255)
        _GC[k] = m.resize((w, h), Image.LANCZOS)
    return _GC[k]


def shadow_mask(w, h, r):
    k = ("s", w, h, r)
    if k not in _GC:
        pad = 70
        m = Image.new("L", (w + 2 * pad, h + 2 * pad), 0)
        ImageDraw.Draw(m).rounded_rectangle([pad, pad, pad + w, pad + h], r, fill=255)
        _GC[k] = (m.filter(ImageFilter.GaussianBlur(28)), pad)
    return _GC[k]


def glaze(w, h, r, dark):
    """Rim light, top sheen, specular bloom and a gold hairline, cached per size."""
    k = ("g", w, h, r, dark)
    if k in _GC:
        return _GC[k]
    S = 2
    g = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    # top sheen
    sheen = np.zeros((h * S, w * S), np.float32)
    ys = np.linspace(0, 1, h * S, dtype=np.float32)[:, None]
    sheen += np.clip(1 - ys / 0.55, 0, 1) ** 1.6 * (0.10 if dark else 0.20)
    # specular bloom, top-left
    yy, xx = np.mgrid[0:h * S, 0:w * S].astype(np.float32)
    cx, cy = w * S * 0.24, -h * S * 0.05
    rx, ry = w * S * 0.48, h * S * 0.32
    bloom = np.exp(-(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) * 2.2) * (0.14 if dark else 0.22)
    a = np.clip(sheen + bloom, 0, 1)
    layer = np.zeros((h * S, w * S, 4), np.uint8)
    layer[..., :3] = 255
    layer[..., 3] = (a * 255).astype(np.uint8)
    g = Image.fromarray(layer, "RGBA")
    d = ImageDraw.Draw(g)
    # rim: bright outer stroke fading downwards
    rim = Image.new("L", (w * S, h * S), 0)
    ImageDraw.Draw(rim).rounded_rectangle([1, 1, w * S - 2, h * S - 2], r * S, outline=255, width=3 * S // 2 + 1)
    fade = (np.clip(1.0 - ys * 0.72, 0.28, 1.0) * np.ones((1, w * S), np.float32))
    rim_a = (np.asarray(rim, np.float32) * fade * (0.75 if dark else 0.95)).astype(np.uint8)
    rim_layer = Image.new("RGBA", (w * S, h * S), (255, 255, 255, 0))
    rim_layer.putalpha(Image.fromarray(rim_a, "L"))
    g = Image.alpha_composite(g, rim_layer)
    # gold hairline inset
    d = ImageDraw.Draw(g)
    ins = 11 * S
    d.rounded_rectangle([ins, ins, w * S - ins, h * S - ins], max(4, r * S - ins), outline=rgba(GOLD, 0.55 if dark else 0.42), width=S)
    g = g.resize((w, h), Image.LANCZOS)
    m = rr_mask(w, h, r)
    g.putalpha(Image.fromarray((np.asarray(g.getchannel("A"), np.float32) * np.asarray(m, np.float32) / 255).astype(np.uint8)))
    _GC[k] = g
    return g


def scale_alpha(mask, a):
    if a >= 0.999:
        return mask
    return mask.point(lambda v: int(v * a))


def glass(frame, x, y, w, h, r=38, alpha=1.0, tint=(255, 251, 246), amt=0.40, dark=False):
    x, y = int(round(x)), int(round(y))
    if alpha <= 0.01:
        return
    sm, pad = shadow_mask(w, h, r)
    shade = Image.new("RGB", sm.size, (24, 8, 46))
    frame.paste(shade, (x - pad, y - pad + 20), scale_alpha(sm, (0.22 if not dark else 0.4) * alpha))
    # refraction: sample a slightly smaller area so the scene looks magnified through the glass
    m = max(6, int(min(w, h) * 0.04))
    box = (max(0, x + m), max(0, y + m), min(W, x + w - m), min(H, y + h - m))
    if box[2] - box[0] < 8 or box[3] - box[1] < 8:
        return
    body = frame.crop(box).resize((max(2, w // 5), max(2, h // 5)), Image.BILINEAR)
    body = body.filter(ImageFilter.GaussianBlur(5)).resize((w, h), Image.BICUBIC)
    body = ImageEnhance.Color(body).enhance(1.25)
    body = Image.blend(body, Image.new("RGB", (w, h), tint), amt)
    body = body.convert("RGBA")
    body.alpha_composite(glaze(w, h, r, dark))
    frame.paste(body.convert("RGB"), (x, y), scale_alpha(rr_mask(w, h, r), alpha))


# ───────────────────────── panel items ─────────────────────────
class Item:
    at = None
    h = 0

    def measure(self, w):
        return self.h

    def draw(self, d, layer, x, y, w, a, t):
        pass


class Kicker(Item):
    def __init__(self, text, color=VIOLET_D, size=23, at=None):
        self.text, self.color, self.size, self.at = text.upper(), color, size, at
        self.h = size + 22

    def draw(self, d, layer, x, y, w, a, t):
        f = CIN(self.size, "Bold")
        # small gold diamond
        cx, cy = x + 7, y + self.size * 0.62
        d.polygon([(cx, cy - 7), (cx + 7, cy), (cx, cy + 7), (cx - 7, cy)], fill=rgba(GOLD, a))
        draw_tracked(d, x + 24, y, self.text, f, rgba(self.color, a), 4.5)


class Title(Item):
    def __init__(self, lines, size=62, color=INK, at=None, center=False):
        self.lines, self.size, self.color, self.at, self.center = lines, size, color, at, center
        self.h = int(size * 1.14 * len(lines)) + 10

    def draw(self, d, layer, x, y, w, a, t):
        f = CIN(self.size, "Bold")
        for i, ln in enumerate(self.lines):
            xx = x + (w - f.getlength(ln)) / 2 if self.center else x
            d.text((xx, y + i * self.size * 1.14), ln, font=f, fill=rgba(self.color, a))


class Italic(Item):
    def __init__(self, text, size=40, color=DEEP2, at=None, center=False):
        self.text, self.size, self.color, self.at, self.center = text, size, color, at, center

    def measure(self, w):
        self.lines = wrap(self.text, CORI(self.size), w)
        self.h = int(self.size * 1.18 * len(self.lines)) + 8
        return self.h

    def draw(self, d, layer, x, y, w, a, t):
        f = CORI(self.size)
        for i, ln in enumerate(self.lines):
            xx = x + (w - f.getlength(ln)) / 2 if self.center else x
            d.text((xx, y + i * self.size * 1.18), ln, font=f, fill=rgba(self.color, a))


class Deva(Item):
    def __init__(self, text, size=46, color=DEEP2, at=None, center=False):
        self.text, self.size, self.color, self.at, self.center = text, size, color, at, center
        self.h = int(size * 1.55)

    def draw(self, d, layer, x, y, w, a, t):
        f = DEVA(self.size)
        xx = x + (w - f.getlength(self.text)) / 2 if self.center else x
        d.text((xx, y), self.text, font=f, fill=rgba(self.color, a))


class Body(Item):
    def __init__(self, text, size=29, color=INK2, at=None, weight="Regular", center=False):
        self.text, self.size, self.color, self.at, self.weight, self.center = text, size, color, at, weight, center

    def measure(self, w):
        self.lines = wrap(self.text, SANS(self.size, self.weight), w)
        self.h = int(self.size * 1.38 * len(self.lines)) + 6
        return self.h

    def draw(self, d, layer, x, y, w, a, t):
        f = SANS(self.size, self.weight)
        for i, ln in enumerate(self.lines):
            xx = x + (w - f.getlength(ln)) / 2 if self.center else x
            d.text((xx, y + i * self.size * 1.38), ln, font=f, fill=rgba(self.color, a))


class Divider(Item):
    def __init__(self, at=None, color=GOLD):
        self.at, self.color = at, color
        self.h = 30

    def draw(self, d, layer, x, y, w, a, t):
        cy = y + 13
        ww = w * ease(a)
        cx = x + w / 2
        d.line([(cx - ww / 2, cy), (cx - 12, cy)], fill=rgba(self.color, a * 0.9), width=2)
        d.line([(cx + 12, cy), (cx + ww / 2, cy)], fill=rgba(self.color, a * 0.9), width=2)
        d.polygon([(cx, cy - 7), (cx + 7, cy), (cx, cy + 7), (cx - 7, cy)], fill=rgba(self.color, a))


class Big(Item):
    def __init__(self, num, label, size=150, color=VIOLET, at=None, label_size=42):
        self.num, self.label, self.size, self.color, self.at, self.ls = num, label, size, color, at, label_size
        self.h = int(size * 1.02)

    def draw(self, d, layer, x, y, w, a, t):
        f = CIN(self.size, "Black")
        d.text((x - 4, y - self.size * 0.16), self.num, font=f, fill=rgba(self.color, a))
        nx = x + f.getlength(self.num) + 26
        lf = CIN(self.ls, "Bold")
        lh = self.ls * 1.12
        top = y + (self.h - lh * len(self.label)) / 2 - 6
        d.line([(nx - 12, y + 18), (nx - 12, y + self.h - 18)], fill=rgba(GOLD, a * 0.8), width=2)
        for i, ln in enumerate(self.label):
            d.text((nx + 8, top + i * lh), ln, font=lf, fill=rgba(INK, a))


class Chips(Item):
    def __init__(self, labels, ats=None, size=25, at=None, dark=False):
        self.labels, self.ats, self.size, self.at, self.dark = labels, ats, size, at, dark

    def measure(self, w):
        f = SANS(self.size, "SemiBold")
        ch, gap, px = int(self.size * 1.85), 10, 18
        self.pos, cx, cy = [], 0, 0
        for lb in self.labels:
            cw = int(f.getlength(lb)) + px * 2
            if cx + cw > w and cx > 0:
                cx, cy = 0, cy + ch + gap
            self.pos.append((cx, cy, cw, ch))
            cx += cw + gap
        self.h = cy + ch + 6
        return self.h

    def draw(self, d, layer, x, y, w, a, t):
        f = SANS(self.size, "SemiBold")
        for i, (lb, (cx, cy, cw, ch)) in enumerate(zip(self.labels, self.pos)):
            ca = a
            if self.ats:
                ca = min(a, ease((t - self.ats[i]) / 0.4))
            if ca <= 0.01:
                continue
            dy = (1 - ca) * 10
            bx, by = x + cx, y + cy + dy
            d.rounded_rectangle([bx, by, bx + cw, by + ch], ch // 2, fill=rgba(WHITE, 0.62 * ca),
                                outline=rgba(VIOLET, 0.45 * ca), width=2)
            d.ellipse([bx + 12, by + ch / 2 - 4, bx + 20, by + ch / 2 + 4], fill=rgba(GOLD, ca))
            d.text((bx + 28, by + (ch - self.size) / 2 - 3), lb, font=f, fill=rgba(INK, ca))
        return


class Chips2(Chips):
    """Chips with the gold dot shifted text; widths account for the dot."""

    def measure(self, w):
        self.labels = [lb for lb in self.labels]
        f = SANS(self.size, "SemiBold")
        ch, gap = int(self.size * 1.85), 10
        self.pos, cx, cy = [], 0, 0
        for lb in self.labels:
            cw = int(f.getlength(lb)) + 46
            if cx + cw > w and cx > 0:
                cx, cy = 0, cy + ch + gap
            self.pos.append((cx, cy, cw, ch))
            cx += cw + gap
        self.h = cy + ch + 6
        return self.h


class Rows(Item):
    def __init__(self, rows, size=29, at=None):
        self.rows, self.size, self.at = rows, size, at  # (label, value, at)
        self.rh = int(size * 2.0)
        self.h = self.rh * len(rows) + 6

    def draw(self, d, layer, x, y, w, a, t):
        lf, vf = SANS(self.size), SANS(self.size + 2, "SemiBold")
        for i, (lb, val, rat) in enumerate(self.rows):
            ra = min(a, ease((t - rat) / 0.45)) if rat is not None else a
            if ra <= 0.01:
                continue
            yy = y + i * self.rh + (1 - ra) * 8
            d.text((x, yy + 8), lb, font=lf, fill=rgba(INK2, ra))
            d.text((x + w - vf.getlength(val), yy + 6), val, font=vf, fill=rgba(VIOLET_D, ra))
            d.line([(x, yy + self.rh - 6), (x + w, yy + self.rh - 6)], fill=rgba(GOLD, 0.45 * ra), width=1)


class Tier(Item):
    def __init__(self, name, dur, sub, at=None):
        self.name, self.dur, self.sub, self.at = name, dur, sub, at
        self.h = 104

    def draw(self, d, layer, x, y, w, a, t):
        dx = (1 - a) * 26
        d.rounded_rectangle([x + dx, y + 8, x + dx + 6, y + self.h - 18], 3, fill=rgba(VIOLET, a))
        nf, df, sf = CIN(40, "Bold"), SANS(32, "SemiBold"), SANS(25)
        d.text((x + 26 + dx, y + 4), self.name, font=nf, fill=rgba(INK, a))
        d.text((x + w - df.getlength(self.dur), y + 10), self.dur, font=df, fill=rgba(VIOLET_D, a))
        d.text((x + 28 + dx, y + 56), self.sub, font=sf, fill=rgba(INK2, a))


class Price(Item):
    def __init__(self, value, note="", size=78, at=None):
        self.value, self.note, self.size, self.at = value, note, size, at
        self.h = int(size * 1.2) + (40 if note else 0)

    def draw(self, d, layer, x, y, w, a, t):
        f = SANS(self.size, "Bold")
        s = 0.9 + 0.1 * ease(a)
        d.text((x, y + (1 - s) * 40), self.value, font=f, fill=rgba(VIOLET, a))
        if self.note:
            d.text((x + 2, y + self.size * 1.2), self.note, font=SANS(26, "SemiBold"), fill=rgba(INK2, a))


class Checks(Item):
    def __init__(self, rows, size=31, at=None):
        self.rows, self.size, self.at = rows, size, at
        self.rh = int(size * 1.9)
        self.h = self.rh * len(rows) + 4

    def draw(self, d, layer, x, y, w, a, t):
        f = SANS(self.size, "SemiBold")
        for i, (txt, rat) in enumerate(self.rows):
            ra = min(a, ease((t - rat) / 0.45)) if rat is not None else a
            if ra <= 0.01:
                continue
            yy = y + i * self.rh
            dx = (1 - ra) * 18
            r = 17
            cx, cy = x + r + dx, yy + self.size * 0.72
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=rgba(VIOLET, ra))
            d.line([(cx - 8, cy + 1), (cx - 2, cy + 7), (cx + 9, cy - 6)], fill=rgba(WHITE, ra), width=4, joint="curve")
            d.text((x + 2 * r + 18 + dx, yy), txt, font=f, fill=rgba(INK, ra))


class Picture(Item):
    def __init__(self, img, width, at=None):
        self.src, self.width, self.at = img, width, at
        r = width / img.width
        self.img = img.resize((width, int(img.height * r)), Image.LANCZOS).convert("RGBA")
        self.h = self.img.height + 24

    def draw(self, d, layer, x, y, w, a, t):
        if a <= 0.01:
            return
        im = self.img
        px = int(x + (w - im.width) / 2)
        py = int(y + (1 - ease(a)) * 24 + 6)
        sh = Image.new("L", (im.width + 40, im.height + 40), 0)
        ImageDraw.Draw(sh).rectangle([20, 20, 20 + im.width, 20 + im.height], fill=int(110 * a))
        sh = sh.filter(ImageFilter.GaussianBlur(10))
        layer.paste(Image.new("RGBA", sh.size, (30, 10, 50, 255)), (px - 20, py - 14), sh)
        layer.alpha_composite(Image.blend(Image.new("RGBA", im.size, (0, 0, 0, 0)), im, a), (px, py))


class Button(Item):
    def __init__(self, text, at=None, center=False):
        self.text, self.at, self.center = text.upper(), at, center
        self.h = 92

    def draw(self, d, layer, x, y, w, a, t):
        f = CIN(27, "Bold")
        tw = tracked_width(self.text, f, 3.5)
        bw, bh = int(tw + 96), 72
        bx = x + (w - bw) / 2 if self.center else x
        by = y + 8 + (1 - a) * 10
        pulse = 0.5 + 0.5 * math.sin(t * 3.2)
        glow_r = 6 + 6 * pulse
        d.rounded_rectangle([bx - glow_r, by - glow_r, bx + bw + glow_r, by + bh + glow_r], bh // 2 + glow_r,
                            fill=rgba(VIOLET_L, 0.18 * a))
        d.rounded_rectangle([bx, by, bx + bw, by + bh], bh // 2, fill=rgba(VIOLET_D, a))
        d.rounded_rectangle([bx, by, bx + bw, by + bh], bh // 2, outline=rgba(GOLD_L, 0.8 * a), width=2)
        draw_tracked(d, bx + 48, by + (bh - 27) / 2 - 4, self.text, f, rgba(WHITE, a), 3.5)


class Spacer(Item):
    def __init__(self, h):
        self.h = h


class Panel:
    def __init__(self, t_in, t_out, x, w, items, y=None, yc=540, pad=46, r=40, dark=False, amt=0.42,
                 tint=(255, 251, 246), gap=12, drift=40):
        self.t_in, self.t_out, self.x, self.w, self.items = t_in, t_out, x, w, items
        self.pad, self.r, self.dark, self.amt, self.tint, self.gap, self.drift = pad, r, dark, amt, tint, gap, drift
        inner = w - 2 * pad
        ys, cur = [], pad
        for i, it in enumerate(items):
            hh = it.measure(inner)
            ys.append(cur)
            cur += hh + (gap if i < len(items) - 1 else 0)
        self.ys = ys
        self.h = int(cur + pad - 4)
        self.y = y if y is not None else int(yc - self.h / 2)
        for i, it in enumerate(items):
            if it.at is None:
                it.at = t_in + 0.25 + 0.12 * i

    def draw(self, frame, t):
        if t < self.t_in or t > self.t_out:
            return
        e = ease((t - self.t_in) / 0.75)
        out = clamp((self.t_out - t) / 0.45)
        a = e * out
        dy = (1 - e) * self.drift
        glass(frame, self.x, self.y + dy, self.w, self.h, self.r, a, self.tint, self.amt, self.dark)
        layer = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        inner = self.w - 2 * self.pad
        for it, iy in zip(self.items, self.ys):
            ia = min(ease((t - it.at) / 0.55), out)
            if ia <= 0.01 and not isinstance(it, (Chips, Rows, Checks)):
                continue
            it.draw(d, layer, self.pad, iy + (1 - ia) * 10 if not isinstance(it, (Chips, Rows, Checks)) else iy,
                    inner, max(ia, 0.0) if not isinstance(it, (Chips, Rows, Checks)) else out * e, t)
        layer.putalpha(scale_alpha(layer.getchannel("A"), a))
        frame.paste(layer, (int(self.x), int(round(self.y + dy))), layer)


# ───────────────────────── backgrounds ─────────────────────────
class Still:
    def __init__(self, path, z0=1.0, z1=1.08, c0=(0.5, 0.5), c1=(0.5, 0.5), crop=None):
        self.path, self.z0, self.z1, self.c0, self.c1, self.crop = path, z0, z1, c0, c1, crop
        self.img = None
        self.dur = 1.0

    def setup(self, dur):
        self.dur = dur

    def frame(self, local):
        if self.img is None:
            self.img = Image.open(self.path).convert("RGB")
            if self.crop:
                sw, sh = self.img.size
                c = self.crop
                self.img = self.img.crop((int(c[0] * sw), int(c[1] * sh), int(c[2] * sw), int(c[3] * sh)))
        u = local / max(self.dur, 0.1)
        sw, sh = self.img.size
        z = self.z0 + (self.z1 - self.z0) * u
        cx = (self.c0[0] + (self.c1[0] - self.c0[0]) * ease_io(u)) * sw
        cy = (self.c0[1] + (self.c1[1] - self.c0[1]) * ease_io(u)) * sh
        cw = min(sw, sh * 16 / 9) / z
        ch = cw * 9 / 16
        x0 = clamp(cx - cw / 2, 0, sw - cw)
        y0 = clamp(cy - ch / 2, 0, sh - ch)
        return self.img.transform((W, H), Image.EXTENT, (x0, y0, x0 + cw, y0 + ch), Image.BICUBIC)


class Clip:
    # the generated tour clip carries 100 px pillar-box bars; crop them and trim to 16:9
    def __init__(self, path, src_dur=8.0, z0=1.0, z1=1.06, crop="crop=1080:608:100:40"):
        self.path, self.src_dur, self.z0, self.z1, self.crop = path, src_dur, z0, z1, crop
        self.p, self.idx, self.last = None, -1, None

    def setup(self, dur):
        self.dur = dur
        self.factor = max(1.0, (dur + XF + 0.1) / self.src_dur)

    def _vf(self):
        return f"{self.crop},setpts={self.factor:.4f}*PTS,fps={FPS},scale={W}:{H}:flags=bicubic"

    def _zoom(self, img, local):
        z = self.z0 + (self.z1 - self.z0) * clamp(local / max(self.dur, 0.1), 0, 1.2)
        if z <= 1.001:
            return img
        cw, ch = W / z, H / z
        return img.transform((W, H), Image.EXTENT, ((W - cw) / 2, (H - ch) / 2, (W + cw) / 2, (H + ch) / 2), Image.BICUBIC)

    def frame(self, local):
        i = int(round(local * FPS))
        if self.p is None:
            self.p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", self.path, "-vf", self._vf(), "-f", "rawvideo",
                                       "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        while self.idx < i:
            buf = self.p.stdout.read(W * H * 3)
            if len(buf) < W * H * 3:
                break
            self.last = Image.frombytes("RGB", (W, H), buf)
            self.idx += 1
        return self._zoom(self.last, local)

    def frame_random(self, local):
        ts = local / self.factor
        buf = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", f"{min(ts, self.src_dur - 0.05):.3f}", "-i",
                                       self.path, "-frames:v", "1", "-vf", f"{self.crop},scale={W}:{H}:flags=bicubic", "-f",
                                       "rawvideo", "-pix_fmt", "rgb24", "-"])
        return self._zoom(Image.frombytes("RGB", (W, H), buf[:W * H * 3]), local)


class EndCard:
    def __init__(self, facts):
        self.f = facts
        self.base = None

    def setup(self, dur):
        self.dur = dur

    def _build(self):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H * 0.42) / (H * 0.75)) ** 2)
        c0, c1, c2 = np.array(DEEP2, np.float32), np.array(DEEP, np.float32), np.array(INK, np.float32)
        t1 = np.clip(r / 0.7, 0, 1)[..., None]
        t2 = np.clip((r - 0.7) / 0.6, 0, 1)[..., None]
        img = c0 * (1 - t1) + c1 * t1
        img = img * (1 - t2) + c2 * t2
        self.base = Image.fromarray(img.clip(0, 255).astype(np.uint8), "RGB")
        # zodiac ring
        R = 900
        ring = Image.new("RGBA", (R, R), (0, 0, 0, 0))
        d = ImageDraw.Draw(ring)
        d.ellipse([20, 20, R - 20, R - 20], outline=rgba(GOLD, 0.35), width=2)
        d.ellipse([70, 70, R - 70, R - 70], outline=rgba(GOLD, 0.22), width=1)
        d.ellipse([120, 120, R - 120, R - 120], outline=rgba(GOLD, 0.18), width=1)
        gf = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 34)
        for k in range(12):
            ang = math.radians(k * 30 - 90 + 15)
            gx, gy = R / 2 + math.cos(ang) * (R / 2 - 45), R / 2 + math.sin(ang) * (R / 2 - 45)
            ch = chr(0x2648 + k)
            d.text((gx, gy), ch, font=gf, fill=rgba(GOLD_L, 0.5), anchor="mm")
            a2 = math.radians(k * 30 - 90)
            d.line([(R / 2 + math.cos(a2) * (R / 2 - 70), R / 2 + math.sin(a2) * (R / 2 - 70)),
                    (R / 2 + math.cos(a2) * (R / 2 - 20), R / 2 + math.sin(a2) * (R / 2 - 20))], fill=rgba(GOLD, 0.35), width=1)
        self.ring = ring
        crest = Image.open(pub("uap-crest-v1.png")).convert("RGBA")
        ch_ = 250
        self.crest = crest.resize((int(crest.width * ch_ / crest.height), ch_), Image.LANCZOS)
        halo = Image.new("L", (520, 520), 0)
        ImageDraw.Draw(halo).ellipse([110, 110, 410, 410], fill=150)
        self.halo = halo.filter(ImageFilter.GaussianBlur(60))

    def frame(self, local):
        if self.base is None:
            self._build()
        img = self.base.copy()
        rot = self.ring.rotate(-local * 4, resample=Image.BICUBIC)
        img.paste(rot, (int(W / 2 - self.ring.width / 2), int(H * 0.40 - self.ring.height / 2)), rot)
        a0 = ease((local - 0.15) / 0.8)
        img.paste(Image.new("RGB", self.halo.size, GOLD), (int(W / 2 - 260), 225 - 260 + 30), scale_alpha(self.halo, 0.35 * a0))
        cr = self.crest
        img.paste(cr, (int(W / 2 - cr.width / 2), 70 + int((1 - a0) * 20)), scale_alpha(cr.getchannel("A"), a0))
        d = ImageDraw.Draw(img, "RGBA")
        a1 = ease((local - 0.45) / 0.7)
        f = CIN(66, "Bold")
        tx = "UNIVERSITY OF ASTRO PROPHECIES"
        tw = tracked_width(tx, f, 5)
        draw_tracked(d, W / 2 - tw / 2, 344, tx, f, rgba(GOLD_L, a1), 5)
        a2 = ease((local - 0.75) / 0.7)
        df = DEVA(42)
        d.text((W / 2 - df.getlength(self.f.motto) / 2, 452), self.f.motto, font=df, fill=rgba(LILAC, a2))
        cf = CORI(40)
        d.text((W / 2 - cf.getlength(self.f.motto_en) / 2, 522), self.f.motto_en, font=cf, fill=rgba(GOLD_L, a2))
        a3 = ease((local - 1.6) / 0.8)
        disc = ("Certificates and diplomas are not degrees and are not UGC or government recognised.  "
                "\u00b7  Presenter is AI-generated.")
        sf = SANS(22)
        d.text((W / 2 - sf.getlength(disc) / 2, 1022), disc, font=sf, fill=rgba(LILAC, 0.85 * a3))
        return img


def end_panel(facts, t0):
    return Panel(t0 + 1.1, t0 + END + 1, 560, 800, [
        Kicker("Admissions open \u00b7 weekend batches", GOLD_L, 22),
        Body("Apply online \u2014 nothing is charged on the website. Admissions confirms your seat by email.",
             28, (245, 240, 255), center=False),
        Body(facts.email, 32, GOLD_L, weight="SemiBold"),
    ], y=628, dark=True, amt=0.10, tint=(255, 255, 255))


# ───────────────────────── atmosphere ─────────────────────────
class Atmos:
    def __init__(self, seed=7):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W / 2) / (W * 0.72)) ** 2 + ((yy - H / 2) / (H * 0.78)) ** 2)
        self.vig = (1 - 0.30 * np.clip(r - 0.35, 0, 1) ** 1.4)[..., None].astype(np.float32)
        gx = np.linspace(-1, 1, W + 600, dtype=np.float32)[None, :]
        gy = np.linspace(-1, 1, H, dtype=np.float32)[:, None]
        blob = np.exp(-((gx / 0.32) ** 2 + ((gy + 0.55) / 0.7) ** 2))
        self.glow = (blob[..., None] * np.array([1.0, 0.78, 0.45], np.float32)[None, None, :]).astype(np.float32)
        rnd = random.Random(seed)
        self.parts = [(rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(-9, 9), rnd.uniform(-16, -4),
                       rnd.uniform(0.8, 3.2), rnd.uniform(0, 6.28), rnd.uniform(0.5, 1.6)) for _ in range(70)]
        self.sprites = {}

    def sprite(self, r):
        k = round(r * 2) / 2
        if k not in self.sprites:
            s = int(k * 6) + 4
            m = Image.new("L", (s, s), 0)
            ImageDraw.Draw(m).ellipse([s / 2 - k, s / 2 - k, s / 2 + k, s / 2 + k], fill=255)
            self.sprites[k] = m.filter(ImageFilter.GaussianBlur(k * 0.9))
        return self.sprites[k]

    def apply(self, img, t, warm=True):
        arr = np.asarray(img, np.float32)
        if warm:
            off = int(300 + 300 * math.sin(t * 0.22))
            g = self.glow[:, off:off + W]
            arr = 255 - (255 - arr) * (1 - g * 0.22)
        arr = arr * self.vig
        img = Image.fromarray(arr.clip(0, 255).astype(np.uint8), "RGB")
        dust = Image.new("RGB", (8, 8), (255, 236, 196))
        for (x, y, vx, vy, r, ph, sp) in self.parts:
            px = (x + vx * t + 14 * math.sin(t * 0.4 + ph)) % W
            py = (y + vy * t) % H
            tw = 0.35 + 0.65 * (0.5 + 0.5 * math.sin(t * sp + ph))
            sm = self.sprite(r)
            if dust.size != sm.size:
                dust = Image.new("RGB", sm.size, (255, 236, 196))
            img.paste(dust, (int(px), int(py)), scale_alpha(sm, 0.55 * tw))
        return img


class Brand:
    def __init__(self):
        crest = Image.open(pub("uap-crest-v1.png")).convert("RGBA")
        self.crest = crest.resize((int(crest.width * 58 / crest.height), 58), Image.LANCZOS)
        self.f = CIN(19, "Bold")
        self.text = "UNIVERSITY OF ASTRO PROPHECIES"
        self.w = int(tracked_width(self.text, self.f, 3.2)) + self.crest.width + 64
        self.h = 82

    def draw(self, frame, t, t_end):
        a = ease((t - 0.3) / 0.8) * clamp((t_end - t) / 0.5)
        if a <= 0.01:
            return
        x, y = 44, 38
        glass(frame, x, y, self.w, self.h, 41, a, amt=0.46)
        cr = self.crest
        frame.paste(cr, (x + 16, y + 12), scale_alpha(cr.getchannel("A"), a))
        d = ImageDraw.Draw(frame, "RGBA")
        draw_tracked(d, x + 16 + cr.width + 16, y + 28, self.text, self.f, rgba(DEEP, a), 3.2)


# ───────────────────────── video specs ─────────────────────────
def T(v):
    return LEAD + v


def spec(n, F):
    welcome, chart, live, certh = src("welcome.png"), src("chart.png"), src("live.png"), src("cert.png")
    tour = src("tour.mp4")
    C = lambda s: pub(f"courses/{s}-v1.webp")  # noqa: E731
    morning, evening = F.batches["morning"], F.batches["evening"]

    if n == 1:
        vo = src("vo1.mp3")
        d = duration(vo)
        cta_end = T(d) + 0.7
        scenes = [
            (0, Still(welcome, 1.0, 1.07, (0.42, 0.5), (0.36, 0.47))),
            (T(7.9), Clip(tour)),
            (T(16.9), Still(C("vastu-shastra"), 1.03, 1.12, (0.55, 0.5), (0.48, 0.45))),
            (T(19.4), Still(C("palmistry-face-reading"), 1.12, 1.03, (0.45, 0.45), (0.5, 0.5))),
            (T(21.9), Still(C("lal-kitab-remedies"), 1.03, 1.12, (0.5, 0.5), (0.6, 0.45))),
            (T(24.4), Still(C("tarot-astrology"), 1.1, 1.02, (0.4, 0.5), (0.45, 0.5))),
            (T(27.1), Still(chart, 1.0, 1.08, (0.42, 0.55), (0.38, 0.6))),
            (T(36.6), Still(live, 1.0, 1.08, (0.45, 0.5), (0.42, 0.45))),
            (T(45.3), Still(certh, 1.0, 1.1, (0.38, 0.45), (0.32, 0.42))),
            (T(50.2), Still(welcome, 1.16, 1.02, (0.3, 0.42), (0.4, 0.5))),
            (cta_end, EndCard(F)),
        ]
        subj = ["Vedic Astrology", "Western Natal Charts", "Nakshatras", "Panchang", "Vastu Shastra",
                "Palmistry & Face Reading", "Numerology", "Lal Kitab & Remedies", "Tarot with Astrology",
                "Transits & Dashas", "Matchmaking", "Muhurta", "Medical Astrology", "Financial & Mundane",
                "Divisional Charts", "Birth Time Rectification"]
        ats = [13.9, 14.3, 15.0, 16.1, 17.2, 18.4, 19.7, 21.2, 23.2] + [25.0 + 0.12 * i for i in range(7)]
        panels = [
            Panel(T(0.6), T(7.6), 1090, 700, [
                Kicker("Welcome to"), Title(["University of", "Astro Prophecies"], 62), Divider(),
                Deva(F.motto, 46), Italic(F.motto_en, 40)]),
            Panel(T(8.6), T(26.9), 1150, 680, [
                Kicker("What you can study"), Big("16", ["subjects,", "one university"]),
                Chips2(subj, [T(a) for a in ats])], y=128),
            Panel(T(27.5), T(36.3), 1150, 680, [
                Kicker("Three ways to study"),
                Tier("Certificate", F.weeks_range("certificate"), "Beginner \u00b7 Intermediate \u00b7 Expert", T(27.6)),
                Tier("Diploma", F.months_range("diploma"), "Professional level", T(32.4)),
                Tier("PG Diploma", F.months_range("pg-diploma"), "Postgraduate level", T(34.8))]),
            Panel(T(36.9), T(45.0), 1180, 640, [
                Kicker("Live \u00b7 weekends only"), Title(["Saturday & Sunday"], 46),
                Rows([("Morning batch", morning, T(39.9)), ("Evening batch", evening, T(40.3))]),
                Body("One hour each day \u00b7 a recording after every class", 27, at=T(41.8))], y=64),
            Panel(T(45.6), T(50.0), 1250, 590, [
                Kicker("Assessment \u00b7 certificate"), Title(["Your name,", "your certificate"], 44),
                Picture(Image.open(src("sample_cert.png")).convert("RGB"), 470, at=T(46.4))]),
            Panel(T(50.6), cta_end + 0.3, 1130, 680, [
                Kicker("Admissions open"), Title(["Your seat", "is waiting"], 70),
                Body("Choose your course and apply online. Nothing is charged on the website \u2014 admissions "
                     "confirms your seat by email.", 28),
                Button("Apply today", at=T(51.8))]),
        ]
        return dict(slug="uap-promo-01-tour-v1", vo=vo, music="music_classical.mp3", moff=0.0, scenes=scenes,
                    panels=panels, cta_end=cta_end, poster=T(4.2))

    if n == 2:
        vo = src("vo2.mp3")
        d = duration(vo)
        cta_end = T(d) + 0.7
        scenes = [
            (0, Still(chart, 1.06, 1.0, (0.45, 0.5), (0.42, 0.5))),
            (T(3.4), Still(C("transits-dasha"), 1.02, 1.1, (0.55, 0.5), (0.6, 0.48))),
            (T(10.7), Still(C("synastry-matchmaking"), 1.1, 1.02, (0.45, 0.45), (0.4, 0.5))),
            (T(19.75), Still(live, 1.0, 1.08, (0.45, 0.5), (0.4, 0.45))),
            (T(27.8), Clip(tour, z0=1.04, z1=1.0)),
            (T(36.0), Still(welcome, 1.14, 1.02, (0.3, 0.42), (0.4, 0.5))),
            (cta_end, EndCard(F)),
        ]
        panels = [
            Panel(T(0.4), T(3.2), 1160, 660, [Kicker("A question I hear often"), Title(["Why learn", "astrology?"], 72)]),
            Panel(T(3.7), T(10.5), 110, 640, [
                Big("01", ["Patience"]), Divider(),
                Italic("Understand cycles, timing \u2014 and your own nature.", 44, at=T(6.6))]),
            Panel(T(11.0), T(19.5), 1160, 660, [
                Big("02", ["Help those", "you love"]),
                Checks([("Read a family chart", T(14.8)), ("Choose a good muhurta", T(16.7)),
                        ("Guide them with care", T(18.9))])]),
            Panel(T(20.0), T(27.6), 1180, 640, [
                Big("03", ["A calling"]),
                Chips2(["Consultant", "Teacher", "Researcher"], [T(23.2), T(25.3), T(26.4)], size=30),
                Body("Where it leads depends on your own practice. No income is promised.", 22, at=T(23.6))], y=64),
            Panel(T(28.1), T(35.8), 1180, 640, [
                Kicker("At our university"), Title(["Learn it properly"], 48),
                Checks([("Step by step", T(30.9)), ("From practising astrologers", T(32.2)),
                        ("With a clear syllabus", T(34.1))])], y=120),
            Panel(T(36.3), cta_end + 0.3, 1130, 680, [
                Kicker("Begin this weekend"), Title(["Enrol at the", "University of", "Astro Prophecies"], 54),
                Button("Apply online", at=T(38.4))]),
        ]
        return dict(slug="uap-promo-02-why-v1", vo=vo, music="music_classical.mp3", moff=92.0, scenes=scenes,
                    panels=panels, cta_end=cta_end, poster=T(2.4))

    if n == 3:
        vo = src("vo3.mp3")
        d = duration(vo)
        cta_end = T(d) + 0.7
        scenes = [
            (0, Still(pub("hall-v1.webp"), 1.0, 1.08, (0.4, 0.55), (0.35, 0.6))),
            (T(4.0), Still(C("vedic-astrology-foundations"), 1.03, 1.11, (0.5, 0.5), (0.45, 0.45))),
            (T(7.2), Still(C("nakshatras-lunar-mansions"), 1.1, 1.02, (0.5, 0.45), (0.5, 0.5))),
            (T(10.4), Still(C("western-natal-chart"), 1.03, 1.11, (0.45, 0.5), (0.5, 0.45))),
            (T(13.6), Still(C("muhurta-electional"), 1.1, 1.02, (0.55, 0.5), (0.5, 0.5))),
            (T(16.9), Still(C("diploma-vedic-astrology"), 1.03, 1.1, (0.5, 0.5), (0.45, 0.45))),
            (T(19.7), Still(C("diploma-vastu-numerology-palmistry"), 1.1, 1.02, (0.5, 0.45), (0.5, 0.5))),
            (T(22.5), Still(C("diploma-predictive-remedial"), 1.03, 1.1, (0.5, 0.5), (0.55, 0.5))),
            (T(25.3), Still(C("pg-diploma-jyotish-vastu"), 1.02, 1.12, (0.45, 0.5), (0.4, 0.45))),
            (T(31.0), Still(C("pg-diploma-astrological-counselling"), 1.12, 1.02, (0.5, 0.45), (0.5, 0.5))),
            (T(36.6), Still(src("coursepage.png"), 1.0, 1.1, (0.5, 0.35), (0.56, 0.5), crop=(0.155, 0.0, 1.0, 0.82))),
            (T(43.3), Still(certh, 1.0, 1.1, (0.38, 0.45), (0.32, 0.42))),
            (cta_end, EndCard(F)),
        ]
        panels = [
            Panel(T(0.4), T(3.8), 1160, 660, [Kicker("The courses"), Title(["In under", "a minute"], 72)]),
            Panel(T(4.3), T(16.6), 1150, 680, [
                Kicker("Certificates"), Big("16", ["certificate", "courses"]),
                Rows([("Duration", F.weeks_range("certificate"), T(6.7)),
                      ("Levels", "Beginner \u00b7 Intermediate \u00b7 Expert", T(9.0))], 27),
                Price(F.fee_range("certificate"), "per course \u00b7 fixed fee", at=T(12.6))]),
            Panel(T(17.2), T(25.0), 1150, 680, [
                Kicker("Professional diplomas"), Big("3", ["diplomas"]),
                Checks([("Vedic Astrology", T(18.9)), ("Vastu, Numerology & Palmistry", T(20.0)),
                        ("Predictive & Remedial Astrology", T(22.2))], 29),
                Rows([("Duration", F.months_range("diploma"), T(23.2))], 27),
                Price(F.fee_range("diploma"), "set by duration", 62, at=T(23.6))]),
            Panel(T(25.6), T(36.3), 1150, 680, [
                Kicker("Postgraduate level"), Big("2", ["PG diplomas"]),
                Rows([("Duration", F.months_range("pg-diploma"), T(28.6))], 27),
                Checks([("Jyotish & Vastu", T(31.4)), ("Astrological Counselling & Research", T(33.0))], 29),
                Price(F.fee_range("pg-diploma"), "per diploma", 62, at=T(29.4))]),
            Panel(T(36.9), T(43.0), 90, 660, [
                Kicker("On every course page"),
                Chips2(["Syllabus", "Hours", "Timetable", "Fee", "Sample certificate"],
                       [T(37.3), T(38.9), T(40.1), T(40.9), T(41.6)], size=32)], y=770),
            Panel(T(43.6), cta_end + 0.3, 1150, 660, [
                Kicker("Find your course"), Title(["The one that", "calls you"], 64), Button("Apply today", at=T(45.0))]),
        ]
        return dict(slug="uap-promo-03-courses-v1", vo=vo, music="music_classical.mp3", moff=30.0, scenes=scenes,
                    panels=panels, cta_end=cta_end, poster=T(14.0))

    if n == 4:
        vo = src("vo4.mp3")
        d = duration(vo)
        cta_end = T(d) + 0.7
        scenes = [
            (0, Still(live, 1.0, 1.08, (0.45, 0.5), (0.4, 0.45))),
            (T(5.6), Clip(tour)),
            (T(13.8), Still(chart, 1.0, 1.08, (0.42, 0.55), (0.38, 0.6))),
            (T(21.3), Still(welcome, 1.16, 1.02, (0.3, 0.42), (0.4, 0.5))),
            (cta_end, EndCard(F)),
        ]
        panels = [
            Panel(T(0.3), T(5.4), 1180, 640, [Big("2", ["hours", "a week"], 170), Italic("That is all it takes.", 44, at=T(2.0))], y=70),
            Panel(T(5.9), T(13.6), 1180, 640, [
                Kicker("Live \u00b7 Saturday & Sunday"), Title(["One hour", "each day"], 52),
                Rows([("Morning batch", morning, T(9.4)), ("Evening batch", evening, T(10.4))])], y=110),
            Panel(T(14.1), T(21.1), 1150, 680, [
                Kicker("Fixed fees"), Price("from " + F.min_fee(), "", 84, at=T(14.6)),
                Checks([("Nothing charged online", T(16.6)), ("Seat confirmed by email", T(18.6))])]),
            Panel(T(21.6), cta_end + 0.3, 1130, 680, [
                Deva(F.motto, 50), Italic(F.motto_en, 42), Divider(), Title(["Enrol today"], 66),
                Button("Apply online", at=T(25.0))]),
        ]
        return dict(slug="uap-promo-04-weekend-v1", vo=vo, music="bright.mp3", moff=0.0, scenes=scenes,
                    panels=panels, cta_end=cta_end, poster=T(2.6))
    raise SystemExit(f"unknown video {n}")


# ───────────────────────── renderer ─────────────────────────
class Renderer:
    def __init__(self, s, facts):
        self.s = s
        self.scenes = s["scenes"]
        self.total = s["cta_end"] + END
        for i, (st, bg) in enumerate(self.scenes):
            en = self.scenes[i + 1][0] if i + 1 < len(self.scenes) else self.total
            bg.setup(en - st)
        self.panels = s["panels"] + [end_panel(facts, s["cta_end"])]
        self.atmos = Atmos()
        self.brand = Brand()
        self.random_access = False

    def bg(self, k, t):
        st, bg = self.scenes[k]
        local = t - st
        if self.random_access and isinstance(bg, Clip):
            return bg.frame_random(local)
        return bg.frame(local)

    def frame(self, t):
        k = max(i for i, (st, _) in enumerate(self.scenes) if st <= t + 1e-6)
        img = self.bg(k, t)
        local = t - self.scenes[k][0]
        if k > 0 and local < XF:
            prev = self.bg(k - 1, t)
            img = Image.blend(prev, img, ease_io(local / XF))
        # keep atmosphere on every frame; the end card gets a softer glow
        warm = not isinstance(self.scenes[k][1], EndCard)
        img = self.atmos.apply(img, t, warm)
        for p in self.panels:
            p.draw(img, t)
        self.brand.draw(img, t, self.s["cta_end"] + 0.2)
        # fade from / to black
        fade = min(ease(t / 0.5), clamp((self.total - t) / 0.6))
        if fade < 0.999:
            img = Image.blend(Image.new("RGB", (W, H), (10, 4, 20)), img, fade)
        return img


def render(n, facts, check=None):
    s = spec(n, facts)
    R = Renderer(s, facts)
    if check:
        R.random_access = True
        os.makedirs(CHECK_DIR, exist_ok=True)
        for t in check:
            p = os.path.join(CHECK_DIR, f"v{n}_{t:05.1f}.jpg")
            R.frame(t).save(p, quality=86)
            print(p)
        return
    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, s["slug"] + ".mp4")
    total = R.total
    nfr = int(round(total * FPS))
    mus = src(s["music"])
    e = s["cta_end"]
    afilter = (
        f"[1:a]aresample=48000,aformat=channel_layouts=stereo,adelay={int(LEAD * 1000)}:all=1,volume=1.0[v];"
        f"[2:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start={s['moff']}:duration={total:.3f},"
        f"asetpts=PTS-STARTPTS,volume='0.15+0.35*min(max((t-{e:.2f})/1.2\\,0)\\,1)':eval=frame,"
        f"afade=t=in:d=1.2,afade=t=out:st={total - 2.2:.2f}:d=2.2[m];"
        f"[v][m]amix=inputs=2:normalize=0:duration=longest,atrim=duration={total:.3f},loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,alimiter=limit=0.95[a]"
    )
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", s["vo"], "-i", mus, "-filter_complex", afilter, "-map", "0:v", "-map", "[a]",
           "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-maxrate", "6M", "-bufsize", "12M",
           "-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart",
           "-c:a", "aac", "-b:a", "160k", "-t", f"{total:.3f}", out]
    enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    poster_i = int(s["poster"] * FPS)
    for i in range(nfr):
        t = i / FPS
        img = R.frame(t)
        if i == poster_i:
            img.resize((1280, 720), Image.LANCZOS).save(os.path.join(OUT, s["slug"] + ".webp"), "WEBP", quality=82)
        enc.stdin.write(img.tobytes())
        if i % (FPS * 5) == 0:
            print(f"[v{n}] {t:5.1f}/{total:.1f}s", flush=True)
    enc.stdin.close()
    if enc.wait() != 0:
        raise SystemExit(f"ffmpeg failed for video {n}")
    print("wrote", out)


def main():
    args = sys.argv[1:]
    check = None
    if "--check" in args:
        i = args.index("--check")
        check = [float(x) for x in args[i + 1].split(",")]
        args = args[:i] + args[i + 2:]
    nums = [int(a) for a in args] or [1, 2, 3, 4]
    facts = Facts()
    for n in nums:
        render(n, facts, check)


if __name__ == "__main__":
    main()
