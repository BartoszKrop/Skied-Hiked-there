// Publiczne strony dla wyszukiwarek (wołane z build.mjs, wynik nie do edycji):
//   miejsca/narty/<slug>/        ośrodek
//   miejsca/szlaki/<hub>/        miejsce ze szlakami (+ mapa)
//   miejsca/szlaki/<hub>/<szlak>/ pojedynczy szlak (+ mapa)
//   miejsca/index.html, miejsca/mapa.js (wspólny skrypt mapy), sitemap.xml, robots.txt
// Treść tylko z danych (ds, o, t, d, sk, ll). Przycisk → /?p=<id> (karta w aplikacji).
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";

const SRC_SNIP = `<script>try{if(!localStorage.getItem("skibeen.src")){var q=new URLSearchParams(location.search),s=q.get("utm_source")||q.get("src")||"";if(!s&&document.referrer){var h=new URL(document.referrer).hostname.replace(/^www\\./,"");if(h!==location.hostname)s=h}localStorage.setItem("skibeen.src",(s||"bezposrednio").toLowerCase().slice(0,40))}}catch(e){}</script>
`;

/* skrypt mapy: MapLibre + OpenFreeMap doczytywane dopiero, gdy mapa wjedzie w ekran */
const MAP_JS = `(function(){
var box=document.getElementById("map");if(!box)return;
var D=JSON.parse(box.getAttribute("data-m")),C="https://cdn.jsdelivr.net/npm/maplibre-gl@5/dist/";
function load(){if(window.maplibregl)return Promise.resolve();return new Promise(function(ok,no){var l=document.createElement("link");l.rel="stylesheet";l.href=C+"maplibre-gl.css";document.head.appendChild(l);var s=document.createElement("script");s.src=C+"maplibre-gl.js";s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function pin(cls,txt,lab){var e=document.createElement("div");e.className="pin "+cls;e.innerHTML="<i>"+txt+"</i>"+(lab?"<span>"+lab+"</span>":"");return e}
function go(){load().then(function(){
box.classList.add("on");
var pts=D.p.filter(function(p){return p.l}),all=pts.map(function(p){return p.l}).concat([D.h]);
var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;all.forEach(function(c){x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,c[1]);y1=Math.max(y1,c[1])});
var one=x1-x0<.01&&y1-y0<.01,m=new maplibregl.Map({container:"mapc",style:"https://tiles.openfreemap.org/styles/liberty",center:D.f||D.h,zoom:one?(D.z||11):9,attributionControl:{compact:false},cooperativeGestures:true,dragRotate:false,pitchWithRotate:false,maxZoom:16});
m.touchZoomRotate.disableRotation();m.addControl(new maplibregl.NavigationControl({showCompass:false}),"top-right");
if(!one&&!D.f)m.fitBounds([[x0,y0],[x1,y1]],{padding:{top:50,bottom:40,left:60,right:70},maxZoom:13,duration:0});
if(D.f)m.jumpTo({center:D.f,zoom:13});
new maplibregl.Marker({element:pin("hub","",D.hn)}).setLngLat(D.h).addTo(m);
pts.forEach(function(p){var e=pin((p.c||"")+(p.on?" on":""),p.i,p.on||D.f?p.n:"");if(p.u){e.style.cursor="pointer";e.title=p.n;e.onclick=function(){location.href=p.u}}new maplibregl.Marker({element:e,anchor:"left",offset:[-12,0]}).setLngLat(p.l).addTo(m)});
}).catch(function(){box.querySelector(".mph").textContent="Nie udało się wczytać mapy."})}
if("IntersectionObserver"in window){var io=new IntersectionObserver(function(e){if(e[0].isIntersecting){io.disconnect();go()}},{rootMargin:"200px"});io.observe(box)}else go();
})();`;

const CSS = `@font-face{font-family:"BS";font-weight:900;font-display:swap;src:url(/start/fonts/big-shoulders-display-latin-ext-900-normal.woff2) format("woff2")}
:root{--bg:#eef4fb;--ink:#0f2a4a;--mute:#5b7393;--line:rgba(15,42,74,.12);--paper:#fff;--acc:#1e78e6;--e:#2e9d5b;--m:#d98a12;--h:#d6452f;--sh:0 1px 2px rgba(15,42,74,.06),0 4px 14px rgba(15,42,74,.06)}
@media(prefers-color-scheme:dark){:root{--bg:#0d1724;--ink:#e6eef8;--mute:#8ea3bd;--line:rgba(230,238,248,.1);--paper:#152234;--acc:#5aa2ff;--sh:none}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:780px;margin:0 auto;padding:14px 16px 56px}a{color:var(--acc)}
.top{display:flex;justify-content:space-between;align-items:center;font-size:14px}.top a{text-decoration:none;font-weight:700;color:var(--ink)}.top a+a{color:var(--acc);font-weight:600}
.bc{font-size:13px;color:var(--mute);margin:18px 0 0;display:flex;flex-wrap:wrap;gap:4px}.bc a{color:var(--mute);text-decoration:none}.bc a:hover{text-decoration:underline}.bc span:before{content:"›";margin-right:4px;opacity:.6}
h1{font:900 clamp(34px,8.5vw,56px)/.98 "BS",system-ui,sans-serif;text-transform:uppercase;margin:8px 0 6px;letter-spacing:.005em;overflow-wrap:anywhere}
h2{font-size:17px;margin:30px 0 10px;display:flex;align-items:center;gap:8px}h2 small{color:var(--mute);font-weight:500}
.sub{color:var(--mute);margin:0 0 12px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.chips>span{background:var(--paper);border:1px solid var(--line);border-radius:999px;padding:4px 11px;font-size:13.5px;white-space:nowrap}
.lede{font-size:17px;margin:14px 0}
.cta{display:inline-flex;align-items:center;gap:8px;background:var(--ink);color:var(--bg);text-decoration:none;font-weight:700;padding:13px 20px;border-radius:10px;margin:6px 0}
.d{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none}.d.e{background:var(--e)}.d.m{background:var(--m)}.d.h{background:var(--h)}.d.x{background:var(--mute)}
.lv{font-weight:700}.lv.e{color:var(--e)}.lv.m{color:var(--m)}.lv.h{color:var(--h)}
.list{display:grid;gap:8px}
.tr{display:grid;grid-template-columns:30px 1fr auto;gap:2px 10px;align-items:start;background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:11px 12px;text-decoration:none;color:inherit;box-shadow:var(--sh);transition:transform .12s}
.tr:hover{transform:translateY(-1px)}.tr b{font-size:15.5px;line-height:1.3}.tr em{font-style:normal;color:var(--mute);font-size:13px;white-space:nowrap;padding-top:2px}
.tr p{grid-column:2/4;margin:0;color:var(--mute);font-size:14px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.no{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font:700 12px system-ui;color:#fff;background:var(--mute)}.no.e{background:var(--e)}.no.m{background:var(--m)}.no.h{background:var(--h)}
.no.ll{box-shadow:0 0 0 2px var(--paper),0 0 0 3.5px currentColor}
.sk{grid-column:2/4;font-size:13px;color:var(--mute)}
#map{position:relative;height:min(62vh,420px);border-radius:14px;overflow:hidden;margin:18px 0 6px;background:linear-gradient(160deg,#d9e7f5,#c4d8ee);border:1px solid var(--line)}
@media(prefers-color-scheme:dark){#map{background:linear-gradient(160deg,#1a2a3e,#132031)}}
#mapc{position:absolute;inset:0}.mph{position:absolute;inset:0;display:grid;place-items:center;color:var(--mute);font-size:14px}#map.on .mph{display:none}
.maplegend{font-size:12.5px;color:var(--mute);margin:0 0 4px}
.pin{display:flex;align-items:center;gap:4px}.pin i{width:24px;height:24px;border-radius:50%;background:#e8432e;color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);font:700 12px/20px system-ui,sans-serif;text-align:center;font-style:normal}
.pin span{max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:rgba(255,255,255,.93);color:#14263d;border-radius:7px;padding:1px 7px;font:600 12px/19px system-ui,sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.25)}
.pin.e i{background:#2e9d5b}.pin.m i{background:#d98a12}.pin.h i{background:#d6452f}.pin.hub i{background:#0f2a4a;width:16px;height:16px;border-width:3px}.pin.on i{transform:scale(1.25);box-shadow:0 0 0 3px rgba(30,120,230,.45),0 1px 4px rgba(0,0,0,.4)}
.near{display:flex;flex-wrap:wrap;gap:6px;padding:0;list-style:none;margin:0}.near a{display:block;background:var(--paper);border:1px solid var(--line);border-radius:999px;padding:5px 12px;text-decoration:none;font-size:14px;color:var(--ink)}.near small{color:var(--mute)}
.cols{columns:2;column-gap:24px;padding-left:18px;margin:0}@media(max-width:540px){.cols{columns:1}}.cols li{break-inside:avoid;margin:2px 0}
.jump{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.jump a{font-size:13px;text-decoration:none;background:var(--paper);border:1px solid var(--line);border-radius:999px;padding:3px 10px;color:var(--ink)}
footer{margin-top:40px;padding-top:14px;border-top:1px solid var(--line);color:var(--mute);font-size:13px}footer a{color:var(--mute)}`;

export function buildSeo() {
  const S = readFileSync("src/js/data.js", "utf8");
  const D = JSON.parse(S.slice(S.indexOf("{"), S.lastIndexOf("}") + 1));
  const HOST = "https://" + (existsSync("CNAME") ? readFileSync("CNAME", "utf8").trim() : "mountained.pl");
  const CN = new Intl.DisplayNames(["pl"], { type: "region" });
  const cname = c => { try { return CN.of(c); } catch (e) { return c; } };
  const flag = c => String.fromCodePoint(...[...c.toUpperCase()].map(x => 127397 + x.charCodeAt(0)));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const slugify = s =>
    s.toLowerCase().replace(/ł/g, "l").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ß/g, "ss").replace(/ð/g, "d").replace(/þ/g, "th")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "miejsce";
  const plur = (n, a, b, c) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  const DL = { "łatwa": "e", "średnia": "m", "trudna": "h" };
  const dk = d => DL[d] || "x";
  const DIFF = ["łatwa", "średnia", "trudna"];

  const P = [];
  D.resorts.forEach(r => P.push({ ...r, kind: "w", c0: r.c.split(",")[0] }));
  D.hubs.filter(h => !h.fo && h.id !== "h-scranton").forEach(h => P.push({ ...h, kind: "s", c0: h.c.split(",")[0] }));

  /* stałe adresy: szlaki z id huba (h-zakopane → szlaki/zakopane), ośrodki z nazwy; szlak w hubie z nazwy szlaku */
  const used = new Set();
  P.forEach(p => {
    const dir = p.kind === "w" ? "narty" : "szlaki";
    let s = p.kind === "s" ? slugify(p.id.replace(/^h-/, "")) : /^r-/.test(p.id) ? slugify(p.id.slice(2)) : slugify(p.n);
    if (used.has(dir + s)) s += "-" + slugify(p.c0);
    let k = 2, b = s;
    while (used.has(dir + s)) s = b + "-" + k++;
    used.add(dir + s);
    p.slug = dir + "/" + s;
    if (p.kind === "s") {
      const u2 = new Set();
      p.T = (p.hikes || [])
        .map((h, i) => ({ ...h, i }))
        .filter(h => !h.del)
        .sort((a, b) => (DIFF.indexOf(a.d) + 9) % 9 - (DIFF.indexOf(b.d) + 9) % 9 || a.i - b.i);
      p.T.forEach((h, k2) => {
        let t = slugify(h.n.replace(/\(\d+\s*m\)/g, ""));
        let q = 2, tb = t;
        while (u2.has(t)) t = tb + "-" + q++;
        u2.add(t);
        h.slug = p.slug + "/" + t;
        h.no = k2 + 1;
      });
    }
  });

  const dist = (a, b) => Math.hypot((a.y - b.y) * 111, (a.x - b.x) * 111 * Math.cos((a.y * Math.PI) / 180));
  const U = s => `/miejsca/${s}/`;
  const head = (title, desc, url, ld) => `<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${HOST}/og.png?v=2"><meta property="og:type" content="website"><meta property="og:locale" content="pl_PL"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#eef4fb" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0d1724" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/icon.svg?v=5" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=5">
<style>${CSS}</style>${SRC_SNIP}${(ld || []).map(x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("")}</head><body><main><div class="top"><a href="/miejsca/">Mountained</a><a href="/start/">O aplikacji</a></div>`;
  const foot = `<footer>Mapa © współtwórcy OpenStreetMap, OpenFreeMap, OpenMapTiles. Opisy Mountained, mogą zawierać błędy: przed wyjściem sprawdź warunki i mapę turystyczną. <a href="/prawne/#zrodla">Źródła danych</a> · <a href="/prawne/#regulamin">Regulamin</a></footer></main></body></html>`;
  const bcHtml = L => `<nav class="bc">${L.map((x, i) => (i ? "<span>" : "") + (x[1] ? `<a href="${x[1]}">${esc(x[0])}</a>` : esc(x[0])) + (i ? "</span>" : "")).join(" ")}</nav>`;
  const bcLd = L => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: L.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x[0], item: HOST + (x[1] || "") })) });
  const mapBox = (m, legend) =>
    `<div id="map" data-m="${esc(JSON.stringify(m))}"><div id="mapc"></div><div class="mph">Mapa się wczytuje…</div></div>${legend ? `<div class="maplegend">${legend}</div>` : ""}<script src="/miejsca/mapa.js" defer></script>`;
  const trRow = h =>
    `<a class="tr" href="${U(h.slug)}"><span class="no ${dk(h.d)}${h.ll ? " ll" : ""}">${h.no}</span><b>${esc(h.n)}</b><em>${esc(h.t || "")}</em>${h.sk ? `<span class="sk">${esc(h.sk)}</span>` : ""}${h.o ? `<p>${esc(h.o)}</p>` : ""}</a>`;

  if (existsSync("miejsca")) rmSync("miejsca", { recursive: true });
  mkdirSync("miejsca/narty", { recursive: true });
  mkdirSync("miejsca/szlaki");
  writeFileSync("miejsca/mapa.js", MAP_JS);
  const urls = [`${HOST}/start/`, `${HOST}/miejsca/`];
  const out = (slug, html) => {
    mkdirSync("miejsca/" + slug, { recursive: true });
    writeFileSync(`miejsca/${slug}/index.html`, html);
    urls.push(HOST + U(slug));
  };
  let nT = 0;

  P.forEach(p => {
    const url = HOST + U(p.slug),
      W = p.kind === "w",
      T = p.T || [];
    const where = `${cname(p.c0)}${p.r ? ", " + p.r : ""}`;
    const desc =
      p.ds ||
      (W
        ? `${p.n}: ośrodek narciarski (${where}), ${Math.round(p.k)} km tras zjazdowych${p.e ? ", najwyżej " + p.e + " m n.p.m." : ""}.`
        : `${p.n} (${where}): ${T.length} ${plur(T.length, "szlak", "szlaki", "szlaków")} z trudnością i czasem przejścia.`);
    const BC = [["Miejsca", "/miejsca/"], [cname(p.c0), `/miejsca/#${p.c0}`], [p.n, ""]];
    const near = P.filter(q => q !== p && q.kind === p.kind).map(q => [dist(p, q), q]).sort((a, b) => a[0] - b[0]).slice(0, 8);
    const nearHtml = `<h2>${W ? "Ośrodki w pobliżu" : "W pobliżu"}</h2><ul class="near">${near.map(([km, q]) => `<li><a href="${U(q.slug)}">${flag(q.c0)} ${esc(q.n)} <small>· ${Math.round(km)} km</small></a></li>`).join("")}</ul>`;
    const ld = {
      "@context": "https://schema.org",
      "@type": W ? "SkiResort" : "TouristDestination",
      name: p.n,
      description: desc,
      url,
      geo: { "@type": "GeoCoordinates", latitude: p.y, longitude: p.x },
      address: { "@type": "PostalAddress", addressCountry: p.c0, ...(p.r ? { addressRegion: p.r } : {}) }
    };
    if (W) {
      const chips = [`${flag(p.c0)} ${esc(where)}`, `${Math.round(p.k * 10) / 10} km tras`, ...(p.e ? [`najwyżej ${p.e} m n.p.m.`] : []), ...(p.g || []).map(esc)];
      out(
        p.slug,
        head(`${p.n} – ośrodek narciarski, ${Math.round(p.k)} km tras | Mountained`, desc, url, [ld, bcLd(BC)]) +
          bcHtml(BC) +
          `<h1>${esc(p.n)}</h1><p class="sub">Ośrodek narciarski${p.l && p.l !== p.n ? " · " + esc(p.l) : ""}</p><div class="chips">${chips.map(c => `<span>${c}</span>`).join("")}</div><p class="lede">${esc(desc)}</p>` +
          `<a class="cta" href="/?p=${encodeURIComponent(p.id)}">Zaznacz w Mountained, że tu jeździłeś</a>` +
          (p.w ? ` <a href="${esc(p.w)}" rel="nofollow noopener" target="_blank" style="margin-left:10px">Strona ośrodka ↗</a>` : "") +
          mapBox({ h: [p.x, p.y], hn: p.n, p: [], z: 11 }) +
          nearHtml +
          foot
      );
      return;
    }
    /* hub */
    const cnt = DIFF.map(d => [d, T.filter(h => h.d === d).length]).filter(x => x[1]);
    const huts = [...new Set(T.filter(h => h.sk).map(h => h.sk))];
    const mp = T.map(h => ({ i: h.no, n: h.n, l: h.ll || null, u: U(h.slug), c: dk(h.d) }));
    const withLL = T.filter(h => h.ll).length;
    const chips = [
      `${flag(p.c0)} ${esc(where)}`,
      `${T.length} ${plur(T.length, "szlak", "szlaki", "szlaków")}`,
      ...cnt.map(([d, n]) => `<span class="d ${dk(d)}"></span> ${d} ${n}`),
      ...(huts.length ? [`${huts.length} ${plur(huts.length, "schronisko", "schroniska", "schronisk")}`] : [])
    ];
    const groups = DIFF.concat([""]).map(d => [d, T.filter(h => (d ? h.d === d : !DIFF.includes(h.d)))]).filter(x => x[1].length);
    ld.containsPlace = T.slice(0, 40).map(h => ({ "@type": "TouristAttraction", name: h.n, url: HOST + U(h.slug) }));
    out(
      p.slug,
      head(`${p.n} – ${T.length} ${plur(T.length, "szlak", "szlaki", "szlaków")}: trudność, czas, mapa | Mountained`, desc, url, [ld, bcLd(BC)]) +
        bcHtml(BC) +
        `<h1>${esc(p.n)}</h1><p class="sub">Szlaki i góry</p><div class="chips">${chips.map(c => `<span>${c}</span>`).join("")}</div><p class="lede">${esc(desc)}</p>` +
        `<a class="cta" href="/?p=${encodeURIComponent(p.id)}">Zaznacz w Mountained, gdzie już byłeś</a>` +
        mapBox({ h: [p.x, p.y], hn: p.n, p: mp, z: 10 }, withLL ? `Na mapie ${withLL} z ${T.length} szlaków (numery jak na liście). Kliknij punkt, żeby otworzyć szlak.` : "") +
        groups
          .map(([d, L]) => `<h2><span class="d ${dk(d)}"></span>${d ? "Szlaki " + d.replace(/a$/, "e") : "Pozostałe szlaki"} <small>${L.length}</small></h2><div class="list">${L.map(trRow).join("")}</div>`)
          .join("") +
        nearHtml +
        foot
    );
    /* pojedyncze szlaki */
    T.forEach(h => {
      const tu = HOST + U(h.slug),
        BC2 = [["Miejsca", "/miejsca/"], [cname(p.c0), `/miejsca/#${p.c0}`], [p.n, U(p.slug)], [h.n, ""]];
      const td = h.o || `${h.n}: szlak w miejscu ${p.n} (${where}).`;
      const tit = `${h.n} – szlak${h.d ? ", " + h.d : ""}${h.t ? ", " + h.t : ""} | ${p.n} | Mountained`;
      const oth = T.filter(x => x !== h).sort((a, b) => (a.d === h.d ? 0 : 1) - (b.d === h.d ? 0 : 1) || a.no - b.no).slice(0, 8);
      const chips2 = [
        ...(h.d ? [`<span class="lv ${dk(h.d)}">● ${h.d}</span>`] : []),
        ...(h.t ? [`czas ${esc(h.t)}`] : []),
        ...(h.sk ? [`${esc(h.sk)}`] : []),
        `${flag(p.c0)} ${esc(where)}`
      ];
      const ld2 = {
        "@context": "https://schema.org",
        "@type": "TouristAttraction",
        name: h.n,
        description: td,
        url: tu,
        containedInPlace: { "@type": "TouristDestination", name: p.n, url },
        ...(h.ll ? { geo: { "@type": "GeoCoordinates", latitude: h.ll[1], longitude: h.ll[0] } } : {})
      };
      out(
        h.slug,
        head(tit, td, tu, [ld2, bcLd(BC2)]) +
          bcHtml(BC2) +
          `<h1>${esc(h.n)}</h1><p class="sub">Szlak · <a href="${U(p.slug)}">${esc(p.n)}</a></p><div class="chips">${chips2.map(c => `<span>${c}</span>`).join("")}</div>${h.o ? `<p class="lede">${esc(h.o)}</p>` : ""}` +
          `<a class="cta" href="/?p=${encodeURIComponent(p.id)}">Zaznacz w Mountained, że tu byłeś</a>` +
          mapBox(
            h.ll ? { h: [p.x, p.y], hn: p.n, p: [{ i: h.no, n: h.n, l: h.ll, on: 1, c: dk(h.d) }], f: h.ll } : { h: [p.x, p.y], hn: p.n, p: [], z: 11 },
            h.ll ? "" : `Na mapie: ${esc(p.n)}. Dokładny punkt szlaku dodamy wkrótce.`
          ) +
          `<h2>Inne szlaki: ${esc(p.n)} <small>${T.length - 1}</small></h2><div class="list">${oth.map(trRow).join("")}</div>${T.length - 1 > oth.length ? `<p><a href="${U(p.slug)}">Wszystkie szlaki (${T.length}) →</a></p>` : ""}` +
          foot
      );
      nT++;
    });
  });

  /* indeks: kraje, osobno narty i szlaki */
  const byC = {};
  P.forEach(p => ((byC[p.c0] = byC[p.c0] || { w: [], s: [] })[p.kind]).push(p));
  const cs = Object.keys(byC).sort((a, b) => (a === "PL" ? -1 : b === "PL" ? 1 : cname(a).localeCompare(cname(b), "pl")));
  const nS = P.filter(p => p.kind === "s").length,
    nW = P.length - nS;
  writeFileSync(
    "miejsca/index.html",
    head("Ośrodki narciarskie i szlaki górskie: mapa, trudność, czas | Mountained", `${nW} ośrodków narciarskich i ${nT} szlaków górskich w Polsce i na świecie. Zaznacz, gdzie już byłeś.`, `${HOST}/miejsca/`) +
      `<h1>Miejsca</h1><p class="sub">${nW} ośrodków narciarskich, ${nS} miejsc ze szlakami, ${nT} szlaków.</p><a class="cta" href="/">Otwórz mapę w aplikacji</a><div class="jump">${cs.map(c => `<a href="#${c}">${flag(c)} ${esc(cname(c))}</a>`).join("")}</div>` +
      cs
        .map(c => {
          const L = k => byC[c][k].sort((a, b) => a.n.localeCompare(b.n, "pl")).map(p => `<li><a href="${U(p.slug)}">${esc(p.n)}</a>${p.kind === "s" ? ` <small style="color:var(--mute)">${p.T.length}</small>` : ""}</li>`).join("");
          return `<h2 id="${c}" style="font-size:22px">${flag(c)} ${esc(cname(c))}</h2>${byC[c].s.length ? `<p class="sub" style="margin:0 0 4px">Szlaki</p><ul class="cols">${L("s")}</ul>` : ""}${byC[c].w.length ? `<p class="sub" style="margin:10px 0 4px">Ośrodki narciarskie</p><ul class="cols">${L("w")}</ul>` : ""}`;
        })
        .join("") +
      foot
  );
  writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
  writeFileSync("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${HOST}/sitemap.xml\n`);
  return `${P.length} miejsc, ${nT} szlaków`;
}
