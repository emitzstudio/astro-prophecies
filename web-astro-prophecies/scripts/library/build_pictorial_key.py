#!/usr/bin/env python3
"""Build the Library edition of A. E. Waite's *The Pictorial Key to the Tarot* (1910/1911).

The work and Pamela Colman Smith's 1909 card designs are in the public domain.
Source text: the proofread English Wikisource transcription
(https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot). The text is
reproduced as is; only page numbers and Wikisource navigation are removed.

Run:  python3 web-astro-prophecies/scripts/library/build_pictorial_key.py
Output: web-astro-prophecies/public/library/pictorial-key-to-the-tarot.v1.json
"""
import json, os, re, time, urllib.parse, urllib.request
from html.parser import HTMLParser

UA = "AstroProphecies-Library/1.0 (public-domain reader build script)"
BASE = "https://en.wikisource.org/w/api.php?action=parse&format=json&formatversion=2&prop=text&page="
PARTS = [("Preface", "Preface"), ("Part 1", "Part I · The Veil and its Symbols"), ("Part 2", "Part II · The Doctrine Behind the Veil"), ("Part 3", "Part III · The Outer Method of the Oracles"), ("Bibliography", "Bibliography")]
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "public", "library", "pictorial-key-to-the-tarot.v1.json")

SKIP_CLASSES = ("ws-noexport", "noprint", "pagenum", "wst-header", "mw-editsection", "reference", "cite-bracket", "ws-header")
INLINE = {"i": "*", "em": "*", "b": "**", "strong": "**"}
BLOCK = {"p", "div", "li", "h1", "h2", "h3", "h4", "dd", "td", "caption"}


class Conv(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks = []  # {"t": "p"|"c"|"h"|"img", "x": text, "src"?}
        self.buf = []
        self.skip = 0
        self.stack = []  # (tag, skipping, centered)
        self.center = 0
        self.big = 0

    def flush(self):
        text = re.sub(r"\s+", " ", "".join(self.buf)).strip()
        text = re.sub(r"\*\*\s*\*\*|\*\s*\*(?!\*)", "", text).strip()
        self.buf = []
        if not text or text in ("*", "**"):
            return
        kind = "c" if self.center else "p"
        if self.center and (self.big or re.fullmatch(r"[A-Z0-9 ,.'’:;§—\-*&]+", text)) and len(text) < 120:
            kind = "h"
        self.blocks.append({"t": kind, "x": text})

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get("class", "") or ""
        style = a.get("style", "") or ""
        skipping = tag in ("style", "script", "sup", "link") or any(c in cls for c in SKIP_CLASSES) or "display:none" in style.replace(" ", "")
        centered = "wst-center" in cls or "text-align:center" in style.replace(" ", "")
        big = "font-size:1" in style.replace(" ", "") and "font-size:1" in style.replace(" ", "")[:30] and not "font-size:100%" in style
        if tag in ("br", "img", "link", "meta", "hr", "wbr"):
            if tag == "br" and not self.skip:
                self.buf.append(" ")
            if tag == "img" and not self.skip and "mw-file-element" in cls:
                self.flush()
                src = a.get("src", "")
                if src.startswith("//"):
                    src = "https:" + src
                # ask for a sensible width from the Commons thumbnailer
                src = re.sub(r"/(\d+)px-", "/330px-", src)
                src = src.split("?")[0].replace("//thumb.wikimedia.org/", "//upload.wikimedia.org/")
                self.blocks.append({"t": "img", "x": a.get("alt", "") or "", "src": src})
            return
        if skipping:
            self.skip += 1
        if tag in BLOCK and not self.skip:
            self.flush()
        if centered:
            self.center += 1
        if big:
            self.big += 1
        self.stack.append((tag, skipping, centered, big))
        if tag in INLINE and not self.skip:
            self.buf.append(INLINE[tag])

    def handle_endtag(self, tag):
        while self.stack:
            t, skipping, centered, big = self.stack.pop()
            if t in INLINE and not self.skip:
                self.buf.append(INLINE[t])
            if t in BLOCK and not self.skip:
                self.flush()
            if skipping:
                self.skip -= 1
            if centered:
                self.center -= 1
            if big:
                self.big -= 1
            if t == tag:
                break

    def handle_data(self, data):
        if not self.skip:
            self.buf.append(data.replace("\u200b", ""))


def fetch(page):
    url = BASE + urllib.parse.quote("The_Pictorial_Key_to_the_Tarot/" + page.replace(" ", "_"))
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)["parse"]["text"]
        except Exception:
            time.sleep(3 + attempt * 3)
    raise SystemExit("could not fetch " + page)


def main():
    chapters = []
    for page, title in PARTS:
        conv = Conv()
        conv.feed(fetch(page))
        conv.flush()
        blocks = conv.blocks
        # drop images' caption duplicates and consecutive duplicate headings
        # Wikisource's running header ("by … illustrated by …" + page title) is navigation, not the book.
        while blocks and blocks[0]["t"] == "p" and (blocks[0]["x"].startswith("by Arthur Edward Waite") or blocks[0]["x"] == title.split(" · ")[-1]):
            blocks = blocks[1:]
        clean = []
        for b in blocks:
            if clean and b["t"] != "img" and clean[-1].get("x") == b["x"]:
                continue
            # the half-title and title pages repeat the same two lines
            if len(clean) >= 2 and b["t"] != "img" and clean[-2].get("x") == b["x"] and len(clean) < 6:
                continue
            clean.append(b)
        if len(clean) >= 2 and clean[1].get("x") == clean[-1].get("x") == None:
            pass
        chapters.append({"id": page.lower().replace(" ", "-"), "title": title, "blocks": clean})
        time.sleep(2)
    book = {
        "slug": "pictorial-key-to-the-tarot",
        "title": "The Pictorial Key to the Tarot",
        "subtitle": "Being Fragments of a Secret Tradition under the Veil of Divination",
        "author": "Arthur Edward Waite",
        "illustrator": "Pamela Colman Smith",
        "year": "1910 (illustrated edition 1911)",
        "source": "English Wikisource proofread transcription",
        "sourceUrl": "https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot",
        "chapters": chapters,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(book, f, ensure_ascii=False, separators=(",", ":"))
    words = sum(len(b.get("x", "").split()) for c in chapters for b in c["blocks"])
    print("wrote", os.path.normpath(OUT), os.path.getsize(OUT), "bytes,", words, "words")


if __name__ == "__main__":
    main()
