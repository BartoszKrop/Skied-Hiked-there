"""Wpisuje trasy z Colaba (tools/szlaki_trasy.ipynb) do src/trasy.json (klucz „id_huba|nazwa szlaku”), a brakujące `ll` szlaku uzupełnia najwyższym punktem trasy.
Użycie: python3 tools/trasy_import.py szlaki_trasy.json"""
import sys, json, math, os
sys.path.insert(0, "tools"); from data import load, save, places
R = json.load(open(sys.argv[1], encoding="utf-8")); F = "src/trasy.json"
T = json.load(open(F, encoding="utf-8")) if os.path.exists(F) else {}
D = load(); P = places(D); n = ll = skip = 0
for r in R:
    h = P.get(r["hub"])
    if not h or r["i"] >= len(h["hikes"]) or h["hikes"][r["i"]]["n"] != r["n"]: skip += 1; continue
    s = r["line"][0]
    if not (0.3 <= r["km"] <= 80) or r["up"] > 5000 or math.hypot((s[1] - h["y"]) * 111, (s[0] - h["x"]) * 111 * math.cos(math.radians(h["y"]))) > 40: skip += 1; continue
    T[r["hub"] + "|" + r["n"]] = {k: r[k] for k in ("line", "km", "up", "dn", "mx", "mn", "prof", "pk", "wt")}
    k = h["hikes"][r["i"]]
    if not k.get("ll"): k["ll"] = r["top"]; ll += 1
    n += 1
json.dump(T, open(F, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":")); save(D)
print("tras:", n, "nowych punktów ll:", ll, "pominięto:", skip)
