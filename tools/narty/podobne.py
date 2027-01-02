#!/usr/bin/env python3
"""Podobieństwo ośrodków: pomiary.json (liczby) + wiedza.json (oceny AI 0–9). Położenie się nie liczy.
Użycie: python3 tools/narty/podobne.py "Livigno" """
import json, math, sys

# oś: waga; wszystkie osie w skali ok. 0–10
OSIE = {"wielkosc": 2.5, "przewyzszenie": 1.0, "wysokosc": 1.0, "latwe": 0.8, "trudne": 0.8, "widoki": 1.0, "roznorodnosc": 1.0,
        "spojnosc": 0.6, "snieg": 0.6, "tlok": 0.4, "klimat": 1.0, "freeride": 0.6, "klasa": 2.0}


def g(x, a, b): return max(0.0, min(10.0, 10 * (x - a) / (b - a)))


# dwie ligi (decyzja właściciela 2.01.2027): PL, CZ, SK tylko między sobą; Alpy razem z resztą (US, CA, JP…)
def liga(c): return "sr" if set(c.split(",")) <= {"PL", "CZ", "SK"} else "glowna"


def wczytaj():
    P = json.load(open("tools/narty/pomiary.json", encoding="utf-8")); W = json.load(open("tools/narty/wiedza.json", encoding="utf-8"))
    out = {}
    for k, p in P.items():
        o = dict(W[k]); t = p.get("kolory"); gora, dol = p.get("gora"), p.get("dol")
        o["wielkosc"] = g(math.log(max(p["km"] or 5, 5)), math.log(5), math.log(400))
        o["wysokosc"] = g(gora, 800, 3600) if gora else None
        o["przewyzszenie"] = g(gora - dol, 200, 2000) if gora and dol is not None else None
        o["latwe"] = g(t[0] + t[1], 0.1, 0.8) if t else None
        o["trudne"] = g(t[3], 0, 0.3) if t else None
        out[k] = {"n": p["n"], "o": o, "liga": liga(p["c"])}
    return out


def odl(a, b):
    """0 = takie same; oś bez danych po którejś stronie pomijana"""
    L = [(w, (a[k] - b[k]) ** 2) for k, w in OSIE.items() if a.get(k) is not None and b.get(k) is not None]
    return math.sqrt(sum(w * d for w, d in L) / sum(w for w, _ in L))


if __name__ == "__main__":
    O = wczytaj(); a = next(k for k, v in O.items() if sys.argv[1].lower() in v["n"].lower())
    for d, n in sorted((odl(O[a]["o"], v["o"]), v["n"]) for k, v in O.items() if k != a and v["liga"] == O[a]["liga"])[:8]: print(round(d, 2), n)
