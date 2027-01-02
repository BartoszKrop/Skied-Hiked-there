// Buduje stronę z plików w src/ do katalogu głównego (GitHub Pages serwuje main /).
// Wynik: index.html + assets/app.<hash>.js, assets/data.<hash>.js, assets/app.<hash>.css + sw.js.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { transform } from "esbuild";
import { buildSeo } from "./tools/seo.mjs";
import { simplifyCountries } from "./tools/ctry_simplify.mjs";

const rd = p => readFileSync(p, "utf8");
const hash = s => createHash("sha256").update(s).digest("hex").slice(0, 10);

const DSEN = "01-i18n-ds-en.js"; // angielskie opisy miejsc: tylko do pliku desc-en
const jsFiles = readdirSync("src/js").filter(f => /^\d\d[a-z]?-.*\.js$/.test(f) && f !== DSEN).sort();
const appSrc = jsFiles.map(f => rd("src/js/" + f)).join("");
const appVer = (appSrc.match(/const APPV = "(v\d+)"/) || [])[1];
if (!appVer) throw new Error("Brak const APPV w src/js");

// Kod to zwykły (nie-modułowy) skrypt: funkcje są globalne i wołane z atrybutów onclick,
// więc esbuild nie zmienia nazw na najwyższym poziomie, tylko skraca resztę.
const app = (await transform(appSrc, { minify: true, target: "es2020", legalComments: "none", charset: "utf8" })).code;
// Opisy szlaków (pole o, ok. 1/3 bazy) idą do osobnego pliku, doczytywanego w tle zaraz po starcie (11-sheet.js: HDESC).
const DSRC = rd("src/js/data.js"), DOBJ = JSON.parse(DSRC.slice(DSRC.indexOf("{"), DSRC.lastIndexOf("}") + 1)), HD = {};
DOBJ.hubs.forEach(h => {
  if (h.hikes.some(k => k.o)) HD[h.id] = h.hikes.map(k => (k.o === undefined ? null : k.o));
  h.hikes.forEach(k => delete k.o);
});
// JSON.parse z napisu przeglądarka wczytuje wyraźnie szybciej niż wielki obiekt w kodzie
const data = "const DATA=JSON.parse('" + JSON.stringify(DOBJ).replace(/[\\']/g, "\\$&").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029") + "');";
const hdesc = JSON.stringify(HD);
const trasy = existsSync("src/trasy.json") ? rd("src/trasy.json") : "{}"; // trasy szlaków (tools/trasy_import.py), doczytywane dopiero przy otwarciu strony szlaku
const css = (await transform(rd("src/app.css"), { loader: "css", minify: true, target: ["safari14", "chrome90", "firefox90"], charset: "utf8" })).code;

if (existsSync("assets")) rmSync("assets", { recursive: true });
mkdirSync("assets");
const ctry = simplifyCountries(rd("src/countries.json")); // uproszczone przy buildzie (tools/ctry_simplify.mjs)
const out = {};
for (const [name, ext, body] of [["app", "js", app], ["data", "js", data], ["app", "css", css], ["countries", "json", ctry], ["hdesc", "json", hdesc], ["trasy", "json", trasy], ["podobne", "json", JSON.stringify({ ...JSON.parse(rd("src/podobne.json")), ...JSON.parse(rd("src/podobne-narty.json")) })]]) {
  const fn = `assets/${name}.${hash(body)}.${ext}`; writeFileSync(fn, body); out[name + "." + ext] = fn;
}

// Opisy miejsc i szlaków w innych językach: poza SHELL, aplikacja pobiera tylko plik swojego języka.
const desc = {};
for (const L of ["en", "it", "de"]) {
  const D = JSON.parse(rd(`src/desc/${L}.json`));
  if (L === "en") for (const [k, v] of Object.entries(new Function(rd("src/js/" + DSEN) + ";return DS_EN")())) D["#" + k] = v;
  const body = JSON.stringify(D);
  desc[L] = `assets/desc-${L}.${hash(body)}.json`; writeFileSync(desc[L], body);
}

// Wysokości szlaków z Colaba (tools/wysokosci.ipynb): poza SHELL, pobierane przy pierwszym użyciu; bez pliku aplikacja działa normalnie.
let hgt = "";
if (existsSync("src/wysokosci.json")) {
  const body = JSON.stringify(JSON.parse(rd("src/wysokosci.json")));
  hgt = `assets/wysokosci.${hash(body)}.json`; writeFileSync(hgt, body);
}

// Teksty UI w innych językach: osobny plik na język, wczytywany przed aplikacją tylko dla wybranego (Polacy nie pobierają nic).
const i18n = {};
for (const L of ["en", "de", "it"]) {
  const body = "window.I18X=" + JSON.stringify(JSON.parse(rd(`src/i18n/${L}.json`))) + ";";
  i18n[L] = `assets/i18n-${L}.${hash(body)}.js`; writeFileSync(i18n[L], body);
}
const LANGLOAD = `(function(){var L="";try{L=localStorage.getItem("skibeen.lang")||""}catch(e){}if(!L){var n=String((navigator.languages&&navigator.languages[0])||navigator.language||"en").toLowerCase().slice(0,2);L=["pl","de","it"].indexOf(n)>=0?n:"en"}if(["pl","en","de","it"].indexOf(L)<0)L="en";var U=${JSON.stringify(i18n)};if(L!=="pl")document.write('<script src="'+U[L]+'"><\\/script>')})()`;

let html = rd("src/index.html");
html = html.replace("<!--@CSS-->", `<link rel="stylesheet" href="${out["app.css"]}">`);
html = html.replace("<!--@JS-->", `<script>window.CTRY_URL="${out["countries.json"]}",window.HDESC_URL="${out["hdesc.json"]}",window.TRASY_URL="${out["trasy.json"]}",window.PODOB_URL="${out["podobne.json"]}",window.HGT_URL="${hgt}",window.DESC_URL=${JSON.stringify(desc)}</script>\n<script>${LANGLOAD}</script>\n<script src="${out["data.js"]}"></script>\n<script src="${out["app.js"]}"></script>`);
writeFileSync("index.html", html);

const sw = rd("src/sw.js").replace("__VER__", appVer).replace('"__I18N__"', JSON.stringify(i18n)).replace('"__ASSETS__"', Object.values(out).map(f => JSON.stringify(f)).join(", "));
writeFileSync("sw.js", sw);

const kb = f => (readFileSync(f).length / 1024).toFixed(0) + " KB";
console.log(appVer, Object.values(out).map(f => f + " " + kb(f)).join(" · "), "· index.html " + kb("index.html"));
console.log("strony miejsc: " + buildSeo());
