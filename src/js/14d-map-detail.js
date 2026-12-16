/* ---------- duża mapa po mocnym przybliżeniu: szczegółowy podkład (jak na mapce huba) i małe punkty szlaków ---------- */
/* Próg przełączenia zależy od miejsca: hub z punktami daleko od siebie (np. Interlaken) przełącza się z dalszego widoku. */
const HK_DEF = 9.8,
  HK_HYS = 0.5,
  HK_SPREAD = new Map();
function hkZoom() {
  const c = ML.getContainer(),
    w = c.clientWidth || 390,
    mid = [w / 2, (c.clientHeight || 600) / 2];
  let best = null;
  dots.forEach(d => {
    if (!d._show || !d.r.hikes) return;
    const p = ML.project([d.r.x, d.r.y]),
      dist = Math.hypot(p.x - mid[0], p.y - mid[1]);
    if (dist < w * 0.8 && (!best || dist < best.dist) && hkList(d.r).length > 1) best = { r: d.r, dist };
  });
  if (!best) return HK_DEF;
  const r = best.r;
  let km = HK_SPREAD.get(r.id);
  if (km == null) {
    trasyLoad();
    const k = Math.cos((r.y * Math.PI) / 180),
      all = hkList(r)
        .map(([h]) => Math.hypot((h.ll[0] - r.x) * k, h.ll[1] - r.y) * 111)
        .sort((a, b) => a - b);
    HK_SPREAD.set(r.id, (km = all[Math.floor((all.length - 1) * 0.8)] || 5));
  }
  /* zoom, przy którym 80% punktów huba mieści się na szerokość ekranu, z zapasem */
  const z = Math.log2((40075 * Math.cos((r.y * Math.PI) / 180) * w) / (512 * 2 * Math.max(km, 1))) - 0.5;
  return Math.min(10.2, Math.max(8.8, z));
}
/* Lato: od progu pinezki szlaków i szczegółowy podkład; zimą zostaje zimowy styl z trasami narciarskimi (w mlStyle) */
const mlDetWant = () => MODE === "s" && ML.getZoom() >= hkZoom() - (mlDet.on ? HK_HYS : 0);
/* ustawienie „Szczegółowa mapa: cały czas” (tylko lato) */
const detAlways = () => {
  try {
    return localStorage.getItem("skibeen.mapdet") === "1";
  } catch (e) {
    return false;
  }
};
const detBase = () => MODE === "s" && (!!mlDet.on || detAlways());
function mlDet() {
  if (!ML || mlDetWant() === !!mlDet.on) return;
  if (mlDet.on && hkPop.p) hkPop.p.remove();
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
  trasyLoad();
  if (mlDet.on) hkClean(st);
  else st.layers = st.layers.filter(l => !/^poi_r/.test(l.id));
  /* kraje, w których byłeś (jak na zwykłej mapie, tylko z daleka) */
  st.layers.splice(1, 0, {
    id: "vis",
    type: "fill",
    source: "vis",
    maxzoom: 6.5,
    paint: { "fill-color": "#a58a66", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 3.5, 0.17, 6.5, 0] }
  });
  mlStyle.C = { txt: "#1f2c42", halo: "#ffffff" };
  return st;
}
const hkList = r => (r.hikes || []).map((h, k) => [h, k]).filter(x => onMap(x[0]));
/* pinezka 30×38 px: niebieska = nie byłem, zielona z ✓ = byłem, pomarańczowa z zakładką = planuję */
function hkImages() {
  [
    ["hk-n", "#3f74e0", null],
    ["hk-v", "#1d9e5f", "M9 15.5l4 4l8-9"],
    ["hk-p", "#e8940c", "M10.5 9.5h9v12l-4.5-3.5l-4.5 3.5z"]
  ].forEach(([id, col, mark]) => {
    if (ML.hasImage(id)) return;
    const c = document.createElement("canvas");
    c.width = 72;
    c.height = 84;
    const x = c.getContext("2d");
    x.scale(2, 2);
    x.translate(3, 2);
    const pin = new Path2D("M15 38C11 31 1 24.5 1 15a14 14 0 0 1 28 0C29 24.5 19 31 15 38z");
    x.shadowColor = "rgba(0,0,0,.45)";
    x.shadowBlur = 6;
    x.shadowOffsetY = 2;
    x.fillStyle = col;
    x.fill(pin);
    x.shadowColor = "transparent";
    x.lineWidth = 2.5;
    x.strokeStyle = "#fff";
    x.stroke(pin);
    if (mark) {
      const p = new Path2D(mark);
      x.lineCap = x.lineJoin = "round";
      if (id === "hk-v") {
        x.lineWidth = 3.4;
        x.stroke(p);
      } else {
        x.fillStyle = "#fff";
        x.fill(p);
      }
    } else {
      x.fillStyle = "#fff";
      x.beginPath();
      x.arc(15, 15, 5, 0, 7);
      x.fill();
    }
    ML.addImage(id, x.getImageData(0, 0, 72, 84), { pixelRatio: 2 });
  });
}
/* podkład bez tłumu: bez ikonek sklepów itp.; nazwa miejsca, które ma własną pinezkę, znika z podkładu */
function hkClean(st) {
  st.layers = st.layers.filter(l => !/^poi_r/.test(l.id));
  if (MODE !== "s") return;
  const names = [...new Set(R.flatMap(r => hkList(r).map(x => x[0].n)))];
  if (!names.length) return;
  st.layers.forEach(l => {
    const t = l.type === "symbol" && l.layout && l.layout["text-field"];
    if (Array.isArray(t)) l.layout["text-field"] = ["case", ["in", ["coalesce", ["get", "name:latin"], ["get", "name"], ""], ["literal", names]], "", t];
  });
}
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
  hkImages();
  /* niewidoczny "klocek" pod pinezką: napisy i ikonki podkładu w pobliżu punktu same znikają */
  ML.addLayer({
    id: "hk-b",
    type: "symbol",
    source: "hk",
    layout: { "icon-image": "blk", "icon-size": 24, "icon-offset": [0, -0.7], "icon-allow-overlap": true },
    paint: { "icon-opacity": 0 }
  });
  /* kształt i kolor mówią tylko o statusie (jak legenda); trudność jest w dymku */
  ML.addLayer({
    id: "hk-p",
    type: "symbol",
    source: "hk",
    layout: {
      "icon-image": ["match", ["get", "s"], "v", "hk-v", "p", "hk-p", "hk-n"],
      "icon-size": ["interpolate", ["linear"], ["zoom"], 9.3, 0.7, 11, 0.9, 13, 1.05],
      "icon-anchor": "bottom",
      "icon-allow-overlap": true,
      "symbol-sort-key": ["match", ["get", "s"], "v", 0, "p", 1, 2],
      "text-field": ["step", ["zoom"], "", 10.6, ["get", "n"]],
      "text-optional": true,
      "text-font": ["Noto Sans Bold"],
      "text-size": 12.5,
      "text-variable-anchor-offset": ["top", [0, 0.25], "left", [1.3, -1.45], "right", [-1.3, -1.45]],
      "text-max-width": 9
    },
    paint: { "text-color": "#14202f", "text-halo-color": "#ffffff", "text-halo-width": 2.2 }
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
      [p.x - 12, p.y - 12],
      [p.x + 12, p.y + 12]
    ],
    { layers: ["hk-p"] }
  );
  if (!f.length) return false;
  const dist = x => {
      const q = ML.project(x.geometry.coordinates);
      return Math.hypot(q.x - p.x, q.y - 22 - p.y);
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
  const pop = (hkPop.p = new maplibregl.Popup({ offset: 34, maxWidth: "280px", className: "hmpop", closeButton: false })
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
