from playwright.sync_api import sync_playwright
import base64
import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
b=lambda p:base64.b64encode(open(R+p,'rb').read()).decode()
F=''.join(f"@font-face{{font-family:{n};font-weight:{w};src:url(data:font/woff2;base64,{b('start/fonts/'+f+'-latin-'+w+'-normal.woff2')}) format('woff2')}}@font-face{{font-family:{n};font-weight:{w};src:url(data:font/woff2;base64,{b('start/fonts/'+f+'-latin-ext-'+w+'-normal.woff2')}) format('woff2');unicode-range:U+0100-024F}}" for n,f,w in [('D','big-shoulders-display','900'),('S','instrument-sans','400'),('S','instrument-sans','600')])
H=f"""<style>{F}body{{margin:0;width:1200px;height:630px;background:#08111f;color:#fff;font-family:S;position:relative;overflow:hidden;text-align:center}}
svg{{position:absolute;left:0;bottom:0}}.c{{position:relative;width:600px;margin:0 auto;padding-top:84px}}
.l{{display:flex;gap:14px;align-items:center;justify-content:center;font-weight:600;font-size:30px}}.l img{{width:52px;height:52px;border-radius:12px}}
h1{{font-family:D;font-weight:900;font-size:112px;line-height:.98;margin:38px 0 26px;text-transform:uppercase}}h1 span{{display:block;white-space:nowrap}}h1 .a{{color:#6cc8ff}}h1 .b{{color:#f6ab63}}
p{{font-size:27px;line-height:1.45;color:#b9c7dc;margin:0 auto;width:560px}}</style>
<svg width="1200" height="190" viewBox="0 0 1200 190"><path fill="#102440" d="M0 190V120l110-70 80 48 100-86 120 104 90-52 140 104 120-80 90 46 130-96 110 84 110-58v126z"/><path fill="#0c1a2e" d="M0 190v-34l140-52 130 56 150-48 190 62 170-58 160 50 150-62 110 42v44z"/></svg>
<div class="c"><div class="l"><img src="data:image/png;base64,{b('icon-192.png')}">Mountained</div><h1><span class="a">Gdzie już</span><span class="b">byłeś?</span></h1><p>Dziennik podróży, planowanie wyjazdów, rozliczenia kosztów i wiele innych!</p></div>"""
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page(viewport={'width':1200,'height':630});pg.set_content(H);pg.wait_for_timeout(800);pg.screenshot(path=R+'og.png');br.close()
