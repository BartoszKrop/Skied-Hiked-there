# Obrazy linków stron miejsc: okładka z nazwą → podglady/<adres>.jpg (robi tylko brakujące i zmienione).
# Kolejność: build (zapisuje tools/podglady.json) → python3 tools/podglady.py → tools/ship.sh
import json, os, re
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/"
want = json.load(open(R + "tools/podglady.json", encoding="utf-8"))
ix = R + "podglady/index.json"
have = json.load(open(ix, encoding="utf-8")) if os.path.exists(ix) else {}
JASNE = json.loads(re.search(r"OKL_JASNE = (\[.*?\])", open(R + "src/js/16c-trips-tools.js", encoding="utf-8").read())[1])
F = "".join(f"@font-face{{font-family:B;font-weight:800;src:url(file://{R}fonts/barlow-condensed-{s}-800-normal.woff2);unicode-range:{u}}}" for s, u in [("latin", "U+0000-00FF"), ("latin-ext", "U+0100-02BA,U+1E00-1EFF")])
H = f"""<style>{F}body{{margin:0;width:800px;height:420px;overflow:hidden;position:relative;color:#fff;font:800 88px/.95 B,sans-serif;text-transform:uppercase}}body.j{{color:#2a1408}}
img{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 70%}}#n,#m{{position:absolute;left:36px}}#n{{top:30px;right:36px;overflow-wrap:break-word;text-wrap:balance}}#m{{bottom:20px;font-size:28px;color:#fff;background:#0e1b2ecc;border-radius:8px;padding:7px 12px}}
body:not(.j) i{{position:absolute;inset:0;background:linear-gradient(#0a1c3a99,#0a1c3a00 62%)}}</style><img><i></i><div id="n"></div><div id="m">Mountained</div>"""
JS = """async ([k, n, j]) => { const i = document.querySelector('img'), e = document.getElementById('n'); document.body.className = j ? 'j' : '';
const u = '%sokladki/' + k + '.svg'; if (i.src !== u) { i.src = u; await i.decode(); } e.textContent = n; let s = 88; do e.style.fontSize = s + 'px'; while ((e.offsetHeight > 180 || e.scrollWidth > 728) && (s -= 6) > 34); }""" % ("file://" + R)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 800, "height": 420})
    tmp = R + "tools/.podglad.html"; open(tmp, "w", encoding="utf-8").write("<!DOCTYPE html><meta charset=utf-8>" + H); pg.goto("file://" + tmp); pg.evaluate("document.fonts.load('800 88px B', 'Aż')")
    shot = lambda f: (os.makedirs(os.path.dirname(f), exist_ok=True), pg.screenshot(path=f, type="jpeg", quality=72))
    for k in sorted(os.listdir(R + "okladki")):
        k = k[:-4]
        if not os.path.exists(R + f"podglady/{k}.jpg"): pg.evaluate(JS, [k, "", k in JASNE]); shot(R + f"podglady/{k}.jpg")
    todo = [s for s in want if have.get(s) != want[s] or not os.path.exists(R + f"podglady/{s}.jpg")]
    for s in todo:
        k, n = want[s].split("|", 1); pg.evaluate(JS, [k, n, k in JASNE]); shot(R + f"podglady/{s}.jpg")
    b.close(); os.remove(tmp)
for s in set(have) - set(want):
    if os.path.exists(R + f"podglady/{s}.jpg"): os.remove(R + f"podglady/{s}.jpg")
json.dump(want, open(ix, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
print("zrobione:", len(todo))
