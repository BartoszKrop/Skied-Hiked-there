/* ---------- wysokości terenu: jedno źródło dla wszystkich map ----------
   Mapterhorn (Cloudflare, kafelki 512 px, nowsze dane), a gdy nie odpowie, dawne Mapzen z AWS (256 px: cztery sklejone w jeden).
   Mapy biorą je przez protokół dem://z/x/y: cieniowanie, teren 3D i pobieranie z góry dzielą jedno pobranie tego samego pliku. */
const DEM_URL = k => `https://tiles.mapterhorn.com/${k}.webp`,
  DEM_OLD = k => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${k}.png`,
  /* plik 512 px zastępuje cztery po 256, więc cieniowanie bierze poziom niżej (kafelek 1024 na ekranie): ta sama ostrość, 4 razy mniej pobrań.
     MapLibre wzmacnia rzeźbę na niższym poziomie o 2^0,3; mnożnik F to znosi i wygląd zostaje. Źródło tylko do cieniowania */
  DEM_F = 2 ** -0.3,
  DEM_SRC = {
    type: "raster-dem",
    tiles: ["dem://{z}/{x}/{y}"],
    encoding: "custom",
    redFactor: 256 * DEM_F,
    greenFactor: DEM_F,
    blueFactor: DEM_F / 256,
    baseShift: 32768 * DEM_F,
    tileSize: 1024,
    maxzoom: 12,
    attribution: "Teren: Mapterhorn"
  },
  /* teren 3D: prawdziwe metry; tileSize 256 = kafelki rysowania 512 px */
  DEM_3D = { type: "raster-dem", tiles: DEM_SRC.tiles, encoding: "terrarium", tileSize: 256, maxzoom: 11, attribution: DEM_SRC.attribution },
  DEM_MEM = new Map(); // k → { p: obietnica danych, n: ilu czeka, ac, keep }
let demZle = 0; // kolejne porażki nowego serwera; po trzech pytamy od razu stary
async function demNet(k, signal) {
  const buf = async u => {
    const r = await fetch(u, { signal });
    if (!r.ok) throw Object.assign(new Error(r.status), { kod: r.status });
    return r.arrayBuffer();
  };
  if (demZle < 3)
    try {
      /* zawieszone połączenie nie może trzymać gór: po 7 s stary serwer */
      const d = await Promise.race([buf(DEM_URL(k)), new Promise((_, no) => setTimeout(no, 7000, new Error("czas")))]);
      demZle = 0;
      return d;
    } catch (e) {
      if (signal.aborted) throw e;
      if (e.kod !== 404) demZle++; // 404 = otwarte morze, tego tam nie ma
    }
  const [z, x, y] = k.split("/").map(Number),
    c = document.createElement("canvas"),
    q = c.getContext("2d");
  c.width = c.height = 512;
  await Promise.all(
    [0, 1, 2, 3].map(async i => {
      const dx = i & 1,
        dy = i >> 1,
        b = await createImageBitmap(new Blob([await buf(DEM_OLD([z + 1, x * 2 + dx, y * 2 + dy].join("/")))]));
      q.drawImage(b, dx * 256, dy * 256);
    })
  );
  return (await new Promise(ok => c.toBlob(ok, "image/png"))).arrayBuffer();
}
/* dane kafelka „z/x/y”; keep = pobieranie z góry, nie przerywa go mapa, która przestała czekać */
function demGet(k, signal, keep) {
  let e = DEM_MEM.get(k);
  if (!e) {
    const ac = new AbortController();
    e = { n: 0, ac, p: demNet(k, ac.signal) };
    e.p.then(
      () => (e.ok = true),
      () => DEM_MEM.get(k) === e && DEM_MEM.delete(k)
    );
  }
  DEM_MEM.delete(k);
  DEM_MEM.set(k, e); // najświeższy na końcu
  if (keep) e.keep = true;
  for (const [q, v] of DEM_MEM) {
    if (DEM_MEM.size <= 40) break;
    if (v.ok) DEM_MEM.delete(q);
  }
  if (!signal) return e.p;
  e.n++;
  return new Promise((ok, no) => {
    signal.addEventListener("abort", () => {
      if (--e.n < 1 && !e.keep && !e.ok) {
        if (DEM_MEM.get(k) === e) DEM_MEM.delete(k);
        e.ac.abort();
      }
      no(new DOMException("przerwane", "AbortError"));
    });
    e.p.then(ok, no);
  });
}
/* protokół dla MapLibre; wołane przed każdym stylem z terenem */
function demBind() {
  if (demBind.on || !window.maplibregl || !maplibregl.addProtocol) return;
  demBind.on = true;
  maplibregl.addProtocol("dem", async (p, ac) => ({ data: (await demGet(p.url.slice(6), ac.signal)).slice(0) }));
}
/* adres dem:// na zwykły (pobieranie przez fetch), inne bez zmian */
const demHttp = u => (u.startsWith("dem://") ? DEM_URL(u.slice(6)) : u);
/* grube góry całego kadru od razu do pamięci terenu: po włączeniu 3D wszystko wyrasta naraz, a dokładne kafelki tylko je wyostrzają.
   Kafelek 3 poziomy wyżej zastępuje 64 zwykłe, więc wystarczą cztery najbliższe */
const demGrube = (c, z) => {
  const q = Math.max(5, Math.min(10, Math.round(z) - 3)),
    n = 2 ** q,
    m = maplibregl.MercatorCoordinate.fromLngLat(c),
    o = v => [Math.round(v * n) - 1, Math.round(v * n)];
  return o(m.x).flatMap(x =>
    o(m.y)
      .filter(y => y >= 0 && y < n)
      .map(y => [q, ((x % n) + n) % n, y])
  );
};
/* dokładne kafelki terenu (poziom, który czyta MapLibre) wokół środka: 2 × 3, więcej w głąb kadru */
const demSrodek = (c, z) => {
  const q = Math.min(11, Math.floor(z) - 1),
    n = 2 ** q,
    m = maplibregl.MercatorCoordinate.fromLngLat(c),
    x = Math.round(m.x * n) - 1,
    y = Math.round(m.y * n) - 1;
  return [x, x + 1].flatMap(a => [y + 1, y, y - 1].filter(b => b >= 0 && b < n).map(b => [q, ((a % n) + n) % n, b]));
};
/* c, z = cel lotu (wtedy też dokładne kafelki ze środka kadru, rozpakowane jeszcze w locie), bez nich bieżący widok */
async function demPodklad(map, c, z) {
  const M = map.style.tileManagers.dem3,
    one = Object.values(map.style.tileManagers)
      .map(m => m._inViewTiles.getAllTiles()[0])
      .find(Boolean);
  if (!M || !one) return;
  /* świeżo dodane źródło zna adresy kafelków dopiero po chwili */
  for (let i = 0; i < 40 && !M._source.tiles; i++) await new Promise(k => setTimeout(k, 10));
  M.updateCacheSize(map.transform);
  await Promise.all(
    demGrube(c || map.getCenter(), z || map.getZoom())
      .concat(c ? demSrodek(c, z) : [])
      .map(async ([z, x, y]) => {
        const q = new one.tileID.constructor(z, 0, z, x, y),
          ma = () => M._inViewTiles.getTileById(q.key) || M._outOfViewCache.getByKey(q.key);
        if (ma()) return;
        const t = new one.constructor(q, M._source.tileSize);
        await M._loadTile(t, q.key, t.state);
        M._clearTileReloadTimer(q.key);
        if (map.style.tileManagers.dem3 !== M || !t.hasData() || ma()) return M._unloadTile(t);
        M._outOfViewCache.add(q, t);
        map.triggerRepaint();
      })
  ).catch(e => console.warn(e));
}
