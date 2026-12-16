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
  sh.classList.toggle("cl", !on && MODE === "w" && !RO);
  if (!on) {
    if (MODE === "w" && !RO) classicCard(r);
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
/* klasyczny widok ośrodka (zima): przestawia gotowe elementy, styl w app.css pod #sheet.cl */
function classicCard(r) {
  const sh = $("sheet"),
    q = s => sh.querySelector(s),
    nav = q(".snav"),
    hero = q(".hero"),
    meta = hero.querySelector(".meta"),
    pill = hero.querySelector(".gpill"),
    link = q(".offs");
  if (nav) nav.append(hero.querySelector(".hbtns"));
  meta.prepend(flag(r.c.split(",")[0]) + " ");
  if (pill) meta.append(pill);
  if (link) $("sclose").parentNode.before(link);
  fitName(hero.querySelector("h2"));
  /* wysokość z lewej, kilometry obok kółka trudności */
  const tiles = sh.querySelectorAll(".tiles .tile");
  if (tiles.length === 2) tiles[1].after(tiles[0]);
  /* wizyty w jednej ramce */
  const first = q(".stay.ro");
  if (first) {
    const box = document.createElement("div");
    box.className = "clst";
    first.before(box);
    while (box.nextElementSibling && box.nextElementSibling.matches(".stay.ro,.hidet")) box.append(box.nextElementSibling);
  }
  const stars = q("#sstars");
  if (stars) stars.closest(".fld").classList.add("clrate");
}
/* nazwa zajmuje zawsze podobne miejsce: jedna linia (do 44px), bardzo długa — dwie mniejsze */
function fitName(h) {
  const fit = () => {
    if (!h.clientWidth) return;
    h.style.whiteSpace = "nowrap";
    h.style.fontSize = "44px";
    let px = Math.floor((44 * h.clientWidth) / Math.max(h.scrollWidth, h.clientWidth));
    if (px < 28) {
      h.style.whiteSpace = "normal";
      px = 24;
    }
    h.style.fontSize = px + "px";
  };
  fit();
  requestAnimationFrame(fit);
  document.fonts.ready.then(fit);
}
