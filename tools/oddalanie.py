# Oddalanie po mocnym przybliżeniu: ile klatek ma dziury (brak kafelków terenu lub podkładu) i jak długie są klatki. Uruchom: python3 tools/oddalanie.py [OPOZN=300] [KATALOG na klatki]
import asyncio, sys, os, io, json, time, threading, functools, http.server, socketserver
from playwright.async_api import async_playwright
from PIL import Image
D = int(sys.argv[1]) / 1000 if len(sys.argv) > 1 else 0.3; OUT = sys.argv[2] if len(sys.argv) > 2 else None
ROOT = os.environ.get("ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.ThreadingTCPServer.daemon_threads = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
im = Image.new("RGB", (256, 256)); im.putdata([(128 + (1500 + abs(128 - y) * 2 + abs(128 - x) * 2) // 256, (1500 + abs(128 - y) * 2 + abs(128 - x) * 2) % 256, 0) for y in range(256) for x in range(256)]); b = io.BytesIO(); im.save(b, "PNG"); DEM = b.getvalue()
H = {"access-control-allow-origin": "*"}
ST = json.dumps({"version": 8, "sources": {"openmaptiles": {"type": "vector", "url": "https://tiles.openfreemap.org/planet"}}, "glyphs": "https://x.invalid/{fontstack}/{range}.pbf", "layers": [{"id": "background", "type": "background", "paint": {"background-color": "#e9e4d6"}}, {"id": "water", "type": "fill", "source": "openmaptiles", "source-layer": "water", "paint": {"fill-color": "#9cf"}}]})
JS = """async cel => { const S = [], t0 = performance.now(); let l = t0; ML.easeTo({zoom: cel, duration: 1100});
 while (performance.now() - t0 < 5000) { await new Promise(ok => { const t = setTimeout(ok, 120); ML.once('render', () => (clearTimeout(t), ok())); }); const n = performance.now(), D = {};
  for (const s of ['omt', 'dem', 'dem3']) { const q = ML.style.tileManagers[s]; if (!q || !ML.getSource(s)) continue;
    const I = q.getVisibleCoordinates ? q.getVisibleCoordinates() : [], w = q._source.tileSize || 512;
    /* ułamek siatki punktów ekranu przykryty narysowanymi kafelkami */
    let ok = 0, all = 0; for (let x = 20; x < 390; x += 50) for (let y = 300; y < 800; y += 60) { const c = ML.unproject([x, y]), m = maplibregl.MercatorCoordinate.fromLngLat(c); all++;
      if (I.some(t => { const k = 2 ** t.canonical.z; return Math.floor(m.x * k) === t.canonical.x && Math.floor(m.y * k) === t.canonical.y; })) ok++; }
    D[s] = Math.round(100 * ok / all); }
  S.push([Math.round(n - t0), Math.round(n - l), D, +ML.getZoom().toFixed(1)]); l = n; }
 const o = {klatek: S.length, najdluzsza: Math.max(...S.map(s => s[1]))};
 for (const s of ['omt', 'dem', 'dem3']) { const B = S.filter(q => q[2][s] !== undefined && q[2][s] < 97); o[s] = {dziury_ms: B.reduce((a, q) => a + q[1], 0), najmniej: Math.min(100, ...B.map(q => q[2][s]))}; }
 o.zacięcia = S.filter(q => q[1] > 250).map(q => q.slice(0, 2).concat(q[3])); return o; }"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); errs = []
        cx = await br.new_context(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True, service_workers="block"); pg = await cx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        got = {}
        async def h(r):
            u = r.request.url
            if "127.0.0.1" in u: return await r.continue_()
            try:
                if "/styles/" in u: return await r.fulfill(body=ST, content_type="application/json", headers=H)
                if u.split("?")[0].endswith("/planet"): return await r.fulfill(body=json.dumps({"tilejson": "3.0.0", "tiles": ["https://tiles.openfreemap.org/planet/v/{z}/{x}/{y}.pbf"], "minzoom": 0, "maxzoom": 14}), content_type="application/json", headers=H)
                if ("elevation-tiles" in u or "mapterhorn" in u) or u.endswith(".pbf") and "/planet/" in u:
                    got.setdefault(u, time.time() + D); await asyncio.sleep(max(0, got[u] - time.time()))
                    return await r.fulfill(body=DEM if u.endswith(("png","webp")) else b"", content_type="image/png" if u.endswith(("png","webp")) else "application/x-protobuf", headers=H)
                await r.abort()
            except Exception: pass
        await pg.route("**/*", h)
        await pg.add_init_script("localStorage.setItem('skibeen.lang','pl');localStorage.setItem('skibeen.tour','1');localStorage.setItem('skibeen.picked','1');localStorage.setItem('sht_dayoff','1')")
        await pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/"); await pg.wait_for_timeout(7000)
        await pg.evaluate("document.documentElement.classList.remove('spl');document.querySelectorAll('#splash,#wpick').forEach(e=>e.remove());setMode('s')"); await pg.wait_for_timeout(2500)
        for mode in "ws":
            a = await pg.evaluate("m=>{const r=(m==='w'?WINTER:SUMMER).R.find(r=>m==='w'?/Zermatt/.test(r.n):r.id==='h-zakopane');return [r.id,r.x,r.y]}", mode)
            await pg.evaluate("m=>{closeSheet();m3m.on&&m3mOff();setMode(m)}", mode); await pg.wait_for_timeout(3000)
            await pg.evaluate("([i,x,y])=>{ML.jumpTo({center:[x,y],zoom:10.5})}", a); await pg.wait_for_timeout(6000)
            await pg.evaluate("ML.easeTo({zoom:14.6,duration:900})"); await pg.wait_for_timeout(5000)
            for k in range(3):
                await pg.evaluate("ML.panBy([300,-420],{duration:500})"); await pg.wait_for_timeout(2500)
            for cel in (11, 8.2):
                print(mode, "stan:", await pg.evaluate("[m3m.on,+ML.getZoom().toFixed(1),ML.getPitch()|0]"), "→", cel)
                t = asyncio.create_task(pg.evaluate(JS, cel)); n = 0
                while OUT and not t.done(): await pg.screenshot(path=f"{OUT}/{mode}{cel}-{n:02}.png"); n += 1; await asyncio.sleep(0.1)
                print(await t); await pg.wait_for_timeout(2500)
        print("błędy:", errs); await br.close()
asyncio.run(main())
