# Szablon testu Playwright: python3 tools/smoke.py "JS do wykonania na stronie" [tryb w|s]
# Przykład: python3 tools/smoke.py "openSheet(R[0].id); document.querySelector('#sheet').innerText.slice(0,200)"
import sys, os, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.ThreadingTCPServer.allow_reuse_address = True; socketserver.ThreadingTCPServer.daemon_threads = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
threading.Thread(target=srv.serve_forever, daemon=True).start()
js = sys.argv[1] if len(sys.argv) > 1 else "document.title"
mode = sys.argv[2] if len(sys.argv) > 2 else "w"
with sync_playwright() as p:
    b = p.chromium.launch(args=["--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"]); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/'); pg.wait_for_timeout(5500)   # splash: do 4,5 s bez sieci
    pg.evaluate("document.documentElement.classList.remove('spl');document.querySelectorAll('#splash,#wpick').forEach(e=>e.remove())")
    pg.evaluate("m=>setMode(m)", mode); pg.wait_for_timeout(500)
    print(pg.evaluate(js)); print("błędy:", errs); b.close()
if errs: sys.exit(1)
