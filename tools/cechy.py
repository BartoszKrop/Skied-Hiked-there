#!/usr/bin/env python3
"""Karty cech celów letnich do poleceń (koncepcja: projekt, rekomendacje-gust-koncepcja.md) → tools/cechy/<region>.json. Aplikacja tego jeszcze nie czyta.
Uruchamia GitHub Actions (cechy.yml). Użycie: python3 tools/cechy.py tatry      albo: tools/cechy.py h-zermatt (region z huba, jak w szlaki_siec)
Mierzy tylko cele ze współrzędnymi. null = brak danych (to nie to samo co „nie ma”). Źródła: OSM (ODbL), teren Mapzen/AWS, ESA WorldCover (CC BY 4.0), Wikidata i Wikipedia (CC0), Commons."""
import heapq, io, json, math, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, "tools")
import numpy as np
from data import load
from wysokosci import z_nazwy

UA = {"User-Agent": "Mountained-cechy/1.0 (https://mountained.pl)"}
OV = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
REGIONS = {"tatry": (49.06, 19.58, 49.35, 20.42)}  # południe, zachód, północ, wschód
SAC = ["hiking", "mountain_hiking", "demanding_mountain_hiking", "alpine_hiking", "demanding_alpine_hiking", "difficult_alpine_hiking"]
VIS = ["excellent", "good", "intermediate", "bad", "horrible", "no"]


def get(url, data=None, tries=6, wait=20):
    for t in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=300).read()
        except Exception as e:
            if getattr(e, "code", 0) == 404: return None
            print("  ponawiam:", url[:70], str(e)[:60]); time.sleep(wait if data or "wiki" in url else 1)
    return None


def ov(q):
    for t in range(6):
        b = get(OV[t % 2], urllib.parse.urlencode({"data": q}).encode(), tries=1, wait=30)
        if b:
            time.sleep(3); return json.loads(b)["elements"]
    sys.exit("Overpass nie odpowiada")


def m(a, b):
    """metry między [lon, lat]"""
    k = math.cos(math.radians((a[1] + b[1]) / 2))
    return math.hypot((a[0] - b[0]) * 111320 * k, (a[1] - b[1]) * 110574)


# ---------- teren ----------
class Teren:
    def __init__(s, z): s.z, s.t = z, {}
    def xy(s, lon, lat):
        n = 256 * 2 ** s.z; q = math.sin(math.radians(lat))
        return (lon + 180) / 360 * n, (0.5 - math.log((1 + q) / (1 - q)) / (4 * math.pi)) * n
    def tile(s, k):
        if k not in s.t:
            from PIL import Image
            b = get(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{s.z}/{k[0]}/{k[1]}.png", tries=4)
            if b:
                a = np.asarray(Image.open(io.BytesIO(b)).convert("RGB"), dtype=np.float32); s.t[k] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
            else: s.t[k] = None
        return s.t[k]
    def px(s, x, y):
        a = s.tile((int(x // 256), int(y // 256)))
        return float(a[int(y % 256), int(x % 256)]) if a is not None else float("nan")
    def h(s, lon, lat):
        x, y = s.xy(lon, lat); x -= 0.5; y -= 0.5; i, j = math.floor(x), math.floor(y); u, v = x - i, y - j
        return (s.px(i, j) * (1 - u) + s.px(i + 1, j) * u) * (1 - v) + (s.px(i, j + 1) * (1 - u) + s.px(i + 1, j + 1) * u) * v
    def load(s, box):
        x0, y1 = s.xy(box[1], box[0]); x1, y0 = s.xy(box[3], box[2])
        K = [(i, j) for i in range(int(x0 // 256), int(x1 // 256) + 1) for j in range(int(y0 // 256), int(y1 // 256) + 1)]
        with ThreadPoolExecutor(16) as ex: list(ex.map(s.tile, K))
        print("teren z", s.z, "kafelków", len(K))


def off(ll, d, az):
    return [ll[0] + d * math.sin(az) / (111320 * math.cos(math.radians(ll[1]))), ll[1] + d * math.cos(az) / 110574]


def widok(D, ll):
    """jak daleko i szeroko widać z punktu: udział kierunków z widokiem ponad 3 km i średni zasięg (km, najwyżej 20)"""
    h0 = max(D.h(*ll), *(D.h(*off(ll, 40, a * math.pi / 4)) for a in range(8))) + 2
    far = []
    for a in range(36):
        best, seen = -9, 0
        for d in [100 * 1.07 ** i for i in range(80)]:
            if d > 20000: break
            ang = (D.h(*off(ll, d, a * math.pi / 18)) - h0 - d * d / 14.7e6) / d
            if ang > best: best, seen = ang, d
        far.append(seen / 1000)
    return round(sum(f > 3 for f in far) / 36, 2), round(sum(far) / 36, 1)


def nagorowanie(D, ll, r=1000):
    """o ile metrów punkt jest wyżej niż średnia okolicy (ujemne = kotlina)"""
    v = [D.h(*off(ll, d, a * math.pi / 8)) for d in (r / 3, r * 2 / 3, r) for a in range(16)]
    return round(D.h(*ll) - float(np.nanmean(v)))


def przepasc(D, p):
    """najstromszy spadek obok ścieżki (stopnie) na 40 m w bok"""
    h = D.h(*p); return max(math.degrees(math.atan2(h - D.h(*off(p, 40, a * math.pi / 8)), 40)) for a in range(16))


# ---------- sieć ścieżek ----------
def siec(box, D):
    bb = "(%f,%f,%f,%f)" % box
    print("pobieram ścieżki…")
    W = ov(f'[out:json][timeout:280][maxsize:1000000000];way["highway"]["highway"!~"^(motorway|trunk|construction|proposed|raceway|corridor)"]{bb};out body geom;')
    print("odcinków", len(W))
    R = ov(f'[out:json][timeout:280];relation["route"~"^(hiking|foot)$"]{bb};out body;')
    mark = {x["ref"] for r in R for x in r.get("members", []) if x["type"] == "way"}
    drive = re.compile("^(primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$")
    nos = ("no", "private", "permit", "forestry", "agricultural", "delivery", "destination", "customers", "agricultural;forestry")
    pos, G, road, main = {}, {}, {}, set()
    for w in W:
        t = w.get("tags", {}); N = w["nodes"]; P = w["geometry"]; hw = t["highway"]
        foot = t.get("foot")
        for n, p in zip(N, P): pos[n] = (p["lon"], p["lat"])
        if drive.match(hw) and not any(t.get(k) in nos for k in ("access", "vehicle", "motor_vehicle", "motorcar")):
            for a, b in zip(N, N[1:]): road.setdefault(a, []).append(b); road.setdefault(b, []).append(a)
            if re.match("primary|secondary|tertiary", hw): main.update(N)
        if foot in ("no", "private") or (t.get("access") in ("no", "private") and foot not in ("yes", "designated", "permissive") and w["id"] not in mark): continue
        e = {"id": w["id"], "mk": w["id"] in mark, "sac": SAC.index(t["sac_scale"]) + 1 if t.get("sac_scale") in SAC else None,
             "vis": VIS.index(t["trail_visibility"]) + 1 if t.get("trail_visibility") in VIS else None, "hw": hw,
             "ubz": hw == "via_ferrata" or "via_ferrata_scale" in t or t.get("assisted_trail") == "yes" or t.get("safety_rope") == "yes" or t.get("ladder") == "yes" or t.get("rungs") == "yes",
             "asf": t.get("surface") in ("asphalt", "paved", "concrete", "paving_stones") or (drive.match(hw) is not None and "surface" not in t)}
        for a, b in zip(N, N[1:]): G.setdefault(a, []).append((b, e)); G.setdefault(b, []).append((a, e))
    ok, st = set(main), list(main)  # drogi dostępne autem i połączone z siecią
    while st:
        for b in road.get(st.pop(), []):
            if b not in ok: ok.add(b); st.append(b)
    print("węzłów pieszych", len(G), "w tym drogi publiczne", len(ok), "relacji szlaków", len(R))
    H = {n: D.h(*pos[n]) for n in G}
    return G, pos, H, ok


class Blisko:
    """siatka do szukania najbliższych punktów"""
    def __init__(s, items, c=0.01):
        s.c, s.g = c, {}
        for k, p in items: s.g.setdefault((math.floor(p[0] / c), math.floor(p[1] / c)), []).append((k, p))
    def w(s, p, r):
        n = math.ceil(r / (s.c * 70000)); i, j = math.floor(p[0] / s.c), math.floor(p[1] / s.c)
        return sorted((m(p, q), k) for a in range(-n, n + 1) for b in range(-n, n + 1) for k, q in s.g.get((i + a, j + b), []) if abs(q[1] - p[1]) * 110574 <= r and m(p, q) <= r)


def krok(G, pos, H, a, b, e):
    d = m(pos[a], pos[b]); dh = H[b] - H[a]
    return (d / 4500 + max(0, dh) / 600 + max(0, -dh) / 1500) * (1 if e["mk"] else 1.15 if e["hw"] not in ("path", "track") else 1.6)


def dijkstra(G, pos, H, src, goals=None, rev=False):
    """rev: koszt liczony w stronę źródeł (dokąd najbliżej z każdego miejsca)"""
    D = {s: 0 for s in src}; P = {}; Q = [(0, s) for s in src]; left = set(goals or ())
    heapq.heapify(Q); done = set()
    while Q:
        d, a = heapq.heappop(Q)
        if a in done: continue
        done.add(a); left.discard(a)
        if goals and not left: break
        for b, e in G.get(a, []):
            x = d + (krok(G, pos, H, b, a, e) if rev else krok(G, pos, H, a, b, e))
            if x < D.get(b, 1e9): D[b] = x; P[b] = (a, e); heapq.heappush(Q, (x, b))
    return D, P


def sciezka(P, n):
    N, E = [n], []
    while n in P: n, e = P[n]; N.append(n); E.append(e)
    return N[::-1], E[::-1]


# ---------- Wikipedia ----------
def nor(t):
    t = unicodedata.normalize("NFD", re.sub(r"\([^)]*\)", " ", t).lower().replace("ł", "l")); return {w for w in re.findall(r"[a-z]{3,}", "".join(c for c in t if not unicodedata.combining(c)))}


def wiki(C, W):
    """W: kandydaci z OSM [{q, ll, n}]; sława = liczba języków i wyświetlenia za ostatni rok"""
    B = Blisko([(i, w["ll"]) for i, w in enumerate(W)])
    for c in C:
        a = nor(c["n"]) | nor(c["key"])
        L = [(d, W[i]) for d, i in B.w(c["ll"], 400)]
        L = [(d, w) for d, w in L if a & nor(w["n"]) - {"dolina", "staw", "przelecz", "hala", "wielki", "wielka", "szczyt", "schronisko", "chata", "stit", "pleso", "polana", "sedlo", "vodopad"}]
        c["q"] = L[0][1]["q"] if L else None
    Q = sorted({c["q"] for c in C if c["q"]}); E = {}
    for i in range(0, len(Q), 50):
        b = get("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({"action": "wbgetentities", "ids": "|".join(Q[i:i + 50]), "props": "sitelinks", "format": "json"}))
        if b: E.update(json.loads(b).get("entities", {}))
        time.sleep(1)
    t = time.gmtime(); y, mo = (t.tm_year, t.tm_mon - 1) if t.tm_mon > 1 else (t.tm_year - 1, 12)
    for q in Q:
        S = {k[:-4]: v["title"] for k, v in E.get(q, {}).get("sitelinks", {}).items() if re.fullmatch(r"[a-z]{2,3}wiki", k) and k != "commonswiki"}
        v = 0
        for lang in ("pl", "sk", "en", "de", "cs", "it", "fr"):
            if lang not in S: continue
            b = get(f"https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/{lang}.wikipedia/all-access/user/{urllib.parse.quote(S[lang].replace(' ', '_'), safe='')}/monthly/{y - 1}{mo:02}0100/{y}{mo:02}0100", tries=3, wait=10)
            if b: v += sum(x["views"] for x in json.loads(b)["items"])
            time.sleep(0.15)
        for c in C:
            if c["q"] == q: c["jez"], c["wysw"] = len(S), v
    for c in C:  # zdjęcia w Commons do 400 m
        b = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "list": "geosearch", "gsnamespace": 6, "gsradius": 400, "gslimit": 500, "gscoord": f"{c['ll'][1]}|{c['ll'][0]}", "format": "json"}), tries=4, wait=15)
        c["zdj"] = len(json.loads(b).get("query", {}).get("geosearch", [])) if b else None
        time.sleep(0.5)


# ---------- pokrycie terenu ----------
class Pokrycie:
    def __init__(s): s.f = {}
    def v(s, lon, lat):
        import rasterio
        k = (math.floor(lat / 3) * 3, math.floor(lon / 3) * 3)
        if k not in s.f:
            n = f"{'N' if k[0] >= 0 else 'S'}{abs(k[0]):02}{'E' if k[1] >= 0 else 'W'}{abs(k[1]):03}"
            try: s.f[k] = rasterio.open(f"https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{n}_Map.tif")
            except Exception as e: print("brak pokrycia", n, e); s.f[k] = None
        return s.f[k]
    def udzial(s, P):
        r = {}
        for p in P:
            f = s.v(*p)
            if f is None: return None
            r.setdefault(f, []).append(p)
        K = [int(v[0]) for f, L in r.items() for v in f.sample(L)]
        n = len(K); return {"las": round(K.count(10) / n, 2), "skala": round(sum(k in (60, 70, 100) for k in K) / n, 2), "lod": round(K.count(70) / n, 2), "trawa": round(sum(k in (20, 30) for k in K) / n, 2)}


TXT = {"widok": r"widok|panoram|widać", "gran": r"\bgra[nń]|grani|eksponow|ekspozy|przepa", "lanc": r"łańcuch|ferrat|klamr|drabin|ubezpiecz", "las": r"\blas(?:em|u|ach)?\b|leśn|świerk", "woda": r"jezior|\bstaw|wodospad|potok|pleso", "schron": r"schronisk|\bchat[aąy]\b",
       "rodzina": r"rodzin|dzieci|spacer|łagodn", "tlum": r"tłum|tłocz|popularn|oblegan|najsłynniej|klasyk|ikon", "cisza": r"spokojn|\bcich|mało uczęszcz|ustron|dzik|rzadziej", "kolej": r"kolejk|gondol|wyciąg", "petla": r"pętl|dookoła|okrężn", "trudne": r"trudn|wymaga|doświadcz|strom"}


def main():
    name = sys.argv[1]; D = load()
    if name in REGIONS: box = REGIONS[name]
    else:
        h = next(h for h in D["hubs"] if h["id"] == name); P = [x["ll"] for x in h["hikes"] if x.get("ll") and not x.get("del")]
        box = (min(p[1] for p in P) - 0.08, min(p[0] for p in P) - 0.12, max(p[1] for p in P) + 0.08, max(p[0] for p in P) + 0.12)
    bb = "(%f,%f,%f,%f)" % box
    desc = {(h["id"], i): None for h in D["hubs"] for i in range(len(h["hikes"]))}
    O = json.load(open("src/hdesc.json", encoding="utf-8")) if os.path.exists("src/hdesc.json") else {}
    C = []
    for h in D["hubs"]:
        for i, x in enumerate(h.get("hikes", [])):
            if x.get("del") or not x.get("ll") or not (box[1] < x["ll"][0] < box[3] and box[0] < x["ll"][1] < box[2]): continue
            o = x.get("o") if isinstance(x.get("o"), str) else (O.get(h["id"]) or [None] * 999)[i]
            C.append({"hub": h["id"], "i": i, "n": x["n"], "key": x.get("on") or x["n"], "ll": x["ll"], "d": x["d"], "t": x.get("t"), "ct": x.get("ct", "g"), "rt": x.get("rt"), "opis": o})
    print("celów", len(C))
    T = Teren(13); T.load((box[0], box[1], box[2], box[3])); F = Teren(11); F.load((box[0] - .2, box[1] - .3, box[2] + .2, box[3] + .3))
    G, pos, H, ok = siec(box, T)
    Z = ov(f'[out:json][timeout:280];(nwr["natural"~"^(peak|saddle)$"]["wikidata"]{bb};nwr["mountain_pass"]["wikidata"]{bb};nwr["waterway"="waterfall"]{bb};nwr["tourism"~"^(alpine_hut|wilderness_hut|viewpoint|attraction)$"]{bb};nwr["amenity"~"^(parking|restaurant)$"]{bb};nwr["highway"="bus_stop"]{bb};nwr["railway"~"^(station|halt|tram_stop)$"]{bb};nwr["aerialway"="station"]{bb};nwr["natural"="cave_entrance"]["wikidata"]{bb};nwr["place"="locality"]["wikidata"]{bb};nwr["natural"="valley"]["wikidata"]{bb};);out body center;') + [{**e, "center": {"lon": (e["bounds"]["minlon"] + e["bounds"]["maxlon"]) / 2, "lat": (e["bounds"]["minlat"] + e["bounds"]["maxlat"]) / 2}} for e in ov(f'[out:json][timeout:280];wr["natural"="water"]{bb};out geom;') if "bounds" in e]
    print("punktów OSM", len(Z))
    K = {k: [] for k in ("park", "stop", "woda", "wodosp", "schron", "vp", "kolej")}; W = []
    for e in Z:
        t = e.get("tags", {}); c = e.get("center") or e; ll = (c["lon"], c["lat"]); n = t.get("name", "")
        if t.get("wikidata"): W.append({"q": t["wikidata"].split(";")[0], "ll": ll, "n": " ".join(filter(None, (n, t.get("name:pl"), t.get("name:sk"), t.get("alt_name"), t.get("old_name"))))})
        r = [(n or "?", ll)]
        if t.get("amenity") == "parking" and t.get("access") not in ("private", "no", "permit", "customers", "residents"): K["park"] += r
        if t.get("highway") == "bus_stop" or t.get("railway"): K["stop"] += r
        if t.get("waterway") == "waterfall": K["wodosp"] += r
        if t.get("natural") == "water":
            b = e.get("bounds")
            if t.get("water") in ("river", "stream", "canal", "wastewater", "basin", "reservoir_covered"): continue
            a = m((b["minlon"], b["minlat"]), (b["maxlon"], b["minlat"])) * m((b["minlon"], b["minlat"]), (b["minlon"], b["maxlat"])) / 1e4 if b else 0
            # odległość liczona do brzegu, nie do środka
            if a >= 0.5: K["woda"] += [((n or "?", round(a, 1)), (g["lon"], g["lat"])) for r in [e.get("geometry") or [], *[x.get("geometry") or [] for x in e.get("members", [])]] for g in r if g]
        if t.get("tourism") in ("alpine_hut", "wilderness_hut"): K["schron"] += r
        if t.get("tourism") == "viewpoint": K["vp"] += r
        if t.get("aerialway") == "station": K["kolej"] += r
    print({k: len(v) for k, v in K.items()}, "z wikidata", len(W))
    BG = Blisko([(n, pos[n]) for n in G], 0.003); BR = Blisko([(n, pos[n]) for n in ok], 0.003); B = {k: Blisko(v) for k, v in K.items()}
    # starty: parking albo przystanek przy drodze dostępnej autem
    S, SK = {}, {}
    KR = sorted({h["c"] for h in D["hubs"] if any(c["hub"] == h["id"] for c in C)}); kraj = {h["id"]: h["c"] for h in D["hubs"]}; BK = {}
    for k in KR:  # start ma być w kraju ośrodka (Rysy z Zakopanego: od Palenicy, nie od Szczyrbskiego)
        BK[k] = Blisko([(1, ((e.get("center") or e)["lon"], (e.get("center") or e)["lat"])) for e in ov(f'[out:json][timeout:280];area["ISO3166-1"="{k}"]["admin_level"="2"]->.a;(nwr["amenity"="parking"](area.a){bb};node["highway"="bus_stop"](area.a){bb};node["railway"~"^(station|halt|tram_stop)$"](area.a){bb};);out center;')], 0.003)
    for kind in ("park", "stop"):
        for n, ll in K[kind]:
            if re.match(r"\d+ - Kolejka", n): continue  # kolejka turystyczna w Dolinie Chochołowskiej to nie dojazd
            if kind == "park" and not BR.w(ll, 120): continue  # przystanek może stać przy drodze tylko dla autobusów (Kuźnice)
            for d, g in BG.w(ll, 120)[:1]: 
                S.setdefault(g, (kind, n, ll))
                for k in KR:
                    if BK[k].w(ll, 15): SK.setdefault(k, {}).setdefault(g, (kind, n, ll))
    print("startów", len(S), {k: len(v) for k, v in SK.items()})
    DROGI = {k: (dijkstra(G, pos, H, v)[1], dijkstra(G, pos, H, v, rev=True)[1]) for k, v in [*SK.items(), (None, S)]}
    WC = Pokrycie()
    by = {(c["hub"], c["key"]): c for c in C}
    for c in C:
        ll = c["ll"]; near = [x for x in BG.w(ll, 500)]; mk = [x for x in near if any(e["mk"] for _, e in G[x[1]])]
        g = (mk or near or [(None, None)])[0]; c["snap"] = round(g[0]) if g[0] is not None else None
        c["szlak"] = bool(mk) and mk[0][0] <= 60
        c["wys"] = z_nazwy(c["n"]) or round(T.h(*ll)); c["gora"] = nagorowanie(T, ll); c["kier"], c["zasieg"] = widok(F, ll)
        c["las500"] = WC.udzial([ll] + [off(ll, r, a * math.pi / 8) for r in (120, 250, 375, 500) for a in range(16)])
        w = B["woda"].w(ll, 600); w = max(w, key=lambda x: min(x[1][1], 20) / (60 + x[0])) if w else None; c["jezioro"] = [round(w[0]), *w[1]] if w else None
        x = B["wodosp"].w(ll, 400); c["wodospad"] = [round(x[0][0]), x[0][1]] if x else None
        x = B["schron"].w(ll, 400); c["schronisko"] = [round(x[0][0]), x[0][1]] if x else None
        x = B["kolej"].w(ll, 15000); c["kolejka"] = [round(x[0][0]), x[0][1]] if x else None
        x = BR.w(ll, 15000); c["droga"] = round(x[0][0]) if x else None
        c["txt"] = {k: 1 for k, v in TXT.items() if re.search(v, c["opis"] or "", re.I)}
        if g[1] is None: continue
        kr = kraj[c["hub"]] if kraj[c["hub"]] in SK else None
        if g[1] not in DROGI[kr][0] and g[1] not in SK.get(kr, {}): kr = None
        P0, P1 = DROGI[kr]
        if c["rt"]:  # trasa przez kilka punktów i powrót do najbliższego startu
            stops = []
            for q in c["rt"]:
                o = by.get((c["hub"], q)) or next((z for z in C if z["hub"] == c["hub"] and z["n"] == q), None)
                if o: u = [x for x in BG.w(o["ll"], 500)]; v = [x for x in u if any(e["mk"] for _, e in G[x[1]])]; stops.append((v or u)[0][1]) if u else None
            if len(stops) < len(c["rt"]): c["brak"] = "punkty trasy"; continue
            N, E = sciezka(P0, stops[0])
            for a, b in zip(stops, stops[1:]):
                _, p = dijkstra(G, pos, H, [a], [b]); n2, e2 = sciezka(p, b); N += n2[1:]; E += e2
            n3, e3 = sciezka(P1, stops[-1]); N += n3[::-1][1:]; E += e3[::-1]; two = False
        else:
            N, E = sciezka(P0, g[1]); two = True
        if N[0] not in S: c["brak"] = "dojście"; continue
        s = S[N[0]]; c["start"] = [s[1], [round(s[2][0], 5), round(s[2][1], 5)], s[0]]
        # linia co 30 m
        L, EE = [pos[N[0]]], []
        for a, b, e in zip(N, N[1:], E):
            k = max(1, round(m(pos[a], pos[b]) / 30))
            for j in range(1, k + 1): L.append((pos[a][0] + (pos[b][0] - pos[a][0]) * j / k, pos[a][1] + (pos[b][1] - pos[a][1]) * j / k)); EE.append(e)
        HH = np.array([T.h(*p) for p in L]); HH = np.convolve(np.pad(HH, 2, "edge"), np.ones(5) / 5, "valid"); seg = [m(a, b) for a, b in zip(L, L[1:])]; tot = sum(seg) or 1
        up = dn = 0; at = HH[0]
        for h in HH:
            if abs(h - at) > 8: up, dn, at = (up + h - at, dn, h) if h > at else (up, dn + at - h, h)
        km = tot / 1000; c["km"] = round(km * (2 if two else 1), 1); c["up"] = round(up + (dn if two else 0)); c["max"] = round(float(HH.max()))
        t1 = km / 4.5 + up / 600; c["h"] = round(t1 + (max(km / 4.5 + dn / 600, t1 * 0.7) if two else 0), 1)
        share = lambda f: round(sum(s for s, e in zip(seg, EE) if f(e)) / tot, 3)
        c["znak"] = share(lambda e: e["mk"]); c["asfalt"] = share(lambda e: e["asf"]); c["ubz_m"] = round(share(lambda e: e["ubz"]) * tot)
        q = share(lambda e: e["sac"] is not None or e["hw"] not in ("path", "via_ferrata")); SC = [e["sac"] for e in EE if e["sac"]]
        c["sac"] = max((k for k in set(SC) if sum(s for s, e in zip(seg, EE) if e["sac"] == k) >= 60), default=None); c["sac_znane"] = q
        V = [e["vis"] for e in EE if e["vis"]]; c["widocz"] = max(V) if V else None
        st = [przepasc(T, p) for p in L[::2]]; c["przep45"] = round(sum(x > 45 for x in st) * 60 * tot / (60 * len(st))); c["przep_max"] = round(float(np.percentile(st, 98)))
        c["las"] = WC.udzial(L[::3])
        c["wody_po"] = sorted({k[0] for p in L[::8] for d, k in B["woda"].w(p, 200)} | {k for p in L[::8] for d, k in B["wodosp"].w(p, 150)}); c["schr_po"] = sorted({k for p in L[::8] for d, k in B["schron"].w(p, 150)})
    wiki(C, W)
    os.makedirs("tools/cechy", exist_ok=True)
    json.dump({"region": name, "box": box, "data": time.strftime("%Y-%m-%d"), "cele": C}, open(f"tools/cechy/{name}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    for k in ("km", "sac", "jez", "zdj", "jezioro", "schronisko", "las500", "brak"): print(k, sum(c.get(k) is not None for c in C), "/", len(C))


if __name__ == "__main__": main()
