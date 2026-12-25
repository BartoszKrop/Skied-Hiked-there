// Publiczne strony dla wyszukiwarek (wołane z build.mjs, wynik nie do edycji):
//   miejsca/narty/<slug>/        ośrodek
//   miejsca/szlaki/<hub>/        miejsce ze szlakami (+ mapa)
//   miejsca/szlaki/<hub>/<szlak>/ pojedynczy szlak (+ mapa)
//   miejsca/index.html, miejsca/mapa.js (wspólny skrypt mapy), sitemap.xml, robots.txt
// Treść tylko z danych (ds, o, t, d, sk, ll) i pistes/. Styl i skrypty: src/miejsca/. Przyciski → /?p=<id> (karta w aplikacji).
// Wysokości nie pokazujemy (tylko gdy jest częścią nazwy). ?od=nick w adresie = „@nick poleca” (sam tekst, sprawdzany w REC_SNIP).
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";



const THEME_SNIP = `<script>try{var t=localStorage.getItem("skibeen.theme");if(t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches)){document.body.classList.add("dk");document.querySelector('meta[name="theme-color"]').content="#08111f"}}catch(e){}</script>`;

const REC_SNIP = `<p class="rec" id="rec" hidden><i></i><span><b></b> poleca</span></p><script>try{var n=(new URLSearchParams(location.search).get("od")||"").replace(/^@/,"").toLowerCase(),r=document.getElementById("rec");if(/^[a-z0-9_-]{3,20}$/.test(n)){r.children[0].textContent=n[0];r.querySelector("b").textContent="@"+n;r.hidden=false}}catch(e){}</script>`;
const IC_V = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>',
  IC_P = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4.500L6 20z"/></svg>';

/* okładka miejsca: te same reguły co w aplikacji (kod wycięty z jej źródeł) */
const okladka = (() => {
  const a = readFileSync("src/js/05b-sceny.js", "utf8"),
    i = a.indexOf("function okladka(");
  return new Function("MODE", a.slice(i, a.indexOf("\n}\n", i) + 2) + "return okladka")("w");
})();
const OKL_JASNE = ["bieszczady", "jezioro", "laki", "tatry"]; // jasne niebo = ciemny napis (czyta to też podglady.py)

/* trasy ośrodka z pistes/ (te same klucze co psFeature/psShare w 14e-pistes.js): nazwy do serc, najdłuższe, zasięg i kafelki mapy */
const pisteCells = new Map();
const pisteIdx = existsSync("pistes/index.json") ? new Set(JSON.parse(readFileSync("pistes/index.json", "utf8"))) : new Set();
function pistes(r) {
  const id = String(r.id).slice(0, 8),
    cx = Math.floor(r.x / 0.25),
    cy = Math.floor(r.y / 0.25),
    isNum = s => /^\d[\d ,/]*[a-z]?$/i.test(s),
    M = new Map(),
    own = [],
    near = [],
    b = [180, 90, -180, -90];
  for (let i = cx - 1; i <= cx + 1; i++)
    for (let j = cy - 1; j <= cy + 1; j++) {
      const k = i + "_" + j;
      if (!pisteIdx.has(k)) continue;
      if (!pisteCells.has(k)) pisteCells.set(k, JSON.parse(readFileSync(`pistes/${k}.json`, "utf8")));
      near.push(k);
      let hit = false;
      pisteCells.get(k).r.forEach(([c, a, n, p, m]) => {
        if (p !== id) return;
        hit = true;
        let x = 0, y = 0, len = 0;
        for (let q = 0; q < a.length; q += 2) {
          x += a[q];
          y += a[q + 1];
          if (q) len += Math.hypot(a[q] * Math.cos((r.y * Math.PI) / 180), a[q + 1]);
          b[0] = Math.min(b[0], x / 1e5); b[1] = Math.min(b[1], y / 1e5); b[2] = Math.max(b[2], x / 1e5); b[3] = Math.max(b[3], y / 1e5);
        }
        if (!n) return;
        const key = n + "|" + c,
          e = M.get(key) || { c, num: isNum(n) ? n : "", names: new Set(), len: 0 },
          nm = [m, n].find(s => s && !isNum(s));
        if (nm) e.names.add(nm);
        e.len += len;
        M.set(key, e);
      });
      if (hit) own.push(k);
    }
  const names = {},
    long = [];
  M.forEach((e, k) => {
    const nm = e.names.size === 1 || !e.num ? [...e.names][0] : "";
    names[k] = nm ? nm + (e.num ? ` (${e.num})` : "") : e.num;
    if (nm && e.c >= 0 && e.c < 4) long.push([e.len, names[k], e.c]);
  });
  long.sort((x, y) => y[0] - x[0]);
  return { names, long: long.slice(0, 3), cells: own.length ? own : near, box: own.length ? [[b[0], b[1]], [b[2], b[3]]].map(p => p.map(v => +v.toFixed(4))) : null };
}

export function buildSeo() {
  const S = readFileSync("src/js/data.js", "utf8");
  const D = JSON.parse(S.slice(S.indexOf("{"), S.lastIndexOf("}") + 1));
  const TR = existsSync("src/trasy.json") ? JSON.parse(readFileSync("src/trasy.json", "utf8")) : {};
  const SB = (readFileSync("src/index.html", "utf8").match(/__SB__\s*=\s*(\{[^}]*\})/) || [])[1],
    sb = SB ? new Function("return " + SB)() : null;
  const ver = {};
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

  const isLink = h => !!(h.rt && !h.own); /* połączenia bez przebiegu: nie na mapie */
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
      /* adresy nadaje się w tej kolejności (też połączeniom), numery tylko szlakom */
      let no = 0;
      p.T.forEach(h => {
        let t = slugify(h.n.replace(/\(\d+\s*m\)/g, ""));
        let q = 2, tb = t;
        while (u2.has(t)) t = tb + "-" + q++;
        u2.add(t);
        h.slug = p.slug + "/" + t;
        h.no = isLink(h) ? "" : ++no;
      });
    }
  });

  const dist = (a, b) => Math.hypot((a.y - b.y) * 111, (a.x - b.x) * 111 * Math.cos((a.y * Math.PI) / 180));
  const U = s => `/miejsca/${s}/`;
  /* liczba szlaków jak w aplikacji (`liveN`): bez połączeń „A – B” */
  const trails = p => (p.T || []).filter(h => !isLink(h));
  const szl = n => `${n} ${plur(n, "szlak", "szlaki", "szlaków")}`;
  /* obraz linku: okładka z nazwą (tools/podglady.py → podglady/); nowe albo zmienione miejsce do czasu uruchomienia skryptu ma samą okładkę */
  const PG = existsSync("podglady/index.json") ? JSON.parse(readFileSync("podglady/index.json", "utf8")) : {},
    PGL = {},
    /* obrazy linków z prawdziwymi górami: chcemy (tools/podglady3d.json) i mamy (podglady/3d.json); robi je GitHub Actions (podglady3d.yml) */
    G3 = existsSync("podglady/3d.json") ? JSON.parse(readFileSync("podglady/3d.json", "utf8")) : {},
    G3L = {};
  const og3 = (slug, n) => (G3[slug] === n ? `podglady/${slug}.jpg?v=${createHash("sha256").update("3d|" + n).digest("hex").slice(0, 6)}` : "");
  const ogImg = (p, h) => {
    G3L[p.slug] = p.n;
    if (h && h.ll && p.c0 === "PL" && !isLink(h)) {
      G3L[h.slug] = h.n;
      const x = og3(h.slug, h.n);
      if (x) return x;
    }
    const k = okladka(p, p.kind),
      key = k + "|" + p.n;
    PGL[p.slug] = key;
    const x3 = og3(p.slug, p.n);
    if (x3) return x3;
    return PG[p.slug] === key ? `podglady/${p.slug}.jpg?v=${createHash("sha256").update(key).digest("hex").slice(0, 6)}` : `podglady/${k}.jpg`;
  };
  /* góra strony: okładka, polecający, nazwa, dwa przyciski; h = szlak (nazwa jak w kluczach aplikacji) */
  const hero = (p, n, sub, h) => {
    const k = okladka(p, p.kind),
      go = `/?p=${encodeURIComponent(p.id)}`;
    return `<header class="cov${OKL_JASNE.includes(k) ? " jn" : ""}"><img src="/okladki/${k}.svg" alt="" fetchpriority="high"><div class="top"><a class="brand" href="/miejsca/">Mountained</a><a class="open" href="/">Otwórz aplikację</a></div></header><section class="hd">${REC_SNIP}<h1${n.length > 20 ? ' class="lg"' : ""}>${esc(n)}</h1><p class="sub">${sub}</p><div class="mks" data-p="${esc(p.id)}"${h ? ` data-h="${esc(h.on || h.n)}"` : ""}><a class="mk f" data-s="v" href="${go}">${IC_V}Też tu byłem</a><a class="mk" data-s="p" href="${go}">${IC_P}Planuję</a></div></section>`;
  };
  const head = (title, desc, url, ld, md, p, h) => `<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${HOST}/${p ? ogImg(p, h) : "og.png?v=2"}">${p ? `<meta property="og:image:width" content="800"><meta property="og:image:height" content="420"><meta property="og:image:alt" content="${esc(h ? h.n : p.n)}">` : ""}<meta property="og:type" content="website"><meta property="og:locale" content="pl_PL"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${md === "w" ? "#f4f6f9" : "#f8f7f4"}" >
<link rel="icon" href="/icon.svg?v=5" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=5">
<link rel="stylesheet" href="/miejsca/strona.css?v=${ver.css}"><script src="/miejsca/strona.js?v=${ver.js}" defer></script>${(ld || []).map(x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("")}</head><body class="${md || "s"}${p ? " p" : ""}">${THEME_SNIP}<main>${p ? "" : `<header class="top"><a class="brand" href="/miejsca/">Mountained</a><a class="open" href="/">Otwórz aplikację</a></header>`}`;
  const foot = `<footer>Mapa © współtwórcy OpenStreetMap, OpenFreeMap, OpenMapTiles, teren: Mapzen, AWS. Opisy Mountained, mogą zawierać błędy: przed wyjściem sprawdź warunki i mapę turystyczną. <a href="/prawne/#zrodla">Źródła danych</a> · <a href="/prawne/#regulamin">Regulamin</a></footer></main></body></html>`;
  const bcHtml = L => `<nav class="bc">${L.map((x, i) => (i ? "<span>" : "") + (x[1] ? `<a href="${x[1]}">${esc(x[0])}</a>` : esc(x[0])) + (i ? "</span>" : "")).join(" ")}</nav>`;
  const bcLd = L => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: L.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x[0], item: HOST + (x[1] || "") })) });
  const mapBox = (m, legend) =>
    `<div id="map" data-m="${esc(JSON.stringify(m))}"><div id="mapc"></div><div class="mph">Mapa się wczytuje…</div><div id="mapcard"></div></div>${legend ? `<div class="maplegend">${legend}</div>` : ""}<script src="/miejsca/mapa.js?v=${ver.map}" defer></script><script src="/miejsca/gora.js?v=${ver.gora}" defer></script>`;
  const trRow = h =>
    `<a class="tr" href="${U(h.slug)}"><span class="no ${dk(h.d)}${h.ll && h.no ? " ll" : ""}">${h.no || "↔"}</span><b>${esc(h.n)}</b><em>${esc(h.t || "")}</em><span class="sk"><span class="tag ${dk(h.d)}">${esc(h.d || "")}</span></span>${h.sk ? `<span class="sk">Schronisko: ${esc(h.sk.replace(/^Schronisko\s*/i, ""))}</span>` : ""}${h.o ? `<p>${esc(h.o)}</p>` : ""}</a>`;

  if (existsSync("miejsca")) rmSync("miejsca", { recursive: true });
  mkdirSync("miejsca/narty", { recursive: true });
  mkdirSync("miejsca/szlaki");
  [["css", "strona.css"], ["js", "strona.js"], ["map", "mapa.js"], ["gora", "gora.js"]].forEach(([k, f]) => {
    const body = readFileSync("src/miejsca/" + f, "utf8");
    writeFileSync("miejsca/" + f, body);
    ver[k] = createHash("sha256").update(body).digest("hex").slice(0, 8);
  });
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
      T = trails(p),
      LK = (p.T || []).filter(isLink);
    const where = `${cname(p.c0)}${p.r ? ", " + p.r : ""}`;
    const desc =
      p.ds ||
      (W
        ? `${p.n}: ośrodek narciarski (${where}), ${Math.round(p.k)} km tras zjazdowych.`
        : `${p.n} (${where}): ${T.length ? szl(T.length) : "trasa"} z trudnością i czasem przejścia.`);
    const BC = [["Miejsca", "/miejsca/"], [cname(p.c0), `/miejsca/#${p.c0}`], [p.n, ""]];
    const near = P.filter(q => q !== p && q.kind === p.kind).map(q => [dist(p, q), q]).sort((a, b) => a[0] - b[0]).slice(0, 8);
    const nearHtml = `<h2>${W ? "Ośrodki w pobliżu" : "W pobliżu"}</h2><ul class="near">${near.map(([km, q]) => `<li><a href="${U(q.slug)}">${esc(q.n)} <small>· ${Math.round(km)} km</small></a></li>`).join("")}</ul>`;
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
      const km = String(Math.round(p.k * 10) / 10).replace(".", ","),
        P0 = pistes(p),
        nr = Object.keys(P0.names).length;
      out(
        p.slug,
        head(`${p.n} – ośrodek narciarski, ${Math.round(p.k)} km tras | Mountained`, desc, url, [ld, bcLd(BC)], "w", p) +
          hero(p, p.n, `${esc(where)}, ${km} km tras`) +
          mapBox({ h: [p.x, p.y], hn: p.n, p: [], z: 12, ...(P0.box ? { b: P0.box } : {}), ...(P0.cells.length ? { c: P0.cells } : {}) }) +
          (P0.long.length
            ? `<section id="runs"${nr && sb ? ` data-p="${esc(p.id.slice(0, 8))}" data-u="${esc(sb.url)}" data-k="${esc(sb.key)}"` : ""} data-r="${esc(JSON.stringify(P0.names))}"><h2>Najdłuższe trasy</h2><div class="top3">${P0.long.map(([, n, c]) => `<div><i class="bar c${c}"></i><b>${esc(n)} <span>${["zielona", "niebieska", "czerwona", "czarna"][c]}</span></b></div>`).join("")}</div></section>`
            : "") +
          `<article class="card"><p class="lede">${esc(desc)}</p>${(p.g || []).length ? `<div class="chips">${p.g.map(g => `<span>${esc(g)}</span>`).join("")}</div>` : ""}` +
          (p.w ? `<a class="site" href="${esc(p.w)}" rel="nofollow noopener" target="_blank">Oficjalna strona ośrodka ↗</a>` : "") + `</article>` +
          nearHtml +
          bcHtml(BC) +
          foot
      );
      return;
    }
    /* hub */
    const cnt = DIFF.map(d => [d, T.filter(h => h.d === d).length]).filter(x => x[1]);
    const huts = [...new Set(T.filter(h => h.sk).map(h => h.sk))];
    const mp = T.map(h => ({ i: h.no, n: h.n, l: h.ll || null, u: U(h.slug), c: dk(h.d), d: h.d || "", t: h.t || "" }));
    /* na początek: po jednym z każdej trudności, najpierw klasyki, w kolejności z bazy */
    const PT = [...T].sort((a, b) => (b.s === "Klasyki") - (a.s === "Klasyki") || a.i - b.i),
      st = DIFF.map(d => PT.find(h => h.d === d)).filter(Boolean);
    PT.forEach(h => st.length < 3 && !st.includes(h) && st.push(h));
    const chips = [
      ...cnt.map(([d, n]) => `<span class="d ${dk(d)}"></span> ${d} ${n}`),
      ...(huts.length ? [`${huts.length} ${plur(huts.length, "schronisko", "schroniska", "schronisk")}`] : [])
    ];
    const groups = DIFF.concat([""]).map(d => [d, T.filter(h => (d ? h.d === d : !DIFF.includes(h.d)))]).filter(x => x[1].length);
    ld.containsPlace = T.slice(0, 40).map(h => ({ "@type": "TouristAttraction", name: h.n, url: HOST + U(h.slug) }));
    out(
      p.slug,
      head(`${p.n} – ${T.length ? szl(T.length) : "trasa"}: trudność, czas, mapa | Mountained`, desc, url, [ld, bcLd(BC)], "s", p) +
        hero(p, p.n, esc(where) + (T.length ? ", " + szl(T.length) : "")) +
        mapBox({ h: [p.x, p.y], hn: p.n, p: mp, z: 10 }) +
        (T.length > 4 ? `<h2>Od czego zacząć</h2><div class="top3">${st.map(h => `<a href="${U(h.slug)}"><b>${esc(h.n)}<small><i class="d ${dk(h.d)}"></i>${esc([h.d, h.t].filter(Boolean).join(", "))}</small></b></a>`).join("")}</div>` : "") +
        `<article class="card"><p class="lede">${esc(desc)}</p>${chips.length ? `<div class="chips">${chips.map(c => `<span>${c}</span>`).join("")}</div>` : ""}</article>` +
        (groups.length > 1 ? `<div class="flt"><button type="button" class="on" data-f="">Wszystkie ${T.length}</button>${groups.map(([d, L]) => `<button type="button" data-f="${dk(d)}"><span class="d ${dk(d)}"></span>${d ? d.replace(/a$/, "e").replace(/^./, c => c.toUpperCase()) : "Pozostałe"} ${L.length}</button>`).join("")}</div>` : "") +
        groups
          .map(([d, L]) => `<section data-grp="${dk(d)}"><h2><span class="d ${dk(d)}"></span>${d ? "Szlaki " + d.replace(/a$/, "e") : "Pozostałe szlaki"} <small>${L.length}</small></h2><div class="list">${L.map(trRow).join("")}</div></section>`)
          .join("") +
        (LK.length ? `<section data-grp="r"><h2>Trasy między punktami <small>${LK.length}</small></h2><div class="list">${LK.map(trRow).join("")}</div></section>` : "") +
        nearHtml +
        bcHtml(BC) +
        foot
    );
    /* pojedyncze szlaki; połączenia mają własne strony, ale nie wchodzą do liczb */
    nT += T.length;
    [...T, ...LK].forEach(h => {
      const tu = HOST + U(h.slug),
        BC2 = [["Miejsca", "/miejsca/"], [cname(p.c0), `/miejsca/#${p.c0}`], [p.n, U(p.slug)], [h.n, ""]];
      const td = h.o || `${h.n}: szlak w miejscu ${p.n} (${where}).`;
      const tit = `${h.n} – szlak${h.d ? ", " + h.d : ""}${h.t ? ", " + h.t : ""} | ${p.n} | Mountained`;
      const oth = T.filter(x => x !== h).sort((a, b) => (a.d === h.d ? 0 : 1) - (b.d === h.d ? 0 : 1) || a.no - b.no).slice(0, 8),
        nOth = T.filter(x => x !== h).length;
      const hgt = (h.n.match(/\((\d{3,4})\s*m\)/) || [])[1],
        CATN = { j: "Jezioro", w: "Wodospad", k: "Kanion / formacja skalna", p: "Park narodowy" },
        nm = p.n.replace(/\s*\([^)]*\)/g, "").trim(),
        q = encodeURIComponent(h.n.replace(/\s*\([^)]*\)/g, "") + " " + nm),
        dest = h.ll || [p.x, p.y],
        same = isLink(h) ? LK : T,
        k0 = same.indexOf(h),
        prev = same[k0 - 1],
        next = same[k0 + 1];
      const TRh = TR[p.id + "|" + h.n];
      const facts = [
        ["Trudność", h.d ? `<span class="tag ${dk(h.d)}">${esc(h.d)}</span>` : "brak danych"],
        ["Czas", h.t ? esc(h.t) : "wkrótce"],
        ...(TRh ? [["Długość", String(TRh.km).replace(".", ",") + " km"], ["Podejście", "↑ " + TRh.up + " m"]] : hgt ? [["Wysokość", hgt + " m n.p.m."]] : []),
        ...(h.sk ? [["Schronisko", esc(h.sk.replace(/^Schronisko\s*/i, ""))]] : []),
        ...(CATN[h.ct] ? [["Rodzaj", CATN[h.ct]]] : []),
        ["Region", esc(where)]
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
        head(tit, td, tu, [ld2, bcLd(BC2)], "s", p, h) +
          hero(p, h.n, `<a href="${U(p.slug)}">${esc(p.n)}</a>${esc([h.d, h.t].filter(Boolean).map(x => ", " + x).join(""))}`, h) +
          (isLink(h) ? "" : mapBox(
            h.ll ? { h: [p.x, p.y], hn: p.n, p: [{ i: h.no, n: h.n, l: h.ll, on: 1, c: dk(h.d), d: h.d || "", t: h.t || "" }], f: h.ll } : { h: [p.x, p.y], hn: p.n, p: [], z: 11 },
            h.ll ? "" : `Na mapie: ${esc(p.n)}`
          )) +
          `<div class="facts">${facts.map(f => `<div class="fact"><small>${f[0]}</small><b>${f[1]}</b></div>`).join("")}</div>${h.o ? `<article class="card"><p class="lede">${esc(h.o)}</p></article>` : ""}` +
          `<div class="acts"><a class="btn2" href="https://www.google.com/maps/dir/?api=1&amp;destination=${dest[1]},${dest[0]}" target="_blank" rel="noopener nofollow">Dojazd ↗</a><a class="btn2" href="https://www.google.com/search?q=${q}%20szlak" target="_blank" rel="noopener nofollow">Więcej w Google ↗</a></div>` +
          (prev || next
            ? `<nav class="pn">${prev ? `<a href="${U(prev.slug)}"><small>← poprzedni</small>${esc(prev.n)}</a>` : ""}${next ? `<a class="nx" href="${U(next.slug)}"><small>następny →</small>${esc(next.n)}</a>` : ""}</nav>`
            : "") +
          `${oth.length ? `<h2>${isLink(h) ? "Szlaki" : "Inne szlaki"}: ${esc(p.n)} <small>${nOth}</small></h2><div class="list">${oth.map(trRow).join("")}</div>` : ""}${nOth > oth.length ? `<p><a href="${U(p.slug)}">Wszystkie szlaki (${T.length}) →</a></p>` : ""}` +
          bcHtml(BC2) +
          foot
      );
    });
  });

  /* stare adresy nie mogą przestać działać (Google, udostępnione linki): tools/adresy.json pamięta każdy opublikowany adres i do czego należał; po zmianie nazwy lub usunięciu zostaje przekierowanie */
  const REG = "tools/adresy.json",
    old = existsSync(REG) ? JSON.parse(readFileSync(REG, "utf8")) : {},
    now = {},
    at = {};
  P.forEach(p => {
    const key = p.kind + ":" + p.id;
    now[p.slug] = key;
    at[key] = p.slug;
    (p.T || []).forEach(h => {
      now[h.slug] = key + "|" + h.i;
      at[key + "|" + h.i] = h.slug;
    });
  });
  Object.entries(old).forEach(([slug, key]) => {
    if (now[slug]) return;
    const to = U(at[key] || at[key.split("|")[0]] || "").replace(/\/\/$/, "/");
    mkdirSync("miejsca/" + slug, { recursive: true });
    writeFileSync(
      `miejsca/${slug}/index.html`,
      `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>Przeniesione | Mountained</title><link rel="canonical" href="${HOST + to}"><meta http-equiv="refresh" content="0; url=${to}"></head><body><a href="${to}">Strona została przeniesiona</a></body></html>`
    );
  });
  const reg = { ...old, ...now };
  writeFileSync(REG, "{\n" + Object.keys(reg).sort().map(k => JSON.stringify(k) + ":" + JSON.stringify(reg[k])).join(",\n") + "\n}\n");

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
          const L = k => byC[c][k].sort((a, b) => a.n.localeCompare(b.n, "pl")).map(p => `<li><a href="${U(p.slug)}">${esc(p.n)}</a>${p.kind === "s" && trails(p).length ? ` <small style="color:var(--mute)">${trails(p).length}</small>` : ""}</li>`).join("");
          return `<h2 id="${c}" style="font-size:22px">${flag(c)} ${esc(cname(c))}</h2>${byC[c].s.length ? `<p class="sub" style="margin:0 0 4px">Szlaki</p><ul class="cols">${L("s")}</ul>` : ""}${byC[c].w.length ? `<p class="sub" style="margin:10px 0 4px">Ośrodki narciarskie</p><ul class="cols">${L("w")}</ul>` : ""}`;
        })
        .join("") +
      foot
  );
  writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
  writeFileSync("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${HOST}/sitemap.xml\n`);
  writeFileSync("tools/podglady.json", "{\n" + Object.keys(PGL).sort().map(k => JSON.stringify(k) + ":" + JSON.stringify(PGL[k])).join(",\n") + "\n}\n");
  writeFileSync("tools/podglady3d.json", "{\n" + Object.keys(G3L).sort().map(k => JSON.stringify(k) + ":" + JSON.stringify(G3L[k])).join(",\n") + "\n}\n");
  return `${P.length} miejsc, ${nT} szlaków${Object.keys(PGL).some(k => PG[k] !== PGL[k]) ? " (brakuje obrazów linków: python3 tools/podglady.py)" : ""}`;
}
