#!/usr/bin/env python3
"""
Astro Prophecies - six home-page films (traditional astrologer look).

Renders 1280x720 / 30 fps H.264 + AAC films into public/films/ plus, for each:
  <id>.webp       16:9 poster (with the glass panel showing)
  <id>-card.webp  landscape (3:2) card picture used by the home-page crawl
Films: 01 about, 02 software, 03 panchang, 04 famous, 05 consult, 06 university, 07 countries & states, 08 combination finder.
Scenes may carry a 5th item, a camera move (z0, z1, focus start, focus end) for close and far shots.

Each film has three scenes. A scene is one still (slow push-in), one voice-over clip
and one frosted glass panel whose points appear while the host speaks. Scene length
follows the length of its voice clip, so the picture never drifts from the words.
Fees and durations in film 06 are parsed from the university data files (make_promos.Facts).

Usage: python3 scripts/promo/make_home_films.py [1 2 ...]
Inputs are read from $HF_CACHE (default /tmp/hf/cache): hpN_a/b/c.png (scene stills),
hpN_1/2/3.mp3 (voice clips), bgm.mp3. Fonts from $UAP_FONTS (Cinzel-VF, CormorantGaramond-Italic-VF, SourceSans3-VF).
"""
import math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

W, H, FPS = 1280, 720, 30
XF, LEAD, TAIL, END = 0.6, 0.7, 0.9, 4.5
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(APP, "public", "films")
CACHE = os.environ.get("HF_CACHE", "/tmp/hf/cache")
FONTS = os.environ.get("UAP_FONTS", "/tmp/uapvid/fonts")
BRAND = os.path.join(APP, "public", "brand")

MAROON, MAROON_D, GOLD, GOLD_L, IVORY, SAFF = (90, 20, 32), (46, 8, 18), (201, 162, 75), (233, 211, 150), (255, 249, 239), (242, 107, 29)
VIOLET_D, VIOLET = (42, 18, 89), (124, 58, 237)

# Colour scheme per film: panel tint, accent, bar, end-card gradient top/bottom (no blue or indigo).
TH = {
    "maroon":   dict(tint=MAROON_D, accent=GOLD_L, bar=SAFF, top=MAROON, bot=MAROON_D),
    "saffron":  dict(tint=(74, 30, 6), accent=(255, 205, 130), bar=SAFF, top=(168, 70, 12), bot=(52, 20, 4)),
    "emerald":  dict(tint=(6, 46, 34), accent=(150, 230, 190), bar=(46, 170, 120), top=(11, 90, 66), bot=(4, 32, 24)),
    "rose":     dict(tint=(58, 11, 33), accent=(246, 180, 205), bar=(214, 80, 130), top=(122, 29, 69), bot=(42, 8, 24)),
    "marigold": dict(tint=(70, 46, 0), accent=(255, 224, 120), bar=(255, 190, 30), top=(176, 118, 8), bot=(56, 36, 2)),
    "violet":   dict(tint=VIOLET_D, accent=GOLD_L, bar=VIOLET, top=VIOLET_D, bot=(24, 8, 54)),
}

sys.path.insert(0, HERE)


def uni_facts():
    import make_promos as mp
    return mp.Facts()


def films():
    f = uni_facts()
    return [
        dict(id="home-film-v3-01-about", n=1, tag="ABOUT US", title="Welcome to Astro Prophecies", line="Our mission, and everything we have built for you.",
             card=("hp1_a", 0), scenes=[
                 ("hp1_a", "OUR MISSION", "Astrology for the whole world", ["Spread the knowledge of astrology across the globe", "Guidance for life's questions and good events", "Clear, honest and respectful, never fear"]),
                 ("hp1_b", "WHAT YOU WILL FIND", "A home for every seeker", ["Free Kundli and divisional charts", "Daily Panchang and Muhurta", "Software, Library and Famous Charts"]),
                 ("hp1_c", "GUIDANCE FOR YOU", "Someone to turn to", ["Ask an AI astrologer", "Request a human astrologer", "Remedies and learning in one place"]),
             ], end=("Astrology is a guide, not a guarantee.", "Welcome home."), theme="saffron"),
        dict(id="home-film-v3-02-software", n=2, tag="SOFTWARE", title="The astrology workshop on your screen", line="Jyotish Studio and ten more studios, explained.",
             card=("hp2_a", 0), scenes=[
                 ("hp2_a", "JYOTISH STUDIO", "Your Kundli, in full", ["D1 Rasi, D9 Navamsa and Chalit side by side", "All 16 divisional charts", "Planet degrees with nakshatra and pada"]),
                 ("hp2_b", "GO DEEPER", "Dashas, chakras, yogas", ["13 dasha systems, five levels deep", "10 chakras", "Vedic and Tajik yogas"]),
                 ("hp2_c", "ELEVEN STUDIOS", "Choose your tradition", ["Match Making, Prashna, KP and Nadi", "Numerology, Vastu and Tarot", "Western, Chinese BaZi and Hellenistic"]),
             ], end=("Real astronomy. Your charts, saved.", "Learn, practise and explore."), theme="emerald"),
        dict(id="home-film-v3-03-panchang", n=3, tag="PANCHANG", title="The Panchang in depth", line="Five limbs, daily timings, Choghadiya and Hora.",
             card=("hp3_a", 0), scenes=[
                 ("hp3_a", "PANCHANG MEANS FIVE LIMBS", "The quality of the day", ["Tithi: the lunar day", "Vara: the weekday and its lord", "Nakshatra: the Moon's star, with pada", "Yoga and Karana: the finer timing"]),
                 ("hp3_b", "CALCULATED LIVE", "For your city", ["Sunrise, sunset, moonrise, moonset", "When each limb ends, to the minute", "Rahu Kalam, Gulika, Yamaganda, Abhijit"]),
                 ("hp3_c", "CHOOSE YOUR TIME", "Good hours at a glance", ["Choghadiya with a colour key", "Planetary Hora, hour by hour", "Any date, any city"]),
             ], end=("Choose time wisely.", "Panchang and Muhurta."), theme="maroon"),
        dict(id="home-film-v3-04-famous", n=4, tag="FAMOUS CHARTS", title="Famous Charts for study and research", line="Twenty-five historical charts, sources and ratings.",
             card=("hp4_a", 0), scenes=[
                 ("hp4_a", "A STUDY ROOM", "25 historical charts", ["Leaders, Thinkers and Scientists", "Spiritual Teachers, Arts and Letters", "Film Stars, all no longer living"]),
                 ("hp4_b", "INSIDE EACH CHART", "Facts, with sources", ["Rasi and divisional charts, planets, yogas", "Strengths and life events", "Source and an A, B or C reliability rating"]),
                 ("hp4_c", "LEARN BY COMPARING", "Research, not prediction", ["Test yogas against real lives", "Compare a chart with a biography", "Facts only. No predictions about anyone"]),
             ], end=("History, and learning.", "Start with a story you know."), theme="rose"),
        dict(id="home-film-v3-05-consult", n=5, tag="CONSULT", title="Consult: AI or Human Astrologer", line="Two ways to talk about what is on your mind.",
             card=("hp5_a", 0), scenes=[
                 ("hp5_a", "BEGIN", "Tell us what matters", ["Your birth details", "Up to three topics: marriage, career, health", "Then choose your path"]),
                 ("hp5_b", "PATH ONE", "Ask AI Astrologer", ["Reads your own chart", "Answers in your language, any hour", "Free questions every day when signed in"]),
                 ("hp5_c", "PATH TWO", "Ask Human Astrologer", ["Verified astrologers", "Send a request and join the queue", "Live sessions opening soon"]),
             ], end=("Guidance, not guarantees.", "Never a replacement for medical or legal advice."), theme="marigold"),
        dict(id="home-film-v3-06-university", n=6, tag="UNIVERSITY", title="Learn astrology at the University", line="Subjects, durations, hands-on charts and your certificate.",
             card=("hp6_a", 0), scenes=[
                 ("hp6_a", "OUR AGENDA", "Train the masses", ["Teach astrology properly, with patience", "Every age and every background", "Learn it, and use it to help others"]),
                 ("hp6_b", "16 SUBJECTS, LIVE CLASSES", "Duration of each course", [f"Certificate: {f.weeks_range('certificate')}", f"Diploma: {f.weeks_range('diploma')}", f"PG Diploma: {f.weeks_range('pg-diploma')}", "Live on Saturday and Sunday, 1 hour each"]),
                 ("hp6_c", "WHAT YOU GET", "Knowledge, practice, proof", ["Structured knowledge, step by step", "Hands-on work with real charts", "A certificate after the assessment", f"Fixed fees from {f.min_fee()}"]),
             ], end=("तमसो मा ज्योतिर्गमय", "Lead me from darkness to light."), theme="violet",
             foot="Certificates and diplomas are not degrees and are not UGC or government recognised."),
        dict(id="home-film-v3-07-nations", n=7, tag="COUNTRIES & STATES", title="Horoscopes of countries and states", line="21 countries and 26 Indian states, with sources and ratings.",
             card=("hp7_a", 0), scenes=[
                 ("hp7_a", "A NEW GALLERY", "Every nation has a chart", ["21 countries and 26 Indian states", "Public-record founding dates", "Free to open, compare and save"], dict(z=(1.0, 1.28), f0=(0.34, 0.42), f1=(0.27, 0.46))),
                 ("hp7_b", "ON THE BIG SCREEN", "Time known, time unknown", ["India, China and Israel: a recorded time, so the Lagna is shown", "Others: date only, so the Lagna is withheld", "Honest about what the record says"], dict(z=(1.12, 1.0), f0=(0.30, 0.5), f1=(0.42, 0.5))),
                 ("hp7_c", "ON THE GLASS BOARD", "Source and rating on every chart", ["A link to the public source", "A reliability rating: A, B or C", "Facts only. No predictions about any country"], dict(z=(1.0, 1.4), f0=(0.46, 0.45), f1=(0.5, 0.36))),
                 ("hp7_d", "YOUR TURN", "Open, compare, learn", ["Compare two nations side by side", "Read history through the planets", "Report a correction any time"], dict(z=(1.35, 1.0), f0=(0.25, 0.42), f1=(0.4, 0.5))),
             ], end=("Countries and states, in one place.", "Facts and sources, never predictions."), theme="emerald"),
        dict(id="home-film-v3-08-finder", n=8, tag="COMBINATION FINDER", title="Combination Finder: when will it happen?", line="Find the exact date and time a planetary combination occurs.",
             card=("hp8_a", 0), scenes=[
                 ("hp8_a", "THE QUESTION", "We know the yoga. But when?", ["A combination of planets and aspects is known", "Its result is known", "When it forms in transit is not"], dict(z=(1.28, 1.0), f0=(0.28, 0.48), f1=(0.40, 0.5))),
                 ("hp8_b", "AN EXAMPLE", "Write the condition", ["Jupiter aspecting the 7th house", "Saturn in the same sign", "Ask: when will this occur in transit?"], dict(z=(1.0, 1.35), f0=(0.42, 0.45), f1=(0.46, 0.42))),
                 ("hp8_c", "THE FINDER", "Choose, then find", ["Planet, sign, nakshatra and house", "Conjunction, aspect and more", "A list of dates and times that match"], dict(z=(1.32, 1.04), f0=(0.28, 0.5), f1=(0.38, 0.5))),
                 ("hp8_d", "FOR ASTROLOGERS", "Time saved, events tested", ["Check muhurta and past events", "No more guessing from tables", "Guidance, not a guarantee"], dict(z=(1.0, 1.3), f0=(0.35, 0.45), f1=(0.27, 0.45))),
             ], end=("Find the moment, not just the combination.", "Astrology is guidance, not a guarantee."), theme="maroon"),
    ]


_F = {}


def font(file, size, var=None):
    k = (file, size, var)
    if k not in _F:
        f = ImageFont.truetype(os.path.join(FONTS, file), size, layout_engine=ImageFont.Layout.RAQM)
        if var:
            f.set_variation_by_name(var)
        _F[k] = f
    return _F[k]


CIN = lambda s, v="Bold": font("Cinzel-VF.ttf", s, v)
COR = lambda s, v="Medium Italic": font("CormorantGaramond-Italic-VF.ttf", s, v)
SANS = lambda s, v="Medium": font("SourceSans3-VF.ttf", s, v)
DEVA = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf", s) if os.path.exists("/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf") else CIN(s)


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def ease_io(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def ease(x):
    return 1 - (1 - clamp(x)) ** 3


def duration(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))


def wrap(text, f, width):
    out, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if f.getlength(t) <= width or not cur:
            cur = t
        else:
            out.append(cur); cur = w
    if cur:
        out.append(cur)
    return out


def tracked(d, x, y, text, f, fill, tr):
    for ch in text:
        d.text((x, y), ch, font=f, fill=fill)
        x += f.getlength(ch) + tr
    return x


def rr(w, h, r):
    m = Image.new("L", (w * 2, h * 2), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w * 2 - 1, h * 2 - 1], r * 2, fill=255)
    return m.resize((w, h), Image.LANCZOS)


class Panel:
    """Static content of one glass panel, pre-rendered; glass is composited per frame."""
    PW = 500

    def __init__(self, eyebrow, head, bullets, theme):
        self.theme = theme
        pad = 34
        iw = self.PW - 2 * pad
        hf, bf = CIN(31), SANS(23)
        self.head_lines = wrap(head, hf, iw)
        self.blines = [wrap(b, bf, iw - 30) for b in bullets]
        h = pad + 22 + 14 + len(self.head_lines) * 40 + 10 + 3 + 18
        self.b_y = []
        for bl in self.blines:
            self.b_y.append(h)
            h += len(bl) * 29 + 14
        self.h = h + pad - 8
        self.eyebrow, self.pad, self.hf, self.bf, self.bullets = eyebrow, pad, hf, bf, bullets
        accent = TH[theme]["accent"]
        self.accent = accent
        # layers
        self.head = Image.new("RGBA", (self.PW, self.h), (0, 0, 0, 0))
        d = ImageDraw.Draw(self.head)
        tracked(d, pad, pad, eyebrow, CIN(14, "Bold"), accent + (255,), 3.2)
        y = pad + 22 + 14
        for ln in self.head_lines:
            d.text((pad, y), ln, font=hf, fill=IVORY + (255,))
            y += 40
        d.rectangle([pad, y + 8, pad + 64, y + 10], fill=TH[theme]["bar"] + (255,))
        self.items = []
        for bl, by in zip(self.blines, self.b_y):
            lay = Image.new("RGBA", (self.PW, 29 * len(bl) + 4), (0, 0, 0, 0))
            dd = ImageDraw.Draw(lay)
            cy = 15
            dd.polygon([(pad, cy), (pad + 6, cy - 6), (pad + 12, cy), (pad + 6, cy + 6)], fill=accent + (255,))
            for i, ln in enumerate(bl):
                dd.text((pad + 28, i * 29), ln, font=SANS(23), fill=(255, 250, 240, 255))
            self.items.append((lay, by))
        # glaze
        S = 2
        g = Image.new("RGBA", (self.PW, self.h), (0, 0, 0, 0))
        gd = ImageDraw.Draw(g)
        gd.rounded_rectangle([1, 1, self.PW - 2, self.h - 2], 30, outline=(255, 255, 255, 120), width=2)
        gd.rounded_rectangle([9, 9, self.PW - 10, self.h - 10], 23, outline=GOLD + (140,), width=1)
        top = np.zeros((self.h, self.PW, 4), np.uint8)
        top[..., :3] = 255
        ys = np.linspace(0, 1, self.h, dtype=np.float32)[:, None]
        top[..., 3] = (np.clip(1 - ys / 0.5, 0, 1) ** 1.6 * 34 * np.ones((1, self.PW))).astype(np.uint8)
        self.glaze = Image.alpha_composite(Image.fromarray(top, "RGBA"), g)
        self.mask = rr(self.PW, self.h, 30)
        self.tint = Image.new("RGB", (self.PW, self.h), TH[theme]["tint"])

    def draw(self, frame, x, y, a, t, dur):
        if a <= 0.01:
            return
        x, y = int(x), int(y)
        box = (x, y, x + self.PW, y + self.h)
        body = frame.crop(box).resize((self.PW // 6, self.h // 6), Image.BILINEAR).filter(ImageFilter.GaussianBlur(3)).resize((self.PW, self.h), Image.BICUBIC)
        body = Image.blend(ImageEnhance.Color(body).enhance(1.2), self.tint, 0.66).convert("RGBA")
        body.alpha_composite(self.glaze)
        body.alpha_composite(self.head)
        n = len(self.items)
        span = max(1.0, (dur - 5.0))
        for i, (lay, by) in enumerate(self.items):
            ti = 1.5 + span * i / max(1, n)
            ai = ease((t - ti) / 0.5)
            if ai <= 0:
                continue
            l2 = lay.copy()
            l2.putalpha(l2.getchannel("A").point(lambda v: int(v * ai)))
            body.alpha_composite(l2, (int(18 * (1 - ai)), by))
        m = self.mask.point(lambda v: int(v * a))
        frame.paste(body.convert("RGB"), (x, y), m)


def cover(img, t, dur, flip, cam=None):
    """Slow push-in over the whole scene, or a chosen close/far camera move."""
    iw, ih = img.size
    bh = iw * 9 / 16
    if cam:
        k = ease_io(clamp(t / dur))
        z = cam["z"][0] + (cam["z"][1] - cam["z"][0]) * k
        fx = cam["f0"][0] + (cam["f1"][0] - cam["f0"][0]) * k
        fy = cam["f0"][1] + (cam["f1"][1] - cam["f0"][1]) * k
        cw, ch = iw / z, bh / z
        x0 = min(max(fx * iw - cw / 2, 0), iw - cw)
        y0 = min(max(fy * ih - ch / 2, 0), ih - ch)
        return img.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
    z = 1.0 + 0.075 * clamp(t / dur)
    cw, ch = iw / z, bh / z
    cy0 = (ih - bh) * 0.12
    x0 = (0 if not flip else (iw - cw)) if False else (iw - cw) * (0.0 if not flip else 0.35) * clamp(t / dur)
    y0 = cy0 + (bh - ch) * 0.1
    return img.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))


def vignette():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.85)) ** 2)
    return (np.clip(d, 0, 1) ** 2.2 * 0.5)[..., None]


VIG = vignette()


def badge(frame, theme):
    d = Image.new("RGBA", (330, 50), (0, 0, 0, 0))
    dd = ImageDraw.Draw(d)
    dd.rounded_rectangle([0, 0, 329, 49], 25, fill=TH[theme]["tint"] + (170,), outline=GOLD + (200,), width=1)
    em = Image.open(os.path.join(BRAND, "emblem-sm-v2.webp")).convert("RGBA").resize((34, 34), Image.LANCZOS)
    d.alpha_composite(em, (9, 8))
    tracked(dd, 52, 15, "ASTRO PROPHECIES" if theme != "violet" else "UNIVERSITY OF ASTRO PROPHECIES", CIN(13 if theme != "violet" else 11, "Bold"), GOLD_L + (255,), 2.6)
    frame.paste(d.convert("RGB"), (34, 30), d.getchannel("A"))


def mandala(size, col):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = size / 2
    for r, a in [(0.48, 70), (0.40, 50), (0.30, 40)]:
        d.ellipse([c - c * 2 * r, c - c * 2 * r, c + c * 2 * r, c + c * 2 * r], outline=col + (a,), width=2)
    for k in range(12):
        ang = k * math.pi / 6
        for rr_, a in [(0.40, 90), (0.30, 70)]:
            px, py = c + math.cos(ang) * size * rr_, c + math.sin(ang) * size * rr_
            pr = size * 0.06
            d.ellipse([px - pr, py - pr, px + pr, py + pr], outline=col + (a,), width=2)
    return im


def end_card(film, t):
    th = film["theme"]
    top, bot = TH[th]["top"], TH[th]["bot"]
    ys = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    g = (np.array(top, np.float32) * (1 - ys) + np.array(bot, np.float32) * ys) * np.ones((1, W, 1), np.float32)
    im = Image.fromarray(g.astype(np.uint8), "RGB").convert("RGBA")
    mm = mandala(900, GOLD).rotate(t * 3, resample=Image.BICUBIC)
    im.alpha_composite(mm, (W // 2 - 450, H // 2 - 450))
    d = ImageDraw.Draw(im)
    em = Image.open(os.path.join(BRAND, "emblem-v2-256.webp")).convert("RGBA").resize((130, 130), Image.LANCZOS)
    a = ease(t / 0.8)
    em.putalpha(em.getchannel("A").point(lambda v: int(v * a)))
    im.alpha_composite(em, (W // 2 - 65, 120))
    l1, l2 = film["end"]
    name = "ASTRO PROPHECIES" if th != "violet" else "UNIVERSITY OF ASTRO PROPHECIES"
    nf = CIN(40 if th != "violet" else 30)
    wname = sum(nf.getlength(ch) + 5 for ch in name) - 5
    tracked(d, (W - wname) / 2, 280, name, nf, GOLD_L + (int(255 * a),), 5)
    a2 = ease((t - 0.5) / 0.8)
    f1 = DEVA(40) if th == "violet" else COR(46)
    d.text((W / 2, 372), l1, font=f1, fill=IVORY + (int(255 * a2),), anchor="mm")
    d.text((W / 2, 428), l2, font=COR(34), fill=GOLD_L + (int(255 * a2),), anchor="mm")
    a3 = ease((t - 1.1) / 0.8)
    d.text((W / 2, 640), "The presenter in this film is AI-generated.", font=SANS(18), fill=IVORY + (int(190 * a3),), anchor="mm")
    foot = film.get("foot")
    if foot:
        d.text((W / 2, 668), foot, font=SANS(17), fill=IVORY + (int(190 * a3),), anchor="mm")
    return im.convert("RGB")


def render(film):
    n = film["n"]
    cache = lambda s: os.path.join(CACHE, s)
    scenes = []
    t0 = 0.0
    for i, sc in enumerate(film["scenes"]):
        img, eb, head, bl = sc[:4]
        cam = sc[4] if len(sc) > 4 else None
        vo = cache(f"hp{n}_{i + 1}.mp3")
        L = LEAD + duration(vo) + TAIL
        im = Image.open(cache(img + ".png")).convert("RGB")
        scenes.append(dict(img=im, vo=vo, start=t0, L=L, panel=Panel(eb, head, bl, film["theme"]), voice_at=t0 + LEAD, cam=cam))
        t0 += L - XF
    body_end = t0 + XF
    total = body_end + END - XF
    nframes = int(total * FPS)
    print(film["id"], "duration", round(total, 1), "s", nframes, "frames", flush=True)
    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, film["id"] + ".mp4")
    tmpv = f"/tmp/hf/{film['id']}.v.mp4"
    enc = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", tmpv], stdin=subprocess.PIPE)
    poster_t = scenes[0]["start"] + 6.0
    for fi in range(nframes):
        t = fi / FPS
        if t >= body_end - XF:
            tt = t - (body_end - XF)
            fr = end_card(film, tt)
            if tt < XF:  # cross-fade from last scene
                last = render_scene(scenes, len(scenes) - 1, t, film, len(scenes) - 1)
                fr = Image.blend(last, fr, ease(tt / XF))
        else:
            fr = None
            for k, s in enumerate(scenes):
                if s["start"] <= t < s["start"] + s["L"]:
                    cur = render_scene(scenes, k, t, film, k)
                    if k > 0 and t < s["start"] + XF:
                        prev = render_scene(scenes, k - 1, t, film, k - 1)
                        cur = Image.blend(prev, cur, ease((t - s["start"]) / XF))
                    fr = cur
            if fr is None:
                fr = render_scene(scenes, len(scenes) - 1, t, film, len(scenes) - 1)
        if fi == int(poster_t * FPS):
            fr.save(os.path.join(OUT, film["id"] + ".webp"), quality=80)
        enc.stdin.write(fr.tobytes())
    enc.stdin.close()
    enc.wait()
    # audio
    ins, fl = ["-i", tmpv, "-i", cache("bgm.mp3")], []
    lab = []
    for k, s in enumerate(scenes):
        ins += ["-i", s["vo"]]
        ms = int(s["voice_at"] * 1000)
        fl.append(f"[{k + 2}:a]adelay={ms}|{ms},volume=1.25[v{k}]")
        lab.append(f"[v{k}]")
    fl.append(f"[1:a]atrim=0:{total:.2f},afade=t=in:d=2,afade=t=out:st={total - 3:.2f}:d=3,volume=0.2[m]")
    fl.append("".join(lab) + "[m]amix=inputs=%d:normalize=0:duration=longest[a]" % (len(scenes) + 1))
    subprocess.check_call(["ffmpeg", "-loglevel", "error", "-y", *ins, "-filter_complex", ";".join(fl), "-map", "0:v", "-map", "[a]", "-c:v", "copy",
                           "-c:a", "aac", "-b:a", "128k", "-t", f"{total:.2f}", "-movflags", "+faststart", out])
    os.remove(tmpv)
    # landscape card picture (3:2) used by the home-page crawl
    key, _ = film["card"]
    im = Image.open(cache(key + ".png")).convert("RGB")
    im.resize((720, 480), Image.LANCZOS).save(os.path.join(OUT, film["id"] + "-card.webp"), quality=76)
    print("done", out, os.path.getsize(out) // 1024, "KB", flush=True)


def render_scene(scenes, k, t, film, idx):
    s = scenes[k]
    lt = t - s["start"]
    fr = cover(s["img"], clamp(lt, 0, s["L"]), s["L"], k % 2 == 1, s.get("cam"))
    arr = np.asarray(fr, np.float32) * (1 - VIG)
    fr = Image.fromarray(arr.astype(np.uint8), "RGB")
    badge(fr, film["theme"])
    a_in = ease((lt - 0.5) / 0.7)
    a_out = 1 - ease((lt - (s["L"] - 0.7)) / 0.6) if k < len(scenes) - 1 or True else 1
    a = min(a_in, a_out)
    p = s["panel"]
    x = W - p.PW - 56 + 26 * (1 - a_in)
    y = (H - p.h) / 2 + 14
    p.draw(fr, x, y, a, lt, s["L"])
    return fr


if __name__ == "__main__":
    fl = films()
    sel = [int(a) for a in sys.argv[1:]] or [f["n"] for f in fl]
    for f in fl:
        if f["n"] in sel:
            render(f)
