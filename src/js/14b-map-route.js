/* === trasa sezonu na mapie: numerowane ośrodki i strzałki w kolejności wizyt (MapLibre + SVG), kolejność wizyt `routeOrder` (też dla obrazka sezonu); stan SEAROUTE, ważny tylko dopóki OUTF jest tym samym zbiorem === */
let SEAROUTE = null;
const rtActive = () => !!(SEAROUTE && OUTF && SEAROUTE.set === OUTF);
const rtMon = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
/* pairs: [{r, stays}] → ośrodki od najwcześniejszej wizyty; lab = „gru ’24” (miesiąc może być pusty) */
function routeOrder(pairs) {
  const keyOf = x => (x.dl && x.dl.length ? x.dl[0].t : x.y + "-" + String(+x.m || 0).padStart(2, "0") + "-00");
  return pairs
    .filter(p => p.stays.length)
    .map(p => {
      const key = p.stays.map(keyOf).sort()[0],
        a = key.split("-"),
        m = +a[1],
        yy = String(a[0]).slice(2);
      return { r: p.r, key, lab: (m ? rtMon[m - 1] + " " : "") + "’" + yy };
    })
    .sort((a, b) => a.key.localeCompare(b.key) || a.r.n.localeCompare(b.r.n, "pl"));
}
function rtPts() {
  return rtActive() ? SEAROUTE.items.map((it, i) => ({ r: it.r, i: i + 1, lab: it.lab })) : [];
}
function rtArrowImg() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const x = c.getContext("2d");
  x.fillStyle = "#fff";
  x.strokeStyle = "#0d1726";
  x.lineWidth = 3;
  x.lineJoin = "round";
  x.beginPath();
  x.moveTo(7, 6);
  x.lineTo(26, 16);
  x.lineTo(7, 26);
  x.lineTo(12, 16);
  x.closePath();
  x.stroke();
  x.fill();
  return x.getImageData(0, 0, 32, 32);
}
function mlRoute() {
  if (!ML || !ML.getSource("pm")) return;
  if (!ML.getSource("rt")) {
    ML.addSource("rt", { type: "geojson", data: mlEmpty() });
    ML.addSource("rn", { type: "geojson", data: mlEmpty() });
    if (!ML.hasImage("rt-arr")) ML.addImage("rt-arr", rtArrowImg());
    const C = (typeof mlStyle !== "undefined" && mlStyle.C) || {},
      halo = C.halo || "#0d1726";
    ML.addLayer(
      { id: "rt-l", type: "line", source: "rt", layout: { "line-cap": "round" }, paint: { "line-color": "#5ad1ff", "line-width": 2.6, "line-opacity": 0.9 } },
      "pm-h"
    );
    ML.addLayer(
      {
        id: "rt-a",
        type: "symbol",
        source: "rt",
        layout: {
          "symbol-placement": "line-center",
          "icon-image": "rt-arr",
          "icon-size": 0.62,
          "icon-rotation-alignment": "map",
          "icon-allow-overlap": true,
          "icon-ignore-placement": true
        }
      },
      "pm-h"
    );
    ML.addLayer({
      id: "rt-n",
      type: "symbol",
      source: "rn",
      layout: {
        "text-field": ["get", "t"],
        "text-font": ["Noto Sans Regular"],
        "text-size": 12.5,
        "text-offset": [0.9, 0.9],
        "text-anchor": "top-left",
        "text-allow-overlap": true,
        "text-ignore-placement": true
      },
      paint: { "text-color": "#bfeaff", "text-halo-color": halo, "text-halo-width": 2 }
    });
    mlRoute._s = "";
  }
  const P = rtPts(),
    sig = P.map(p => p.r.id + p.lab).join("|");
  if (sig === mlRoute._s) return;
  mlRoute._s = sig;
  const lines = [],
    pts = P.map(p => ({ type: "Feature", geometry: { type: "Point", coordinates: [p.r.x, p.r.y] }, properties: { t: p.i + " · " + p.lab } }));
  for (let i = 1; i < P.length; i++)
    lines.push({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [P[i - 1].r.x, P[i - 1].r.y],
          [P[i].r.x, P[i].r.y]
        ]
      },
      properties: {}
    });
  ML.getSource("rt").setData({ type: "FeatureCollection", features: lines });
  ML.getSource("rn").setData({ type: "FeatureCollection", features: pts });
}
/* stara mapa SVG (gdy MapLibre jest wyłączony) */
let gRt = null;
function rtSvg() {
  if (ML || typeof svg === "undefined" || !svg || !gDots) return;
  const P = rtPts(),
    sig = P.map(p => p.r.id).join("|");
  if (!gRt) {
    gRt = mk("g", { "pointer-events": "none" });
    svg.insertBefore(gRt, gDots);
  }
  if (gRt._s !== sig) {
    gRt._s = sig;
    gRt.replaceChildren();
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1].r,
        b = P[i].r;
      gRt.append(
        mk("line", {
          x1: px(a.x),
          y1: py(a.y),
          x2: px(b.x),
          y2: py(b.y),
          stroke: "#5ad1ff",
          "stroke-width": 2.5,
          "vector-effect": "non-scaling-stroke",
          opacity: 0.9
        })
      );
      gRt.append(
        mk("polygon", {
          points: "-5,-4.5 6,0 -5,4.5",
          fill: "#fff",
          stroke: "#0d1726",
          "stroke-width": 1,
          class: "rta",
          "data-x": (px(a.x) + px(b.x)) / 2,
          "data-y": (py(a.y) + py(b.y)) / 2,
          "data-a": (Math.atan2(py(b.y) - py(a.y), px(b.x) - px(a.x)) * 180) / Math.PI
        })
      );
    }
    P.forEach(p => {
      const t = mk("text", {
        class: "rtn",
        "data-x": px(p.r.x),
        "data-y": py(p.r.y),
        "font-size": 12,
        "font-weight": 700,
        "paint-order": "stroke",
        style: "fill:#bfeaff;stroke:#0d1726;stroke-width:3px",
        "font-family": "Barlow, system-ui, sans-serif"
      });
      t.textContent = p.i + " · " + p.lab;
      gRt.append(t);
    });
    gRt._k = 0;
  }
  const k = 1 / scale();
  if (Math.abs(k - (gRt._k || 0)) > (gRt._k || 1) * 0.01) {
    gRt._k = k;
    gRt.querySelectorAll(".rta").forEach(e => e.setAttribute("transform", `translate(${e.dataset.x} ${e.dataset.y}) rotate(${e.dataset.a}) scale(${k})`));
    gRt.querySelectorAll(".rtn").forEach(e => e.setAttribute("transform", `translate(${+e.dataset.x + 7 * k} ${+e.dataset.y + 12 * k}) scale(${k})`));
  }
}
/* dopasowanie widoku do ośrodków z trasy (jawny wybór użytkownika, więc zoom wolno zmienić) */
function rtFit(items) {
  const P = (items || []).map(i => i.r || i).filter(Boolean);
  if (!P.length) return;
  mapFitted = true;
  if (ML) {
    vbRestore = null;
    ML.resize();
    const xs = P.map(r => r.x),
      ys = P.map(r => r.y);
    ML.fitBounds(
      [
        [Math.min(...xs), Math.min(...ys)],
        [Math.max(...xs), Math.max(...ys)]
      ],
      { padding: { top: 90, bottom: 110, left: 50, right: 50 }, duration: 600, maxZoom: 10 }
    );
    return;
  }
  const xs = P.map(r => px(r.x)),
    ys = P.map(r => py(r.y)),
    pad = Math.max(0.5, (Math.max(...xs) - Math.min(...xs)) * 0.15, (Math.max(...ys) - Math.min(...ys)) * 0.15);
  const x0 = Math.min(...xs) - pad,
    x1 = Math.max(...xs) + pad,
    y0 = Math.min(...ys) - pad,
    y1 = Math.max(...ys) + pad,
    rc = svg.getBoundingClientRect(),
    Wd = rc.width || 360,
    H = rc.height || 500,
    bw = x1 - x0,
    bh = y1 - y0,
    s = Math.min(Wd / bw, H / bh);
  vbRestore = null;
  vb.w = Wd / s;
  vb.h = H / s;
  vb.x = x0 - (vb.w - bw) / 2;
  vb.y = y0 - (vb.h - bh) / 2;
  applyVB();
}
/* przycisk wyjścia z widoku sezonu (po „Pokaż na mapie” przy sezonie): czyści filtr OUTF i trasę */
function rtBar() {
  let b = $("rtx");
  if (!rtActive()) {
    if (b) b.remove();
    return;
  }
  if (b) return;
  b = Object.assign(document.createElement("button"), { id: "rtx", className: "btn pri sm", textContent: "✕ Wyjdź z sezonu" });
  b.onclick = () => {
    OUTF = null;
    SEAROUTE = null;
    b.remove();
    try {
      renderAll();
    } catch (e) {}
  };
  $("v-mapa").append(b);
}
