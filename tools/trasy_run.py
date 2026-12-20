"""Trasy szlaków dla jednego miejsca (np. HUB=h-zakopane python3 tools/trasy_run.py), ta sama logika co szlaki_trasy.ipynb, bez Colaba.
Wynik: szlaki_trasy.json, potem python3 tools/trasy_import.py szlaki_trasy.json"""
import os
import math, re, difflib

def hav(a, b):
    R = 6371.0; p1, p2 = math.radians(a[1]), math.radians(b[1]); dl = math.radians(b[0] - a[0]); dp = p2 - p1
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))

def chain(ways):
    """Łączy drogi relacji w jedną linię [lon,lat]; zwraca (linia, suma skoków w km)."""
    line = []; jump = 0.0
    for w in ways:
        pts = [[p["lon"], p["lat"]] for p in w]
        if len(pts) < 2: continue
        if not line: line = pts; continue
        if hav(line[-1], pts[0]) <= hav(line[-1], pts[-1]):
            jump += hav(line[-1], pts[0]); line += pts
        else:
            jump += hav(line[-1], pts[-1]); line += pts[::-1]
    return line, jump

def length(line): return sum(hav(line[i], line[i + 1]) for i in range(len(line) - 1))

def resample(line, step_km, nmax=300):
    L = length(line); n = max(2, min(nmax, int(L / step_km) + 1)); out = [line[0]]; acc = 0; tgt = L / (n - 1); k = 1; nxt = tgt
    for i in range(len(line) - 1):
        d = hav(line[i], line[i + 1])
        while d > 0 and acc + d >= nxt - 1e-9 and len(out) < n - 1:
            t = (nxt - acc) / d; out.append([line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t]); nxt += tgt
        acc += d
    out.append(line[-1]); return out

def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; best = -1; bi = 0
    for i in range(1, len(pts) - 1):
        p = pts[i]; dx, dy = b[0] - a[0], b[1] - a[1]; q = dx * dx + dy * dy
        t = 0 if q == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / q))
        d = math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
        if d > best: best, bi = d, i
    if best <= eps: return [a, b]
    return rdp(pts[:bi + 1], eps)[:-1] + rdp(pts[bi:], eps)

def climb(el, thr=3.0):
    """Suma podejść i zejść z wygładzonego profilu (próg odfiltrowuje szum DEM)."""
    if len(el) < 3: return 0, 0
    s = [sum(el[max(0, i - 1):i + 2]) / len(el[max(0, i - 1):i + 2]) for i in range(len(el))]
    up = dn = 0.0; ref = s[0]
    for v in s[1:]:
        if v - ref >= thr: up += v - ref; ref = v
        elif ref - v >= thr: dn += ref - v; ref = v
    return round(up), round(dn)

def clean(s): return re.sub(r"\s+", " ", re.sub(r"\(.*?\)", "", s)).strip()
def cands(n):
    b = clean(n); parts = [clean(p) for p in re.split(r"\s[–-]\s|,| i | przez | do | nad | pod ", b) if len(clean(p)) > 2]
    return list(dict.fromkeys([b] + parts[::-1]))[:4]

def score(trail, tags):
    txt = " | ".join(str(tags.get(k, "")) for k in ("name", "ref", "from", "to", "destination", "description")).lower()
    best = 0
    for c in cands(trail):
        c = c.lower()
        s = 0.9 if len(c) >= 5 and c in txt else max([difflib.SequenceMatcher(None, c, str(tags.get(k, "")).lower()).ratio() for k in ("name", "from", "to", "destination")] or [0])
        best = max(best, s)
    return best

def near(line, p, km):
    return any(hav(q, p) <= km for q in line)


import json, time, urllib.request, urllib.parse
KRAJE = []   # np. ["PL","CH"]; puste = wszystkie kraje
UA = {"User-Agent": "Mountained-routes/1.0 (mountained.pl)"}
OV = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
src = open("src/js/data.js", encoding="utf-8").read()
D = json.loads(src[src.index("{"):src.rindex("}")+1])
hubs = [h for h in D["hubs"] if not h.get("fo") and h["id"] != "h-scranton" and (not KRAJE or h["c"].split(",")[0] in KRAJE) and any(not k.get("del") for k in h["hikes"]) and (not os.environ.get("HUB") or h["id"] in os.environ["HUB"].split(","))]
print("miejsc:", len(hubs), "szlaków:", sum(1 for h in hubs for k in h["hikes"] if not k.get("del")))
def ov(q):
    for t in range(4):
        try:
            time.sleep(2)
            return json.loads(urllib.request.urlopen(urllib.request.Request(OV[t % 2], data=urllib.parse.urlencode({"data": q}).encode(), headers=UA), timeout=200).read())["elements"]
        except Exception as e: print("  overpass:", str(e)[:60]); time.sleep(15)
    return []
def elev(pts):
    out = []
    for i in range(0, len(pts), 100):
        c = pts[i:i+100]
        u = "https://api.open-meteo.com/v1/elevation?latitude=" + ",".join("%.5f" % p[1] for p in c) + "&longitude=" + ",".join("%.5f" % p[0] for p in c)
        for t in range(4):
            try: time.sleep(1.2); out += json.loads(urllib.request.urlopen(u, timeout=60).read())["elevation"]; break
            except Exception as e: print("  elev:", str(e)[:60]); time.sleep(10)
        else: return None
    return out
res = []
for n, h in enumerate(hubs):
    dy = 0.3; dx = 0.3 / max(0.3, math.cos(math.radians(h["y"])))
    bb = "%f,%f,%f,%f" % (h["y"]-dy, h["x"]-dx, h["y"]+dy, h["x"]+dx)
    rels = ov('[out:json][timeout:180];relation["route"~"^(hiking|foot)$"](%s);out tags geom;' % bb)
    print("  relacji OSM:", len(rels), "przykłady:", [(e.get("tags", {}).get("name") or e.get("tags", {}).get("ref") or "?") for e in rels[:12]])
    R = []
    for e in rels:
        ways = [m["geometry"] for m in e.get("members", []) if m.get("type") == "way" and m.get("geometry")]
        line, jump = chain(ways)
        if len(line) < 2: continue
        L = length(line)
        if L < 0.3 or L > 80 or jump > 0.2 * L + 0.3: continue
        R.append((e.get("tags", {}), line, L))
    print("  relacji po złożeniu:", len(R), "przykłady:", [((tg.get("name") or tg.get("ref") or "?"), round(L, 1)) for tg, line, L in R[:12]])
    aux = None
    for i, k in enumerate(h["hikes"]):
        if k.get("del"): continue
        best = None
        for tg, line, L in R:
            s = score(k["n"], tg)
            if k.get("ll") and near(line, k["ll"], 0.4): s += 0.3
            if s >= 0.62 and (not best or (s, L) > (best[0], best[3])): best = (s, tg, line, L)
        if not best:
            print("  brak:", k["n"], "najlepszy wynik", round(max([score(k["n"], tg) for tg, line, L in R] or [0]), 2))
            continue
        s, tg, line, L = best
        if hav(line[0], [h["x"], h["y"]]) > hav(line[-1], [h["x"], h["y"]]): line = line[::-1]
        rs = resample(line, 0.12); el = elev(rs)
        if not el or len(el) != len(rs): continue
        up, dn = climb(el); ti = max(range(len(el)), key=lambda j: el[j])
        if aux is None:
            aux = ov('[out:json][timeout:180];(node["amenity"="parking"](%s);way["amenity"="parking"](%s);node["amenity"="drinking_water"](%s);node["natural"="spring"](%s););out center tags;' % (bb, bb, bb, bb))
        pk, wt = [], []
        for e in aux:
            p = [e.get("lon", (e.get("center") or {}).get("lon")), e.get("lat", (e.get("center") or {}).get("lat"))]
            if p[0] is None: continue
            t = e.get("tags", {})
            if t.get("amenity") == "parking":
                if t.get("access") in ("private", "customers", "no") or t.get("parking") in ("underground", "multi-storey"): continue
                d = hav(p, line[0])
                if d <= 0.7: pk.append((d, p))
            elif t.get("drinking_water") != "no" and (t.get("amenity") == "drinking_water" or t.get("natural") == "spring"):
                d = min(hav(p, q) for q in rs)
                if d <= 0.1: wt.append((d, p))
        pk = [[round(p[0], 5), round(p[1], 5)] for d, p in sorted(pk)[:2]]
        wt = [[round(p[0], 5), round(p[1], 5)] for d, p in sorted(wt)[:5]]
        sm = rdp(rs, 0.0001); st = max(1, len(el) // 48)
        res.append({"hub": h["id"], "i": i, "n": k["n"], "match": tg.get("name") or tg.get("ref") or "", "sim": round(s, 2),
            "line": [[round(p[0], 4), round(p[1], 4)] for p in sm], "km": round(L, 1), "up": up, "dn": dn, "mx": round(max(el)), "mn": round(min(el)),
            "prof": [round(v) for v in el[::st]], "top": [round(rs[ti][0], 5), round(rs[ti][1], 5)], "pk": pk, "wt": wt})
    print(n + 1, "/", len(hubs), h["n"], "– znaleziono", sum(1 for r in res if r["hub"] == h["id"]), "z", sum(1 for k in h["hikes"] if not k.get("del")))
    json.dump(res, open("szlaki_trasy.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("gotowe:", len(res))
