/* ---------- lżejsza mapa dla słabszych urządzeń ----------
   Mierzymy odstępy między klatkami, gdy mapa się rusza. Dwa słabe pomiary z rzędu = poziom wyżej:
   1 bez samoczynnego 3D, 2 bez cieniowania gór, 3 niższa ostrość. Automat wygasa po 30 dniach, ręczny wybór (ustawienia) zostaje. */
const LITE_KEY = "skibeen.lite",
  LITE_SOFT = 28 /* od tylu ms na klatkę płaska mapa schodzi z ostrości 1,75 na 1,4 (tylko w tej sesji, bez komunikatu) */,
  LITE_SLOW = 45; /* ms na klatkę (ok. 22 kl./s); tryb oszczędzania energii w telefonie (33 ms) tego nie przekracza */
var LITE;
/* ostrość mapy: najwyżej `max` i ok. 4,2 mln pikseli (duże ekrany ze skalowaniem), nigdy poniżej 1 przez sam limit */
function mapPix(el, max) {
  const d = Math.min(window.devicePixelRatio || 1, max),
    a = el ? el.clientWidth * el.clientHeight : 0;
  return a ? Math.min(d, Math.max(1, Math.sqrt(42e5 / a))) : d;
}
function liteState() {
  if (LITE) return LITE;
  try {
    const s = JSON.parse(localStorage.getItem(LITE_KEY) || "null");
    if (s && (s.m || (s.v === 2 && Date.now() - s.t < 30 * 864e5))) return (LITE = s);
  } catch (e) {}
  return (LITE = { l: 0 });
}
const liteLevel = () => liteState().l;
function liteSet(l, manual) {
  LITE = { l, t: Date.now(), m: manual ? 1 : 0, v: 2 };
  try {
    localStorage.setItem(LITE_KEY, JSON.stringify(LITE));
  } catch (e) {}
  liteApply();
  if (!ML) return;
  if (l && m3m.on) m3mOff();
  m3mChip();
}
/* cieniowanie i ostrość; wołane też po każdej podmianie stylu */
function liteApply() {
  document.documentElement.classList.toggle("lite", liteLevel() > 0);
  if (!ML) return;
  const l = liteLevel();
  try {
    if (ML.getLayer("hs")) {
      const hidden = ML.getLayoutProperty("hs", "visibility") === "none";
      if (l >= 2 && !hidden) {
        ML.setLayoutProperty("hs", "visibility", "none");
        liteApply.hid = true;
      } else if (l < 2 && hidden && liteApply.hid) {
        ML.setLayoutProperty("hs", "visibility", "visible");
        liteApply.hid = false;
      }
    }
    const T = ML.transform, // rozmiar zna mapa: bez pytania układu strony przy każdym zatrzymaniu
      full = mapPix({ clientWidth: T.width, clientHeight: T.height }, liteSoft.on ? 1.4 : 1.75),
      want = l >= 3 ? Math.max(0.75, full * 0.7) : full;
    /* w 3D ostrość ustawia 14k (m3mPix) */
    if (!m3m.live && Math.abs(ML.getPixelRatio() - want) > 0.01) ML.setPixelRatio(want);
  } catch (e) {}
}
/* więcej niż 3000 wejść w ostatnim miesiącu? Licznik GoatCounter (w jego ustawieniach musi być włączone „Allow adding visitor counts”);
   gdy nie odpowiada, zostaje sam próg kont. */
async function busy() {
  try {
    const r = await fetch("https://" + GC + ".goatcounter.com/counter/TOTAL.json?start=month");
    return r.ok && +String((await r.json()).count).replace(/\D/g, "") > 3000;
  } catch (e) {
    return false;
  }
}
/* w tle dociąga wszystkie szlaki i trasy (ok. 10 MB), potem mapa z bliska nie czeka na sieć.
   Każdy, dopóki jest mniej niż 1000 kont (`few_users`, social31.sql) i najwyżej 3000 wejść w ostatnim miesiącu
   (`busy`); potem tylko zainstalowana aplikacja (limit transferu GitHub Pages).
   Przy oszczędzaniu danych i na 2G/3G nikt. */
addEventListener("load", () =>
  setTimeout(async () => {
    const net = navigator.connection || {};
    if (net.saveData || /2g|3g/.test(net.effectiveType || "") || !window.caches || !navigator.serviceWorker?.controller) return;
    try {
      if (!isStandalone() && ((await busy()) || (await store.sb.rpc("few_users")).data !== true)) return;
      const c = await caches.open("sht-data");
      for (const d of ["szlaki", "pistes"]) {
        const ids = await (await fetch(d + "/index.json")).json();
        for (const id of ids) {
          const u = d + "/" + id + ".json";
          if (await c.match(new URL(u, location).href)) continue;
          while (document.hidden || !navigator.onLine) await new Promise(k => setTimeout(k, 5000));
          await (await fetch(u)).arrayBuffer(); // zapisuje sw.js
        }
      }
    } catch (e) {}
  }, 20000)
);
/* Po starcie pobiera z góry miejsce, które pewnie zaraz otworzysz: z trwającego lub najbliższego wyjazdu, inaczej ostatnio oglądane,
   inaczej najczęściej oglądane w sezonie (lato Zakopane i Tatry, zima Białka Tatrzańska): podkład, teren, napisy i szlaki lub trasy. Przybliżenie tam nie czeka wtedy na sieć (ok. 3 MB, kopię trzyma sw.js). */
const SPOT = { s: [19.85, 49.19, 20.12, 49.34], w: [20.02, 49.33, 20.2, 49.45] },
  SPOT_DONE = {};
/* ramka jak w SPOT wokół miejsca użytkownika; null = nie wiadomo */
function warmMine(m) {
  const B = m === "w" ? byIdW : byIdS,
    td = tripToday(),
    t = allTrips()
      .filter(x => !x.demo && x.mode === m && x.from && (x.to || x.from) >= td)
      .sort((a, b) => a.from.localeCompare(b.from))[0],
    r =
      (t && (t.items || []).map(i => B[i.p]).find(Boolean)) ||
      recentIds()
        .map(id => B[id])
        .find(Boolean);
  if (!r || !isFinite(r.x) || !isFinite(r.y)) return null;
  const P = (r.hikes || []).filter(h => h.ll && !h.del).map(h => h.ll), // latem środek celów, a nie miasta
    mid = (i, d) => (P.length ? P.map(q => q[i]).sort((a, b) => a - b)[P.length >> 1] : d),
    x = mid(0, r.x),
    y = mid(1, r.y);
  return [x - 0.12, y - 0.07, x + 0.12, y + 0.07];
}
async function warmSpot() {
  const net = navigator.connection || {},
    m = MODE;
  if (SPOT_DONE[m] || net.saveData || /2g/.test(net.effectiveType || "") || document.hidden || !navigator.onLine) return;
  if (!navigator.serviceWorker?.controller) return;
  SPOT_DONE[m] = 1;
  try {
    const [W, S, E, N] = warmMine(m) || SPOT[m],
      tx = (x, z) => Math.floor(((x + 180) / 360) * 2 ** z),
      ty = (y, z) => Math.floor(((1 - Math.asinh(Math.tan((y * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z),
      get = u =>
        fetch(u)
          .then(r => r.arrayBuffer())
          .catch(() => {});
    await hkStyleLoad();
    const tj = await (await fetch("https://tiles.openfreemap.org/planet")).json(),
      urls = [];
    for (let z = 8; z <= 13; z++)
      for (let x = tx(W, z); x <= tx(E, z); x++)
        for (let y = ty(N, z); y <= ty(S, z); y++) {
          urls.push(tj.tiles[0].replace("{z}", z).replace("{x}", x).replace("{y}", y));
        }
    for (let z = 7; z <= 12; z++) for (let x = tx(W, z); x <= tx(E, z); x++) for (let y = ty(N, z); y <= ty(S, z); y++) urls.push(DEM_URL([z, x, y].join("/")));
    for (const f of ["Noto Sans Regular", "Noto Sans Bold", "Noto Sans Italic"])
      for (const g of ["0-255", "256-511"]) urls.push(`https://tiles.openfreemap.org/fonts/${encodeURIComponent(f)}/${g}.pbf`);
    /* po 4 naraz, żeby nie zapychać łącza temu, co właśnie ogląda */
    for (let i = 0; i < urls.length; i += 4) await Promise.all(urls.slice(i, i + 4).map(get));
    const idx = await (m === "s"
      ? tnIdx()
      : fetch("pistes/index.json")
          .then(r => r.json())
          .then(a => new Set(a)));
    for (let i = Math.floor(W / 0.25); i <= Math.floor(E / 0.25); i++)
      for (let j = Math.floor(S / 0.25); j <= Math.floor(N / 0.25); j++) if (idx.has(i + "_" + j)) await (m === "s" ? tnCell : psCell)(i + "_" + j);
  } catch (e) {
    SPOT_DONE[m] = 0;
  }
}
/* zapas na oddalanie: mapa z bliska trzyma w pamięci kilka kafelków z dalszych poziomów wokół środka. Przy oddalaniu MapLibre rysuje je od razu
   (trochę nieostre), zamiast pokazać białe tło, aż dojdą właściwe. Kafelki idą prosto do pamięci podręcznej źródła, bez rysowania */
const UNDER = [
  [11, 1],
  [9, 0],
  [7, 0]
];
/* MapLibre 5.24 sięga po dalszy kafelek z pamięci dopiero, gdy właściwy już przyszedł, więc do tego czasu w kadrze jest dziura. Tu bierze go od razu */
function underPatch(map) {
  const M = Object.values(map.style.tileManagers)[0],
    P = M && Object.getPrototypeOf(M);
  if (!P || P._under || !P._updateRetainedTiles) return;
  const old = (P._under = P._updateRetainedTiles);
  P._updateRetainedTiles = function (ideal, z) {
    const keep = old.call(this, ideal, z);
    for (const e of ideal) {
      const t = this._inViewTiles.getTileById(e.key);
      if (t && t.hasData()) continue;
      for (let r = e.overscaledZ - 1; r >= Math.max(this._source.minzoom, e.overscaledZ - 8); r--) {
        const n = e.scaledTo(r),
          q = this._inViewTiles.getTileById(n.key);
        if (!(q && q.hasData()) && !this._outOfViewCache.has(n)) continue;
        if (!q) this._addTile(n);
        keep[n.key] = n;
        break;
      }
    }
    return keep;
  };
}
async function warmUnder(map) {
  const z0 = map.getZoom(),
    net = navigator.connection || {};
  if (z0 < 9.5 || warmUnder.on || map.isMoving() || net.saveData || /2g/.test(net.effectiveType || "")) return;
  warmUnder.on = true;
  try {
    const m = maplibregl.MercatorCoordinate.fromLngLat(map.getCenter());
    for (const [z, ring] of UNDER) {
      if (z > z0 - 1) continue;
      const k = 2 ** z,
        /* ring = 1: 3 × 3 wokół środka, inaczej 2 × 2 po bliższej stronie */
        side = v => (ring ? [-1, 0, 1].map(d => Math.floor(v) + d) : [Math.round(v) - 1, Math.round(v)]);
      for (const id of ["omt", "dem", "dem3"]) {
        const M = map.style.tileManagers[id],
          one = M && M._inViewTiles.getAllTiles()[0];
        if (!one || !M._outOfViewCache.max) continue;
        await Promise.all(
          side(m.x * k).flatMap(x =>
            side(m.y * k).map(async y => {
              const T = one.tileID.constructor,
                q = new T(z, 0, z, ((x % k) + k) % k, y);
              if (y < 0 || y >= k || M._inViewTiles.getTileById(q.key) || M._outOfViewCache.getByKey(q.key)) return;
              const t = new one.constructor(q, M._source.tileSize);
              await M._loadTile(t, q.key, t.state);
              M._clearTileReloadTimer(q.key);
              if (map.style.tileManagers[id] !== M || !t.hasData() || M._inViewTiles.getTileById(q.key) || M._outOfViewCache.getByKey(q.key))
                return M._unloadTile(t);
              M._outOfViewCache.add(q, t);
            })
          )
        );
        if (map.isMoving()) return;
      }
    }
  } catch (e) {
    console.warn("zapas mapy:", e);
  } finally {
    warmUnder.on = false;
  }
}
/* szlaki i trasy wokół środka widoku czytane zawczasu: na progu są już pod ręką */
async function warmNear() {
  if (!ML || ML.getZoom() < 8.3) return;
  const m = MODE,
    c = ML.getCenter();
  try {
    if (m === "w" && !PS.idx) return;
    const idx = await (m === "s" ? tnIdx() : PS.idx);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const k = Math.floor(c.lng / 0.25 + i) + "_" + Math.floor(c.lat / 0.25 + j);
        if (idx.has(k)) (m === "s" ? tnCell : psCell)(k);
      }
  } catch (e) {}
}
liteApply();
/* lekko niższa ostrość, zanim wyłączymy coś, co widać. Gdy nic nie daje (np. oszczędzanie energii trzyma 30 klatek), wraca pełna i tyle */
function liteSoft(ms) {
  if (liteSoft.end || m3m.live) return;
  if (liteSoft.on) {
    if (++liteSoft.n < 2) return;
    liteSoft.end = true;
    if (ms > liteSoft.was * 0.85) liteSoft.on = false;
  } else if (ms > LITE_SOFT) {
    if (++liteSoft.n < 2) return;
    Object.assign(liteSoft, { on: true, was: ms, n: 0 });
  } else liteSoft.n = 0;
}
liteSoft.n = 0;
/* pomiar płynności na głównej mapie */
function liteBind(map) {
  let last = 0,
    gaps = [],
    bad = 0;
  const from = performance.now() + 8000; /* pierwsze sekundy to wczytywanie, nie liczymy */
  map.on("movestart", () => (last = 0));
  map.on("idle", liteApply);
  map.once("idle", () => setTimeout(warmSpot, 1500));
  map.on("idle", () => SPOT_DONE[MODE] || setTimeout(warmSpot, 1500)); /* po zmianie sezonu; pierwsze wejście: gdy sw.js już działa */
  map.on("moveend", warmNear);
  map.once("load", () => underPatch(map));
  map.on("idle", () => warmUnder(map));
  map.on("resize", liteApply);
  map.on("render", () => {
    const s = liteState(),
      now = performance.now();
    /* klatki w trakcie dociągania kafelków nie mówią nic o sprzęcie */
    if (s.m || s.l >= 3 || document.hidden || now < from || !map.isMoving() || !map.areTilesLoaded()) return (last = 0);
    if (last && now - last < 600) gaps.push(now - last); /* dłuższa przerwa to nie klatka, tylko postój */
    last = now;
    if (gaps.length < 60) return;
    gaps.sort((a, b) => a - b);
    liteSoft(gaps[30]); // ostrość zmieni liteApply na postoju
    bad = gaps[30] > LITE_SLOW ? bad + 1 : 0;
    gaps = [];
    if (bad < 2) return;
    bad = 0;
    const first = !s.l;
    setTimeout(() => {
      liteSet(s.l + 1, false);
      if (first) toast(tr("Włączyłem lżejszą mapę"));
    }, 0);
  });
}
