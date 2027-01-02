#!/bin/bash
# Pomiary krajów hub po hubie (cechy.yml): tools/cechy_kolejka.sh "CH PL CZ". Zmierzone pomija, po ok. 5 h kończy i prosi o kolejny przebieg (plik .dalej).
# Zapis do repo co 10 hubów albo co 15 minut (i na końcu), żeby nie zalewać historii i nie budować strony przy każdym miejscu.
cd "$(dirname "$0")/.."
nowe=0; ostatni=$SECONDS; ok=1
zapisz() {
  git add tools/cechy
  git diff --cached --quiet || git commit -qm "Karty cech: $1"
  ok=0
  for i in 1 2 3 4 5; do
    # oba tory zmierzyły ten sam hub: zostaje nasz plik (-X theirs przy rebase = nakładane commity)
    if git pull --rebase --autostash -q -X theirs && git push -q; then ok=1; break; fi
    git rebase --abort 2>/dev/null
    sleep $((i * 7))
  done
  [ $ok = 1 ] && { nowe=0; ostatni=$SECONDS; }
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
  [ -f "tools/cechy/$h.json" ] && continue
  git fetch -q origin main && git cat-file -e "origin/main:tools/cechy/$h.json" 2>/dev/null && continue   # zmierzony w międzyczasie przez drugi tor
  echo "== $h"
  if timeout 1500 python3 -u tools/cechy.py "$h"; then
    udane=$((udane + 1)); nowe=$((nowe + 1))
    if [ $nowe -ge 10 ] || [ $((SECONDS - ostatni)) -gt 900 ]; then zapisz "$nowe hubów, ostatni $h"; fi
  else echo "!! nieudane: $h"; fi
done
[ $nowe -gt 0 ] && zapisz "$nowe hubów"
echo "zmierzone huby: $udane z $(echo $lista | wc -w)"
[ $ok = 1 ]   # nieudany zapis ma być widoczny jako błąd przebiegu
