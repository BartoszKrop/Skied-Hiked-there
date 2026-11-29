# Szablon testu Playwright: python3 tools/smoke.py "JS do wykonania na stronie" [tryb w|s]
# Przykład: python3 tools/smoke.py "openSheet(R[0].id); document.querySelector('#sheet').innerText.slice(0,200)"
import sys, subprocess
from playwright.sync_api import sync_playwright
subprocess.run('pgrep -f "http.server 8123" >/dev/null || (setsid nohup python3 -m http.server 8123 >/dev/null 2>&1 &)', shell=True); import time; time.sleep(1)
js = sys.argv[1] if len(sys.argv) > 1 else "document.title"
mode = sys.argv[2] if len(sys.argv) > 2 else "w"
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8123/'); pg.wait_for_timeout(6500)   # splash 4 s
    pg.evaluate("document.getElementById('wpick')&&document.getElementById('wpick').remove()")
    if mode == "s": pg.evaluate("setMode('s')"); pg.wait_for_timeout(500)
    print(pg.evaluate(js)); print("błędy:", errs); b.close()
