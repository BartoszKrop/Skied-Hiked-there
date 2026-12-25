#!/usr/bin/env python3
"""Czytanie kodu małymi porcjami.
  python3 tools/f.py nazwa [nazwa2]   wypisuje definicję funkcji/stałej z src/js
  python3 tools/f.py -s REGEX         trafienia w src/ (plik:linia [funkcja] fragment), maks. 40
  python3 tools/f.py -l 16b           spis pliku: funkcje, linie, opis z komentarza
  python3 tools/f.py -c .m3p          reguły CSS z tym selektorem
  python3 tools/f.py -a nazwa         cała funkcja, też olbrzymia (bez -a powyżej 200 linii jest spis jej części)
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
def end(L, i):
    j = i
    if L[i].rstrip().endswith(("{", "(", "[", "=", "`", "=>", "?", ",")):
        while j + 1 < len(L):
            j += 1
            if L[j].strip() and ind(L[j]) <= ind(L[i]):
                if L[j].lstrip()[0] in "}])`": break
                if DEF.match(L[j]) or L[j].lstrip().startswith("/*"): return j - 1
    return j
def note(L, i):
    c = L[i - 1].strip() if i else ""
    if c.startswith("//") or c.endswith("*/"):
        k = i - 1
        while k > 0 and c.endswith("*/") and "/*" not in L[k]: k -= 1
        return L[k].strip(" /*")[:110]
    m = re.search(r"(?://|/\*)\s(.*)", L[i])
    return m[1].strip(" */")[:110] if m else ""
def outline(pre):
    for f in FILES:
        if not f.split("/")[-1].startswith(pre): continue
        L = lines(f); print("---", f, len(L), "linii")
        for i, l in enumerate(L):
            m = DEF.match(l)
            if m and not l.startswith(" "): print(f"{i + 1}-{end(L, i) + 1} {m[1]}  {note(L, i)}".rstrip())
def parts(L, i, j):
    """spis części olbrzymiej funkcji: definicje i komentarze najwyżej dwa poziomy w głąb"""
    base = ind(L[i])
    for k in range(i + 1, j):
        l = L[k]; d = ind(l) - base
        m = DEF.match(l) or re.match(r"^\s+([\w$]+) = (?:async )?(?:\([^)]*\)|[\w$]+) =>", l)
        if 0 < d <= 6 and (m or l.strip().startswith(("/*", "//"))) and not (m and end(L, k) - k < 3): print(f"{k + 1}: {l.strip()[:130]}")
def css(sel):
    n = 0; sec = ""
    for i, l in enumerate(lines("src/app.css"), 1):
        c = re.search(r"/\*\s*(.{3,70}?)\s*\*/", l)
        if c: sec = c[1]
        for r in re.findall(r"[^{}]+\{[^{}]*\}", l):
            if re.search(re.escape(sel) + r"(?![\w-])", r.split("{")[0]):
                n += 1
                if n <= 40: print(f"{i} [{sec[:40]}] {r.strip()[:300]}")
    print(f"reguł: {n}")
ALL = "-a" in sys.argv
def show(name):
    rx = re.compile(r"^\s*(?:async\s+)?(?:function\*?\s+|(?:const|let|var)\s+)" + re.escape(name) + r"(?![\w$])")
    found = 0
    for f in FILES:
        L = lines(f)
        for i, l in enumerate(L):
            if not rx.match(l): continue
            found += 1; j = end(L, i)
            print(f"--- {f}:{i + 1}-{j + 1}")
            if j - i >= 200 and not ALL:
                print(f"olbrzymia ({j - i + 1} linii), części poniżej; czytaj: sed -n 'A,Bp' {f}"); parts(L, i, j); continue
            for k in range(i, j + 1): print(f"{k + 1}: {L[k][:400]}")
    if not found: print(name, "– brak definicji, szukaj: f.py -s", name)
if len(sys.argv) < 2: sys.exit(__doc__)
if sys.argv[1] == "-s": search(sys.argv[2])
elif sys.argv[1] == "-l": [outline(a) for a in sys.argv[2:]]
elif sys.argv[1] == "-c": [css(a) for a in sys.argv[2:]]
else: [show(a) for a in sys.argv[1:] if a != "-a"]
