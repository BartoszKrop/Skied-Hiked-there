#!/usr/bin/env python3
"""Czytanie kodu małymi porcjami.
  python3 tools/f.py nazwa [nazwa2]   wypisuje definicję funkcji/stałej z src/js
  python3 tools/f.py -s REGEX         trafienia w src/ (plik:linia [funkcja] fragment), maks. 40
"""
import sys, re, glob, signal
signal.signal(signal.SIGPIPE, signal.SIG_DFL)
FILES = sorted(f for f in glob.glob("src/js/*.js") if not f.endswith("data.js")) + ["src/app.css", "src/index.html", "src/sw.js"]
DEF = re.compile(r"^\s*(?:async\s+)?(?:function\*?\s+|(?:const|let|var)\s+)([\w$]+)")
def lines(f): return open(f, encoding="utf-8").read().split("\n")
def ind(s): return len(s) - len(s.lstrip())
def search(rx):
    n = 0
    for f in FILES:
        top = ""
        for i, l in enumerate(lines(f), 1):
            m = DEF.match(l)
            if m and not l.startswith(" "): top = m[1]
            h = re.search(rx, l)
            if h:
                n += 1
                if n <= 40: print(f"{f}:{i} [{top}] {l[max(0, h.start() - 60):h.start() + 100].strip()}")
    print(f"trafień: {n}")
def show(name):
    rx = re.compile(r"^\s*(?:async\s+)?(?:function\*?\s+|(?:const|let|var)\s+)" + re.escape(name) + r"(?![\w$])")
    found = 0
    for f in FILES:
        L = lines(f)
        for i, l in enumerate(L):
            if not rx.match(l): continue
            found += 1; j = i
            if l.rstrip().endswith(("{", "(", "[", "=", "`", "=>", "?")):
                while j + 1 < len(L):
                    j += 1
                    if L[j].strip() and ind(L[j]) <= ind(l) and L[j].lstrip()[0] in "}])`": break
            print(f"--- {f}:{i + 1}-{j + 1}")
            for k in range(i, min(j + 1, i + 200)): print(f"{k + 1}: {L[k][:400]}")
            if j - i >= 200: print(f"... (ucięte, dalej Read offset={i + 201})")
    if not found: print(name, "– brak definicji, szukaj: f.py -s", name)
if len(sys.argv) < 2: sys.exit(__doc__)
if sys.argv[1] == "-s": search(sys.argv[2])
else:
    for a in sys.argv[1:]: show(a)
