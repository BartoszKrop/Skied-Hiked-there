# Test „Jestem na trasie” bez gór i bez sieci (płaski sztuczny teren, prawdziwe szlaki z repo): python3 tools/test_nawigacja.py   (najpierw npm run build)
# 1. prawdziwa droga kliknięć i navigator.geolocation: start z wolnym GPS, marsz, słaby sygnał, zejście, pytanie przy punkcie, meta
# 2. naRead na wielu trasach z błędem 5 i 20 m: o ile metrów myli się miejsce na linii
import sys, threading, functools, http.server, socketserver, io, json, random, os
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.ThreadingTCPServer.daemon_threads = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
b = io.BytesIO(); Image.new("RGB", (256, 256), (134, 0, 0)).save(b, "PNG"); DEM = b.getvalue()
ST = json.dumps({"version": 8, "sources": {"openmaptiles": {"type": "vector", "tiles": ["https://x.invalid/{z}/{x}/{y}.pbf"], "maxzoom": 14}}, "layers": [{"id": "background", "type": "background", "paint": {"background-color": "#eee"}}]})
CORS = {"access-control-allow-origin": "*"}
def net(r):
    u = r.request.url
    if "127.0.0.1" in u: return r.continue_()
    if ("elevation-tiles" in u or "mapterhorn" in u): return r.fulfill(body=DEM, content_type="image/png", headers=CORS)
    if "styles/liberty" in u: return r.fulfill(body=ST, content_type="application/json", headers=CORS)
    r.abort()

# pierwszy odczyt nie przychodzi na czas, a przeglądarka nie mówi o zgodzie (zimny start GPS, Safari)
SLOW = """
navigator.permissions.query = () => Promise.reject();
navigator.geolocation.getCurrentPosition = (ok, no) => setTimeout(() => no && no({ code: 3 }), 300);
"""
bad = []
def check(name, ok, info=""):
    print(("OK   " if ok else "BŁĄD ") + name, info)
    if not ok: bad.append(name)

with sync_playwright() as p:
    br = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"])
    cx = br.new_context(viewport={"width": 390, "height": 800}, service_workers="block", permissions=["geolocation"], geolocation={"latitude": 0, "longitude": 0, "accuracy": 10})
    pg = cx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.route("**/*", net)
    pg.add_init_script("localStorage.setItem('skibeen.lang','pl');localStorage.setItem('skibeen.tour','1');localStorage.setItem('skibeen.picked','1')")
    pg.add_init_script(SLOW)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/"); pg.wait_for_timeout(6000)
    pg.evaluate("document.documentElement.classList.remove('spl');document.querySelectorAll('#splash,#wpick').forEach(e=>e.remove())")
    pg.evaluate("setMode('s')"); pg.wait_for_timeout(500)

    # trasa z samych sąsiednich punktów huba, z pełną linią po szlakach
    path = pg.evaluate("""async () => {
      const r = byIdS['h-zakopane'], p = ['@Kuźnice', rtPool(r).find(x => x.n.startsWith('Hala Gąsienicowa') || x.n.startsWith('Schronisko Murowaniec'))?.k
        || rtPool(r).find(x => x.n.startsWith('Czarny Staw Gąsienicowy')).k];
      window.W = await wkPlan(r, p);
      rtView(r, '', { draft: { p, name: 'Test' }, map: true });
      return W && { len: W.len, p, V: Array.from({ length: Math.ceil(W.len / 40) + 1 }, (_, i) => W.at(Math.min(W.len, i * 40)).ll) };
    }""")
    check("trasa ma linię", bool(path))
    pg.wait_for_selector("#rtlive:not([hidden])", timeout=30000)
    pg.click("#rtlive"); pg.wait_for_timeout(1500)
    V = path["V"]; random.seed(1)
    def at(i, acc=10, side=0, noise=5):
        lon, lat = V[i]
        a, c = V[max(0, i - 1)], V[min(len(V) - 1, i + 1)]
        dx, dy = (c[0] - a[0]) * 72000, (c[1] - a[1]) * 110540
        n = (dx * dx + dy * dy) ** .5 or 1
        lon += side * dy / n / 72000; lat -= side * dx / n / 110540
        cx.set_geolocation({"longitude": lon + random.gauss(0, noise) / 72000, "latitude": lat + random.gauss(0, noise) / 110540, "accuracy": acc})
        pg.wait_for_timeout(120)
    na = lambda: pg.evaluate("({ st: NA.st, m: NA.m, ask: NA.ask && NA.ask.L, hint: (document.querySelector('.wkt') || {}).textContent })")

    at(0); at(1); s = na()
    check("po wolnym starcie GPS pozycja dochodzi", s["st"] == "go", s)
    if s["st"] == "go":
        half = len(V) // 2
        for i in range(2, half): at(i)
        s = na(); check("marsz: miejsce na trasie", abs(s["m"] - (half - 1) * 40) < 80, s)
        at(half, acc=90); s = na(); check("słaby GPS nie przesuwa", s["st"] == "bad", s)
        for _ in range(4): at(half, side=200)
        s = na(); check("zejście z trasy", s["st"] == "off", s)
        for i in range(half, len(V)): at(i)
        s = na(); check("meta", s["st"] == "end", s)
        pg.wait_for_timeout(6200); at(len(V) - 1, noise=1); s = na()
        check("pytanie „Byłem?” przy mecie", bool(s["ask"]), s)
        saved = pg.evaluate("localStorage.getItem('skibeen.wt')")
        check("wyjście zapamiętane na powrót", bool(saved))
        pg.evaluate("setMode('w')"); pg.reload(); pg.wait_for_timeout(9000)
        check("po ponownym otwarciu (tryb zimowy) trasa wraca", pg.evaluate("NA.on"))

    # wiele tras: dokładność dopasowania
    res = pg.evaluate("""async () => {
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
        g = s => (rnd() + rnd() + rnd() - 1.5) * s * 2, out = [];
      naEnd(true);
      for (const r of Object.values(byIdS).filter(r => rtC(r))) {
        if (out.length >= 25) break;
        const h = r.hikes.find(isLink); if (!h) continue;
        const p = h.rt.filter(k => rtFind(r, k)); if (p.length < 2) continue;
        const w = await wkPlan(r, p); if (!w || w.len < 1500) continue;
        for (const noise of [5, 20]) {
          naBegin(w, { name: 't' }); NA.sim = { i: 0 }; NA.draw = null;
          let t = Date.now(), E = [];
          for (let m = 0; m <= w.len; m += 30) {
            const a = w.at(m).ll, kx = 111320 * Math.cos(a[1] * Math.PI / 180);
            t += 25000;
            naRead([a[0] + g(noise) / kx, a[1] + g(noise) / 110540], noise + 5, t);
            E.push(Math.abs(NA.m - m));
          }
          E.sort((a, b) => a - b);
          out.push({ r: r.id, noise, med: Math.round(E[E.length >> 1]), p95: Math.round(E[Math.floor(E.length * .95)]), end: NA.st });
          naEnd(true);
        }
      }
      return out;
    }""")
    for n in (5, 20):
        L = [x for x in res if x["noise"] == n]
        worst = sorted(L, key=lambda x: -x["p95"])[:3]
        print(f"błąd GPS {n} m: tras {len(L)}, mediana {sorted(x['med'] for x in L)[len(L)//2]} m, p95 < 100 m na {sum(x['p95'] < 100 for x in L)}, meta na {sum(x['end'] == 'end' for x in L)}; najgorsze {worst}")
    # 3. wyjazd: cel → „Trasa w aplikacji” → kreator (start przed celem) → zapis przy celu → „Jestem na trasie” z dzisiejszej karty
    pg.evaluate("localStorage.removeItem('skibeen.wt')"); pg.reload(); pg.wait_for_timeout(7000)
    pg.evaluate("document.documentElement.classList.remove('spl');document.querySelectorAll('#splash,#wpick').forEach(e=>e.remove())")
    pg.evaluate("""() => { setMode('s');
      const r = byIdS['h-zakopane'], h = r.hikes.find(h => !h.rt && !h.del && h.n.startsWith('Czarny Staw Gąsienicowy'));
      const d = isoDay(new Date());
      TRIPS.push({ id: 'test', name: 'Test', mode: 's', from: d, to: d, items: [{ p: r.id, n: h.n, day: 1, m: 's' }], costs: [] });
      tripOpen = 'test'; cmOpen.clear(); cmOpen.add(0); show('wyjazdy'); renderTrips(); }""")
    pg.wait_for_timeout(800)
    acl = lambda: pg.evaluate("[...document.querySelectorAll('#trips .pit .acl .aci')].map(e => e.textContent + ' ' + (e.href || ''))")
    L = acl(); check("w celu są obie opcje", any("Trasa w aplikacji" in x for x in L) and any("mapy.com" in x for x in L), L)
    pg.click('#trips .acl [data-tr="pick"]'); pg.wait_for_timeout(2500)
    if pg.is_visible('#acctov [data-a="new"]'): pg.click('#acctov [data-a="new"]'); pg.wait_for_timeout(2500)
    pg.fill("#rtq", "Kuźnice"); pg.click('#rtres [data-k="@Kuźnice"]'); pg.wait_for_timeout(500)
    check("start trafia przed cel", pg.evaluate("RTD.p[0] === '@Kuźnice' && RTD.p.length === 2"), pg.evaluate("RTD.p"))
    pg.click("#rtsave"); pg.wait_for_selector("#rtlive:not([hidden])", timeout=30000)
    pg.click("#rtcx"); pg.wait_for_timeout(800)
    saved = pg.evaluate("TRIPS.find(t => t.id === 'test').items[0].tr")
    check("trasa zapisana przy celu", bool(saved) and len(saved["p"]) == 2, saved)
    check("trasa trafia do ekipy (dane wspólne)", bool(pg.evaluate("shData(TRIPS.find(t => t.id === 'test')).items[0].tr")))
    pg.evaluate("cmOpen.clear(); cmOpen.add(0); renderTrips()")
    L = acl(); check("Mapy.com dostaje całą trasę", any("mapy.com" in x and "start=" in x for x in L), L)
    pg.click('#trips [data-st^="rtgo"]'); pg.wait_for_function("NA.on && !!NA.draw", timeout=30000)
    V = pg.evaluate("async () => { const w = NA.w; return [w.at(0).ll, w.at(40).ll, w.at(80).ll]; }")
    at(0); at(1); at(2); s = na(); check("„Jestem na trasie” z wyjazdu prowadzi", s["st"] == "go", s)
    # ktoś z ekipy bez tej trasy u siebie
    pg.evaluate("naEnd(true); closeAccount(); closeAccount(); ROUTES['h-zakopane'] = []; renderTrips()"); pg.wait_for_timeout(500)
    pg.click('#trips [data-st^="rtgo"]'); pg.wait_for_function("NA.on && !!NA.draw", timeout=30000)
    check("znajomy bez zapisanej trasy też prowadzi", pg.evaluate("NA.w.p.length === 2"))
    pg.evaluate("naEnd(true); closeAccount(); closeAccount()")
    pg.screenshot(path="/tmp/wyjazd.png")
    # 4. powrót z wyjazdu przyciskiem w rogu i „zawróć” tylko przy prawdziwym zawracaniu
    pg.evaluate("tripOpen='test'; show('wyjazdy'); renderTrips()"); pg.wait_for_timeout(800)
    pg.click("#tback"); pg.wait_for_timeout(600); check("„wstecz” w wyjeździe wraca do listy", pg.evaluate("tripOpen === null && !document.querySelector('#tback')"))
    q = pg.evaluate("""async () => { const w = await wkPlan(byIdS['h-zakopane'], ['@Kuźnice', 'Czarny Staw Gąsienicowy', '@Kuźnice']),
      B = w.T.filter(t => Math.abs(t.w) === 180); return { ile: B.length, na_punkcie: B.every(t => wkBack(w.at, t.d) && Math.abs(t.d - w.len / 2) < 60) }; }""")
    check("tam i z powrotem: jedno „Zawróć” w połowie", q["ile"] == 1 and q["na_punkcie"], q)
    check("brak błędów strony", not errs, errs[:3])
    br.close()
sys.exit(1 if bad else 0)
