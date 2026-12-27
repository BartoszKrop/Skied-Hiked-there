# Obrazy linków (WhatsApp, Messenger…) z prawdziwymi górami: góra strony miejsca (src/miejsca/gora.js) z nazwą → podglady/<adres>.jpg
# Lista: tools/podglady3d.json (zapisuje build), gotowe: podglady/3d.json. Robi tylko brakujące; miejsce bez terenu zostaje przy rysowanej okładce.
# Wymaga internetu (kafelki terenu), więc działa w GitHub Actions (podglady3d.yml): python3 tools/podglady3d.py [minuty] [początek adresu]
import functools, http.server, json, multiprocessing as mp, os, socketserver, sys, threading, time
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IX = R + "/podglady/3d.json"
CSS = """.cov{position:fixed!important;inset:0;width:800px!important;height:420px!important;margin:0!important;border-radius:0!important;z-index:9999}.cov .top,.mbt,#map{display:none!important}
.cov.on::after{height:300px!important;background:linear-gradient(rgba(10,22,46,.86) 22%,rgba(10,22,46,.5) 58%,transparent)!important}
#og{position:absolute;z-index:3;left:36px;right:36px;top:26px;color:#fff;font:800 92px/.95 "Barlow Condensed",sans-serif;text-wrap:balance;overflow-wrap:anywhere;text-shadow:0 2px 14px rgba(8,18,38,.45)}
#ogm{position:absolute;z-index:3;left:36px;bottom:20px;padding:6px 13px;border-radius:9px;background:rgba(14,27,46,.86);color:#fff;font:800 27px/1.2 "Barlow Condensed",sans-serif}
#ogs{position:absolute;z-index:3;right:12px;bottom:8px;color:#fff;font:600 12px Barlow,sans-serif;text-shadow:0 0 4px #000}"""
INIT = "window.__OG=1;document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=%s;document.head.append(s);const c=document.querySelector('.cov');if(!c)return;const a=(i,t)=>{const e=document.createElement('div');e.id=i;e.textContent=t;c.append(e);return e};const e=a('og',document.querySelector('h1').textContent);a('ogm','Mountained');a('ogs','© OpenStreetMap, Mapzen/AWS');document.fonts.load('800 90px \"Barlow Condensed\"','Ażłó').then(()=>{let z=92;while(e.offsetHeight>180&&(z-=6)>34)e.style.fontSize=z+'px'})})" % json.dumps(CSS)


def one(a):
    jobs, port, end, q = a
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        cx = b.new_context(viewport={"width": 800, "height": 420}, reduced_motion="reduce", service_workers="block")
        cx.add_init_script(INIT)
        if ROUTE: cx.route("**/*", ROUTE)
        for s, n in jobs:
            if time.time() > end: break
            pg = cx.new_page()
            try:
                pg.goto(f"http://127.0.0.1:{port}/miejsca/{s}/", wait_until="load", timeout=60000)
                pg.wait_for_selector(".cov.on", timeout=60000); pg.wait_for_timeout(1300)
                f = f"{R}/podglady/{s}.jpg"; os.makedirs(os.path.dirname(f), exist_ok=True)
                pg.screenshot(path=f, type="jpeg", quality=76); q.put((s, n))
            except Exception as e: print("pominięte", s, str(e)[:80].replace("\n", " "), flush=True)
            pg.close()
        b.close()


ROUTE = None
if __name__ == "__main__":
    mins, pre = float(sys.argv[1]) if len(sys.argv) > 1 else 300, sys.argv[2] if len(sys.argv) > 2 else ""
    want = json.load(open(R + "/tools/podglady3d.json", encoding="utf-8"))
    have = json.load(open(IX, encoding="utf-8")) if os.path.exists(IX) else {}
    have = {s: n for s, n in have.items() if s in want}
    todo = [(s, n) for s, n in want.items() if s.startswith(pre) and have.get(s) != n]
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    socketserver.ThreadingTCPServer.daemon_threads = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    k = max(1, min(4, os.cpu_count() or 2)); q = mp.Queue(); end = time.time() + mins * 60
    ps = [mp.Process(target=one, args=((todo[i::k], srv.server_address[1], end, q),)) for i in range(k)]
    [p.start() for p in ps]; n = 0
    while any(p.is_alive() for p in ps) or not q.empty():
        try: s, nm = q.get(timeout=2)
        except Exception: continue
        have[s] = nm; n += 1
        if n % 50 == 0: print(n, "z", len(todo), flush=True)
    json.dump(have, open(IX, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    print("zrobione:", n, "z", len(todo))
