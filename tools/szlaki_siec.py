#!/usr/bin/env python3
"""Sieć znakowanych szlaków pieszych (OpenStreetMap, ODbL) → szlaki/<x>_<y>.json (kafelki 0.25°, jak pistes/).
Uruchamia GitHub Actions (.github/workflows/szlaki-siec.yml). Użycie: python3 tools/szlaki_siec.py [region ...]
Wiersz kafelka: [kolor, spakowana linia, nazwa, id relacji, 1 gdy łańcuchy lub ubezpieczenia]; kolor: 0 czerwony, 1 niebieski, 2 zielony, 3 żółty, 4 czarny, 5 inny."""
import json, math, os, re, shutil, sys, time, urllib.parse, urllib.request

CELL = 0.25
REGIONS = {  # nazwa: (południe, zachód, północ, wschód)
    "tatry": (49.08, 19.65, 49.33, 20.40),
    "madeira": (32.62, -17.28, 32.88, -16.65),
    "porto-santo": (33.00, -16.45, 33.12, -16.27),
    "zermatt": (45.90, 7.55, 46.30, 7.92),
    "grindelwald": (46.50, 7.85, 46.82, 8.32),
    "kandersteg": (46.35, 7.55, 46.56, 7.82),
    "melchsee": (46.72, 8.18, 46.84, 8.45),
    "engelberg": (46.72, 8.30, 47.08, 8.75),
    "alpstein": (47.20, 9.25, 47.42, 9.55),
    "liechtenstein": (46.90, 9.25, 47.35, 9.75),
}


def auto_regions(codes, only=None):
    """regiony z huba: prostokąt wokół jego punktów szlaków (data.js); kody krajów po przecinku, np. IT,AT; PLB = Bieszczady"""
    sys.path.insert(0, "tools")
    from data import load
    out = {}
    for h in load()["hubs"]:
        if not ((h.get("c") in codes) or (h["id"] in codes)) or not h.get("hikes"): continue
        pts = [(x["ll"][0], x["ll"][1]) for x in h["hikes"] if x.get("ll")] + [(h["x"], h["y"])]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        m = 0.04
        w, e = max(min(xs) - m, h["x"] - 0.3), min(max(xs) + m, h["x"] + 0.3)
        so, n = max(min(ys) - m, h["y"] - 0.2), min(max(ys) + m, h["y"] + 0.2)
        w, e = min(w, h["x"] - 0.06), max(e, h["x"] + 0.06); so, n = min(so, h["y"] - 0.05), max(n, h["y"] + 0.05)
        out[h["id"]] = (round(so, 3), round(w, 3), round(n, 3), round(e, 3))
        # punkty poza prostokątem huba (np. Śnieżnik przy Kotlinie Kłodzkiej): własny mały prostokąt
        for i, (x, y) in enumerate(p for p in pts if not (w <= p[0] <= e and so <= p[1] <= n)):
            out[f"{h['id']}#{i}"] = (round(y - 0.05, 3), round(x - 0.07, 3), round(y + 0.05, 3), round(x + 0.07, 3))
    return out


UA = {"User-Agent": "Mountained-trails/1.0 (mountained.pl)"}
OV = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
CNAMES = {"red": 0, "blue": 1, "green": 2, "yellow": 3, "black": 4}


def ov(q):
    for t in range(8):
        try:
            time.sleep(2)
            req = urllib.request.Request(OV[t % 2], data=urllib.parse.urlencode({"data": q}).encode(), headers=UA)
            return json.loads(urllib.request.urlopen(req, timeout=300).read())["elements"]
        except Exception as e:
            print("  overpass:", str(e)[:80]); time.sleep(45)
    return None


def colour(tags):
    c = (tags.get("colour") or tags.get("color") or "").lower()
    if c in CNAMES: return CNAMES[c]
    m = re.match(r"([a-z]+):", (tags.get("osmc:symbol") or "").lower())
    return CNAMES.get(m.group(1), 5) if m else 5


def simplify(P, tol=0.00006):
    if len(P) < 3: return P
    keep = [False] * len(P); keep[0] = keep[-1] = True; stack = [(0, len(P) - 1)]
    while stack:
        a, b = stack.pop(); ax, ay = P[a]; dx, dy = P[b][0] - ax, P[b][1] - ay; L = dx * dx + dy * dy; best, at = 0, None
        for i in range(a + 1, b):
            px, py = P[i][0] - ax, P[i][1] - ay; t = max(0, min(1, (px * dx + py * dy) / L)) if L else 0; d = math.hypot(px - t * dx, py - t * dy)
            if d > best: best, at = d, i
        if best > tol: keep[at] = True; stack += [(a, at), (at, b)]
    return [p for p, k in zip(P, keep) if k]


def pack(P):
    out, px, py = [], 0, 0
    for x, y in P:
        ix, iy = round(x * 1e5), round(y * 1e5); out += [ix - px, iy - py]; px, py = ix, iy
    return out


def main():
    args = sys.argv[1:]
    if args and args[0].startswith("@"):  # @IT,AT  albo  @h-bieszczady
        REGIONS.update(auto_regions(args[0][1:].split(",")))
        regs = [r for r in REGIONS if r not in ("tatry",) and r in auto_regions(args[0][1:].split(","))]
    else:
        if not args:  # pełny przebieg obejmuje też całe kraje i Patagonię (prostokąty wokół punktów z data.js)
            sys.path.insert(0, "tools")
            from data import load
            REGIONS.update(auto_regions(["IS", "KG", "NZ"] + [h["id"] for h in load()["hubs"] if h["c"] in ("AR", "CL") and h["y"] < -38]))
        regs = args or list(REGIONS)
    cells, seen, nrel = {}, set(), 0
    for rg in regs:
        s, w, n, e = REGIONS[rg]
        rels = ov('[out:json][timeout:280];relation["route"~"^(hiking|foot)$"](%f,%f,%f,%f);out body geom;' % (s, w, n, e))
        if rels is None:
            print(rg, "– Overpass nie odpowiada, pomijam"); continue
        print(rg, "relacji:", len(rels))
        hard = ov('[out:json][timeout:280];relation["route"~"^(hiking|foot)$"](%f,%f,%f,%f);way(r)->.w;(way.w["safety_rope"="yes"];way.w["assisted_trail"="yes"];way.w["via_ferrata_scale"];way.w["highway"="via_ferrata"];);out ids;' % (s, w, n, e))
        if hard is None:
            print(rg, "– brak danych o łańcuchach, pomijam region"); continue
        hard = {x["id"] for x in hard}
        print(rg, "odcinków z łańcuchami:", len(hard))
        for r in rels:
            tg = r.get("tags", {}); name = (tg.get("name") or tg.get("ref") or "")[:70]; c = colour(tg)
            if tg.get("network") in ("iwn",) : continue
            nrel += 1
            for m in r.get("members", []):
                if m.get("type") != "way" or not m.get("geometry"): continue
                key = (m.get("ref"), c)
                if key in seen: continue
                seen.add(key)
                P = simplify([(p["lon"], p["lat"]) for p in m["geometry"]])
                if len(P) < 2: continue
                mid = P[len(P) // 2]; k = f"{math.floor(mid[0] / CELL)}_{math.floor(mid[1] / CELL)}"
                cells.setdefault(k, []).append([c, pack(P), name, r["id"]] + ([1] if m.get("ref") in hard else []))
    tot = sum(len(v) for v in cells.values())
    if tot < 50: sys.exit(f"Za mało odcinków ({tot}) – nie nadpisuję danych.")
    os.makedirs("szlaki", exist_ok=True)
    for k, v in cells.items():
        fp = f"szlaki/{k}.json"
        if os.path.exists(fp):  # kolejne uruchomienia dokładają do istniejących kafelków (bez duplikatów)
            old = json.load(open(fp, encoding="utf-8"))["t"]; new = {(r[3], tuple(r[1])) for r in v}  # nowe wiersze wygrywają
            v = [r for r in old if (r[3], tuple(r[1])) not in new] + v
        json.dump({"t": v}, open(fp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(sorted(f[:-5] for f in os.listdir("szlaki") if f != "index.json"), open("szlaki/index.json", "w"), separators=(",", ":"))
    print(f"kafelków: {len(cells)}, relacji: {nrel}, odcinków: {tot}")


main()
