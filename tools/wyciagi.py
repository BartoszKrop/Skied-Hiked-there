#!/usr/bin/env python3
"""Stacje kolejek i wyciągów z pistes/ (OSM): pewne współrzędne bez internetu.  python3 tools/wyciagi.py REGEX [x1,y1,x2,y2]"""
import glob, json, re, sys
rx = re.compile(sys.argv[1], re.I); b = [float(v) for v in sys.argv[2].split(",")] if len(sys.argv) > 2 else [-180, -90, 180, 90]
out = set()
for f in glob.glob("pistes/*.json"):
    d = json.load(open(f))
    if not isinstance(d, dict): continue
    for a, n in zip(d.get("l", []), d.get("n", [])):
        x, y = sum(a[::2]) / 1e5, sum(a[1::2]) / 1e5
        if n and rx.search(n) and b[0] < x < b[2] and b[1] < y < b[3]: out.add((n[:60], (a[0] / 1e5, a[1] / 1e5), (round(x, 5), round(y, 5))))
for n, p, q in sorted(out)[:60]: print(n, "| dół/początek", *p, "| góra/koniec", *q)
