/* ---------- lżejsza mapa dla słabszych urządzeń ----------
   Mierzymy odstępy między klatkami, gdy mapa się rusza. Dwa słabe pomiary z rzędu = poziom wyżej:
   1 bez samoczynnego 3D, 2 bez cieniowania gór, 3 niższa ostrość. Automat wygasa po 30 dniach, ręczny wybór (ustawienia) zostaje. */
const LITE_KEY = "skibeen.lite",
  LITE_SLOW = 45; /* ms na klatkę (ok. 22 kl./s); tryb oszczędzania energii w telefonie (33 ms) tego nie przekracza */
var LITE;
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
    const full = Math.min(window.devicePixelRatio || 1, 1.75),
      want = l >= 3 ? Math.max(0.75, full * 0.7) : full;
    if (Math.abs(ML.getPixelRatio() - want) > 0.01) ML.setPixelRatio(want);
  } catch (e) {}
}
/* pomiar płynności na głównej mapie */
function liteBind(map) {
  let last = 0,
    gaps = [],
    bad = 0;
  const from = performance.now() + 8000; /* pierwsze sekundy to wczytywanie, nie liczymy */
  map.on("movestart", () => (last = 0));
  map.on("idle", liteApply);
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
