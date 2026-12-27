/* === wyjazd na telefonie bez zasięgu: mapa, teren, szlaki i trasy wokół celów w osobnym cache „sht-trip-<id>” ===
   Plan, opisy i zdjęcia profilu są w aplikacji i tak; tu dochodzi tylko mapa. Service worker sięga do tego cache dopiero, gdy sieć zawiedzie (src/sw.js).
   Kafelki wektorowe zapisujemy bez numeru wersji planety, bo ten zmienia się co tydzień. */
const OFF_K = "skibeen.offtrips"; // { id: { s: podpis celów, mb } }
const offAll = () => {
  try {
    return JSON.parse(localStorage.getItem(OFF_K) || "{}") || {};
  } catch (e) {
    return {};
  }
};
const offPut = o => {
  try {
    localStorage.setItem(OFF_K, JSON.stringify(o));
  } catch (e) {}
};
const offOn = () => "caches" in window && "serviceWorker" in navigator;
/* punkty do zapisania: lato cele z dniem (i bez dnia), zimą ośrodki wyjazdu */
function offPts(t) {
  if (t.pts) return t.pts; // jedna trasa (offRoute)
  const L = [];
  if (t.mode === "w") {
    const ids = new Set(tripGoals(t).map(g => g.id));
    ids.forEach(id => byIdW[id] && L.push([byIdW[id].x, byIdW[id].y]));
  } else
    (t.items || []).forEach(i => {
      const r = i.p && !i.custom && byIdS[i.p],
        h = r && (r.hikes || []).find(x => hkIs(x, i.n));
      if (h && h.ll) L.push(h.ll);
      else if (r) L.push([r.x, r.y]);
    });
  return L;
}
const offSig = t => [...new Set(offPts(t).map(p => p.map(v => v.toFixed(2)).join(",")))].sort().join(";");
function offTiles(P, z, d) {
  const S = new Set(),
    n = 2 ** z,
    X = x => Math.floor(((x + 180) / 360) * n),
    Y = y => Math.floor(((1 - Math.asinh(Math.tan((y * Math.PI) / 180)) / Math.PI) / 2) * n);
  P.forEach(([x, y]) => {
    const dx = d / Math.cos((y * Math.PI) / 180);
    for (let i = X(x - dx); i <= X(x + dx); i++) for (let j = Y(y + d); j <= Y(y - d); j++) S.add(z + "/" + i + "/" + j);
  });
  return [...S];
}
async function offList(t) {
  const P = offPts(t),
    W = t.mode === "w",
    d = W ? 0.075 : t.pts ? 0.03 : 0.045,
    st = await hkStyleLoad(),
    tj = await (await fetch("https://tiles.openfreemap.org/planet")).json(),
    U = [],
    vec = (tj.tiles || [])[0] || "";
  U.push(["https://tiles.openfreemap.org/planet"], ["https://tiles.openfreemap.org/styles/liberty"]);
  for (let z = 6; z <= 13; z++)
    offTiles(P, z, z < 10 ? d * 2.5 : d).forEach(k => vec && U.push([vec.replace("{z}/{x}/{y}", k), "https://tiles.openfreemap.org/planet/" + k + ".pbf"]));
  /* trasa: przy samej linii też najbliższe przybliżenie, na takim działa „Jestem na trasie” */
  if (t.pts) offTiles(P, 14, 0.006).forEach(k => vec && U.push([vec.replace("{z}/{x}/{y}", k), "https://tiles.openfreemap.org/planet/" + k + ".pbf"]));
  for (let z = 7; z <= 12; z++)
    offTiles(P, z, z < 11 ? d * 2.5 : d * 1.6).forEach(k => U.push(["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" + k + ".png"]));
  const f = new Set(["Noto Sans Regular"]);
  (st.layers || []).forEach(l => {
    const q = l.layout && l.layout["text-font"];
    if (Array.isArray(q) && q.every(x => typeof x === "string") && q[0] !== "literal") f.add(q.join(","));
  });
  if (st.glyphs)
    f.forEach(x => ["0-255", "256-511", "8192-8447"].forEach(r => U.push([st.glyphs.replace("{fontstack}", encodeURIComponent(x)).replace("{range}", r)])));
  const cell = v => Math.floor(v / (W ? PS_CELL : TN_CELL)),
    idx = W ? await psIdx() : await tnIdx(),
    dir = W ? "pistes/" : "szlaki/",
    C = new Set();
  P.forEach(([x, y]) => {
    for (let i = cell(x) - 1; i <= cell(x) + 1; i++)
      for (let j = cell(y) - 1; j <= cell(y) + 1; j++)
        /* latem sąsiednia komórka tylko, gdy cel leży przy jej brzegu */
        if (idx.has(i + "_" + j) && (W || (x - d * 1.5 < (i + 1) * TN_CELL && x + d * 1.5 > i * TN_CELL && y - d < (j + 1) * TN_CELL && y + d > j * TN_CELL)))
          C.add(dir + i + "_" + j + ".json");
  });
  U.push([dir + "index.json"], ...[...C].map(x => [x]));
  if (window.TRASY_URL && !W) U.push([TRASY_URL]);
  return U;
}
let OFFR = null; // { id, p: procent } w trakcie zapisu
async function offSave(t) {
  if (OFFR) return;
  if (!navigator.onLine) return toast(tr("Brak zasięgu"));
  const job = (OFFR = { id: t.id, p: 0 }),
    key = "sht-trip-" + t.id,
    row = () => {
      const e = document.querySelector('[data-off="' + t.id + '"]');
      if (e) e.textContent = job.p + "%";
    };
  if (!t.pts) renderTrips();
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    const U = await offList(t);
    if (U.length > 900) throw new Error("za duży");
    await caches.delete(key);
    const c = await caches.open(key);
    let i = 0,
      bytes = 0,
      bad = 0;
    const go = async () => {
      while (i < U.length) {
        const [u, as] = U[i++];
        try {
          const r = await fetch(u);
          if (!r.ok) throw r.status;
          const b = await r.arrayBuffer();
          bytes += b.byteLength;
          await c.put(
            new URL(as || u, location).href,
            new Response(b, { headers: { "content-type": r.headers.get("content-type") || "application/octet-stream" } })
          );
        } catch (e) {
          if (e !== 404 && e !== 204) bad++;
        }
        const p = Math.round((100 * i) / U.length);
        if (p !== job.p) ((job.p = p), row());
      }
    };
    await Promise.all([go(), go(), go(), go(), go(), go()]);
    if (bad > U.length * 0.05) throw new Error("sieć");
    const o = offAll();
    o[t.id] = { s: t.sig || offSig(t), mb: Math.max(1, Math.round(bytes / 1048576)), ...(t.rt ? { rt: t.rt } : {}) };
    offPut(o);
    toast(tr(t.pts ? "Trasa jest na telefonie, działa bez zasięgu ✓" : "Mapa wyjazdu jest na telefonie ✓"));
  } catch (e) {
    await caches.delete(key).catch(() => {});
    const o = offAll();
    delete o[t.id];
    offPut(o);
    toast(
      tr(
        /za duży/.test(e.message)
          ? t.pts
            ? "Ta trasa jest za długa, żeby zapisać mapę"
            : "Ten wyjazd jest zbyt rozległy, żeby zapisać mapę"
          : "Nie udało się zapisać mapy, spróbuj na lepszym zasięgu"
      )
    );
  }
  OFFR = null;
  if (!t.pts) renderTrips();
}
/* jedna zapisana trasa na telefon: mapa, teren i szlaki wzdłuż całej linii. Przycisk #rtoff w rtView: „Bez zasięgu” → procent → „Na telefonie” */
function offRoute(r, t) {
  const b = $("rtoff");
  if (!b || !offOn()) return;
  const id = "r-" + r.id + "-" + t.id,
    sig = t.p.join(";"),
    draw = () => {
      if (!b.isConnected) return;
      const o = offAll()[id],
        run = OFFR && OFFR.id === id,
        ok = !run && o && o.s === sig;
      b.hidden = false;
      b.disabled = !!run;
      b.classList.toggle("on", !!ok);
      b.innerHTML = (ok ? CHK : IC.phone) + `<span data-off="${esc(id)}">${run ? OFFR.p + "%" : tr(ok ? "Na telefonie" : "Bez zasięgu")}</span>`;
    };
  rtLine(r, t.p)
    .then(l => {
      const L = l && l.path;
      if (!L || !b.isConnected) return;
      draw();
      b.onclick = async () => {
        const o = offAll()[id];
        if (o && o.s === sig) return toast(`${tr("Mapa tej trasy jest w telefonie")}, ${o.mb} MB`);
        if (OFFR) return;
        const pts = [L[0]];
        L.forEach(c => rnM(c, pts[pts.length - 1]) > 700 && pts.push(c));
        pts.push(L[L.length - 1]);
        const job = offSave({ id, mode: "s", pts, sig, rt: [r.id, t.id] });
        draw();
        await job;
        draw();
      };
    })
    .catch(() => {});
}
/* wiersz w karcie wyjazdu: zapisz, zapisane (rozmiar) albo odśwież po zmianie planu */
function offRow(t) {
  if (!offOn() || t.demo || RO) return "";
  const s = offSig(t),
    o = offAll()[t.id];
  if (!s) return "";
  if (OFFR && OFFR.id === t.id) return stRow("phone", tr("Mapa bez zasięgu"), `<i data-off="${esc(t.id)}">${OFFR.p}%</i>`, "", "");
  if (o && o.s === s) return stRow("phone", tr("Mapa bez zasięgu"), tr("zapisana") + ", " + o.mb + " MB", "", "", true);
  return stRow("phone", tr("Mapa bez zasięgu"), o ? tr("plan się zmienił") : "", "off", o ? "Odśwież" : "Zapisz");
}
/* sprzątanie: wyjazd skasowany albo dawno po powrocie */
async function offClean() {
  if (!offOn() || !store.authed) return;
  const o = offAll(),
    lim = isoDay(new Date(Date.now() - 12096e5));
  for (const k of (await caches.keys()).filter(x => x.startsWith("sht-trip-"))) {
    const id = k.slice(9),
      q = o[id] && o[id].rt;
    if (q && rtList(q[0]).some(x => x.id === q[1])) continue; // trasa zostaje, dopóki jest na liście
    const t = allTrips().find(x => x.id === id),
      end = t && (t.to || t.from);
    if (t && (!end || end >= lim)) continue;
    await caches.delete(k);
    delete o[id];
  }
  offPut(o);
}
setTimeout(() => navigator.onLine && SY.att && offClean().catch(() => {}), 30000);
