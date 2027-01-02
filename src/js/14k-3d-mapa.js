/* ---------- główna mapa sama przechodzi w 3D ----------
   Włączone dla wszystkich. COFNIĘCIE dla wszystkich: M3M_ALL = false. Na jednym urządzeniu: ?ml3d=0 wyłącza, ?ml3d=1 włącza (zapamiętane
   w skibeen.ml3d, ważniejsze niż M3M_ALL). Wyłączone: przycisk otwiera dawne okno 3D, nic stąd nie działa i nic się nie pobiera.
   Stan trzyma funkcja m3m (jak mlDet): on = ma być 3D, out = trwa powrót na płasko, park = teren zdjęty na czas karty albo okna 3D,
   k = ile gór już wyrosło (0–1), skos = przechylenie skończone, f = jak daleko zaszła fala koloru (0–1, 14l-kolor-3d.js), n = numer ostatniej zmiany (starsze kroki się poddają). Prywatne pola MapLibre: przy podbiciu biblioteki sprawdzić */
const M3M_ALL = true,
  M3M_IN = 9, // od tego zoomu 3D, o ile mapa ma już styl szczegółowy (inaczej w 3D zostałby ogólny)
  M3M_OUT = 8.5, // oddalenie poniżej: samo wraca na płasko
  M3M_UP = 1.25, // przewyższenie jak w oknie 3D
  M3M_LINES = new Set(["background", "fill", "line", "raster", "hillshade", "color-relief"]); // to MapLibre kładzie na terenie
m3m.flag = M3M_ALL;
try {
  const q = new URLSearchParams(location.search).get("ml3d");
  if (q === "1" || q === "0") localStorage.setItem("skibeen.ml3d", q);
  const w = localStorage.getItem("skibeen.ml3d");
  if (w === "1" || w === "0") m3m.flag = w === "1";
} catch (e) {}
/* 3D włącza się samo po przybliżeniu (wyłączane w ustawieniach) */
const m3mAuto = () => {
  if (liteLevel()) return false;
  try {
    return localStorage.getItem("skibeen.ml3dauto") !== "0";
  } catch (e) {
    return true;
  }
};
/* telefon i sieć dadzą radę; inaczej przycisk otwiera dawne okno 3D */
function m3mCan() {
  const net = navigator.connection || {};
  return !!(
    m3m.flag &&
    ML &&
    window.WebGL2RenderingContext &&
    ML.painter.context.gl instanceof WebGL2RenderingContext &&
    !net.saveData &&
    !/2g/.test(net.effectiveType || "") &&
    !(navigator.deviceMemory < 4)
  );
}
/* przełącznik */
function m3m() {
  return m3m.on ? m3mOff() : m3mGo();
}
/* przycisk „3D” / „2D”; false = zostaje dawne działanie (m3Chip) */
function m3mChip() {
  if (!m3m.flag) return false;
  snow3d(); // śnieżynka tylko na płasko (15)
  const b = $("m3chip"),
    on = !!m3m.on,
    mine = on || m3mCan(),
    t = tr(!mine ? "Zobacz góry w 3D" : on ? "Widok z góry" : "Widok 3D");
  b.textContent = on ? "2D" : "3D";
  b.title = mine ? t : "";
  b.setAttribute("aria-label", t);
  if (!mine) return false;
  const low = ML.getZoom() < M3M_IN || (!mlDet.on && ML.getZoom() < 9.5);
  b.hidden = !on && low;
  b.onclick = () => {
    m3m.skip = !!m3m.on; // ktoś sam wrócił na płasko: nie włączamy mu 3D z powrotem
    m3m();
  };
  if (low) m3m.skip = false;
  else if (!on && !m3m.skip && !mlDet.sw && m3mAuto() && ML.getContainer().offsetParent) m3mGo();
  return true;
}
/* słuchacze dopiero przy pierwszym wejściu w 3D, raz na mapę */
function m3mBind(map) {
  if (map.m3m) return;
  map.m3m = true;
  m3Light(map);
  m3Pace(map);
  map.on("style.load", () => {
    if (m3m.lost) {
      /* telefon zabrał mapie pamięć: po odzyskaniu zostaje płaska */
      m3m.lost = false;
      m3mFlat(map);
      return;
    }
    if (!map.terrain) return;
    if (!map.getLayer("m3hm") && !m3fOn(map)) m3mStare(map);
    m3mSet(map);
  });
  map.on("webglcontextlost", () => {
    m3m.lost = !!(m3m.on || m3m.out);
    m3fOff(map);
    delete map.painter.m3f;
  });
  map.on("resize", m3mSync); // powrót na zakładkę Mapa
  /* loty kamery (przyciski zoomu, wyszukiwarka): MapLibre zostawia środek na dawnej wysokości, więc co klatkę wraca na ziemię.
     Palca i rozpędu po nim nie ruszamy, te MapLibre liczy samo */
  const fly = () => map.terrain && !map.handlers._terrainMovement && !(map._easeOptions || {}).freezeElevation;
  map.on("move", () => fly() && (map._elevationFreeze = false));
  map.on("moveend", () => fly() && (map._elevationFreeze = false));
  map.on("render", () => fly() && map._requestedCameraState && map._requestedCameraState.setElevation(map.transform.elevation));
}
/* styl gotowy na zmiany, a podmiana stylu i lot punktów skończone (najwyżej 3,5 s) */
async function m3mReady(map, ok) {
  for (let i = 0; i < 70 && ok() && (!map.style || !map.style._loaded || mlDet.busy || mlSoft.end || mlVeil.drop || hkFly.on); i++)
    await new Promise(k => setTimeout(k, 50));
  while (ok() && !(map.style && map.style._loaded)) await new Promise(k => setTimeout(k, 50));
}
const m3mSky = light => ({
  "sky-color": light ? "#8fc1e8" : "#0f1c30",
  "horizon-color": light ? "#eaf3f8" : "#2b3a52",
  "fog-color": light ? "#eaf3f8" : "#2b3a52",
  "sky-horizon-blend": 0.35,
  "horizon-fog-blend": 0.6,
  "fog-ground-blend": 0.75
});
const m3mDem = () => ({ ...DEM_3D }); // jak w m3Style: osobne źródło, inna gęstość niż cieniowanie
/* dawne pokrycie terenu jako warstwy mapy, zapas na wypadek, gdy kolor z shadera (14l-kolor-3d.js) jest wyłączony albo zawiódł. Kolory z tej samej
   palety (m3Pal): od wysokości, a latem z bliska lasy, skały i lodowce. v = 0: przezroczyste (pojawiają się razem z górami) */
const M3M_KRYT = ["m3hm", "m3las", "m3skala", "m3lod"];
function m3mKryt(y, v) {
  const light = document.body.classList.contains("light"),
    W = MODE === "w";
  return [
    {
      id: "m3hm",
      type: "color-relief",
      source: "dem3",
      paint: { "color-relief-opacity": v, "color-relief-opacity-transition": { duration: 0 }, "color-relief-color": m3Kolor(y, light, W) }
    }
  ];
}
const m3mCien = () => {
  const P = m3Pal(document.body.classList.contains("light"), MODE === "w");
  return { "hillshade-exaggeration": P.rzezba, "hillshade-shadow-color": m3Rgba(P.cien) };
};
/* pod cieniowaniem i pod wodą (cieniowanie bywa w stylu niżej niż woda; pokrycie położone nad nim zasłaniało góry) */
const m3mPod = L => (L.find(l => l.id === "hs" || l["source-layer"] === "water") || {}).id;
/* pokazuje (1) albo gasi (0) pokrycie; cienie wracają do wartości z płaskiej mapy */
function m3mPokaz(map, v) {
  if (!map.getLayer("m3hm")) return;
  m3mKryt(map.getCenter().lat, v).forEach(l => {
    const k = l.type === "fill" ? "fill-opacity" : "color-relief-opacity";
    if (map.getLayer(l.id)) map.setPaintProperty(l.id, k, l.paint[k]);
  });
  if (!map.getLayer("hs")) return;
  const c = m3mCien();
  if (!m3m.hs) m3m.hs = Object.fromEntries(Object.keys(c).map(k => [k, map.getPaintProperty("hs", k)]));
  /* bez płynnego przejścia: każda jego klatka malowałaby cały teren od nowa */
  Object.entries(v ? c : m3m.hs).forEach(([k, w]) => {
    map.setPaintProperty("hs", k + "-transition", { duration: 0 });
    map.setPaintProperty("hs", k, w);
  });
  if (!v) m3m.hs = null;
}
/* teren na mapie, na razie płaski (k = 0): góry wyrastają dopiero, gdy są kafelki */
function m3mLay(map) {
  if (!map.getSource("dem3")) map.addSource("dem3", m3mDem());
  if (map.terrain) return;
  /* setTerrain zaczyna od wyrzucenia kafelków źródła, a te z dolotu (demPodklad) są świeże i gotowe */
  const M = map.style.tileManagers.dem3;
  M.reload = () => {};
  try {
    map.setTerrain({ source: "dem3", exaggeration: M3M_UP * m3m.k });
  } finally {
    delete M.reload;
  }
  map.setSky(m3mSky(document.body.classList.contains("light")));
  if (m3fOn(map)) {
    const W = m3fWarstwy();
    if (W.length && !map.getSource("m3las")) {
      map.addSource("m3las", m3fZrodlo(map));
      W.forEach(l => map.addLayer(l, m3mPod(map.getStyle().layers)));
    }
  } else m3mStare(map, 0);
  m3mSet(map);
}
/* dawne pokrycie jako warstwy mapy: gdy kolor z shadera (14l) jest wyłączony albo zawiódł */
function m3mStare(map, v = 1) {
  if (map.getLayer("m3hm")) return;
  const pod = m3mPod(map.getStyle().layers),
    z = map.getSource("m3las");
  m3mKryt(map.getCenter().lat, 0).forEach(l => {
    if (map.getLayer(l.id)) map.removeLayer(l.id);
    map.addLayer(l, pod);
  });
  if (z) map.removeSource("m3las");
  if (v) m3mPokaz(map, v);
}
/* po każdym nowym terenie: rzadsza siatka w oddali, mniej dalekich kafelków, budynki 3D schowane, linie pod napisami */
function m3mSet(map) {
  m3Mesh(map);
  Object.keys(map.style.tileManagers).forEach(s => {
    const src = map.getSource(s);
    if (src && src.type !== "geojson") map.setSourceTileLodParams(6, 2, s);
  });
  map
    .getLayersOrder()
    .filter(l => map.getLayer(l).type === "fill-extrusion" && map.getLayoutProperty(l, "visibility") !== "none")
    .forEach(l => (map.setLayoutProperty(l, "visibility", "none"), m3m.ext.push(l)));
  m3mOrder();
}
/* w 3D wszystkie linie i powierzchnie leżą pod napisami i kropkami: każda linia między nimi rysuje cały teren jeszcze raz w każdej klatce.
   Zapamiętane miejsca (m3m.mv) wracają przy wyjściu. true = kolejnością rządzi 3D (mlRaise się nie wtrąca) */
function m3mOrder() {
  if (!m3m.on && !m3m.out) return false;
  const map = ML;
  if (m3m.st !== map.style) {
    m3m.st = map.style;
    m3m.mv = [];
  }
  if (!map.terrain) return true;
  const L = map.getLayersOrder(),
    flat = l => M3M_LINES.has(map.getLayer(l).type),
    at = L.findIndex(l => !flat(l));
  if (at < 0) return true;
  const go = L.map((l, i) => [l, L[i + 1]]).filter(([l], i) => i > at && flat(l));
  go.forEach(([l]) => map.moveLayer(l, L[at]));
  m3m.mv.push(...go);
  return true;
}
/* nowy styl (motyw, zima/lato) od razu z terenem; stary teren trzeba zwolnić samemu, MapLibre go gubi razem z pamięcią karty graficznej */
function m3mStyle(st) {
  if (!m3m.on && !m3m.out) return;
  const map = ML,
    T = map.terrain,
    P = map.painter.renderToTexture;
  if (T) {
    /* do wczytania stylu mapa rysuje bez terenu: ze starym wykładała się na pustym stylu */
    m3fOff(map);
    map.terrain = map.painter.renderToTexture = null;
    m3m.styl = true;
    map.once("style.load", () => {
      T.destroy();
      P.destruct();
      m3m.styl = false;
    });
  }
  /* druga podmiana, zanim pierwsza się wczytała (motyw i tryb naraz), też dostaje teren */
  if ((!T && !m3m.styl) || !m3m.on || m3m.park) return;
  st.sources.dem3 = m3mDem();
  const at = st.layers.findIndex(l => l.id === m3mPod(st.layers)),
    hs = st.layers.find(l => l.id === "hs"),
    fala = M3F && !m3fOn.bad,
    W = fala ? m3fWarstwy() : m3mKryt(map.getCenter().lat, 1);
  if (fala && W.length) st.sources.m3las = m3fZrodlo(map, st);
  st.layers.splice(Math.max(0, at), 0, ...W);
  m3m.hs = null;
  if (hs && !fala) {
    const c = m3mCien();
    m3m.hs = Object.fromEntries(Object.keys(c).map(k => [k, hs.paint[k]]));
    Object.assign(hs.paint, c);
  }
  st.terrain = { source: "dem3", exaggeration: M3M_UP * m3m.k };
  st.sky = m3mSky(document.body.classList.contains("light"));
  m3m.ext = [];
}
/* góry wyrastają (1) albo opadają (0); środek mapy cały czas leży na ziemi, więc nic się nie przesuwa */
function m3mRise(map, to, ms, ok) {
  const from = m3m.k,
    t0 = performance.now();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) ms = 0;
  return new Promise(res => {
    (function st() {
      if (!ok()) return res();
      const t = ms ? Math.min(1, (performance.now() - t0) / ms) : 1;
      m3m.k = from + (to - from) * (1 - (1 - t) ** 3);
      if (map.terrain) {
        map.terrain.exaggeration = M3M_UP * m3m.k;
        map.painter.terrainFacilitator.depthDirty = true;
        map.triggerRepaint();
      }
      if (t < 1) return requestAnimationFrame(st);
      if (map.terrain) {
        map.terrain.options.exaggeration = map.terrain.exaggeration;
        map.fire("terrain"); // napisy, dymki i znaczniki na nowej wysokości
      }
      res();
    })();
  });
}
/* obrót i przechylanie dwoma palcami (na komputerze prawy przycisk myszy) tylko w 3D */
function m3mHands(map, on) {
  const d = map.dragRotate;
  if (on) {
    map.touchZoomRotate.enableRotation();
    map.touchPitch.enable();
    d._pitchWithRotate = true;
    d.enable();
  } else {
    d.disable();
    d._pitchWithRotate = false;
    map.touchPitch.disable();
    map.touchZoomRotate.disableRotation();
  }
}
/* gęstość pikseli razem z rysunkiem w tej samej klatce (bez mignięcia pustej mapy) */
function m3mPix(map, v) {
  if (map.getPixelRatio() === v) return;
  map.setPixelRatio(v);
  map.painter.terrainFacilitator.depthDirty = true;
  map.redraw();
}
const m3mKlatka = map => new Promise(k => (map.once("render", () => setTimeout(k, 30)), map.triggerRepaint()));
const m3mDone = map => new Promise(k => (map.isMoving() ? map.once("moveend", k) : k()));
/* kafelki terenu z kadru, najwyżej 2,5 s */
async function m3mTiles(map, ok, lot) {
  /* przy kolorze z shadera spóźniony kafelek sam miękko wyrasta (14l), więc po chwili wystarczy ziemia pod środkiem mapy */
  for (let i = 0; i < 32 && ok() && !(map.getSource("dem3") && map.isSourceLoaded("dem3")) && !(i > (lot ? -1 : 7) && m3fJest(map)); i++)
    await new Promise(k => setTimeout(k, 80));
}
/* przechylenie do widoku 3D. Dotknięcie mapy albo inny lot przerywa ruch, więc próbujemy znowu, gdy mapa stanie (inaczej zostawało 3D oglądane
   z góry). Kto w tym czasie sam ustawił pochylenie dwoma palcami, temu go nie poprawiamy, chyba że wyszło prawie płasko */
async function m3mSkos(map, ok) {
  let sam = false;
  const on = e => e.originalEvent && (sam = true);
  map.on("pitch", on);
  while (ok() && map.getPitch() < (sam ? 20 : 57)) {
    await m3Still(map);
    if (!ok()) break;
    map.easeTo({ pitch: 58, duration: 600 });
    await m3mDone(map);
  }
  map.off("pitch", on);
  if (ok()) m3m.skos = true;
}
/* fala koloru nie rusza, gdy akurat podmienia się styl (teren nie ma jeszcze wpięć): bez powtórki góry zostawały bez cieni */
async function m3mKolor(map, fala, ok) {
  await fala;
  for (let i = 0; i < 20 && ok() && m3m.f < 1; i++) {
    await m3fFala(map, 1, ok);
    if (m3m.f < 1) await new Promise(k => setTimeout(k, 250));
  }
}
/* wejście: teren płaski → przechylenie → góry wyrastają. Środek, zoom i kierunek mapy zostają */
async function m3mGo() {
  const map = ML,
    n = (m3m.n = (m3m.n || 0) + 1),
    lot = m3m.lot, // po dolocie (14x) kafelki są już pobrane: góry nie czekają
    ok = () => m3m.n === n && ML === map && m3m.on && !m3m.park;
  m3m.lot = false;
  if (m3m.map !== map) Object.assign(m3m, { map, k: 0, f: 0, ext: [], mv: [], st: null, out: false, live: false });
  m3m.on = true;
  m3m.park = m3m.skos = false;
  m3mChip();
  m3WarmDrop();
  m3mBind(map);
  await m3Still(map);
  await m3mReady(map, ok);
  if (!ok()) return;
  if (!m3m.live) Object.assign(m3m, { live: true, pr: map.getPixelRatio(), mp: map.getMaxPitch() }); // do przywrócenia przy wyjściu
  m3m.out = false;
  m3mPix(map, map.m3slow ? 1 : Math.min(m3m.pr, map.m3px || 1.5));
  map.setMaxPitch(68); // płycej przy horyzoncie = mniej kafelków
  m3mHands(map, true);
  m3mLay(map);
  const grube = demPodklad(map);
  /* pierwsza klatka z terenem (kompilacja grafiki) przed ruchem, nie w jego trakcie */
  await m3mKlatka(map);
  if (!ok()) return;
  const fala = m3fFala(map, 1, ok, map.getPitch() > 50 ? 0 : 300); // kolor rusza jeszcze w trakcie przechylania i pilnuje się sam
  await m3mSkos(map, ok);
  /* na grube góry całego kadru czekamy chwilę: lepiej wszystko razem 0,3 s później niż po kawałku */
  await Promise.race([grube, new Promise(k => setTimeout(k, 1500))]);
  await m3mTiles(map, ok, lot);
  if (!ok()) return;
  m3mPokaz(map, 1);
  await m3mKlatka(map); // malowanie terenu przed ruchem, nie w jego trakcie
  await m3mRise(map, 1, 700, ok);
  await m3mKolor(map, fala, ok);
}
/* wyjście: góry opadają, mapa wraca na płasko i na północ, na końcu znika teren i jego źródło */
async function m3mOff() {
  const map = ML,
    n = ++m3m.n,
    ok = () => m3m.n === n && ML === map && m3m.out;
  if (m3m.map !== map) return;
  m3m.on = m3m.park = false;
  m3m.out = true;
  m3mChip();
  m3mHands(map, false);
  await m3mReady(map, ok);
  if (ok()) {
    m3mPokaz(map, 0);
    m3fFala(map, 0, ok);
    await m3mRise(map, 0, 260, ok);
  }
  /* palec na mapie przerywa lot: wtedy jeszcze raz, gdy mapa stanie */
  while (ok() && (map.getPitch() > 0.01 || Math.abs(map.getBearing()) > 0.01)) {
    await m3Still(map);
    if (!ok()) return;
    map.easeTo({ pitch: 0, bearing: 0, duration: 450 });
    await m3mDone(map);
  }
  await m3mReady(map, ok);
  if (!ok()) return;
  m3mFlat(map);
  mlDet();
}
/* zdejmuje teren ze źródłem; reszta trybu 3D zostaje (karta na wierzchu) */
function m3mBare(map) {
  m3m.k = m3m.f = 0;
  if (map.terrain) map.setTerrain(null);
  m3fOff(map);
  m3mPokaz(map, 0);
  M3M_KRYT.forEach(l => map.getLayer(l) && map.removeLayer(l));
  if (map.getSource("m3las")) map.removeSource("m3las");
  if (map.getSource("dem3")) map.removeSource("dem3");
}
/* wszystko jak przed 3D */
function m3mFlat(map) {
  m3m.on = m3m.out = m3m.park = m3m.live = false;
  m3m.n++;
  m3mHands(map, false);
  m3mBare(map);
  map.setSky(undefined);
  Object.keys(map.style.tileManagers).forEach(s => delete map.getSource(s).calculateTileZoom);
  if (map.getPitch() || map.getBearing()) map.jumpTo({ pitch: 0, bearing: 0 });
  map.setMaxPitch(m3m.mp);
  m3m.ext.splice(0).forEach(l => map.getLayer(l) && map.setLayoutProperty(l, "visibility", "visible"));
  if (m3m.st === map.style)
    m3m.mv
      .splice(0)
      .reverse()
      .forEach(([l, next]) => map.getLayer(l) && map.moveLayer(l, next && map.getLayer(next) ? next : undefined));
  m3mPix(map, m3m.pr);
  mlRaise();
  m3mChip();
  mlDet(); // styl według zoomu: w 3D się nie zmieniał
}
/* w 3D styl nie zmienia się od zoomu; za dalekie oddalenie kończy 3D (wołane z mlDet po każdym ruchu). true = mlDet nic nie robi */
function m3mHold() {
  if (m3m.on && !m3m.park && ML.getZoom() < M3M_OUT) m3mOff();
  return !!(m3m.on || m3m.out);
}
/* karta na cały ekran albo okno 3D ma własną mapę z terenem: ta pod spodem oddaje swój (pochylenie zostaje), a po powrocie znów go bierze.
   Wołane przy otwieraniu i zamykaniu (mapRefresh, miniDrop, m3Open, m3Drop); czeka, aż skończą się animacje karty */
function m3mSync() {
  if (!m3m.on) return;
  clearTimeout(m3mSync.t);
  m3mSync.t = setTimeout(m3mPark, 350);
}
async function m3mPark() {
  const map = ML;
  if (!m3m.on || !map || m3m.map !== map) return;
  const cover = !!M3 || (!!curId && !LOW && !document.body.classList.contains("wide"));
  if (cover === !!m3m.park) return;
  if (!cover && !map.getContainer().clientWidth) return; // inna zakładka: teren wróci z mapą
  if (!(map.style && map.style._loaded)) return m3mSync();
  if (cover) {
    m3m.park = true;
    return m3mBare(map);
  }
  const n = ++m3m.n,
    ok = () => m3m.n === n && ML === map && m3m.on && !m3m.park;
  m3m.park = false;
  m3WarmDrop();
  if (!m3m.skos || map.getPitch() < 1) return m3mGo(); // karta otwarta w trakcie wchodzenia w 3D
  m3mLay(map);
  const fala = m3fFala(map, 1, ok);
  await m3mTiles(map, ok);
  if (!ok()) return;
  m3mPokaz(map, 1);
  await m3mKlatka(map); // malowanie terenu przed ruchem, nie w jego trakcie
  await m3mRise(map, 1, 500, ok);
  await m3mKolor(map, fala, ok);
}
/* główna mapa ma teraz teren: bez trzeciej mapy w tle (m3Warm) */
const m3mBusy = () => !!((m3m.on && !m3m.park) || m3m.out);
/* zakres mapy. W 3D getBounds sięga po horyzont: do zapamiętania widoku bierzemy to, co byłoby widać z góry, a do danych (far) okolicę środka z zapasem do przodu */
function m3mBounds(far) {
  const go = far && mlDet.go; // w trakcie lotu dane bierzemy dla celu
  if (!m3m.on && !m3m.out && !go) return ML.getBounds();
  const c = maplibregl.MercatorCoordinate.fromLngLat(go ? go.center : ML.getCenter()),
    T = ML.transform, // rozmiar zna mapa: bez pytania układu strony
    s = 1 / (512 * 2 ** (go ? go.zoom : ML.getZoom())),
    w = (T.width || 390) * s,
    h = (T.height || 600) * s,
    a = (ML.getBearing() * Math.PI) / 180,
    x = c.x + (far ? Math.sin(a) * h * 0.4 : 0),
    y = c.y - (far ? Math.cos(a) * h * 0.4 : 0),
    [dx, dy] = far ? [Math.max(w, h) * 0.9, Math.max(w, h) * 0.9] : [w / 2, h / 2],
    ll = (i, j) => new maplibregl.MercatorCoordinate(i, j).toLngLat();
  return new maplibregl.LngLatBounds(ll(x - dx, y + dy), ll(x + dx, y - dy));
}
/* czy punktu nie zasłania góra (stuknięcie ma trafić w to, co widać): miejsce na ziemi pod jego pikselem leży blisko niego */
function m3mSeen(f) {
  if (!m3m.on || !ML.terrain) return true;
  const ll = f.geometry.coordinates,
    g = ML.unproject(ML.project(ll)),
    px = (40075016 * Math.cos((ll[1] * Math.PI) / 180)) / (512 * 2 ** ML.getZoom());
  return rnM([g.lng, g.lat], ll) < Math.max(150, 25 * px);
}
/* stuknięte kropki: najpierw widoczne; gdy takich nie ma, także przygaszona „za górą”, jeśli palec trafił prosto w nią */
function m3mPick(F, p) {
  const seen = F.filter(m3mSeen);
  if (seen.length) return seen;
  return F.filter(f => {
    const q = ML.project(f.geometry.coordinates);
    return Math.hypot(q.x - p.x, q.y - p.y) <= 16;
  });
}
/* znacznik na głównej mapie: w 3D nie czyta z karty graficznej, czy zasłania go góra (jak m3Calm) */
function m3mMark(m) {
  if (m3m.flag) m._updateOpacity = () => {};
  return m;
}
