/* ---------- lato, z bliska: sieć znakowanych szlaków pieszych (szlaki/*.json z tools/szlaki_siec.py, OSM), kolory jak na znakach ---------- */
const TN_Z = 10.2,
  TN_CELL = 0.25,
  TN = { idx: null, cells: new Map(), sig: null },
  TN_COL = ["#d62f2f", "#2b6fdc", "#2e9e57", "#f2b705", "#222222", "#8a93a3"],
  TN_NAME = ["czerwony", "niebieski", "zielony", "żółty", "czarny", "inny"];
function tnLayers() {
  tnStSig = "";
  if (MODE !== "s" || ML.getSource("tn")) return;
  ML.addSource("tn", { type: "geojson", data: mlEmpty(), tolerance: 0.8, maxzoom: 14, attribution: "Szlaki: © OpenStreetMap" });
  const round = { "line-cap": "round", "line-join": "round" },
    w = (a, b, c) => ["interpolate", ["linear"], ["zoom"], 9, a * 0.6, 11, a, 13, b, 16, c];
  ML.addLayer({
    id: "tn-c",
    type: "line",
    source: "tn",
    minzoom: TN_Z,
    layout: round,
    paint: { "line-color": "#ffffff", "line-opacity": 0.85, "line-width": w(3.4, 5.4, 9) }
  });
  ML.addLayer({
    id: "tn-r",
    type: "line",
    source: "tn",
    minzoom: TN_Z,
    layout: round,
    paint: {
      "line-color": ["match", ["get", "c"], 0, TN_COL[0], 1, TN_COL[1], 2, TN_COL[2], 3, TN_COL[3], 4, TN_COL[4], TN_COL[5]],
      "line-width": w(1.8, 3.2, 6)
    }
  });
  TN.sig = null;
  tnLoad(900);
  /* punkty startowe (parkingi, stacje): sama etykieta, nie są miejscami */
  const SF = [];
  Object.entries(RT_STARTS).forEach(([hid, L]) =>
    L.forEach(([n, x, y]) =>
      SF.push({ type: "Feature", properties: { h: hid, n: n.replace(/\s*\([^)]*\)/g, "") }, geometry: { type: "Point", coordinates: [x, y] } })
    )
  );
  ML.addSource("st", { type: "geojson", data: { type: "FeatureCollection", features: SF } });
  ML.addLayer({
    id: "st-l",
    type: "symbol",
    source: "st",
    minzoom: 10.5,
    layout: {
      "text-field": ["get", "n"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 11,
      "text-offset": [0, 0.9],
      "text-anchor": "top",
      "text-allow-overlap": true,
      "icon-allow-overlap": true
    },
    paint: { "text-color": "#1a3a6b", "text-halo-color": "#fff", "text-halo-width": 1.6 }
  });
  if (!ML.hasImage("st-ic")) {
    const c = document.createElement("canvas"),
      g = c.getContext("2d");
    c.width = 40;
    c.height = 40;
    g.shadowColor = "rgba(0,0,0,.45)";
    g.shadowBlur = 3;
    g.beginPath();
    g.arc(20, 20, 17, 0, 7);
    g.fillStyle = "#fff";
    g.fill();
    g.shadowColor = "transparent";
    g.save();
    g.beginPath();
    g.arc(20, 20, 13.5, 0, 7);
    g.clip();
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 40, 40);
    g.fillStyle = "#111";
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) g.fillRect(6.5 + i * 5.4, 6.5 + j * 5.4, 5.4, 5.4);
    g.restore();
    ML.addImage("st-ic", g.getImageData(0, 0, 40, 40), { pixelRatio: 3.6 });
  }
  ML.addLayer({
    id: "st-p",
    type: "symbol",
    source: "st",
    minzoom: 8,
    filter: ["in", ["get", "h"], ["literal", []]],
    layout: { "icon-image": "st-ic" }
  });
}
const tnDecode = a => {
  const out = [];
  for (let i = 0, x = 0, y = 0; i < a.length; i += 2) out.push([(x += a[i]) / 1e5, (y += a[i + 1]) / 1e5]);
  return out;
};
function tnCell(k) {
  let p = TN.cells.get(k);
  if (!p) {
    p = fetch("szlaki/" + k + ".json")
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(j => j.t.map(([c, a, n, i]) => ({ type: "Feature", properties: { c, n, i }, geometry: { type: "LineString", coordinates: tnDecode(a) } })))
      .catch(() => {
        TN.cells.delete(k);
        return [];
      });
    TN.cells.set(k, p);
  }
  return p;
}
/* kafelki linii tylko tam, gdzie się było albo planuje (miejsce lub któryś jego punkt), plus miejsce właśnie układanej trasy */
function tnWanted() {
  const out = new Set(),
    cell = v => Math.floor(v / TN_CELL),
    pad = 0.02;
  R.forEach(r => {
    const v = visits[r.id] || {},
      mine = v.s === "v" || v.s === "p" || [v.done, v.hp].some(o => o && Object.values(o).some(Boolean));
    if (!mine && !(TR && TR.r.id === r.id)) return;
    const P = [[r.x, r.y], ...(r.hikes || []).filter(h => h.ll && !h.del).map(h => h.ll)],
      X = P.map(p => p[0]),
      Y = P.map(p => p[1]);
    for (let i = cell(Math.min(...X) - pad); i <= cell(Math.max(...X) + pad); i++)
      for (let j = cell(Math.min(...Y) - pad); j <= cell(Math.max(...Y) + pad); j++) out.add(i + "_" + j);
  });
  return out;
}
/* wczytywanie z opóźnieniem i dopiero gdy mapa stoi: przy przybliżaniu (hub → punkty) nie dokładamy pracy */
function tnLoad(wait) {
  clearTimeout(tnLoad._t);
  tnLoad._t = setTimeout(tnLoad1, typeof wait === "number" ? wait : 450);
}
function tnIdx() {
  if (!TN.idx)
    TN.idx = fetch("szlaki/index.json")
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(a => new Set(a))
      .catch(() => {
        TN.idx = null;
        return new Set();
      });
  return TN.idx;
}
async function tnLoad1() {
  if (!ML || !ML.getSource("tn") || ML.getZoom() < TN_Z) return;
  if (ML.isMoving() || mlDet.busy || mlVeil.drop || hkFly.on) return tnLoad(500);
  const idx = await tnIdx(),
    want = tnWanted(),
    b = ML.getBounds(),
    keys = [],
    cell = v => Math.floor(v / TN_CELL);
  for (let i = cell(b.getWest()); i <= cell(b.getEast()); i++)
    for (let j = cell(b.getSouth()); j <= cell(b.getNorth()); j++) if (idx.has(i + "_" + j) && want.has(i + "_" + j)) keys.push(i + "_" + j);
  const c = ML.getCenter(); /* najwyżej 12 kafelków, najbliższe środka */
  keys.sort((p, q) => d2(p) - d2(q));
  keys.length = Math.min(keys.length, 12);
  keys.sort();
  function d2(k) {
    const [i, j] = k.split("_").map(Number);
    return ((i + 0.5) * TN_CELL - c.lng) ** 2 + ((j + 0.5) * TN_CELL - c.lat) ** 2;
  }
  const sig = keys.join();
  if (sig === TN.sig) return;
  TN.sig = sig;
  const parts = await Promise.all(keys.map(tnCell));
  if (sig !== TN.sig || !ML || !ML.getSource("tn")) return;
  ML.getSource("tn").setData({ type: "FeatureCollection", features: parts.flat() });
}
/* GPX całego szlaku (odcinki z wczytanych kafelków) do aplikacji nawigacyjnych: OsmAnd, Komoot, Mapy.com, Garmin… */
function tnGpx(id, name) {
  const segs = ML.querySourceFeatures("tn", { filter: ["==", ["get", "i"], id] }),
    seen = new Set(),
    X = s => String(s).replace(/[<>&"]/g, "");
  let body = "";
  segs.forEach(f => {
    const g = f.geometry;
    (g.type === "MultiLineString" ? g.coordinates : [g.coordinates]).forEach(l => {
      const k = l[0].join() + ">" + l[l.length - 1].join();
      if (seen.has(k)) return;
      seen.add(k);
      body += "<trkseg>" + l.map(p => `<trkpt lat="${p[1].toFixed(5)}" lon="${p[0].toFixed(5)}"/>`).join("") + "</trkseg>";
    });
  });
  if (!body) return toast(tr("Brak danych szlaku"));
  const xml = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Mountained" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${X(name)}</name>${body}</trk></gpx>`,
    a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([xml], { type: "application/gpx+xml" }));
  a.download = (name || "szlak").replace(/[^\p{L}\p{N} ._-]/gu, "") + ".gpx";
  document.body.append(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1500);
}
let tnPop = null;
/* true = stuknięcie zużyte (szlak bez pinezki obok) */
function tnTap(pt, ll) {
  if (MODE !== "s" || !ML.getLayer("tn-r") || ML.getZoom() < TN_Z) return false;
  const box = d => [
    [pt.x - d, pt.y - d],
    [pt.x + d, pt.y + d]
  ];
  if (ML.getLayer("pm-p") && ML.queryRenderedFeatures(box(22), { layers: ["pm-p", "pu-p"].filter(l => ML.getLayer(l)) }).length) return false;
  const f = ML.queryRenderedFeatures(box(10), { layers: ["tn-r"] });
  if (!f.length) return false;
  const seen = new Set(),
    L = f.filter(x => !seen.has(x.properties.i) && seen.add(x.properties.i)).slice(0, 4);
  const row = x => {
    const p = x.properties;
    return `<div class="tnr"><span class="tnd" style="background:${TN_COL[p.c] || TN_COL[5]}"></span><b>${esc(p.n || tr("Szlak") + " " + tr(TN_NAME[p.c] || "inny"))}</b><button type="button" class="tnb" data-gpx="${p.i}" data-n="${esc(p.n || "szlak")}" aria-label="GPX"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>GPX</button></div>`;
  };
  const nav = `<a class="tnb tngo" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${ll.lat.toFixed(5)},${ll.lng.toFixed(5)}&travelmode=walking"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>${tr("Nawiguj tutaj")}</a>`;
  if (tnPop) tnPop.remove();
  tnPop = new maplibregl.Popup({ offset: 8, closeButton: false, maxWidth: "250px", className: "hmpop tnp" })
    .setLngLat(ll)
    .setHTML(`<div class="tnpop">${L.slice(0, 2).map(row).join("")}${nav}</div>`)
    .addTo(ML);
  tnPop
    .getElement()
    .querySelectorAll("[data-gpx]")
    .forEach(b => (b.onclick = () => tnGpx(+b.dataset.gpx, b.dataset.n)));
  return true;
}

/* ---------- lato: układanie „mojej trasy” prosto na mapie (przytrzymanie → kolejne stuknięcia → „Dodaj trasę”) ---------- */
let TR = null; /* {r, p: [klucze jak w kreatorze: nazwa punktu albo „!lon,lat”]} */
let trHeld = 0;
const trHub = ll => {
  let b = null,
    bd = 0.6;
  Object.values(byIdS || {}).forEach(r => {
    if (!r || !r.hikes || !rtOn(r)) return;
    const d = Math.hypot((r.x - ll.lng) * 0.7, r.y - ll.lat);
    if (d < bd) ((bd = d), (b = r));
  });
  return b;
};
/* punkt huba blisko palca, a gdy go nie ma: osobna pinezka */
function trKey(r, pt, ll) {
  let best = null,
    bd = 22;
  rtPool(r).forEach(x => {
    if (!x.ll) return;
    const s = ML.project(x.ll),
      d = Math.hypot(s.x - pt.x, s.y - pt.y);
    if (d < bd) ((bd = d), (best = x.k));
  });
  return best || "!" + ll.lng.toFixed(5) + "," + ll.lat.toFixed(5);
}
function trDraw() {
  if (!ML || !ML.getStyle()) return;
  if (!ML.getSource("tr")) {
    ML.addSource("tr", { type: "geojson", data: mlEmpty() });
    ML.addLayer({
      id: "tr-p",
      type: "circle",
      source: "tr",
      paint: { "circle-radius": 11, "circle-color": "#ff4d2e", "circle-stroke-color": "#fff", "circle-stroke-width": 2.5 }
    });
    ML.addLayer({
      id: "tr-n",
      type: "symbol",
      source: "tr",
      layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Regular"], "text-size": 11, "text-allow-overlap": true },
      paint: { "text-color": "#fff" }
    });
  }
  const C = TR ? TR.p.map(k => (rtFind(TR.r, k) || {}).ll).filter(Boolean) : [],
    F = C.map((c, i) => ({ type: "Feature", properties: { n: String(i + 1) }, geometry: { type: "Point", coordinates: c } }));
  ["tr-p", "tr-n"].forEach(l => ML.getLayer(l) && ML.moveLayer(l));
  tnLoad();
  ML.getSource("tr").setData({ type: "FeatureCollection", features: F });
}
function trBar() {
  modeBar(
    TR
      ? {
          key: "tr",
          cancel: trEnd,
          undo: TR.h.length ? trUndo : null,
          ok: "Zobacz trasę",
          okFn: () => {
            if (!TR || TR.p.length < 2) return toast(tr("Zaznacz jeszcze jeden punkt"));
            rtView(TR.r, "", { map: true, draft: { p: TR.p.slice() } });
          }
        }
      : null,
    "tr"
  );
}
function trUndo() {
  if (!TR || !TR.h.length) return;
  TR.p = TR.h.pop();
  if (!TR.p.length) return trEnd();
  trDraw();
  trBar();
}
const trSet = p => {
  TR.h.push(TR.p.slice());
  TR.p = p;
  trDraw();
  trBar();
};
/* wspólny pasek trybu: w trakcie układania/odznaczania zastępuje przyciski filtrów, listy i szukania */
function modeBar(c, who) {
  const w = document.getElementById("mapwrap");
  if (!w) return;
  let b = document.getElementById("modebar");
  /* wyłączyć pasek może tylko ten tryb, który go włączył (zima i lato wołają go niezależnie) */
  if (!c && b && !b.hidden && b.dataset.key && b.dataset.key !== who) return;
  w.classList.toggle("modeon", !!c);
  document.body.classList.toggle("modeon", !!c);
  if (!c) return b && (b.hidden = true);
  if (!b) {
    b = document.createElement("div");
    b.id = "modebar";
    w.appendChild(b);
  }
  b.dataset.key = c.key;
  b.hidden = false;
  b._f = { x: c.cancel, u: c.undo, ok: c.okFn };
  const sig = [c.key, !!c.cancel, !!c.undo, c.ok, LANG].join("|");
  if (b.dataset.sig === sig) return;
  b.dataset.sig = sig;
  const ic = d =>
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  b.innerHTML = `<span>${c.cancel ? `<button type="button" class="mbi" data-a="x" aria-label="${tr("Anuluj")}">${ic('<path d="M6 6l12 12M18 6L6 18"/>')}</button>` : ""}${c.undo === false ? "" : `<button type="button" data-a="u"${c.undo ? "" : " disabled"}>${ic('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>')}${tr("Cofnij")}</button>`}</span><button type="button" class="ok" data-a="ok">${tr(c.ok)}</button>`;
  b.querySelectorAll("button").forEach(x => (x.onclick = e => (e.stopPropagation(), b._f[x.dataset.a] && b._f[x.dataset.a]())));
}
function trEnd() {
  TR = null;
  trBar();
  trDraw();
}
function trHoldBind() {
  let t = null,
    at = null,
    ll = null;
  const stop = () => clearTimeout(t),
    down = e => {
      stop();
      if (RO || MODE !== "s" || !ML.getLayer("tn-r") || ML.getZoom() < TN_Z) return;
      if (e.originalEvent.touches && e.originalEvent.touches.length > 1) return;
      at = e.point;
      ll = e.lngLat;
      t = setTimeout(() => {
        if (TR) return;
        const r = trHub(ll);
        if (!r) return;
        TR = { r, p: [trKey(r, at, ll)], h: [] };
        trHeld = Date.now();
        if (tnPop) tnPop.remove();
        trDraw();
        trBar();
        toast(tr("Stukaj kolejne punkty trasy"));
      }, 550);
    },
    move = e => at && Math.hypot(e.point.x - at.x, e.point.y - at.y) > 8 && stop();
  ML.on("mousedown", down);
  ML.on("touchstart", down);
  ML.on("mousemove", move);
  ML.on("touchmove", move);
  ["mouseup", "touchend", "touchcancel", "movestart", "zoomstart"].forEach(n => ML.on(n, stop));
}
/* true = stuknięcie zużyte przez układanie trasy */
function trTap(pt, ll) {
  if (Date.now() - trHeld < 900) return true;
  if (!TR) return false;
  if (MODE !== "s") return (trEnd(), false);
  /* stuknięcie w już zaznaczony punkt usuwa go */
  const hit = TR.p.findIndex(k => {
    const q = rtFind(TR.r, k),
      sp = q && q.ll && ML.project(q.ll);
    return sp && Math.hypot(sp.x - pt.x, sp.y - pt.y) < 20;
  });
  if (hit >= 0) {
    const n = TR.p.slice();
    n.splice(hit, 1);
    if (!n.length) trEnd();
    else trSet(n);
    return true;
  }
  const k = trKey(TR.r, pt, ll);
  if (TR.p.length >= RT_MAX) return (toast(tr("Limit punktów w trasie:") + " " + RT_MAX), true);
  trSet(TR.p.concat(k));
  return true;
}

/* start widać dopiero, gdy widać jakikolwiek punkt szlaku z tego samego miejsca */
let tnStSig = "";
function tnStarts() {
  if (!ML || !ML.getLayer("st-p")) return;
  /* punkty startowe widać dokładnie wtedy, gdy zniknęły duże kropki (widok szczegółowy latem) */
  const ids = MODE === "s" && mlDet.on ? Object.keys(RT_STARTS).sort() : [],
    sig = ids.join("|");
  if (sig === tnStSig) return;
  tnStSig = sig;
  const f = ["in", ["get", "h"], ["literal", ids]];
  ["st-p", "st-l"].forEach(l => ML.setFilter(l, f));
}
