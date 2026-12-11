#!/usr/bin/env python3
"""Dopisuje tłumaczenia interfejsu do src/i18n/{en,de,it}.json (klucz = polski tekst).
Plik wejściowy: {"en": {"polski tekst": "English"}, "de": {...}, "it": {...}}
Użycie: python3 tools/add_translations.py tlumaczenia.json
Pomija klucze, które już istnieją.
"""
import sys, json
inp = json.load(open(sys.argv[1], encoding="utf-8")); n = 0
for lang, d in inp.items():
    p = f"src/i18n/{lang}.json"; T = json.load(open(p, encoding="utf-8"))
    new = {k: v for k, v in d.items() if k not in T}
    if new:
        T.update(new); n += len(new)
        open(p, "w", encoding="utf-8").write(json.dumps(T, ensure_ascii=False, separators=(",", ":")).replace('","', '",\n"') + "\n")
print("dopisano kluczy:", n)
