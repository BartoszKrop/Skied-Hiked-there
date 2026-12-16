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
/* Lato: od progu pinezki szlaków i szczegółowy podkład; zimą zostaje zimowy styl z własnymi trasami (14e-pistes.js) */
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
/* dokładna mapa w kolorach aplikacji (letni piasek / ciemny brąz) zamiast jaskrawego „liberty” */
function detColors(st, light) {
  const C = light
    ? {
        bg: "#f1e7d2",
        wood: "#d6d3ae",
        grass: "#e7ddb8",
        sand: "#eeddb0",
        ice: "#ffffff",
        town: "#ebdfc6",
        house: "#ddcbaa",
        water: "#a9cbd6",
        road: "#fffaf0",
        main: "#f3d9a4",
        edge: "#cdb791",
        path: "#9c7c52",
        rail: "#b6a382",
        bnd: "rgba(120,80,40,.6)",
        txt: "#3b2a1c",
        dim: "#7a6446",
        wlab: "#2f6f8e",
        halo: "#f6eedc",
        sh: "rgba(92,58,24,.42)",
        hi: "rgba(255,244,214,.5)"
      }
    : {
        bg: "#18130d",
        wood: "#232414",
        grass: "#221d11",
        sand: "#2b2316",
        ice: "#4a443a",
        town: "#1f1810",
        house: "#2d2418",
        water: "#1a3c48",
        road: "#4a3d2b",
        main: "#6b5332",
        edge: "#100c08",
        path: "#8d7450",
        rail: "#4f4434",
        bnd: "rgba(240,190,130,.45)",
        txt: "#f6efe4",
        dim: "#b39b78",
        wlab: "#7fb9cf",
        halo: "#18130d",
        sh: "rgba(0,0,0,.6)",
        hi: "rgba(255,196,120,.16)"
      };
  st.layers = st.layers.filter(l => l.type !== "raster" && l.id !== "road_area_pattern");
  st.layers.forEach(l => {
    const id = l.id,
      sl = l["source-layer"] || "",
      p = (l.paint = { ...l.paint });
    if (l.type === "background") p["background-color"] = C.bg;
    else if (l.type === "hillshade") Object.assign(p, { "hillshade-shadow-color": C.sh, "hillshade-highlight-color": C.hi });
    else if (l.type === "fill" && sl) {
      delete p["fill-pattern"];
      delete p["fill-outline-color"];
      p["fill-color"] =
        sl === "water"
          ? C.water
          : /wood|park|cemetery/.test(id)
            ? C.wood
            : /grass|wetland|pitch|track/.test(id)
              ? C.grass
              : /ice/.test(id)
                ? C.ice
                : /sand/.test(id)
                  ? C.sand
                  : sl === "building"
                    ? C.house
                    : C.town;
      if (sl === "park") p["fill-opacity"] = 0.45;
    } else if (l.type === "fill-extrusion") p["fill-extrusion-color"] = C.house;
    else if (l.type === "line") {
      delete p["line-pattern"];
      p["line-color"] =
        sl === "waterway"
          ? C.water
          : sl === "park"
            ? C.wood
            : sl === "boundary"
              ? C.bnd
              : /casing/.test(id)
                ? C.edge
                : /path/.test(id)
                  ? C.path
                  : /rail/.test(id)
                    ? C.rail
                    : /motorway|trunk|primary|secondary/.test(id)
                      ? C.main
                      : C.road;
    } else if (l.type === "symbol") {
      p["text-color"] = /water/.test(sl) ? C.wlab : /transportation|^poi|^place/.test(sl) ? C.dim : C.txt;
      p["text-halo-color"] = C.halo;
      p["text-halo-width"] = 1.4;
    }
  });
  return C;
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
    maxzoom: 13,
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
  hkClean(st);
  /* kraje, w których byłeś (jak na zwykłej mapie, tylko z daleka) */
  st.layers.splice(1, 0, {
    id: "vis",
    type: "fill",
    source: "vis",
    maxzoom: 6.5,
    paint: { "fill-color": "#a58a66", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 3.5, 0.17, 6.5, 0] }
  });
  const C = detColors(st, document.body.classList.contains("light"));
  mlStyle.C = { txt: C.txt, halo: C.halo };
  return st;
}
const hkList = r => (r.hikes || []).map((h, k) => [h, k]).filter(x => onMap(x[0]));
/* kropki jak u hubów: kolor mówi tylko o statusie (legenda) */
function hkImages() {
  [
    ["hk-n", "#7aa8ff"],
    ["hk-v", "#38e0a0"],
    ["hk-p", "#ffc65c"]
  ].forEach(([id, col]) => {
    if (ML.hasImage(id)) return;
    const c = document.createElement("canvas");
    c.width = c.height = 40;
    const x = c.getContext("2d");
    x.shadowColor = "rgba(0,0,0,.35)";
    x.shadowBlur = 4;
    x.shadowOffsetY = 1;
    x.fillStyle = col;
    x.beginPath();
    x.arc(20, 20, 14, 0, 7);
    x.fill();
    x.shadowColor = "transparent";
    x.lineWidth = 3.5;
    x.strokeStyle = "#fff";
    x.stroke();
    ML.addImage(id, x.getImageData(0, 0, 40, 40), { pixelRatio: 2 });
  });
}
/* podkład bez tłumu: bez ikonek sklepów itp.; nazwa miejsca, które ma własną pinezkę, znika z podkładu */
function hkClean(st) {
  /* bez nazw państw i regionów; miejscowości dopiero z bardzo bliska i przygaszone, żeby nie udawały szlaków; bez nazw i numerów dróg */
  st.layers = st.layers.filter(l => !/^(poi_r|label_country|label_state|road_shield|highway-shield|highway-name-(major|minor))/.test(l.id));
  st.layers.forEach(l => {
    if (l.type !== "symbol" || !/^label_(city|town|village|other)/.test(l.id)) return;
    l.minzoom = 13;
    l.paint = { ...l.paint, "text-color": "#8a8578", "text-opacity": 0.85 };
    l.layout = { ...l.layout, "text-size": 11 };
    delete l.layout["icon-image"];
  });
  if (!mlDet.on) return;
  const c = ML.getCenter(),
    /* tylko huby w okolicy widoku: lista tysięcy nazw przy każdym napisie przycinała telefon */
    near = R.filter(r => Math.abs(r.x - c.lng) < 1.5 && Math.abs(r.y - c.lat) < 1),
    names = [...new Set(near.flatMap(r => hkList(r).map(x => x[0].n)))];
  if (!names.length) return;
  st.layers.forEach(l => {
    const t = l.type === "symbol" && l.layout && l.layout["text-field"];
    if (Array.isArray(t)) l.layout["text-field"] = ["case", ["in", ["coalesce", ["get", "name:latin"], ["get", "name"], ""], ["literal", names]], "", t];
  });
}
/* z bliska kropka huba znika, gdy ma choć jeden własny punkt na mapie (hub to tylko zgrupowanie) */
const hkHides = r => !!mlDet.on && MODE === "s" && hkList(r).length > 0;
const hkState = (rid, k) => {
  const v = visits[rid] || {};
  return v.done && v.done[k] ? "v" : v.hp && v.hp[k] ? "p" : "";
};
function hkLayers() {
  if (!mlDet.on) return;
  ML.addSource("hk", { type: "geojson", data: mlEmpty() });
  hkImages();
  /* kropka i nazwa zawsze razem: gdy brak miejsca, punkt pojawia się dopiero po przybliżeniu (nie ma kropek bez nazwy) */
  ML.addLayer({
    id: "hk-p",
    type: "symbol",
    source: "hk",
    layout: {
      "icon-image": ["match", ["get", "s"], "v", "hk-v", "p", "hk-p", "hk-n"],
      "icon-padding": 1,
      "symbol-sort-key": ["match", ["get", "s"], "v", 0, "p", 1, 2],
      "text-field": ["get", "n"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 12.5,
      "text-variable-anchor": ["top", "bottom", "left", "right"],
      "text-radial-offset": 0.8,
      "text-padding": 1,
      "text-max-width": 9
    },
    paint: { "text-color": "#1f2c42", "text-halo-color": "#ffffff", "text-halo-width": 1.7 }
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
