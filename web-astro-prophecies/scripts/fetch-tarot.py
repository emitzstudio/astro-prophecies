"""Fetch the public-domain 1909 Rider-Waite-Smith ("Roses & Lilies") scans from
Wikimedia Commons (Pamela Colman Smith, published 1909/1910, public domain) and
save 320px-wide WebP copies as public/tarot/rws/<cardId>.webp. Run: python3 scripts/fetch-tarot.py"""
import io, json, os, urllib.parse, urllib.request
from PIL import Image

UA = {"User-Agent": "AstroProphecies/1.0 (tarot asset fetch)"}
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "tarot", "rws")
os.makedirs(OUT, exist_ok=True)
MAJ = ["Fool", "Magician", "High Priestess", "Empress", "Emperor", "Hierophant", "Lovers", "Chariot", "Strength", "Hermit",
       "Wheel of Fortune", "Justice", "Hanged Man", "Death", "Temperance", "Devil", "Tower", "Star", "Moon", "Sun", "Judgement", "World"]
files = {f"M{i}": f"File:RWS1909 - {i:02d} {n}.jpeg" for i, n in enumerate(MAJ)}
for s in ["Wands", "Cups", "Swords", "Pentacles"]:
    for r in range(1, 15):
        files[f"{s}{r}"] = f"File:RWS1909 - {s} {r:02d}.jpeg"

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()

ids = list(files)
for k in range(0, len(ids), 40):
    chunk = ids[k:k + 40]
    q = urllib.parse.urlencode({"action": "query", "titles": "|".join(files[i] for i in chunk), "prop": "imageinfo",
                                "iiprop": "url", "iiurlwidth": 400, "format": "json"})
    pages = json.loads(get("https://commons.wikimedia.org/w/api.php?" + q))["query"]["pages"].values()
    by_title = {p["title"]: p["imageinfo"][0]["thumburl"] for p in pages}
    for cid in chunk:
        dest = os.path.join(OUT, f"{cid}.webp")
        if os.path.exists(dest):
            continue
        im = Image.open(io.BytesIO(get(by_title[files[cid]]))).convert("RGB")
        im.thumbnail((320, 10000)); im.save(dest, "WEBP", quality=74, method=6)
        print(cid, im.size)
