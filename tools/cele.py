#!/usr/bin/env python3
"""Cele i miejsca letnie w data.js razem z tłumaczeniami opisów.
  python3 tools/cele.py -p NAZWA|KRAJ|x1,y1,x2,y2   podgląd: miejsca i ich cele (indeks, pinezka, trudność, czas)
  python3 tools/cele.py plik.json                   dopisuje i poprawia, potem robi src/desc/
plik.json (każda część opcjonalna):
{"miejsca": [{"id": "h-it-x", "po": "h-it-y", "n": "", "c": "IT", "r": "region", "x": 0, "y": 0, "pl": "", "en": "", "it": "", "de": ""}],
 "cele": {"h-it-x": [{"n": "Szczyt (2592 m)", "ll": [lon, lat], "d": "łatwa|średnia|trudna", "t": "4–5 h", "ct": "j", "pl": "", "en": "", "it": "", "de": ""}]},
 "pinezki": {"h-it-x": {"nazwa celu": [lon, lat]}}}
t tylko ze źródła, inaczej pomiń. ct: j = jezioro, w = wodospad. Szczyt poznaje się po wysokości w nazwie."""
import json, re, subprocess, sys, unicodedata
sys.path.insert(0, "tools")
from data import load, save, places
D = load(); H = {h["id"]: h for h in D["hubs"]}
# cele dodane ręcznie w apce (tools/extra.json, odświeżane co noc): w apce stoją za naszymi, a odhaczenia są po indeksie
X = {e["id"][4:]: e for e in json.load(open("tools/extra.json", encoding="utf-8")) if e["id"].startswith("ovr:") and e.get("addHikes")}
def bare(n):
    n = unicodedata.normalize("NFD", re.sub(r"\s*\([^)]*\)", "", n).lower().replace("ł", "l"))
    return " ".join(re.findall(r"[^\W_]+", "".join(c for c in n if not unicodedata.combining(c))))
def fold(h):
    """wpisuje cele z apki do data.js na ich obecnych miejscach, zanim dojdą nowe"""
    e = X.get(h["id"]) or {}
    for a in e.get("addHikes", []):
        if any(k["n"] == a["n"] or k.get("on") == a["n"] for k in h["hikes"]): continue
        if any(not k.get("del") and not k.get("_x") and bare(k["n"]) == bare(a["n"]) for k in h["hikes"]): continue
        ed = (e.get("editHikes") or {}).get(a["n"]) or {}
        o = {k: v for k, v in {**a, **{k: v for k, v in ed.items() if v}}.items() if v not in ("", None)} | {"_x": 1}
        if o["n"] != a["n"]: o["on"] = a["n"]
        if a["n"] in (e.get("delHikes") or []): o["del"] = True
        h["hikes"].append(o); print("z apki do danych:", h["id"], len(h["hikes"]) - 1, o["n"])
if len(sys.argv) < 2: sys.exit(__doc__)
if sys.argv[1] == "-p":
    q = sys.argv[2]; b = [float(v) for v in q.split(",")] if q.count(",") == 3 else None
    for h in D["hubs"]:
        if not (b[0] < h["x"] < b[2] and b[1] < h["y"] < b[3] if b else q == h["c"] or q.lower() in (h["id"] + h["n"] + h.get("r", "")).lower()): continue
        print(f'{h["id"]} | {h["n"]} | {h["c"]} | {h["x"]},{h["y"]}')
        for i, k in enumerate(h["hikes"]):
            if not k.get("del"): print(f'  {i} {k["n"]} {k.get("ll") or "BEZ PINEZKI"} {k["d"] if k.get("d") else ""} {k.get("t", "")}{" (trasa)" if k.get("rt") else ""}')
        for a in (X.get(h["id"]) or {}).get("addHikes", []): print("  z apki:", a["n"], a.get("ll") or "", "(usunięty)" if a["n"] in (X[h["id"]].get("delHikes") or []) else "")
    sys.exit()
J = json.load(open(sys.argv[1], encoding="utf-8")); T = []; EN = {}
def desc(ty, i, n, hub, o): T.append({"type": ty, "id": i, "name": n, **({"hub": hub} if hub else {}), "language": "pl", "source": o["pl"], "translations": {k: o[k] for k in ("en", "it", "de")}})
for m in J.get("miejsca", []):
    assert m["id"] not in H, "miejsce już jest: " + m["id"]
    h = {k: m[k] for k in ("id", "n", "c", "r", "y", "x")} | {"ds": m["pl"], "hikes": []}
    D["hubs"].insert([x["id"] for x in D["hubs"]].index(m["po"]) + 1 if m.get("po") else len(D["hubs"]), h)
    H[m["id"]] = h; EN[m["id"]] = {"en": m["en"]}; desc("mountain_place", m["id"], m["n"], None, m)
for hid, L in J.get("cele", {}).items():
    h = H[hid]; fold(h)
    for c in L:
        dup = next((k for k in h["hikes"] if not k.get("del") and bare(k["n"]) == bare(c["n"])), None)
        assert not dup or dup.get("_x"), "cel już jest: " + c["n"]
        assert c["d"] in ("łatwa", "średnia", "trudna"), c["n"]
        o = {"n": c["n"], "d": c["d"]} | ({"t": c["t"]} if c.get("t") else {}) | {"o": c["pl"], "s": "Klasyki"}
        if c.get("ll"):
            assert abs(c["ll"][0] - h["x"]) < 0.6 and abs(c["ll"][1] - h["y"]) < 0.5, "daleko od miejsca (kolejność lon, lat?): " + c["n"]
            o["ll"] = [round(v, 5) for v in c["ll"]]
        if c.get("ct"): o["ct"] = c["ct"]
        if dup:  # był dodany w apce: zostaje jego indeks, dane są nowe
            o["on"] = dup.get("on") or dup["n"]; dup.clear(); dup.update(o); i = next(j for j, k in enumerate(h["hikes"]) if k is dup)
            print("zastąpiony wpis z apki:", o["on"], "→", c["n"])
        else: h["hikes"].append(o); i = len(h["hikes"]) - 1
        desc("trail", f'{hid}#{i}', c["n"], h["n"], c)
    for k in h["hikes"]: k.pop("_x", None)
for hid, P in J.get("pinezki", {}).items():
    for n, ll in P.items():
        x = [k for k in H[hid]["hikes"] if k["n"] == n and not k.get("del")]; assert len(x) == 1, (hid, n)
        x[0]["ll"] = [round(v, 5) for v in ll]
save(D)
p = "tools/translation/descriptions.json"; A = json.load(open(p, encoding="utf-8")); A["items"] += T
json.dump(A, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
if EN:
    f = "/tmp/cele-en.json"; json.dump(EN, open(f, "w")); subprocess.run([sys.executable, "tools/add_descriptions.py", f], check=True)
subprocess.run([sys.executable, "tools/import_descriptions.py"], check=True)
print("miejsca", len(J.get("miejsca", [])), "| cele", sum(map(len, J.get("cele", {}).values())), "| teraz: node tools/szlaki_test.mjs KRAJ, przy nowym miejscu też npm run build i tools/podglady.py, potem ship.sh")
