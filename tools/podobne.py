#!/usr/bin/env python3
"""Podobieństwo celów letnich → osie 0–10 i najbliższe miejsca. Zapis dla aplikacji („Podobne miejsca” na stronie celu): python3 tools/podobne.py tatry --zapisz → src/podobne.json.
Dane: tools/cechy/<region>.json (pomiary, cechy.py) + <region>-wiedza.json (oceny AI z wiedzy o miejscach: rodzaj celu, skała, łańcuchy, ekspozycja, spokój).
Położenie celowo się nie liczy (decyzja właściciela). Użycie: python3 tools/podobne.py tatry "Kościelec"     (bez nazwy: tabela osi)"""
import json, math, sys

# oś: (waga, opis). Sprawdzać tylko na miejscach, w których właściciel był (projekt: rekomendacje-gust-koncepcja.md)
OSIE = {"typ": (2.5, "rodzaj miejsca"), "surowosc": (1.5, "wysokość i otwarty teren"), "skala": (1.5, "skalisty krajobraz"), "lanc": (1.2, "łańcuchy i wspinanie"), "wysilek": (1.2, "wysiłek"), "eksp": (0.6, "przepaście"), "woda": (0.6, "woda"), "widok": (0.5, "widok"), "las": (0.3, "las po drodze"), "slawa": (0.3, "popularność"), "spokoj": (0.3, "spokój")}
GRUPY = [({"szczyt", "przelecz"}, 2), ({"dolina", "polana", "schronisko"}, 4), ({"jezioro", "wodospad"}, 6), ({"jezioro", "wodospad", "dolina", "polana", "schronisko"}, 7)]


def g(x, a, b): return max(0.0, min(10.0, 10 * (x - a) / (b - a)))


def osie(c):
    """karta cech → osie 0–10; bez wysiłku cel nie wchodzi do porównań (brak drogi albo pomin: tylko dla wspinaczy lub z przewodnikiem)"""
    o = {"wysilek": None, "las": None}
    if c.get("h") and not c["w"].get("pomin"): o["wysilek"] = g(c["h"], 0.5, 9); o["las"] = g(c["las"]["las"], 0.2, 1)
    o["widok"] = 0.6 * 10 * min(1, c["kier"] / 0.9) + 0.4 * g(math.log1p(c["zasieg"]), 0.6, 2.6)
    o["surowosc"] = 0.6 * g(c["wys"], 950, 2200) + 0.4 * g(1 - c["las500"]["las"], 0.1, 0.9)
    j = c.get("jezioro"); w = 0
    if j and j[0] <= 300: w = min(10, 3.5 + 1.6 * math.log1p(j[2]))
    elif j: w = 3.5
    if c.get("wodospad") and c["wodospad"][0] <= 150: w = max(w, 7)
    o["woda"] = min(10, max(w, min(5, 1.3 * len([x for x in c.get("wody_po") or [] if x != "?" and "Wodogrzmot" not in x]))))
    o["slawa"] = g(math.log10((c.get("wysw") or 300) * 1 + 40 * (c.get("zdj") or 0)), 2.5, 5.3)
    o.update({k: float(c["w"][k]) for k in ("skala", "lanc", "eksp", "spokoj")})
    return {"typ": c["w"]["typ"], **{k: None if v is None else round(v, 1) for k, v in o.items()}}


def rodzaj(x, y): return 0 if x == y else next((d for Z, d in GRUPY if {x, y} <= Z), 10)


def odl(a, b):
    """odległość dwóch zestawów osi: 0 = takie same; bez zmierzonej drogi nie porównujemy"""
    if a["wysilek"] is None or b["wysilek"] is None: return 9
    return math.sqrt(sum(w * (rodzaj(a[k], b[k]) if k == "typ" else a[k] - b[k]) ** 2 for k, (w, _) in OSIE.items()) / sum(w for w, _ in OSIE.values()))


OCENA = (5.0, 0.48)  # przeliczenie odległości na ocenę 1–5 właściciela


def ocena(a, b): return max(1.0, min(5.0, OCENA[0] - OCENA[1] * odl(a, b)))


def podob(a, b): return round(25 * (ocena(a, b) - 1))


def wczytaj(region):
    W = {(w["hub"], w["key"]): w for w in json.load(open(f"tools/cechy/{region}-wiedza.json", encoding="utf-8"))}
    C = json.load(open(f"tools/cechy/{region}.json", encoding="utf-8"))["cele"]
    for c in C: c["w"] = W[c["hub"], c["key"]]; c["o"] = osie(c)
    return C


TYPY = ["szczyt", "przelecz", "jezioro", "dolina", "polana", "schronisko", "wodospad", "jaskinia"]


def zapisz(C, ile=4, prog=60):
    """„hub|indeks” → [[hub, indeks, rodzaj, czas]]: czas -1 krótsza, 0 podobna, 1 dłuższa wycieczka; bez tego samego miejsca pod inną nazwą"""
    def m(a, b): return math.hypot((a["ll"][0] - b["ll"][0]) * 72.6, (a["ll"][1] - b["ll"][1]) * 111.3)
    W = {}
    for a in C:
        if a["o"]["wysilek"] is None: continue
        L = []
        for c in sorted(C, key=lambda c: odl(a["o"], c["o"])):
            if c is a or podob(a["o"], c["o"]) < prog or len(L) == ile: continue
            if any(m(c, x) < 0.7 for x in [a, *[y for y, _ in L]]): continue
            d = c["h"] - a["h"]; L.append((c, 0 if abs(d) < 1.5 and 0.6 < c["h"] / a["h"] < 1.7 else 1 if d > 0 else -1))
        if L: W[f'{a["hub"]}|{a["i"]}'] = [[c["hub"], c["i"], TYPY.index(c["o"]["typ"]), t] for c, t in L]
    json.dump(W, open("src/podobne.json", "w", encoding="utf-8"), separators=(",", ":"))
    print("celów z podobnymi:", len(W), "z", len(C))


if __name__ == "__main__":
    C = wczytaj(sys.argv[1])
    if "--zapisz" in sys.argv: sys.exit(zapisz(C))
    if len(sys.argv) < 3:
        for c in C: print(c["n"][:34].ljust(35), " ".join(f"{k[:5]} {v if k == 'typ' else '-' if v is None else round(v)}" for k, v in c["o"].items()))
    else:
        a = next(c for c in C if sys.argv[2].lower() in c["n"].lower())
        for p, n in sorted(((podob(a["o"], c["o"]), c["n"]) for c in C if c is not a), reverse=True)[:8]: print(p, n)
