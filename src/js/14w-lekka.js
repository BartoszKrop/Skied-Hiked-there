/* ---------- lżejsza mapa dla słabszych urządzeń ----------
   Mierzymy odstępy między klatkami, gdy mapa się rusza. Dwa słabe pomiary z rzędu = poziom wyżej:
   1 bez samoczynnego 3D, 2 bez cieniowania gór, 3 niższa ostrość. Automat wygasa po 30 dniach, ręczny wybór (ustawienia) zostaje. */
const LITE_KEY = "skibeen.lite",
  LITE_SLOW = 45; /* ms na klatkę (ok. 22 kl./s); tryb oszczędzania energii w telefonie (33 ms) tego nie przekracza */
var LITE;
/* ostrość mapy: najwyżej `max` i ok. 2,6 mln pikseli (duże ekrany ze skalowaniem), nigdy poniżej 1 przez sam limit */
function mapPix(el, max) {
  const d = Math.min(window.devicePixelRatio || 1, max),
    a = el ? el.clientWidth * el.clientHeight : 0;
  return a ? Math.min(d, Math.max(1, Math.sqrt(26e5 / a))) : d;
}
function liteState() {
  if (LITE) return LITE;
  try {
    const s = JSON.parse(localStorage.getItem(LITE_KEY) || "null");
    if (s && (s.m || Date.now() - s.t < 30 * 864e5)) return (LITE = s);
  } catch (e) {}
  return (LITE = { l: 0 });
}
const liteLevel = () => liteState().l;
function liteSet(l, manual) {
  LITE = { l, t: Date.now(), m: manual ? 1 : 0 };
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
    const full = mapPix(ML.getContainer(), 1.75),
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
/* pomiar płynności na głównej mapie */
function liteBind(map) {
  let last = 0,
    gaps = [],
    bad = 0;
  const from = performance.now() + 8000; /* pierwsze sekundy to wczytywanie, nie liczymy */
  map.on("movestart", () => (last = 0));
  map.on("idle", liteApply);
  map.on("resize", liteApply);
  map.on("render", () => {
    const s = liteState(),
      now = performance.now();
    if (s.m || s.l >= 3 || document.hidden || now < from || !map.isMoving()) return (last = 0);
    if (last && now - last < 600) gaps.push(now - last); /* dłuższa przerwa to nie klatka, tylko postój */
    last = now;
    if (gaps.length < 60) return;
    gaps.sort((a, b) => a - b);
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
