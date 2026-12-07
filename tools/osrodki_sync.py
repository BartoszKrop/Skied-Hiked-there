#!/usr/bin/env python3
"""Małe ośrodki PL/CZ/SK i linki ośrodków. Wymaga internetu (uruchom lokalnie), tylko stdlib.
  python3 tools/osrodki_sync.py geocode   # współrzędne, region, wysokość, strona z OSM -> tools/osrodki_nowe.json (do przejrzenia)
  python3 tools/osrodki_sync.py import    # dopisuje poprawne wpisy z tego pliku do src/js/data.js (potem tools/ship.sh "...")
  python3 tools/osrodki_sync.py links     # sprawdza linki `w` wszystkich miejsc -> tools/linki_raport.md
  python3 tools/osrodki_sync.py fill      # szuka brakujących linków `w` (OSM w okolicy ośrodka, potem Wikidata) -> tools/linki_nowe.json (ok. 20 min)
  python3 tools/osrodki_sync.py importlinks  # wpisuje znalezione linki do src/js/data.js (wpisy z "skip": true pomija)
Lista: PL > 3 km, CZ i SK > 5 km, bez „czasowo zamknięty”; źródło km: arkusz „Ośrodki narciarskie PL, CZ, SK”.
W pliku osrodki_nowe.json przy wpisie ze złym trafieniem ustaw "skip": true albo popraw lat/lon/w ręcznie przed `import`."""
import sys, os, re, unicodedata, json, time, hashlib, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__))
OUT = os.path.join(os.path.dirname(__file__), "osrodki_nowe.json")
UA = "mountained-tools/1.0 (https://github.com/BartoszKrop/Skied-Hiked-there)"
# (nazwa w aplikacji, kraj, km tras, zapytanie do Nominatim)
L = [
 ("Sucha Dolina (Piwniczna-Zdrój)","PL",10,"Sucha Dolina, Piwniczna-Zdrój"),("Bieszczadzki (Wańkowa)","PL",7.4,"Wańkowa"),
 ("Węgierski (Brenna)","PL",6.8,"Brenna"),("Tylicz","PL",6,"Tylicz"),("Górnik (Rzeczka/Sokolec)","PL",5.7,"Sokolec, Walim"),
 ("Hawrań (Jurgów)","PL",5.6,"Jurgów"),("Soszów (Wisła)","PL",5.6,"Soszów, Wisła"),("Rówienki (Wisła)","PL",5.3,"Rówienki, Wisła"),
 ("Rachowiec (Zwardoń)","PL",5.1,"Zwardoń"),("Kamionna (Laskowa)","PL",4.8,"Laskowa, Kamionna"),("Czantoria (Ustroń)","PL",4.6,"Czantoria, Ustroń"),
 ("Czorsztyn-Ski (Kluszkowce)","PL",4.6,"Kluszkowce"),("Łysa Góra (Dziwiszów)","PL",4.5,"Dziwiszów"),("Ochodzita (Koniaków)","PL",4.3,"Koniaków"),
 ("Szymoszkowa (Zakopane)","PL",4,"Szymoszkowa, Zakopane"),("Harenda (Zakopane)","PL",4,"Harenda, Zakopane"),("Nartraj (Chrzanów)","PL",4,"Chrzanów Nartraj"),
 ("Małe Ciche","PL",3.8,"Małe Ciche"),("Palenica (Szczawnica)","PL",3.7,"Palenica, Szczawnica"),("Nowa Osada (Wisła)","PL",3.6,"Nowa Osada, Wisła"),
 ("Kiczera (Rymanów)","PL",3.5,"Puławy Górne"),("Gromadzyń (Ustrzyki Dolne)","PL",3.4,"Gromadzyń"),("Jugów (Rymarz)","PL",3.3,"Jugów"),
 ("Jastrzębica (Przyłęków)","PL",3.1,"Jastrzębica, Przyłęków"),
 ("Klínovec","CZ",31.5,"Klínovec"),("Lipno","CZ",13.5,"Lipno nad Vltavou"),("Nahoru Resort Rokytnice","CZ",11.9,"Rokytnice nad Jizerou"),
 ("Herlíkovice-Bubákov","CZ",11.9,"Herlíkovice"),("Kouty nad Desnou","CZ",11.5,"Kouty nad Desnou"),("Plešivec (Abertamy)","CZ",11.3,"Plešivec, Abertamy"),
 ("Ještěd (Liberec)","CZ",10.6,"Ještěd"),("Praděd/Myšák (Ski Karlov)","CZ",10.4,"Karlov pod Pradědem"),("Dolní Morava","CZ",10.4,"Dolní Morava"),
 ("Paseky nad Jizerou","CZ",10.3,"Paseky nad Jizerou"),("Buková hora (Čenkovice)","CZ",8.5,"Buková hora, Čenkovice"),("Černý Důl","CZ",8.5,"Černý Důl"),
 ("Ramzová (Šerák)","CZ",8.4,"Ramzová"),("Tanvaldský Špičák","CZ",8.2,"Tanvaldský Špičák"),("Špičák (Železná Ruda)","CZ",8,"Špičák, Železná Ruda"),
 ("Čertova hora (Harrachov)","CZ",7.7,"Harrachov Čertova hora"),("Bouřňák","CZ",7,"Bouřňák"),("Malá Úpa","CZ",6.8,"Malá Úpa"),
 ("Kněžický vrch (Vrchlabí)","CZ",6.6,"Kněžický vrch"),("Kohútka","CZ",6.5,"Kohútka"),("Telnice","CZ",6.4,"Telnice"),
 ("Kraličák (Hynčice pod Sušinou)","CZ",6.1,"Hynčice pod Sušinou"),("Vranča","CZ",5.9,"Vranča"),("Bílá (Beskydy)","CZ",5.6,"Bílá, Beskydy"),
 ("Vrátna","SK",14.6,"Vrátna dolina"),("Kubínska hoľa","SK",13,"Kubínska hoľa"),("Tatranská Lomnica","SK",11.8,"Tatranská Lomnica"),
 ("Donovaly","SK",11,"Donovaly"),("Bachledova Dolina","SK",11,"Bachledova dolina"),("Šachtičky","SK",10.2,"Šachtičky"),
 ("Malinô Brdo (Ružomberok)","SK",9.6,"Malinô Brdo"),("Orava Snow (Oravská Lesná)","SK",9.5,"Oravská Lesná"),("Lysá","SK",9,"Lysá pod Makytou"),
 ("Štrbské Pleso","SK",8.3,"Štrbské Pleso"),("Martinské Hole","SK",7.9,"Martinské hole"),("Meander Skipark (Oravice)","SK",7.5,"Oravice"),
 ("Skipark Racibor (Oravský Podzámok)","SK",7,"Oravský Podzámok"),("Telgárt","SK",6.9,"Telgárt"),("Janovky (Zuberec)","SK",6.3,"Zuberec"),
 ("Makov","SK",6.1,"Makov"),("Jasenská Dolina","SK",6,"Jasenská dolina"),("Fačkovské sedlo","SK",5.8,"Fačkovské sedlo"),
 ("Roháče (Spálená)","SK",5.7,"Spálená Roháče"),("Valčianska Dolina (Valča)","SK",5.6,"Valčianska dolina"),("Čertov","SK",5.3,"Čertov"),
]
def get(url, t=20):
    r = urllib.request.Request(url, headers={"User-Agent": UA})
    return json.load(urllib.request.urlopen(r, timeout=t))
def geocode():
    res = []
    for n, c, km, q in L:
        e = {"n": n, "c": c, "k": km, "q": q}
        try:
            j = get("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&extratags=1&accept-language=en&countrycodes=%s&q=%s" % (c.lower(), urllib.parse.quote(q)))
        except Exception as ex:
            j = []; e["blad"] = str(ex)
        if j:
            p = j[0]; a = p.get("address", {}); x = p.get("extratags") or {}
            e.update(lat=round(float(p["lat"]), 4), lon=round(float(p["lon"]), 4), r=a.get("state") or a.get("region") or "",
                     l=a.get("village") or a.get("town") or a.get("city") or a.get("municipality") or "",
                     w=x.get("website") or x.get("contact:website") or "", trafienie=p.get("display_name", "")[:110])
        else:
            e["skip"] = True
        res.append(e); print(("OK  " if "lat" in e else "BRAK"), n, "|", e.get("trafienie", e.get("blad", "")))
        time.sleep(1.2)   # limit publicznego Nominatim: 1 zapytanie/s
    ok = [e for e in res if "lat" in e]
    for i in range(0, len(ok), 50):
        ch = ok[i:i + 50]
        try:
            h = get("https://api.open-meteo.com/v1/elevation?latitude=%s&longitude=%s" % (",".join(str(e["lat"]) for e in ch), ",".join(str(e["lon"]) for e in ch)))["elevation"]
            for e, v in zip(ch, h): e["e"] = round(v)
        except Exception as ex: print("wysokość:", ex)
    json.dump(res, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("zapisano", OUT, "– przejrzyj pole „trafienie”, błędne oznacz \"skip\": true, potem: osrodki_sync.py import")
def imp():
    from data import load, save
    D = load(); have = {(r["n"], r["c"]) for r in D["resorts"]}; add = 0
    for e in json.load(open(OUT, encoding="utf-8")):
        if e.get("skip") or "lat" not in e or (e["n"], e["c"]) in have: continue
        r = {"id": hashlib.sha1((e["n"] + "|" + e["c"]).encode()).hexdigest(), "n": e["n"], "full": e["n"], "c": e["c"], "r": e.get("r", ""), "l": e.get("l", ""),
             "k": e["k"], "g": [], "x": e["lon"], "y": e["lat"], "e": e.get("e") or 0}
        if e.get("w"): r["w"] = e["w"]
        D["resorts"].append(r); add += 1
    save(D); print("dodano", add)
def plain(t):
    t = unicodedata.normalize("NFKD", t.lower().replace("ł", "l").replace("ß", "ss"))
    return "".join(c for c in t if not unicodedata.combining(c))
def foreign(n, body):
    """Czy strona wygląda na stronę tego ośrodka: nazwa i słowo narciarskie w treści (heurystyka do ręcznego przejrzenia)."""
    t = plain(body.decode("utf-8", "ignore"))
    words = [w for w in re.findall(r"\w{4,}", plain(n)) if w not in ("ski", "arena", "resort", "osrodek", "narciarski", "kompleks")]
    if words and not any(w in t for w in words): return "sprawdź ręcznie: brak nazwy ośrodka na stronie"
    if not re.search(r"ski|narci|lyz|lyzo|snow|piste|sjezd|zjazd|schi|neige|esqui|スキー", t): return "sprawdź ręcznie: nic o nartach na stronie"
def chk(item):
    n, u = item
    try:
        rq = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/124 Safari/537.36"})
        r = urllib.request.urlopen(rq, timeout=15); f = r.geturl(); a, b = urllib.parse.urlparse(u), urllib.parse.urlparse(f)
        if a.netloc.replace("www.", "") != b.netloc.replace("www.", ""): return n, u, "inna domena: " + f
        if a.path.strip("/") and not b.path.strip("/"): return n, u, "przekierowanie na stronę główną: " + f
        return n, u, foreign(n, r.read(300000))
    except Exception as ex:
        return n, u, str(ex)[:80]
def links():
    from data import load, places
    P = [(p["n"], p["w"]) for p in places(load()).values() if p.get("w")]
    with ThreadPoolExecutor(8) as ex: R = list(ex.map(chk, P))
    bad = [r for r in R if r[2]]
    with open(os.path.join(os.path.dirname(__file__), "linki_raport.md"), "w", encoding="utf-8") as f:
        f.write("# Linki ośrodków: %d sprawdzonych, %d do poprawy\n\n" % (len(R), len(bad)))
        for n, u, w in bad: f.write("- %s: %s (%s)\n" % (n, u, w))
    print(len(R), "sprawdzonych,", len(bad), "do poprawy -> tools/linki_raport.md")

import math, difflib
def km(a, b, c, d):
    p = math.pi / 180
    return 12742 * math.asin(math.sqrt(math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2))
def sim(a, b):
    return difflib.SequenceMatcher(None, a.lower(), b.lower()).ratio()
def find_link(r):
    y, x = r["y"], r["x"]
    try:
        j = get("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&extratags=1&bounded=1&viewbox=%s,%s,%s,%s&q=%s" % (x - .06, y + .05, x + .06, y - .05, urllib.parse.quote(r["n"])))
        for p in j:
            w = (p.get("extratags") or {}).get("website") or (p.get("extratags") or {}).get("contact:website")
            if w and sim(p.get("name", ""), r["n"]) >= .5 and km(y, x, float(p["lat"]), float(p["lon"])) < 8:
                return w, "OSM: " + p.get("name", "")
    except Exception: pass
    time.sleep(1.1)
    try:
        s = get("https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&limit=3&language=en&search=" + urllib.parse.quote(r["n"]))["search"]
        for it in s:
            e = get("https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=" + it["id"])["entities"][it["id"]]["claims"]
            if "P856" in e and "P625" in e:
                v = e["P625"][0]["mainsnak"]["datavalue"]["value"]
                if km(y, x, v["latitude"], v["longitude"]) < 10:
                    return e["P856"][0]["mainsnak"]["datavalue"]["value"], "Wikidata: " + it["id"]
    except Exception: pass
    return "", ""
LN = os.path.join(os.path.dirname(__file__), "linki_nowe.json")
def fill():
    from data import load
    res = []
    for r in load()["resorts"]:
        if r.get("w") or r.get("y") is None: continue
        w, src = find_link(r)
        res.append({"id": r["id"], "n": r["n"], "w": w, "zrodlo": src}); print("OK  " if w else "brak", r["n"], w)
        if len(res) % 40 == 0: json.dump(res, open(LN, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        time.sleep(1.1)
    json.dump(res, open(LN, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("zapisano", LN, "– znalezione:", sum(1 for e in res if e["w"]), "z", len(res))
def importlinks():
    from data import load, save
    D = load(); m = {e["id"]: e["w"] for e in json.load(open(LN, encoding="utf-8")) if e["w"].startswith("http") and not e.get("skip")}; n = 0
    for r in D["resorts"]:
        if not r.get("w") and r["id"] in m: r["w"] = m[r["id"]]; n += 1
    save(D); print("dodano linków:", n)
{"geocode": geocode, "import": imp, "links": links, "fill": fill, "importlinks": importlinks}.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: print(__doc__))()
