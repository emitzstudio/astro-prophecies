# Downloads each party's logo (lead image of its Wikipedia article) into public/parties/<slug>.png|svg-as-png.
# Logos are party symbols from Wikipedia/Commons; shown small, as identification only.
import json, os, re, subprocess, sys, time, urllib.parse
UA = "AstroProphecies/1.0 (https://astroprophecies.com; admin@astroprophecies.com)"
PARTIES = {"inc":"Indian_National_Congress","bjp":"Bharatiya_Janata_Party","cpi":"Communist_Party_of_India","cpim":"Communist_Party_of_India_(Marxist)","aap":"Aam_Aadmi_Party","tmc":"All_India_Trinamool_Congress","shiv-sena":"Shiv_Sena","ncp":"Nationalist_Congress_Party","dmk":"Dravida_Munnetra_Kazhagam","aiadmk":"All_India_Anna_Dravida_Munnetra_Kazhagam","sp":"Samajwadi_Party","bsp":"Bahujan_Samaj_Party","tdp":"Telugu_Desam_Party","rjd":"Rashtriya_Janata_Dal","labour-uk":"Labour_Party_(UK)","republican-us":"Republican_Party_(United_States)","ccp":"Chinese_Communist_Party"}
os.makedirs("public/parties", exist_ok=True)
def get(url, out=None):
    args = ["curl","-sL","-m","40","-A",UA,url]
    if out: args += ["-o", out]
    return subprocess.run(args, capture_output=True, text=True).stdout
for slug, art in PARTIES.items():
    dest = f"public/parties/{slug}.png"
    if os.path.exists(dest) and os.path.getsize(dest) > 500: continue
    for attempt in range(4):
        raw = get("https://en.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(art, safe="()"))
        try:
            d = json.loads(raw); break
        except Exception:
            time.sleep(3)
    else:
        print("FAIL summary", slug); continue
    src = (d.get("thumbnail") or {}).get("source") or (d.get("originalimage") or {}).get("source")
    if not src: print("no image", slug); continue
    src = re.sub(r"/\d+px-", "/250px-", src.split("?")[0]).replace("thumb.wikimedia.org", "upload.wikimedia.org")
    for attempt in range(4):
        get(src, "/tmp/logo_dl")
        if os.path.exists("/tmp/logo_dl") and os.path.getsize("/tmp/logo_dl") > 500 and open("/tmp/logo_dl","rb").read(4) != b"<!DO": break
        time.sleep(3)
    r = subprocess.run(["ffmpeg","-loglevel","error","-y","-i","/tmp/logo_dl","-vf","scale=240:240:force_original_aspect_ratio=decrease","-c:v","png",dest])
    print(slug, src[-60:], "ok" if r.returncode == 0 else "convert fail")
    time.sleep(1.5)
