/* ---------- góry w 3D: mapa u góry każdego huba i ośrodka (m3Style, m3Fit; pmStart w 11f) i duże okno „3D” ----------
   Osobna mapa w oknie; po zamknięciu jest usuwana razem z pamięcią, więc zwykła mapa i start nic nie płacą. */
const M3_ON = { "h-zakopane": { c: [20.0, 49.232], b: 180, z: 11.4, box: [19.72, 49.1, 20.28, 49.36] } };
let M3 = null;
/* ustawienia dużego okna: wpis ręczny albo policzone z punktów huba */
function m3Cfg(r) {
  if (M3_ON[r.id]) return M3_ON[r.id];
  const L = hkList(r)
    .filter(([h]) => !h.rt)
    .map(([h]) => h.ll);
  if (!L.length) return null;
  return m3Box(pmBox(miniCore(L), r), m3Dir(r));
}
function m3Box(b, dir) {
  const w = Math.max(0.09, (b[1][0] - b[0][0]) * 1.2),
    h = Math.max(0.06, (b[1][1] - b[0][1]) * 1.2);
  return {
    c: [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2],
    b: dir,
    z: Math.max(9.5, Math.min(13, Math.log2(150 / Math.max(b[1][0] - b[0][0], (b[1][1] - b[0][1]) * 1.5)))),
    box: [b[0][0] - w, b[0][1] - h, b[1][0] + w, b[1][1] + h]
  };
}
function m3Btn(r, hi = null) {
  if (!window.WebGL2RenderingContext || (MODE === "s" && !m3Cfg(r))) return null;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "m3b";
  b.textContent = "3D";
  b.setAttribute("aria-label", tr("Zobacz góry w 3D"));
  b.onclick = () => open3d(r, hi);
  return b;
}
function m3Drop() {
  if (!M3) return;
  const m = M3;
  M3 = null;
  m.ob.disconnect();
  try {
    if (m.map) m.map.remove();
  } catch (e) {}
}
/* „3D” obok lupki, gdy na dużej mapie widać takie miejsce z bliska */
function m3Chip() {
  const b = $("m3chip"),
    W = MODE === "w",
    c = ML && ML.getZoom() > 8.5 && ML.getCenter(),
    /* najbliższy hub, którego punkty obejmują środek mapy; zimą najbliższy ośrodek do ok. 10 km */
    near = c
      ? R.filter(r => Math.abs(r.y - c.lat) < 0.5 && Math.abs(r.x - c.lng) < 0.7).sort(
          (a, z) => Math.hypot(a.x - c.lng, (a.y - c.lat) * 1.5) - Math.hypot(z.x - c.lng, (z.y - c.lat) * 1.5)
        )
      : [],
    id = (
      near.find(r => {
        if (W) return Math.abs(r.y - c.lat) < 0.09 && Math.abs(r.x - c.lng) < 0.13;
        const o = (m3Cfg(r) || {}).box;
        return o && c.lng > o[0] && c.lat > o[1] && c.lng < o[2] && c.lat < o[3];
      }) || {}
    ).id;
  b.hidden = !id || !window.WebGL2RenderingContext;
  b.onclick = () => id && open3d(byId[id]);
}
/* górna granica lasu zależy od szerokości geograficznej (Peru ok. 3800 m, Tatry 1550 m, Norwegia 700 m); tylko do kolorów terenu */
function m3Las(y) {
  const P = [
      [0, 3900],
      [28, 3700],
      [42, 2200],
      [46, 2000],
      [49.2, 1550],
      [57, 750],
      [62, 850],
      [70, 350]
    ],
    a = Math.min(70, Math.abs(y)),
    k = Math.max(
      1,
      P.findIndex(p => p[0] >= a)
    ),
    [p, q] = [P[k - 1], P[k]];
  return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]);
}
/* styl z terenem: okno „3D” i mapa u góry huba */
function m3Style(st, y, wys = 1.25) {
  const las = m3Las(y);
  st.layers = st.layers.filter(l => l.type !== "fill-extrusion");
  /* osobne źródło: cieniowanie i teren mają inną gęstość kafelków */
  st.sources.dem3 = { ...st.sources.dem, tileSize: 256, maxzoom: 12 };
  /* mocniejsze cienie i kolor od wysokości: lasy, hale, skała */
  const at = st.layers.findIndex(l => l.id === "hs"),
    light = document.body.classList.contains("light"),
    W = MODE === "w",
    H = W
      ? light
        ? ["#dce8e4", "#e6eeee", "#f0f5f9", "#f9fbfd", "#ffffff", "#ffffff"]
        : ["#15233a", "#1a2b45", "#293c5a", "#394e6f", "#4f6688", "#6a81a2"]
      : light
        ? ["#b9c98f", "#93b06f", "#a9b87f", "#c9bd97", "#b9b0a2", "#d9d6d0"]
        : ["#26331f", "#2b3f27", "#3d4a2f", "#4d4634", "#57524a", "#77736c"];
  st.layers[at] = {
    id: "hs",
    type: "hillshade",
    source: "dem3",
    paint: {
      "hillshade-exaggeration": W && light ? 0.5 : 0.75,
      "hillshade-shadow-color": light ? (W ? "#5f82b0" : "#4b4335") : "#000",
      "hillshade-highlight-color": light ? "#fff" : W ? "#9db4d3" : "#8f8a7c",
      "hillshade-accent-color": "rgba(0,0,0,0)"
    }
  };
  st.layers.splice(at, 0, {
    id: "hm",
    type: "color-relief",
    source: "dem3",
    paint: {
      "color-relief-opacity": W ? 0.92 : 0.8,
      "color-relief-color": ["interpolate", ["linear"], ["elevation"], ...[0.45, 0.77, 1, 1.16, 1.32, 1.61].flatMap((e, i) => [e * las, H[i]])]
    }
  });
  st.terrain = { source: "dem3", exaggeration: wys };
  st.sky = {
    "sky-color": light ? "#8fc1e8" : "#0f1c30",
    "horizon-color": light ? "#eaf3f8" : "#2b3a52",
    "fog-color": light ? "#eaf3f8" : "#2b3a52",
    "sky-horizon-blend": 0.35,
    "horizon-fog-blend": 0.6,
    "fog-ground-blend": 0.75
  };
}
/* z której strony patrzeć na hub: od miejscowości w stronę szczytów (Zakopane: na południe); szczyty dookoła = od południa */
function m3Dir(r) {
  const L = hkList(r)
    .filter(([h]) => !h.rt && pkKind(h) === "t")
    .map(([h]) => h.ll);
  if (!L.length) return 0;
  const c = miniCore(L),
    dx = (c.reduce((a, p) => a + p[0], 0) / c.length - r.x) * Math.cos((r.y * Math.PI) / 180),
    dy = c.reduce((a, p) => a + p[1], 0) / c.length - r.y;
  return Math.hypot(dx, dy) < 0.012 ? 0 : (Math.atan2(dx, dy) * 180) / Math.PI;
}
/* zima: pod górę, czyli przeciwnie do zjazdów i zgodnie z wyciągami; trasy na wszystkie strony = od południa */
function m3Up(F, r) {
  const k = Math.cos((r.y * Math.PI) / 180);
  let x = 0,
    y = 0,
    n = 0;
  F.forEach(f => {
    const c = f.geometry.coordinates,
      s = f.properties.t === "l" ? 1 : -1,
      z = c[c.length - 1],
      dx = (z[0] - c[0][0]) * k * s,
      dy = (z[1] - c[0][1]) * s;
    x += dx;
    y += dy;
    n += Math.hypot(dx, dy);
  });
  return !n || Math.hypot(x, y) < n * 0.15 ? 0 : (Math.atan2(x, y) * 180) / Math.PI;
}
/* pochylona mapa: wszystkie punkty na środku i możliwie duże w widocznym polu */
function m3Fit(map, L, pad) {
  const w = map.getContainer().clientWidth - pad.left - pad.right,
    h = map.getContainer().clientHeight - pad.top - pad.bottom;
  if (w < 40 || h < 40) return;
  for (let i = 0; i < 14; i++) {
    const P = L.map(p => map.project(p)),
      X = P.map(p => p.x),
      Y = P.map(p => p.y),
      [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
      dx = (x0 + x1 - w) / 2 - pad.left,
      dy = (y0 + y1 - h) / 2 - pad.top,
      z = -Math.log2(Math.max((x1 - x0) / w, (y1 - y0) / h, 0.02));
    if (Math.abs(dx) + Math.abs(dy) < 4 && Math.abs(z) < 0.03) return;
    map.panBy([dx, dy], { duration: 0 });
    map.jumpTo({ zoom: Math.min(13.2, map.getZoom() + Math.max(-1, Math.min(1, z)) * 0.8) });
  }
}
async function open3d(r, hi = null) {
  const W = MODE === "w",
    pt = !W && hi !== null && r.hikes[hi] && r.hikes[hi].ll, // otwarte z karty punktu: kamera patrzy na niego
    ov = ovBox();
  m3Drop();
  ov.innerHTML = `<div class="card hmc fcard m3c"><div class="m3map"></div><h3>${esc(r.n)}</h3><button type="button" class="ovx" id="hmx" aria-label="Zamknij">✕</button></div>`;
  ov.classList.add("full");
  $("hmx").onclick = () => closeAccount();
  const box = ov.querySelector(".m3map"),
    M = (M3 = { map: null });
  /* każde zamknięcie (✕, tło, „wstecz”, inne okno) zwalnia mapę */
  M.ob = new MutationObserver(() => {
    if (M3 === M && (!box.isConnected || ov.style.display === "none")) m3Drop();
  });
  M.ob.observe(ov, { attributes: true, attributeFilter: ["style"], childList: true });
  try {
    await mlLoad();
    const C = mlStyle.C,
      [st, D] = await Promise.all([mlDetailStyle(), W ? pmRuns(r) : pmGeo(r)]),
      o = W ? m3Box(D.b, D.up) : m3Cfg(r);
    if (!W) D.tr = pmTrails(D.b);
    if (C) mlStyle.C = C;
    if (M3 !== M) return;
    m3Style(st, r.y);
    st.layers.forEach(l => {
      if (l.type === "symbol") l.paint = { ...l.paint, "text-opacity": 1 };
    });
    const map = (M.map = new maplibregl.Map({
      container: box,
      style: st,
      center: pt || o.c,
      zoom: pt ? o.z + 1 : o.z,
      bearing: o.b,
      pitch: 60,
      maxPitch: 80,
      minZoom: 9,
      maxZoom: 15,
      maxBounds: o.box,
      pixelRatio: Math.min(devicePixelRatio || 1, 1.5), // ostrzej niepotrzebnie grzeje telefon
      attributionControl: { compact: true }
    }));
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    let pop = null,
      ruch = false;
    ["mousedown", "touchstart", "wheel"].forEach(e => map.once(e, () => (ruch = true)));
    /* cały ośrodek w kadrze; po wczytaniu wysokości jeszcze raz, chyba że ktoś już ruszył mapę */
    const fit = () => M3 === M && !pt && !ruch && m3Fit(map, D.p, { top: 110, bottom: 60, left: 18, right: 18 });
    map.on("style.load", () => {
      fit();
      map.once("idle", fit);
      if (W) {
        pmWinter(map, r, D, true);
        return pmFav(map);
      }
      pmSummer(map, r, D);
      pmLate(map, D, () => M3 === M);
      const put = () => {
        const P = pmPts(r);
        P.features.forEach((f, i) => (f.properties.i = m3Ix(r)[i]));
        map.getSource("pt").setData(P);
      };
      if (!map.getSource("pt")) return;
      put();
      map.on("click", e => {
        const f = map.queryRenderedFeatures(
          [
            [e.point.x - 16, e.point.y - 16],
            [e.point.x + 16, e.point.y + 16]
          ],
          { layers: ["pp", "po", "pn"] }
        )[0];
        if (pop) pop.remove();
        if (!f) return;
        const k = f.properties.i,
          html = () => hkPopHtml(r.id, k, r.hikes[k].n),
          p = (pop = new maplibregl.Popup({ offset: 14, closeOnClick: false, maxWidth: "260px", className: "hmpop" })
            .setLngLat(f.geometry.coordinates)
            .setHTML(html())
            .addTo(map));
        map.easeTo({ center: f.geometry.coordinates, offset: [0, 60], duration: 350 }); // dymek w całości na mapie
        hkPopBind(
          p,
          r.id,
          k,
          () => (closeAccount(), trvOpen(r.id, k)),
          () => (p.setHTML(html()), put())
        );
      });
    });
  } catch (e) {
    if (M3 !== M) return;
    m3Drop();
    box.innerHTML = `<div class="small" style="padding:16px">${tr("Nie udało się wczytać mapy.")}</div>`;
  }
}
const m3Ix = r =>
  hkList(r)
    .filter(([h]) => !h.rt)
    .map(([, k]) => k);
