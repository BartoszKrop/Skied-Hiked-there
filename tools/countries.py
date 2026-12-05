#!/usr/bin/env python3
"""Generuje src/countries.json (obrysy krajów z bazy miejsc, Natural Earth 10m z npm world-atlas) dla mapy interaktywnej.
Użycie: python3 tools/countries.py KATALOG   (pip install shapely; w KATALOG: npm i world-atlas@2 i18n-iso-countries oraz iso.json = numer ISO -> kod 2-literowy)"""
import json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from data import load
from shapely import make_valid, set_precision
from shapely.geometry import Polygon
W = sys.argv[1]
T = json.load(open(W + "/node_modules/world-atlas/countries-10m.json"))
ISO = json.load(open(W + "/iso.json"))
D = load()
need = {c for k in ("resorts", "hubs") for r in D[k] for c in str(r.get("c", "")).split(",") if c}
(sx, sy), (tx, ty) = T["transform"]["scale"], T["transform"]["translate"]
arcs = []
for a in T["arcs"]:
    x = y = 0; p = []
    for dx, dy in a: x += dx; y += dy; p.append((x * sx + tx, y * sy + ty))
    arcs.append(p)
def ring(ids):
    r = []
    for i in ids:
        a = arcs[i] if i >= 0 else arcs[~i][::-1]
        r += a[1:] if r else a
    return r
def clean(poly):
    """Upraszcza i zaokrągla tak, by wielokąt pozostał poprawny (bez samoprzecięć, które dawały smugi np. przy Helu)."""
    rs = [ring(x) for x in poly]
    if len(rs[0]) < 4: return []
    g = make_valid(Polygon(rs[0], [r for r in rs[1:] if len(r) >= 4]))
    g = set_precision(g.simplify(.018, preserve_topology=True), .01)
    parts = getattr(g, "geoms", [g]); res = []
    for q in parts:
        for p in getattr(q, "geoms", [q]):
            if p.geom_type != "Polygon" or p.is_empty or p.area < .002: continue   # drobne wysepki pomijamy
            res.append([[[round(x, 2), round(y, 2)] for x, y in rr.coords] for rr in [p.exterior] + [h for h in p.interiors if Polygon(h).area >= .002]])
    return res
out = {}
for g in T["objects"]["countries"]["geometries"]:
    code = ISO.get(g.get("id", "")) or {"Kosovo": "XK"}.get(g["properties"]["name"])
    if code not in need or "arcs" not in g: continue
    polys = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
    mp = [p for poly in polys for p in clean(poly)]
    out.setdefault(code, []).extend(mp)
json.dump(out, open(os.path.join(os.path.dirname(__file__), "..", "src", "countries.json"), "w"), separators=(",", ":"))
print(len(out), "krajów; brak:", sorted(need - set(out)))
