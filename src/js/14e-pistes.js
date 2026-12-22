/* ---------- zima, z bliska: własne trasy i wyciągi (pistes/*.json z tools/pistes.py), bez napisów i ikon ---------- */
const PS_Z = 9.4,
  PS_FULL = 10.4 /* obwódki i wyciągi dopiero stąd: z daleka same kolorowe linie */,
  PS_CELL = 0.25,
  PS = { idx: null, cells: new Map() };
/* zimowy podkład z bliska: ostre kształty (las, drogi, potoki, budynki), żeby sama rozmyta rzeźba nie była tłem pod trasami */
function winterNear(light) {
  const base = { source: "omt", minzoom: 10.4 },
    w = (a, b) => ["interpolate", ["linear"], ["zoom"], 10.4, a, 15, b];
  return [
    { ...base, id: "w-river", type: "line", "source-layer": "waterway", paint: { "line-color": light ? "#86b3dc" : "#22608c", "line-width": w(0.6, 2) } },
    {
      ...base,
      id: "w-road",
      type: "line",
      "source-layer": "transportation",
      filter: ["match", ["get", "class"], ["motorway", "trunk", "primary", "secondary", "tertiary", "minor"], true, false],
      paint: { "line-color": light ? "#a7b4c7" : "#4a5d7c", "line-width": w(0.6, 3.5) }
    },
    { ...base, id: "w-house", type: "fill", "source-layer": "building", minzoom: 13, paint: { "fill-color": light ? "#b4bfcf" : "#3b4d6b" } }
  ];
}
function psLayers() {
  if (MODE !== "w" || ML.getSource("ps")) return;
  ML.addSource("ps", { type: "geojson", data: mlEmpty(), tolerance: 0.8, maxzoom: 14, attribution: "Trasy: © OpenStreetMap, OpenSkiMap" });
  const run = ["==", ["get", "t"], "r"],
    round = { "line-cap": "round", "line-join": "round" },
    w = (a, b, c) => ["interpolate", ["linear"], ["zoom"], 9, a * 0.55, 10.4, a, 13, b, 16, c];
  ML.addLayer({
    id: "ps-c",
    type: "line",
    source: "ps",
    minzoom: PS_FULL,
    filter: run,
    layout: round,
    paint: { "line-color": "#ffffff", "line-width": w(2.4, 6, 12) }
  });
  /* odhaczone: lekka błękitna poświata pod linią trasy */
  ML.addLayer({
    id: "ps-d",
    type: "line",
    source: "ps",
    minzoom: PS_FULL,
    filter: psDoneFilter(),
    layout: Object.assign({ visibility: psPaint ? "visible" : "none" }, round),
    paint: { "line-color": "#7cc4ff", "line-opacity": 0.55, "line-width": w(6, 12, 22) }
  });
  ML.addLayer({
    id: "ps-r",
    type: "line",
    source: "ps",
    minzoom: PS_Z,
    filter: run,
    layout: round,
    paint: { "line-color": ["match", ["get", "c"], 0, "#2fae66", 1, "#2b72e0", 2, "#e0392f", 3, "#1c2430", "#8a93a3"], "line-width": w(1.3, 3.6, 8) }
  });
  ML.addLayer({
    id: "ps-l",
    type: "line",
    source: "ps",
    minzoom: PS_FULL,
    filter: ["==", ["get", "t"], "l"],
    paint: { "line-color": "#4a5568", "line-width": w(0.8, 1.5, 2.5) }
  });
  ML.addLayer({
    id: "ps-s",
    type: "line",
    source: "ps",
    minzoom: 11.5,
    filter: ["==", ["get", "t"], "l"],
    paint: { "line-color": "#4a5568", "line-width": w(3, 5, 8), "line-dasharray": [0.15, 2.2] }
  });
  PS.sig = null;
  psLoad();
}
function psDecode(a) {
  const out = [];
  for (let i = 0, x = 0, y = 0; i < a.length; i += 2) out.push([(x += a[i]) / 1e5, (y += a[i + 1]) / 1e5]);
  return out;
}
/* p = skrót id ośrodka (tylko kraje alpejskie), k = klucz trasy (odcinki o tym samym numerze i kolorze to jedna trasa) */
function psFeature(t, c, a, n, p, m) {
  const xy = psDecode(a),
    props = { t, c, n: n || "", m: m || "" };
  if (p) props.k = p + "|" + (n ? n + "|" + c : xy[0].map(v => v.toFixed(4)).join());
  return { type: "Feature", properties: props, geometry: { type: "LineString", coordinates: xy } };
}
function psCell(k) {
  let p = PS.cells.get(k);
  if (!p) {
    p = fetch("pistes/" + k + ".json")
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(j => j.r.map(([c, a, n, p, m]) => psFeature("r", c, a, n, p, m)).concat(j.l.map(a => psFeature("l", 0, a))))
      .catch(() => {
        PS.cells.delete(k);
        return [];
      });
    PS.cells.set(k, p);
  }
  return p;
}
async function psLoad() {
  if (!ML || !ML.getSource("ps") || ML.getZoom() < PS_Z) return;
  if (!PS.idx) {
    PS.idx = fetch("pistes/index.json")
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(a => new Set(a))
      .catch(() => {
        PS.idx = null;
        return new Set();
      });
  }
  const idx = await PS.idx,
    b = ML.getBounds(),
    keys = [],
    cell = v => Math.floor(v / PS_CELL);
  for (let i = cell(b.getWest()) - 1; i <= cell(b.getEast()) + 1; i++)
    for (let j = cell(b.getSouth()) - 1; j <= cell(b.getNorth()) + 1; j++) if (idx.has(i + "_" + j)) keys.push(i + "_" + j);
  const sig = keys.join();
  if (sig === PS.sig) return;
  PS.sig = sig;
  const parts = await Promise.all(keys.map(psCell));
  if (sig !== PS.sig || !ML || !ML.getSource("ps")) return;
  ML.getSource("ps").setData({ type: "FeatureCollection", features: psShare(parts.flat()) });
}
/* w polu numer|nazwa bywa sam numer („12”, „3a”, „19, 13”) */
const psIsNum = s => /^\d[\d ,/]*[a-z]?$/i.test(s);
const psName = p => [p.m, p.n].find(s => s && !psIsNum(s)) || "";
/* nazwy dopisane ręcznie (brak w OSM): klucz = ośrodek|numer|kolor */
const PS_NAMES = { "78e5f98d|31|3": "Schwarze Schneide" };
/* nazwa bywa wpisana tylko na części odcinków: przenosimy ją na resztę o tym samym numerze i kolorze w tym ośrodku, ale tylko gdy jest jedna */
function psShare(F) {
  F.forEach(({ properties: p }) => {
    if (PS_NAMES[p.k]) p.m = PS_NAMES[p.k];
  });
  const M = new Map();
  F.forEach(({ properties: p }) => {
    const s = p.k && psIsNum(p.n) && psName(p);
    if (s) M.set(p.k, M.has(p.k) && M.get(p.k) !== s ? "" : s);
  });
  F.forEach(({ properties: p }) => {
    if (p.k && !psName(p) && M.get(p.k)) p.m = M.get(p.k);
  });
  return F;
}
/* „odhaczone trasy” (dla zabawy, nic się nie liczy): włączane z menu ⋮ ośrodka, odhaczone mają lekką poświatę */
let psPaint = false;
const psUndo = []; /* klucze przełączone w tym trybie, do cofania */
function psUndoDo() {
  const k = psUndo.pop();
  if (k === undefined) return;
  if (RUNS[k]) delete RUNS[k];
  else RUNS[k] = 1;
  scheduleSave();
  ML.setFilter("ps-d", psDoneFilter());
  psBrush();
}
const PS_CC = ["AT", "CH", "FR", "IT", "DE", "SI", "LI", "PL"]; /* jak ALPS w tools/pistes.py */
const psCan = r =>
  !!ML &&
  !RO &&
  MODE === "w" &&
  String(r.c)
    .split(",")
    .some(c => PS_CC.includes(c));
const psDoneFilter = () => ["in", ["coalesce", ["get", "k"], ""], ["literal", Object.keys(RUNS)]];
function psStart(r) {
  psPaint = true;
  psUndo.length = 0;
  psBrush();
  ML.flyTo({ center: [r.x, r.y], zoom: Math.max(ML.getZoom(), 12.3), duration: 900 });
  toast(tr("Stukaj w trasy, którymi już jechałeś"));
}
function psBrush() {
  if (!ML) return;
  if (MODE !== "w") psPaint = false;
  if (ML.getLayer("ps-d") && ML.getLayoutProperty("ps-d", "visibility") !== (psPaint ? "visible" : "none"))
    ML.setLayoutProperty("ps-d", "visibility", psPaint ? "visible" : "none");
  modeBar(
    psPaint
      ? {
          key: "ps",
          undo: psUndo.length ? psUndoDo : null,
          ok: "Gotowe",
          okFn: () => {
            psPaint = false;
            psBrush();
          }
        }
      : null,
    "ps"
  );
}
const psRunAt = pt =>
  ML.queryRenderedFeatures(
    [
      [pt.x - 11, pt.y - 11],
      [pt.x + 11, pt.y + 11]
    ],
    { layers: ["ps-r"] }
  ).find(x => x.properties.k);
/* przytrzymanie palca na trasie włącza tryb */
let psHeld = 0;
function psHoldBind() {
  let t = null,
    at = null;
  const stop = () => clearTimeout(t),
    down = e => {
      stop();
      if (psPaint || RO || MODE !== "w" || !ML.getLayer("ps-r") || ML.getZoom() < PS_Z) return;
      if (e.originalEvent.touches && e.originalEvent.touches.length > 1) return;
      at = e.point;
      t = setTimeout(() => {
        if (!psRunAt(at)) return;
        psPaint = true;
        psUndo.length = 0;
        psHeld = Date.now();
        psBrush();
        toast(tr("Stukaj w trasy, którymi już jechałeś"));
      }, 550);
    },
    move = e => at && Math.hypot(e.point.x - at.x, e.point.y - at.y) > 8 && stop();
  ML.on("mousedown", down);
  ML.on("touchstart", down);
  ML.on("mousemove", move);
  ML.on("touchmove", move);
  ["mouseup", "touchend", "touchcancel", "movestart", "zoomstart"].forEach(n => ML.on(n, stop));
}
/* dymek trasy: numer i nazwa z danych (OpenSkiMap) */
let psPop = null;
function psInfo(pt, ll) {
  if (MODE !== "w" || !ML.getLayer("ps-r") || ML.getZoom() < PS_Z) return false;
  const box = d => [
      [pt.x - d, pt.y - d],
      [pt.x + d, pt.y + d]
    ],
    dotL = ["pm-p", "pu-p"].filter(l => ML.getLayer(l));
  if (dotL.length && ML.queryRenderedFeatures(box(22), { layers: dotL }).length) return false; // kropka ośrodka ma pierwszeństwo
  const F = ML.queryRenderedFeatures(box(10), { layers: ["ps-r"] }),
    f = F.find(x => x.properties.n) || F[0];
  if (!f) return false;
  const { c, n } = f.properties,
    name = psName(f.properties),
    num = psIsNum(n) ? n : "",
    title = name ? name + (num ? ` (${num})` : "") : num || tr("Trasa bez numeru i nazwy");
  if (psPop) psPop.remove();
  psPop = new maplibregl.Popup({ offset: 8, closeButton: false, maxWidth: "200px", className: "hmpop tnp psp" })
    .setLngLat(ll)
    .setHTML(
      `<div class="tnpop"><div class="tnr"><span class="tnd" style="background:${["#2fae66", "#2b72e0", "#e0392f", "#1c2430"][c] || "#8a93a3"}"></span><b>${esc(title)}</b></div></div>`
    )
    .addTo(ML);
  return true;
}
/* true = stuknięcie zużyte (tryb odhaczania albo dymek trasy) */
function psTap(pt, ll) {
  if (Date.now() - psHeld < 900) return true; // puszczenie palca po przytrzymaniu
  if (!psPaint) return psInfo(pt, ll);
  if (MODE !== "w" || !ML.getLayer("ps-r") || ML.getZoom() < PS_Z) return false;
  const f = psRunAt(pt);
  if (f) {
    const k = f.properties.k;
    if (RUNS[k]) delete RUNS[k];
    else RUNS[k] = 1;
    psUndo.push(k);
    scheduleSave();
    ML.setFilter("ps-d", psDoneFilter());
    psBrush();
  }
  return true;
}
