/* === Plany → Wyjazdy: okładki wyjazdów (najbliższy duży, dalsze małe, zakończone w wąskich wierszach), najbliższe wyjście === */
const lumHex = hex => {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
// stan terminu: s = "now" | "soon" | "past" | "" ; t = tekst chipa. Data „do” przed „od” (błąd wpisu) jest traktowana jak jednodniowy wyjazd.
function tripWhen(x) {
  if (typeof tripClosed === "function" && tripClosed(x)) return { t: tr("Zakończony"), s: "past" };
  if (!x.from) return { t: "", s: "" };
  const d0 = new Date(x.from + "T00:00:00");
  if (isNaN(d0)) return { t: "", s: "" };
  let d1 = new Date((x.to || x.from) + "T00:00:00");
  if (isNaN(d1) || d1 < d0) d1 = d0;
  const now = new Date(),
    td = new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    n = Math.round((d0 - td) / 864e5);
  if (td > d1) return { t: tr("Zakończony"), s: "past" };
  if (td >= d0) return { t: tr("Trwa teraz"), s: "now" };
  if (n === 1) return { t: tr("Jutro"), s: "soon" };
  return { t: tr("Za {n} dni").replace("{n}", n), s: n <= 7 ? "soon" : "" };
}
/* znaczek w kolorze i z ikoną z „Kolor i ikona na liście”, tylko gdy ktoś je wybrał */
function tripMark(x) {
  const c = TCOV[x.id] || x.cover || {};
  if (c.c == null && !c.k && !c.e) return "";
  const cv = tripCover(x);
  return `<span class="plk${cv.d}" style="background:${cv.bg}">${cv.e}</span>`;
}
/* kind: "" duża okładka, "m" mała, "p" wąski wiersz zakończonego */
function tripTileHtml(x, kind) {
  const w = tripWhen(x),
    n = x.name || tr("Wyjazd"),
    ppl = x.shared ? tripPeople(x) : [],
    mx = kind ? 3 : 5,
    when = !x.from
      ? kind === "p"
        ? ""
        : tr("Bez daty")
      : kind === "p"
        ? new Date(x.from + "T12:00:00").toLocaleDateString(LOC(), { month: "long", year: "numeric" })
        : tripSpan(x);
  if (kind === "p")
    return `<button type="button" class="tpc plt plr" data-id="${esc(x.id)}"><span class="tpca"></span><b>${esc(n)}</b><small>${esc(when)}</small></button>`;
  if (ppl.length > 1) pcAssign(ppl);
  const low = (kind || !w.t ? "" : `<span class="plw">${esc(w.t)}</span>`) + (tripIsNew(x) ? `<span class="pln">${tr("nowe")}</span>` : "") + tripMark(x);
  return `<button type="button" class="tpc plt${kind ? " plm" : ""}" data-id="${esc(x.id)}"><span class="tpca"></span><span class="tpct"><b${n.length > (kind ? 15 : 26) ? ' class="lg"' : ""}>${esc(n)}</b><small>${esc(when)}</small></span>${low ? `<span class="plx">${low}</span>` : ""}${
    ppl.length > 1
      ? `<span class="tpcp">${ppl
          .slice(0, ppl.length > mx ? mx - 1 : mx)
          .map(
            u =>
              `<span class="av" style="background:${pc(u)}">${esc(
                String(u || "?")
                  .slice(0, 1)
                  .toUpperCase()
              )}</span>`
          )
          .join("")}${ppl.length > mx ? `<span class="av">+${ppl.length - mx + 1}</span>` : ""}</span>`
      : ""
  }</button>`;
}
let plAll = false, // wszystkie zakończone wyjazdy zamiast czterech ostatnich
  plY = 0; // przewinięcie listy, do którego wraca się z wyjazdu
/* „Może X?”: miejsce z „Planuję”, które planuje najwięcej obserwowanych i nie ma jeszcze wyjazdu; jedna naraz, „Nie teraz” chowa na 60 dni */
const MZK = "skibeen.moze";
let mzOff = false; // po „Nie teraz” następna propozycja dopiero po ponownym otwarciu apki
function mzHidden() {
  try {
    return JSON.parse(localStorage.getItem(MZK)) || {};
  } catch (e) {
    return {};
  }
}
function mzPick(all) {
  if (RO || mzOff) return null;
  const hid = mzHidden(),
    live = all.filter(t => tripWhen(t).s !== "past"),
    has = r => live.some(t => t.base === r.id || (t.items || []).some(i => i.p === r.id) || norm(t.name || "").includes(norm(r.n)));
  return (
    Object.keys(visits)
      .filter(id => visits[id].s === "p" && byId[id] && !(Date.now() - (hid[id] || 0) < 60 * 864e5))
      .map(id => ({ r: byId[id], u: friendsPlan(id).map(x => x.u) }))
      .filter(x => x.u.length && !has(x.r))
      .sort((a, b) => b.u.length - a.u.length || a.r.n.localeCompare(b.r.n))[0] || null
  );
}
function mzHtml(all) {
  const m = mzPick(all);
  if (!m) return "";
  return `<div class="plmz" data-id="${esc(m.r.id)}" data-u="${esc(m.u.join(","))}"><b>${tr("Może {x}?").replace("{x}", esc(m.r.n))}</b><small>${tr("Planujecie razem")}: ${nickList(m.u)}</small><div><button type="button" class="btn sm pri" id="mzok">${tr("Utwórz wyjazd")}</button><button type="button" class="plnk" id="mzno">${tr("Nie teraz")}</button></div></div>`;
}
function mzBind(box) {
  const e = box.querySelector(".plmz");
  if (!e) return;
  $("mzok").onclick = () => newTrip({ r: byId[e.dataset.id], u: e.dataset.u.split(",") });
  $("mzno").onclick = () => {
    const h = mzHidden();
    h[e.dataset.id] = Date.now();
    try {
      localStorage.setItem(MZK, JSON.stringify(h));
    } catch (x) {}
    mzOff = true;
    e.remove();
  };
}
/* wyjazd, który na komputerze jest wybrany na start: pierwszy z listy */
function plFirst() {
  const all = allTrips().filter(x => (x.mode || "s") === MODE),
    cur = curTrip(),
    rank = x => (cur && cur.id === x.id ? 0 : tripWhen(x).s === "now" ? 1 : x.from ? 2 : 3),
    live = all.filter(x => rank(x) === 0 || tripWhen(x).s !== "past"),
    by = (a, b) => rank(a) - rank(b) || String(a.from || "").localeCompare(String(b.from || ""));
  return ((live.length ? live.sort(by) : all.sort((a, b) => String(b.from || "").localeCompare(String(a.from || ""))))[0] || {}).id || "";
}
function tripListHtml() {
  const all = allTrips().filter(x => (x.mode || "s") === MODE),
    cur = curTrip(),
    rank = x => (cur && cur.id === x.id ? 0 : tripWhen(x).s === "now" ? 1 : x.from ? 2 : 3),
    past = all.filter(x => rank(x) > 0 && tripWhen(x).s === "past").sort((a, b) => String(b.from || "").localeCompare(String(a.from || ""))),
    next = all.filter(x => !past.includes(x)).sort((a, b) => rank(a) - rank(b) || String(a.from || "").localeCompare(String(b.from || ""))),
    rest = next.slice(1),
    show = plAll || past.length < 5 ? past : past.slice(0, 4);
  return `<div class="plv">${next.length ? tripTileHtml(next[0], "") : ""}${mzHtml(all)}<div class="plg">${rest.map(x => tripTileHtml(x, "m")).join("")}${next.length ? `<button type="button" class="pladd${rest.length % 2 ? "" : " w"}" id="tnew">${IC.plus}<span>Nowy wyjazd</span></button>` : ""}</div>${next.length ? "" : pusteHtml()}<div id="plout"></div>${
    past.length
      ? `<h2 class="plh">Zakończone</h2><div class="plrs">${show.map(x => tripTileHtml(x, "p")).join("")}</div>${show.length < past.length ? `<button type="button" class="plnk" id="plall">${tr("Pokaż wszystkie")} (${past.length})</button>` : ""}`
      : ""
  }</div>`;
}
/* rysunki okładek: te same co w otwartym wyjeździe */
function plArt() {
  document.querySelectorAll(".plv .plt").forEach(b => {
    const t = allTrips().find(x => x.id === b.dataset.id);
    if (t) tripArt(t, b);
  });
}
/* najbliższe wyjście, w którym jestem */
function plOut() {
  const el = $("plout");
  if (!el) return;
  const o = OUT.mode === MODE && OUT.list.filter(o => outMine(o) && outPlace(o.place_id)).sort((a, b) => a.day.localeCompare(b.day))[0];
  el.innerHTML = o
    ? `<button type="button" class="plo"><span class="pld">${outDay(o)}</span><span class="plot"><b>${esc(outTitle(o))}</b><small>${tr(o.mine ? "Twoje wyjście" : "Wyjście")}, ${outGoing(o)}</small></span>${IC.chev}</button>`
    : "";
  if (o) el.firstChild.onclick = () => outOpen(o);
}
