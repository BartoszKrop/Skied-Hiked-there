#!/usr/bin/env python3
"""Podobieństwo celów letnich z kart cech (tools/cechy.py) → osie 0–10 i najbliższe miejsca. Próba do koncepcji poleceń, aplikacja tego nie czyta.
Użycie: python3 tools/podobne.py tatry "Kościelec"     (bez nazwy: tabela osi)"""
import json, math, sys

# oś: (waga, opis)
OSIE = {"wysilek": (1.2, "wysiłek"), "technika": (1.1, "trudność techniczna"), "ekspozycja": (1.2, "przepaście"), "widok": (1.3, "widok"), "woda": (1.3, "woda"), "las": (0.7, "las po drodze"), "szczyt": (1.1, "szczyt czy dolina"), "schron": (0.5, "schronisko u celu"), "slawa": (0.5, "popularność"), "asfalt": (0.5, "asfalt i droga")}


def g(x, a, b): return max(0.0, min(10.0, 10 * (x - a) / (b - a)))


def osie(c):
    """karta cech → osie 0–10; None = nie wiadomo (oś pomijana w porównaniu)"""
    o = {k: None for k in OSIE}
    if c.get("h"):
        o["wysilek"] = g(c["h"], 0.5, 9); o["technika"] = max(g(c["sac"], 1, 5.5) if c.get("sac") else 0, 7 if c["ubz_m"] >= 60 and c.get("sac", 0) and c["sac"] >= 4 else 0)
        o["ekspozycja"] = min(10, 2.2 * math.log1p(c["przep45"] / 25) + (2.5 if (c.get("sac") or 0) >= 4 else 0) + (1.5 if c["ubz_m"] >= 50 else 0) + g(c["przep_max"], 30, 55) * 0.25)
        o["las"] = g(c["las"]["las"], 0.2, 1); o["asfalt"] = g(c["asfalt"], 0, 0.7)
    o["widok"] = 0.6 * 10 * min(1, c["kier"] / 0.9) + 0.4 * g(math.log1p(c["zasieg"]), 0.6, 2.6)
    j = c.get("jezioro"); w = 0
    if j and j[0] <= 300: w = 6 + min(4, 1.2 * math.log1p(j[2]))
    elif j: w = 3.5
    if c.get("wodospad") and c["wodospad"][0] <= 150: w = max(w, 7)
    o["woda"] = min(10, max(w, min(5, 1.3 * len([x for x in c.get("wody_po") or [] if x != "?" and "Wodogrzmot" not in x]))))
    o["szczyt"] = g(c["gora"], -150, 250); o["schron"] = 10 if c.get("schronisko") and c["schronisko"][0] <= 150 else 0
    o["slawa"] = g(math.log10((c.get("wysw") or 300) * 1 + 40 * (c.get("zdj") or 0)), 2.5, 5.3)
    return {k: None if v is None else round(v, 1) for k, v in o.items()}


def odl(a, b):
    """odległość dwóch zestawów osi: 0 = takie same"""
    K = [k for k in OSIE if a[k] is not None and b[k] is not None]
    return math.sqrt(sum(OSIE[k][0] * (a[k] - b[k]) ** 2 for k in K) / sum(OSIE[k][0] for k in K)) if len(K) >= 9 else 9  # bez zmierzonej drogi nie porównujemy


def podob(a, b): return round(100 * math.exp(-(odl(a, b) / 3.2) ** 2))


if __name__ == "__main__":
    C = [c for c in json.load(open(f"tools/cechy/{sys.argv[1]}.json", encoding="utf-8"))["cele"]]
    for c in C: c["o"] = osie(c)
    if len(sys.argv) < 3:
        for c in C: print(c["n"][:34].ljust(35), " ".join(f"{k[:4]} {'-' if v is None else round(v)}" for k, v in c["o"].items()))
    else:
        a = next(c for c in C if sys.argv[2].lower() in c["n"].lower())
        for p, n in sorted(((podob(a["o"], c["o"]), c["n"]) for c in C if c is not a), reverse=True)[:8]: print(p, n)
