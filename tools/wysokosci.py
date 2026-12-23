#!/usr/bin/env python3
"""Wysokości punktów letnich z kafelków terenu (terrarium, te same co w mapie) → src/wysokosci.json: {idHuba: {nazwa: metry}}.
Uruchamia je Colab tools/wysokosci.ipynb. Bierze tylko punkty ze współrzędnymi (ll) i bez wysokości w nazwie; czego nie da się odczytać, tego w pliku nie ma (nic nie jest szacowane)."""
import io, json, math, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, "tools")
from data import load

Z = 14
URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{}/{}/{}.png"
OUT = "src/wysokosci.json"
W_NAZWIE = [re.compile(r"\((\d{3,4})\s?m\)"), re.compile(r"(?:^|\s)(\d{3,4})\s?m(?![a-zń²])")]  # jak hikeHgt w 05b-sceny.js


def z_nazwy(n):
    return next((int(m[1]) for w in W_NAZWIE if (m := w.search(n))), None)


def piksel(lon, lat, z=Z):
    """kafelek i położenie w nim (w pikselach)"""
    n = 256 * 2 ** z
    s = math.sin(math.radians(lat))
    x, y = (lon + 180) / 360 * n, (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return int(x // 256), int(y // 256), min(255, int(x % 256)), min(255, int(y % 256))


def metry(rgb):
    return rgb[0] * 256 + rgb[1] + rgb[2] / 256 - 32768


def pobierz(t):
    for proba in range(4):
        try:
            with urllib.request.urlopen(URL.format(Z, *t), timeout=30) as r:
                return t, r.read()
        except Exception as e:
            blad = e
    print("brak kafelka", t, blad)
    return t, None


def punkty():
    extra = json.load(open("tools/extra.json", encoding="utf-8")) if os.path.exists("tools/extra.json") else []
    pin = {str(e["id"])[4:]: e.get("ll") or {} for e in extra if str(e.get("id", "")).startswith("ovr:")}  # pinezki ustawione ręcznie w aplikacji
    for h in load()["hubs"]:
        for k in h["hikes"]:
            if k.get("del"):
                continue
            key = k.get("on") or k["n"]
            ll = pin.get(h["id"], {}).get(key) or k.get("ll")
            if ll and len(ll) == 2:
                yield h["id"], key, k["n"], ll


def main():
    from PIL import Image
    P = list(punkty())
    K = {}
    for p in P:
        x, y, i, j = piksel(*p[3])
        K.setdefault((x, y), []).append((p, i, j))
    print(f"punktów: {len(P)}, kafelków do pobrania: {len(K)}")
    out, spr, n = {}, [], 0
    with ThreadPoolExecutor(16) as ex:
        for a, (t, b) in enumerate(ex.map(pobierz, K), 1):
            if a % 200 == 0:
                print(a, "/", len(K))
            if not b:
                continue
            im = Image.open(io.BytesIO(b)).convert("RGB")
            for (hub, key, nazwa, _), i, j in K[t]:
                m = metry(im.getpixel((i, j)))
                zn = z_nazwy(nazwa)
                if zn:
                    spr.append((abs(m - zn), nazwa, round(m)))
                elif 0 < m < 8900:
                    out.setdefault(hub, {})[key] = round(m); n += 1
    if n < len(P) * 0.5:
        sys.exit(f"Za mało wyników ({n} z {len(P)}): nie zapisuję pliku. Uruchom ponownie za chwilę.")
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    spr.sort(reverse=True)
    print(f"zapisane wysokości: {n}")
    if spr:
        print(f"kontrola na {len(spr)} punktach z wysokością w nazwie: środkowa różnica {spr[len(spr) // 2][0]:.0f} m; największe:")
        for d, nazwa, m in spr[:10]:
            print(f"  {nazwa}: z terenu {m} m")


if __name__ == "__main__":
    main()
