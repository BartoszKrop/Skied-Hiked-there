/* ---------- góry w 3D: mapa u góry każdego huba i ośrodka (m3Style, m3Fit; pmStart w 11f) i duże okno „3D” ----------
   Osobna mapa w oknie; po zamknięciu jest usuwana razem z pamięcią, więc zwykła mapa i start nic nie płacą. */
const M3_ON = { "h-zakopane": { c: [20.0, 49.232], b: 180, z: 11.4, box: [19.72, 49.1, 20.28, 49.36] } };
let M3 = null,
  M3BACK = null, // powrót ze strony szczytu do okna 3D (trvClose)
  M3MIN = true; // karty zsunięte do paska z nazwą (domyślnie)
/* ustawienia dużego okna: wpis ręczny albo policzone z punktów huba */
function m3Cfg(r) {
  if (M3_ON[r.id]) return M3_ON[r.id];
  const L = hkList(r)
    .filter(([h]) => !h.rt)
    .map(([h]) => h.ll);
  if (!L.length) return null;
  return m3Box(pmBox(m3Core(r, L), r), m3Dir(r));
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
/* granice okna 3D obejmują każdą kartę, z zapasem na widok (odległe cele: Czupel w Szczyrku, Śnieżnik w Kotlinie Kłodzkiej) */
const m3Room = (b, L) =>
  L.reduce(
    (o, x) => (x.ll ? [Math.min(o[0], x.ll[0] - 0.3), Math.min(o[1], x.ll[1] - 0.2), Math.max(o[2], x.ll[0] + 0.3), Math.max(o[3], x.ll[1] + 0.2)] : o),
    b
  );
/* punkty sąsiednich miejsc do 12 km od punktów tego miejsca (Štrbské Pleso i Zakopane, okolice Selli, Grindelwald i Lauterbrunnen), bez powtórek */
function m3Near(r) {
  const own = hkList(r)
      .filter(([h]) => !h.rt)
      .map(([h]) => ({ ll: h.ll, n: norm(hkShort(h)) })),
    C = m3Core(
      r,
      own.map(x => x.ll)
    ),
    out = [];
  if (!C.length) return out;
  R.forEach(q => {
    if (q.id === r.id || !q.hikes || Math.abs(q.x - r.x) > 1.2 || Math.abs(q.y - r.y) > 0.8) return;
    hkList(q).forEach(([h, k]) => {
      if (h.rt || !C.some(c => pinKm(c, h.ll) <= 12)) return;
      const n = norm(hkShort(h));
      if (own.some(x => pinKm(x.ll, h.ll) < (x.n === n ? 3 : 0.12))) return;
      own.push({ ll: h.ll, n });
      out.push({ r: q, k, ll: h.ll });
    });
  });
  return out;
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
  m3mSync();
}
/* „3D” obok lupki, gdy na dużej mapie widać takie miejsce z bliska */
function m3Chip() {
  if (m3mChip()) return;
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
/* jedna paleta ziemi dla każdego widoku 3D (główna mapa, okno 3D, mapka na karcie), wyprowadzona z kolorów płaskiej mapy (detColors, DET_W).
   wys = kolor od wysokości na progach M3_PROGI, las/skala/lod = pokrycie [kolor, siła] (zimą go nie ma: zostają 2–3 bliskie odcienie,
   żeby najpierw było widać trasy), cien i blask = cieniowanie [kolor, siła], rzezba = jego ostrość, stok = o ile ciemnieją strome zbocza z każdej strony (tylko główna mapa), brzeg = jasność brzegu fali */
const M3_PROGI = [0.45, 0.77, 1, 1.16, 1.32, 1.61], // ułamki wysokości granicy lasu (m3Las)
  M3_PAL = {
    sl: {
      tlo: "#f1e7d2",
      wys: ["#efe6cd", "#e4dfbc", "#e8dfbc", "#ecdebd", "#e6d9bf", "#ebe2d2"],
      las: ["#b9c290", 0.8],
      skala: ["#d9c7a6", 0.5],
      lod: ["#fffdf7", 0.9],
      cien: ["#5d4126", 0.72],
      blask: ["#fff9e6", 0.45],
      rzezba: 0.7,
      stok: 0.3,
      brzeg: 0.05
    },
    sd: {
      tlo: "#18130d",
      wys: ["#2a2417", "#322c1a", "#3a321f", "#443826", "#4e4234", "#5a4f41"],
      las: ["#292e17", 0.85],
      skala: ["#4b4034", 0.55],
      lod: ["#8c8069", 0.65],
      cien: ["#050302", 0.72],
      blask: ["#d9b283", 0.65],
      rzezba: 0.7,
      stok: 0.08,
      brzeg: 0.05
    },
    wl: {
      tlo: "#e8eef5",
      wys: ["#e6edf4", "#e9eff6", "#ecf2f8", "#eff4f9", "#f1f5fa", "#f2f6fa"],
      cien: ["#5f7fae", 0.72],
      blask: ["#ffffff", 0.55],
      rzezba: 0.7,
      stok: 0.3,
      brzeg: 0.03
    },
    wd: {
      tlo: "#152238",
      wys: ["#1a2b47", "#1e304d", "#223655", "#273d5d", "#2c4466", "#30496d"],
      cien: ["#060b15", 0.76],
      blask: ["#9dbce4", 0.52],
      rzezba: 0.7,
      stok: 0.08,
      brzeg: 0.05
    }
  },
  m3Pal = (light, W) => M3_PAL[(W ? "w" : "s") + (light ? "l" : "d")];
/* [kolor, siła] jako rgba() */
const m3Rgba = ([h, a]) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join()},${a})`;
/* paleta w liczbach dla shadera (14l) */
function m3Paleta(y, light, W) {
  const P = m3Pal(light, W),
    rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255),
    brak = [P.tlo, 0],
    [las, skala, lod] = [P.las || brak, P.skala || brak, P.lod || brak];
  return {
    las: m3Las(y),
    wys: new Float32Array(P.wys.flatMap(rgb)),
    kol: new Float32Array([las[0], skala[0], lod[0], P.cien[0], P.blask[0], P.tlo].flatMap(rgb)),
    sily: [las[1], skala[1], lod[1]],
    cien: P.cien[1],
    blask: P.blask[1],
    brzeg: P.brzeg,
    rzezba: P.rzezba,
    stok: P.stok
  };
}
function m3Kolor(y, light, W) {
  const las = m3Las(y);
  return ["interpolate", ["linear"], ["elevation"], ...M3_PROGI.flatMap((e, i) => [e * las, m3Pal(light, W).wys[i]])];
}
/* styl z terenem: okno „3D” i mapa u góry huba */
function m3Style(st, y, wys = 1.25, light = document.body.classList.contains("light"), W = MODE === "w") {
  /* łąki, parki i zabudowa to setki poszarpanych plam: w 3D zbędne i drogie, zostaje kolor od wysokości, woda i drogi */
  st.layers = st.layers.filter(l => l.type !== "fill-extrusion" && !(l.type === "fill" && /^(landcover|landuse|park|building)$/.test(l["source-layer"] || "")));
  /* osobne źródło: cieniowanie i teren mają inną gęstość kafelków */
  st.sources.dem3 = { ...DEM_3D };
  /* mocniejsze cienie i kolor od wysokości: lasy, hale, skała */
  const at = st.layers.findIndex(l => l.id === "hs");
  const P = m3Pal(light, W);
  st.layers[at] = {
    id: "hs",
    type: "hillshade",
    source: "dem3",
    paint: {
      "hillshade-exaggeration": P.rzezba,
      "hillshade-shadow-color": m3Rgba(P.cien),
      "hillshade-highlight-color": m3Rgba(P.blask),
      "hillshade-accent-color": "rgba(0,0,0,0)"
    }
  };
  st.layers.splice(at, 0, {
    id: "hm",
    type: "color-relief",
    source: "dem3",
    paint: { "color-relief-color": m3Kolor(y, light, W) }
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
  const c = m3Core(r, L),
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
function m3Fit(map, L, pad, max = 13.2) {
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
    map.jumpTo({ zoom: Math.min(max, map.getZoom() + Math.max(-1, Math.min(1, z)) * 0.8) });
  }
}
/* znaczniki na terenie: MapLibre przy ruchu czyta z karty graficznej, czy góra ich nie zasłania, i to przycina animację.
   Nie sprawdzamy wcale (przy tej gęstości pikseli odczyt i tak się mylił), więc mają pełne krycie */
function m3Calm(m) {
  m._updateOpacity = () => {};
  m3Reg(m);
  return m;
}
/* nazwy z podkładu pod punktami mapy 3D znikają: niewidoczne ikony zajmują ich miejsce w kolizjach. Znaczniki to zwykłe elementy
   strony, więc każdy ich widoczny kawałek (kropka, numer, podpis) dostaje prostokąt tej samej wielkości */
function m3Reg(m) {
  const map = m._map;
  if (!map) return;
  (map.m3mk = map.m3mk || new Set()).add(m);
  const drop = m.remove.bind(m);
  m.remove = () => {
    map.m3mk.delete(m);
    requestAnimationFrame(() => m3Blk(map));
    return drop();
  };
  requestAnimationFrame(() => m3Blk(map));
}
/* prostokąty pod znacznikami: źródło odświeżane tylko przy zmianie (inaczej „idle” wołałoby się w kółko) */
function m3Blk(map) {
  const src = map.style && map.getSource("blk");
  if (!src) return;
  const F = [];
  (map.m3mk || []).forEach(m => {
    const el = m.getElement(),
      R = el.getBoundingClientRect(),
      p = m.getLngLat(),
      x0 = R.left + R.width / 2,
      y0 = el.classList.contains("maplibregl-marker-anchor-bottom") ? R.bottom : R.top + R.height / 2;
    el.querySelectorAll("*").forEach(c => {
      const q = c.getBoundingClientRect(),
        w = Math.round(q.width),
        h = Math.round(q.height);
      if (!w || !h) return;
      const i = `blk-${w}-${h}`;
      if (!map.hasImage(i)) map.addImage(i, { width: w, height: h, data: new Uint8Array(w * h * 4) });
      F.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [p.lng, p.lat] },
        properties: { i, o: [Math.round(q.left + q.width / 2 - x0), Math.round(q.top + q.height / 2 - y0)] }
      });
    });
  });
  const sig = JSON.stringify(F);
  if (sig === src.m3sig) return;
  src.m3sig = sig;
  src.setData({ type: "FeatureCollection", features: F });
}
/* wołane w „style.load” przed dokładaniem własnych warstw: nasze nazwy leżą wyżej, więc ich to nie chowa */
function m3Hide(map) {
  map.addSource("blk", { type: "geojson", data: mlEmpty() });
  map.addLayer({
    id: "blk",
    type: "symbol",
    source: "blk",
    layout: { "icon-image": ["get", "i"], "icon-offset": ["get", "o"], "icon-allow-overlap": true, "icon-padding": 0 }
  });
  map.on("idle", () => m3Blk(map));
  m3Blk(map);
}
/* przy każdym ruchu palca MapLibre liczy punkt na terenie (blokujący odczyt z karty graficznej), którego nikt nie czyta:
   w czasie ruchu liczymy go bez terenu; stuknięcie i przytrzymanie dostają dokładny */
function m3Light(map) {
  const full = map.unproject;
  let mv = false;
  ["touchmove", "mousemove"].forEach(e =>
    map.getCanvasContainer().addEventListener(e, () => ((mv = true), setTimeout(() => (mv = false))), { capture: true, passive: true })
  );
  /* stuknięcie palcem: przeglądarka wysyła „mousemove” tuż przed „click”, a to miejsce musi być dokładne */
  ["touchend", "mousedown", "mouseup", "click"].forEach(e =>
    map.getCanvasContainer().addEventListener(e, () => (mv = false), { capture: true, passive: true })
  );
  map.unproject = p => (mv ? map.transform.screenPointToLocation(maplibregl.Point.convert(p)) : full.call(map, p));
}
/* teren: dalekie kafelki z siatką o połowę rzadszą (ok. 1/4 mniej trójkątów); wolny telefon (map.m3slow) ma rzadszą wszędzie.
   Prywatne pola MapLibre: przy podbiciu biblioteki sprawdzić */
function m3Mesh(map) {
  const t = map.terrain;
  if (!t || !t.getTerrainMesh || !t.meshSize) return;
  const full = t.getTerrainMesh,
    size = t.meshSize,
    low = { 0.5: {}, 0.75: {} },
    end = t.destroy;
  t.destroy = function () {
    Object.values(low).forEach(c => Object.values(c).forEach(m => m.destroy()));
    end.call(this);
  };
  t.getTerrainMesh = function (id) {
    const z = id.overscaledZ,
      blisko = !map.m3slow && z < 12 && z >= Math.max(...this.tileManager.getRenderableTiles().map(x => x.tileID.overscaledZ)),
      k = blisko ? 0.75 : 0.5,
      keep = this._meshCache;
    this._meshCache = low[k];
    this.meshSize = size * k;
    try {
      return full.call(this, id);
    } finally {
      this._meshCache = keep;
      this.meshSize = size;
    }
  };
}
/* telefon nie nadąża: mniej pikseli i rzadsza siatka, do zamknięcia okna. Tylko gdy nikt nie dotyka mapy (resize przerywa gest) */
function m3Slow(map) {
  map.m3slow = true;
  if (map.getPixelRatio() > 1) map.setPixelRatio(1);
  /* po zmianie gęstości bufor głębi jest pusty (znikają nazwy, stuknięcia trafiają obok): przerysuj od razu */
  if (map.painter.terrainFacilitator) map.painter.terrainFacilitator.depthDirty = true;
  map.redraw();
}
/* klatki przesuwania palcem: 30 klatek średnio ponad 45 ms = wolny; zmiana dopiero po puszczeniu i zatrzymaniu mapy */
function m3Pace(map) {
  let last = 0,
    sum = 0,
    n = 0,
    bad = 0,
    down = false;
  const el = map.getCanvasContainer();
  el.addEventListener("touchstart", () => (down = true), { passive: true });
  ["touchend", "touchcancel"].forEach(e => el.addEventListener(e, ev => (down = !!ev.touches.length), { passive: true }));
  map.on("render", () => {
    if (map.m3slow || !map.terrain || !map.isMoving()) return (last = 0);
    const t = performance.now(),
      d = t - last;
    if (last && d < 200) {
      sum += d;
      if (++n === 30) {
        bad = Math.max(bad, sum / n);
        sum = n = 0;
      }
    }
    last = t;
  });
  map.on("idle", () => {
    if (bad < 37 || down || map.m3slow || !map.terrain) return;
    /* najpierw trochę niższa gęstość (prawie niewidoczna), a gdy to nie pomoże albo jest naprawdę wolno, tryb oszczędny */
    if (bad > 60 || (map.m3px && bad > 45)) m3Slow(map);
    else if (!map.m3px) m3mPix(map, Math.min(map.getPixelRatio(), (map.m3px = 1.2)));
    bad = 0;
  });
}
/* czeka, aż skończy się lot kamery i ruch palcem: ciężkie dokładanie danych nie przycina animacji */
async function m3Still(map) {
  while (performance.now() < (map.m3end || 0) || map.isMoving()) await new Promise(k => setTimeout(k, 120));
}
/* kamera na punkt. easeTo nie podnosi środka na wysokość terenu (szczyt uciekał u góry z kadru), więc jedziemy sami, klatka po klatce, razem z wysokością;
   dotknięcie mapy przerywa jazdę. Na końcu poprawka, gdy wysokość wczytała się później */
function m3Fly(map, ll, cam, pad, ms, ok) {
  let n = 0,
    t0 = 0,
    last = 0,
    el = null, // wysokość celu wygładzona w czasie: teren doczytany w locie nie szarpie kamerą
    dt = 16;
  const no = (m3Fly.n = (m3Fly.n || 0) + 1),
    a = {
      c: map.getCenter(),
      z: map.getZoom(),
      p: map.getPitch(),
      r: map.getBearing(),
      e: map.getCenterElevation(),
      d: { top: 0, bottom: 0, ...map.getPadding() }
    },
    b = {
      z: cam.zoom ?? a.z,
      p: cam.pitch ?? a.p,
      r: a.r + ((((cam.bearing ?? a.r) - a.r + 540) % 360) - 180),
      d: { top: 0, bottom: 0, left: 0, right: 0, ...pad }
    },
    far = Math.hypot((ll[0] - a.c.lng) * 0.7, ll[1] - a.c.lat),
    up = far > 0.12 ? Math.min(2.5, Math.log2(far / 0.06)) : 0, // daleki cel: po drodze trochę wyżej
    up2 = () => cam.elev ?? map.queryTerrainElevation(ll) ?? a.e,
    put = t => {
      const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
        m = (x, y) => x + (y - x) * k;
      const h = up2();
      el = el === null ? h : el + (h - el) * (1 - Math.exp(-dt / 100));
      map.jumpTo({
        center: [m(a.c.lng, ll[0]), m(a.c.lat, ll[1])],
        zoom: m(a.z, b.z) - up * Math.sin(Math.PI * k),
        pitch: m(a.p, b.p),
        bearing: m(a.r, b.r),
        elevation: m(a.e, el),
        padding: { top: m(a.d.top, b.d.top), bottom: m(a.d.bottom, b.d.bottom), left: 0, right: 0 }
      });
    },
    slow = () => n > 8 && (performance.now() - t0) / n > 45 && !map.m3slow && m3Slow(map),
    end = () => map.once("idle", () => no === m3Fly.n && ok() && Math.abs(map.getCenterElevation() - up2()) > 15 && ((el = null), put(1)));
  map.stop();
  map.setCenterClampedToGround(false);
  const free = () => {
    if (no === m3Fly.n) m3Fly.n++;
    map.m3end = 0;
    map.setCenterClampedToGround(true);
  };
  ["mousedown", "touchstart", "wheel"].forEach(e => map.once(e, free));
  if (!ms) return (put(1), end());
  t0 = performance.now();
  map.m3end = t0 + ms + 300;
  const step = now => {
    if (no !== m3Fly.n || !ok()) return;
    n++;
    dt = last ? Math.min(100, now - last) : 16;
    last = now;
    const t = Math.max(0, Math.min(1, (now - t0) / ms)); // znacznik klatki bywa sprzed t0
    put(t);
    t < 1 || (now - t0 < ms + 300 && Math.abs(up2() - el) > 2) ? requestAnimationFrame(step) : (slow(), end());
  };
  requestAnimationFrame(step);
}
/* karta celu w oknie 3D: fakty, opis miejsca i oba przyciski (bez opinii: decyzja właściciela) */
function m3Goal(r, k, extra = "") {
  const h = r.hikes[k],
    s = hkState(r.id, k),
    hg = hikeNameHgt(h),
    q = (RATEH[r.id] || {})[k],
    o = descTr(h.o),
    B = (c, on, ic, t) => `<button type="button" class="btn${on ? " on" : ""}" data-s="${c}" aria-pressed="${on}">${ic}${tr(t)}</button>`;
  return `<button type="button" class="m3kn" data-s="go"><b>${esc(hg ? h.n.replace(/\s*\(\d{3,4}\s?m\)/, "") : h.n)}</b><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
<div class="m3km">${[extra, hg ? hg + " m" : "", h.d && tr(h.d), h.t].filter(Boolean).map(esc).join(", ")}${q && q.n ? ` ${rateHtml(q)}` : ""}</div>${o ? `<p>${esc(o)}</p>` : ""}${
    RO ? "" : `<div class="m3kb stb">${B("v", s === "v", CHK, "Byłem")}${B("p", s === "p", IC.plan, "Planuję")}</div>`
  }`;
}
const m3GoalAct = (r, k, s) => {
  if (s === "go") return (closeAccount(), openSheet(r.id), trvOpen(r.id, k));
  const old = curId;
  curId = r.id;
  try {
    s === "v" ? toggleHike(k) : togglePlanHike(k);
  } finally {
    curId = old;
  }
  if (old != null) renderSheet();
};
/* wszystkie trasy ośrodka: ulubione, potem po numerach, z samą nazwą, na końcu bez podpisu.
   p.q = klucz karty; trasy spoza krajów z identyfikatorem ośrodka nie mają p.k (więc i serca) */
async function m3Runs(r, D) {
  await psCounts();
  const M = new Map();
  D.own.forEach(f => {
    const p = f.properties,
      c = f.geometry.coordinates;
    if (p.t !== "r") return;
    p.q = p.k || "-|" + (pmNum(p) || psName(p) || c[0].map(v => v.toFixed(4)).join()) + "|" + p.c;
    const l = c.reduce((a, q, i) => (i ? a + Math.hypot((q[0] - c[i - 1][0]) * 0.7, q[1] - c[i - 1][1]) : 0), 0),
      o = M.get(p.q) || { p, l: 0, c: [] };
    o.l += l;
    o.c.push(c);
    if (psName(p)) o.p = p;
    M.set(p.q, o);
  });
  const n = o => PSF.n[o.p.k] || 0,
    g = o => (n(o) || FAVR[o.p.k] ? 0 : pmNum(o.p) ? 1 : psName(o.p) ? 2 : 3);
  const all = [...M.values()].sort(
    (a, b) =>
      g(a) - g(b) ||
      (g(a) === 0
        ? n(b) - n(a)
        : g(a) === 1
          ? pmNum(a.p).localeCompare(pmNum(b.p), "pl", { numeric: true })
          : g(a) === 2
            ? psName(a.p).localeCompare(psName(b.p), "pl", { numeric: true })
            : 0) ||
      b.l - a.l
  );
  /* bez numeru i nazwy: tylko do dotknięcia na mapie, bez karty (chyba że ośrodek nie ma innych) */
  const named = all.filter(o => g(o) < 3);
  D.x = named.length ? all.slice(named.length) : [];
  return named.length ? named : all;
}
function m3RunHtml(p) {
  const n = PSF.n[p.k] || 0;
  return `<div class="m3kn"><i class="prb" style="background:${PS_COL[p.c] || "#8a93a3"}"></i><b>${esc(psTitle(p))}</b></div>
<div class="m3km">${[tr(["zielona", "niebieska", "czerwona", "czarna"][p.c] || ""), n ? tr("ulubiona u") + " " + n + " " + tr(plur(n, "osoby", "osób", "osób")) : ""].filter(Boolean).map(esc).join(", ")}</div>
<div class="m3kb">${RO || !p.k ? "" : `<button type="button" class="btn m3fv${FAVR[p.k] ? " on" : ""}" data-s="fav" aria-pressed="${!!FAVR[p.k]}">${FAVR[p.k] ? IC.heartf : IC.heart}${tr("Lubię")}</button>`}<button type="button" class="btn" data-s="all">${tr("Wszystkie trasy")}</button></div>`;
}
/* 3D ośrodka albo miejsca: karty na dole prowadzą kamerę (lato: cele od najłatwiejszych, zima: ulubione trasy) */
function open3d(r, hi = null, back, route, build) {
  if (MODE === "w")
    return m3Open({
      back,
      t: r.n,
      r,
      cards: async D =>
        (await m3Runs(r, D)).map(o => ({
          k: o.p.q,
          line: o.c,
          t: psTitle(o.p),
          i: () => `<i class="prb" style="background:${PS_COL[o.p.c] || "#8a93a3"}"></i>`,
          html: () => m3RunHtml(o.p),
          act: s => {
            if (s === "fav") return psToggle(o.p.k);
          }
        }))
    });
  const ok = new Set(m3Ix(r));
  return m3Open({
    t: r.n,
    r,
    back,
    far: (q, k) => ({ k: q.id + "|" + k, ll: q.hikes[k].ll, n: hkShort(q.hikes[k]), html: () => m3Goal(q, k, q.n), act: s => m3GoalAct(q, k, s) }),
    sel: hi,
    route: rtOn(r) ? route || [] : null,
    build,
    cards: () =>
      hikeOrder(r)
        .filter(k => ok.has(k))
        .map(k => ({ k, ll: r.hikes[k].ll, n: hkShort(r.hikes[k]), html: () => m3Goal(r, k), act: s => m3GoalAct(r, k, s) }))
  });
}
/* podpis źródeł map przy krawędzi okna 3D */
const m3Src = W =>
  [
    ["OpenFreeMap", "https://openfreemap.org"],
    ["OpenMapTiles", "https://openmaptiles.org"],
    ["OpenStreetMap", "https://www.openstreetmap.org/copyright"],
    ...(W ? [["OpenSkiMap", "https://openskimap.org"]] : [])
  ]
    .map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`)
    .join(", ")
    .replace(/^/, "© ") + ", Mapterhorn";
/* kompas: z 3D na płasko (północ u góry), a na płasko pokazuje „3D” i wraca do poprzedniego widoku */
function m3Flat(map, box, b, ms, ok, hit) {
  const e = box.querySelector(".maplibregl-ctrl-compass"),
    flat = () => map.getPitch() < 20,
    sync = () => {
      const f = flat(),
        t = tr(f ? "Widok 3D" : "Widok z góry");
      if (e.title === t) return;
      e.classList.toggle("m3flat", f);
      e.title = t;
      e.setAttribute("aria-label", t);
    };
  e.addEventListener(
    "click",
    ev => {
      ev.stopImmediatePropagation();
      const f = flat(),
        c = map.getCenter();
      if (!f) b = map.getBearing();
      hit();
      m3Fly(map, [c.lng, c.lat], { pitch: f ? 60 : 0, bearing: f ? b : 0 }, map.getPadding(), ms, ok);
    },
    true
  );
  map.on("pitch", sync);
  sync();
}
/* kafelki wokół celu do pamięci przeglądarki i service workera (te same adresy, o które poprosi mapa) */
async function m3Pre(map, ll) {
  const src = ["omt", "dem3"].map(k => (map.getSource(k) || {}).tiles),
    U = [11, 12].flatMap(z =>
      offTiles([ll], z, z > 11 ? 0.04 : 0.02).flatMap(k =>
        src.map(q => q && !(z > 11 && q[0].startsWith("dem")) && demHttp(q[0].replace("{z}/{x}/{y}", k))).filter(Boolean)
      )
    );
  let i = 0;
  const one = async () => {
    while (i < U.length)
      await fetch(U[i++])
        .then(q => q.arrayBuffer())
        .catch(() => {});
  };
  await Promise.all([one(), one(), one()]);
}
/* build = otwarte z „Ułóż trasę”: od razu gotowe do stukania, bez kart; po zapisie „wstecz” wraca na stronę miejsca */
/* układanie trasy w oknie 3D, jak na dużej mapie: przytrzymanie zaczyna, stuknięcia dodają, stuknięcie w zaznaczony punkt go usuwa */
/* punkty startowe (parkingi, stacje) z okolicy wszystkich kart, widoczne zawsze */
function m3Starts(map, r, L) {
  const near = [[r.x, r.y], ...L.map(x => x.ll).filter(Boolean)];
  Object.values(RT_STARTS)
    .flat()
    .filter(([, x, y]) => near.some(([a, b]) => Math.abs(a - x) < 0.2 && Math.abs(b - y) < 0.13))
    .forEach(([n, x, y]) => {
      const e = document.createElement("div");
      e.className = "m3st";
      e.innerHTML = `<i></i><span>${esc(n.replace(/\s*\([^)]*\)/g, ""))}</span>`;
      e.onclick = ev => {
        ev.stopPropagation();
        if (map.rtStart) map.rtStart("@" + n);
      };
      m3Calm(new maplibregl.Marker({ element: e, opacityWhenCovered: "1" }).setLngLat([x, y]).addTo(map));
    });
}
function m3Route(map, r, card, P, back, build) {
  let p = [],
    H = [],
    held = false,
    t = null,
    at = null;
  const sh = document.createElement("section");
  sh.className = "m3rt";
  sh.hidden = true;
  card.append(sh);
  let ln = 0;
  /* pogrubione szlaki między punktami (14j) */
  const line = async () => {
      const no = ++ln,
        l = await rtLine(r, p).catch(() => null);
      if (no === ln && map.getStyle()) rtLineOn(map, l, pmTop(map));
    },
    draw = () => {
      card.classList.toggle("rton", !!(p.length || build));
      sh.hidden = !p.length && !build;
      if (!p.length) H = [];
      if (map.rtAt) map.rtAt.remove();
      rtMarks(map, r, p, m3Calm); // te same krążki co na dużej mapie (11c)
      line();
      rtCard(sh, r, p, build || !p.length ? "" : `<button type="button" class="rtib" data-a="x" aria-label="${tr("Anuluj")}">✕</button>`);
    },
    set = q => {
      H.push(p);
      p = q;
      draw();
    },
    tog = k => {
      const q = rtTog(p, k);
      if (q) set(q);
    },
    add = (pt, ll) => tog(trPick(r, p, pt, ll, map));
  sh.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.a === "u") return ((p = H.pop() || []), draw());
    if (b.dataset.a === "x") return ((p = []), draw());
    if (rtCardTap(sh, b, p, set)) return;
    const q = { id: "", p: p.slice(), name: rtName(r, p) },
      D = rtDoneable(r, q.p);
    let saved = false;
    const draft = { p: q.p, ok: () => (saved = true) },
      ret = () => (saved && build ? rtDone() : open3d(r, null, back, saved ? null : q.p, build)),
      save = () => rtSave(r, q, { draft });
    if (b.dataset.a === "go") return rtView(r, "", { draft, back: ret });
    if (b.dataset.s === "v") return rtWent(r, q, D, { draft, save, ret: () => (q.id ? rtView(r, q.id, { back: ret }) : ret()) });
    if (b.dataset.s !== "p") return;
    save();
    rtPlan(r, D);
    rtView(r, q.id, { back: ret });
  };
  const stop = () => clearTimeout(t),
    down = e => {
      stop();
      held = false;
      if (e.originalEvent.touches && e.originalEvent.touches.length > 1) return;
      const hit = p.length ? trHit(r, p, e.point, map) : null;
      if (!hit && (p.length || build)) return;
      at = e.point;
      t = setTimeout(() => {
        held = true;
        if (hit) return set(rtDrop(p, hit));
        add(at, e.lngLat);
      }, 550);
    },
    move = e => at && Math.hypot(e.point.x - at.x, e.point.y - at.y) > 8 && stop(),
    up = () => {
      stop();
      if (held) setTimeout(() => (held = false), 350); // puszczenie palca to jeszcze nie stuknięcie
    };
  ["mousedown", "touchstart"].forEach(n => map.on(n, down));
  ["mousemove", "touchmove"].forEach(n => map.on(n, move));
  ["mouseup", "touchend", "touchcancel"].forEach(n => map.on(n, up));
  ["movestart", "zoomstart"].forEach(n => map.on(n, stop));
  /* stuknięcie w punkt startowy przy układaniu */
  map.rtStart = k => {
    if (held || (!p.length && !build) || !rtPool(r).some(x => x.k === k)) return;
    tog(k);
  };
  p = P.slice();
  draw();
  return {
    tap: (pt, ll) => {
      if (held) return true;
      if (!p.length && !build) return false;
      add(pt, ll);
      return true;
    }
  };
}
/* ---- okno 3D gotowe przed stuknięciem ----
   Gdy mała mapka na karcie już stoi i nikt nie dotyka ekranu, w tle powstaje duża mapa tego miejsca (niewidoczna, wielkości ekranu): styl, teren,
   kafelki i szlaki. m3Open tylko ją przejmuje, więc tworzenie mapy i kompilacja grafiki nie wypadają po stuknięciu. Zawsze najwyżej jedna;
   znika z kartą, po zmianie miejsca i gdy aplikacja schodzi z ekranu. Bez niej przy oszczędzaniu danych, 2G i słabym telefonie. */
let M3PRE = null,
  m3Touch = 0;
["touchstart", "touchmove", "scroll", "wheel", "mousedown", "keydown"].forEach(e =>
  addEventListener(e, () => (m3Touch = Date.now()), { capture: true, passive: true })
);
document.addEventListener("visibilitychange", () => (document.hidden ? m3WarmDrop() : m3Again(1500)));
const m3Key = r => [r.id, MODE, document.body.classList.contains("light"), LANG].join("|");
function m3WarmDrop() {
  const P = M3PRE;
  M3PRE = null;
  if (!P || !P.map) return;
  P.map.remove();
  P.box.remove();
}
/* po zamknięciu okna albo powrocie do aplikacji: znowu gotowe, jeśli karta dalej jest otwarta */
function m3Again(ms) {
  setTimeout(() => !M3 && !document.hidden && curId && MINI && MINI.map && MINI.done && m3Warm(MINI.r, MINI.hi), ms);
}
/* gdzie okno się otwiera: na celu albo na całym miejscu */
const m3View = (cf, at, own) => ({ center: at || cf.c, zoom: at ? Math.min(13, Math.max(own ? 12 : 0, cf.z + 1.2)) : cf.z, bearing: cf.b, pitch: 60 });
const M3_OPT = () => ({
  maxPitch: 70, // płycej przy horyzoncie = mniej kafelków terenu
  maxZoom: 15,
  pixelRatio: Math.min(devicePixelRatio || 1, 1.5), // ostrzej niepotrzebnie grzeje telefon
  attributionControl: false // podpis: .mmat przy górnej krawędzi
});
const m3Text = st =>
  st.layers.forEach(l => {
    if (l.type === "symbol") l.paint = { ...l.paint, "text-opacity": 1 };
  });
async function m3Warm(r, hi = null) {
  const W = MODE === "w",
    net = navigator.connection || {};
  if (
    M3 ||
    m3mBusy() ||
    !window.WebGL2RenderingContext ||
    net.saveData ||
    liteLevel() ||
    /2g/.test(net.effectiveType || "") ||
    navigator.deviceMemory < 4 ||
    (!W && !m3Cfg(r))
  )
    return;
  const key = m3Key(r),
    at = !W && hi != null && r.hikes[hi] ? r.hikes[hi].ll || null : null;
  let P = M3PRE;
  if (P && P.key === key) {
    /* ta sama karta, inny szlak: tylko kadr */
    if (P.map && P.hi !== hi) P.map.jumpTo(m3View(P.cf, at));
    P.hi = hi;
    return;
  }
  m3WarmDrop();
  P = M3PRE = { key, hi, map: null };
  const ok = () => M3PRE === P && !M3;
  try {
    await new Promise(k => setTimeout(k, 700)); // przy szybkim przeskakiwaniu po kartach nic nie budujemy
    if (!ok()) return;
    /* cisza: 0,6 s bez dotyku i wolna chwila przeglądarki */
    for (let n = 0; n < 60 && (Date.now() - m3Touch < 600 || SHUNTIL > Date.now()); n++) await new Promise(k => setTimeout(k, 250));
    await new Promise(k => (window.requestIdleCallback ? requestIdleCallback(k, { timeout: 1500 }) : setTimeout(k, 200)));
    if (!ok()) return;
    const C = mlStyle.C,
      [st, D] = await Promise.all([mlDetailStyle(), W ? pmRuns(r) : pmGeo(r)]);
    if (C) mlStyle.C = C;
    if (!ok()) return;
    if (!W) pmTrails(D.b); // pliki szlaków zostają w pamięci (tnCell)
    m3Style(st, r.y);
    m3Text(st);
    P.cf = W || !m3Cfg(r) ? m3Box(D.b, W ? D.up : m3Dir(r)) : m3Cfg(r);
    P.box = document.createElement("div");
    P.box.className = "m3map m3pre";
    P.box.setAttribute("aria-hidden", "true");
    document.body.append(P.box);
    const a = P.hi === hi ? at : !W && P.hi != null ? r.hikes[P.hi].ll : null,
      map = (P.map = new maplibregl.Map({ container: P.box, style: st, ...m3View(P.cf, a), minZoom: 9, ...M3_OPT() }));
    map.on("style.load", () => {
      P.ok = true;
      if (!ok()) return;
      P.mesh = true;
      m3Mesh(map);
      if (!a) m3Fit(map, D.p, { top: 110, bottom: 190, left: 18, right: 18 });
    });
  } catch (e) {
    if (M3PRE === P) m3WarmDrop();
  }
}
/* gotowa mapa dla tego okna albo null; zwolniona inna */
function m3Take(o) {
  const P = M3PRE;
  if (!P || !P.map || o.own || P.key !== m3Key(o.r)) return (m3WarmDrop(), null);
  M3PRE = null;
  P.box.classList.remove("m3pre");
  P.box.removeAttribute("aria-hidden");
  return P;
}
/* okno 3D z kartami: { t tytuł, r miejsce (teren, kierunek, sieć szlaków), cards(D) → [{k, ll | line, n, no, html, act}], sel, own = tylko punkty z kart, po numerach,
   route = można układać trasę (zaczęte punkty) } */
async function m3Open(o) {
  const W = MODE === "w",
    r = o.r,
    ov = ovBox(),
    quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
  m3Drop();
  ov.innerHTML = `<div class="card hmc fcard m3c"><div class="m3map"></div><h3>${esc(o.t)}</h3><button type="button" class="ovx" id="hmx" aria-label="Zamknij">✕</button><div class="m3k" hidden><div class="m3kt"><button type="button" class="m3kc" aria-haspopup="true"></button>${o.bar ? `<div class="m3kd"></div>` : ""}</div><div class="m3kl"></div></div><div class="m3ls" hidden></div><div class="mmat">${m3Src(W)}</div></div>`;
  ov.classList.add("full");
  $("hmx").onclick = () => (o.back ? o.back() : closeAccount());
  /* nazwa miejsca w nagłówku otwiera jego stronę (nie w oknie wyjazdu i trasy: tam nagłówek to ich nazwa) */
  if (!o.own) {
    const h = ov.querySelector(".m3c h3");
    h.style.cursor = "pointer";
    h.setAttribute("role", "button");
    h.tabIndex = 0;
    h.onclick = () => (closeAccount(), openSheet(r.id));
  }
  const pre = m3Take(o);
  if (pre) ov.querySelector(".m3map").replaceWith(pre.box);
  const box = ov.querySelector(".m3map"),
    kb = ov.querySelector(".m3k"),
    kl = ov.querySelector(".m3kl"),
    M = (M3 = { map: pre ? pre.map : null }),
    ok = () => M3 === M;
  m3mSync();
  /* zmiana rozmiaru od razu rysuje całą klatkę: tylko gdy okno nie zajmuje całego ekranu */
  if (pre && (box.clientWidth !== pre.map.getCanvas().clientWidth || box.clientHeight !== pre.map.getCanvas().clientHeight)) pre.map.resize();
  /* każde zamknięcie (✕, tło, „wstecz”, inne okno) zwalnia mapę */
  M.ob = new MutationObserver(() => {
    if (!ok() || (box.isConnected && ov.style.display !== "none")) return;
    m3Drop();
    m3Again(900);
  });
  M.ob.observe(ov, { attributes: true, attributeFilter: ["style"], childList: true });
  try {
    await mlLoad();
    const C = mlStyle.C,
      [st, D] = await Promise.all([mlDetailStyle(), W ? pmRuns(r) : pmGeo(r)]);
    if (C) mlStyle.C = C;
    if (!ok()) return;
    const L = await o.cards(D);
    if (!ok()) return;
    /* punkty sąsiednich miejsc: na mapie od razu, karta dochodzi po stuknięciu */
    const nb = o.far ? m3Near(r) : [],
      isNb = (x, k) => x.r.id + "|" + x.k === k,
      nb0 = nb.find(x => isNb(x, o.sel));
    if (nb0) L.push(o.far(nb0.r, nb0.k));
    if (o.own) {
      D.p = L.map(x => x.ll);
      D.b = pmBox(D.p, r);
    }
    const cf = W || o.own || !m3Cfg(r) ? m3Box(D.b, W ? D.up : m3Dir(r)) : m3Cfg(r);
    const seen = new Set(); // wczytane kafelki szlaków
    if (!W && !o.own) D.tr = pmTrails(D.b, seen).then(f => (D.f = f));
    let cur = Math.max(
        0,
        L.findIndex(x => x.k === o.sel)
      ),
      moved = !!o.cam;
    const at0 = o.sel != null && L[cur] && L[cur].k === o.sel ? L[cur].ll : null;
    if (!pre) {
      m3Style(st, r.y);
      m3Text(st);
    }
    /* po wejściu nic nie jest zaznaczone, chyba że okno otwarto na konkretnym celu */
    let picked = o.sel != null && !!L[cur] && L[cur].k === o.sel;
    const view = { ...m3View(cf, at0, o.own), ...(o.cam ? { center: o.cam.c, zoom: o.cam.z, bearing: o.cam.b, pitch: o.cam.p } : {}) },
      room = m3Room(cf.box, L.concat(nb)),
      map = pre ? pre.map : (M.map = new maplibregl.Map({ container: box, style: st, ...view, minZoom: o.own ? 6 : 9, maxBounds: room, ...M3_OPT() }));
    if (pre) {
      map.setMaxBounds(room);
      if (at0 || o.cam) map.jumpTo(view);
    }
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    m3Light(map);
    m3Pace(map);
    m3Flat(map, box, cf.b, quick ? 0 : 700, ok, () => (moved = true));
    ["mousedown", "touchstart", "wheel"].forEach(e => map.once(e, () => (moved = true)));
    const low = () => (kb.hidden ? 40 : kb.offsetHeight + 16),
      fit = () =>
        ok() &&
        !at0 &&
        !moved &&
        m3Fit(map, D.p, o.own ? { top: 170, bottom: low() + 30, left: 56, right: 70 } : { top: 110, bottom: low() + 20, left: 18, right: 18 }),
      /* pinezka wybranego celu; przy planie i trasie każdy punkt ma swój numer */
      pins = [],
      pin = (x, i) => {
        const e = document.createElement("div");
        e.className = "m3p";
        e.innerHTML = `<span>${esc(x.n)}</span>${x.no != null ? `<b>${esc(x.no)}</b>` : ""}<i></i>`;
        e.onclick = ev => (ev.stopPropagation(), RB && RB.tap(map.project(x.ll), { lng: x.ll[0], lat: x.ll[1] }) ? 0 : go(i, true));
        return m3Calm(new maplibregl.Marker({ element: e, anchor: "bottom", opacityWhenCovered: "1" }).setLngLat(x.ll).addTo(map));
      },
      mark = fly => {
        const x = L[cur];
        if (!x) return;
        kb.querySelector(".m3kc").innerHTML =
          `${cur + 1} ${tr("z")} ${L.length}<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>`;
        picked = picked || !!fly;
        if (!picked) bar();
        else if (x.line) {
          if (map.getSource("sel"))
            map.getSource("sel").setData({ type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: x.line } });
        } else if (o.own) pins.forEach((p, i) => p.getElement().classList.toggle("on", i === cur));
        else {
          if (pins[0]) pins[0].remove();
          pins[0] = pin(x, cur);
          pins[0].getElement().classList.add("on");
          bar();
        }
        if (!fly) return;
        moved = true;
        const c = x.ll || x.line.flat()[Math.floor(x.line.flat().length / 2)],
          z = Math.max(map.getZoom(), Math.min(13, Math.max(11.6, cf.z + 1)));
        const at = map.getCenter(),
          ride = ms => m3Fly(map, c, { zoom: z, pitch: map.getPitch() < 20 ? 0 : 62 }, { top: 110, bottom: low() }, ms, () => ok() && L[cur] === x);
        if (o.own) near(cur);
        if (!o.own && !W) ahead(cur);
        if (!o.own && !W) D.tr.then(() => ok() && net(c)); // szlaki przy celu poza kadrem huba
        /* cel w innych górach: krótkie przygaszenie zamiast przelotu nad niewczytaną mapą */
        if (Math.hypot((at.lng - c[0]) * 0.7, at.lat - c[1]) > 0.4) {
          box.classList.add("m3go");
          setTimeout(() => {
            if (!ok() || L[cur] !== x) return;
            ride(0);
            const on = () => box.classList.remove("m3go");
            map.once("idle", on);
            setTimeout(on, 1200);
          }, 160);
        } else ride(quick ? 0 : 1100);
      },
      /* plan i trasa: szlaki wokół wybranego celu, a w tle teren i mapa trzech następnych oraz poprzedniego */
      done = new Set(),
      net = async ll => {
        const f = await pmTrailsAt(ll, seen);
        if (!f.length || !ok()) return;
        D.f = D.f.concat(f);
        await m3Still(map);
        if (!ok()) return;
        if (map.getSource("tn")) map.getSource("tn").setData({ type: "FeatureCollection", features: D.f });
      },
      near = async i => {
        if (W || !L[i]) return;
        await net(L[i].ll);
        const lite = navigator.connection || {};
        if (lite.saveData || /2g/.test(lite.effectiveType || "")) return;
        await new Promise(k => (map.loaded() ? k() : (map.once("idle", k), setTimeout(k, 4000))));
        for (const j of [i + 1, i + 2, i + 3, i - 1]) {
          if (!ok() || cur !== i) return;
          if (!L[j] || done.has(j)) continue;
          done.add(j);
          await net(L[j].ll);
          await m3Pre(map, L[j].ll);
        }
      };
    /* po dolocie w tle teren i mapa sąsiednich kart, żeby następny lot nie doczytywał */
    const ahead = async i => {
      const lite = navigator.connection || {};
      if (lite.saveData || /2g/.test(lite.effectiveType || "")) return;
      await m3Still(map);
      for (const j of [i + 1, i - 1]) {
        if (!ok() || cur !== i) return;
        if (L[j] && L[j].ll) await m3Pre(map, L[j].ll);
      }
    };
    let RB = null; // układanie trasy
    const /* stuknięcie w punkt przesuwa karty, przesunięcie kart prowadzi kamerę */
      go = (i, jump) => {
        cur = i;
        mark(true);
        if (jump) {
          kl._skip = Date.now() + 700;
          kl.scrollTo({ left: kl.children[i].offsetLeft - kl.children[0].offsetLeft, behavior: "auto" });
        }
      },
      draw = i => (kl.children[i].innerHTML = L[i].html());
    if (L.length) {
      kl.innerHTML = L.map(() => `<article class="m3kk"></article>`).join("");
      L.forEach((x, i) => draw(i));
      kb.hidden = false;
      if (cur) kl.scrollLeft = kl.children[cur].offsetLeft - kl.children[0].offsetLeft;
      let t = 0;
      kl.addEventListener("scroll", () => {
        if (kl._skip > Date.now()) return;
        clearTimeout(t);
        t = setTimeout(() => {
          const step = L.length > 1 ? kl.children[1].offsetLeft - kl.children[0].offsetLeft : 1,
            i = Math.max(0, Math.min(L.length - 1, Math.round(kl.scrollLeft / step)));
          if (ok() && i !== cur) go(i);
        }, 90);
      });
      kl.onclick = e => {
        const b = e.target.closest("button"),
          c = e.target.closest(".m3kk");
        if (!c) return;
        const i = [...kl.children].indexOf(c);
        if (kl._drag > Date.now()) return;
        if (M3MIN) return (min(false), i !== cur && go(i, true));
        if (b && b.dataset.s === "all") return list(true);
        if (b && b.dataset.s === "go") return away(i);
        if (!b) return i !== cur || !moved || !picked ? go(i, i !== cur) : 0;
        L[i].act(b.dataset.s);
        if (!ok()) return;
        draw(i);
        put();
        o.bar && i === cur ? mark(false) : bar();
      };
    }
    /* zsuwanie kart: w dół zostaje sam pasek z nazwą, w górę albo dotknięcie wraca */
    const min = v => {
      M3MIN = v;
      kb.classList.toggle("min", v);
    };
    min(M3MIN);
    {
      let y0 = null,
        x0 = 0;
      kl.addEventListener("pointerdown", e => ((y0 = e.clientY), (x0 = e.clientX)));
      kl.addEventListener("pointercancel", () => (y0 = null)); // przesuwanie w bok przejmuje przeglądarka
      kl.addEventListener("pointerup", e => {
        const d = y0 === null ? 0 : e.clientY - y0;
        y0 = null;
        if (Math.abs(d) < 30 || Math.abs(d) < Math.abs(e.clientX - x0)) return;
        kl._drag = Date.now() + 300;
        min(d > 0);
      });
    }
    /* spis kart pod licznikiem */
    const ls = ov.querySelector(".m3ls"),
      list = v => {
        ls.hidden = !v;
        if (!v) return (ls.innerHTML = "");
        ls.innerHTML = `<div class="m3lh"><b>${esc(o.t)}</b><button type="button" class="btn" data-i="x" aria-label="${tr("Zamknij")}">✕</button></div><div class="m3ll">${L.map((x, i) => `<button type="button" data-i="${i}"${i === cur ? ' class="on" aria-current="true"' : ""}>${x.no != null ? `<em>${esc(x.no)}</em>` : x.i ? x.i() : ""}<span>${esc(x.t || x.n)}</span></button>`).join("")}</div>`;
        const on = ls.querySelector(".on");
        if (on) ls.lastChild.scrollTop = on.offsetTop - ls.lastChild.offsetTop - 90;
      };
    kb.querySelector(".m3kc").onclick = () => list(true);
    ls.onclick = e => {
      const b = e.target.closest("button");
      if (!b) return;
      list(false);
      if (b.dataset.i !== "x") go(+b.dataset.i, true);
    };
    /* nazwa na karcie otwiera stronę szczytu; „wstecz” wraca do tej karty i tego widoku, a pod oknem zostaje to, co było */
    const away = i => {
      const c = map.getCenter(),
        cam = { c: [c.lng, c.lat], z: map.getZoom(), b: map.getBearing(), p: map.getPitch(), e: map.getCenterElevation(), d: map.getPadding() },
        was = curId && !LOW ? { id: curId, trv: TRV } : null,
        md = MODE;
      L[i].act("go");
      M3BACK = () => {
        M3BACK = null;
        TRV = null;
        if (MODE !== md) return closeSheet();
        if (was) {
          if (curId !== was.id) openSheet(was.id);
          TRV = was.trv;
          renderSheet();
        } else closeSheet();
        m3Open({ ...o, sel: L[i].k, cam });
      };
    };
    /* pasek obok licznika (wybór dnia) i numery już zaplanowanych celów */
    const mk = [],
      bar = () => {
        if (!o.bar) return;
        const b = kb.querySelector(".m3kd");
        b.innerHTML = o.bar();
        b.onclick = e => {
          const x = e.target.closest("button");
          if (!x) return;
          o.barAct(x.dataset.d);
          bar();
          L.forEach((q, i) => draw(i));
        };
        mk.splice(0).forEach(m => m.remove());
        if (map.isStyleLoaded() || M.ready)
          o.marks().forEach(q => {
            if (picked && L[cur] && L[cur].ll === q.ll) return; // wybrany cel ma numer na swojej pinezce
            const e = document.createElement("div");
            e.className = "m3p";
            e.innerHTML = `<b>${esc(q.no)}</b><i></i>`;
            mk.push(m3Calm(new maplibregl.Marker({ element: e, anchor: "bottom", opacityWhenCovered: "1" }).setLngLat(q.ll).addTo(map)));
          });
      };
    bar();
    const put = () => {
      if (W || o.own || !map.getSource("pt")) return;
      const P = pmPts(r);
      P.features.forEach((f, i) => (f.properties.i = m3Ix(r)[i]));
      nb.forEach(x => {
        const f = pmPt(x.r, x.r.hikes[x.k], x.k);
        f.properties.i = x.r.id + "|" + x.k;
        f.properties.o += 10; // nazwy tego miejsca mają pierwszeństwo
        P.features.push(f);
      });
      map.getSource("pt").setData(P);
    };
    const start = () => {
      M.ready = true;
      if (!pre || !pre.mesh) m3Mesh(map);
      m3Hide(map);
      bar();
      fit();
      map.once("idle", fit);
      if (o.cam) {
        map.setCenterClampedToGround(false);
        map.jumpTo({ center: o.cam.c, zoom: o.cam.z, bearing: o.cam.b, pitch: o.cam.p, elevation: o.cam.e, padding: o.cam.d });
      }
      if (ME && Math.abs(ME.x - r.x) < 1 && Math.abs(ME.y - r.y) < 0.7) {
        m3Calm(new maplibregl.Marker({ element: meEl(map), opacityWhenCovered: "1" }).setLngLat([ME.x, ME.y]).addTo(map));
      }
      if (W) {
        pmWinter(map, r, D, true);
        pmFav(map);
        map.addSource("sel", { type: "geojson", data: mlEmpty() });
        pmLine(map, "selc", "sel", "#ffffff", pmW(7, 17));
        pmLine(map, "sell", "sel", ["literal", "#ffb21c"], pmW(4.5, 12));
        ["pr", "pf"].forEach(l => map.moveLayer(l, pmTop(map)));
        mark(false);
        map.on("click", e => {
          /* wyciąg jak na płaskiej mapie: wygrywa, gdy stuknięto prosto w niego albo obok nie ma trasy */
          const at = (d, layers) =>
              map.queryRenderedFeatures(
                [
                  [e.point.x - d, e.point.y - d],
                  [e.point.x + d, e.point.y + d]
                ],
                { layers: layers.filter(l => map.getLayer(l)) }
              )[0],
            lift = at(6, ["no", "nm"]) ? null : at(6, ["pl"]) || (!at(12, ["pf", "pr"]) && at(12, ["pl"]));
          if (lift) return psLiftPop(map, lift, e.lngLat, D.f);
          const f = map
              .queryRenderedFeatures(
                [
                  [e.point.x - 12, e.point.y - 12],
                  [e.point.x + 12, e.point.y + 12]
                ],
                { layers: ["no", "nm", "pf", "pr"].filter(l => map.getLayer(l)) }
              )
              .find(f => f.properties.q),
            i = f ? L.findIndex(x => x.k === f.properties.q) : -1,
            x = f && i < 0 && D.x.find(x => x.p.q === f.properties.q);
          if (f) {
            /* to samo okienko co na zwykłej mapie: nazwa, długość, różnica wysokości */
            const F = D.own.filter(g => g.properties.q === f.properties.q);
            if (F.length)
              psCardPop(
                map,
                (F.find(g => psName(g.properties)) || F[0]).properties,
                e.lngLat,
                psLongest(
                  F.map(g => g.geometry.coordinates),
                  e.lngLat
                )
              );
          }
          if (i >= 0) return go(i, true);
          if (!x) return;
          map.getSource("sel").setData({ type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: x.c } });
          kb.querySelector(".m3kc").innerHTML = `<i class="prb" style="background:${PS_COL[x.p.c] || "#8a93a3"}"></i>${tr("Trasa bez numeru i nazwy")}`;
        });
        if (o.ready) o.ready(map, ok, { still: () => (moved = true), pins, kb }); // film z nagranego dnia (14q)
        return;
      }
      if (o.own) {
        pmSummerNet(map, D);
        lfBind(map);
        L.forEach((x, i) => pins.push(pin(x, i)));
      } else pmSummer(map, r, D);
      if (o.ready) o.ready(map, ok, { still: () => (moved = true), pins, kb });
      if (D.tr) pmLate(map, D, ok);
      else near(cur);
      mark(!!at0 && !o.cam);
      m3Starts(map, r, L);
      const pts = !o.own && !!map.getSource("pt");
      if (pts) {
        put();
        if (o.route) RB = m3Route(map, r, box.parentNode, o.route, o.back, o.build);
      }
      map.on("click", e => {
        if (RB && RB.tap(e.point, e.lngLat)) return;
        if (!pts) return tnTap(e.point, e.lngLat, map);
        /* najbliższy palca: punkty sąsiednich miejsc bywają gęsto */
        const far = f => {
            const q = map.project(f.geometry.coordinates);
            return Math.hypot(q.x - e.point.x, q.y - e.point.y);
          },
          F = map.queryRenderedFeatures(
            [
              [e.point.x - 16, e.point.y - 16],
              [e.point.x + 16, e.point.y + 16]
            ],
            { layers: ["pp", "po", "pn"] }
          ),
          f = F.sort((a, b) => far(a) - far(b))[0],
          x = f && nb.find(x => isNb(x, f.properties.i));
        if (x && !L.some(c => c.k === f.properties.i)) {
          L.push(o.far(x.r, x.k));
          kl.insertAdjacentHTML("beforeend", `<article class="m3kk"></article>`);
          draw(L.length - 1);
        }
        const i = f ? L.findIndex(x => x.k === f.properties.i) : -1;
        if (i >= 0) go(i, true);
        else tnTap(e.point, e.lngLat, map);
      });
    };
    if (pre && pre.ok) start();
    else map.on("style.load", start);
  } catch (e) {
    if (!ok()) return;
    m3Drop();
    kb.hidden = true;
    box.innerHTML = `<div class="small" style="padding:90px 16px 16px">${tr("Nie udało się wczytać mapy.")}</div>`;
  }
}
/* plan letniego wyjazdu: cele po dniach (numer = dzień); zimą jeden ośrodek, więc zwykłe 3D */
const trip3dL = t =>
  (t.items || [])
    .filter(i => i.day && i.p && !i.custom)
    .map(i => {
      const r = byId[i.p],
        k = r ? (r.hikes || []).findIndex(h => hkIs(h, i.n)) : -1;
      return k >= 0 && onMap(r.hikes[k]) ? { r, k, d: i.day } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.d - b.d);
function trip3d(t, back) {
  if (t.mode === "w") return tripBase(t) && open3d(tripBase(t), null, back);
  const L = trip3dL(t),
    day = d =>
      t.from
        ? new Date(+new Date(t.from + "T12:00") + (d - 1) * 864e5).toLocaleDateString(LOC(), { weekday: "short", day: "numeric", month: "numeric" })
        : tr("Dzień") + " " + d;
  if (!L.length) return;
  m3Open({
    t: t.name || tr("Wyjazd"),
    r: L[0].r,
    own: true,
    back,
    sel: L[0].r.id + "|" + L[0].k, // od razu pierwszy cel
    cards: () =>
      L.map(x => ({
        k: x.r.id + "|" + x.k,
        ll: x.r.hikes[x.k].ll,
        n: hkShort(x.r.hikes[x.k]),
        no: x.d,
        html: () => m3Goal(x.r, x.k, day(x.d)),
        act: s => m3GoalAct(x.r, x.k, s)
      }))
  });
}
/* układanie dnia na mapie 3D: karta celu ma „Dodaj na dzień N”, dni wybiera się obok licznika (0 = do ustalenia) */
function trip3dPick(t, r, day, back) {
  const n = tripDays(t),
    has = h => t.items.find(i => i.p === r.id && !i.custom && hkIs(h, i.n));
  let d = day || (n ? Array.from({ length: n }, (_, i) => i + 1).find(x => !t.items.some(i => i.day === x)) || 1 : 0);
  const lab = x => (x ? tr("dzień") + " " + x : tr("do ustalenia")),
    ok = new Set(m3Ix(r));
  m3Open({
    t: r.n,
    r,
    back,
    bar: () =>
      n
        ? [0, ...Array.from({ length: n }, (_, i) => i + 1)]
            .map(
              x =>
                `<button type="button" data-d="${x}" class="${x === d ? "on" : ""}" aria-pressed="${x === d}" aria-label="${esc(lab(x))}">${x || "?"}</button>`
            )
            .join("")
        : "",
    barAct: x => (d = +x),
    marks: () =>
      r.hikes
        .map((h, k) => {
          const i = ok.has(k) && has(h);
          return i ? { ll: h.ll, no: i.day || "?" } : null;
        })
        .filter(Boolean),
    cards: () =>
      hikeOrder(r)
        .filter(k => ok.has(k))
        .map(k => {
          const h = r.hikes[k];
          return {
            k,
            ll: h.ll,
            n: hkShort(h),
            get no() {
              const i = has(h);
              return i ? i.day || "?" : null;
            },
            html: () => {
              const i = has(h),
                here = i && (i.day || 0) === d,
                b = i ? (here ? CHK + lab(d) : tr("Przenieś na") + " " + lab(d)) : IC.plus + tr(d ? "Dodaj na" : "Dodaj") + " " + lab(d);
              return (
                m3Goal(r, k).replace(/<div class="m3kb stb">[\s\S]*$/, "") +
                `<div class="m3kb"><button type="button" class="btn${here ? " in" : ""}" data-s="day" aria-pressed="${!!here}">${b}</button>${i ? `<button type="button" class="btn m3rm" data-s="rm" aria-label="${tr("Usuń z wyjazdu")}">${IC.trash}</button>` : ""}</div>`
              );
            },
            act: async s => {
              if (s === "go") return (closeAccount(), openSheet(r.id), trvOpen(r.id, k));
              const i = has(h);
              if (s === "day") {
                if (i) i.day = d;
                else t.items.push(Object.assign({ p: r.id, n: h.n, day: d, at: Date.now() }, t.shared ? { by: meName() } : {}));
              } else t.items = t.items.filter(x => x !== i);
              tripSave();
              renderTrips();
            }
          };
        })
  });
}
/* trasa: jej punkty po kolei, bez prostych linii między nimi (zasada właściciela) */
function route3d(r, t, back, walk) {
  const L = t.p.map((k, i) => ({ q: rtFind(r, k), no: rtNos(t.p, k, r), i })).filter(x => x.q && (x.q.ll || (x.q.i != null && r.hikes[x.q.i].ll)));
  if (!L.length) return;
  m3Open({
    t: t.name,
    r,
    own: true,
    back,
    ready: (map, ok, api) => {
      if (walk) api.still();
      rtLine(r, t.p)
        .then(l => l && ok() && rtLineOn(map, l, pmTop(map)))
        .catch(() => {})
        .then(() => ok() && wk3(r, t, map, ok, { ...api, ix: L.map(x => x.i) }, walk, back)); // „Przejdź trasę” (14m)
    },
    cards: () =>
      L.map(({ q, no, i }) => {
        const g = !q.start && q.i != null && r.hikes[q.i];
        return {
          k: i,
          ll: q.ll || r.hikes[q.i].ll,
          n: q.n.replace(/\s*\([^)]*\)/g, ""),
          no,
          html: () => (g ? m3Goal(r, q.i) : `<div class="m3kn"><b>${esc(q.n)}</b></div><div class="m3km">${tr(q.own ? "Twój punkt" : "Start trasy")}</div>`),
          act: s => m3GoalAct(r, q.i, s)
        };
      })
  });
}
const m3Ix = r =>
  hkList(r)
    .filter(([h]) => !h.rt)
    .map(([, k]) => k);
