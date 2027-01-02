#!/bin/bash
# Pomiary krajów hub po hubie (cechy.yml): tools/cechy_kolejka.sh "CH PL CZ". Zmierzone pomija, po ok. 5 h kończy i prosi o kolejny przebieg (plik .dalej).
cd "$(dirname "$0")/.."
zapisz() {
  git add tools/cechy
  git diff --cached --quiet || { git commit -qm "Karty cech: $1"; for i in 1 2 3 4 5; do git pull --rebase --autostash -q && git push -q && break; sleep $((i * 7)); done; }
}
lista=$(python3 - "$1" <<'PY'
import glob, json, os, sys
sys.path.insert(0, "tools")
from data import load
done = {c["hub"] for f in glob.glob("tools/cechy/*.json") if not f.endswith("-wiedza.json") for c in json.load(open(f, encoding="utf-8"))["cele"]}
H = load()["hubs"]
for k in sys.argv[1].split():
    for h in H:
        if h["c"] == k and h["id"] not in done and any(x.get("ll") and not x.get("del") for x in h.get("hikes", [])): print(h["id"])
PY
)
rm -f .dalej; udane=0
for h in $lista; do
  if [ $SECONDS -gt 18000 ]; then [ $udane -gt 0 ] && touch .dalej; break; fi
  [ -f "tools/cechy/$h.json" ] && continue   # zmierzony w międzyczasie przez drugi tor
  echo "== $h"
  if timeout 1500 python3 -u tools/cechy.py "$h"; then zapisz "$h"; udane=$((udane + 1)); else echo "!! nieudane: $h"; fi
done
echo "zmierzone huby: $udane z $(echo $lista | wc -w)"
