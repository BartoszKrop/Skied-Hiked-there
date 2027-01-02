#!/usr/bin/env python3
"""Twarde dane ośrodków narciarskich z OpenSkiMap (ODbL) → tools/narty/pomiary.json. Uruchamia GitHub Actions (narty.yml).
Wszystkie ośrodki z listy krajów naraz; ośrodek łączony z obszarem OpenSkiMap po odległości i długości tras. Brak dopasowania = brak wpisu."""
import json, math, sys, urllib.request
sys.path.insert(0, "tools")
from data import load

KRAJE = "AT CH FR IT DE SI LI PL CZ ES SK US CA JP".split()
URL = "https://tiles.openskimap.org/geojson/ski_areas.geojson"


def srodek(g):
    P = []
    def f(c):
        if isinstance(c[0], (int, float)): P.append(c)
        else: [f(x) for x in c]
    f(g["coordinates"])
    return sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)


def km(a, b): return math.hypot((a[0] - b[0]) * 111.3 * math.cos(math.radians(a[1])), (a[1] - b[1]) * 110.6)


def cechy(p):
    s = p.get("statistics") or {}
    trasy = ((s.get("runs") or {}).get("byActivity") or {}).get("downhill", {}).get("byDifficulty", {})
    wyciagi = (s.get("lifts") or {}).get("byType", {})
    return {"nazwa": p.get("name"), "min": s.get("minElevation"), "max": s.get("maxElevation"),
            "trasy": {k: round(v.get("lengthInKm", 0), 1) for k, v in trasy.items()},
            "wyciagi": {k: v.get("count") for k, v in wyciagi.items()}}


def main():
    req = urllib.request.Request(URL, headers={"User-Agent": "Mountained-cechy/1.0 (https://mountained.pl)"})
    F = json.load(urllib.request.urlopen(req, timeout=600))["features"]
    A = []
    for f in F:
        c = cechy(f["properties"]); dl = sum(c["trasy"].values())
        if dl > 0: A.append((srodek(f["geometry"]), dl, c))
    print("obszarów z trasami zjazdowymi:", len(A))
    out, brak = {}, []
    for r in load()["resorts"]:
        if not set(r["c"].split(",")) & set(KRAJE): continue
        k = [(abs(math.log(dl / max(r.get("k") or dl, 1))) + km((r["x"], r["y"]), ll) / 10, ll, c) for ll, dl, c in A if km((r["x"], r["y"]), ll) < 15]
        if not k: brak.append(r["n"]); continue
        _, ll, c = min(k, key=lambda x: x[0])
        out[r["id"]] = {"n": r["n"], "c": r["c"], "odl_km": round(km((r["x"], r["y"]), ll), 1), "k_apka": r.get("k"), **c}
    json.dump(out, open("tools/narty/pomiary.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print("dopasowane:", len(out), "bez dopasowania:", len(brak), brak[:20])
    assert out, "nic nie dopasowano (zmienił się format danych?)"


if __name__ == "__main__": main()
