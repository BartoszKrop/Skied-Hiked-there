#!/usr/bin/env python3
"""Dopisuje opisy miejsc z pliku JSON.
Plik wejściowy: {"<id>": {"pl": "opis", "en": "description"}, ...}  (pl lub en można pominąć)
  pl -> pole ds w data.js;  en -> wpis w DS_EN (src/js/01-i18n-ds-en.js)
Użycie: python3 tools/add_descriptions.py opisy.json [--force]   (domyślnie nie nadpisuje istniejących)
Szukanie miejsc bez opisu: python3 tools/add_descriptions.py --missing [KOD_KRAJU]
"""
import sys, json, re
sys.path.insert(0, "tools"); from data import *
EN = "src/js/01-i18n-ds-en.js"
D = load(); pl = places(D)
if sys.argv[1] == "--missing":
    cc = sys.argv[2] if len(sys.argv) > 2 else None
    for i, r in pl.items():
        if (not cc or r.get("c") == cc) and not r.get("ds"): print(i, "|", r.get("n"), "|", r.get("c"))
    sys.exit()
force = "--force" in sys.argv
inp = json.load(open(sys.argv[1], encoding="utf-8"))
en = open(EN, encoding="utf-8").read(); ok = {"pl": 0, "en": 0}; bad = []
add = []
for i, v in inp.items():
    if i not in pl: bad.append(i); continue
    if v.get("pl") and (force or not pl[i].get("ds")): pl[i]["ds"] = v["pl"]; ok["pl"] += 1
    if v.get("en") and (force or f'"{i}":' not in en): add.append(f'"{i}": {json.dumps(v["en"], ensure_ascii=False)}'); ok["en"] += 1
if ok["pl"]: save(D)
if add:
    k = en.rindex("\n};"); en = en[:k].rstrip("\n").rstrip(",") + ",\n" + ",\n".join(add) + "\n};" + en[k + 3:]
    open(EN, "w", encoding="utf-8").write(en)
print("dopisano:", ok, "| nieznane id:", bad)
