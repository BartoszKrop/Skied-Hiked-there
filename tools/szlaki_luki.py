#!/usr/bin/env python3
"""Dziury w sieci szlaków: szlak urywa się, bo kawałek prowadzi zwykłą drogą, której nikt nie dodał do relacji (np. przy stawie nad Grindelwaldem).
Przy każdym urwanym końcu szuka w OSM drogi lub ścieżki do najbliższego innego szlaku (do 600 m) i dokłada ją do szlaki/*.json jako łącznik: [5, linia, "", -1].
Uruchamia GitHub Actions (szlaki-luki.yml), także po „Sieć szlaków”. Użycie: python3 tools/szlaki_luki.py [zachód południe wschód północ]. Ponowne uruchomienie liczy łączniki od nowa."""
import collections, glob, heapq, json, math, os, sys, time, urllib.parse, urllib.request
CELL, MAX, R = 0.25, 600, 300
UA = {"User-Agent": "Mountained-trails/1.0 (mountained.pl)"}
OV = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]


def ov(q):
    for t in range(6):
        try:
            time.sleep(3)
            return json.loads(urllib.request.urlopen(urllib.request.Request(OV[t % 2], data=urllib.parse.urlencode({"data": q}).encode(), headers=UA), timeout=240).read())["elements"]
        except Exception as e: print("  overpass:", str(e)[:80], flush=True); time.sleep(20 + 20 * t)
    return None


def dec(a):
    x = y = 0; o = []
    for i in range(0, len(a), 2): x += a[i]; y += a[i + 1]; o.append((x, y))
    return o


def enc(P):
    o, x, y = [], 0, 0
    for a, b in P: o += [a - x, b - y]; x, y = a, b
    return o


def M(a, b): return math.hypot((a[0] - b[0]) * 1.1132 * math.cos(math.radians((a[1] + b[1]) / 2e5)), (a[1] - b[1]) * 1.10574)


def rzut(p, a, b):
    """odległość punktu od odcinka i miejsce na nim (metry, lokalnie płasko)"""
    k = 1.1132 * math.cos(math.radians(p[1] / 1e5)); ax, ay, bx, by = (a[0] - p[0]) * k, (a[1] - p[1]) * 1.10574, (b[0] - p[0]) * k, (b[1] - p[1]) * 1.10574
    dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy; t = max(0, min(1, -(ax * dx + ay * dy) / L)) if L else 0
    return math.hypot(ax + dx * t, ay + dy * t), t


def simplify(P, tol=6):
    """Douglas-Peucker, tolerancja w jednostkach 1e-5 stopnia"""
    if len(P) < 3: return P
    d, i = max((rzut(P[k], P[0], P[-1])[0], k) for k in range(1, len(P) - 1))
    return [P[0], P[-1]] if d <= tol else simplify(P[:i + 1], tol)[:-1] + simplify(P[i:], tol)


def main():
    box = [float(v) * 1e5 for v in sys.argv[1:5]] if len(sys.argv) > 4 else None
    F = {f: json.load(open(f, encoding="utf-8"))["t"] for f in glob.glob("szlaki/*.json") if not f.endswith("index.json")}
    inb = lambda p: not box or (box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3])
    for f in F: F[f] = [r for r in F[f] if r[3] != -1 or not inb(dec(r[1])[0])]
    A, G, deg = collections.defaultdict(dict), collections.defaultdict(list), collections.Counter(); g = 300
    for T in F.values():
        for r in T:
            P = dec(r[1])
            for a, b in zip(P, P[1:]):
                if a == b or b in A[a]: continue
                A[a][b] = A[b][a] = M(a, b)
                for x in range(min(a[0], b[0]) // g, max(a[0], b[0]) // g + 1):
                    for y in range(min(a[1], b[1]) // g, max(a[1], b[1]) // g + 1): G[x, y].append((a, b))
    def snap(p, r, skip=None):
        best = None
        for x in range(-1, 2):
            for y in range(-1, 2):
                for a, b in G.get((p[0] // g + x, p[1] // g + y), ()):
                    if skip in (a, b): continue
                    d, t = rzut(p, a, b)
                    if d <= r and (not best or d < best[0]): best = (d, a, b, t)
        return best
    def zasieg(p, lim):
        """dokąd i jak daleko można dojść istniejącymi szlakami, z doczepianiem do 25 m jak w aplikacji (rnBuild)"""
        D, Q = {p: 0}, [(0, p)]
        while Q:
            d, a = heapq.heappop(Q)
            if d > D[a] or d > lim: continue
            N = list(A[a].items())
            if len(N) == 1:
                s = snap(a, 25, a)
                if s: N += [(s[1], s[0] + M(a, s[1])), (s[2], s[0] + M(a, s[2]))]
            for b, l in N:
                if d + l < D.get(b, 1e9): D[b] = d + l; heapq.heappush(Q, (d + l, b))
        return D
    V = collections.defaultdict(list)
    for p in A: V[p[0] // 400, p[1] // 300].append(p)
    def warto(p):
        """czy w pobliżu jest szlak, do którego siecią daleko albo wcale (koniec doczepiony do innego szlaku też może mieć dziurę za sobą)"""
        have = zasieg(p, 1.5 * R + 100)
        return any(d <= R and have.get(q, 1e9) > max(1.5 * d, d + 40) for x in range(-1, 2) for y in range(-1, 2) for q in V.get((p[0] // 400 + x, p[1] // 300 + y), ()) for d in [M(p, q)])
    E = [p for p in A if len(A[p]) == 1 and inb(p) and warto(p)]
    E.sort(key=lambda p: (p[0] // 25000, p[1] // 25000, p[1], p[0]))
    print("urwanych końców:", len(E), flush=True)
    new, brak, B = [], 0, 40
    for s in range(0, len(E), B):
        L = E[s:s + B]
        q = "[out:json][timeout:200];(" + "".join(f'way(around:{R},{p[1] / 1e5},{p[0] / 1e5})["highway"~"^(path|footway|track|steps|pedestrian|service|unclassified|residential|living_street|cycleway|bridleway|tertiary|tertiary_link|secondary|road)$"];' for p in L) + ");out body geom;"
        W = ov(q)
        if W is None: brak += len(L); continue
        pos, N, near = {}, collections.defaultdict(dict), collections.defaultdict(list)
        for w in W:
            t = w.get("tags", {})
            if t.get("foot") in ("no", "private") or (t.get("access") in ("no", "private") and t.get("foot") not in ("yes", "designated", "permissive")) or t.get("area") == "yes": continue
            I = w["nodes"]
            for n, c in zip(I, w["geometry"]):
                if n not in pos: pos[n] = (round(c["lon"] * 1e5), round(c["lat"] * 1e5)); near[pos[n][0] // 100, pos[n][1] // 100].append(n)
            for a, b in zip(I, I[1:]): N[a][b] = N[b][a] = M(pos[a], pos[b])
        for p in L:
            K = sorted((M(pos[n], p), n) for x in range(-1, 2) for y in range(-1, 2) for n in near.get((p[0] // 100 + x, p[1] // 100 + y), ()))
            dbg = any(M(p, (int(v.split(",")[0]), int(v.split(",")[1]))) < 30 for v in os.environ.get("LUKI_DBG", "").split())
            if dbg:
                print("DBG", p, "najbliższy węzeł", K[:2], "dróg w pobliżu", len(W))
                for w in W:
                    if min(M((c["lon"] * 1e5, c["lat"] * 1e5), p) for c in w["geometry"]) < 90: print("   ", w["id"], w.get("tags"), [(round(c["lon"] * 1e5), round(c["lat"] * 1e5)) for c in w["geometry"]][:12])
            if not K or K[0][0] > 15: continue
            have = zasieg(p, 3 * MAX + 200); D, P, Q, hit = {K[0][1]: 0}, {}, [(0, K[0][1])], None
            while Q:
                d, a = heapq.heappop(Q)
                if d > D[a] or d > MAX: continue
                if d > 25:
                    z = snap(pos[a], 12)
                    if z:
                        old = min(have.get(z[1], 1e9) + M(pos[a], z[1]), have.get(z[2], 1e9) + M(pos[a], z[2]))
                        if old > max(1.5 * d, d + 40): hit = a; break
                        if old <= d * 1.1 + 15: continue  # nadal ten sam szlak
                for b, l in N[a].items():
                    if d + l < D.get(b, 1e9): D[b] = d + l; P[b] = a; heapq.heappush(Q, (d + l, b))
            if dbg: print("DBG wynik", hit is not None, "zasięg dróg", len(D), [(pos[n], round(d), round(min((have.get(q, 1e9) + M(pos[n], q) for q in have), default=1e9))) for n, d in list(D.items())[:40]])
            if hit is None: continue
            T = [pos[hit]]; n = hit
            while n in P: n = P[n]; T.append(pos[n])
            T = T[::-1]
            if T[0] != p: T.insert(0, p)
            # od razu w sieci, żeby drugi koniec tej samej dziury nie dodał jej drugi raz
            for a, b in zip(T, T[1:]):
                if a == b: continue
                A[a][b] = A[b][a] = M(a, b)
                for x in range(min(a[0], b[0]) // g, max(a[0], b[0]) // g + 1):
                    for y in range(min(a[1], b[1]) // g, max(a[1], b[1]) // g + 1): G[x, y].append((a, b))
            new.append(T)
        if s % 400 == 0: print(s, "/", len(E), "łączników", len(new), flush=True)
    for T in new:
        T = simplify(T); m = T[len(T) // 2]; f = f"szlaki/{math.floor(m[0] / 25000)}_{math.floor(m[1] / 25000)}.json"
        F.setdefault(f, []).append([5, enc(T), "", -1])
    for f, T in F.items(): json.dump({"t": T}, open(f, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(sorted(os.path.basename(f)[:-5] for f in F), open("szlaki/index.json", "w"), separators=(",", ":"))
    print("łączników:", len(new), "razem km:", round(sum(M(a, b) for T in new for a, b in zip(T, T[1:])) / 1000), "bez odpowiedzi:", brak)


main()
