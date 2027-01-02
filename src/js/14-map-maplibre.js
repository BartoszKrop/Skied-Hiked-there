/* ---------- nowa mapa (test): MapLibre + OpenFreeMap + cieniowanie gór ---------- */
function mlRdy() {
  window.__mapRdy = 1;
  try {
    if (window.__spl && __spl.map) __spl.map();
  } catch (e) {}
}
let ML = null,
  mlOn = true;
try {
  mlOn = localStorage.getItem("skibeen.ml") !== "0";
} catch (e) {}
const ML_SRC = "lib/maplibre-gl-5.24.2"; // własna kopia (lib/): stała wersja, z cache service workera działa bez sieci
function mlLoad() {
  if (window.maplibregl) return Promise.resolve();
  if (mlLoad._p) return mlLoad._p;
  mlLoad._p = new Promise((res, rej) => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = ML_SRC + ".css";
    document.head.append(l);
    const sc = document.createElement("script");
    sc.src = ML_SRC + ".js";
    sc.onload = res;
    sc.onerror = () => {
      mlLoad._p = null;
      rej(new Error("maplibre"));
    };
    document.head.append(sc);
  });
  return mlLoad._p;
}
if (mlOn) {
  try {
    mlLoad().catch(() => {});
  } catch (e) {}
} else mlRdy();
async function mlStyle() {
  if (mlDet.on) {
    try {
      return await mlDetailStyle();
    } catch (e) {
      mlDet.on = false;
    }
  }
  const light = document.body.classList.contains("light"),
    sum = document.body.classList.contains("summer");
  let src = { type: "vector", url: "https://tiles.openfreemap.org/planet" },
    glyphs = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
  if (!mlStyle._b) {
    try {
      const c = JSON.parse(localStorage.getItem("skibeen.mlb") || "null");
      if (c && c.t > Date.now() - 864e5 && c.b && c.b.src) {
        mlStyle._b = c.b;
      }
    } catch (e) {}
  }
  if (!mlStyle._b) {
    try {
      const st = await (await fetch(window.__MLSTYLE || "https://tiles.openfreemap.org/styles/positron")).json();
      const k = Object.keys(st.sources || {}).find(k => st.sources[k].type === "vector");
      mlStyle._b = { src: k ? st.sources[k] : src, glyphs: st.glyphs || glyphs };
      try {
        localStorage.setItem("skibeen.mlb", JSON.stringify({ t: Date.now(), b: mlStyle._b }));
      } catch (e) {}
    } catch (e) {
      mlStyle._b = { src, glyphs };
    }
  }
  src = mlStyle._b.src;
  glyphs = mlStyle._b.glyphs;
  const C = sum
    ? light
      ? {
          bg: "#f1e7d2",
          wlab: "#2f6f8e",
          water: "#a9cbd6",
          ice: "#ffffff",
          wood: "rgba(128,138,86,.26)",
          grass: "rgba(200,168,108,.18)",
          bnd: "rgba(120,80,40,.78)",
          lab: "#7a6446",
          halo: "#f1e7d2",
          sh: "rgba(92,58,24,.5)",
          hi: "rgba(255,244,214,.55)",
          txt: "#3b2a1c"
        }
      : {
          bg: "#18130d",
          wlab: "#7fb9cf",
          water: "#1a3c48",
          ice: "rgba(255,238,210,.26)",
          wood: "rgba(120,112,64,.22)",
          grass: "rgba(170,130,72,.1)",
          bnd: "rgba(240,190,130,.52)",
          lab: "#b39b78",
          halo: "#18130d",
          sh: "rgba(0,0,0,.62)",
          hi: "rgba(255,196,120,.17)",
          txt: "#f6efe4"
        }
    : light
      ? {
          bg: "#e8eef5",
          wlab: "#2d5f93",
          water: "#9fc3e4",
          ice: "#ffffff",
          icel: "rgba(70,110,160,.55)",
          wood: "rgba(112,140,152,.24)",
          grass: "rgba(0,0,0,0)",
          bnd: "rgba(50,70,105,.78)",
          lab: "#44556f",
          halo: "#eef3f9",
          sh: "rgba(58,86,130,.52)",
          hi: "rgba(255,255,255,.75)",
          txt: "#1f2c42"
        }
      : {
          bg: "#152238",
          wlab: "#8cc0ea",
          water: "#164a6e",
          ice: "rgba(220,235,255,.22)",
          wood: "rgba(72,104,128,.22)",
          grass: "rgba(0,0,0,0)",
          bnd: "rgba(190,208,235,.52)",
          lab: "#8193b0",
          halo: "#152238",
          sh: "rgba(0,0,0,.42)",
          hi: "rgba(160,195,240,.26)",
          txt: "#dbe6f7"
        };
  mlStyle.C = C;
  const F = ["Noto Sans Regular"];
  return {
    version: 8,
    glyphs,
    sources: {
      vis: { type: "geojson", data: mlEmpty(), tolerance: 0.2 },
      omt: src,
      dem: { ...DEM_SRC }
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": C.bg } },
      {
        id: "vis",
        type: "fill",
        source: "vis",
        maxzoom: 6.5,
        paint: {
          "fill-color": cmPaint(light, sum).color,
          "fill-opacity": cmPaint(light, sum).opacity
        }
      },
      { id: "far-water", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": C.water } },
      {
        id: "hs",
        type: "hillshade",
        source: "dem",
        minzoom: 7,
        paint: {
          "hillshade-exaggeration": [
            "interpolate",
            ["linear"],
            ["zoom"],
            7,
            0,
            8.5,
            light && !sum ? 0.5 : 0.3,
            11,
            light && !sum ? 0.7 : 0.5,
            13.5,
            light && !sum ? 0.5 : 0.48
          ],
          "hillshade-shadow-color": C.sh,
          "hillshade-highlight-color": C.hi,
          "hillshade-accent-color": "rgba(0,0,0,0)"
        }
      },
      ...(sum ? [] : winterNear(light)),
      {
        id: "bnd",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        filter: ["all", ["<=", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": C.bnd, "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.6, 8, 1.4] }
      },
      {
        id: "city",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 5,
        filter: [
          "any",
          ["all", ["==", ["get", "class"], "city"], ["==", ["get", "capital"], 2]],
          ["all", ["==", ["get", "class"], "city"], ["<=", ["coalesce", ["get", "rank"], 99], ["step", ["zoom"], 4, 6.5, 5, 8, 7, 9.5, 99]]],
          ["all", ["==", ["get", "class"], "town"], [">=", ["zoom"], 10.5]]
        ],
        layout: {
          "text-field": ["coalesce", ["get", "name:" + (LANG === "pl" ? "pl" : LANG)], ["get", "name:latin"], ["get", "name"]],
          "text-font": F,
          "text-size": 11,
          "text-max-width": 8
        },
        paint: { "text-color": C.lab, "text-halo-color": C.halo, "text-halo-width": 1.2, "text-opacity": 0.8 }
      },
      {
        id: "wname",
        type: "symbol",
        source: "omt",
        "source-layer": "water_name",
        minzoom: 2.5,
        filter: ["all", ["!=", ["get", "class"], "river"], ["==", ["geometry-type"], "Point"]],
        layout: {
          "text-field": ["coalesce", ["get", "name:" + LANG], ["get", "name:latin"], ["get", "name"]],
          "text-font": ["Noto Sans Italic"],
          "text-size": ["step", ["zoom"], 11, 8, 13],
          "text-letter-spacing": 0.04,
          "text-max-width": 7,
          "text-padding": 1,
          "text-max-angle": 70
        },
        paint: { "text-color": C.wlab, "text-halo-color": C.halo, "text-halo-width": 1.3 }
      },
      {
        id: "wnamel",
        type: "symbol",
        source: "omt",
        "source-layer": "water_name",
        minzoom: 2.5,
        filter: ["all", ["!=", ["get", "class"], "river"], ["==", ["geometry-type"], "LineString"]],
        layout: {
          "symbol-placement": "line-center",
          "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
          "text-font": ["Noto Sans Italic"],
          "text-size": ["step", ["zoom"], 11, 8, 13],
          "text-letter-spacing": 0.04,
          "text-max-width": 7,
          "text-padding": 1,
          "text-max-angle": 70
        },
        paint: { "text-color": C.wlab, "text-halo-color": C.halo, "text-halo-width": 1.3 }
      },
      {
        id: "peak",
        type: "symbol",
        source: "omt",
        "source-layer": "mountain_peak",
        minzoom: 12.5,
        layout: { "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]], "text-font": F, "text-size": 11, "text-offset": [0, 0.6] },
        paint: { "text-color": C.lab, "text-halo-color": C.halo, "text-halo-width": 1.2 }
      },
      {
        id: "country",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        maxzoom: 6,
        filter: ["==", ["get", "class"], "country"],
        layout: {
          "text-field": ["coalesce", ["get", "name:" + (LANG === "pl" ? "pl" : LANG)], ["get", "name:latin"], ["get", "name"]],
          "text-font": F,
          "text-size": 11,
          "text-transform": "uppercase",
          "text-letter-spacing": 0.12
        },
        paint: { "text-color": C.lab, "text-halo-color": C.halo, "text-halo-width": 1.2 }
      }
    ]
  };
}
/* w czasie ruchu mapy: nagłówek stoi, a przyciski na mapie bez rozmycia tła (liczone od nowa w każdej klatce, najdroższe na telefonie) */
function mlMoving(on) {
  fxHold(on);
  clearTimeout(mlMoving.t);
  const set = v => [$("mapwrap"), $("fabx")].forEach(e => e && e.classList.toggle("mvg", v));
  if (on) set(true);
  else mlMoving.t = setTimeout(set, 180, false);
}
const mlEmpty = () => ({ type: "FeatureCollection", features: [] });
/* pigułka śniegu jako obrazek w kolorze stopnia, rysowana raz na liczbę (piksele pamiętane, bo każdy nowy styl gubi obrazki) */
const SNI = new Map();
function snowFeature(d) {
  const n = d._snow,
    t = snowTier(n),
    txt = snowTxt(n),
    img = "sn|" + t + "|" + txt;
  if (!ML.hasImage(img)) {
    const k = 3;
    if (!SNI.has(img)) {
      const w = Math.round(txt.length * 7.2 + 15),
        h = 23,
        g = document.createElement("canvas").getContext("2d", { willReadFrequently: true }),
        box = (e, c) => {
          g.beginPath();
          g.roundRect(e, e, w - 2 * e, h - 2 * e, h / 2 - e);
          g.fillStyle = c;
          g.fill();
        };
      g.canvas.width = w * k;
      g.canvas.height = h * k;
      g.scale(k, k);
      box(0.4, "rgba(16,36,74,.28)");
      box(1.2, "#fff");
      box(2.7, SNOW_BG[t]);
      g.fillStyle = SNOW_FG[t];
      g.font = "700 13px " + getComputedStyle(document.body).fontFamily;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(txt, w / 2, h / 2 + 0.7);
      SNI.set(img, g.getImageData(0, 0, w * k, h * k));
    }
    ML.addImage(img, SNI.get(img), { pixelRatio: k });
  }
  return { type: "Feature", geometry: { type: "Point", coordinates: [d.r.x, d.r.y] }, properties: { id: d.r.id, img, o: d._sel ? -1e6 : -n } };
}
function mlData(noHeavy) {
  if (!ML || !ML.getSource("pm")) return;
  try {
    mlRoute();
  } catch (e) {}
  try {
    rtBar();
  } catch (e) {}
  if (!noHeavy)
    try {
      vbHeavy(true);
    } catch (e) {}
  const on = [],
    off = [],
    sn = [],
    sg = [];
  try {
    hkData();
  } catch (e) {}
  dots.forEach(d => {
    if (!d._show || hkHides(d.r)) return;
    sg.push(d.r.id + (d._col || "") + (d._sel ? "s" : "") + (d._on ? "o" : "") + (d._snow ?? ""));
    if (d._snow) sn.push(snowFeature(d));
    const f = {
      type: "Feature",
      geometry: { type: "Point", coordinates: [d.r.x, d.r.y] },
      properties: { id: d.r.id, n: mname(d.r), col: d._col || "#7aa8ff", sel: d._sel ? 1 : 0, k: Math.min(+d.r.k || 0, 900), pr: d._sel ? 3 : d._on ? 2 : 0 }
    };
    if (snowMode) f.properties.sc = d._col; // wszystkie jednakowe, w kolorze śniegu
    (d._sel || (d._on && !snowMode) ? on : off).push(f);
  });
  const sig = sg.join("|") + (showNames ? "N" : "n") + (typeof LANG !== "undefined" ? LANG : "") + (mlDet.on ? "D" : "") + (snowMode ? snowKind + snowDay : "");
  /* te same dane w tym samym źródle: nic do wysłania (po podmianie stylu źródło jest nowe) */
  if (sig === mlData._sig && mlData._src === ML.getSource("pm") && ML.getLayer("pm-p")) return;
  mlData._sig = sig;
  mlData._src = ML.getSource("pm");
  ML.getSource("pm").setData({ type: "FeatureCollection", features: on });
  ML.getSource("pu").setData({ type: "FeatureCollection", features: off });
  if (ML.getSource("sn")) ML.getSource("sn").setData({ type: "FeatureCollection", features: sn });
  ["pm-l", "pu-l"].forEach(l => {
    if (ML.getLayer(l)) ML.setLayoutProperty(l, "visibility", showNames ? "visible" : "none");
  });
}
/* ikonki na mapę: rysowane raz i pamiętane (po każdej podmianie stylu potrzebne od nowa, a odczyt płótna z karty graficznej przycinał telefon) */
const ICOS = new Map();
function mapIco(id, size, ratio, paint) {
  if (ML.hasImage(id)) return;
  if (!ICOS.has(id)) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d", { willReadFrequently: true });
    paint(g);
    ICOS.set(id, g.getImageData(0, 0, size, size));
  }
  ML.addImage(id, new ImageData(new Uint8ClampedArray(ICOS.get(id).data), size, size), { pixelRatio: ratio });
}
function mlLayers() {
  mlData._sig = "";
  mlRoute._s = "";
  mlCountries._s = "";
  setTimeout(mlCountries, 0);
  const C = mlStyle.C || {},
    halo = C.halo || "#0d1726",
    txt = C.txt || "#dbe6f7",
    F = ["Noto Sans Regular"];
  ML.addSource("pu", { type: "geojson", data: mlEmpty() });
  ML.addSource("pm", { type: "geojson", data: mlEmpty() });
  const zr = (a, b, c) => ["interpolate", ["linear"], ["zoom"], 3, a, 7, b, 10, c];
  const srt = ["-", 0, ["+", ["*", ["get", "pr"], 1000], ["get", "k"]]];
  /* Etykiety miast zlewały się z kropkami: przezroczysta ikona 60×60 px przy każdej kropce zajmuje miejsce w kolizjach, więc miasto (i miasteczko) bliżej niż ok. 30 px od kropki samo znika.
     Warstwy kolizji leżą tuż nad "wname" (czyli układają się po górach i wodach, a przed miastami), nic nie trzeba przeładowywać przy ruchu mapy. */
  if (!ML.hasImage("blk")) ML.addImage("blk", { width: 2, height: 2, data: new Uint8Array(16) });
  ["pu", "pm"].forEach(x =>
    ML.addLayer(
      {
        id: x + "-b",
        type: "symbol",
        source: x,
        minzoom: 5,
        layout: { "icon-image": "blk", "icon-size": 30, "icon-allow-overlap": true, "icon-padding": 0 },
        paint: { "icon-opacity": 0 }
      },
      ML.getLayer("wname") ? "wname" : undefined
    )
  );
  psLayers();
  tnLayers();
  ML.addLayer({
    id: "pu-l",
    type: "symbol",
    source: "pu",
    minzoom: 6.6,
    layout: {
      "text-field": ["get", "n"],
      "text-font": F,
      "text-size": 11,
      "text-variable-anchor": ["bottom", "top", "right", "left"],
      "text-radial-offset": 0.9,
      "text-padding": 3,
      "text-max-width": 9,
      "symbol-sort-key": srt
    },
    paint: { "text-color": txt, "text-halo-color": halo, "text-halo-width": 1.5, "text-opacity": 0.85 }
  });
  ML.addLayer({
    id: "pm-l",
    type: "symbol",
    source: "pm",
    minzoom: 6.1,
    layout: {
      "text-field": ["get", "n"],
      "text-font": F,
      "text-size": 11,
      "text-variable-anchor": ["bottom", "top", "right", "left"],
      "text-radial-offset": 1,
      "text-padding": 3,
      "text-max-width": 9,
      "symbol-sort-key": srt
    },
    paint: { "text-color": txt, "text-halo-color": halo, "text-halo-width": 1.7 }
  });
  ML.addLayer({
    id: "pu-p",
    type: "circle",
    source: "pu",
    paint: {
      "circle-color": ["coalesce", ["get", "sc"], "rgba(122,168,255,.75)"],
      "circle-radius": zr(3.2, 4.6, 5.6),
      "circle-stroke-color": "rgba(255,255,255,.55)",
      "circle-stroke-width": 1
    }
  });
  ML.addLayer({
    id: "pm-h",
    type: "circle",
    source: "pm",
    filter: ["==", ["get", "sel"], 1],
    paint: { "circle-color": ["get", "col"], "circle-opacity": 0.35, "circle-radius": 21 }
  });
  ML.addLayer({
    id: "pm-p",
    type: "circle",
    source: "pm",
    paint: {
      "circle-color": ["get", "col"],
      "circle-radius": [
        "interpolate",
        ["linear"],
        ["zoom"],
        3,
        ["case", ["==", ["get", "sel"], 1], 9.5, 4.5],
        7,
        ["case", ["==", ["get", "sel"], 1], 9.5, 6],
        10,
        ["case", ["==", ["get", "sel"], 1], 10, 7]
      ],
      "circle-stroke-color": "#fff",
      "circle-stroke-width": ["case", ["==", ["get", "sel"], 1], 2.5, 1.5]
    }
  });
  hkLayers();
  ML.addSource("sn", { type: "geojson", data: mlEmpty() });
  ML.addLayer({
    id: "sn-p",
    type: "symbol",
    source: "sn",
    layout: { "icon-image": ["get", "img"], "icon-padding": ["interpolate", ["linear"], ["zoom"], 4, 7, 7, 2], "symbol-sort-key": ["get", "o"] }
  });
  mlData();
}
async function mlStart() {
  if (ML) return;
  const box = $("v-mapa");
  if (!box) return;
  const stP = mlStyle();
  try {
    await mlLoad();
  } catch (e) {
    document.body.classList.remove("mlwait");
    toast("Nie udało się wczytać nowej mapy");
    mlRdy();
    applyVB();
    return;
  }
  demBind();
  let el = $("mlmap");
  if (!el) {
    el = document.createElement("div");
    el.id = "mlmap";
    svg.after(el);
  }
  const style = await stP;
  if (!mlOn) return;
  mlTheme._ap = mlSig();
  mlBase(style);
  svg.style.display = "none";
  document.body.classList.add("mlon");
  document.body.classList.remove("mlwait");
  try {
    ML = new maplibregl.Map({
      container: el,
      style,
      bounds: [
        [vb.x / COS, -(vb.y + vb.h)],
        [(vb.x + vb.w) / COS, -vb.y]
      ],
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      renderWorldCopies: true,
      maxZoom: 17,
      pixelRatio: mapPix(el, 1.75),
      fadeDuration: 120,
      refreshExpiredTiles: false,
      maxTileCacheZoomLevels: 7
    });
  } catch (e) {
    ML = null;
    document.body.classList.remove("mlon", "mlwait");
    svg.style.display = "";
    el.remove();
    toast("Mapa 3D nie działa w tej przeglądarce (WebGL) – używam starej mapy");
    mlRdy();
    try {
      mapRefresh();
    } catch (er) {}
    return;
  }
  ML.touchZoomRotate.disableRotation();
  /* wybieg po puszczeniu palca: trochę dłuższy i łagodniej gasnący niż domyślny (2500 i 1400) */
  ML.dragPan.enable({ linearity: 0.3, easing: t => 1 - (1 - t) ** 3, deceleration: 2000, maxSpeed: 1700 });
  liteBind(ML);
  ML.on("moveend", listMoved);
  ML.once("idle", mlRdy);
  ML.once("idle", () => hkStyleLoad().catch(() => {})); // styl mapy huba czeka już gotowy
  /* znikająca mapa: gdy kafelki podkładu przestają się wczytywać (nowa wersja planety OpenFreeMap, chwilowy brak sieci), odśwież źródło zamiast zostawiać samo cieniowanie */
  {
    let tm = 0,
      lastFix = 0;
    const fix = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        if (!ML || Date.now() - lastFix < 12000) return;
        lastFix = Date.now();
        try {
          const so = ML.getSource("omt");
          if (so && so.url) so.setUrl(so.url.split("?")[0] + "?r=" + Date.now()); // z dopiskiem omija kopię w service workerze
          ML.resize();
          ML.triggerRepaint();
        } catch (e) {}
      }, 1500);
    };
    ML.on("error", e => {
      if (e && e.sourceId === "omt") fix();
    });
    window.addEventListener("online", fix);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && ML) {
        try {
          ML.resize();
          ML.triggerRepaint();
        } catch (er) {}
      }
    });
  }
  ML.on("load", mlEnsure);
  ML.on("styledata", mlEnsure);
  ML.on("idle", mlEnsure);
  ML.on("sourcedata", () => mlEnsure._ok !== ML.style && mlEnsure()); // setki zdarzeń przy kafelkach: tylko dopóki nowy styl nie ma naszych warstw
  ML.on("moveend", mlEnsure);
  ML.on("movestart", () => mlMoving(true));
  ML.on("moveend", () => mlMoving(false));
  ML.on("load", mlDet);
  ML.on("moveend", mlDet);
  ML.on("moveend", m3Chip);
  (ML.on("moveend", psLoad), ML.on("moveend", tnLoad), ML.on("idle", tnStarts), psHoldBind(), trHoldBind());
  ML.on("idle", () => lfLoad(ML));
  /* zapis widoku dopiero chwilę po ruchu (i przy chowaniu aplikacji), żeby nie wpadał w klatkę zatrzymania */
  let vbT = 0;
  const vbSave = () => {
    clearTimeout(vbT);
    vbT = 0;
    if (!ML) return;
    const b = m3mBounds();
    try {
      localStorage.setItem(
        "skibeen.vb",
        JSON.stringify([b.getWest() * COS, -b.getNorth(), (b.getEast() - b.getWest()) * COS, b.getNorth() - b.getSouth()].map(n => +n.toFixed(3)))
      );
    } catch (e) {}
  };
  ML.on("moveend", () => (clearTimeout(vbT), (vbT = setTimeout(vbSave, 350))));
  document.addEventListener("visibilitychange", () => document.hidden && vbT && vbSave());
  /* przeciągnięcie mapy zamyka niską kartę, tak jak stuknięcie obok (dwa palce = przybliżanie, karta zostaje) */
  ML.on("dragstart", e => {
    const o = e.originalEvent;
    if (LOW && o && !(o.touches && o.touches.length > 1)) closeSheet();
  });
  ML.on("click", e => {
    if (trTap(e.point, e.lngLat) || psTap(e.point, e.lngLat) || hkTap(e.point) || tnTap(e.point, e.lngLat)) return;
    const p = e.point,
      f = m3mPick(
        ML.queryRenderedFeatures(
          [
            [p.x - 22, p.y - 22],
            [p.x + 22, p.y + 22]
          ],
          { layers: ["sn-p", "pm-p", "pu-p"].filter(l => ML.getLayer(l)) }
        ),
        p
      );
    if (!f.length) {
      if (!lfTap(ML, p, e.lngLat)) emptyMapTap();
      return;
    }
    const seen = new Map();
    f.forEach(x => {
      const id = x.properties.id;
      if (seen.has(id)) return;
      let d = 0;
      try {
        const q = ML.project(x.geometry.coordinates);
        d = Math.hypot(q.x - p.x, q.y - p.y);
      } catch (er) {}
      seen.set(id, { id, d, pm: x.layer.id !== "pu-p" });
    });
    const c = [...seen.values()].sort((a, b) => a.d - b.d),
      L = c.filter(x => x.d < c[0].d + 12).slice(0, 5);
    if (L.length < 2) {
      const pm = c.find(x => x.pm && x.d < c[0].d + 12) || c[0];
      flyPlace(pm.id);
      return;
    }
    const ev = e.originalEvent;
    tapPick(
      L.map(x => x.id),
      ev && ev.clientX != null ? ev.clientX : p.x,
      ev && ev.clientY != null ? ev.clientY : p.y
    );
  });
  ["pm-p", "pu-p", "hk-p"].forEach(l => {
    ML.on("mouseenter", l, () => (ML.getCanvas().style.cursor = "pointer"));
    /* po najechaniu: nazwa w dymku przeglądarki */
    ML.on("mousemove", l, e => {
      const p = (e.features && e.features[0] && e.features[0].properties) || {};
      ML.getCanvas().title = p.n || p.n0 || "";
    });
    ML.on("mouseleave", l, () => {
      ML.getCanvas().style.cursor = "";
      ML.getCanvas().title = "";
    });
  });
}
function mlStop() {
  document.body.classList.remove("mlwait");
  document.body.classList.remove("mlon");
  if (ML) {
    ML.remove();
    ML = null;
  }
  const el = $("mlmap");
  if (el) el.remove();
  svg.style.display = "";
  mapRefresh();
}
function mlSet(v) {
  mlOn = !!v;
  try {
    localStorage.setItem("skibeen.ml", mlOn ? "1" : "0");
  } catch (e) {}
  if (mlOn) mlStart();
  else mlStop();
}
{
  const o = applyTheme;
  applyTheme = function () {
    o();
    try {
      if (ML) mlTheme();
    } catch (e) {}
  };
}
/* po podmianie stylu nasze warstwy potrafiły zostać pod podkładem (np. jezioro przykrywało kropkę): przenieś je na wierzch */
const ML_TOP = [
  "tn-hc",
  "tn-h",
  "rl-o",
  "rl-c",
  "rl-l",
  "ps-c",
  "ps-r",
  "ps-fc",
  "ps-fav",
  "ps-l",
  "ps-s",
  "ps-hc",
  "ps-h",
  "ps-num" /* numery w kółeczkach nad wszystkimi liniami */,
  "pu-l",
  "pm-l",
  "pu-p",
  "rt-l",
  "rt-a",
  "pm-h",
  "pm-p",
  "hk-b",
  "hk-c",
  "hk-l",
  "hk-s",
  "hk-p",
  "hk-ah",
  "hk-a",
  "rt-n",
  "sn-p"
];
function mlRaise() {
  try {
    if (m3mOrder()) return;
    const order = ML.getLayersOrder(),
      at = order.findIndex(id => ML_TOP.includes(id));
    if (at < 0 || order.slice(at).every(id => ML_TOP.includes(id))) return;
    ML_TOP.forEach(id => ML.getLayer(id) && ML.moveLayer(id));
  } catch (e) {}
}
/* nasze ok. 30 warstw i źródeł jest stałe i sprawdzone: przy podmianie stylu dokładamy je bez walidacji MapLibre. Zwraca funkcję przywracającą */
function mlQuick() {
  const st = ML.style;
  if (!st || typeof st.addLayer !== "function" || typeof st.addSource !== "function" || typeof ML._update !== "function") return () => {};
  ML.addLayer = (l, before) => (st.addLayer(l, before, { validate: false }), ML._update(true));
  ML.addSource = (id, s) => (st.addSource(id, s, { validate: false }), ML._update(true));
  return () => {
    delete ML.addLayer;
    delete ML.addSource;
  };
}
function mlEnsure() {
  /* isStyleLoaded() bywa false, dopóki płyną kafelki, a styledata potem już nie wraca – kropki znikały. Dlatego próbujemy wprost i łapiemy błąd "Style is not done loading". */
  if (!ML || mlEnsure._b) return;
  try {
    if (ML.getSource("pm") && ML.getLayer("pm-p") && ML.getLayer("pu-p")) {
      mlEnsure._ok = ML.style;
      return mlRaise();
    }
  } catch (e) {
    return;
  }
  mlEnsure._b = 1;
  const own = mlQuick();
  try {
    [
      "pm-l",
      "pm-p",
      "pm-h",
      "pu-l",
      "pu-p",
      "pm-b",
      "pu-b",
      "hk-b",
      "hk-s",
      "hk-p",
      "ps-hc",
      "ps-h",
      "ps-s",
      "ps-l",
      "ps-num",
      "ps-fav",
      "ps-fc",
      "ps-r",
      "ps-c",
      "tn-hc",
      "tn-h",
      "sn-p"
    ].forEach(l => {
      if (ML.getLayer(l)) ML.removeLayer(l);
    });
    ["pm", "pu", "hk", "ps", "sn"].forEach(x => {
      if (ML.getSource(x)) ML.removeSource(x);
    });
    mlLayers();
  } catch (e) {
    try {
      [
        "pm-l",
        "pm-p",
        "pm-h",
        "pu-l",
        "pu-p",
        "pm-b",
        "pu-b",
        "hk-b",
        "hk-s",
        "hk-p",
        "ps-hc",
        "ps-h",
        "ps-s",
        "ps-l",
        "ps-num",
        "ps-fav",
        "ps-fc",
        "ps-r",
        "ps-c",
        "tn-hc",
        "tn-h",
        "sn-p"
      ].forEach(l => {
        if (ML.getLayer(l)) ML.removeLayer(l);
      });
      ["pm", "pu", "hk", "ps", "sn"].forEach(x => {
        if (ML.getSource(x)) ML.removeSource(x);
      });
    } catch (e2) {}
  } finally {
    own();
    mlEnsure._b = 0;
  }
}
const mlSig = () =>
  (mlDet.on ? "P" : "") +
  (document.body.classList.contains("light") ? "l" : "d") +
  (document.body.classList.contains("summer") ? "s" : "w") +
  (typeof LANG !== "undefined" ? LANG : "");
function mlTheme() {
  if (!ML) return;
  const was = !!mlDet.on;
  mlDet.on = mlDetWant();
  if (was !== mlDet.on) mlDet.sw = true; /* 3D czeka na koniec przejścia */
  if (mlDet.on && !was) {
    mlDet.z = hkZoom();
    setTimeout(m3Chip, 500); // 3D może wejść dopiero teraz, gdy styl jest szczegółowy
  }
  /* applyTheme woła się też bez zmiany motywu: nie przebudowuj całego stylu (kafelki, etykiety) na darmo */
  if (mlSig() === mlTheme._ap) return;
  mlTheme._ap = mlSig();
  const t = (mlTheme._t = (mlTheme._t || 0) + 1);
  return mlStyle().then(st => {
    if (!ML || t !== mlTheme._t) return;
    /* bez porównywania stylów: potrafiło się wyłożyć na naszych źródłach i zostawić zaciętą mapę */
    /* tylko przejście z daleka ↔ z bliska: warstwy dochodzą na tę samą mapę (mlSoft); reszta (motyw, język, 3D) to pełna podmiana */
    if (was !== mlDet.on && mlTheme._sig2 === mlSig().replace("P", "") && !m3m.on && !m3m.out && !m3mBusy()) {
      mlDet.fly = mlDet.on && MODE === "s";
      try {
        mlSoft(st);
        return;
      } catch (e) {
        /* styl w trakcie wczytywania: zwykła pełna podmiana niżej */
      }
    }
    mlSoft.end && mlSoft.end();
    mlBase(st);
    const swap = () => ML && (m3mStyle(st), ML.setStyle(st, { diff: false, validate: false }), (mlDet.sw = false));
    if (was !== mlDet.on) {
      mlDet.fly = mlDet.on && MODE === "s";
      mlVeil(swap);
    } else if (m3mBusy())
      mlVeil(swap); // teren wczytuje się od nowa: pod zdjęciem mapy
    else swap();
    [350, 1500].forEach(ms =>
      setTimeout(() => {
        if (!ML) return;
        mlEnsure();
        mlData();
        mlCountries();
      }, ms)
    );
  });
}
function mapRefresh() {
  if (ML)
    setTimeout(() => {
      if (!dots.length) mlData();
      mlCountries();
    }, 0);
  m3mSync();
  legSync();
  viewSync();
  {
    if (frMode && !Object.keys(FRD).length) frMode = false;
  }
  if (dots.length) {
    applyVB();
    updateMapUI();
  }
  paintCountries();
}
function zoomAt(f, ctr) {
  if (ML) {
    ML.easeTo({ zoom: ML.getZoom() - Math.log2(f), duration: 220 });
    return;
  }
  const rc = svg.getBoundingClientRect();
  const cx = ctr ? vb.x + ((ctr.x - rc.left) / rc.width) * vb.w : vb.x + vb.w / 2;
  const cy2 = ctr ? vb.y + ((ctr.y - rc.top) / rc.height) * vb.h : vb.y + vb.h / 2;
  const maxW = (base.x1 - base.x0) * 1.3,
    minW = Math.min((base.x1 - base.x0) / 60, px(0.4) - px(0));
  let nw = Math.min(maxW, Math.max(minW, vb.w * f));
  f = nw / vb.w;
  vb.x = cx - (cx - vb.x) * f;
  vb.y = cy2 - (cy2 - vb.y) * f;
  vb.w = nw;
  vb.h = vb.h * f;
  applyVB(true);
}
function bindMapGestures() {
  const ptrs = new Map();
  let moved = 0,
    startPt = null;
  svg.addEventListener("pointerdown", e => {
    svg.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = 0;
    startPt = { x: e.clientX, y: e.clientY };
  });
  svg.addEventListener("pointermove", e => {
    if (!ptrs.has(e.pointerId)) return;
    const p = ptrs.get(e.pointerId),
      rc = svg.getBoundingClientRect();
    if (ptrs.size === 1) {
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y;
      moved += Math.abs(dx) + Math.abs(dy);
      vb.x -= (dx / rc.width) * vb.w;
      vb.y -= (dy / rc.height) * vb.h;
      applyVB(true);
      if (LOW && moved >= 8) closeSheet();
    } else if (ptrs.size === 2) {
      const other = [...ptrs.entries()].find(([id]) => id !== e.pointerId)[1];
      const d0 = Math.hypot(p.x - other.x, p.y - other.y),
        d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      moved += 10;
      if (d0 > 0 && d1 > 0) zoomAt(d0 / d1, { x: (e.clientX + other.x) / 2, y: (e.clientY + other.y) / 2 });
    }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  svg.addEventListener("pointerup", e => {
    const wasOne = ptrs.size === 1;
    ptrs.delete(e.pointerId);
    if (wasOne && moved < 8 && startPt) tapAt(e.clientX, e.clientY);
  });
  svg.addEventListener("pointercancel", e => ptrs.delete(e.pointerId));
  document.addEventListener("keydown", e => {
    const v = $("v-mapa");
    if (!v || !v.classList.contains("on") || e.ctrlKey || e.metaKey || e.altKey) return;
    const ae = document.activeElement,
      tg = ae && ae.tagName;
    if (tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT" || (ae && ae.isContentEditable)) return;
    if (
      document.querySelector("#appdlg, .ddm.open") ||
      ($("acctov") && $("acctov").style.display !== "none") ||
      ($("sheet") && $("sheet").style.display !== "none" && $("sheet").style.display !== "")
    )
      return;
    const k = e.key,
      st = 0.18;
    if (k === "ArrowLeft") vb.x -= vb.w * st;
    else if (k === "ArrowRight") vb.x += vb.w * st;
    else if (k === "ArrowUp") vb.y -= vb.h * st;
    else if (k === "ArrowDown") vb.y += vb.h * st;
    else if (k === "+" || k === "=") {
      zoomAt(0.7, null);
      e.preventDefault();
      return;
    } else if (k === "-" || k === "_") {
      zoomAt(1 / 0.7, null);
      e.preventDefault();
      return;
    } else return;
    e.preventDefault();
    applyVB(true);
  });
  svg.addEventListener(
    "wheel",
    e => {
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 0.8 : 1.25, { x: e.clientX, y: e.clientY });
    },
    { passive: false }
  );
}
function tapAt(cx, cy) {
  const rc = svg.getBoundingClientRect(),
    s = scale(),
    c = [];
  dots.forEach(d => {
    if (d.c.style.display === "none") return;
    const sx = rc.left + (px(d.r.x) + (d._k || 0) * WW - vb.x) * s,
      sy = rc.top + (py(d.r.y) + (d._ky || 0) * WH - vb.y) * s;
    const dist = Math.hypot(sx - cx, sy - cy) - d.rad;
    if (dist < 22) c.push({ d, dist });
  });
  if (!c.length) {
    emptyMapTap();
    return;
  }
  c.sort((p, q) => p.dist - q.dist);
  const L = c.filter(x => x.dist < c[0].dist + 12).slice(0, 5);
  if (L.length < 2) {
    flyPlace(c[0].d.r.id);
    return;
  }
  tapPick(
    L.map(x => x.d.r.id),
    cx,
    cy
  );
}
function tapPick(ids, cx, cy) {
  const nm = id => {
    const r = (typeof R !== "undefined" && R.find(q => q.id === id)) || (typeof SUMMER !== "undefined" && SUMMER.R && SUMMER.R.find(q => q.id === id));
    return r ? dname(r) : id;
  };
  const old = $("tappick");
  if (old) old.remove();
  const bx = document.createElement("div");
  bx.id = "tappick";
  bx.innerHTML = ids.map(id => `<button type="button" data-id="${esc(id)}">${esc(nm(id))}</button>`).join("");
  document.body.append(bx);
  const w = bx.offsetWidth,
    h = bx.offsetHeight;
  bx.style.left = Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2)) + "px";
  bx.style.top = Math.max(8, Math.min(innerHeight - h - 8, cy + 14)) + "px";
  const close = () => {
    bx.remove();
    document.removeEventListener("pointerdown", out, true);
  };
  bx._x = close;
  const out = e => {
    if (!bx.contains(e.target)) close();
  };
  setTimeout(() => document.addEventListener("pointerdown", out, true), 0);
  bx.onclick = e => {
    const t = e.target.closest("button");
    if (t) {
      close();
      flyPlace(t.dataset.id);
    }
  };
}
/* obrysy państw: best-effort z biblioteki ECharts (jeśli się wczyta) */
let landP = null;
/* dopiero gdy potrzebne (mapa SVG, obraz z mapą, mapa w planie wyjazdu); wynik: LANDR albo null */
const landNeed = () => (landP ||= new Promise(res => loadLand(() => res(LANDR))));
function loadLand(done) {
  const urls = ["https://cdn.jsdelivr.net/npm/echarts@4.9.0/map/js/world.js", "https://cdn.jsdelivr.net/npm/echarts@4.2.1/map/js/world.js"];
  let i = 0;
  const next = () => {
    if (i >= urls.length) {
      $("mapnote").textContent = "Mapa bez obrysów państw";
      done();
      return;
    }
    const prev = window.echarts;
    let got = null;
    window.echarts = {
      registerMap: (n, g) => {
        got = g;
      }
    };
    const sc = document.createElement("script");
    sc.src = urls[i++];
    sc.onload = () => {
      window.echarts = prev;
      try {
        if (!got) return next();
        drawLand(got);
        done();
      } catch (e) {
        next();
      }
    };
    sc.onerror = () => {
      window.echarts = prev;
      next();
    };
    document.head.appendChild(sc);
  };
  next();
}
function decodePoly(str, off, scl) {
  const out = [];
  let X = off[0],
    Y = off[1];
  for (let i = 0; i < str.length; i += 2) {
    let x = str.charCodeAt(i) - 64,
      y = str.charCodeAt(i + 1) - 64;
    x = (x >> 1) ^ -(x & 1);
    y = (y >> 1) ^ -(y & 1);
    X += x;
    Y += y;
    out.push([X / scl, Y / scl]);
  }
  return out;
}
function drawLand(geo) {
  const scl = geo.UTF8Scale || 1024,
    enc = geo.UTF8Encoding;
  let d = "";

  const ring = pts => {
    if (!LANDR) LANDR = [];
    LANDR.push(pts);
    return true ? "M" + pts.map(p => px(p[0]).toFixed(3) + " " + py(p[1]).toFixed(3)).join("L") + "Z" : "";
  };
  CPATH = {};
  geo.features.forEach(f => {
    const g = f.geometry;
    if (!g) return;
    let fd = "";
    const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates,
      offs = g.type === "Polygon" ? [g.encodeOffsets] : g.encodeOffsets;
    const dec = polys.map((poly, pi) => poly.map((rg, ri) => (enc && typeof rg === "string" ? decodePoly(rg, offs[pi][ri], scl) : rg)));
    dec.forEach(poly =>
      poly.forEach(rg => {
        fd += ring(rg);
      })
    );
    if (!fd) return;
    d += fd;
    const p = mk("path", {
      d: fd,
      class: "ctry",
      style: "fill:var(--land);stroke:var(--landline)",
      "stroke-width": 1,
      "vector-effect": "non-scaling-stroke",
      "stroke-linejoin": "round",
      "fill-rule": "evenodd"
    });
    gLand.append(p);
    const nm = f.properties && f.properties.name;
    if (nm) CPATH[nm] = p;
  });
  if (!d) {
    $("mapnote").textContent = "Mapa bez obrysów państw";
    return;
  }
  paintCountries();
}
let CPATH = {};
function visCountries() {
  const on = new Set();
  (typeof R !== "undefined" ? R : []).forEach(r => {
    if (isVis(r.id))
      String(r.c || "")
        .split(",")
        .forEach(c => on.add(ECN[c] || c));
  });
  return on;
}
/* mapa interaktywna: odwiedzone kraje są lekko wyróżnione z daleka; dokładne obrysy (src/countries.json, kod kraju → wielokąty) */
let CTRY = null;
function mlCountries() {
  if (!ML || !ML.getSource("vis")) return;
  if (!CTRY) {
    if (!mlCountries._l && window.CTRY_URL) {
      mlCountries._l = 1;
      fetch(window.CTRY_URL)
        .then(r => r.json())
        .then(j => {
          CTRY = j;
          mlCountries();
        })
        .catch(() => {
          mlCountries._l = 0;
        });
    }
    return;
  }
  const on = new Set();
  R.forEach(r => {
    if (isVis(r.id))
      String(r.c || "")
        .split(",")
        .forEach(c => on.add(c));
  });
  const sig = [...on].sort().join();
  if (mlCountries._s === sig && mlCountries._src === ML.getSource("vis")) return;
  mlCountries._s = sig;
  mlCountries._src = ML.getSource("vis");
  ML.getSource("vis").setData({
    type: "FeatureCollection",
    features: [...on].filter(c => CTRY[c]).map(c => ({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: CTRY[c] } }))
  });
}
const ECN = {
  AE: "United Arab Emirates",
  TN: "Tunisia",
  DM: "Dominica",
  VC: "Saint Vincent and the Grenadines",
  AT: "Austria",
  CH: "Switzerland",
  DE: "Germany",
  FR: "France",
  IT: "Italy",
  ES: "Spain",
  PL: "Poland",
  SK: "Slovakia",
  CZ: "Czech Rep.",
  SI: "Slovenia",
  LI: "Liechtenstein",
  AD: "Andorra",
  IS: "Iceland",
  NO: "Norway",
  GB: "United Kingdom",
  PT: "Portugal",
  HR: "Croatia",
  ME: "Montenegro",
  BG: "Bulgaria",
  RO: "Romania",
  GE: "Georgia",
  KZ: "Kazakhstan",
  KG: "Kyrgyzstan",
  AM: "Armenia",
  AZ: "Azerbaijan",
  TJ: "Tajikistan",
  UZ: "Uzbekistan",
  MN: "Mongolia",
  NP: "Nepal",
  PK: "Pakistan",
  IN: "India",
  PE: "Peru",
  BO: "Bolivia",
  AR: "Argentina",
  CL: "Chile",
  EC: "Ecuador",
  NZ: "New Zealand",
  CA: "Canada",
  US: "United States",
  MA: "Morocco",
  TR: "Turkey",
  JP: "Japan",
  TZ: "Tanzania",
  ID: "Indonesia",
  VN: "Vietnam",
  ZA: "South Africa",
  AL: "Albania",
  BA: "Bosnia and Herz.",
  GR: "Greece",
  MK: "Macedonia",
  RS: "Serbia",
  XK: "Kosovo",
  SE: "Sweden",
  FI: "Finland",
  IE: "Ireland",
  CO: "Colombia",
  BR: "Brazil",
  AU: "Australia",
  CN: "China",
  ZW: "Zimbabwe",
  VE: "Venezuela",
  JO: "Jordan",
  KR: "South Korea",
  NA: "Namibia",
  MY: "Malaysia",
  KE: "Kenya"
};
function paintCountries() {
  try {
    const on = visCountries();
    Object.keys(CPATH).forEach(n => {
      const p = CPATH[n],
        v = on.has(n);
      p.classList.toggle("vis", v);
      if (v && !p._top) {
        p._top = 1;
        gLand.append(p);
      } else if (!v) p._top = 0;
    });
  } catch (e) {}
}
