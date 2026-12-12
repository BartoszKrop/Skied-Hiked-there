const TC = "sht-tiles", C = "sht-v599", LC = "sht-lib", I18 = {"en":"assets/i18n-en.57c00f860d.js","de":"assets/i18n-de.27d4aa290c.js","it":"assets/i18n-it.09b0f42af6.js"}, SHELL = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "assets/app.1025006602.js", "assets/data.58befa5e77.js", "assets/app.27fcf160e4.css", "assets/countries.cd4cc9ef9b.json", "assets/hdesc.d649724d53.json", "assets/trasy.ca3d163bab.json"];
let tn = 0;
// Teksty w innych językach nie są w SHELL (Polacy ich nie pobierają): przy instalacji dociągamy nowy plik tylko dla języka, który był już w starym cache (offline po aktualizacji nie wraca do polskiego).
const oldLangs = () => caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("sht-v")).map(k => caches.open(k).then(c => c.keys())))).then(L => [...new Set(L.flat().map(q => (q.url.match(/assets\/i18n-(en|de|it)\./) || [])[1]).filter(Boolean))]).catch(() => []);
self.addEventListener("install", e => { e.waitUntil(Promise.all([caches.open(C), oldLangs()]).then(([c, ls]) => c.addAll(SHELL.concat(ls.map(l => I18[l]).filter(Boolean)).map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== TC && k !== LC).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Cache najpierw (szybki start, działa offline), w tle odświeżenie z sieci na następne wejście.
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  // Kafelki mapy (wektorowe, teren, czcionki): cache najpierw, osobny cache niezależny od wersji aplikacji; plik TileJSON i styl idą zawsze z sieci.
  if (u.origin !== location.origin) {
    // Biblioteka mapy (MapLibre z jsDelivr, ok. 0,8 MB): z cache od razu, w tle odświeżenie (cache bez wersji aplikacji, więc aktualizacja nie pobiera jej od nowa).
    if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/maplibre-gl@")) {
      e.respondWith(caches.open(LC).then(c => c.match(u.href).then(m => { const net = fetch(u.href).then(res => { if (res.ok) c.put(u.href, res.clone()); return res; }); if (m) { e.waitUntil(net.catch(() => {})); return m; } return net; })));
      return;
    }
    if (/\.(pbf|png)$/.test(u.pathname) && /^(tiles\.openfreemap\.org|s3\.amazonaws\.com)$/.test(u.hostname) || (u.hostname === "tiles.openfreemap.org" && u.pathname.startsWith("/fonts/"))) {
      e.respondWith(caches.open(TC).then(c => c.match(r).then(m => m || fetch(r).then(res => { if (res.ok && res.type !== "opaque") { c.put(r, res.clone()); if (++tn % 100 === 0) c.keys().then(ks => { if (ks.length > 1500) ks.slice(0, 300).forEach(k => c.delete(k)); }); } return res; }))));
    }
    return;
  }
  if (u.pathname.startsWith(new URL("prawne/", location).pathname)) return; // regulamin i prywatność: zwykła strona statyczna, bez powłoki aplikacji i ekranu ładowania
  if (u.pathname.startsWith(new URL("miejsca/", location).pathname)) return; // publiczne strony miejsc (SEO): zwykłe strony statyczne
  if (u.pathname.startsWith(new URL("start/", location).pathname)) return; // strona startowa działa poza service workerem (inaczej dostawałaby powłokę aplikacji i psuła jej cache)
  const key = r.mode === "navigate" ? "./" : r;
  e.respondWith(caches.open(C).then(c => c.match(key).then(m => {
    const net = fetch(r.url, {cache: "no-store"}).then(res => { if (res.ok) c.put(key, res.clone()); return res; });
    if (m) { e.waitUntil(net.catch(() => {})); return m; }
    return net.catch(() => c.match("./"));
  })));
});
