// Publiczne strony miejsc dla wyszukiwarek: miejsca/<slug>/index.html, miejsca/index.html, sitemap.xml, robots.txt.
// Wołane z build.mjs. Treść tylko z danych (ds, o szlaków); link „Otwórz w aplikacji” → /?p=<id>.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";

export function buildSeo() {
  const S = readFileSync("src/js/data.js", "utf8");
  const D = JSON.parse(S.slice(S.indexOf("{"), S.lastIndexOf("}") + 1));
  const HOST = "https://" + (existsSync("CNAME") ? readFileSync("CNAME", "utf8").trim() : "mountained.pl");
  const CN = new Intl.DisplayNames(["pl"], { type: "region" });
  const cname = c => { try { return CN.of(c); } catch (e) { return c; } };
  const flag = c => String.fromCodePoint(...[...c.toUpperCase()].map(x => 127397 + x.charCodeAt(0)));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  const slugify = s =>
    s.toLowerCase().replace(/ł/g, "l").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ß/g, "ss")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "miejsce";

  const P = [];
  D.resorts.forEach(r => P.push({ ...r, w: r.w, kind: "w", c0: r.c.split(",")[0] }));
  D.hubs.filter(h => !h.fo && h.id !== "h-scranton").forEach(h => P.push({ ...h, kind: "s", c0: h.c.split(",")[0] }));
  /* stałe adresy: szlaki z id huba (h-zakopane → szlaki/zakopane), ośrodki z nazwy; osobne katalogi, więc bez kolizji narty/szlaki */
  const used = new Set();
  P.forEach(p => {
    const dir = p.kind === "w" ? "narty" : "szlaki";
    let s = p.kind === "s" ? slugify(p.id.replace(/^h-/, "")) : /^r-/.test(p.id) ? slugify(p.id.slice(2)) : slugify(p.n);
    if (used.has(dir + s)) s += "-" + slugify(p.c0);
    let k = 2, b = s;
    while (used.has(dir + s)) s = b + "-" + k++;
    used.add(dir + s);
    p.slug = dir + "/" + s;
  });

  const dist = (a, b) => Math.hypot((a.y - b.y) * 111, (a.x - b.x) * 111 * Math.cos((a.y * Math.PI) / 180));
  const DIFF = ["łatwa", "średnia", "trudna"];
  const head = (title, desc, url, extra) => `<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${HOST}/og.png?v=2"><meta property="og:type" content="website">
<link rel="icon" href="/icon.svg?v=5" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=5">
<style>
@font-face{font-family:"BS";font-weight:900;font-display:swap;src:url(/start/fonts/big-shoulders-display-latin-ext-900-normal.woff2) format("woff2")}
:root{--bg:#e3eefb;--ink:#0f2a4a;--mute:#4d6a8f;--line:rgba(15,42,74,.16);--paper:#fff;--acc:#1e78e6}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:760px;margin:0 auto;padding:18px 16px 48px}a{color:var(--acc)}
.top{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px}.top a{text-decoration:none;font-weight:600}
h1{font:900 clamp(34px,8vw,52px)/1 "BS",system-ui,sans-serif;text-transform:uppercase;margin:22px 0 6px;letter-spacing:.01em}
h2{font-size:18px;margin:26px 0 8px}.sub{color:var(--mute);margin:0 0 14px}
.facts{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.facts span{background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:14px}
.cta{display:inline-block;background:var(--ink);color:#fff;text-decoration:none;font-weight:600;padding:13px 22px;border-radius:8px;margin:10px 0 4px}
.card{background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:8px 0}.card b{display:block}.card small{color:var(--mute)}.card p{margin:4px 0 0;font-size:15px}
ul.near{padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px}ul.near a{display:block;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:6px 10px;text-decoration:none;font-size:14px}
ul.cols{columns:2;padding-left:18px}@media(max-width:520px){ul.cols{columns:1}}
footer{margin-top:36px;color:var(--mute);font-size:13px}
</style><script>try{if(!localStorage.getItem("skibeen.src")){var q=new URLSearchParams(location.search),s=q.get("utm_source")||q.get("src")||"";if(!s&&document.referrer){var h=new URL(document.referrer).hostname.replace(/^www\\./,"");if(h!==location.hostname)s=h}localStorage.setItem("skibeen.src",(s||"bezposrednio").toLowerCase().slice(0,40))}}catch(e){}</script>${extra || ""}</head><body><main><div class="top"><a href="/miejsca/">Mountained · miejsca</a><a href="/start/">O aplikacji</a></div>`;
  const foot = `<footer>Dane: opisy Mountained, OpenStreetMap i strony ośrodków. <a href="/prawne/#zrodla">Źródła danych</a> · <a href="/prawne/#regulamin">Regulamin</a></footer></main></body></html>`;

  if (existsSync("miejsca")) rmSync("miejsca", { recursive: true });
  mkdirSync("miejsca/narty", { recursive: true });
  mkdirSync("miejsca/szlaki");
  const urls = [`${HOST}/start/`, `${HOST}/miejsca/`];

  P.forEach(p => {
    const url = `${HOST}/miejsca/${p.slug}/`;
    const W = p.kind === "w";
    const hikes = W ? [] : (p.hikes || []).filter(h => !h.del);
    const desc =
      p.ds ||
      (W
        ? `${p.n}: ośrodek narciarski (${cname(p.c0)}${p.r ? ", " + p.r : ""}), ${Math.round(p.k)} km tras zjazdowych${p.e ? ", najwyżej " + p.e + " m" : ""}.`
        : `${p.n} (${cname(p.c0)}): ${hikes.length} szlaków górskich z opisem trudności i czasu przejścia.`);
    const title = W ? `${p.n} – ośrodek narciarski, ${Math.round(p.k)} km tras | Mountained` : `${p.n} – szlaki górskie (${hikes.length}) | Mountained`;
    const facts = [
      `${flag(p.c0)} ${esc(cname(p.c0))}${p.r ? ", " + esc(p.r) : ""}`,
      ...(W ? [`${Math.round(p.k * 10) / 10} km tras`, ...(p.e ? [`najwyżej ${p.e} m n.p.m.`] : []), ...(p.g || []).map(esc)] : [`${hikes.length} ${hikes.length === 1 ? "szlak" : hikes.length % 10 >= 2 && hikes.length % 10 <= 4 && (hikes.length % 100 < 10 || hikes.length % 100 >= 20) ? "szlaki" : "szlaków"}`])
    ];
    const byD = DIFF.map(d => [d, hikes.filter(h => h.d === d)]).concat([["inne", hikes.filter(h => !DIFF.includes(h.d))]]).filter(x => x[1].length);
    const near = P.filter(q => q !== p && q.kind === p.kind).map(q => [dist(p, q), q]).sort((a, b) => a[0] - b[0]).slice(0, 8);
    const ld = {
      "@context": "https://schema.org",
      "@type": W ? "SkiResort" : "TouristDestination",
      name: p.n,
      description: desc,
      url,
      geo: { "@type": "GeoCoordinates", latitude: p.y, longitude: p.x },
      address: { "@type": "PostalAddress", addressCountry: p.c0, ...(p.r ? { addressRegion: p.r } : {}) }
    };
    const html =
      head(title, desc, url, `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`) +
      `<h1>${esc(p.n)}</h1><p class="sub">${W ? "Ośrodek narciarski" : "Szlaki i góry"}</p><div class="facts">${facts.map(f => `<span>${f}</span>`).join("")}</div>` +
      `<p>${esc(desc)}</p><a class="cta" href="/?p=${encodeURIComponent(p.id)}">${W ? "Zaznacz w Mountained, że tu jeździłeś" : "Zaznacz w Mountained, że tu byłeś"}</a>` +
      (W && p.w ? `<p><a href="${esc(p.w)}" rel="nofollow noopener" target="_blank">Strona ośrodka</a></p>` : "") +
      byD
        .map(
          ([d, L]) =>
            `<h2>${d === "inne" ? "Pozostałe szlaki" : "Szlaki – " + d}</h2>` +
            L.map(h => `<div class="card"><b>${esc(h.n)}</b><small>${esc([h.d, h.t].filter(Boolean).join(" · "))}</small>${h.o ? `<p>${esc(h.o)}</p>` : ""}</div>`).join("")
        )
        .join("") +
      `<h2>${W ? "Ośrodki w pobliżu" : "W pobliżu"}</h2><ul class="near">${near.map(([km, q]) => `<li><a href="/miejsca/${q.slug}/">${flag(q.c0)} ${esc(q.n)} <small>· ${Math.round(km)} km</small></a></li>`).join("")}</ul>` +
      foot;
    mkdirSync("miejsca/" + p.slug);
    writeFileSync(`miejsca/${p.slug}/index.html`, html);
    urls.push(url);
  });

  /* indeks: kraje, osobno narty i szlaki */
  const byC = {};
  P.forEach(p => ((byC[p.c0] = byC[p.c0] || { w: [], s: [] })[p.kind]).push(p));
  const cs = Object.keys(byC).sort((a, b) => (a === "PL" ? -1 : b === "PL" ? 1 : cname(a).localeCompare(cname(b), "pl")));
  const sec = k =>
    cs
      .filter(c => byC[c][k].length)
      .map(
        c =>
          `<h2>${flag(c)} ${esc(cname(c))}</h2><ul class="cols">${byC[c][k]
            .sort((a, b) => a.n.localeCompare(b.n, "pl"))
            .map(p => `<li><a href="/miejsca/${p.slug}/">${esc(p.n)}</a></li>`)
            .join("")}</ul>`
      )
      .join("");
  writeFileSync(
    "miejsca/index.html",
    head("Ośrodki narciarskie i szlaki górskie | Mountained", "Ośrodki narciarskie i górskie szlaki w Polsce i na świecie: opisy, trudność, czas przejścia. Zaznacz, gdzie już byłeś.", `${HOST}/miejsca/`) +
      `<h1>Miejsca</h1><p class="sub">${P.filter(p => p.kind === "w").length} ośrodków narciarskich i ${P.filter(p => p.kind === "s").length} miejsc ze szlakami.</p><a class="cta" href="/">Otwórz mapę</a><h2 style="font-size:24px">Ośrodki narciarskie</h2>${sec("w")}<h2 style="font-size:24px">Szlaki górskie</h2>${sec("s")}` +
      foot
  );
  writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
  writeFileSync("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${HOST}/sitemap.xml\n`);
  return P.length;
}
