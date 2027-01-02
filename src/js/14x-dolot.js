/* ---------- dolot jednym ruchem ----------
   Cel jest znany już przy stuknięciu, więc kafelki, teren, szlaki i dokładny podkład wczytują się w trakcie lotu, a mapa przechyla się po drodze.
   Na miejscu zostaje samo wyrastanie gór (m3mGo). mlDet.go = trwający lot: { center, zoom, det: podkład z bliska, show: punkty już widać } */
/* pobiera kafelki kadru celu (podkład, cieniowanie, teren); mapa bierze je potem z pamięci */
function flyWarm(c, z, tilt) {
  const net = navigator.connection || {},
    src = ML.getSource("omt"),
    el = ML.getContainer(),
    m = maplibregl.MercatorCoordinate.fromLngLat(c),
    /* daj(k, zapas): kafelki poziomu k w kadrze celu, od środka; w pochyleniu widać szerzej i dalej */
    daj = (k, f) => {
      const n = 2 ** k,
        s = 512 * 2 ** (z - k), // bok kafelka na ekranie
        dx = (el.clientWidth / 2 / s) * (tilt ? 1.8 : 1.3),
        dy = el.clientHeight / 2 / s,
        L = [];
      for (let x = Math.floor(m.x * n - dx); x <= Math.floor(m.x * n + dx); x++)
        for (let y = Math.max(0, Math.floor(m.y * n - dy * (tilt ? 2 : 1))); y <= Math.min(n - 1, Math.floor(m.y * n + dy)); y++)
          L.push([Math.hypot((x + 0.5) / n - m.x, (y + 0.5) / n - m.y), [k, ((x % n) + n) % n, y]]);
      L.sort((a, b) => a[0] - b[0])
        .slice(0, 36)
        .forEach(q => f(q[1]));
    },
    dem = q => demGet(q.join("/"), null, true).catch(() => {});
  if (net.saveData || /2g/.test(net.effectiveType || "")) return;
  /* najpierw grube góry (cztery pliki na cały kadr), potem dokładne */
  if (tilt) demGrube(c, z).forEach(dem);
  if (src && src.tiles)
    daj(Math.min(14, Math.floor(z)), q => fetch(src.tiles[0].replace("{z}", q[0]).replace("{x}", q[1]).replace("{y}", q[2])).catch(() => {}));
  daj(Math.min(12, Math.round(z - 1)), dem); // cieniowanie
  if (tilt) daj(Math.min(11, Math.floor(z) - 1), dem); // teren 3D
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
  /* teren celu rozpakowuje się w trakcie lotu: po wylądowaniu góry ruszają od razu */
  if (tilt)
    try {
      if (!ML.getSource("dem3")) ML.addSource("dem3", m3mDem());
      demPodklad(ML, ll, c.zoom);
    } catch (e) {}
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
