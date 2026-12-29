# Test nagrywania „Idę” / „Jeżdżę” bez gór i bez sieci: python3 tools/test_nagrywanie.py   (najpierw npm run build)
# 1. liczenie zjazdów i tras na sztucznych dniach na prawdziwych trasach, 2. punkty i przerwy latem, 3. awarie: zabita aplikacja, brak IndexedDB, druga karta, brak zgody, pauza
import sys, threading, functools, http.server, socketserver, io, json, os
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.ThreadingTCPServer.daemon_threads = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_address[1]}/"
b = io.BytesIO(); Image.new("RGB", (256, 256), (134, 0, 0)).save(b, "PNG"); DEM = b.getvalue()
CORS = {"access-control-allow-origin": "*"}
OFF = {"on": False}
def net(r):
    u = r.request.url
    if "127.0.0.1" in u and not (OFF["on"] and ("/szlaki/" in u or "/pistes/" in u)): return r.continue_()
    if "elevation-tiles" in u and not OFF["on"]: return r.fulfill(body=DEM, content_type="image/png", headers=CORS)
    r.abort()
bad = []
def check(name, ok, info=""):
    print(("OK   " if ok else "BŁĄD ") + name, info, flush=True)
    if not ok: bad.append(name)
INIT = "try{localStorage.setItem('skibeen.lang','pl');localStorage.setItem('skibeen.tour','1');localStorage.setItem('skibeen.picked','1');localStorage.setItem('skibeen.nr1','1')}catch(e){}"
# karmienie prawdziwego nrRead linią w stałym tempie
FEED = """window.FEED = (L, dt = 20, from = 0) => L.forEach((c, i) => nrRead({ longitude: c[0], latitude: c[1], accuracy: 8, altitude: c[2] ?? null, altitudeAccuracy: 5 }, NR.m.t0 + (from + (i + 1) * dt) * 1000));
window.LINE = n => Array.from({ length: n }, (_, i) => [19.9813 + i * 0.0003, 49.2698]);"""

with sync_playwright() as p:
    br = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    errs = []
    def new(init="", **k):
        cx = br.new_context(viewport={"width": 390, "height": 800}, service_workers="block", **{"permissions": ["geolocation"], "geolocation": {"latitude": 49.2698, "longitude": 19.9813, "accuracy": 8}, **k})
        cx.add_init_script(INIT + init)
        return cx
    def page(cx, url=URL):
        pg = cx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.route("**/*", net); pg.goto(url); go(pg); return pg
    def go(pg):
        pg.wait_for_timeout(5500)
        pg.evaluate("document.documentElement.classList.remove('spl');document.querySelectorAll('#splash,#wpick').forEach(e=>e.remove())")
        pg.evaluate(FEED)

    cx = new(); pg = page(cx); pg.add_script_tag(path=os.path.join(ROOT, "tools/nagrywanie_sim.js"))
    # 1. zima
    ski = pg.evaluate("""async () => {
      const V = { dobry: { noise: 2 }, słaby: { noise: 5 }, rzadki: { noise: 3, every: 10 }, zablokowany: { noise: 2, gapAt: 2 } }, out = {},
        RR = WINTER.R.filter(r => /^(AT|IT|FR|CH|PL|CZ|SK)/.test(r.c) && r.k > 8).filter((r, i) => !(i % 12)).slice(0, 30);
      for (const [n, o] of Object.entries(V)) {
        const t = (out[n] = { było: 0, policzone: 0, brak: 0, nadmiar: 0 });
        for (const r of RR) {
          const { T } = await SIM.piste(r), L = SIM.loops(T);
          if (L.length < 2) continue;
          const a = L[Math.floor(SIM.rnd() * L.length)], pick = [a, a, a, ...[1, 2, 3].map(() => L[Math.floor(SIM.rnd() * L.length)])],
            { R, truth, n: k } = SIM.day(pick, { stop: true, ...o }), S = nrSki(R.S.P, nrGpsEle(R.S.P), T);
          t.było += k; t.policzone += S.D.length;
          Object.keys(truth).forEach(q => (t.brak += Math.max(0, truth[q] - ((S.runs.get(q) || {}).n || 0))));
          S.runs.forEach(z => (t.nadmiar += Math.max(0, z.n - (truth[z.k] || 0))));
        }
      }
      return out;
    }""")
    for n, t in ski.items(): check("zjazdy: " + n, t["było"] == t["policzone"] and t["brak"] <= (.1 if n == "zablokowany" else .01) * t["było"] and t["nadmiar"] < .1 * t["było"], t)
    # 1b. wyciąg spoza mapy, przerwa sama, dzień zapisany zjazd po zjeździe
    extra = pg.evaluate("""() => {
      const P = [], E = [], T = { runs: new Map([["x", 1]]), lifts: [] };
      let t = 0, lat = 49.6;
      const go = (n, dt, step, e0, de) => { for (let i = 1; i <= n; i++) (t += dt, lat += step, P.push([19, lat, t, e0 + de * i, 5]), E.push(e0 + de * i)); };
      P.push([19, lat, 0, 500, 5]); E.push(500);
      go(30, 10, 0.0002, 500, 5);            // pod górę 150 m bez linii wyciągu
      const top = P[P.length - 1];
      t += 420; P.push([top[0], top[1], t, top[3], 5]); E.push(top[3]); // 7 min postoju
      go(30, 4, -0.0004, 650, -5);           // zjazd
      const U = nrClimbs(P, E, []), B = nrBreaks(P, U, { brk: [] });
      const row = skdFromDay({ id: 1, t0: Date.now() }, { P, E, U, D: [{ a: 31, b: 61, t0: P[31][2], t1: P[61][2], m: 1300, vm: 40, drop: 150, runs: [] }] }, "x", "2026-12-29");
      wVisits.x = { stays: [{ y: "2026", m: "12" }] }; const before = skdSave(row); skdSave(row);
      const n = skdDay("x", "2026-12-29").runs.length; skdRestore("x", "2026-12-29", before);
      delete wVisits.x; return { wjazdy: U.length, przerwy: B.length, zjazdy: n, po: skdDay("x", "2026-12-29") ? 1 : 0 };
    }""")
    check("wyciąg spoza mapy, przerwa, zapis dnia", extra == {"wjazdy": 1, "przerwy": 1, "zjazdy": 1, "po": 0}, extra)
    # 1c. postój w środku zjazdu, wznowiona przerwa, import kilku plików i na nagrany dzień, usunięta wizyta, „Cofnij”
    more = pg.evaluate("""async () => {
      const r = WINTER.R.find(r => /Szczyrk/.test(r.n)), { T } = await SIM.piste(r), L = SIM.loops(T), o = {},
        P = SIM.day([L[0], L[0], L[1] || L[0], L[0]], { noise: 2 }).R.S.P, S0 = nrSki(P, nrGpsEle(P), T), d = S0.D[1], c = P[(d.a + d.b) >> 1], kx = 111320 * Math.cos(c[1] * Math.PI / 180), st = [];
      for (let t = 20; t <= 2400; t += 20) st.push([c[0] + SIM.g(12) / kx, c[1] + SIM.g(12) / 110540, c[2] + t, c[3], 8]);
      const at = P.indexOf(c), Q = [...P.slice(0, at + 1), ...st, ...P.slice(at + 1).map(q => ((q = q.slice()), (q[2] += 2420), q))], S = nrSki(Q, nrGpsEle(Q), T), x = S.D[1];
      o.postoj = S.D.length === S0.D.length && Math.abs(x.t1 - x.t0 - x.stop - (d.t1 - d.t0)) < 60 && nrBreaks(Q, S.U, {}).filter(b => b.b - b.a > 2000).length === 1;
      o.kolejka = nrBreaks(P, S0.U, {}).length === 0;
      nrOn({ id: 9, t0: Date.now() - 36e5, mode: "w", pz: true, brk: [[3000, 3000]], seen: 3000, hits: [], off: [], st: "rec" }, P.slice(0, 50), 0, []);
      o.przerwa = !!nrPauseWatch.t && !$("nrp").classList.contains("min"); nrOff(); localStorage.removeItem("skibeen.nr");
      const day = "2025-01-15", t0 = Date.parse(day + "T08:00:00Z"), D = await nrDay(P), id = nrResorts(P, D)[0].r.id, h = D.U[2].a,
        gpx = P => "<gpx>" + P.map(q => `<trkpt lat="${q[1]}" lon="${q[0]}"><ele>${q[3]}</ele><time>${new Date(t0 + q[2] * 1000).toISOString()}</time></trkpt>`).join("") + "</gpx>",
        go = async (F, job) => { HI.pts = new Map(); F.forEach((f, i) => hiGpxWorkout(gpx(f), i + ".gpx")); await hiRuns([{ on: true, id, visits: [{ dl: [{ t: day }] }] }], true, new Set(), job); };
      wVisits[id] = Object.assign(newEntry("v"), { s: "v", stays: [{ y: "2025", m: "01", d: 1 }] });
      const job = { back: [] }; await go([P.slice(0, h), P.slice(h), P], job); const n = skdDay(id, day);
      o.pliki = n.runs.length === D.D.length && n.recs.length === 1; hiRunsBack(job); o.cofnij = !skdDay(id, day);
      await go([P.slice(0, h), P.slice(h)]); o.czesci = skdDay(id, day).runs.length === D.D.length && skdDay(id, day).recs.length === 2;
      skdRestore(id, day, null); skdSave(skdFromDay({ id: 77, t0 }, D, id, day)); await go([P]); o.nagranie = skdDay(id, day).recs[0].i === 77 && skdDay(id, day).src === "nr";
      const v = wVisits[id]; delete wVisits[id]; o.wizyta = !skdList(id).length; wVisits[id] = v; o.wraca = skdList(id).length === 1;
      delete wVisits[id]; localStorage.removeItem("skibeen.skid"); return o;
    }""")
    check("dni na nartach: postoje, import, usuwanie", all(more.values()), more)
    # 1d. dzień na koncie: bez sieci czeka, wysyła się sam, a po wyczyszczeniu telefonu wraca
    acc = pg.evaluate("""async () => {
      const DB = new Map(), was = [store.sb, store.uid, SY.att], o = {}, w = ms => new Promise(k => setTimeout(k, ms)); let net = true;
      const q = (op, v) => { const f = {}, z = { eq: (k, x) => ((f[k] = x), z), then: (ok, no) => (net ? Promise.resolve().then(() => {
        if (op === "up") DB.set(v.place_id + v.day, JSON.parse(JSON.stringify(v))); if (op === "del") DB.delete(f.place_id + f.day);
        return { data: op === "sel" ? [...DB.values()] : null, error: null }; }) : Promise.reject(new Error("brak sieci"))).then(ok, no) }; return z; };
      store.sb = { from: () => ({ select: () => q("sel"), upsert: v => q("up", v), delete: () => q("del") }) }; store.uid = "u1"; SKD.pulled = "";
      wVisits.x = { stays: [{ y: "2026", m: "12" }] };
      const row = { place: "x", day: "2026-12-20", src: "nr", t0: 100, t1: 900, lifts: 1, runs: [{ s: 100, d: 60, m: 900, dr: 200, v: 40, e0: 900, e1: 700, k: [] }], breaks: [], recs: [] };
      SY.att = false; skdSave(row); await w(50); o.przed_wczytaniem_czeka = !DB.size && skdAll().length === 1;
      SY.att = true; net = false; await skdSync(); o.bez_sieci_czeka = !DB.size && skdRaw()[0].up === 1;
      net = true; skdPush(); await w(80); o.wyslany = DB.size === 1 && !skdRaw()[0].up;
      localStorage.removeItem("skibeen.skid"); SKD.pulled = ""; await skdSync(); o.wraca_po_czyszczeniu = skdDay("x", "2026-12-20").runs[0].m === 900;
      skdRestore("x", "2026-12-20", null); await w(80); o.usuniety = !DB.size && !skdRaw().length;
      delete wVisits.x; localStorage.removeItem("skibeen.skid"); [store.sb, store.uid, SY.att] = was; SKD.pulled = ""; return o;
    }""")
    check("dzień na nartach na koncie", all(acc.values()), acc)
    # 2. lato
    walk = pg.evaluate("""async () => {
      const T = { tras: 0, punktów: 0, trafione: 0, fałszywe: 0, luki: 0, uzupełnione: 0 };
      for (const r of SUMMER.R.filter(rtC)) {
        if (T.tras >= 30) break;
        const h = r.hikes.find(isLink), p = h && h.rt.filter(k => rtFind(r, k));
        if (!p || p.length < 2) continue;
        const l = await rtLine(r, p);
        if (!l || !l.path) continue;
        const A = SIM.along(l.path);
        if (A.len < 2500 || A.len > 25000) continue;
        for (const gap of [0, 1]) {
          const R = SIM.rec(false);
          for (let m = 0; m <= A.len; m += 6) R.put(A.at(m), 1500, 5, { noise: 2.5, noe: 1, off: gap && m > A.len * 0.35 && m < A.len * 0.6 });
          const P = R.S.P, g = await nrGraph(P), F = nrFill(P, g), near = nrPin(nrNear(P), g), H = nrHits(P, near, F),
            far = (c, L = l.path) => L.reduce((b, q, i) => (i ? Math.min(b, nrSeg(c, L[i - 1], q)[0]) : b), 1e9);
          near.forEach(x => {
            const d = Math.min(far(x.h.ll), x.at ? far(x.at) + 15 : 1e9), hit = H.some(q => q.k === x.k || norm(hkShort(q.x.h)) === norm(hkShort(x.h)));
            if (d <= 45) (T.punktów++, hit && T.trafione++);
            if (d > x.max + 40 && H.some(q => q.k === x.k)) T.fałszywe++;
          });
          T.tras++;
          if (gap) (T.luki++, F.length && T.uzupełnione++);
        }
      }
      return T;
    }""")
    check("punkty po drodze", walk["punktów"] == walk["trafione"] and not walk["fałszywe"] and walk["luki"] == walk["uzupełnione"], walk)
    # 3. awarie
    pg.evaluate("setMode('s')"); pg.evaluate("nrStart('s')"); pg.wait_for_timeout(1200); check("start", pg.evaluate("NR.on"))
    pg.evaluate("FEED(LINE(130))"); pg.wait_for_timeout(600)
    n = pg.evaluate("NR.P.length"); check("paczki w IndexedDB, ogon w localStorage", pg.evaluate("NR.n>=1&&NR.tail.length<NR.P.length"), pg.evaluate("({n:NR.n,ogon:NR.tail.length})"))
    pg2 = page(cx); pg2.evaluate("nrStart('s')"); pg2.wait_for_timeout(2500); check("druga karta nie nagrywa", not pg2.evaluate("NR.on")); pg2.close()
    pg.evaluate("nrPause()"); pg.evaluate("FEED(LINE(20).map(c=>[c[0]+.1,c[1]]),20,2700)"); check("pauza niczego nie zapisuje", pg.evaluate("NR.P.length") == n)
    pg.evaluate("nrPause()"); pg.evaluate("FEED(LINE(5).map(c=>[c[0]+.1,c[1]]),20,5000)"); check("po pauzie przerwa z wyboru", pg.evaluate("NR.P.some(q=>q[5]===2)")); n = pg.evaluate("NR.P.length")
    pg.evaluate("NR.m.t0=Date.now()-NR.seen*1000-60000;nrKeep()"); pg.reload(); go(pg); pg.wait_for_timeout(1500)
    s = pg.evaluate("({on:NR.on,n:NR.P.length})"); check("po zabiciu aplikacji wraca", s["on"] and n <= s["n"] <= n + 2, s)
    pg.evaluate("NR.m.t0-=5*3600e3;nrKeep()"); pg.reload(); go(pg); pg.wait_for_timeout(4000)
    check("zapomniane „Zakończ” → podsumowanie", pg.evaluate("!NR.on&&!!document.querySelector('#nrbody .nract')"))
    m = pg.evaluate("(async()=>{const L=await nrList();return{n:L.length,st:L[0].st,p:(await nrPts(L[0].id)).length,ls:localStorage.getItem('skibeen.nr')}})()"); check("nagranie przeniesione, nic nie zginęło", m["st"] == "end" and m["p"] >= n and m["ls"] is None, m)
    pg.evaluate("closeAccount()"); pg.evaluate("nrStart('s')"); pg.wait_for_timeout(800); pg.evaluate("FEED(LINE(2))"); pg.evaluate("nrStop()"); pg.wait_for_timeout(1500)
    check("za krótkie nie zostawia śmieci", pg.evaluate("(async()=>(await nrList()).length)()") == 1)
    # bez zasięgu: ślad jest, dane dochodzą później
    OFF["on"] = True; pg.reload(); go(pg); pg.evaluate("setMode('s')"); pg.evaluate("nrStart('s')"); pg.wait_for_timeout(800); pg.evaluate("FEED(LINE(60))"); pg.evaluate("nrStop()"); pg.wait_for_timeout(11000)
    check("bez zasięgu: podsumowanie z uwagą", pg.evaluate("!!document.querySelector('[data-n=re]')")); OFF["on"] = False
    pg.evaluate("document.querySelector('[data-n=re]').click()"); pg.wait_for_timeout(4000); check("po powrocie zasięgu policzone", pg.evaluate("!!document.querySelector('.nract')&&!document.querySelector('[data-n=re]')"))
    pg.evaluate("document.querySelector('[data-n=mode]').click()"); pg.wait_for_timeout(4000); check("zmiana wędrówka → narty", pg.evaluate("MODE==='w'&&!!document.querySelector('.nract')"))
    cx.close()
    # bez IndexedDB (tryb prywatny): wszystko w localStorage
    cx = new("Object.defineProperty(window,'indexedDB',{value:{open(){const q={};setTimeout(()=>q.onerror&&q.onerror(),5);return q}}});"); pg = page(cx)
    pg.evaluate("setMode('s')"); pg.evaluate("nrStart('s')"); pg.wait_for_timeout(1000); pg.evaluate("FEED(LINE(100))"); pg.wait_for_timeout(400); n = pg.evaluate("NR.P.length"); pg.evaluate("nrStop()"); pg.wait_for_timeout(5000)
    check("bez IndexedDB ślad zostaje", pg.evaluate("(async()=>(await nrPts((await nrList())[0].id)).length)()") == n and pg.evaluate("!!document.querySelector('.nract')"), n)
    cx.close()
    cx = new(permissions=[]); pg = page(cx); pg.evaluate("setMode('s')"); pg.evaluate("nrStart('s')"); pg.wait_for_timeout(1500)
    check("brak zgody: komunikat", "położenia" in pg.evaluate("document.querySelector('#nrp').innerText"), ); cx.close()
    print("błędy strony:", errs); br.close()
print("BŁĘDY: " + ", ".join(bad) if bad or errs else "wszystko dobrze")
sys.exit(1 if bad or errs else 0)
