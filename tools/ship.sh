#!/bin/sh
# Jedno polecenie na publikację: tools/ship.sh "opis zmiany" ["stopka commita"]
set -e
cd "$(dirname "$0")/.."
[ -n "$1" ] || { echo 'podaj opis: tools/ship.sh "opis"'; exit 1; }
[ -d node_modules/prettier ] || npm install --silent
npm run --silent fmt
python3 - <<'PY'
import re
p = "src/js/00-boot.js"; s = open(p, encoding="utf-8").read()
s, n = re.subn(r'(APPV = "v)(\d+)', lambda m: m[1] + str(int(m[2]) + 1), s); assert n == 1
open(p, "w", encoding="utf-8").write(s)
PY
npm run --silent build
python3 tools/smoke.py "MODE" w
python3 tools/smoke.py "MODE" s
git add -A
if [ -n "$2" ]; then git commit -qm "$1" -m "$2"; else git commit -qm "$1"; fi
# bot dopisuje dane do main: przy odrzuceniu dociągnij i ponów
git push -q origin HEAD:main || { git pull -q --rebase origin main && git push -q origin HEAD:main; }
echo "wypchnięte: $(git log -1 --format=%h) $(grep -o 'v[0-9]*' src/js/00-boot.js | head -1)"
