"""Wpisuje współrzędne szlaków z Colaba (tools/szlaki_wspolrzedne.ipynb) do data.js.
Użycie: python3 tools/szlaki_ll_import.py szlaki_ll.json [min_podobieństwo=0.7]
Tylko szlaki bez `ll`, sprawdza nazwę szlaku pod tym samym indeksem; punkt dalej niż 30 km od huba odrzuca."""
import sys, json, math
sys.path.insert(0, "tools"); from data import load, save, places
R = json.load(open(sys.argv[1], encoding="utf-8")); mn = float(sys.argv[2]) if len(sys.argv) > 2 else 0.7
D = load(); P = places(D); n = 0; skip = 0
for r in R:
    h = P.get(r["hub"])
    if not h or r["i"] >= len(h["hikes"]) or h["hikes"][r["i"]]["n"] != r["n"] or h["hikes"][r["i"]].get("ll"): skip += 1; continue
    x, y = r["ll"]
    if r["sim"] < mn or math.hypot((y - h["y"]) * 111, (x - h["x"]) * 111 * math.cos(math.radians(h["y"]))) > 30: skip += 1; continue
    h["hikes"][r["i"]]["ll"] = [round(x, 5), round(y, 5)]; n += 1
save(D); print("wpisano:", n, "pominięto:", skip)
