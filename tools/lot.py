# Główna mapa z MapLibre bez sieci (jak test3d.py): dolot, niska karta, rząd przycisków, układanie trasy, strona szlaku ze zdjęciami.
# python3 tools/lot.py KATALOG [szer]   (najpierw npm run build) – zapisuje zrzuty i wypisuje błędy
import sys, os, threading, functools, http.server, socketserver, io, json
from playwright.sync_api import sync_playwright
from PIL import Image
out = sys.argv[1]; W = int(sys.argv[2]) if len(sys.argv) > 2 else 390; os.makedirs(out, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.ThreadingTCPServer.daemon_threads = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
threading.Thread(target=srv.serve_forever, daemon=True).start()
def img(c, n=(256, 256)):
    b = io.BytesIO(); Image.new("RGB", n, c).save(b, "PNG"); return b.getvalue()
_d = Image.new("RGB", (256, 256)); _d.putdata([(128 + (1500 + 4 * (255 - y)) // 256, (1500 + 4 * (255 - y)) % 256, 0) for y in range(256) for x in range(256)]); _b = io.BytesIO(); _d.save(_b, "PNG"); DEM = _b.getvalue()  # stok: im dalej na północ, tym wyżej
H = {"access-control-allow-origin": "*"}
ST = json.dumps({"version": 8, "sources": {"openmaptiles": {"type": "vector", "tiles": ["https://x.invalid/{z}/{x}/{y}.pbf"], "maxzoom": 14}}, "glyphs": "https://x.invalid/{fontstack}/{range}.pbf", "layers": [{"id": "background", "type": "background", "paint": {"background-color": "#e9e4d6"}}]})
PH = [{"t": f"File:F{k}.jpg", "src": f"https://upload.wikimedia.org/f{k}.jpg", "big": f"https://upload.wikimedia.org/f{k}.jpg", "by": f"Autor {k}", "page": "https://commons.wikimedia.org/"} for k in range(1, 6)]
with sync_playwright() as p:
    br = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); errs = []
    pg = br.new_context(service_workers='block', viewport={"width": W, "height": 800}, has_touch=W < 800, is_mobile=W < 800).new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    def h(r):
        u = r.request.url
        if "127.0.0.1" in u: return r.continue_()
        if ("elevation-tiles" in u or "mapterhorn" in u): return r.fulfill(body=DEM, content_type="image/png", headers=H)
        if "styles/" in u: return r.fulfill(body=ST, content_type="application/json", headers=H)
        if "upload.wikimedia" in u: return r.fulfill(body=img([(90, 130, 170), (150, 120, 90), (90, 140, 90)][ord(u[-5]) % 3], (640, 420)), content_type="image/png", headers=H)
        r.abort()
    pg.route("**/*", h)
    pg.add_init_script("localStorage.setItem('skibeen.lang','pl');localStorage.setItem('skibeen.tour','1');localStorage.setItem('skibeen.picked','1');localStorage.setItem('sht_dayoff','1')")
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/"); pg.wait_for_timeout(6500)
    pg.evaluate("document.documentElement.classList.remove('spl');document.querySelectorAll('#splash,#wpick').forEach(e=>e.remove());trvPhotoList=async()=>({list:%s,full:true})" % json.dumps(PH))
    st = "JSON.stringify({z:+ML.getZoom().toFixed(1),c:ML.getCenter().toArray().map(v=>+v.toFixed(2)),low:LOW,cur:curId,hi:LOWH,t:show._t,tr:!!TR})"
    def step(n, js, ms=3500):
        pg.evaluate(js); pg.wait_for_timeout(ms); pg.screenshot(path=f"{out}/{n}.png"); print(n, pg.evaluate(st))
    step("01-mapa", "setMode('w')", 2500)
    w = pg.evaluate("R.find(r=>/Zermatt/.test(r.n)).id"); z = pg.evaluate("SUMMER.R.find(r=>/^Zakopane/.test(r.n)).id")
    ry = pg.evaluate("i=>SUMMER.R.find(r=>r.id===i).hikes.findIndex(h=>/^Rysy/.test(h.n))", z)
    step("02-osrodek", f"flyPlace({json.dumps(w)})")
    step("03-lato", "closeSheet();setMode('s')", 2500)
    step("04-lista", "show('lista')", 1200)
    step("05-hub", f"listGo({json.dumps(z)})")
    step("06-cel", f"flyPlace({json.dumps(z)},{ry})")
    step("07-strona", "LOW&&lowGrow()", 2500)
    step("08-zdjecie2", "{const s=document.querySelector('.trvphr');s&&s.scrollTo(s.clientWidth,0)}", 700)
    step("09-menu", "document.querySelector('#sheet .hkgear').click()", 700)
    step("10-uloz", "hideNickPop();document.querySelector('.pga .pri').click()", 3000)
    step("11-trasa", f"{{const r=byId[{json.dumps(z)}];trSet(['Morskie Oko'].map(n=>rtPool(r).find(x=>x.n.startsWith(n)).k).concat(TR.p))}}", 6000)
    step("12-trasa-lista", "document.querySelector('#trsh [data-a=l]').click()", 800)
    step("13-pozniej", "document.querySelector('#trsh .rtday [data-go=\"30\"]').click()", 300)
    step("14-koniec", "trEnd()", 800)
    step("15-wyjazd", "window._ct=curTrip;curTrip=()=>({id:'x',name:'Tatry',mode:'s'});updateFab()", 500)
    if pg.evaluate("$('fabx').offsetParent!==null||getComputedStyle($('fabx')).display!='none'"): step("16-wyjazd-menu", "$('fabx').click()", 500)
    pg.evaluate("fabClose();curTrip=window._ct;updateFab()")
    step("17-szukaj", "mapSearch()", 800)
    print("błędy:", errs); br.close()
sys.exit(1 if errs else 0)
