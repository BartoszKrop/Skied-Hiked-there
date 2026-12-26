#!/usr/bin/env python3
"""Nazwane punkty w górach SK i CZ z OpenStreetMap (ODbL) → tools/osm_punkty.json. Uruchamia GitHub Actions (osm-punkty.yml).
Wiersz: [nazwa, nazwa pl, rodzaj, wysokość, lon, lat, 1 gdy ma wikidata]. Poza Tatrami tylko punkty z wikidata i schroniska."""
import json, sys
sys.path.insert(0, "tools")
from szlaki_siec import ov

REGIONS = {  # (południe, zachód, północ, wschód)
    "tatry": (49.08, 19.55, 49.32, 20.35),
    "nizke-tatry": (48.82, 19.20, 49.05, 20.20),
    "mala-fatra": (49.08, 18.85, 49.28, 19.20),
    "velka-fatra": (48.82, 18.95, 49.07, 19.25),
    "slovensky-raj": (48.87, 20.25, 49.00, 20.55),
    "krkonose": (50.62, 15.40, 50.80, 15.90),
    "jeseniky": (49.98, 17.05, 50.22, 17.35),
    "beskydy-cz": (49.40, 18.20, 49.62, 18.65),
    "sumava": (48.75, 13.10, 49.20, 13.90),
}
KINDS = ['["natural"="peak"]', '["natural"="saddle"]', '["mountain_pass"="yes"]', '["natural"="water"]', '["waterway"="waterfall"]',
         '["tourism"="alpine_hut"]', '["tourism"="wilderness_hut"]', '["tourism"="viewpoint"]', '["natural"="cave_entrance"]']

out = {}
for reg, b in REGIONS.items():
    q = "[out:json][timeout:240];(" + "".join(f'nwr{k}["name"]({",".join(map(str, b))});' for k in KINDS) + ");out center tags;"
    els = ov(q)
    assert els is not None, "Overpass nie odpowiada: " + reg
    rows = []
    for e in els:
        t = e["tags"]; c = e.get("center", e)
        kind = t.get("tourism") or ("saddle" if t.get("mountain_pass") else None) or t.get("waterway") or t.get("natural")
        wiki = 1 if t.get("wikidata") or t.get("wikipedia") else 0
        if reg != "tatry" and not wiki and kind not in ("alpine_hut", "waterfall"): continue
        rows.append([t["name"], t.get("name:pl", ""), kind, t.get("ele", ""), round(c["lon"], 5), round(c["lat"], 5), wiki])
    out[reg] = sorted(rows, key=lambda r: (r[2], r[0]))
    print(reg, len(rows))
with open("tools/osm_punkty.json", "w", encoding="utf-8") as f:
    f.write("{\n" + ",\n".join(f'"{k}": [\n' + ",\n".join(json.dumps(r, ensure_ascii=False) for r in v) + "\n]" for k, v in out.items()) + "\n}\n")
