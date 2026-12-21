#!/usr/bin/env python3
# punkty dopisane później są sprawdzane przy kolejnym uruchomieniu (wynik w ll.json jest pamiętany; CH/AT/IT 2026-12, nowe huby)
"""Współrzędne punktów szlaków bez `ll` (pierwszy wynik Nominatim w okolicy huba) → tools/ll.json {hub: {nazwa: [lon, lat] | null}}.
Uruchamia je GitHub Actions (.github/workflows/geocode.yml); wynik nakłada się na data.js przez --apply."""
import json, os, re, sys, time, urllib.parse, urllib.request

sys.path.insert(0, "tools")
from data import load, save

OUT = "tools/ll.json"
D = load()
done = json.load(open(OUT)) if os.path.exists(OUT) else {}
todo = [(r, h) for r in D["hubs"] if r.get("x") is not None for h in r.get("hikes", [])
        if not h.get("ll") and not h.get("del") and not (h.get("rt") and not h.get("own"))]

# kolejność: kraje z największą liczbą szlaków pierwsze (reszta świata na końcu, po kolei „miele się” z dnia na dzień)
_n = {}
for r in D["hubs"]:
    _n[r.get("c")] = _n.get(r.get("c"), 0) + len(r.get("hikes", []))
todo.sort(key=lambda rh: -_n.get(rh[0].get("c"), 0))
LIMIT = int(os.environ.get("LIMIT", "0")) or 10**9  # na jedno uruchomienie (nowe zapytania do Nominatim)

if "--apply" in sys.argv:
    n = 0
    for r, h in todo:
        ll = done.get(r["id"], {}).get(h["n"])
        if ll:
            h["ll"] = ll
            n += 1
    save(D)
    sys.exit(print(f"dopisano {n} z {len(todo)}"))


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "mountained.pl one-off trail geocoding"})
    with urllib.request.urlopen(req, timeout=30) as f:
        return json.load(f)


def nominatim(q, x, y):
    vb = f"{x - 0.35},{y + 0.28},{x + 0.35},{y - 0.28}"
    a = get("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&bounded=1&viewbox=" + vb + "&q=" + urllib.parse.quote(q))
    return [round(float(a[0]["lon"]), 5), round(float(a[0]["lat"]), 5)] if a else None


errors = 0
asked = 0
for k, (r, h) in enumerate(todo):
    hub = done.setdefault(r["id"], {})
    if h["n"] in hub:
        continue
    if asked >= LIMIT:
        break
    asked += 1
    q = re.sub(r"\s*\([^)]*\)", "", h["n"]).strip()
    try:
        hub[h["n"]] = nominatim(q, r["x"], r["y"])
        errors = 0
    except Exception as e:
        errors += 1
        print("błąd", q, e, flush=True)
        if errors >= 8:
            break
        time.sleep(30 * errors)
    time.sleep(1.1)
    if asked % 100 == 0:
        print(asked, "/", len(todo), flush=True)
        json.dump(done, open(OUT, "w"), ensure_ascii=False, indent=0)
json.dump(done, open(OUT, "w"), ensure_ascii=False, indent=0)
v = [x for h in done.values() for x in h.values()]
print(f"sprawdzone: {len(v)}, znalezione: {sum(1 for x in v if x)}")
