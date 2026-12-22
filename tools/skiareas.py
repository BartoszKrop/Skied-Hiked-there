#!/usr/bin/env python3
"""Spis ośrodków zjazdowych z OpenSkiMap → skiareas.json (podpowiedzi km, kolorów i wysokości w „Dodaj miejsce”).
Uruchamia go GitHub Actions (.github/workflows/skiareas.yml). Użycie: python3 tools/skiareas.py [ski_areas.geojson]
Wiersz: [nazwa, lon, lat, kraj, region, km, [zielone, niebieskie, czerwone, czarne], max wys., www]"""
import json, sys, urllib.request

SRC = "https://tiles.openskimap.org/geojson/ski_areas.geojson"


def pts(c):
    return [c] if not isinstance(c[0], list) else [p for x in c for p in pts(x)]


def row(f):
    p, g = f.get("properties") or {}, f.get("geometry") or {}
    if "downhill" not in (p.get("activities") or []) or not p.get("name") or not g.get("coordinates"):
        return None
    st = p.get("statistics") or {}
    by = (((st.get("runs") or {}).get("byActivity") or {}).get("downhill") or {}).get("byDifficulty") or {}
    km = {k: (v or {}).get("lengthInKm") or 0 for k, v in by.items()}
    total = sum(km.values())
    if total < 1:
        return None
    d = [round(sum(km.get(k, 0) for k in K), 1) for K in (("novice",), ("easy",), ("intermediate",), ("advanced", "expert", "extreme"))]
    P = pts(g["coordinates"])
    loc = (p.get("places") or [p.get("location") or {}])[0] or {}
    en = (loc.get("localized") or {}).get("en") or {}
    return [p["name"][:80], round(sum(a[0] for a in P) / len(P), 4), round(sum(a[1] for a in P) / len(P), 4),
            loc.get("iso3166_1Alpha2") or "", en.get("region") or "", round(total, 1), d,
            round(st.get("maxElevation") or 0), (p.get("websites") or [""])[0][:200]]


def main():
    a = sys.argv[1:]
    if a:
        data = json.load(open(a[0], encoding="utf-8"))
    else:
        data = json.load(urllib.request.urlopen(urllib.request.Request(SRC, headers={"User-Agent": "mountained.pl"}), timeout=600))
    out = [r for r in map(row, data["features"]) if r]
    if len(out) < 500 and not a:
        sys.exit(f"Za mało ośrodków ({len(out)}) – nie nadpisuję danych.")
    json.dump(out, open("skiareas.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("ośrodków:", len(out))


main()
