#!/usr/bin/env python3
# (dopisek = odświeżenie kopii przez Actions)
"""Kopia miejsc dodanych ręcznie w apce (tabela extra_places, odczyt publicznym kluczem strony) → tools/extra.json.
Dane miejsc (nazwa, kraj, współrzędne, km) oraz cele i trasy dodane, usunięte i zmienione w apce, bez autorów. Uruchamia GitHub Actions (.github/workflows/extra.yml)."""
import json, re, urllib.request

s = open("src/index.html", encoding="utf-8").read()
url, key = re.search(r'__SB__=\{url:"([^"]+)",key:"([^"]+)"', s).groups()
req = urllib.request.Request(url + "/rest/v1/extra_places?select=id,mode,data", headers={"apikey": key, "Authorization": "Bearer " + key})
rows = json.load(urllib.request.urlopen(req, timeout=60))
out = [{"id": r["id"], "mode": r["mode"], **{k: v for k, v in (r.get("data") or {}).items() if k in ("n", "c", "r", "l", "k", "x", "y", "hidden", "del", "merge", "to", "target", "ov", "of", "addHikes", "delHikes", "editHikes")}} for r in rows]
json.dump(out, open("tools/extra.json", "w"), ensure_ascii=False, indent=0)
print("wierszy:", len(out))
