#!/usr/bin/env python3
"""Punkty, których nie znalazł geocode.py: szukanie po nazwach z tools/alias.json w całym kraju → tools/alias_found.json (do przejrzenia)."""
import json, math, sys, time, urllib.parse, urllib.request

sys.path.insert(0, "tools")
from data import load, places

P = places(load())
out = {}
for hid, names in json.load(open("tools/alias.json")).items():
    r = P[hid]
    for name, queries in names.items():
        hits = []
        for q in queries:
            url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=kg&accept-language=en&q=" + urllib.parse.quote(q)
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "mountained.pl one-off trail geocoding"}), timeout=30) as f:
                    for a in json.load(f):
                        x, y = float(a["lon"]), float(a["lat"])
                        km = math.hypot((x - r["x"]) * 111 * math.cos(math.radians(y)), (y - r["y"]) * 111)
                        hits.append([q, round(x, 5), round(y, 5), round(km), a.get("category"), a.get("type"), a["display_name"][:70]])
            except Exception as e:
                print(q, e)
            time.sleep(1.2)
        out[hid + "|" + name] = hits
json.dump(out, open("tools/alias_found.json", "w"), ensure_ascii=False, indent=0)
