/* ---------- próba: góry w 3D (tylko wybrane miejsca, tylko po stuknięciu „3D” na mapie karty) ----------
   Osobna mapa w oknie; po zamknięciu jest usuwana razem z pamięcią, więc zwykła mapa i start nic nie płacą. */
const M3_ON = { "h-zakopane": { c: [20.0, 49.232], b: 180, z: 11.4, box: [19.72, 49.1, 20.28, 49.36] } };
let M3 = null;
function m3Btn(r, hi = null) {
  if (MODE !== "s" || !M3_ON[r.id] || !window.WebGL2RenderingContext) return null;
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
    c = ML && MODE === "s" && ML.getZoom() > 8.5 && ML.getCenter(),
    id = c && Object.keys(M3_ON).find(k => (o => c.lng > o[0] && c.lat > o[1] && c.lng < o[2] && c.lat < o[3])(M3_ON[k].box));
  b.hidden = !id || !window.WebGL2RenderingContext;
  b.onclick = () => id && open3d(byIdS[id]);
}
async function open3d(r, hi = null) {
  const o = M3_ON[r.id],
    pt = hi !== null && r.hikes[hi] && r.hikes[hi].ll, // otwarte z karty punktu: kamera patrzy na niego
    ov = ovBox();
  m3Drop();
  ov.innerHTML = `<div class="card hmc m3c"><button type="button" class="ovx" id="hmx" aria-label="Zamknij">✕</button><h3>${esc(r.n)} 3D</h3><div class="hmmap m3map"></div></div>`;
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
      [st, D] = await Promise.all([mlDetailStyle(), pmTrails(r)]);
    if (C) mlStyle.C = C;
    if (M3 !== M) return;
    st.layers = st.layers.filter(l => l.type !== "fill-extrusion");
    st.layers.forEach(l => {
      if (l.type === "symbol") l.paint = { ...l.paint, "text-opacity": 1 };
    });
    /* osobne źródło: cieniowanie i teren mają inną gęstość kafelków */
    st.sources.dem3 = { ...st.sources.dem, tileSize: 256, maxzoom: 12 };
    /* mocniejsze cienie i kolor od wysokości: lasy, hale, skała */
    const at = st.layers.findIndex(l => l.id === "hs"),
      light = document.body.classList.contains("light"),
      H = light ? ["#b9c98f", "#93b06f", "#a9b87f", "#c9bd97", "#b9b0a2", "#d9d6d0"] : ["#26331f", "#2b3f27", "#3d4a2f", "#4d4634", "#57524a", "#77736c"];
    st.layers[at] = {
      id: "hs",
      type: "hillshade",
      source: "dem3",
      paint: {
        "hillshade-exaggeration": 0.75,
        "hillshade-shadow-color": light ? "#4b4335" : "#000",
        "hillshade-highlight-color": light ? "#fff" : "#8f8a7c",
        "hillshade-accent-color": "rgba(0,0,0,0)"
      }
    };
    st.layers.splice(at, 0, {
      id: "hm",
      type: "color-relief",
      source: "dem3",
      paint: {
        "color-relief-opacity": 0.8,
        "color-relief-color": ["interpolate", ["linear"], ["elevation"], ...[700, 1200, 1550, 1800, 2050, 2500].flatMap((e, i) => [e, H[i]])]
      }
    });
    st.terrain = { source: "dem3", exaggeration: 1.25 };
    st.sky = {
      "sky-color": light ? "#8fc1e8" : "#0f1c30",
      "horizon-color": light ? "#eaf3f8" : "#2b3a52",
      "fog-color": light ? "#eaf3f8" : "#2b3a52",
      "sky-horizon-blend": 0.35,
      "horizon-fog-blend": 0.6,
      "fog-ground-blend": 0.75
    };
    const map = (M.map = new maplibregl.Map({
      container: box,
      style: st,
      center: pt || o.c,
      zoom: pt ? o.z + 1 : o.z,
      bearing: o.b,
      pitch: 68,
      maxPitch: 75,
      minZoom: 10,
      maxZoom: 15,
      maxBounds: o.box,
      pixelRatio: Math.min(devicePixelRatio || 1, 1.5), // ostrzej niepotrzebnie grzeje telefon
      attributionControl: { compact: true }
    }));
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    let pop = null;
    map.on("style.load", () => {
      pmSummer(map, r, D);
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
