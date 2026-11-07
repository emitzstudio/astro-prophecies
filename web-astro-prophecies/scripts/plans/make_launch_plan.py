#!/usr/bin/env python3
"""Picture-book launch plan for Astro Prophecies, Nov 2026 – Apr 2027.

Dark violet / teal / pink pages, in the public visual language of tringly.ai
as seen on 29 Oct 2026. Words, numbers and the plan are our own.

Run: python3 scripts/plans/make_launch_plan.py
"""
from __future__ import annotations

import math
from pathlib import Path

from reportlab.lib.colors import Color, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parent
FONT = ROOT / "fonts"
OUT = ROOT / "out" / "astro-prophecies-6-month-launch-plan.pdf"

W, H = A4
ML, MR = 32, 32
CW = W - ML - MR
BOTTOM = 40

def C(h, a=1):
    h = h.lstrip("#")
    return Color(int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)

BG = C("#0A0A0F")
CARD = C("#13131C")
CARD2 = C("#171722")
VIO = C("#8B5CF6")
VIOD = C("#7C3AED")
LILAC = C("#C4B5FD")
TEAL = C("#2DD4BF")
PINK = C("#FF6B98")
PEACH = C("#FF9B7B")
INK = C("#E6E6F0")
MUTED = C("#A3A3B8")
DIM = C("#8B8BA3")
LINE = C("#FFFFFF", 0.08)
GOOD = C("#5EEAD4")
WARN = C("#FBBF24")

def reg():
    pdfmetrics.registerFont(TTFont("Inter", str(FONT / "Inter-Regular.ttf")))
    pdfmetrics.registerFont(TTFont("Inter-Med", str(FONT / "Inter-Medium.ttf")))
    pdfmetrics.registerFont(TTFont("Inter-Sem", str(FONT / "Inter-SemiBold.ttf")))
    pdfmetrics.registerFont(TTFont("Inter-Bold", str(FONT / "Inter-Bold.ttf")))
    pdfmetrics.registerFont(TTFont("Inter-Black", str(FONT / "Inter-Black.ttf")))
    pdfmetrics.registerFont(TTFont("Caveat", str(FONT / "Caveat-Regular.ttf")))
    pdfmetrics.registerFont(TTFont("Caveat-Bold", str(FONT / "Caveat-Bold.ttf")))

def sw(text, font, size):
    return pdfmetrics.stringWidth(text, font, size)

def wrap(text, font, size, width):
    lines, cur = [], ""
    for word in text.split():
        trial = (cur + " " + word).strip()
        if sw(trial, font, size) <= width:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines or [""]

class Doc:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.c = canvas.Canvas(str(path), pagesize=A4)
        self.c.setTitle("Astro Prophecies — six-month launch plan")
        self.c.setAuthor("Astro Prophecies")
        self.c.setSubject("A plain-language plan to publish the website and open each part of the business, November 2026 to April 2027. Not a promise of income.")
        self.page = 0
        self.section = ""
        self.y = 0
        self.toc = []
        self.pending = None

    def ry(self, top):
        return H - top

    def paint(self):
        c = self.c
        c.setFillColor(BG)
        c.rect(0, 0, W, H, stroke=0, fill=1)
        c.setStrokeColor(C("#FFFFFF", 0.035))
        c.setLineWidth(0.4)
        for x in range(0, int(W), 28):
            c.line(x, 0, x, H)
        for y in range(0, int(H), 28):
            c.line(0, y, W, y)
        # corner glow
        c.setFillColor(C("#7C3AED", 0.16))
        c.circle(W - 20, H - 10, 150, stroke=0, fill=1)
        c.setFillColor(C("#2DD4BF", 0.045))
        c.circle(18, 8, 52, stroke=0, fill=1)
        # header
        c.setFillColor(LILAC)
        c.setFont("Inter-Sem", 8)
        c.drawString(ML, H - 26, "ASTRO PROPHECIES")
        c.setFillColor(DIM)
        c.setFont("Inter", 8)
        label = self.section
        c.drawRightString(W - MR, H - 26, label)
        c.setStrokeColor(C("#8B5CF6", 0.45))
        c.setLineWidth(1)
        c.line(ML, H - 34, ML + 70, H - 34)
        c.setStrokeColor(C("#2DD4BF", 0.35))
        c.line(ML + 70, H - 34, ML + 110, H - 34)
        # footer
        c.setFillColor(C("#8B5CF6", 0.9))
        c.roundRect(ML, 16, 22, 14, 7, stroke=0, fill=1)
        c.setFillColor(white)
        c.setFont("Inter-Bold", 8)
        c.drawCentredString(ML + 11, 19.5, str(self.page))
        c.setFillColor(DIM)
        c.setFont("Caveat", 11)
        c.drawString(ML + 30, 18, "A plan, not a promise.  ·  Nov 2026 to Apr 2027")
        c.setFont("Inter", 7.5)
        c.drawRightString(W - MR, 18, "Not legal or tax advice")

    def _turn(self):
        if self.page:
            self.c.showPage()
        self.page += 1
        self.paint()
        self.y = 52

    def _draw_pending(self):
        if not self.pending:
            return
        kind, text = self.pending
        self.pending = None
        c = self.c
        if kind == "h2":
            c.setFillColor(LILAC)
            c.setFont("Inter-Bold", 13)
            c.drawString(ML, self.ry(self.y) - 14, text)
            self.y += 22
        else:
            c.setFillColor(TEAL)
            c.setFont("Inter-Sem", 10.5)
            c.drawString(ML, self.ry(self.y) - 11, text)
            self.y += 16

    def new_page(self, section=None, bookmark=None, level=0):
        if self.pending and self.page:
            self._draw_pending()
        if section:
            self.section = section
        self._turn()
        if bookmark:
            key = f"b{self.page}-{bookmark}"
            self.c.bookmarkPage(key)
            self.c.addOutlineEntry(bookmark, key, level=level, closed=0)
            self.toc.append((bookmark, self.page, level))

    def room(self, h):
        if self.pending:
            hh = 26 if self.pending[0] == "h2" else 18
            if self.y + hh + h > H - BOTTOM:
                kind, text = self.pending
                self.pending = None
                self._turn()
                self.pending = (kind, text)
                self._draw_pending()
            else:
                self._draw_pending()
        if self.y + h > H - BOTTOM:
            self._turn()
            return True
        return False

    def gap(self, n=10):
        self.y += n

    def pill(self, text, x, y, fill=VIOD):
        c = self.c
        tw = sw(text, "Inter-Sem", 8) + 16
        c.setFillColor(fill)
        c.roundRect(x, self.ry(y) - 14, tw, 16, 8, stroke=0, fill=1)
        c.setFillColor(white)
        c.setFont("Inter-Sem", 8)
        c.drawString(x + 8, self.ry(y) - 10, text)
        return tw

    def h1(self, text, scribble=None):
        lines = wrap(text, "Inter-Black", 26, CW)
        h = 18 + len(lines) * 30 + (22 if scribble else 0)
        self.room(h)
        c = self.c
        y = self.y + 4
        for i, line in enumerate(lines):
            # gradient-ish: first line white, later words coloured if a single line has a slash
            c.setFillColor(white)
            c.setFont("Inter-Black", 26)
            c.drawString(ML, self.ry(y) - 26, line)
            y += 30
        if scribble:
            c.setFillColor(PEACH)
            c.setFont("Caveat", 16)
            c.drawString(ML + 4, self.ry(y) - 8, scribble)
            # underline wobble
            c.setStrokeColor(PEACH)
            c.setLineWidth(1)
            x0 = ML + 4
            y0 = self.ry(y) - 12
            p = c.beginPath()
            p.moveTo(x0, y0)
            width = min(CW - 8, sw(scribble, "Caveat", 16) + 8)
            for i in range(1, 12):
                p.lineTo(x0 + width * i / 11, y0 + (1.4 if i % 2 else -0.6))
            c.drawPath(p, stroke=1, fill=0)
            y += 18
        self.y = y + 6

    def h2(self, text):
        if self.pending:
            self._draw_pending()
        self.pending = ("h2", text)

    def h3(self, text):
        if self.pending:
            self._draw_pending()
        self.pending = ("h3", text)

    def body(self, text, size=9.3, leading=13.0, color=INK, font="Inter", indent=0, width=None):
        width = CW - indent if width is None else width
        lines = []
        for para in text.split("\n"):
            lines.extend(wrap(para, font, size, width) or [""])
            lines.append("")
        if lines and lines[-1] == "":
            lines.pop()
        h = len(lines) * leading + 4
        self.room(h)
        c = self.c
        y = self.y
        for line in lines:
            c.setFillColor(color)
            c.setFont(font, size)
            c.drawString(ML + indent, self.ry(y) - size, line)
            y += leading
        self.y = y + 2

    def bullets(self, items, dot=TEAL):
        for item in items:
            lines = wrap(item, "Inter", 9.2, CW - 16)
            h = len(lines) * 12.4 + 3
            self.room(h)
            c = self.c
            c.setFillColor(dot)
            c.circle(ML + 3.5, self.ry(self.y) - 4, 2.1, stroke=0, fill=1)
            y = self.y
            for i, line in enumerate(lines):
                c.setFillColor(INK)
                c.setFont("Inter", 9.2)
                c.drawString(ML + 14, self.ry(y) - 9.2, line)
                y += 12.4
            self.y = y + 1

    def note(self, text):
        lines = wrap(text, "Caveat", 14, CW - 28)
        h = 16 + len(lines) * 16
        self.room(h + 6)
        c = self.c
        y0 = self.y
        c.setFillColor(C("#2A1A16", 0.9))
        c.setStrokeColor(C("#FF9B7B", 0.45))
        c.setLineWidth(1)
        c.roundRect(ML, self.ry(y0 + h) , CW, h, 10, stroke=1, fill=1)
        c.setFillColor(PEACH)
        c.setFont("Caveat-Bold", 12)
        c.drawString(ML + 12, self.ry(y0) - 14, "in the margin")
        y = y0 + 18
        for line in lines:
            c.setFillColor(C("#FFE4D6"))
            c.setFont("Caveat", 14)
            c.drawString(ML + 12, self.ry(y) - 12, line)
            y += 16
        self.y = y0 + h + 8

    def card(self, title, paras, accent=VIO, kicker=None):
        # measure
        inner = CW - 28
        blocks = []
        height = 16
        if kicker:
            height += 16
        if title:
            tl = wrap(title, "Inter-Bold", 11.5, inner)
            blocks.append(("t", tl))
            height += len(tl) * 15 + 4
        for p in paras:
            pl = wrap(p, "Inter", 8.8, inner)
            blocks.append(("p", pl))
            height += len(pl) * 11.6 + 6
        height += 8
        self.room(height + 6)
        c = self.c
        y0 = self.y
        c.setFillColor(CARD)
        c.setStrokeColor(accent)
        c.setLineWidth(1)
        c.roundRect(ML, self.ry(y0 + height), CW, height, 12, stroke=1, fill=1)
        c.setFillColor(accent)
        c.rect(ML, self.ry(y0 + height), 4, height, stroke=0, fill=1)
        y = y0 + 12
        if kicker:
            c.setFillColor(accent)
            c.setFont("Inter-Sem", 7.5)
            c.drawString(ML + 14, self.ry(y) - 8, kicker.upper())
            y += 14
        for kind, lines in blocks:
            if kind == "t":
                c.setFillColor(white)
                c.setFont("Inter-Bold", 11.5)
                for line in lines:
                    c.drawString(ML + 14, self.ry(y) - 11, line)
                    y += 15
                y += 2
            else:
                c.setFillColor(INK)
                c.setFont("Inter", 8.8)
                for line in lines:
                    c.drawString(ML + 14, self.ry(y) - 8.8, line)
                    y += 11.6
                y += 4
        self.y = y0 + height + 8

    def two(self, left, right):
        """left/right = (title, items, accent)"""
        gap = 10
        col = (CW - gap) / 2
        def measure(block):
            title, items, _ = block
            h = 28
            for it in items:
                h += len(wrap(it, "Inter", 8.2, col - 22)) * 11 + 4
            return h + 10
        h = max(measure(left), measure(right))
        self.room(h + 4)
        c = self.c
        y0 = self.y
        for i, (title, items, accent) in enumerate((left, right)):
            x = ML + i * (col + gap)
            c.setFillColor(CARD)
            c.setStrokeColor(C(accent if accent.startswith("#") else "#8B5CF6", 0.8))
            c.setLineWidth(1)
            c.roundRect(x, self.ry(y0 + h), col, h, 12, stroke=1, fill=1)
            c.setFillColor(C(accent))
            c.roundRect(x + 12, self.ry(y0) - 22, sw(title, "Inter-Sem", 8) + 12, 14, 7, stroke=0, fill=1)
            c.setFillColor(white)
            c.setFont("Inter-Sem", 8)
            c.drawString(x + 18, self.ry(y0) - 18, title)
            y = y0 + 28
            for it in items:
                lines = wrap(it, "Inter", 8.2, col - 22)
                c.setFillColor(TEAL if i == 0 else PINK)
                c.circle(x + 14, self.ry(y) - 3, 1.8, stroke=0, fill=1)
                for j, line in enumerate(lines):
                    c.setFillColor(INK)
                    c.setFont("Inter", 8.2)
                    c.drawString(x + 22, self.ry(y) - 8, line)
                    y += 11
                y += 3
        self.y = y0 + h + 10

    def dated(self, when, title, detail, accent="#8B5CF6"):
        pw = max(72, sw(when, "Inter-Sem", 7) + 16)
        text_x = ML + 18 + pw
        lines = wrap(detail, "Inter", 8.5, W - MR - text_x)
        title_lines = wrap(title, "Inter-Bold", 9.5, W - MR - text_x)
        h = max(36, 8 + len(title_lines) * 12 + len(lines) * 11.2)
        self.room(h + 4)
        c = self.c
        y0 = self.y
        c.setFillColor(CARD)
        c.roundRect(ML, self.ry(y0 + h), CW, h, 10, stroke=0, fill=1)
        c.setFillColor(C(accent))
        c.roundRect(ML + 8, self.ry(y0) - 20, pw, 14, 7, stroke=0, fill=1)
        c.setFillColor(white)
        c.setFont("Inter-Sem", 7)
        c.drawCentredString(ML + 8 + pw / 2, self.ry(y0) - 16.5, when)
        c.setFillColor(white)
        c.setFont("Inter-Bold", 9.5)
        y = y0 + 4
        for line in title_lines:
            c.drawString(text_x, self.ry(y) - 12, line)
            y += 12
        c.setFillColor(MUTED)
        c.setFont("Inter", 8.5)
        for line in lines:
            c.drawString(text_x, self.ry(y) - 8.5, line)
            y += 11.2
        self.y = y0 + h + 5

    def gate(self, name, test, fail):
        self.card(name, [test, "If this is not true: " + fail], accent=WARN, kicker="Stop-and-check gate")

    def bars(self, title, scribble, rows, unit=""):
        """rows: (label, fraction 0-1, color hex, right-hand caption)"""
        scribble_lines = wrap(scribble, "Caveat", 13, CW - 36) if scribble else []
        row_h = 32
        h = 30 + len(rows) * row_h + (len(scribble_lines) * 15 + 6 if scribble_lines else 4)
        self.room(h + 8)
        c = self.c
        y0 = self.y
        c.setFillColor(CARD)
        c.setStrokeColor(C("#8B5CF6", 0.35))
        c.setLineWidth(1)
        c.roundRect(ML, self.ry(y0 + h), CW, h, 12, stroke=1, fill=1)
        c.setFillColor(white)
        c.setFont("Inter-Bold", 11)
        c.drawString(ML + 14, self.ry(y0) - 18, title)
        y = y0 + 28
        left = ML + 14
        right = ML + CW - 14
        width = right - left
        for label, frac, col, cap in rows:
            c.setFillColor(MUTED)
            c.setFont("Inter", 8)
            c.drawString(left, self.ry(y) - 8, label)
            c.setFillColor(LILAC)
            c.setFont("Inter-Sem", 8)
            c.drawRightString(right, self.ry(y) - 8, cap)
            track = self.ry(y) - 18
            c.setStrokeColor(C("#FFFFFF", 0.12))
            c.setLineWidth(7)
            c.setLineCap(1)
            c.line(left, track, right, track)
            shown = frac if frac >= 0.02 else max(frac, 0.018)
            c.setStrokeColor(C(col))
            c.setLineWidth(7)
            c.line(left, track, left + max(8, width * max(0, min(1, shown))), track)
            y += row_h
        if scribble_lines:
            y += 2
            c.setFillColor(PEACH)
            c.setFont("Caveat", 13)
            for line in scribble_lines:
                c.drawString(left, self.ry(y) - 11, line)
                y += 15
        self.y = y0 + h + 12

    def house(self):
        rooms = [
            ("1", "Free\nsoftware", "#2DD4BF", True),
            ("2", "Consult", "#8B5CF6", False),
            ("3", "Classes", "#C4B5FD", False),
            ("4", "Shop", "#FF9B7B", False),
            ("5", "For\nshops", "#FF6B98", False),
            ("6", "Puja", "#FBBF24", False),
        ]
        h = 188
        self.room(h + 8)
        c = self.c
        y0 = self.y
        c.setFillColor(CARD)
        c.roundRect(ML, self.ry(y0 + h), CW, h, 14, stroke=0, fill=1)
        c.setFillColor(white)
        c.setFont("Inter-Bold", 11)
        c.drawString(ML + 14, self.ry(y0) - 18, "The website is a house. Only the first door is open.")
        c.setFillColor(PEACH)
        c.setFont("Caveat", 13)
        c.drawString(ML + 14, self.ry(y0) - 34, "start here — the lit door. the others stay shut.")
        gap = 8
        dw = (CW - 28 - gap * 5) / 6
        base = y0 + 48
        for i, (n, name, col, open_) in enumerate(rooms):
            x = ML + 14 + i * (dw + gap)
            door_h = 78
            c.setFillColor(C("#0E0E16"))
            c.roundRect(x, self.ry(base + door_h), dw, door_h, 8, stroke=0, fill=1)
            if open_:
                c.setFillColor(C(col, 0.35))
                c.roundRect(x + 6, self.ry(base + door_h - 8), dw - 12, door_h - 22, 6, stroke=0, fill=1)
                c.setFillColor(C(col))
                c.circle(x + dw / 2, self.ry(base + 28), 7, stroke=0, fill=1)
            else:
                c.setStrokeColor(C(col, 0.7))
                c.setLineWidth(1.2)
                c.roundRect(x + 6, self.ry(base + door_h - 8), dw - 12, door_h - 22, 6, stroke=1, fill=0)
                c.setFillColor(C(col))
                c.circle(x + dw - 14, self.ry(base + 36), 2.2, stroke=0, fill=1)
            c.setFillColor(C(col))
            c.setFont("Inter-Black", 9)
            c.drawCentredString(x + dw / 2, self.ry(base + door_h) + 8, n)
            c.setFillColor(INK)
            c.setFont("Inter", 7.2)
            yy = base + door_h + 20
            for part in name.split("\n"):
                c.drawCentredString(x + dw / 2, self.ry(yy) - 8, part)
                yy += 9
        c.setFillColor(DIM)
        c.setFont("Inter", 7.5)
        c.drawString(ML + 14, self.ry(y0 + h) + 10, "Ads are the path to the house. They are not a room. Puja is the last door, on purpose.")
        self.y = y0 + h + 16

    def stairs(self):
        steps = [
            ("Nov", "Publish"),
            ("Dec", "Free + ads"),
            ("Jan", "Consult"),
            ("Feb", "Classes"),
            ("Mar", "Shop, then B2B"),
            ("Apr", "One puja"),
        ]
        h = 150
        self.room(h + 6)
        c = self.c
        y0 = self.y
        c.setFillColor(CARD)
        c.roundRect(ML, self.ry(y0 + h), CW, h, 14, stroke=0, fill=1)
        c.setFillColor(white)
        c.setFont("Inter-Bold", 11)
        c.drawString(ML + 14, self.ry(y0) - 16, "Six steps. Do not skip a stair.")
        c.setFillColor(PEACH)
        c.setFont("Caveat", 13)
        c.drawRightString(W - MR - 12, self.ry(y0) - 14, "one at a time")
        n = len(steps)
        swid = (CW - 40) / n
        for i, (mon, name) in enumerate(steps):
            x = ML + 16 + i * swid
            rise = 18 + i * 12
            c.setFillColor(C("#8B5CF6", 0.25 + i * 0.1))
            c.roundRect(x, self.ry(y0 + 36 + rise), swid - 8, rise, 4, stroke=0, fill=1)
            c.setStrokeColor(PEACH)
            c.setLineWidth(1.1)
            # sketch edge
            c.line(x, self.ry(y0 + 36 + rise), x + swid - 8, self.ry(y0 + 36 + rise))
            c.setFillColor(white)
            c.setFont("Inter-Bold", 8)
            c.drawCentredString(x + (swid - 8) / 2, self.ry(y0 + 28 + rise / 2), mon)
            c.setFillColor(LILAC)
            c.setFont("Inter", 6.6)
            for j, part in enumerate(wrap(name, "Inter", 6.6, swid - 12)):
                c.drawCentredString(x + (swid - 8) / 2, self.ry(y0 + 118) - j * 8, part)
        self.y = y0 + h + 12

    def lines(self, title, prompts):
        tlines = wrap(title, "Caveat-Bold", 14, CW - 28)
        h = 14 + len(tlines) * 16 + len(prompts) * 22 + 8
        self.room(h + 4)
        c = self.c
        y0 = self.y
        c.setFillColor(CARD)
        c.roundRect(ML, self.ry(y0 + h), CW, h, 12, stroke=0, fill=1)
        c.setFillColor(PEACH)
        c.setFont("Caveat-Bold", 14)
        y = y0 + 8
        for line in tlines:
            c.drawString(ML + 12, self.ry(y) - 14, line)
            y += 16
        y += 4
        for p in prompts:
            c.setFillColor(MUTED)
            c.setFont("Inter", 8)
            c.drawString(ML + 12, self.ry(y) - 8, p)
            c.setStrokeColor(C("#FF9B7B", 0.55))
            c.setLineWidth(0.8)
            x1 = ML + 12 + sw(p, "Inter", 8) + 8
            c.line(x1, self.ry(y) - 6, ML + CW - 14, self.ry(y) - 6)
            y += 22
        self.y = y0 + h + 8

    def source(self, who, what, url):
        lines = wrap(what, "Inter", 7.6, CW - 16)
        ul = wrap(url, "Inter", 6.6, CW - 16)
        h = 8 + len(lines) * 9.6 + len(ul) * 8 + 8
        self.room(h)
        c = self.c
        y = self.y
        c.setFillColor(LILAC)
        c.setFont("Inter-Sem", 8)
        c.drawString(ML, self.ry(y) - 8, who)
        y += 11
        c.setFillColor(INK)
        c.setFont("Inter", 7.6)
        for line in lines:
            c.drawString(ML, self.ry(y) - 7.6, line)
            y += 9.6
        c.setFillColor(TEAL)
        c.setFont("Inter", 6.6)
        for line in ul:
            c.drawString(ML, self.ry(y) - 6.6, line)
            y += 8
        self.y = y + 6

    def save(self):
        if self.pending:
            self._draw_pending()
        self.c.save()


def build():
    d = Doc(OUT)
    cover(d)
    how(d)
    ready(d)
    lessons(d)
    money_words(d)
    calendar(d)
    month1(d)
    month2(d)
    month3(d)
    month4(d)
    month5(d)
    month6(d)
    people(d)
    cash(d)
    worksheets(d)
    glossary(d)
    sources(d)
    close(d)
    d.save()
    print(f"pages={d.page} -> {OUT}")


def cover(d: Doc):
    d.new_page("Launch book", "Cover")
    c = d.c
    d.pill("NOV 2026  →  APR 2027", ML, 58, VIOD)
    c.setFillColor(white)
    c.setFont("Inter-Black", 36)
    c.drawString(ML, d.ry(100) - 36, "Open one room")
    # gradient words
    words = [("at", white), ("a", C("#A78BFA")), ("time.", TEAL)]
    x = ML
    y = d.ry(148) - 36
    for w, col in [("at ", white), ("a ", C("#C4B5FD")), ("time.", PINK)]:
        c.setFillColor(col)
        c.setFont("Inter-Black", 36)
        c.drawString(x, y, w)
        x += sw(w, "Inter-Black", 36)
    c.setFillColor(PEACH)
    c.setFont("Caveat", 18)
    c.drawString(ML, d.ry(196) - 10, "A launch book a child can follow — and a grown-up can run.")
    c.setStrokeColor(PEACH)
    c.setLineWidth(1.1)
    c.line(ML, d.ry(208), ML + 280, d.ry(208))
    d.y = 230
    d.body(
        "This book is the plan for Astro Prophecies. First we publish the free website. Then we invite people, kindly, to use the free software. Only after they are actually coming do we open consultations, then weekend classes, then a very small shop, then selling to other shops, and last of all one real puja.",
        size=11, leading=15.5,
    )
    d.gap(6)
    d.house()
    d.gap(4)
    d.two(
        ("Read this if you are new", [
            "Short sentences. New words are explained the first time they appear.",
            "Peach handwriting is the reminder. If you remember only the peach lines, you will not go far wrong.",
            "Blank lines at the back are for your real numbers. Write them in pen.",
        ], "#2DD4BF"),
        ("Read this if you run it", [
            "Every rupee figure from another company is dated and sourced at the back.",
            "Our own rupee pictures are sums, not forecasts. They are not a promise of sales.",
            "This is not legal, tax, or investment advice. A chartered accountant and a lawyer still have to look before money moves.",
        ], "#FF6B98"),
    )
    d.note("Do not skip to the shop or the puja because they sound exciting. An empty shop is worse than a closed door.")


def how(d: Doc):
    d.new_page("How to use this book", "How to use this book")
    d.h1("Three rules, then the map.", "rules first. rooms second.")
    d.card("1. Tell the truth.", [
        "The website already refuses fake numbers, fear, and promises of money, marriage or health. This plan does the same. An advertisement must offer only what the page behind it really does.",
        "The people in the chat today are story characters. Their pictures were generated. They are not pandits we can phone. Never put one of those faces in an ad, and never call them real astrologers.",
    ], accent=TEAL, kicker="Rule")
    d.card("2. Take money only for a thing we can hand over.", [
        "A free chart, we can hand over today. A paid chat with a real person, a weekend class, a parcel, or a puja — only after that exact thing has a named human, a price we can explain, and a way to give the money back if we fail.",
        "Shop prices in the locked pages are placeholders. Puja prices were never meant to be charged. Do not unlock those pages and hope. Hope is not a price.",
    ], accent=PINK, kicker="Rule")
    d.card("3. One new room, and a gate on the landing.", [
        "Each month ends with a stop-and-check gate. If the gate fails, we do not open the next room. We fix this one. Big astrology companies spent years, and in one famous case a great deal of lost money, getting to many rooms. We have six months and a small purse.",
    ], accent=VIO, kicker="Rule")
    d.h2("Words we will use")
    d.bullets([
        "Footfall — how many people walk in. Not how many we wish would walk in.",
        "Bot — a computer that talks. It is not a person, even when it has a name and a picture.",
        "Human astrologer — a real person, with a phone number, who has agreed in writing.",
        "B2B — business to business. We sell to a shop or a temple, and they sell onward. The family is not the buyer.",
        "Gateway — the company that moves money from a customer’s phone to our bank. It keeps a small fee.",
        "Cap — the most we will spend, even if we feel excited on a Sunday night.",
        "Gate — a test. Fail it, and the next month does not start.",
    ])
    d.note("If a sentence needs a lawyer or a chartered accountant, this book says so. Do not treat the book as the lawyer.")


def ready(d: Doc):
    d.new_page("What is ready", "What we can publish now")
    d.h1("What we can publish on Monday.", "the free house is built.")
    d.body("Today is Thursday 29 October 2026. The first work week of this plan starts Monday 2 November 2026. Publishing means a stranger, on a phone, can open the site, make a free chart, and never be asked to pay. Closed doors must say “opening soon”, not show a cart.")
    d.two(
        ("Ready for a free launch", [
            "Home, with the sky of this moment and a free Kundli path.",
            "Eleven software windows: Jyotish Studio, Match Making, Prashna, KP, Nadi, Numerology, Vastu and Feng Shui, Tarot, Western, Chinese BaZi, Hellenistic.",
            "Panchang, Famous Charts (facts about people who have died, no predictions about them), Remedies with free steps first, the Library, and Tarot readings.",
            "AI chat: 8 questions or 8 minutes a day, whichever ends first, after a Google sign-in. Credits are not for sale. The page already says so.",
            "University pages: 16 certificates, 3 diplomas, 2 postgraduate diplomas, weekend-only classes, fees from the fee table, four films, and an email application. The site does not take the fee.",
            "A disclaimer on every page. Legal pages exist as drafts. Buttons can be machine-translated into 8 languages. English remains the legal text.",
        ], "#2DD4BF"),
        ("Not ready. Do not advertise.", [
            "Shop and store. Locked. Prices are placeholders. Photos are not even shipped to the browser.",
            "Business / B2B. Locked. Tier prices have not been checked against a real supplier.",
            "Puja and Homam. Locked. Any price in the unshipped pages is not a price we may charge.",
            "Astrologer sign-up. Locked. Human chat says “Opening soon”. A queue is not a paid service.",
            "Credit packs for the AI. The legal page says prices will be published before any payment.",
            "The 108 chat characters. They are fictional. Listed rates are “for later”. Nothing is charged today, and nothing should be, in their names.",
            "Any line that students learn “from practising astrologers”, until a real teacher is named and that sentence is true.",
        ], "#FF6B98"),
    )
    d.h2("The Monday test, before we tell the world")
    d.dated("2 Nov", "Phone, not laptop", "Open the public link on a cheap Android phone. Home, one software window, Match Making, Panchang, Tarot, Remedies, University, and the AI chat sign-in. Write down every button that does nothing.")
    d.dated("3 Nov", "Closed doors", "Tap Shop, Puja, and For Astrologers. Each must show “opening soon” or stay inactive. If a cart or a price appears, do not publish. Fix the lock first.")
    d.dated("4 Nov", "Truth on the page", "Read the disclaimer, the University “not a degree, not UGC or government recognised” line, and the chat line that says the AI is a program. If any of those is missing on the page a stranger lands on, add it before the link is shared.")
    d.dated("5 Nov", "Who we are", "Put a real contact on the legal and grievance pages: legal name, city, and an email a person reads. Drafts with blanks are not enough once strangers arrive. A lawyer should glance at this. Budget a conversation, not a rewrite of the whole site.")
    d.dated("6–8 Nov", "Ten friends", "Ask ten people who are not us to make a chart and reply with one sentence: what confused them. Fix only those things. Do not add a new room.")
    d.gate(
        "Gate A — Sunday 8 November 2026",
        "A stranger’s phone can make a free chart. Closed doors do not take orders. A human reads the contact email. Ten friends have tried the site.",
        "Do not spend a rupee on ads. Publishing a broken door costs more than waiting a week.",
    )
    d.note("Publishing is not the same as launching the business. Publishing is opening the free house and turning the lights on.")


def lessons(d: Doc):
    d.new_page("Lessons from others", "What other businesses show")
    d.h1("What the big houses already did.", "copy the order. do not copy the size.")
    d.body("These numbers are other people’s, from news and company pages, as of the dates written. They are not our results. They are not a target. A child can hold this picture: they are stadiums. We are opening a front room.")
    d.card("AstroTalk — the consultation stadium", [
        "Moneycontrol, 28 January 2026: total income Rs 1,214 crore in the year to March 2025, up 85% from Rs 656 crore. Revenue from operations Rs 1,176 crore. Expenses Rs 1,129 crore. Profit before tax Rs 285 crore, after large non-cash adjustments (about Rs 120 crore employee cost, mostly non-cash, and about Rs 80 crore of accounting movement).",
        "Entrackr, 18 August 2025, from an internal document: about Rs 1,182 crore revenue and profit over Rs 250 crore, and a claimed run-rate of Rs 1,600 crore. A run-rate is a speed, not the year added up. Treat it as the company’s claim.",
        "Same Entrackr piece: more than 20,000 astrologers, prices from Rs 10 to Rs 200 a minute. Inc42, 12 September 2025: about 15 lakh people a month who pay, average order about Rs 230, and the founder said 25–30% of paying people come back. Inc42, 13 November 2024: FY24 operations Rs 651.12 crore, of which exports were Rs 121.44 crore.",
        "Lesson for us: consultation can be a real business, but theirs took years and thousands of astrologers. We start with five real people and one price, or we do not start.",
    ], accent=VIO, kicker="Reported figures")
    d.card("AstroSage — the free-chart stadium", [
        "Tracxn, updated 12 September 2026: Ojas Softech, the company behind AstroSage, listed at Rs 50–100 crore revenue for the year to 31 March 2025, unfunded, 51 employees as of 31 August 2025. A range is not an exact number.",
        "The Company Check, as on 31 March 2024: about 7.01 million US dollars of revenue and about 64 thousand dollars of net profit. That is an earlier year, from a compiler, not a report we hold in our hands. It can sit beside the later range if they grew. It is not a second, conflicting “truth”.",
        "Storyboard18, 7 November 2024, quoting co-founder Pratik Pandey: 60% year-on-year revenue growth, 35% of revenue spent on advertising, and a claim of 10 million AI queries in two months and over 1 million daily visitors. Open magazine, 4 April 2025: AI bots answering over 5 lakh queries a day, and AI revenue growing 20% month on month — the founder’s account, via the journalist. Global Indian, 26 October 2024: his claims of 1 million daily users, 50 million downloads, and over half a million astrologers. Their own site has also claimed 51 million users a month. Company claims are not filings.",
        "Lesson: they gave the chart away, for years, and spent heavily to be found. We copy “free chart first”. We do not copy “35% of a crore-scale revenue”, because we do not have that revenue. Our December ad cap is Rs 15,000.",
    ], accent=TEAL, kicker="Reported figures")
    d.card("Sri Mandir (AppsForBharat) — the puja stadium, and its bill", [
        "Inc42, on FY25 filings: operating revenue Rs 69.6 crore, up from Rs 18.5 crore. Net loss Rs 45.3 crore, from Rs 39 crore. Expenses Rs 117.9 crore, from Rs 59.9 crore. Puja and chadava expenses Rs 11.4 crore, from Rs 3.7 crore. The company claims over 4 crore downloads, 3.5 million monthly active users, 100+ temples, and 1.2 million users completing 5.2 million rituals across 70+ temples.",
        "Mint, 1 July 2025: Rs 175 crore Series C. A person with knowledge put the valuation near 175 million dollars; the company declined to comment. The founder told Mint the revenue rate crossed Rs 100 crore in FY25. That rate is not the same ruler as Inc42’s filed operating revenue of Rs 69.6 crore. Since inception, Inc42 counted 53.4 million dollars raised.",
        "In an Inc42 interview the founder described a pooled puja as an illustration, not our contract: a priest might charge Rs 5,000 for one family, or about Rs 7,000 for a longer group rite; 10 to 15 families might pay Rs 15,000 together; the platform kept about 25% in that story. He also said a personal puja often costs Rs 5,000 to Rs 6,000 whether you book it online or ask a local priest.",
        "Lesson: puja can grow fast and still lose a huge amount of money if spending runs ahead. We do one priest, one date, and families we can name. We do not build a temple network in April.",
    ], accent=PINK, kicker="Reported figures")
    d.card("Saptarishis Astrology — the classroom, kept small on purpose", [
        "Their site describes a free multi-lingual magazine, articles, and courses they have offered for many years. An older subscription note asked for donations of Rs 1 to Rs 63 in India, or 1 to 2 dollars outside, per issue. That page may be out of date. Do not treat it as their current price.",
        "Prices shown on their course pages in 2025, which they can change: a 3-month beginner course at Rs 15,000; a long predictive course at Rs 4,999 a month; a nakshatra course at Rs 3,000 a month or Rs 27,000 (marked down from Rs 45,000 on the page). A third-party YouTube estimator is not their accounts, so it is not used here.",
        "Lesson: teaching can be honest and paid without pretending to be a university. Our own fees are lower and fixed by our table — Rs 2,888, Rs 4,888, Rs 6,888, Rs 8,888 — and our certificates are not degrees. We do not discount below the table to look busy.",
    ], accent=PEACH, kicker="Their published prices")
    d.bars(
        "Size, drawn so the eye does not lie",
        "our whole 6-month purse would not even colour the first millimetre of their bar.",
        [
            ("AstroTalk FY25 income", 1.0, "#8B5CF6", "Rs 1,214 cr"),
            ("Sri Mandir FY25 revenue", 0.057, "#2DD4BF", "Rs 69.6 cr"),
            ("AstroSage FY25 range, low end", 0.041, "#C4B5FD", "Rs 50 cr"),
            ("Our 6-month cash cap", 0.0007, "#FF9B7B", "Rs 0.83 lakh"),
        ],
    )
    d.body("The last bar is drawn larger than its true share, or it would be invisible. Rs 83,000 against Rs 1,214 crore is about 1 in 1.5 lakh. That is the point of the picture. We are not late. We are small, and the plan keeps us small until a room is full.", size=8.6, color=MUTED)


def money_words(d: Doc):
    d.new_page("Money words", "Money words")
    d.h1("Money, in words a child can check.", "price × people = money. that is all.")
    d.body("Whenever this book multiplies a price by a number of people, it is an arithmetic example. It is not a forecast. It will be wrong. It is here so nobody has to take the author’s word for a total.")
    d.card("Example A — a class", [
        "One certificate fee, from our own table, is Rs 2,888 for a course of up to 3 months. Twelve people paying that is 12 × 2,888 = Rs 34,656. If the teacher’s pilot share is half, the teacher’s half is Rs 17,328. A payment gateway at Razorpay’s published India rate of 2%, plus 18% GST on that fee, is about 2.36%. 2.36% of Rs 34,656 is about Rs 818. What is left is about Rs 16,500, before any refund.",
        "If only four people pay, the sum is Rs 11,552. That is why the February gate says “8 people, or postpone”. A class of four can still be beautiful. It cannot also pay a second teacher and an ad budget.",
    ], accent=TEAL, kicker="Arithmetic, not a hope")
    d.card("Example B — a chat", [
        "AstroTalk’s published range is Rs 10 to Rs 200 a minute, and Inc42 reported an average order near Rs 230. We do not start at Rs 10. At Rs 10, a ten-minute chat is Rs 100, the gateway takes about Rs 2, and a fair share to a real astrologer leaves almost nothing for a missed appointment and a refund.",
        "Our pilot price, if we open it: Rs 249 for 10 minutes. Forty such chats are 40 × 249 = Rs 9,960. Suggested split, our choice, not copied from anyone’s secret contract: Rs 150 to the astrologer, Rs 99 before the gateway. Forty chats then pay astrologers Rs 6,000 and leave us about Rs 3,700 after the gateway. That is a pilot, not a salary.",
    ], accent=VIO, kicker="Arithmetic, not a hope")
    d.card("Example C — why we do not sell AI credits on day one", [
        "Every AI answer has a real cost at the model provider. We do not print that cost here, because it is a bill we must read, not a number to invent. Rule: in January, open the November and December bill. If we cannot see a bill, we do not sell credits. If a paid answer would cost us more than a third of its price, we raise the price or we keep the free cap.",
        "The free cap stays either way: 8 questions or 8 minutes a day. It is how a new person learns to trust the house.",
    ], accent=PINK, kicker="A rule, not a guess")
    d.h2("What ads cost, without pretending there is one price")
    d.body("Meta does not publish a rate card for India. Different studies measure different things.")
    d.bullets([
        "Superads, covering July 2025 to July 2026 and a very large ad dataset: India’s median cost per click averaged about 0.10 US dollars, roughly a tenth of the global median. At about Rs 84 to Rs 90 a dollar, that is roughly Rs 8 to Rs 9 a click. The median hides wild months (they record about 0.025 dollars in February 2026 and 0.168 in July 2026).",
        "Statista, February 2025: India at 0.15 US dollars a click. An older snapshot.",
        "Agency write-ups in 2026 quote a wide band, often about Rs 5 to Rs 30 a click, and about Rs 50 to Rs 200 to show an ad a thousand times. Exchange4media (2026) quotes practitioners as low as Rs 6–7 and as high as a few hundred, and says there is no single Indian price. Festivals cost more.",
        "So this plan does not assume a click price. It assumes a cap. December’s cap is Rs 15,000. If clicks are Rs 12, that is about 1,250 clicks. If they are Rs 25, it is about 600. We stop when the cap is reached, not when we “feel close”.",
    ])
    d.card("Ads must match the door", [
        "Meta’s advertising standards (transparency.meta.com) say an ad must match the page it opens, and must not use deceptive or exaggerated claims. The unacceptable-practices page names exaggerated success and exaggerated health claims. Meta told Cosmopolitan in February 2022 that astrology content is not banned if it follows the rules. In 2022 they also removed some sensitive interest-targeting. Do not build the plan on a hidden “astrology interest” dial.",
        "A good ad: “Make your free Kundli. The chart is calculated in your browser. No payment.” The button opens the free software.",
        "A bad ad: “Guaranteed marriage in 40 days. Talk to Pandit Shivnarayan.” That name is a story character, and the promise is a lie. It fails our rules and Meta’s.",
        "The UK advertising authority (not Indian law, a useful standard) says astrologers should not promise health, wealth, or curse-breaking, and should offer advice rather than a guaranteed future. We already live by that. Ads will too.",
    ], accent=WARN, kicker="The ad rule")
    d.note("If Meta rejects the ad, we do not rewrite it to be sneakier. We post the same true sentence for free, on our own Instagram.")


def calendar(d: Doc):
    d.new_page("The six months", "The six months")
    d.h1("The whole staircase, on one page.", "do not hop.")
    d.stairs()
    d.dated("Nov 2026", "Publish the free house", "2–8 Nov ready-check. 9 Nov share the link. No paid ads. Friends, then a few posts. Gate A on 8 Nov, and a quieter check on 29 Nov: 100 people outside the team have opened a chart, or we still do not buy ads.")
    d.dated("Dec 2026", "Invite people to the free software", "Ads from 7 Dec, cap Rs 15,000, only for the free chart and free matching. Twelve honest posts. Wedding-season talk is “check matching for free”, never “fix your marriage”.")
    d.dated("Jan 2027", "Consultation, bots first", "AI stays free and capped. Paid credits only if 50 people hit the cap in one week and we have read the bill. Five real humans, not 108 characters, in the last week — and only if ten visitors asked for a person.")
    d.dated("Feb 2027", "One class, not twenty-one", "One certificate. One weekend batch. Fee from the table, Rs 2,888. Teacher named on the page. Gate: 8 paid seats by 20 Feb, or the class moves.")
    d.dated("Mar 2027", "One thing we can hold, then shops", "Unlock a single shop item only after its cost is written down. B2B stays locked until a real shop asks for a list. No public wholesale page with made-up tiers.")
    d.dated("Apr 2027", "One puja, then stop and write", "A priest quotes in writing. Families pay after the quote. Video goes out. On 30 Apr we write what happened, and we do not invent a second six months in the same week.")
    d.h2("What “done” looks like on 30 April 2027")
    d.bullets([
        "The free site has been up since November, with a contact a human reads.",
        "We know, from our own worksheet, how many people opened a chart — not a guessed “footfall”.",
        "Either five real astrologers have done paid chats, or we honestly did not open that door.",
        "Either one weekend batch has started, or we postponed it in writing.",
        "Either one product has been sold with a real cost, or the shop is still locked.",
        "Either one puja has been completed and filmed, or we did not take puja money.",
        "No page claims a degree, a cure, a marriage, or an income.",
    ])
    d.note("A postponed room is a success if the gate told us to postpone. An empty room we pretended was full is the failure.")


def month1(d: Doc):
    d.new_page("November 2026", "November — publish")
    d.h1("November: turn the lights on.", "no ads yet. friends first.")
    d.body("November does not try to make money. It tries to make the free house safe for a stranger. The University can stay visible, because its pages tell the truth about weekends and fees, but the apply button only opens the visitor’s own email app. If they do not send that email, we do not have their application on a server. So we do not say “your seat is saved”.")
    d.h2("Week by week")
    d.dated("Mon 2 Nov", "The phone test", "One person who did not build the site walks every ready page on a phone and writes five confusions. We fix words before we fix colours.")
    d.dated("Tue 3 Nov", "Locks", "Shop, Puja, Business, and astrologer sign-up stay closed. Say it out loud while tapping. If a price shows, stop the day and fix it.")
    d.dated("Wed 4 Nov", "Name and email", "Legal name, city, and a real email on the contact and grievance pages. Decide the public website name. A long preview link is fine for friends. It is not fine for a paid ad later, so note whether a short name (a .com or .in) is already owned. A year of a common name is often under Rs 1,500; check the registrar that day. Do not buy five names.")
    d.dated("Thu 5 Nov", "Privacy before any pixel", "We will want a Meta pixel in December so we can see which ad was clicked. The privacy page must mention it before the pixel is installed. Write that sentence this week, even if the pixel waits. Do not install a tracker in secret.")
    d.dated("Fri 6 Nov", "Language", "The buttons can show eight languages by machine. A Hindi ad, later, needs a person to read it. Find that person now. Pay them in thanks in November, and a small fee in December if we use them — budget Rs 2,000 inside the November cap if they ask.")
    d.dated("9–13 Nov", "Share the link", "Twenty people: family, two astrologers we respect, two students, and a few who have never opened a kundli. Ask each for one sentence. Do not ask them to post yet.")
    d.dated("16–20 Nov", "Fix the top five", "Only the confusions that more than one person named. Ignore new feature ideas. Write them on a parking list. This plan is the parking list’s enemy, on purpose.")
    d.dated("23–27 Nov", "First public words", "Three posts, not thirty. One: “the chart of this moment, free”. Two: “matching, free”. Three: “weekend classes exist; write to us; we do not take payment on the site yet”. Caption the University films only with the line that the presenter is AI-generated. Do not post the film that says “practising astrologers” until that is true.")
    d.dated("Sun 29 Nov", "Count", "Write the real count of chart opens if we have one. If we have no counter, say “we do not know” — that is an acceptable November answer, and a problem to fix before ads. A counter must not sell people’s data. Update the privacy page if the counter stores anything.")
    d.h2("November money")
    d.card("Cap: Rs 5,000", [
        "May include: one short domain if we do not have one, a month of a proper email, a Hindi reader’s small fee, and tea. May not include: ads, stock, a salary, a camera, a logo redesign.",
        "GST: most service businesses in India are asked to register once turnover crosses Rs 20 lakh in a year (Rs 10 lakh in some special-category states). This has been the common rule since 2019; a chartered accountant must apply it to your state and your other income under the same PAN. November will not cross it. Still book the accountant for the first week of January, before any payment button. Budget Rs 5,000 to Rs 15,000 for that sitting, inside January’s cap, and treat the band as a budget, not a quote.",
        "Razorpay’s public India price list, updated on their page as of May 2026: 2% platform fee on domestic payments, 18% GST on that fee, no setup fee. We do not open an account in November, because we are not taking money. We read the page so January is not a surprise.",
    ], accent=TEAL, kicker="Purse")
    d.gate(
        "Gate A2 — Sunday 29 November",
        "The link has been live for two weeks. Closed doors stayed closed. At least twenty people outside the building team have made a chart, or we can explain in one sentence why not.",
        "December ads do not start. We spend the first week of December fixing the reason, and the ad cap stays in the bank.",
    )
    d.note("Footfall in November is a guest list, not a crowd. A crowd without a lock on the shop door is how we would embarrass ourselves.")


def month2(d: Doc):
    d.new_page("December 2026", "December — free software and ads")
    d.h1("December: invite people to the free room.", "ads point at a chart. never at a fear.")
    d.body("This is the month the user asked for first after publishing: Meta and Instagram, and a clear invitation to use the software for free. The point is footfall and learning, not revenue. AstroSage’s founders have said they put about 35% of revenue into advertising. We have no revenue to take 35% from. We have a cap.")
    d.h2("Before the first rupee")
    d.bullets([
        "A Facebook page and an Instagram professional account in the business name, not a personal profile hiding who is speaking.",
        "The privacy page already mentions the Meta pixel. Then, and only then, install it.",
        "Three creatives, all true: a screen recording of opening Jyotish Studio; a still of the matching page; a 15-second clip of the panchang. No famous person’s face. No generated pandit. No “your marriage is in danger”.",
        "The landing page is the free tool, not the home page’s prettiest picture and not the University, and not a locked shop.",
        "A person who reads Hindi checks every Hindi line. Machine translation is not the ad.",
    ])
    d.h2("The December calendar")
    d.dated("7–9 Dec", "A Rs 3,000 test", "One ad set. India. Language of the creative. Broad, not a sensitive-interest trick. Objective: traffic or landing-page views to the free chart. Turn it off at Rs 3,000 even if it “looks good”.")
    d.dated("10 Dec", "Read the test", "Write: rupees spent, clicks, chart opens if we can see them, and any rejection from Meta. If Meta rejects us, we do not argue by making the claim stronger.")
    d.dated("14–20 Dec", "The rest of the test", "If the first Rs 3,000 bought real chart opens at a cost we can bear (our own rule: more than Rs 40 to get one chart open means stop and fix the page), spend up to Rs 7,000 more on the winner only. Kill the other two.")
    d.dated("21–23 Dec", "Matching, kindly", "Wedding season is when astrology ads get loud. Storyboard18 wrote about that noise in November 2024. Our sentence stays: “Check kundli matching free. It is a traditional score, not a verdict on two people.”")
    d.dated("24–26 Dec", "Quiet", "No new ads over the holiday days unless a family member is watching the account. A spend cap does not watch itself on Christmas morning.")
    d.dated("28–31 Dec", "Last Rs 5,000 or less", "Only if the gate mid-month passed. Otherwise this money stays unspent. Unspent is allowed. The cap is a ceiling, not a target.")
    d.h2("Twelve posts, three a week, all free to publish")
    posts = [
        ("1 Dec", "What a kundli is, in four lines, and the free button."),
        ("3 Dec", "A Saturday panchang, from our own page, with the city named."),
        ("5 Dec", "One famous chart: facts and the source, no prediction."),
        ("8 Dec", "Screen recording: open Jyotish Studio, no account needed for the chart."),
        ("10 Dec", "Matching: what a guna score does not decide."),
        ("12 Dec", "A free remedy from the first step of the ladder. No gemstone."),
        ("15 Dec", "Tarot as reflection, not as a verdict. One card."),
        ("17 Dec", "“The chat is a computer.” Show the 8-question line."),
        ("19 Dec", "University: weekends, one hour, fees on the page, email only, not a degree."),
        ("22 Dec", "A film, with “presenter is AI-generated” in the first line of the caption."),
        ("26 Dec", "Numerology or Vastu, one honest limit of the tool."),
        ("29 Dec", "Thank-you post: what we fixed this month from visitors’ notes. No fake user count."),
    ]
    for when, text in posts:
        d.dated(when, text, "Organic. Not boosted unless it is one of the three tested creatives and the cap still has room.")
    d.h2("What we measure, and what we refuse to invent")
    d.bullets([
        "Rupees spent. Clicks. Cost per click. We get these from Meta.",
        "Chart opens. We only write a number if our own counter shows it.",
        "People who hit the free AI cap. This number decides January. If we cannot count it, counting it is the first January job, and credits stay off.",
        "We do not publish “10,000 users” because a milestone feels nice. The site’s own rule is no fake numbers. The plan inherits it.",
    ])
    d.gate(
        "Gate B — Thursday 31 December 2026",
        "Ads, if they ran, stayed inside Rs 15,000. Every ad offered a free tool that the landing page really has. We have a written cost per chart open, or a written reason we could not measure it.",
        "January does not add a payment button. Consultation waits until we know whether anyone is even in the free room.",
    )
    d.note("Footfall we bought with a scare is not footfall we can keep. Invite. Do not frighten.")


def month3(d: Doc):
    d.new_page("January 2027", "January — consultation")
    d.h1("January: the computer first, then five people.", "not all at once. not the 108 faces.")
    d.body("The question was: should bot astrologers and human astrologers come in one go, or with a gap? With a gap. The bots are already on, and they must stay clearly computer. The humans are not on. Mixing them in one week would let a visitor think a story character is a person they paid.")
    d.h2("What “activate” actually means")
    d.card("The bots — already alive, keep them caged and kind", [
        "They answer from a calculated chart. They are not allowed to invent the astronomy. The page says they are a program, and that they are not medical, legal, financial or safety advice. Keep that sentence on the first screen, not in a footer only.",
        "Free allowance: 8 questions or 8 minutes in 24 hours, one free session a network a day, Google sign-in. This is the product in January, not a teaser for a product.",
        "Do not add more characters. 108 fictional portraits is already a crowd. Adding more makes the lie easier to believe. If a character’s costume or title implies a real lineage, soften the title before any ad points at the chat.",
        "Paid credits: a switch, not a plan. See the gate below. Prices, if we ever show them, go on the legal page first, in the same words as the button.",
    ], accent=TEAL, kicker="Bots")
    d.card("The humans — a pilot, not a marketplace", [
        "Need, before the first paid minute: a payment account in the legal name; a chartered accountant’s note on GST and invoices; a one-page agreement a lawyer has seen; a refund path; a person on our side who reads complaints for two hours a day; and five real astrologers, not fifty.",
        "How we find them: open the enroll form to people we invite, not to the open internet. Invite 15. Ask each for one sample reading of a chart we provide, with no fear and no guaranteed event. Accept 5. Tell the other 10 the truth: “not this month”.",
        "The enroll page exists in the project and is locked on purpose. Unlocking it to the world in January would fill it with people we cannot vet. An invite link, or a private form, is the tool. A public “join as astrologer” button can wait until the five have worked a month.",
        "One product only: Rs 249 for 10 minutes, chat or voice, by appointment in a two-hour evening window. Not Rs 10 a minute. Not a 24-hour promise we cannot keep. AstroTalk can do 24 hours because they have thousands of people. We have five.",
        "Suggested share, so the work is worth their evening: Rs 150 to them, the rest to the house before the gateway. Pay weekly, by bank or UPI, once the gateway settles. If we cancel or they miss the slot, the visitor is refunded in full.",
        "Languages: only the languages that person really speaks. Do not tick eight languages to look large.",
    ], accent=PINK, kicker="Humans")
    d.h2("The gap, drawn as a rule")
    d.bullets([
        "1–10 January: bots only, still free. Count how many people use up the 8 questions. Read the AI bill for November and December.",
        "11–17 January: accountant, payment account, agreement draft. No human goes live. No credit button, unless the cap-gate below is already obviously passed and the bill is in our hands.",
        "18–24 January: sample readings. Choose five. Put their real names on a private list. Do not use generated portraits for them. A real photo only with their written yes.",
        "From 25 January: the five can take appointments. The bot remains the front door. A line on the chat says “a real person is a different button, and costs Rs 249”. The story characters are never on that button.",
        "Every three weeks after, we may add five more, only if the first five had real paid sessions and no serious complaint. If the appointment book is empty, we add nobody. Empty is information.",
    ])
    d.h2("January dates")
    d.dated("Mon 4 Jan", "The bill and the cap", "Write two numbers: people who hit the free limit in the last 7 days, and rupees the AI provider charged in December. If either number is “we cannot see it”, that is the week’s only job.")
    d.dated("11 Jan", "Accountant", "One sitting. Questions: which name invoices use (the legal name, not “University”), GST in your state, whether a sole proprietor is enough for a pilot, and what a refund looks like on a tax invoice. The teaching name is not a UGC university and must not be the name on a tax invoice.")
    d.dated("13 Jan", "Gateway", "Open the payment account only if Gate C is passed or we are sure the human pilot will take even a few payments. Razorpay’s published domestic fee is 2% plus 18% GST on the fee. Confirm the live price that day. Do not sign an annual lock-in.")
    d.dated("18–24 Jan", "Vetting week", "Fifteen invitations. Five yeses. A written code: no fear, no medical orders, no guaranteed marriage or death, no black magic, refund if they no-show. All five points initialled. This is a list for a lawyer to turn into a contract, not the contract itself.")
    d.dated("Sun 25 Jan", "First evening", "Two hours. The founder sits in. The first three sessions are watched for kindness, not for “accuracy”. We cannot audit the future. We can audit whether someone frightened a customer.")
    d.dated("31 Jan", "Decide February’s humans", "If fewer than five paid sessions happened, we do not recruit more. We ask the five what was clumsy. Clumsy is allowed in week one. Cruel is not.")
    d.card("What it costs", [
        "Cap: Rs 10,000. Inside it: the accountant (budget Rs 5,000–15,000, so if the quote is at the top, ads this month are zero), stamp paper or e-sign if the lawyer wants it, and at most Rs 3,000 of ads pointing at the free chart, not at “talk to a pandit”.",
        "We do not pay the five a salary. They earn from sessions. If that feels too thin, we say so before they agree, not after.",
        "A missed refund comes out of our share first, then out of next week’s payout. Write that in the agreement.",
    ], accent=WARN, kicker="Purse")
    d.gate(
        "Gate C — Sunday 10 January, for credits",
        "At least 50 people hit the free AI cap in the previous 7 days, and we have the provider bill, and a paid answer would cost us less than a third of its price.",
        "Credits stay “opening soon”, which is what the page already says. This is a success, not a delay, if the demand is not there.",
    )
    d.gate(
        "Gate C2 — Sunday 24 January, for humans",
        "Ten or more visitors have asked for a real person (count them; do not guess), five astrologers have signed, and the payment account can refund.",
        "Humans stay opening soon. The bots carry February as well. We do not fill the page with fictional stand-ins.",
    )
    d.note("A bot and a human in one go would be like opening the school play and the hospital on the same stage. The audience could not tell the actors from the doctors.")


def month4(d: Doc):
    d.new_page("February 2027", "February — teaching")
    d.h1("February: one class, on a weekend.", "name the teacher. then take the fee.")
    d.body("The University pages are already a good brochure: 16 certificates of 8–12 weeks, 3 diplomas of 6–9 months, 2 postgraduate diplomas of about a year, Saturday and Sunday only, one hour, morning 10:00 or evening 6:30. Fees come only from the table: Rs 2,888, Rs 4,888, Rs 6,888, Rs 8,888. Certificates and diplomas are not degrees and are not UGC or government recognised. That sentence is already the law of the page. February does not loosen it.")
    d.h2("Why not all the courses")
    d.body("Saptarishis can show a menu of courses because they have named teachers and years of classes. We will have, in February, one teacher we can put on the page. Opening twenty-one courses with one teacher, or with no teacher, is a brochure pretending to be a college. We open the course that person can actually teach.")
    d.bullets([
        "Pick the course by what visitors asked in November and December, not by what sounds grand. A foundations certificate is a better first room than a year-long diploma.",
        "The fee is the table fee for that length. For a certificate of up to 3 months, that is Rs 2,888. Do not invent an “opening offer” below the table. Do not charge more than the table either.",
        "One batch: Saturday and Sunday, one hour, either 10:00 or 18:30, not both, unless two teachers exist.",
        "Cap the room at 25 faces. Run it if 8 have paid by 20 February. Fewer than 8: write to them and move the start, and refund anyone who wants to leave.",
        "27 February 2027 is a Saturday. That is the earliest honest first class, and only if the gate passed on the 20th.",
    ])
    d.h2("What we need before anyone pays")
    d.dated("1–5 Feb", "The teacher, in writing", "Real name on the course page. Languages. A short note of what they will not teach (medical orders, guaranteed predictions). Share: half of fees actually collected for this batch, paid after the second week, so we are not paying for seats that refund. A lawyer should see this before it is signed. It is a pilot share, not a forever rule.")
    d.dated("6 Feb", "The classroom tool", "A one-hour class does not fit a free Zoom meeting, which cuts group calls around 40 minutes. Budget about Rs 1,500 for a month of a paid meeting plan and check the live price. Google Meet’s current limit must be checked the same day, not remembered.")
    d.dated("8 Feb", "Admissions that we can actually receive", "Today, Apply opens the visitor’s email app and saves a copy only on their device. That is honest and fragile. Before we ask for money, applications must land in an inbox we read every day. A simple form that emails us is enough. A student portal is not.")
    d.dated("8–14 Feb", "The payment link", "One payment link for Rs 2,888, in the legal name, with the course name in the description. The page says: a seat is held only after we reply and the payment shows. The “not a degree” line sits next to the button, not on another page only.")
    d.dated("20 Feb", "The count", "Paid seats, not “interested” emails. Interested is kind. Paid is the gate.")
    d.dated("Sat 27 Feb", "First class, if the gate passed", "Read the disclaimer in the first five minutes. Take attendance. Record only if every student can be seen agreeing. No income promise. No “you will become an astrologer and earn”.")
    d.card("Refunds, proposed — a lawyer must confirm", [
        "If we cancel the batch: full refund within 7 days.",
        "If a student cancels before the first class: full refund, minus the gateway fee if the gateway does not return it. Say this in the email, so it is not a surprise.",
        "After the second class: no refund, except if we fail to hold the class.",
        "These are proposed rules for the pilot, not a statute. Do not paste them onto the site until a lawyer has said they are fair under the Consumer Protection Act and your state’s practice.",
    ], accent=WARN, kicker="Not yet legal text")
    d.card("The arithmetic, again, so the teacher conversation is calm", [
        "8 × 2,888 = Rs 23,104. Teacher’s half Rs 11,552. Gateway about Rs 545. Left about Rs 11,000 for the month, before the meeting tool.",
        "12 × 2,888 = Rs 34,656. Teacher Rs 17,328. Gateway about Rs 818. Left about Rs 16,500.",
        "25 × 2,888 = Rs 72,200. That is the full room. Do not spend it in your head in January.",
        "A second course opens only in April, and only if this batch’s attendance stays above 70% of enrolled students across the first four classes.",
    ], accent=TEAL, kicker="Sums")
    d.gate(
        "Gate D — Friday 20 February 2027",
        "A named teacher has signed. At least 8 people have paid Rs 2,888. The inbox is being read. The not-a-degree line is on the payment page.",
        "Postpone. Refund anyone who asks. Do not teach an empty room to “keep the date”. Do not open a second course to hide a quiet first one.",
    )
    d.note("A certificate is a thank-you for finishing our class. It is not a degree. Say that on the first day, out loud, even if it feels awkward. Awkward is cheaper than a complaint.")


def month5(d: Doc):
    d.new_page("March 2027", "March — shop, then B2B")
    d.h1("March: one object in the hand.", "then, maybe, a shop that asks.")
    d.body("Shopping comes before B2B because we should not offer to supply a shop with a thing we have never packed ourselves. The shop on the site is locked, and its prices are placeholders. Unlocking the whole catalogue would put made-up prices in front of real people. That breaks rule 2.")
    d.h2("Two honest ways to have a first product")
    d.card("Path 1 — a thing we wrote", [
        "A short PDF we wrote ourselves, sold at a clear price, for example Rs 199, about how to read our own software. No borrowed book. No scanned copyrighted pages. The Library already keeps copyrighted books as reference only. The shop must not undo that.",
        "Cost is our time, already spent, plus the gateway. This path needs no Rs 30,000 stock budget. If cash is tight, this is the path. The March stock cap stays unspent, and that is allowed.",
    ], accent=TEAL, kicker="No warehouse")
    d.card("Path 2 — a thing we can post", [
        "One SKU. A book we have the right to sell, or a rudraksha or gem only if we have a supplier, a note of what is and is not certified, and a return rule. Photos of the actual object, not a generated glow.",
        "Write the cost before the price: buy price, packing, courier. If double the cost feels silly or unfair, do not sell it. “Energised” may only mean a described act (“a named person will chant this, for this long”). It may not mean a result.",
        "Cash on delivery only up to an amount we can afford to lose if the parcel bounces. UPI after we confirm stock is safer for a first month. The old shop draft spoke of confirming orders before payment. Keep that instinct.",
    ], accent=PINK, kicker="If we buy stock")
    d.h2("March dates")
    d.dated("1–5 Mar", "Choose the path", "Digital booklet, or one physical SKU. Not both, unless the booklet is already written. Write the choice in the worksheet.")
    d.dated("8–12 Mar", "Cost sheet", "Every rupee: buy, pack, courier, gateway, and a line for returns. If a number is a guess, mark it “guess” and do not publish a price on top of it.")
    d.dated("15–19 Mar", "The page", "Unlock only that item. Hide every other category. The page states the return rule and that remedies are not medical. No countdown timer. No “only 2 left” unless it is true.")
    d.dated("22–31 Mar", "Ten orders, or fewer", "Tell people who already use the free software. Do not buy a new ad campaign for a single bead unless the free-chart ads are healthy and the cap allows Rs 3,000. The shop does not get its own launch film.")
    d.h2("B2B, after the first parcel, not before")
    d.body("B2B means a temple shop, a bookstore, or an astrologer’s counter buying from us to sell onward. The business pages exist and are locked. Their tier prices, minimum orders and lead times were written as a design, not as a supplier’s promise. They stay locked.")
    d.dated("22–26 Mar", "Five conversations", "Visit or call five shops. Do not send a public price list. Ask what they already buy and what they are short of. Listen. A conversation is not an order.")
    d.dated("29 Mar", "The ask", "If one shop asks “what would 20 of these cost”, we write a quote from the cost sheet, with a small-shop minimum we can actually pack (start at 10, not 1,000). Freight extra, said out loud. GST extra if we are registered, said out loud.")
    d.dated("Into April", "Still no public B2B site", "A PDF quote to one shop is the B2B launch. The website page opens only after that quote has been accepted and delivered once. Custom yantras and ashram accounts wait until we have made ten simple things by hand.")
    d.card("Purse", [
        "Cap if we buy stock: Rs 30,000, and only money we can watch sit in a cupboard. Cap if we sell a booklet: Rs 0 of stock, plus gateway fees that come out of the Rs 199.",
        "Do not rent a godown. A shelf at home is the warehouse. If the shelf is full and nothing has sold in three weeks, we stop buying. We do not “unlock category two” to feel busy.",
    ], accent=WARN, kicker="March cap")
    d.gate(
        "Gate E — Friday 19 March 2027",
        "A cost sheet with no blank cell is written, the return rule is on the page, and we can fulfil ten orders without inventing stock.",
        "The shop stays locked. B2B does not start. April’s puja does not borrow this failure and pretend a different room will save it.",
    )
    d.note("A shop that says “opening soon” is more trustworthy than a shop full of prices we made up on a quiet afternoon.")


def month6(d: Doc):
    d.new_page("April 2027", "April — one puja")
    d.h1("April: one lamp, not a temple chain.", "the priest quotes. then families pay.")
    d.body("Puja is last because it is the easiest room to get wrong, and the one where other people’s money and faith sit in the same envelope. Sri Mandir’s filings show how large this room can become, and how large the loss can become beside it: Rs 69.6 crore of operating revenue in FY25, and a Rs 45.3 crore loss, after raising serious venture money. We do not have that money. We also do not have their 70 temples. We have, if we are lucky, one priest who will pick up the phone.")
    d.h2("What we copy, and what we refuse")
    d.bullets([
        "We may copy the idea of a pooled rite: one priest, many names, each family pays less than a private ceremony. The founder of Sri Mandir described this as an illustration (a priest at about Rs 5,000 alone, or about Rs 7,000 for a longer group, families sharing). His numbers are not our quote.",
        "We do not copy a catalogue. The unshipped puja pages have indicative prices. They are not opened in April.",
        "We do not advertise a cure, a child, a visa, or the end of a dosha. We advertise a described rite: who chants, where, how long, whose names are read, and when the video arrives.",
        "The date is the date the priest and our own panchang agree. We do not print a festival date from memory.",
    ])
    d.h2("April dates")
    d.dated("5–9 Apr", "The priest, in writing", "A named person. A place. A rite they already know how to do. A written quote: dakshina, samagri list, travel, and what they will not do. If they will not write it down, we do not take families’ money.")
    d.dated("12 Apr", "Our price, built in the open", "Price per family = (priest + samagri + travel + a simple recording) ÷ number of families, plus about 25% for our time, rounded to a number a person can remember. Show the sum on the worksheet. If the priest’s quote makes the family price feel like a luxury we would not pay ourselves, shrink the rite. Do not hide the gap inside a pretty package name.")
    d.dated("13–16 Apr", "Fifteen families, maximum", "People who already trust the free site, plus the class if it is running. A WhatsApp group. Every name spelled back to the family before the day. Payment only after the quote is fixed. Gateway or UPI to the legal name, not to a personal friend “for convenience”, unless that friend is the legal entity and the accountant has said so.")
    d.dated("The day", "Do the rite", "The priest says the names. Someone films the naming and the rite, with the priest’s yes. No stock footage. No generated priest. If a name is missed, we say so and we make it right, including a refund of that family if we cannot.")
    d.dated("Within 48 hrs", "The video", "Sent to each family. A short note of what was done. No sentence that says what the rite “will cause” in their life.")
    d.dated("26–30 Apr", "Close the book", "Write what it cost, what families said, and whether a second rite in May is deserved. Do not announce a temple network. Do not unlock the puja website. A second rite is a new plan, after this one is filed.")
    d.card("If it fails", [
        "Priest cancels: full refund within 7 days. We do not quietly move people to a different rite.",
        "We cannot film: we say so that day, and we refund anyone who paid for a recording we promised.",
        "Fewer than 8 families by the day we must buy samagri: we ask the priest if a smaller rite is still fair. If not, we refund and we wait. An empty puja is not “still blessed enough” to keep the money.",
    ], accent=PINK, kicker="Refunds")
    d.card("Purse", [
        "Cap: Rs 15,000, and only after the written quote. If the quote is Rs 18,000, we do not “find the extra” by cutting the recording or by adding families we cannot name. We shrink the rite or we wait.",
        "The 25% for our time is not a profit forecast. It is there so the organiser is not unpaid. If the sum does not cover a careful job, we do not do a careless one.",
    ], accent=WARN, kicker="April cap")
    d.gate(
        "Gate F — Sunday 11 April 2027",
        "A priest has quoted in writing. We can say, in one sentence, what the family will receive. The refund rule is in the message that asks for payment.",
        "No puja money is taken. The door stays shut. The six-month plan can end with five rooms open and this one closed, and still be a plan we kept.",
    )
    d.note("Faith is not a funnel. If a sentence would embarrass us if the family read it back, we do not print it.")


def people(d: Doc):
    d.new_page("People and tools", "People, tools, costs")
    d.h1("Who we need, and who we do not hire.", "hats, not a staff photo.")
    d.body("For six months this is a founder’s pilot. No office. No call centre. No “head of growth”. The stadiums we studied have those. We do not.")
    d.h2("Hats")
    d.card("The founder — already here", [
        "November: about 10 hours a week. December and January: about 15, because ads and complaints do not stay inside office hours. The job is reading email, watching the first sessions, and saying no to new rooms.",
        "You do not also have to be the teacher, the priest, and the packer. If you are all three, the gates will fail, and that is the plan working.",
    ], accent=VIO, kicker="Hat")
    d.card("A Hindi reader — November, then as needed", [
        "Not a full-time hire. A person who will say “this sentence is rude” or “this sentence promises a marriage”. Budget Rs 2,000 in November if they want a fee, and Rs 1,000 in any month we run Hindi ads.",
    ], accent=TEAL, kicker="Hat")
    d.card("A chartered accountant — first week of January, earlier if you like", [
        "One sitting. GST, invoice name, whether proprietor is enough, how refunds look. Budget Rs 5,000 to Rs 15,000. This is not a quote. If you already have an accountant, use them and spend less.",
        "A company (private limited) is not required to start a careful pilot. It brings a filing calendar and a cost. Ask the accountant. Do not incorporate because a pitch deck usually does.",
    ], accent=TEAL, kicker="Hat")
    d.card("A lawyer — before the first paid chat and before the first class fee", [
        "Not a celebrity firm. A lawyer who will turn our one-page lists (astrologer code, class refund, shop return, puja refund) into something we can stand behind. Budget Rs 10,000 to Rs 25,000 if it is not already inside a relationship you have. If January’s cap cannot hold both the accountant and the lawyer, the lawyer for the astrologer agreement comes first, and the class waits until February’s cap can hold the class agreement.",
    ], accent=PINK, kicker="Hat")
    d.card("Five astrologers — late January, only if the gate passes", [
        "Independent for the pilot, if the lawyer agrees with that word. Paid from sessions, Rs 150 of a Rs 249 chat in the suggestion above. No salary. No exclusive. They may leave. We may stop listing them after a serious complaint.",
    ], accent=VIO, kicker="Hat")
    d.card("One teacher — February, named on the page", [
        "Half of collected fees for that batch, after week two. Not a monthly salary. If that is not enough for the person we want, we wait for a person for whom it is enough, or we do not open the class. We do not promise students a famous teacher and then play a recording.",
    ], accent=PEACH, kicker="Hat")
    d.card("One supplier, one priest — March and April", [
        "A supplier who will sell us ten units, not a hundred. A priest who will write a quote. Neither is an employee. Neither is advertised as “our board”.",
    ], accent=WARN, kicker="Hat")
    d.h2("Tools, and what they are not")
    d.bullets([
        "The website, already built. Publishing it is a decision, not a rebuild.",
        "A short domain, if we lack one, before any paid ad. Often under Rs 1,500 a year. Check the day you buy.",
        "Email a human reads. Free tiers exist. Use one.",
        "Meta Business Suite. Free. The ads are what cost money.",
        "WhatsApp Business app. Free at our size. Do not buy the API in these six months.",
        "A meeting plan for a one-hour class. Check the live price in February. Budget about Rs 1,500.",
        "A payment gateway. Razorpay’s published domestic rate as of their May 2026 page: 2% plus 18% GST on the fee, no setup fee. Confirm before signing. PhonePe or others may differ. Pick one. Do not integrate three.",
        "A spreadsheet for the worksheets at the back of this book. A pen is also enough.",
        "No new app. No iOS build. No Android build. The phone browser is the product until a room is full.",
    ])
    d.note("Every tool that is “only Rs 499 a month” is a hire we did not admit to. Add them up before you tap subscribe.")


def cash(d: Doc):
    d.new_page("The purse", "The six-month purse")
    d.h1("The purse, with a ceiling.", "unspent is allowed.")
    d.body("This is the most we plan to risk. It is not a spend target. A month that spends half its cap, because the gate said stop, is a good month.")
    d.dated("Nov 2026", "Rs 5,000 cap", "Domain if needed, email, a Hindi reader’s fee, tea. No ads. No stock.")
    d.dated("Dec 2026", "Rs 15,000 cap", "Meta and Instagram, free-chart ads only. Stop earlier if a chart open costs more than Rs 40.")
    d.dated("Jan 2027", "Rs 10,000 cap", "Accountant first, lawyer for the astrologer list if the human gate is in play, almost no ads.")
    d.dated("Feb 2027", "Rs 8,000 cap", "Meeting tool, lawyer for the class rules if not done, small reminders to people who already visited. Not a new cold audience.")
    d.dated("Mar 2027", "Rs 0 or Rs 30,000", "Rs 0 if the product is a booklet we wrote. Rs 30,000 only for stock we can hold at home and afford not to sell.")
    d.dated("Apr 2027", "Rs 15,000 cap", "One rite, and only after a written quote. If the quote does not fit, we do not stretch.")
    d.bars(
        "Caps, if we also buy stock",
        "the tall bar is a cupboard of stock, not a sign that March matters most.",
        [
            ("November", 5 / 30, "#2DD4BF", "Rs 5,000"),
            ("December", 15 / 30, "#8B5CF6", "Rs 15,000"),
            ("January", 10 / 30, "#C4B5FD", "Rs 10,000"),
            ("February", 8 / 30, "#A78BFA", "Rs 8,000"),
            ("March stock", 30 / 30, "#FF9B7B", "Rs 30,000"),
            ("April puja", 15 / 30, "#FF6B98", "Rs 15,000"),
        ],
    )
    d.card("The two totals", [
        "With a stock cupboard: 5 + 15 + 10 + 8 + 30 + 15 = Rs 83,000.",
        "Without stock: 5 + 15 + 10 + 8 + 0 + 15 = Rs 53,000.",
        "Gateway fees and teacher or astrologer shares are not in this purse. They come out of money customers pay, after it arrives. Do not pay a teacher from the purse “in hope” of seats.",
        "If Rs 53,000 is more than the household can lose, cut December to Rs 5,000 and skip April. The free website can still be published. A plan that risks the rent is not a brave plan. It is a bad one.",
    ], accent=TEAL, kicker="Add it up")
    d.h2("Income pictures — sums, not hopes")
    d.body("Do not add these together and call the total a forecast. They are separate “if” pictures, so a meeting can see the size of a small success.")
    d.bullets([
        "If 12 students pay Rs 2,888: Rs 34,656, before the teacher’s half and the gateway.",
        "If 40 chats pay Rs 249: Rs 9,960, of which about Rs 6,000 goes to astrologers in the suggested split.",
        "If 20 booklets pay Rs 199: Rs 3,980, minus the gateway.",
        "If 15 families join a pooled rite at whatever the quote requires: write that number in April, from the quote, not from this book.",
        "None of these is likely or unlikely. We do not know. December’s worksheet is how we start to know.",
    ])
    d.h2("What we will not do, even if a cousin suggests it")
    d.bullets([
        "Borrow to buy ads, because AstroTalk spends on ads.",
        "Promise astrologers a monthly income.",
        "Promise students a career or an income.",
        "Discount a fee below the table to fill a batch.",
        "Unlock shop, B2B, and puja in the same week “for the launch”.",
        "Put a fictional pandit in a reel.",
        "Hide a refund rule until someone asks.",
        "Call the teaching arm a university on an invoice.",
    ])
    d.note("If the purse is the only page you pin above the desk, pin the gates next to it. A ceiling without a gate is just a number.")


def worksheets(d: Doc):
    d.new_page("Worksheets", "Write your numbers")
    d.h1("Write the real numbers here.", "pen is allowed. guesses are not.")
    d.body("These lines are empty on purpose. Fill them on the dates. If you do not know, write “do not know”. That sentence is allowed to appear in this book. A made-up number is not.")
    d.lines("Sunday 8 November — Gate A", [
        "Phone test done by",
        "Closed doors checked by",
        "Contact email that a human reads",
        "Friends who made a chart (count)",
    ])
    d.lines("Sunday 29 November — still no ads unless this is healthy", [
        "People outside the team who made a chart",
        "Top confusion we fixed",
        "Domain, if we bought one",
        "Rupees spent this month (cap 5,000)",
    ])
    d.lines("December ad diary — stop at Rs 15,000", [
        "Rupees spent",
        "Clicks (from Meta)",
        "Chart opens (our counter, or “do not know”)",
        "Rupees per chart open",
        "Any ad Meta rejected, and the reason",
    ])
    d.lines("10 January — Gate C, credits", [
        "People who hit the free cap in 7 days",
        "AI provider bill for December, in rupees",
        "Credits: on, or still opening soon",
    ])
    d.new_page("Worksheets", "Write your numbers")
    d.lines("24–31 January — humans", [
        "Visitors who asked for a real person",
        "Invited / accepted",
        "Paid sessions this week",
        "Refunds",
        "Complaints, in one line each",
    ])
    d.lines("20 February — Gate D, the class", [
        "Teacher’s name on the page",
        "Seats paid at Rs 2,888",
        "Start date, or “postponed”",
        "Rupees refunded",
    ])
    d.lines("19 March — Gate E, the object", [
        "Booklet or physical SKU",
        "Buy price, pack, courier",
        "Sell price",
        "Orders we can fulfil today",
    ])
    d.lines("April — the rite", [
        "Priest’s name",
        "Written quote, rupees",
        "Families paid",
        "Price each family paid",
        "Video sent on (date)",
        "Refunds",
    ])
    d.h2("The last page of numbers — 30 April 2027")
    d.lines("What we will not invent even then", [
        "Months the free site was up",
        "Total ad rupees spent",
        "Rooms we opened",
        "Rooms we left shut, and why",
        "Cash left in the purse",
    ])
    d.note("Photocopy these two pages. The book can stay clean. The copies can get tea on them.")


def glossary(d: Doc):
    d.new_page("Glossary", "Glossary")
    d.h1("A small dictionary.", "so a child can correct a grown-up.")
    items = [
        ("Ad", "A paid post. If we did not pay, it is just a post. Caps apply only to ads."),
        ("B2B", "Selling to a business. The shop then sells to a family. We are not in that room until a shop asks."),
        ("Bot / AI astrologer", "A computer program with a name and a generated face. Not a person. Not a pandit."),
        ("Cap", "The most money this plan allows in that month. You may spend less. You may not quietly spend more."),
        ("Certificate", "Our paper for finishing our class. Not a degree. Not a government licence to practise."),
        ("Chart open", "A person actually generated a kundli. A click is not a chart open. A like is not a chart open."),
        ("Dakshina", "The offering paid to the priest for the rite. It is part of the quote, not a tip we guess afterwards."),
        ("Footfall", "People who came. In this plan, preferably people who opened a chart."),
        ("Gate", "A test with a date. Fail it, and the next room stays shut."),
        ("Gateway", "Razorpay or a similar company that moves the payment. They keep a fee. Their May 2026 public domestic rate was 2% plus GST on the fee."),
        ("GST", "A tax. Registration often starts at Rs 20 lakh of services a year, Rs 10 lakh in some states. Ask a chartered accountant. Do not take this sentence as the filing."),
        ("Human astrologer", "A real person who signed the code and can be phoned."),
        ("Invoice name", "The legal name of the business. Not “University of Astro Prophecies”, which is the teaching name on the site."),
        ("Landing page", "The page an ad opens. It must be the thing the ad described."),
        ("Pixel", "A small counter Meta gives us. It is a tracker. The privacy page must mention it first."),
        ("Placeholder price", "A number drawn so a page looked finished. It is not a price. Our shop and puja drafts have these. They are locked so they cannot be charged."),
        ("Pooled puja", "Many families, one rite, names read out. Cheaper for each family. Only after a priest agrees in writing."),
        ("Run-rate", "A speed (“we are currently doing about this much”). Not the same as a year that has been added up and filed."),
        ("SKU", "One specific thing for sale. March is allowed one."),
        ("UGC", "The university regulator. We are not recognised by it. We say so on the page."),
    ]
    for term, meaning in items:
        d.card(term, [meaning], accent=VIO)
    d.note("If a new word appears in a meeting and it is not in this list, ask what it costs and what it promises. Then write it in the margin.")


def sources(d: Doc):
    d.new_page("Sources", "Sources")
    d.h1("Where the other people’s numbers live.", "so you can check us.")
    d.body("Opened while writing this plan, in October 2026. Pages change. If a number matters to a decision, open the link again that week. Our own fees and the free-chat limits are from our site, not from these articles.")
    d.source(
        "AstroTalk — Moneycontrol, 28 Jan 2026",
        "FY25 total income Rs 1,214 crore, up 85% from Rs 656 crore. Operations Rs 1,176 crore. Expenses Rs 1,129 crore. Profit before tax Rs 285 crore, with the non-cash items described in the piece.",
        "https://www.moneycontrol.com/news/business/startup/astrotalk-revenue-rises-85-to-rs-1-214-crore-in-fy25-13795476.html",
    )
    d.source(
        "AstroTalk — Entrackr, 18 Aug 2025",
        "Internal document: about Rs 1,182 crore revenue and profit over Rs 250 crore. Claimed run-rate Rs 1,600 crore. More than 20,000 astrologers. Prices Rs 10 to Rs 200 a minute.",
        "https://entrackr.com/snippets/astrotalk-appoints-deepak-khetan-as-cfo-ahead-of-planned-ipo-9673650",
    )
    d.source(
        "AstroTalk — Inc42, 12 Sep 2025 and 13 Nov 2024",
        "September 2025 feature: about 15 lakh monthly transacting users, average order about Rs 230, founder on repeat use of 25–30% of paying users. November 2024: FY24 operations Rs 651.12 crore, exports Rs 121.44 crore, profit about Rs 100 crore.",
        "https://inc42.com/features/astrotalk-plans-offline-stores-inside-astrology-giants-big-bet-before-ipo/",
    )
    d.source(
        "AstroSage — Tracxn, updated 12 Sep 2026",
        "Ojas Softech listed at Rs 50–100 crore revenue as on 31 Mar 2025, unfunded, 51 employees as on 31 Aug 2025. A compiler’s range, not a filing in our hands.",
        "https://tracxn.com/d/companies/astrosage/__OXb4RiaCxgaS1TDhRWQVBzAblf_Z7aEmNs9jUjKC4iY",
    )
    d.source(
        "AstroSage — The Company Check",
        "About 7.01 million US dollars revenue and about 64 thousand dollars net profit, as on 31 Mar 2024. An earlier year than the Tracxn range.",
        "https://www.thecompanycheck.com/company/b/astrosage/b896d81d00ff4c129",
    )
    d.source(
        "AstroSage — company claims via journalists",
        "Storyboard18, 7 Nov 2024: Pratik Pandey on 60% growth, 35% of revenue to ads, AI query volume, daily visitors. Open magazine, 4 Apr 2025: Punit Pandey on AI query volume. Global Indian, 26 Oct 2024: downloads and astrologer counts. These are claims, not filings.",
        "https://www.storyboard18.com/brand-makers/pandit-ad-wars-astrologers-compete-for-stars-in-wedding-season-showdown-46766.htm",
    )
    d.source(
        "Sri Mandir / AppsForBharat — Inc42 on FY25",
        "Operating revenue Rs 69.6 crore from Rs 18.5 crore. Loss Rs 45.3 crore from Rs 39 crore. Expenses Rs 117.9 crore. Puja and chadava expenses Rs 11.4 crore. Download and ritual claims as reported.",
        "https://inc42.com/buzz/appsforbharat-fy25-net-loss-widens-16-to-inr-45-cr/",
    )
    d.source(
        "AppsForBharat — Mint, 1 Jul 2025",
        "Rs 175 crore Series C. Valuation comment of about 175 million dollars, which the company declined to confirm. Founder on a Rs 100 crore revenue rate.",
        "https://www.livemint.com/companies/start-ups/appsforbharat-raises-175-crore-in-funding-round-led-by-susquehanna-asia-venture-11751297664639.html",
    )
    d.source(
        "Pooled puja illustration — Inc42 interview",
        "Founder’s example of group pricing and a platform share around 25%, and a typical personal puja of Rs 5,000 to Rs 6,000. An illustration, not a rate card, and not ours.",
        "https://inc42.com/startups/can-appsforbharat-build-the-uber-or-airbnb-for-indias-spiritual-tech-market/",
    )
    d.source(
        "Saptarishis Astrology — their site",
        "Free magazine and course pages. 2025 prices cited in the lessons chapter were taken from those pages (Rs 15,000 / 3 months; Rs 4,999 a month; Rs 3,000 a month or Rs 27,000). An older donation note of Rs 1–63 lives on their older weblog and may be out of date.",
        "https://saptarishisastrology.com/",
    )
    d.new_page("Sources", "Sources, continued")
    d.source(
        "Razorpay pricing",
        "Public India page, region note last updated May 2026: 2% domestic platform fee, 18% GST on the fee, no setup fee and no annual charge on that page. Confirm before you open an account. Enterprise rates are not published.",
        "https://razorpay.com/pricing/",
    )
    d.source(
        "GST threshold",
        "Commonly restated rule: Rs 20 lakh for services, Rs 40 lakh for goods-only in most states, Rs 10 lakh in some special-category states, in force since 2019. A chartered accountant applies this to your state and your PAN. Do not register, or refuse to register, on the strength of this sentence alone.",
        "https://razorpay.com/learn/gst-rules-benefits-startups-india/",
    )
    d.source(
        "Meta advertising standards",
        "Ads must match the landing page and must not use deceptive or exaggerated claims, including exaggerated health or success claims. Astrology content was not banned as a category in Meta’s 2022 comments to Cosmopolitan; sensitive interest-targeting was narrowed the same year.",
        "https://transparency.meta.com/policies/ad-standards",
    )
    d.source(
        "India click prices — a range, not a rate card",
        "Superads, July 2025–July 2026: India median CPC about 0.10 US dollars. Statista, February 2025: 0.15 US dollars. Agency guides in 2026 quote bands from a few rupees to tens of rupees. Exchange4media, 2026, quotes practitioners from Rs 6–7 up to a few hundred, and says the auction has no single price.",
        "https://www.superads.ai/facebook-ads-costs/cpc-cost-per-click/india",
    )
    d.source(
        "This book’s look",
        "Colours, dark grid, violet-to-pink pills and teal highlights follow the public site tringly.ai as it appeared on 29 October 2026. Their product is an AI phone agent for shops and restaurants. We did not copy their words, their logo, or their claims.",
        "https://www.tringly.ai/",
    )
    d.source(
        "Our own site, which this plan must not outrun",
        "Free chat: 8 questions or 8 minutes. Credits not for sale. Human astrologers opening soon. Shop, puja, business and astrologer enrol locked. University fees from the fee table only. Certificates are not degrees. Chat characters are fictional generated portraits.",
        "The live site and its legal pages, as built in this project on 29 October 2026.",
    )
    d.gap(8)
    d.card("What this book is not", [
        "Not a forecast. Not an offer of securities. Not legal advice, tax advice, or medical advice. Not a promise that ads will be approved, that classes will fill, or that anyone will earn.",
        "Not permission to use another company’s numbers in our ads. Those numbers belong to their stories. Ours start at zero, on the worksheets.",
    ], accent=PINK, kicker="Please")


def close(d: Doc):
    d.new_page("Monday", "Do this Monday")
    d.h1("Monday 2 November, in order.", "then close the laptop.")
    d.bullets([
        "On a phone that is not yours, open the public link.",
        "Make one free chart. Send it to yourself.",
        "Tap Shop, Puja, and astrologer sign-up. Confirm they do not take an order.",
        "Read the disclaimer out loud. If you feel silly, good. A stranger will not read it unless it is in the way.",
        "Write the legal name and the email a human reads. If either is blank, that is Monday’s real work. Not ads.",
        "Ask ten people for next week. Do not ask the city.",
        "Put this book where the December cap is visible. Rs 15,000. Not “about fifteen”.",
        "Do not unlock a room. Do not redesign the logo. Do not add a character to the chat.",
    ])
    d.gap(8)
    d.house()
    d.gap(6)
    d.body("When April ends, the house may have one lit door or six. Both can be a kept promise. The promise was never the size of AstroTalk. The promise was that we would not open a door we could not stand in.")
    d.note("See you at Gate A. If the gate fails, we will still be friends with the plan.")
    # end mark
    d.gap(12)
    c = d.c
    if d.y < H - 80:
        c.setFillColor(white)
        c.setFont("Inter-Black", 18)
        c.drawString(ML, d.ry(d.y) - 18, "Astro Prophecies")
        c.setFillColor(PEACH)
        c.setFont("Caveat", 16)
        c.drawString(ML, d.ry(d.y) - 40, "Open one room at a time.")


if __name__ == "__main__":
    reg()
    build()
