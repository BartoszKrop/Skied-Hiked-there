#!/usr/bin/env python3
# (po dodaniu nowych ośrodków dopisz cokolwiek tutaj, by Actions przeliczyło trasy)
"""Trasy i wyciągi wokół ośrodków z apki → pistes/*.json (dane OpenSkiMap z OpenStreetMap, ODbL).
Uruchamia je GitHub Actions (.github/workflows/pistes.yml). Użycie: python3 tools/pistes.py [runs.geojson lifts.geojson]"""
import json, math, os, sys, shutil, urllib.request
import ijson

sys.path.insert(0, "tools")
from data import load

CELL = 0.25  # rozmiar kafelka w stopniach (ten sam w src/js/14e-pistes.js)
COL = {"novice": 0, "easy": 1, "intermediate": 2, "advanced": 3, "expert": 3, "extreme": 3}
# ośrodki z data.js i dodane w apce (tools/extra.json)
ALL = load()["resorts"] + [z for z in (json.load(open("tools/extra.json", encoding="utf-8")) if os.path.exists("tools/extra.json") else []) if z.get("mode") == "w" and not str(z["id"]).startswith("ovr:")]
RES = [(r["x"], r["y"], 10 + min(12, (r.get("k") or 0) / 40)) for r in ALL if r.get("x") is not None]
# kraje, w których trasy można kolorować jako przejechane: ich odcinki dostają numer/nazwę i skrót id najbliższego ośrodka
ALPS = {"AT", "CH", "FR", "IT", "DE", "SI", "LI", "PL"}
MARKED = [(r["id"][:8], r["x"], r["y"], 10 + min(12, (r.get("k") or 0) / 40)) for r in ALL if r.get("x") is not None and ALPS & set(str(r.get("c", "")).split(","))]
GRID = {}
for x, y, km in RES:
    for i in range(math.floor(x) - 1, math.floor(x) + 2):
        for j in range(math.floor(y) - 1, math.floor(y) + 2):
            GRID.setdefault((i, j), []).append((x, y, km, math.cos(math.radians(y))))


def near(p):
    return any(math.hypot((p[0] - x) * k, p[1] - y) * 111 <= km for x, y, km, k in GRID.get((math.floor(p[0]), math.floor(p[1])), []))


def simplify(P, tol=0.00007):
    if len(P) < 3:
        return P
    keep = [False] * len(P)
    keep[0] = keep[-1] = True
    stack = [(0, len(P) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = P[a]
        dx, dy = P[b][0] - ax, P[b][1] - ay
        L = dx * dx + dy * dy
        best, at = 0, None
        for i in range(a + 1, b):
            px, py = P[i][0] - ax, P[i][1] - ay
            t = max(0, min(1, (px * dx + py * dy) / L)) if L else 0
            d = math.hypot(px - t * dx, py - t * dy)
            if d > best:
                best, at = d, i
        if best > tol:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [p for p, k in zip(P, keep) if k]


def pack(P):
    """[x0, y0, dx, dy, …] w jednostkach 1e-5 stopnia"""
    out, px, py = [], 0, 0
    for x, y in P:
        ix, iy = round(x * 1e5), round(y * 1e5)
        out += [ix - px, iy - py]
        px, py = ix, iy
    return out


CELLS = {}


def add(kind, col, line, label="", name="", info=None):
    P = [(float(c[0]), float(c[1])) for c in line]
    if len(P) < 2 or not (near(P[0]) or near(P[-1]) or near(P[len(P) // 2])):
        return
    P = simplify(P)
    mid = P[len(P) // 2]
    key = f"{math.floor(mid[0] / CELL)}_{math.floor(mid[1] / CELL)}"
    cell = CELLS.setdefault(key, {"r": [], "l": [], "n": []})
    if kind == "l":
        cell["l"].append(pack(P))
        cell["n"].append(label)  # nazwy wyciągów w tej samej kolejności co "l"
        cell.setdefault("i", []).append(info or 0)  # typ i parametry wyciągu, też w tej kolejności
        return
    near_r = [(math.hypot((mid[0] - x) * math.cos(math.radians(y)), mid[1] - y) * 111, i, km) for i, x, y, km in MARKED if abs(mid[1] - y) < 0.3]
    rid = min(((d, i) for d, i, km in near_r if d <= km), default=(0, None))[1]
    row = [col, pack(P), label, rid or "", name if name != label else "", info or ""]
    while len(row) > 2 and not row[-1]:
        row.pop()
    cell["r"].append(row)


def features(src):
    if src.startswith("http"):
        src = urllib.request.urlopen(urllib.request.Request(src, headers={"User-Agent": "mountained.pl piste builder"}), timeout=600)
    else:
        src = open(src, "rb")
    with src as f:
        yield from ijson.items(f, "features.item")


def main():
    a = sys.argv[1:]
    runs = a[0] if a else "https://tiles.openskimap.org/geojson/runs.geojson"
    lifts = a[1] if len(a) > 1 else "https://tiles.openskimap.org/geojson/lifts.geojson"
    for f in features(runs):
        p, g = f.get("properties") or {}, f.get("geometry") or {}
        if "downhill" not in (p.get("uses") or []):
            continue
        col = COL.get(p.get("difficulty"), 4)
        label = str(p.get("ref") or p.get("name") or "")[:60]
        name = str(p.get("name") or "")[:60]
        info = {}  # oświetlenie (l) i przygotowanie inne niż zwykły ratrak (g)
        if p.get("lit"): info["l"] = 1
        if p.get("grooming") in ("mogul", "backcountry"): info["g"] = p["grooming"]
        if g.get("type") == "LineString":
            add("r", col, g["coordinates"], label, name, info)
        elif g.get("type") == "MultiLineString":
            for l in g["coordinates"]:
                add("r", col, l, label, name, info)
    for f in features(lifts):
        p, g = f.get("properties") or {}, f.get("geometry") or {}
        if p.get("status") not in (None, "operating") or g.get("type") != "LineString":
            continue
        # t typ, o osób w krzesełku/gondoli, c osób na godzinę, d czas przejazdu w s, h podgrzewane, b osłona
        info = {k: (1 if v is True else v if k == "t" else int(v)) for k, v in (("t", p.get("liftType")), ("o", p.get("occupancy")), ("c", p.get("capacity")), ("d", p.get("duration")), ("h", p.get("heating")), ("b", p.get("bubble"))) if v}
        add("l", 0, g["coordinates"], str(p.get("name") or p.get("ref") or "")[:60], info=info)
    n = sum(len(c["r"]) for c in CELLS.values())
    if n < 1000 and not a:
        sys.exit(f"Za mało tras ({n}) – nie nadpisuję danych.")
    shutil.rmtree("pistes", ignore_errors=True)
    os.makedirs("pistes")
    for k, c in CELLS.items():
        json.dump(c, open(f"pistes/{k}.json", "w"), separators=(",", ":"))
    json.dump(sorted(CELLS), open("pistes/index.json", "w"), separators=(",", ":"))
    print(f"kafelków: {len(CELLS)}, tras: {n}, wyciągów: {sum(len(c['l']) for c in CELLS.values())}")


main()
