/* góra strony miejsca: prawdziwe góry w 3D na okładce (rysunek zostaje, dopóki teren się nie wczyta, i wtedy, gdy się nie wczyta).
   Sam teren i trasy narciarskie, bez podkładu z drogami i nazwami: mniej pobierania niż mapa niżej. Bez WebGL2 i przy oszczędzaniu danych nic nie rusza. */
(function () {
  var cov = document.querySelector(".cov"),
    box = document.getElementById("map"),
    net = navigator.connection || {};
  if (!cov || !box || !window.WebGL2RenderingContext || net.saveData || /2g/.test(net.effectiveType || "")) return;
  var D = JSON.parse(box.getAttribute("data-m")),
    W = document.body.classList.contains("w"),
    dark = document.body.classList.contains("dk"),
    quick = matchMedia("(prefers-reduced-motion: reduce)").matches,
    P = D.p.filter(function (p) { return p.l; }).map(function (p) { return p.l; }),
    y = D.h[1],
    kx = Math.cos((y * Math.PI) / 180);
  /* górna granica lasu wg szerokości geograficznej (ta sama tabela co m3Las w 14h-3d.js) */
  var T = [[0, 3900], [28, 3700], [42, 2200], [46, 2000], [49.2, 1550], [57, 750], [62, 850], [70, 350]],
    a = Math.min(70, Math.abs(y)),
    k = 1;
  while (k < T.length - 1 && T[k][0] < a) k++;
  var las = T[k - 1][1] + ((T[k][1] - T[k - 1][1]) * (a - T[k - 1][0])) / (T[k][0] - T[k - 1][0]),
    H = W
      ? dark ? ["#15233a", "#1a2b45", "#293c5a", "#394e6f", "#4f6688", "#6a81a2"] : ["#dce8e4", "#e6eeee", "#f0f5f9", "#f9fbfd", "#ffffff", "#ffffff"]
      : dark ? ["#26331f", "#2b3f27", "#3d4a2f", "#4d4634", "#57524a", "#77736c"] : ["#b9c98f", "#93b06f", "#a9b87f", "#c9bd97", "#b9b0a2", "#d9d6d0"],
    relief = ["interpolate", ["linear"], ["elevation"]];
  [0.45, 0.77, 1, 1.16, 1.32, 1.61].forEach(function (e, i) { relief.push(e * las, H[i]); });
  function runs() {
    if (!D.c) return Promise.resolve([]);
    return Promise.all(D.c.map(function (c) { return fetch("/pistes/" + c + ".json").then(function (r) { return r.json(); }).catch(function () { return { r: [], l: [] }; }); })).then(function (L) {
      var F = [];
      function add(t, c, q) {
        var o = [], X = 0, Y = 0;
        for (var i = 0; i < q.length; i += 2) o.push([(X += q[i]) / 1e5, (Y += q[i + 1]) / 1e5]);
        F.push({ type: "Feature", properties: { t: t, c: c }, geometry: { type: "LineString", coordinates: o } });
      }
      L.forEach(function (j) { j.l.forEach(function (q) { add("l", 0, q); }); j.r.forEach(function (r) { add("r", r[0], r[1]); }); });
      return F;
    });
  }
  /* skąd patrzeć: zimą pod górę, latem od miejscowości w stronę celów */
  function dir(F) {
    var X = 0, Y = 0, n = 0;
    if (W) {
      F.forEach(function (f) {
        var c = f.geometry.coordinates, z = c[c.length - 1], s = f.properties.t === "l" ? 1 : -1;
        if (!D.b || c[0][0] < D.b[0][0] || c[0][0] > D.b[1][0] || c[0][1] < D.b[0][1] || c[0][1] > D.b[1][1]) return;
        X += (z[0] - c[0][0]) * kx * s;
        Y += (z[1] - c[0][1]) * s;
        n += Math.hypot((z[0] - c[0][0]) * kx, z[1] - c[0][1]);
      });
      return !n || Math.hypot(X, Y) < n * 0.15 ? 0 : (Math.atan2(X, Y) * 180) / Math.PI;
    }
    var L = D.f ? [D.f] : P;
    if (!L.length) return 0;
    L.forEach(function (p) { X += (p[0] - D.h[0]) * kx; Y += p[1] - D.h[1]; });
    return Math.hypot(X, Y) / L.length < 0.012 ? 0 : (Math.atan2(X, Y) * 180) / Math.PI;
  }
  /* punkty do kadru: przy wielu celach bez kilku najdalszych */
  function frame() {
    if (D.f) return [D.f];
    if (D.b) return [D.b[0], D.b[1], [D.b[0][0], D.b[1][1]], [D.b[1][0], D.b[0][1]]];
    if (P.length < 2) return [P[0] || D.h];
    var m = [0, 1].map(function (i) { return P.map(function (p) { return p[i]; }).sort(function (u, v) { return u - v; })[P.length >> 1]; });
    return P.slice().sort(function (u, v) { return Math.hypot((u[0] - m[0]) * kx, u[1] - m[1]) - Math.hypot((v[0] - m[0]) * kx, v[1] - m[1]); }).slice(0, Math.max(2, Math.ceil(P.length * 0.85)));
  }
  function go() {
    Promise.all([window.mapLib(), runs()]).then(function (q) {
      var F = q[1], L = frame(), b = dir(F), el = document.createElement("div"), w0 = cov.clientWidth, h0 = cov.clientHeight;
      el.className = "g3";
      cov.insertBefore(el, cov.querySelector(".top"));
      var one = L.length === 1,
        m = new maplibregl.Map({
          container: el, interactive: false, attributionControl: false, pixelRatio: Math.min(devicePixelRatio || 1, 2),
          center: L[0], zoom: 11.9, bearing: b, pitch: 62, maxPitch: 75,
          style: {
            version: 8,
            sources: {
              dem: { type: "raster-dem", tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], encoding: "terrarium", tileSize: 256, maxzoom: 12 },
              ps: { type: "geojson", data: { type: "FeatureCollection", features: F } },
              pt: { type: "geojson", data: { type: "FeatureCollection", features: (D.f ? [D.f] : P).map(function (p) { return { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: p } }; }) } }
            },
            terrain: { source: "dem", exaggeration: 1.4 },
            sky: { "sky-color": dark ? "#0f1c30" : "#8fc1e8", "horizon-color": dark ? "#2b3a52" : "#eaf3f8", "fog-color": dark ? "#2b3a52" : "#eaf3f8", "sky-horizon-blend": 0.35, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.75 },
            layers: [
              { id: "bg", type: "background", paint: { "background-color": H[0] } },
              { id: "hm", type: "color-relief", source: "dem", paint: { "color-relief-color": relief } },
              { id: "hs", type: "hillshade", source: "dem", paint: { "hillshade-exaggeration": W && !dark ? 0.5 : 0.75, "hillshade-shadow-color": dark ? "#000" : W ? "#5f82b0" : "#4b4335", "hillshade-highlight-color": dark ? "#8f97a6" : "#fff", "hillshade-accent-color": "rgba(0,0,0,0)" } },
              { id: "l", type: "line", source: "ps", filter: ["==", ["get", "t"], "l"], paint: { "line-color": "#5b6880", "line-width": 1 } },
              { id: "c", type: "line", source: "ps", filter: ["==", ["get", "t"], "r"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 4 } },
              { id: "r", type: "line", source: "ps", filter: ["==", ["get", "t"], "r"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["match", ["get", "c"], 0, "#2fae66", 1, "#2b72e0", 2, "#e0392f", 3, "#1c2430", "#8a93a3"], "line-width": 2.4 } },
              { id: "p", type: "circle", source: "pt", paint: { "circle-color": D.f ? "#e0392f" : "#7a5a3c", "circle-radius": D.f ? 7 : 4.5, "circle-stroke-color": "#fff", "circle-stroke-width": D.f ? 2.5 : 1.5 } }
            ]
          }
        });
      /* wszystkie punkty w kadrze; górny pas zajmują przyciski, dolny zaokrąglona treść */
      function fit() {
        if (one) return;
        for (var i = 0; i < 14; i++) {
          var Q = L.map(function (p) { return m.project(p); }), X = Q.map(function (p) { return p.x; }), Y = Q.map(function (p) { return p.y; }),
            x0 = Math.min.apply(0, X), x1 = Math.max.apply(0, X), y0 = Math.min.apply(0, Y), y1 = Math.max.apply(0, Y), w = w0 - 56, h = h0 - 126,
            dx = (x0 + x1) / 2 - w0 / 2, dy = (y0 + y1) / 2 - (76 + h / 2), z = -Math.log2(Math.max((x1 - x0) / w, (y1 - y0) / h, 0.02));
          if (Math.abs(dx) + Math.abs(dy) < 4 && Math.abs(z) < 0.03) return;
          m.panBy([dx, dy], { duration: 0 });
          m.jumpTo({ zoom: Math.min(13, m.getZoom() + Math.max(-1, Math.min(1, z)) * 0.8) });
        }
      }
      m.on("style.load", function () {
        if (one) m.setPadding({ top: 40, bottom: 0, left: 0, right: 0 });
        else m.jumpTo({ center: [L.reduce(function (s, p) { return s + p[0]; }, 0) / L.length, L.reduce(function (s, p) { return s + p[1]; }, 0) / L.length], zoom: 10 });
        fit();
        m.once("idle", function () {
          if (m.queryTerrainElevation(L[0]) == null) return m.remove(); // brak terenu: zostaje rysunek
          fit();
          if (one) m.jumpTo({ center: L[0] });
          var c = m.getCenter(), z = m.getZoom(), e = m.getCenterElevation(), t0 = 0;
          m.setCenterClampedToGround(false);
          function put(u) {
            var n = Math.pow(1 - u, 3);
            m.jumpTo({ center: c, zoom: z - 0.7 * n, bearing: b - 32 * n, elevation: e });
          }
          put(quick ? 1 : 0);
          m.once("idle", function () {
            cov.classList.add("on");
            if (quick) return;
            requestAnimationFrame(function step(now) {
              t0 = t0 || now;
              var u = Math.min(1, (now - t0) / 4500);
              put(u);
              if (u < 1) requestAnimationFrame(step);
            });
          });
        });
      });
    }).catch(function () {});
  }
  if (document.readyState === "complete") go();
  else addEventListener("load", go);
})();
