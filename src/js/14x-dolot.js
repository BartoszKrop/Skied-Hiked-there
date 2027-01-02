/* ---------- dolot jednym ruchem ----------
   Cel jest znany już przy stuknięciu, więc kafelki, teren, szlaki i dokładny podkład wczytują się w trakcie lotu, a mapa przechyla się po drodze.
   Na miejscu zostaje samo wyrastanie gór (m3mGo). mlDet.go = trwający lot: { center, zoom, det: podkład z bliska, show: punkty już widać } */
/* pobiera kafelki kadru celu (podkład, cieniowanie, teren); mapa bierze je potem z pamięci */
function flyWarm(c, z, tilt) {
  const net = navigator.connection || {},
    src = ML.getSource("omt"),
    el = ML.getContainer(),
    m = maplibregl.MercatorCoordinate.fromLngLat(c),
    L = [],
    add = (url, k) => {
      const n = 2 ** k,
        s = 512 * 2 ** (z - k), // bok kafelka na ekranie
        dx = (el.clientWidth / 2 / s) * (tilt ? 1.8 : 1.3), // zapas poza ekran: w pochyleniu widać szerzej
        dy = el.clientHeight / 2 / s;
      for (let x = Math.floor(m.x * n - dx); x <= Math.floor(m.x * n + dx); x++)
        for (let y = Math.max(0, Math.floor(m.y * n - dy * (tilt ? 2 : 1))); y <= Math.min(n - 1, Math.floor(m.y * n + dy)); y++)
          L.push([
            Math.hypot((x + 0.5) / n - m.x, (y + 0.5) / n - m.y),
            url
              .replace("{z}", k)
              .replace("{x}", ((x % n) + n) % n)
              .replace("{y}", y)
          ]);
    },
    dem = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
  if (net.saveData || /2g/.test(net.effectiveType || "")) return;
  if (src && src.tiles) add(src.tiles[0], Math.min(14, Math.floor(z)));
  add(dem, Math.min(13, Math.round(z)));
  if (tilt) add(dem, Math.min(12, Math.round(z + 1))); // teren 3D ma gęstsze kafelki (m3mDem)
  [...new Set(L.sort((a, b) => a[0] - b[0]).map(q => q[1]))].slice(0, 72).forEach(u => fetch(u).catch(() => {}));
}
/* mapa leci do c = { center, zoom }; done() po zatrzymaniu. Nowy lot unieważnia poprzedni */
async function flyRun(c, offset, done) {
  const ll = maplibregl.LngLat.convert(c.center),
    still = matchMedia("(prefers-reduced-motion: reduce)").matches,
    flat = !m3m.on && !m3m.out,
    tilt = flat && !still && c.zoom >= 9.5 && m3m.flag && m3mCan() && m3mAuto() && !m3m.skip,
    G = { center: ll, zoom: c.zoom, det: c.zoom >= 9.5, show: !!mlDet.on };
  ML.resize();
  ML.stop();
  mlDet.go = G;
  flyWarm(ll, c.zoom, tilt || m3m.on);
  /* podkład z bliska dochodzi na starcie lotu; czekamy na niego najwyżej chwilę */
  if (G.det && !mlDet.on && flat && !mlDet.busy) await Promise.race([Promise.resolve(mlTheme()).catch(() => {}), new Promise(k => setTimeout(k, 250))]);
  if (mlDet.go !== G || !ML) return;
  MODE === "s" ? tnLoad(0) : psLoad();
  const near = () => !G.show && ML.getZoom() > c.zoom - 1.6 && flyShow(G),
    end = () => {
      ML.off("move", near);
      if (mlDet.go === G) {
        flyShow(G);
        mlDet.go = null;
        if (mlSoft.end) mlSoft.end();
        mlDet();
        MODE === "s" ? tnLoad(0) : psLoad();
        m3m.lot = tilt;
        m3Chip();
        flyFlat();
        /* kafelek przy brzegu potrafił czekać do ruchu palcem: po locie MapLibre dwa razy sam sprawdza, czego brakuje */
        [1200, 3500].forEach(ms => setTimeout(() => ML && !ML.isMoving() && ML._update && ML._update(true), ms));
      }
      done();
    };
  ML.stop();
  ML.on("move", near);
  ML.once("moveend", end);
  const o = { center: ll, zoom: c.zoom, offset, ...(tilt ? { pitch: 58 } : {}) };
  if (still) ML.jumpTo(o);
  else ML.flyTo({ ...o, duration: Math.min(1800, 900 + Math.abs(ML.getZoom() - c.zoom) * 160), essential: true });
}
/* pod koniec lotu kropki miejsc ustępują punktom szlaków */
function flyShow(G) {
  G.show = true;
  if (!mlDet.fly) return;
  mlDet.fly = false;
  mlData(true);
  hkShow(1);
}
/* lot przerwany z daleka: 3D się nie włączy, więc przechylona mapa wraca na płasko */
async function flyFlat() {
  if (!ML.getPitch() || m3m.on || m3m.out) return;
  await m3Still(ML);
  await new Promise(k => setTimeout(k, 700)); // 3D mogło jeszcze ruszyć (m3Chip)
  if (ML.getPitch() && !m3m.on && !m3m.out && !mlDet.go) ML.easeTo({ pitch: 0, duration: 400 });
}
