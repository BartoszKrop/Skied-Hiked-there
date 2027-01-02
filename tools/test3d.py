# Test map (okno 3D i MapLibre) bez sieci: sztuczny płaski teren, prawdziwe szlaki i punkty z repo.
# python3 tools/test3d.py ID_MIEJSCA [w|s] ["JS po otwarciu 3D"] [plik.png]   (najpierw npm run build)
# W JS: M3.map = mapa w oknie 3D, ML = duża mapa, M3.map.project([lon,lat]) = piksele; async dozwolone.
import sys, os, threading, functools, http.server, socketserver, io, json
from playwright.sync_api import sync_playwright
from PIL import Image
hub, mode, js, png = (sys.argv[1:] + [None] * 4)[:4]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
socketserver.ThreadingTCPServer.daemon_threads=True
srv=socketserver.ThreadingTCPServer(("127.0.0.1",0),functools.partial(Q,directory=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
threading.Thread(target=srv.serve_forever,daemon=True).start()
b=io.BytesIO();Image.new("RGB",(256,256),(134,0,0)).save(b,"PNG");DEM=b.getvalue()
ST=json.dumps({"version":8,"sources":{"openmaptiles":{"type":"vector","tiles":["https://x.invalid/{z}/{x}/{y}.pbf"],"maxzoom":14}},"glyphs":"https://x.invalid/{fontstack}/{range}.pbf","layers":[{"id":"background","type":"background","paint":{"background-color":"#eee"}}]})
with sync_playwright() as p:
    br=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"]);pg=br.new_page(viewport={'width':390,'height':800},service_workers='block');errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    def h(r):
        u=r.request.url
        if '127.0.0.1' in u: return r.continue_()
        if ("elevation-tiles" in u or "mapterhorn" in u): return r.fulfill(body=DEM,content_type="image/png",headers={"access-control-allow-origin":"*"})
        if 'styles/liberty' in u: return r.fulfill(body=ST,content_type="application/json",headers={"access-control-allow-origin":"*"})
        r.abort()
    pg.route("**/*",h)
    pg.add_init_script("localStorage.setItem('skibeen.lang','pl');localStorage.setItem('skibeen.tour','1');localStorage.setItem('skibeen.picked','1')")
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/');pg.wait_for_timeout(6500)
    pg.evaluate("document.documentElement.classList.remove('spl');document.querySelectorAll('#splash,#wpick').forEach(e=>e.remove())")
    pg.evaluate("m=>setMode(m)", mode or "s");pg.wait_for_timeout(500)
    pg.evaluate("i=>open3d(byId[i])", hub); pg.wait_for_timeout(9000)
    if js: print(pg.evaluate(js)); pg.wait_for_timeout(1500)
    if png: pg.screenshot(path=png)
    print("3D:", pg.evaluate("!!(M3&&M3.ready)"), "kart:", pg.evaluate("document.querySelectorAll('.m3kk').length"), "błędy:", errs); br.close()
if errs: sys.exit(1)
