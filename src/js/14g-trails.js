/* ---------- lato, z bliska: sieć znakowanych szlaków pieszych (szlaki/*.json z tools/szlaki_siec.py, OSM), kolory jak na znakach ---------- */
const TN_Z = 10.2,
  TN_CELL = 0.25,
  TN = { idx: null, cells: new Map(), sig: null },
  TN_COL = ["#d62f2f", "#2b6fdc", "#2e9e57", "#f2b705", "#222222", "#8a93a3"],
  TN_NAME = ["czerwony", "niebieski", "zielony", "żółty", "czarny", "inny"];
const TN_LCOL = ["match", ["get", "c"], 0, TN_COL[0], 1, TN_COL[1], 2, TN_COL[2], 3, TN_COL[3], 4, TN_COL[4], TN_COL[5]],
  tnW = (a, b, c) => ["interpolate", ["linear"], ["zoom"], 9, a * 0.6, 11, a, 13, b, 16, c];
function tnLayers() {
  tnStSig = "";
  if (MODE !== "s" || ML.getSource("tn")) return;
  ML.addSource("tn", { type: "geojson", data: mlEmpty(), tolerance: 0.8, maxzoom: 14, attribution: "Szlaki: © OpenStreetMap" });
  const round = { "line-cap": "round", "line-join": "round" },
    w = tnW;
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
      "line-color": TN_LCOL,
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
  mapIco("st-ic", 40, 3.6, g => {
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
  });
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
      .then(j => j.t.map(([c, a, n, i, h]) => ({ type: "Feature", properties: { c, n, i, h }, geometry: { type: "LineString", coordinates: tnDecode(a) } })))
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
/* stuknięty szlak: ta sama linia, tylko grubsza, z białym brzegiem (jak ulubione trasy narciarskie); null = zdejmij */
function tnHi(id) {
  if (!ML || !ML.getSource("tn")) return;
  try {
    [
      ["tn-hc", "#ffffff", tnW(6.5, 11, 18)],
      ["tn-h", TN_LCOL, tnW(3.6, 6.6, 11.5)]
    ].forEach(([l, color, width]) => {
      if (!ML.getLayer(l)) {
        if (id == null) return;
        ML.addLayer({
          id: l,
          type: "line",
          source: "tn",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": color, "line-width": width }
        });
      }
      ML.setFilter(l, ["==", ["get", "i"], id == null ? -1 : id]);
    });
    mlRaise();
  } catch (e) {}
}
/* wszystkie odcinki szlaku: od wczytanych kafelków dalej po sąsiadach, dopóki linia dochodzi do ich brzegu (najwyżej 30 kafelków).
   Zwraca {L, full}; full = false, gdy zabrakło limitu albo kafelek się nie wczytał */
async function tnWhole(id) {
  const idx = await tnIdx(),
    pad = 0.03,
    seen = new Set(),
    L = [],
    cell = v => Math.floor(v / TN_CELL);
  let todo = (TN.sig || "").split(",").filter(Boolean),
    full = true,
    n = 0;
  while (todo.length) {
    todo.forEach(k => seen.add(k));
    const next = new Set();
    for (const F of await Promise.all(todo.map(tnCell))) {
      if (!F.length) full = false;
      F.forEach(f => {
        if (f.properties.i !== id) return;
        const C = f.geometry.coordinates;
        L.push(C);
        [C[0], C[C.length - 1]].forEach(([x, y]) => {
          for (let i = cell(x - pad); i <= cell(x + pad); i++)
            for (let j = cell(y - pad); j <= cell(y + pad); j++) if (idx.has(i + "_" + j) && !seen.has(i + "_" + j)) next.add(i + "_" + j);
        });
      });
    }
    todo = [...next].slice(0, Math.max(0, 30 - n));
    if (todo.length < next.size) full = false;
    n += todo.length;
  }
  return { L, full };
}
/* GPX całego szlaku do aplikacji nawigacyjnych: OsmAnd, Komoot, Mapy.com, Garmin… */
async function tnGpx(id, name) {
  const { L, full } = await tnWhole(id),
    X = s => String(s).replace(/[<>&"]/g, ""),
    body = L.map(l => "<trkseg>" + l.map(p => `<trkpt lat="${p[1].toFixed(5)}" lon="${p[0].toFixed(5)}"/>`).join("") + "</trkseg>").join("");
  if (!body) return toast(tr("Brak danych szlaku"));
  const xml = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Mountained" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${X(name)}</name>${body}</trk></gpx>`,
    a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([xml], { type: "application/gpx+xml" }));
  a.download = (name || "szlak").replace(/[^\p{L}\p{N} ._-]/gu, "") + ".gpx";
  document.body.append(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1500);
  if (!full) toast(tr("Zapisano część szlaku: reszta się nie wczytała"));
}
/* „A - B” → „A – B” (półpauza między końcami szlaku) */
const tnName = p => (p.n ? String(p.n).replace(/\s+(?:-|—|=>|<=>|→)\s+/g, " – ") : tr("Szlak") + " " + tr(TN_NAME[p.c] || "inny"));
/* szerokość okienka na mapie: tyle, żeby przy każdym ustawieniu strzałki zmieściło się na wąskim ekranie */
const tnPopW = () => Math.min(270, Math.floor((ML.getContainer().clientWidth - 16) / 1.5)) + "px";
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
  const at = ll.lng.toFixed(5) + "," + ll.lat.toFixed(5),
    link = (href, t) => `<a target="_blank" rel="noopener" href="${href}">${t}${IC.ne}</a>`,
    row = ({ properties: p }) =>
      `<div class="tnr"><button type="button" class="tnn" data-i="${p.i}"><span class="tnd" style="background:${TN_COL[p.c] || TN_COL[5]}"></span><b>${esc(tnName(p))}<small></small></b></button><button type="button" class="tnx" data-gpx="${p.i}" data-n="${esc(tnName(p))}" aria-label="${tr("Pobierz GPX")}: ${esc(tnName(p))}" title="GPX">${IC.dl}</button></div>`;
  if (tnPop) tnPop.remove();
  const pop = (tnPop = new maplibregl.Popup({ offset: 8, closeButton: false, focusAfterOpen: false, maxWidth: tnPopW(), className: "hmpop tnp" })
      .setLngLat(ll)
      .setHTML(
        `<div class="tnpop">${L.slice(0, 3).map(row).join("")}<div class="tnl">${link(`https://mapy.com/fnc/v1/showmap?mapset=outdoor&center=${at}&zoom=15&marker=true`, "Mapy.com")}${link(`https://www.google.com/maps/dir/?api=1&destination=${ll.lat.toFixed(5)},${ll.lng.toFixed(5)}&travelmode=walking`, tr("Nawiguj"))}</div></div>`
      )
      .addTo(ML)),
    el = pop.getElement(),
    pick = i => {
      el.querySelectorAll(".tnn").forEach(b => b.setAttribute("aria-pressed", +b.dataset.i === i));
      tnHi(i);
    };
  pop.on("close", () => {
    if (tnPop !== pop) return;
    tnPop = null;
    tnHi(null);
  });
  el.querySelectorAll(".tnn").forEach(b => (b.onclick = () => pick(+b.dataset.i)));
  el.querySelectorAll(".tnx").forEach(b => (b.onclick = () => tnGpx(+b.dataset.gpx, b.dataset.n)));
  pick(L[0].properties.i);
  /* długość każdego szlaku z okienka (ten sam przebieg co podświetlenie); bez całości nic */
  el.querySelectorAll(".tnn").forEach(async b => {
    const w = await tnWhole(+b.dataset.i).catch(() => null);
    if (!w || !w.full || tnPop !== pop) return;
    let m = 0;
    w.L.forEach(C => C.forEach((c, i) => i && (m += rnM(C[i - 1], c))));
    if (!m) return;
    const small = b.querySelector("small"),
      h = v => Math.round(v / 10) * 10 + " m";
    small.textContent = "≈ " + (m < 950 ? Math.max(50, Math.round(m / 50) * 50) + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km");
    /* podejścia: tylko gdy szlak to jedna linia (bez pętli i odnóg); liczone w stronę wyższego końca, w dół odwrotnie */
    const line = psLongest(w.L, ll);
    if (Math.abs(line.m - m) > m * 0.1) return;
    const P = line.path,
      ends = await Promise.all([P[0], P[P.length - 1]].map(rtEle)).catch(() => null);
    if (!ends) return;
    if (ends[0] > ends[1]) P.reverse();
    const c = await rtClimb(P).catch(() => null);
    if (!c || tnPop !== pop) return;
    small.textContent += ` · ↑ ${h(c.up)} ↓ ${h(c.down)} · ${tr("pod górę")} ≈ ${rtTime(m, c.up)}, ${tr("w dół")} ≈ ${rtTime(m, c.down)}`;
  });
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
function trKey(r, pt, ll, map = ML) {
  let best = null,
    bd = 22;
  rtPool(r).forEach(x => {
    if (!x.ll) return;
    const s = map.project(x.ll),
      d = Math.hypot(s.x - pt.x, s.y - pt.y);
    if (d < bd) ((bd = d), (best = x.k));
  });
  return best || "!" + ll.lng.toFixed(5) + "," + ll.lat.toFixed(5);
}
/* punkt już dodany do trasy, blisko palca */
function trHit(r, p, pt, map = ML) {
  let b = null,
    bd = 22;
  new Set(p).forEach(k => {
    const q = rtFind(r, k),
      s = q && q.ll && map.project(q.ll),
      d = s ? Math.hypot(s.x - pt.x, s.y - pt.y) : 99;
    if (d < bd) ((bd = d), (b = k));
  });
  return b;
}
/* co dodać po stuknięciu: punkt miejsca, własna pinezka już w trasie albo nowa pinezka */
const trPick = (r, p, pt, ll, map = ML) => {
  const k = trKey(r, pt, ll, map);
  return k[0] === "!" ? trHit(r, p, pt, map) || k : k;
};
function trDraw() {
  if (!ML || !ML.getStyle()) return;
  if (!ML.getSource("tr")) {
    ML.addSource("tr", { type: "geojson", data: mlEmpty() });
    ML.addLayer({
      id: "tr-p",
      type: "circle",
      source: "tr",
      paint: {
        "circle-radius": ["step", ["length", ["get", "n"]], 11, 4, 14, 6, 18],
        "circle-color": "#ff4d2e",
        "circle-stroke-color": "#fff",
        "circle-stroke-width": 2.5
      }
    });
    ML.addLayer({
      id: "tr-n",
      type: "symbol",
      source: "tr",
      layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Regular"], "text-size": 11, "text-allow-overlap": true },
      paint: { "text-color": "#fff" }
    });
  }
  const F = TR
    ? [...new Set(TR.p)]
        .map(k => ({ n: rtNos(TR.p, k), c: (rtFind(TR.r, k) || {}).ll }))
        .filter(x => x.c)
        .map(x => ({ type: "Feature", properties: { n: x.n }, geometry: { type: "Point", coordinates: x.c } }))
    : [];
  const T = TR,
    P = TR && TR.p.join();
  Promise.resolve(TR ? rtLine(TR.r, TR.p) : null)
    .then(l => {
      if (T !== TR || (TR && TR.p.join() !== P)) return;
      rtLineOn(ML, l, "tr-p");
    })
    .catch(() => {});
  ["rl-c", "rl-l", "tr-p", "tr-n"].forEach(l => ML.getLayer(l) && ML.moveLayer(l));
  tnLoad();
  ML.getSource("tr").setData({ type: "FeatureCollection", features: F });
}
function trBar() {
  modeBar(
    TR
      ? {
          key: "tr",
          cancel: trEnd,
          undo: TR.h.length ? trUndo : null
        }
      : null,
    "tr"
  );
  trPanel();
}
/* panel pod mapą w trakcie układania (od dwóch punktów): „Byłem, odhacz…”, „Planuję”, „Zobacz trasę” */
function trPanel() {
  let b = $("trsh");
  if (!TR || TR.p.length < 2) {
    if (b) b.hidden = true;
    return;
  }
  if (!b) {
    b = document.createElement("section");
    b.id = "trsh";
    $("mapwrap").append(b);
    b.onclick = e => {
      const k = e.target.closest("button"),
        q = TR;
      if (!k || !q) return;
      const t = { id: "", p: q.p.slice(), name: rtName(q.r, q.p) },
        o = { map: true, draft: { p: t.p } },
        P = rtDoneable(q.r, t.p);
      if (k.id === "trgo") return rtView(q.r, "", o);
      if (k.dataset.s === "v") return rtWent(q.r, t, P, { map: true, draft: o.draft, save: () => rtSave(q.r, t, o) });
      rtSave(q.r, t, o);
      rtPlan(q.r, P);
      rtView(q.r, t.id, { map: true });
    };
  }
  const nm = TR.p.map(k => ((rtFind(TR.r, k) || {}).n || "").replace(/\s*\([^)]*\)/g, "")).filter(Boolean);
  b.hidden = false;
  b.innerHTML = `<b class="trst">${rtCnt(TR.p.length)}</b><div class="trss">${esc(nm.join(", "))}</div>${rtActs(rtDoneable(TR.r, TR.p), TR.r, TR, true).replace(/ id="rt\w+"/g, "")}<button type="button" class="btn" id="trgo">${tr("Zobacz trasę")}</button>`;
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
  b.innerHTML = `<span>${c.cancel ? `<button type="button" class="mbi" data-a="x" aria-label="${tr("Anuluj")}">${ic('<path d="M6 6l12 12M18 6L6 18"/>')}</button>` : ""}${c.undo === false ? "" : `<button type="button" data-a="u"${c.undo ? "" : " disabled"}>${ic('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>')}${tr("Cofnij")}</button>`}</span>${c.ok ? `<button type="button" class="ok" data-a="ok">${tr(c.ok)}</button>` : ""}`;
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
        if (TR) {
          const k = trHit(TR.r, TR.p, at);
          if (!k) return;
          trHeld = Date.now();
          const n = rtDrop(TR.p, k);
          return n.length ? trSet(n) : trEnd();
        }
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
  const n = rtTog(TR.p, trPick(TR.r, TR.p, pt, ll));
  if (n) n.length ? trSet(n) : trEnd();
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
