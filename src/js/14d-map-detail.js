/* ---------- duża mapa po mocnym przybliżeniu: szczegółowy podkład (jak na mapce huba) i małe punkty szlaków ---------- */
const HK_IN = 10.8,
  HK_OUT = 10.3;
function mlDet() {
  if (!ML) return;
  const z = ML.getZoom(),
    on = mlDet.on ? z > HK_OUT : z >= HK_IN;
  if (on === !!mlDet.on) return;
  mlDet.on = on;
  if (!on && hkPop.p) hkPop.p.remove();
  mlTheme();
}
async function mlDetailStyle() {
  if (!mlDet._s) {
    const r = await fetch(window.__MLDETAIL || "https://tiles.openfreemap.org/styles/liberty");
    if (!r.ok) throw new Error(r.status);
    mlDet._s = await r.json();
  }
  const st = JSON.parse(JSON.stringify(mlDet._s)),
    src = st.sources || (st.sources = {});
  /* to samo źródło wektorowe co na małym przybliżeniu nazywa się "omt" (kafelki nie ładują się od nowa) */
  if (src.openmaptiles) {
    src.omt = src.openmaptiles;
    delete src.openmaptiles;
  }
  st.layers.forEach(l => {
    if (l.source === "openmaptiles") l.source = "omt";
  });
  src.vis = { type: "geojson", data: mlEmpty() };
  src.dem = {
    type: "raster-dem",
    tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
    encoding: "terrarium",
    tileSize: 512,
    maxzoom: 11,
    attribution: "Teren: Mapzen / AWS"
  };
  const at = st.layers.findIndex(l => l.type === "line" || l.type === "symbol");
  st.layers.splice(at < 0 ? st.layers.length : at, 0, {
    id: "hs",
    type: "hillshade",
    source: "dem",
    paint: { "hillshade-exaggeration": 0.35, "hillshade-shadow-color": "rgba(60,50,35,.5)", "hillshade-accent-color": "rgba(0,0,0,0)" }
  });
  mlStyle.C = { txt: "#1f2c42", halo: "#ffffff" };
  return st;
}
const hkList = r => (r.hikes || []).map((h, k) => [h, k]).filter(x => onMap(x[0]));
/* duża kropka znika, gdy większość szlaków huba ma swój punkt */
function hkHides(r) {
  if (!mlDet.on || MODE !== "s") return false;
  const n = hkList(r).length;
  return n > 0 && n * 2 >= (r.hikes || []).filter(h => h && !h.del && !isLink(h)).length;
}
const hkState = (rid, k) => {
  const v = visits[rid] || {};
  return v.done && v.done[k] ? "v" : v.hp && v.hp[k] ? "p" : "";
};
function hkLayers() {
  if (!mlDet.on) return;
  ML.addSource("hk", { type: "geojson", data: mlEmpty() });
  ML.addLayer({
    id: "hk-p",
    type: "circle",
    source: "hk",
    paint: {
      "circle-color": ["match", ["get", "d"], 0, "#2fbf87", 1, "#e8a93a", "#e0566a"],
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 10.5, 5, 13, 8.5],
      "circle-stroke-color": ["match", ["get", "s"], "p", "#e8a93a", "#ffffff"],
      "circle-stroke-width": ["match", ["get", "s"], "p", 3.5, "v", 2.5, 1.5]
    }
  });
  ML.addLayer({
    id: "hk-v",
    type: "symbol",
    source: "hk",
    filter: ["==", ["get", "s"], "v"],
    layout: { "text-field": "✓", "text-font": ["Noto Sans Bold"], "text-size": 11, "text-allow-overlap": true, "text-ignore-placement": true },
    paint: { "text-color": "#ffffff" }
  });
  ML.addLayer({
    id: "hk-l",
    type: "symbol",
    source: "hk",
    minzoom: 11.5,
    layout: {
      "text-field": ["get", "n"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 11.5,
      "text-variable-anchor": ["left", "right", "top", "bottom"],
      "text-radial-offset": 0.9,
      "text-max-width": 9
    },
    paint: { "text-color": "#1f2c42", "text-halo-color": "#ffffff", "text-halo-width": 1.6 }
  });
  hkData._sig = null;
}
function hkData() {
  if (!ML || !ML.getSource("hk")) return;
  const F = [];
  if (MODE === "s") {
    trasyLoad();
    dots.forEach(d => {
      if (!d._show) return;
      hkList(d.r).forEach(([h, k]) =>
        F.push({
          type: "Feature",
          geometry: { type: "Point", coordinates: h.ll },
          properties: { r: d.r.id, k, n: h.n, d: Math.max(0, DIFF.indexOf(h.d)), s: hkState(d.r.id, k) }
        })
      );
    });
  }
  const sig = F.map(f => f.properties.r + ":" + f.properties.k + f.properties.s).join("|");
  if (sig === hkData._sig) return;
  hkData._sig = sig;
  ML.getSource("hk").setData({ type: "FeatureCollection", features: F });
}
function hkTap(p) {
  if (!ML.getLayer("hk-p")) return false;
  const f = ML.queryRenderedFeatures(
    [
      [p.x - 14, p.y - 14],
      [p.x + 14, p.y + 14]
    ],
    { layers: ["hk-p"] }
  );
  if (!f.length) return false;
  const dist = x => {
      const q = ML.project(x.geometry.coordinates);
      return Math.hypot(q.x - p.x, q.y - p.y);
    },
    { r: rid, k } = f.sort((a, b) => dist(a) - dist(b))[0].properties;
  hkPop(rid, +k);
  return true;
}
function hkPop(rid, k) {
  const r = byId[rid],
    h = r && (r.hikes || [])[k];
  if (!h) return;
  if (hkPop.p) hkPop.p.remove();
  const pop = (hkPop.p = new maplibregl.Popup({ offset: 12, maxWidth: "280px", className: "hmpop", closeButton: false })
    .setLngLat(h.ll)
    .setHTML(hkPopHtml(rid, k, h.n))
    .addTo(ML));
  hkPopBind(
    pop,
    rid,
    k,
    () => {
      pop.remove();
      openSheet(rid);
      hkOpen.add(rid + ":" + k);
      renderSheet();
      const hd = document.querySelector('#sheet .hkhead[data-o="' + k + '"]');
      if (hd) hd.scrollIntoView({ block: "center" });
    },
    () => {
      pop.setHTML(hkPopHtml(rid, k, h.n));
      hkData();
    }
  );
}
/* dymek punktu (duża mapa i mapka huba): nazwa otwiera szczegóły, po prawej ikonki „byłem” i „planuję” */
function hkPopHtml(rid, k, title) {
  const h = byId[rid].hikes[k],
    s = hkState(rid, k),
    d = Math.max(0, DIFF.indexOf(h.d)),
    btn = (cls, on, label, path) =>
      `<button type="button" class="${cls}${on ? " on" : ""}" aria-label="${tr(label)}" title="${tr(label)}" aria-pressed="${on}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${path}</svg></button>`;
  return `<div class="hmpc"><div class="hmhd"><button type="button" class="hmgo">${esc(title)} ›</button>${
    RO ? "" : btn("hmv", s === "v", "Byłem", '<path d="M4 12.5l5 5L20 6.5"/>') + btn("hmw", s === "p", "Planuję", '<path d="M6 3h12v18l-6-4.5L6 21z"/>')
  }</div><span class="hkm"><span class="d${d} hdf">${esc(h.d || "")}</span>${h.t ? `<span class="hkti">${IC.clock}${esc(h.t)}</span>` : ""}</span>${h.o ? `<p>${esc(descTr(h.o) || h.o)}</p>` : ""}${h.sk ? `<p class="hmsk">${esc(h.sk)}</p>` : ""}</div>`;
}
function hkPopBind(pop, rid, k, onGo, onChange) {
  const el = pop.getElement();
  el.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    if (b.classList.contains("hmgo")) return onGo();
    const fn = b.classList.contains("hmv") ? toggleHike : b.classList.contains("hmw") ? togglePlanHike : null;
    if (!fn) return;
    const old = curId;
    curId = rid;
    try {
      fn(k);
    } finally {
      curId = old;
    }
    if (old != null) renderSheet();
    onChange();
  };
}
