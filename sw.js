const TC = "sht-tiles", DC = "sht-data", C = "sht-v1123", LC = "sht-lib2", I18 = {"en":"assets/i18n-en.b2a009b571.js","de":"assets/i18n-de.e314dfa76f.js","it":"assets/i18n-it.5f5c384b8a.js"}, LIB = ["lib/supabase-js-2.121.0.js", "lib/maplibre-gl-5.24.2.js", "lib/maplibre-gl-5.24.2.css"], SHELL = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "assets/app.0a05a8e983.js", "assets/data.cea998e53d.js", "assets/app.5e65fe2a62.css", "assets/countries.cd4cc9ef9b.json", "assets/hdesc.4c92002220.json", "assets/trasy.ca3d163bab.json", "assets/podobne.68e4c98fe7.json"];
let tn = 0;
// Pliki z odciskiem treści w nazwie nigdy się nie zmieniają: po aktualizacji przepisujemy je ze starego cache zamiast pobierać od nowa.
const HASHED = /\/assets\/[^/]+\.[0-9a-f]{10}\.(js|css|json)$/;
const take = (c, u) => {
  const url = new URL(u, location).href, net = () => c.add(new Request(url, {cache: "reload"}));
  return HASHED.test(url) ? caches.match(url, {ignoreVary: true}).then(m => m ? c.put(url, m) : net()) : net();
};
// Mapa zapisana do wyjazdu (16n-bez-zasiegu.js): tylko, gdy sieć zawiedzie; kafelki planety bez numeru wersji.
const trip = async u => {
  const k = u.replace(/(tiles\.openfreemap\.org\/planet)\/[^/]+(\/\d+\/\d+\/\d+\.pbf)$/, "$1$2");
  for (const n of (await caches.keys()).filter(x => x.startsWith("sht-trip-"))) { const m = await caches.open(n).then(c => c.match(k)); if (m) return m; }
};
const orTrip = (p, u) => p.catch(async er => { const m = await trip(u); if (m) return m; throw er; });
// Teksty w innych językach nie są w SHELL (Polacy ich nie pobierają): przy instalacji dociągamy nowy plik tylko dla języka, który był już w starym cache (offline po aktualizacji nie wraca do polskiego).
const oldLangs = () => caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("sht-v")).map(k => caches.open(k).then(c => c.keys())))).then(L => [...new Set(L.flat().map(q => (q.url.match(/assets\/i18n-(en|de|it)\./) || [])[1]).filter(Boolean))]).catch(() => []);
// Biblioteki raz na wersję biblioteki, nie przy każdej wersji aplikacji.
const libs = () => caches.open(LC).then(c => c.keys().then(ks => Promise.all([
  ...ks.filter(q => !LIB.some(l => q.url.endsWith("/" + l))).map(q => c.delete(q)),
  ...LIB.map(l => c.match(new URL(l, location).href).then(m => m || c.add(l))),
])));
self.addEventListener("install", e => { e.waitUntil(Promise.all([libs(), caches.open(C), oldLangs()]).then(([, c, ls]) => Promise.all(SHELL.concat(ls.map(l => I18[l]).filter(Boolean)).map(u => take(c, u)))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== TC && k !== DC && k !== LC && k !== "sht-mm" && !k.startsWith("sht-trip-")).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Cache najpierw (szybki start, działa offline), w tle odświeżenie z sieci na następne wejście.
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  // Kafelki mapy (wektorowe, teren, czcionki): cache najpierw, osobny cache niezależny od wersji aplikacji; plik TileJSON i styl: niżej.
  if (u.origin !== location.origin) {
    // Styl i opis kafelków: kopia do 12 h od razu, starsza dopiero gdy nie ma sieci. Adres z „?” (naprawa po nowej wersji planety) idzie prosto do sieci i odświeża kopię.
    if (u.hostname === "tiles.openfreemap.org" && /^\/(planet|styles\/\w+)$/.test(u.pathname)) {
      const k = u.origin + u.pathname;
      e.respondWith(caches.open(TC).then(async c => {
        const m = await c.match(k);
        if (m && !u.search && Date.now() - +m.headers.get("x-kiedy") < 432e5) return m;
        try {
          const res = await fetch(k, {cache: "no-store"});
          if (res.ok) { const b = await res.clone().arrayBuffer(); await c.put(k, new Response(b, {headers: {"content-type": "application/json", "x-kiedy": String(Date.now())}})); }
          return res;
        } catch (er) { const o = m || await trip(k); if (o) return o; throw er; }
      }));
      return;
    }
    if (/\.(pbf|png|webp)$/.test(u.pathname) && /^(tiles\.openfreemap\.org|tiles\.mapterhorn\.com|s3\.amazonaws\.com)$/.test(u.hostname) || (u.hostname === "tiles.openfreemap.org" && u.pathname.startsWith("/fonts/"))) {
      e.respondWith(caches.open(TC).then(c => c.match(r).then(m => m || orTrip(fetch(r), r.url).then(res => { if (res.ok && res.type !== "opaque") { c.put(r, res.clone()); if (++tn % 100 === 1) c.keys().then(ks => { if (ks.length > 1500) ks.slice(0, ks.length - 1200).forEach(k => c.delete(k)); }); } return res; }))));
    }
    return;
  }
  // Biblioteki (lib/, numer wersji w nazwie, więc plik się nie zmienia): zawsze z cache, wspólnego dla wersji aplikacji.
  if (u.pathname.startsWith(new URL("lib/", location).pathname)) {
    e.respondWith(caches.open(LC).then(c => c.match(r.url).then(m => m || fetch(r).then(res => { if (res.ok) c.put(r.url, res.clone()); return res; }))));
    return;
  }
  if (u.pathname.startsWith(new URL("prawne/", location).pathname)) return; // regulamin i prywatność: zwykła strona statyczna, bez powłoki aplikacji i ekranu ładowania
  if (u.pathname.startsWith(new URL("miejsca/", location).pathname)) return; // publiczne strony miejsc (SEO): zwykłe strony statyczne
  if (u.pathname.startsWith(new URL("start/", location).pathname)) return; // strona startowa działa poza service workerem (inaczej dostawałaby powłokę aplikacji i psuła jej cache)
  const key = r.mode === "navigate" ? "./" : r;
  // Kafelki szlaków i tras narciarskich w osobnym cache: aktualizacja aplikacji ich nie kasuje (po zmianie formatu kafelka podbij nazwę DC).
  const data = ["szlaki/", "pistes/"].some(d => u.pathname.startsWith(new URL(d, location).pathname));
  e.respondWith(caches.open(data ? DC : C).then(c => c.match(key).then(m => {
    if (m && /\/assets\/[^/]+\.[0-9a-f]{10}\.(js|css|json)$/.test(u.pathname)) return m; // odcisk treści w nazwie: plik się nie zmienia, bez sieci
    const net = fetch(r.url, {cache: "no-cache"}).then(res => { if (res.ok) c.put(key, res.clone()); return res; });
    if (m) { e.waitUntil(net.catch(() => {})); return m; }
    return r.mode === "navigate" ? net.catch(() => c.match("./")) : orTrip(net, r.url);
  })));
});
