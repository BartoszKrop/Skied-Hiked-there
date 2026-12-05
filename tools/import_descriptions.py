#!/usr/bin/env python3
"""Generuje src/desc/{en,it,de}.json z tools/translation/descriptions.json.
Klucz = skrót polskiego opisu (jak descKey w 11-sheet.js), więc po zmianie tekstu PL stare tłumaczenie się nie pokaże.
Angielskie opisy miejsc z DS_EN mają pierwszeństwo (nie trafiają do en.json). Użycie: python3 tools/import_descriptions.py"""
import json, os, re, sys
sys.path.insert(0, "tools"); from data import load, places

def key(s):  # FNV-1a 32 bit po jednostkach UTF-16
    h = 0x811C9DC5
    b = s.encode("utf-16-le")
    for i in range(0, len(b), 2): h = ((h ^ (b[i] | b[i + 1] << 8)) * 0x01000193) & 0xFFFFFFFF
    return format(h, "08x")

items = json.load(open("tools/translation/descriptions.json", encoding="utf-8"))["items"]
ds_en = set(re.findall(r'^  "([^"]+)":', open("src/js/01-i18n-ds-en.js", encoding="utf-8").read(), re.M))
D = load()
live = {r["ds"] for r in places(D).values() if r.get("ds")} | {h["o"] for r in places(D).values() for h in r.get("hikes", []) if h.get("o")}
os.makedirs("src/desc", exist_ok=True)
for L in ("en", "it", "de"):
    out, seen = {}, {}
    for x in items:
        s, t = x["source"], x["translations"].get(L)
        if not t or s not in live or (L == "en" and x["id"] in ds_en): continue
        k = key(s); assert seen.setdefault(k, s) == s, "kolizja skrótu"
        out[k] = t
    with open(f"src/desc/{L}.json", "w", encoding="utf-8") as f: json.dump(out, f, ensure_ascii=False, indent=0)
    print(L, len(out))
print("opisy PL bez tłumaczenia w pliku:", len(live - {x["source"] for x in items}))
