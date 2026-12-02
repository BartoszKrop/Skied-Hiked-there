/* === kafelki listy wyjazdów: tekst biały/ciemny zależnie od jasności koloru, chipy (odliczanie, liczba miejsc, osoby), grupy Nadchodzące/Bez daty/Minione === */
const lumHex = hex => { const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
// stan terminu: s = "now" | "soon" | "past" | "" ; t = tekst chipa. Data „do” przed „od” (błąd wpisu) jest traktowana jak jednodniowy wyjazd.
function tripWhen(x) {
  if (!x.from) return {t: "", s: ""};
  const d0 = new Date(x.from + "T00:00:00"); if (isNaN(d0)) return {t: "", s: ""};
  let d1 = new Date((x.to || x.from) + "T00:00:00"); if (isNaN(d1) || d1 < d0) d1 = d0;
  const now = new Date(), td = new Date(now.getFullYear(), now.getMonth(), now.getDate()), n = Math.round((d0 - td) / 864e5);
  if (td > d1) return {t: tr("Zakończony"), s: "past"};
  if (td >= d0) return {t: tr("Trwa teraz"), s: "now"};
  if (n === 1) return {t: tr("Jutro"), s: "soon"};
  const dw = typeof LANG !== "undefined" && LANG === "en" ? (n === 1 ? "day" : "days") : typeof LANG !== "undefined" && LANG === "de" ? (n === 1 ? "Tag" : "Tagen") : plur(n, "dzień", "dni", "dni");
  return {t: `${tr("Za")} ${n} ${dw}`, s: n <= 7 ? "soon" : ""};
}
function tripTileHtml(x, past) {
  const cv = tripCover(x), its = x.items || [], n = its.length, hh = its.reduce((s, i) => s + hrs(tripHike(i).h && tripHike(i).h.t), 0), w = tripWhen(x), ppl = x.shared ? 1 + (x.members || []).length : 0, rng = tripRange(x);
  const places = [...new Set([x.mode === "w" && x.base && byIdW[x.base] ? byIdW[x.base].n : null, ...its.map(i => tripHike(i).r && tripHike(i).r.n)].filter(Boolean))].slice(0, 3).join(", ");
  const dark = 1.05 / (Math.max(lumHex(cv.g0), lumHex(cv.g1)) + .05) < 2.3;   // ciemny tekst tylko na jasnych kolorach (kontrast z bielą < 2,3:1); nasycone błękity/fiolety zostają z białym na najjaśniejszym kolorze kafelka
  const by = x.shared && x.owner !== store.uid ? `<span class="tlchip">${tr("od")} ${esc(pn(x.owner_name))}</span>` : "";
  const chips = (w.t ? `<span class="tlchip ${w.s}">${esc(w.t)}</span>` : "") + (n ? `<span class="tlchip">${n} ${unitT(x, n)}${hh ? " · " + fmtH(hh) : ""}</span>` : `<span class="tlchip dim">${tr("Pusty plan")}</span>`) + (ppl ? `<span class="tlchip">👥 ${ppl}</span>` : "") + by;
  return `<div class="card tripc tcl${dark ? " tdk" : ""}${past ? " past" : ""}" role="button" tabindex="0" data-id="${esc(x.id)}" aria-label="${esc(x.name || "Wyjazd")}" style="background:${cv.bg}!important"><div class="tcv">${cv.e}</div><div class="tlbody"><h3><span class="tlname">${esc(x.name || "Wyjazd")}</span>${tripIsNew(x) ? `<span class="tlnew">${tr("nowe")}</span>` : ""}</h3><div class="tlsub">${rng ? esc(rng) : `<span class="tlnd">${tr("Bez daty")}</span>`}</div><div class="tlplaces">${places ? esc(places) : "&nbsp;"}</div><div class="tlmeta">${chips}</div></div></div>`;
}
function tripListHtml() {
  const all = allTrips().filter(x => (x.mode || "s") === MODE);
  if (!all.length) return `<div class="empty">Nie masz jeszcze żadnego wyjazdu.</div>`;
  const g = {now: [], up: [], nd: [], past: []}; all.forEach(x => { const s = tripWhen(x).s; (s === "past" ? g.past : s === "now" ? g.now : x.from ? g.up : g.nd).push(x); });
  g.now.sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
  g.up.sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0); g.past.sort((a, b) => a.from < b.from ? 1 : a.from > b.from ? -1 : 0);
  const parts = [["now", "Obecne"], ["up", "Zbliżające się"], ["nd", "Bez daty"], ["past", "Minione"]].filter(p => g[p[0]].length);
  return parts.map(([k, l]) => (parts.length > 1 ? `<div class="tlgh">${tr(l)}<span>${g[k].length}</span></div>` : "") + g[k].map(x => tripTileHtml(x, k === "past")).join("")).join("");
}
