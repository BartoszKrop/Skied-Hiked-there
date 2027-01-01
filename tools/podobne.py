#!/usr/bin/env python3
"""Podobieństwo celów letnich z kart cech (tools/cechy.py) → osie 0–10 i najbliższe miejsca. Próba do koncepcji poleceń, aplikacja tego nie czyta.
Użycie: python3 tools/podobne.py tatry "Kościelec"     (bez nazwy: tabela osi)"""
import json, math, sys

# oś: (waga, opis). Wagi z ocen właściciela (1.01.2027); sprawdzać tylko na miejscach, w których był, zaokrąglone i trzymane blisko rozsądnych wartości
OSIE = {"wysilek": (1.0, "wysiłek"), "poziom": (0.4, "trudność ogólna"), "technika": (0.8, "łańcuchy i wspinanie"), "ekspozycja": (0.4, "przepaście"), "widok": (0.7, "widok"), "woda": (0.8, "woda"), "staw": (0.5, "jezioro u celu"), "surowosc": (2.4, "wysokogórski charakter"), "szczyt": (1.6, "szczyt czy dolina"), "las": (0.3, "las po drodze"), "schron": (0.3, "schronisko u celu"), "schrdr": (0.4, "schronisko po drodze"), "slawa": (0.5, "popularność"), "asfalt": (0.1, "asfalt i droga")}


def g(x, a, b): return max(0.0, min(10.0, 10 * (x - a) / (b - a)))


def osie(c):
    """karta cech → osie 0–10; None = nie wiadomo (oś pomijana w porównaniu)"""
    o = {k: None for k in OSIE}
    if c.get("h"):
        o["wysilek"] = g(c["h"], 0.5, 9); sac = c.get("sac") or 1; d = c["d"][0]
        # strome skały bez łańcuchów są trudniejsze niż z łańcuchami (Kościelec); nasza trudność pilnuje granic, bo teren z 10–20 m bywa mylący
        bez = 2 if d == "t" and c["przep45"] >= 100 and c["ubz_m"] < 50 else 0
        lo, hi = {"ł": (0, 3), "ś": (1, 8), "t": (3, 10)}[d]
        o["technika"] = max(lo, min(hi, {1: 0, 2: 2, 3: 3.5, 4: 8, 5: 9, 6: 10}[sac] + bez + (1 if c["ubz_m"] > 800 else 0)))
        o["ekspozycja"] = min({"ł": 2, "ś": 6, "t": 10}[d], 2.2 * math.log1p(c["przep45"] / 25) + (2.5 if sac >= 4 else 0) + (1.5 if c["ubz_m"] >= 50 else 0) + g(c["przep_max"], 30, 55) * 0.25)
        o["las"] = g(c["las"]["las"], 0.2, 1); o["asfalt"] = g(c["asfalt"], 0, 0.7)
    o["widok"] = 0.6 * 10 * min(1, c["kier"] / 0.9) + 0.4 * g(math.log1p(c["zasieg"]), 0.6, 2.6)
    o["surowosc"] = 0.6 * g(c["wys"], 950, 2200) + 0.4 * g(1 - c["las500"]["las"], 0.1, 0.9)
    j = c.get("jezioro"); w = 0
    if j and j[0] <= 300: w = min(10, 3.5 + 1.6 * math.log1p(j[2]))
    elif j: w = 3.5
    if c.get("wodospad") and c["wodospad"][0] <= 150: w = max(w, 7)
    o["woda"] = min(10, max(w, min(5, 1.3 * len([x for x in c.get("wody_po") or [] if x != "?" and "Wodogrzmot" not in x]))))
    o["poziom"] = {"ł": 0, "ś": 5, "t": 10}[c["d"][0]]; o["schrdr"] = 10 if c.get("schr_po") or c.get("schronisko") else 0
    o["szczyt"] = g(c["gora"], -150, 250); o["schron"] = 10 if c.get("schronisko") and c["schronisko"][0] <= 150 else 0
    o["staw"] = 10 if j and j[0] <= 300 and o["szczyt"] < 5 else 0
    o["slawa"] = g(math.log10((c.get("wysw") or 300) * 1 + 40 * (c.get("zdj") or 0)), 2.5, 5.3)
    return {k: None if v is None else round(v, 1) for k, v in o.items()}


def odl(a, b):
    """odległość dwóch zestawów osi: 0 = takie same"""
    K = [k for k in OSIE if a[k] is not None and b[k] is not None]
    return math.sqrt(sum(OSIE[k][0] * (a[k] - b[k]) ** 2 for k in K) / sum(OSIE[k][0] for k in K)) if len(K) >= 12 else 9  # bez zmierzonej drogi nie porównujemy


OCENA = (5.0, 0.5)  # przeliczenie odległości na ocenę 1–5 właściciela


def ocena(a, b): return max(1.0, min(5.0, OCENA[0] - OCENA[1] * odl(a, b)))


def podob(a, b): return round(25 * (ocena(a, b) - 1))


if __name__ == "__main__":
    C = [c for c in json.load(open(f"tools/cechy/{sys.argv[1]}.json", encoding="utf-8"))["cele"]]
    for c in C: c["o"] = osie(c)
    if len(sys.argv) < 3:
        for c in C: print(c["n"][:34].ljust(35), " ".join(f"{k[:4]} {'-' if v is None else round(v)}" for k, v in c["o"].items()))
    else:
        a = next(c for c in C if sys.argv[2].lower() in c["n"].lower())
        for p, n in sorted(((podob(a["o"], c["o"]), c["n"]) for c in C if c is not a), reverse=True)[:8]: print(p, n)
