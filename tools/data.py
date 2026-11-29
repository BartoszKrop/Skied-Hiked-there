"""Wspólne funkcje do pracy na src/js/data.js (jedna długa linia, nie czytaj jej Read'em!).
Użycie w skryptach:  import sys; sys.path.insert(0, "tools"); from data import *
"""
import json, re
P = "src/js/data.js"
def load():
    s = open(P, encoding="utf-8").read()
    return json.loads(s[s.index("{"):s.rindex("}") + 1])
def save(D):
    open(P, "w", encoding="utf-8").write("const DATA = " + json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";")
def places(D):
    """wszystkie miejsca (ośrodki i huby) jako słownik id -> obiekt"""
    return {r["id"]: r for r in D["resorts"] + D["hubs"]}
