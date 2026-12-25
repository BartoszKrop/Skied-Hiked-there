/* === widok ośrodka „Skipass” (testowy, zima): karnet u góry, zakładki Ośrodek (z opiniami) i Dziennik.
   Nic nie renderuje od nowa: po renderSheet0 przenosi gotowe elementy karty, więc ich obsługa działa jak w widoku klasycznym. */
const skipassOn = () => {
  try {
    return localStorage.getItem("skibeen.sheetview") === "skipass";
  } catch (e) {
    return false;
  }
};
let SPID = null,
  SPTAB = null, // wybór użytkownika dla otwartej karty (null = domyślnie)
  SPREC = false;
/* dziennik otwiera się pierwszy tylko, gdy są konkretne dni (z importu albo wpisane przy wizycie) */
const spHasDays = v => !!v && v.s === "v" && v.stays.some(s => (s.dl && s.dl.length) || +s.d > 0);
function skiPass(r, v) {
  const sh = $("sheet"),
    on = MODE === "w" && !RO && skipassOn();
  sh.classList.toggle("sp", on);
  const summer = MODE === "s" && !RO && !sh.classList.contains("trv");
  sh.classList.toggle("cl", summer || (!on && MODE === "w" && !RO));
  sh.classList.toggle("sm", summer);
  sh.classList.toggle("pl", !on && !RO);
  if (!on) {
    if (sh.classList.contains("pl") && !sh.classList.contains("trv")) placeCard(r, v);
    return;
  }
  if (SPID !== r.id) {
    SPID = r.id;
    SPTAB = null;
    SPREC = false;
  }
  const q = s => sh.querySelector(s),
    el = (cls, html) => {
      const d = document.createElement("div");
      d.className = cls;
      if (html) d.innerHTML = html;
      return d;
    },
    hero = q(".hero"),
    stays = v && v.s === "v" ? v.stays : [],
    sum = k => Math.round(stays.reduce((a, s) => a + (+s[k] || 0), 0) * 10) / 10,
    max = L => L.reduce((a, x) => Math.max(a, +x || 0), 0),
    stat = ([n, l]) => `<div><b>${hiF(n)}</b><span>${l}</span></div>`,
    mine = [
      [sum("d"), "dni na nartach"],
      [sum("km"), "przejechanych km"],
      [stays.length, "wizyty"]
    ].filter(x => x[0] > 0),
    base = [
      [Math.round(r.k * 10) / 10, "km tras"],
      [r.e || 0, "najwyższy punkt (m)"]
    ].filter(x => x[0] > 0),
    rec = [
      [max(stays.flatMap(s => (s.dl || []).map(x => x.km))), "km w jeden dzień"],
      [max(stays.map(s => s.km)), "km w jeden wyjazd"],
      [max(stays.map(s => s.vm)), "km/h max"]
    ].filter(x => x[0] > 0);
  /* karnet */
  const top = el("sptop");
  top.append(q(".hbtns"));
  const card = el(
    "spcard" + (SPREC && rec.length ? " rec" : ""),
    `<div class="sphd"><span>Twój skipass</span>${rec.length ? '<button type="button" class="sprecb"><i class="sp1">Rekordy</i><i class="sp2">Wróć</i></button>' : ""}</div><div class="spbd"><div class="spname"></div><div class="spst sp1">${(mine.length ? mine : base).map(stat).join("")}</div><div class="spst sp2">${rec.map(stat).join("")}</div></div>`
  );
  const name = card.querySelector(".spname");
  name.append(hero.querySelector("h2"), hero.querySelector(".meta"));
  name.querySelector(".meta").prepend(flag(r.c.split(",")[0]) + " ");
  const stars = q("#sstars"),
    fld = stars && stars.closest(".fld");
  if (v) {
    const foot = el("spft");
    if (fld) foot.append(fld);
    foot.append(el("spstamp" + (v.s === "v" ? "" : " plan"), v.s === "v" ? "Byłem" : "W planach"));
    card.append(el("spcut"), foot);
  }
  hero.before(top, card);
  const desc = hero.nextElementSibling;
  hero.remove();
  /* zakładki */
  const tabs = el("sptabs", '<button type="button" data-t="o">Ośrodek</button><button type="button" data-t="d">Dziennik</button>'),
    paneO = el("sppane"),
    paneD = el("sppane"),
    close = $("sclose").parentNode;
  if (desc && !desc.classList.contains("tiles")) paneO.append(desc);
  const act = q("#sstat") || q(".two");
  let n = card.nextElementSibling;
  while (n && n !== close) {
    const next = n.nextElementSibling;
    if (n !== act && n !== paneO.firstChild) {
      const stayList = n.querySelector("#saddstay");
      (stayList ? paneD : paneO).append(n);
    }
    n = next;
  }
  close.before(tabs, paneO, paneD);
  if (!paneD.firstChild) paneD.append(el("small spempty", "Dziennik pojawi się, gdy oznaczysz ośrodek jako „Byłem”."));
  /* bez wizyt karnet pokazuje km i wysokość, więc kafelki pod spodem ich nie powtarzają */
  const tiles = paneO.querySelector(".tiles");
  if (tiles && !mine.length) {
    tiles.querySelectorAll(":scope>.tile").forEach(t => t.querySelector(".tu") && t.remove());
    if (!tiles.children.length) tiles.remove();
  }
  /* słupki: kilometry dzień po dniu pod wizytą z importu */
  paneD.querySelectorAll(".stay.ro").forEach(row => {
    const s = stays[+row.dataset.i],
      L = (s && s.dl) || [],
      top = max(L.map(x => x.km));
    if (L.length < 2 || !top) return;
    const det = row.nextElementSibling;
    if (det && det.classList.contains("hidet")) det.remove();
    row.querySelector(".sti").append(el("sts", stSummary(s)));
    row.after(
      el(
        "spbars",
        L.map(
          x =>
            `<div class="${x.km === top ? "best" : ""}"><b>${hiF(x.km, 0)}</b><i style="height:${Math.max(4, Math.round((x.km / top) * 56))}px"></i><span>${hiDm(x.t)}</span></div>`
        ).join("")
      )
    );
  });
  const show = t => {
    paneO.hidden = t !== "o";
    paneD.hidden = t !== "d";
    tabs.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
  };
  show(SPTAB || (spHasDays(v) ? "d" : "o"));
  tabs.onclick = e => {
    const b = e.target.closest("button");
    if (b) show((SPTAB = b.dataset.t));
  };
  const rb = card.querySelector(".sprecb");
  if (rb) rb.onclick = () => (SPREC = card.classList.toggle("rec"));
}
function fitName(h) {
  const size = px => h.style.setProperty("font-size", px, h.closest(".phn") ? "important" : ""); // .phn h2 ma rozmiar z !important
  const fit = () => {
    if (!h.clientWidth) return;
    h.style.whiteSpace = "nowrap";
    size("38px");
    let px = Math.floor((38 * h.clientWidth) / Math.max(h.scrollWidth, h.clientWidth));
    if (px < 30) {
      h.style.whiteSpace = "normal";
      px = 22;
    } else px = px < 38 ? 30 : 38;
    size(px + "px");
  };
  fit();
  requestAnimationFrame(fit);
  document.fonts.ready.then(fit);
}
/* kadr huba; gdy cele są rozrzucone po kraju (ponad 80 km), tylko te do 25 km od samego miejsca */
function m3Core(r, L) {
  const c = miniCore(L),
    X = c.map(p => p[0]),
    Y = c.map(p => p[1]),
    near = L.filter(p => pinKm(p, [r.x, r.y]) <= 25);
  return c.length && near.length && pinKm([Math.min(...X), Math.min(...Y)], [Math.max(...X), Math.max(...Y)]) > 80 ? near : c;
}
function miniCore(L) {
  if (L.length < 3) return L;
  const mid = k => L.map(p => p[k]).sort((a, b) => a - b)[Math.floor(L.length / 2)],
    c = [mid(0), mid(1)],
    d = L.map(p => pinKm(p, c)),
    lim = Math.max(3, 2.2 * d.slice().sort((a, b) => a - b)[Math.floor((L.length - 1) * 0.6)]),
    core = L.filter((p, i) => d[i] <= lim);
  return core.length ? core : L;
}
