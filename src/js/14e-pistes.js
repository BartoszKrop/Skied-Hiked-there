/* ---------- zima, z bliska: własne trasy i wyciągi (pistes/*.json z tools/pistes.py), bez napisów i ikon ---------- */
const PS_Z = 10.4,
  PS_CELL = 0.25,
  PS = { idx: null, cells: new Map() };
/* zimowy podkład z bliska: ostre kształty (las, drogi, potoki, budynki), żeby sama rozmyta rzeźba nie była tłem pod trasami */
function winterNear(light) {
  const base = { source: "omt", minzoom: 10.4 },
    w = (a, b) => ["interpolate", ["linear"], ["zoom"], 10.4, a, 15, b];
  return [
    {
      ...base,
      id: "w-wood",
      type: "fill",
      "source-layer": "landcover",
      filter: ["==", ["get", "class"], "wood"],
      paint: { "fill-color": light ? "#8fa9ae" : "#2b4a52", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 10.4, 0, 11.4, 0.45] }
    },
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
  ML.addSource("ps", { type: "geojson", data: mlEmpty(), attribution: "Trasy: © OpenStreetMap, OpenSkiMap" });
  const run = ["==", ["get", "t"], "r"],
    round = { "line-cap": "round", "line-join": "round" },
    w = (a, b, c) => ["interpolate", ["linear"], ["zoom"], 10.4, a, 13, b, 16, c];
  ML.addLayer({
    id: "ps-c",
    type: "line",
    source: "ps",
    minzoom: PS_Z,
    filter: run,
    layout: round,
    paint: { "line-color": "#ffffff", "line-width": w(2.4, 6, 12) }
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
    minzoom: PS_Z,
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
function psFeature(t, c, a, n, p) {
  const xy = psDecode(a),
    props = { t, c };
  if (p) props.k = p + "|" + (n ? n + "|" + c : xy[0].map(v => v.toFixed(4)).join());
  return { type: "Feature", properties: props, geometry: { type: "LineString", coordinates: xy } };
}
function psCell(k) {
  let p = PS.cells.get(k);
  if (!p) {
    p = fetch("pistes/" + k + ".json")
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(j => j.r.map(([c, a, n, p]) => psFeature("r", c, a, n, p)).concat(j.l.map(a => psFeature("l", 0, a))))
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
  ML.getSource("ps").setData({ type: "FeatureCollection", features: parts.flat() });
}
/* „kolorowanie” przejechanych tras (dla zabawy, nic się nie liczy): przy włączonym pędzlu przejechane bledną */
let psPaint = false;
function psFade() {
  if (!ML || !ML.getLayer("ps-r")) return;
  const op = psPaint && MODE === "w" ? ["case", ["in", ["coalesce", ["get", "k"], ""], ["literal", Object.keys(RUNS)]], 0.2, 1] : 1;
  ML.setPaintProperty("ps-r", "line-opacity", op);
  ML.setPaintProperty("ps-c", "line-opacity", op);
}
function psBrush() {
  if (!ML) return;
  let b = document.getElementById("psbrush");
  if (!b) {
    b = document.createElement("button");
    b.id = "psbrush";
    b.type = "button";
    b.textContent = "🖌️";
    b.title = tr("Zaznacz przejechane trasy");
    b.setAttribute("aria-label", b.title);
    b.onclick = e => {
      e.stopPropagation();
      psPaint = !psPaint;
      psBrush();
      if (psPaint) toast(tr("Stukaj w trasy, którymi już jechałeś"));
    };
    ML.getContainer().appendChild(b);
  }
  const can = !RO && MODE === "w" && ML.getZoom() >= PS_Z && !!ML.getLayer("ps-r") && ML.queryRenderedFeatures({ layers: ["ps-r"] }).some(f => f.properties.k);
  if (!can && MODE !== "w") psPaint = false;
  b.hidden = !can;
  b.setAttribute("aria-pressed", psPaint);
  psFade();
}
/* true = stuknięcie zużyte przez pędzel */
function psTap(pt) {
  const b = document.getElementById("psbrush");
  if (!psPaint || !b || b.hidden) return false;
  const f = ML.queryRenderedFeatures(
    [
      [pt.x - 11, pt.y - 11],
      [pt.x + 11, pt.y + 11]
    ],
    { layers: ["ps-r"] }
  ).find(x => x.properties.k);
  if (f) {
    const k = f.properties.k;
    if (RUNS[k]) delete RUNS[k];
    else RUNS[k] = 1;
    scheduleSave();
    psFade();
  }
  return true;
}
