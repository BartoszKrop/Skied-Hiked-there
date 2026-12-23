#!/usr/bin/env python3
"""Odciski ośrodków: mały rysunek prawdziwych tras → odciski/<skrót id>.json (rysuje go odciskHtml() w src/js/05c-odciski.js).
Źródło: pistes/*.json (tools/pistes.py). Uruchom po odświeżeniu tras: python3 tools/odciski.py
Zostaje tylko główna część ośrodka: trasy bliższe niż LACZ m tworzą grupę, grupa zostaje, gdy ma ≥ UDZIAL długości największej.
Format pliku: [[kolor, "ścieżka SVG"], …], pole 200×200, kolor 0–4 jak w pistes/. index.json = lista skrótów id (8 znaków), dla których jest plik."""
import json, math, os, shutil, sys
sys.path.insert(0, "tools")
from data import load

LACZ, UDZIAL, POLE, MARG = 200, 0.25, 200, 8
KRAJE = {"AT", "CH", "FR", "IT", "DE", "SI", "LI", "PL"}


def trasy():
    T = {}
    for f in sorted(os.listdir("pistes")):
        if f == "index.json":
            continue
        for r in json.load(open("pistes/" + f))["r"]:
            if len(r) < 4 or not r[3]:
                continue
            x = y = 0
            P = []
            for i in range(0, len(r[1]), 2):
                x += r[1][i]; y += r[1][i + 1]
                P.append((x / 1e5, y / 1e5))
            for k in r[3] if isinstance(r[3], list) else [r[3]]:
                T.setdefault(k, []).append((r[0], P))
    return T


def dl(P):
    return sum(math.dist(a, b) for a, b in zip(P, P[1:]))


def gesto(P, krok=60):
    out = [P[0]]
    for a, b in zip(P, P[1:]):
        n = max(1, math.ceil(math.dist(a, b) / krok))
        out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return out


def grupy(L):
    """numer grupy każdej linii: łączy linie bliższe niż LACZ (siatka + union-find)"""
    par = list(range(len(L)))
    def root(i):
        while par[i] != i:
            par[i] = par[par[i]]; i = par[i]
        return i
    G = {}
    for i, (_, P) in enumerate(L):
        for p in gesto(P):
            G.setdefault((math.floor(p[0] / LACZ), math.floor(p[1] / LACZ)), []).append((p, i))
    for (cx, cy), A in G.items():
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1), (1, -1)):
            for p, i in A:
                for q, j in G.get((cx + dx, cy + dy), ()):
                    if root(i) != root(j) and math.dist(p, q) < LACZ:
                        par[root(i)] = root(j)
    return [root(i) for i in range(len(L))]


def uprosc(P, tol):
    if len(P) < 3:
        return P
    a, b = P[0], P[-1]
    L = math.dist(a, b)
    def od(p):
        if not L:
            return math.dist(a, p)
        t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L / L))
        return math.dist(p, (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
    i = max(range(1, len(P) - 1), key=lambda i: od(P[i]))
    return uprosc(P[:i + 1], tol)[:-1] + uprosc(P[i:], tol) if od(P[i]) > tol else [a, b]


def odcisk(L):
    lat = L[0][1][0][1]
    kx = 111320 * math.cos(math.radians(lat))
    L = [(c, [(x * kx, -y * 111320) for x, y in P]) for c, P in L]
    g = grupy(L)
    S = {}
    for i, (_, P) in zip(g, L):
        S[i] = S.get(i, 0) + dl(P)
    mx = max(S.values())
    L = [l for i, l in zip(g, L) if S[i] >= UDZIAL * mx]
    X = [p[0] for _, P in L for p in P]; Y = [p[1] for _, P in L for p in P]
    w, h = max(X) - min(X), max(Y) - min(Y)
    s = (POLE - 2 * MARG) / max(w, h, 1)
    ox, oy = (POLE - w * s) / 2 - min(X) * s, (POLE - h * s) / 2 - min(Y) * s
    D, seen = {}, set()
    for c, P in L:
        Q = []
        for x, y in uprosc([(x * s + ox, y * s + oy) for x, y in P], 1.1):
            q = (round(x), round(y))
            if not Q or Q[-1] != q:
                Q.append(q)
        if len(Q) < 2 or (key := min(tuple(Q), tuple(Q[::-1]))) in seen:
            continue
        seen.add(key)
        d = f"M{Q[0][0]} {Q[0][1]}l" + " ".join(f"{b[0] - a[0]} {b[1] - a[1]}" for a, b in zip(Q, Q[1:]))
        D[c] = D.get(c, "") + d.replace(" -", "-")
    return [[c, D[c]] for c in sorted(D)], sum(S.values()), sum(v for v in S.values() if v >= UDZIAL * mx)


def main():
    T, out, brak = trasy(), {}, []
    R = [r for r in load()["resorts"] if KRAJE & set(r["c"].split(","))]
    for r in R:
        k = r["id"][:8]
        if k not in T:
            brak.append(r["n"]); continue
        o, cal, zost = odcisk(T[k])
        if o:
            out[k] = o
        else:
            brak.append(r["n"])
        if "-v" in sys.argv and zost < 1500:
            print(r["n"], r["c"], "km w apce:", r.get("k"), "tras:", len(T[k]), "m:", round(cal), "zostaje:", round(zost))
    shutil.rmtree("odciski", ignore_errors=True)
    os.makedirs("odciski")
    for k, o in out.items():
        json.dump(o, open(f"odciski/{k}.json", "w"), separators=(",", ":"))
    json.dump(sorted(out), open("odciski/index.json", "w"), separators=(",", ":"))
    B = [os.path.getsize(f"odciski/{k}.json") for k in out]
    print(f"odciski: {len(out)} z {len(R)} ośrodków, razem {sum(B) // 1024} KB, średnio {sum(B) // len(B)} B, największy {max(B)} B; bez odcisku: {', '.join(brak) or '-'}")


main()
