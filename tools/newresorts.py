#!/usr/bin/env python3
"""Dane nowych ośrodków z OpenSkiMap (ski_areas.geojson) → tools/newresorts.json (do przejrzenia).
Uruchamia je GitHub Actions (.github/workflows/newresorts.yml). Lista W: (nazwa, lon, lat) – bierze ośrodki zjazdowe w promieniu 9 km."""
import json, math, urllib.request

W = [("Champéry", 6.87, 46.17), ("Leysin", 7.01, 46.35), ("Lauchernalp", 7.76, 46.41), ("Airolo", 8.60, 46.53),
     ("Mölltaler Gletscher", 13.09, 47.02), ("Stuhleck", 15.79, 47.57), ("Schlick 2000", 11.33, 47.15), ("Galtür", 10.19, 46.97),
     ("Kappl", 10.37, 47.06), ("Plose", 11.73, 46.69), ("Ratschings", 11.31, 46.86), ("Meran 2000", 11.23, 46.68),
     ("Santa Caterina", 10.49, 46.41), ("Zoncolan", 12.91, 46.50)]


def first(c):
    while isinstance(c[0], list):
        c = c[0]
    return c


def pts(c):
    return [c] if not isinstance(c[0], list) else [p for x in c for p in pts(x)]


req = urllib.request.Request("https://tiles.openskimap.org/geojson/ski_areas.geojson", headers={"User-Agent": "mountained.pl"})
data = json.load(urllib.request.urlopen(req, timeout=600))
out = {n: [] for n, _, _ in W}
for f in data["features"]:
    p, g = f["properties"], f["geometry"]
    if "downhill" not in (p.get("activities") or []):
        continue
    P = pts(g["coordinates"])
    x, y = sum(a[0] for a in P) / len(P), sum(a[1] for a in P) / len(P)
    for n, lon, lat in W:
        if math.hypot((x - lon) * math.cos(math.radians(lat)), y - lat) * 111 <= 9:
            st = p.get("statistics") or {}
            d = ((st.get("runs") or {}).get("byActivity") or {}).get("downhill", {}).get("byDifficulty", {})
            km = {k: round(v.get("lengthInKm", 0), 1) for k, v in d.items()}
            if sum(km.values()) < 5:
                continue
            loc = (p.get("places") or [p.get("location") or {}])[0]
            out[n].append({"id": p["id"], "name": p.get("name"), "x": round(x, 4), "y": round(y, 4), "km": km,
                           "e": round(st.get("maxElevation") or 0), "w": (p.get("websites") or [""])[0], "loc": loc})
json.dump(out, open("tools/newresorts.json", "w"), ensure_ascii=False, indent=1)
print({n: len(v) for n, v in out.items()})
