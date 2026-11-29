#!/usr/bin/env python3
"""Dopisuje tłumaczenia interfejsu na końcu src/js/01-i18n.js.
Plik wejściowy: {"en": {"polski tekst": "English"}, "de": {...}, "it": {...}}
Użycie: python3 tools/add_translations.py tlumaczenia.json
Pomija klucze, które już istnieją w pliku.
"""
import sys, json
P = "src/js/01-i18n.js"; inp = json.load(open(sys.argv[1], encoding="utf-8")); s = open(P, encoding="utf-8").read(); out = []; n = 0
for lang, d in inp.items():
    new = {k: v for k, v in d.items() if json.dumps(k, ensure_ascii=False) + ":" not in s}
    if new: out.append(f"Object.assign(I18N.{lang}, " + json.dumps(new, ensure_ascii=False) + ");"); n += len(new)
if out: open(P, "w", encoding="utf-8").write(s.rstrip("\n") + "\n" + "\n".join(out) + "\n")
print("dopisano kluczy:", n)
