/* ---------- zakładki i tryb ---------- */
{
  const hd0 = document.querySelector("header"),
    still = matchMedia("(prefers-reduced-motion: reduce)");
  /* zwijanie nagłówka: wysokość płynnie się zmienia, a treść poniżej przesuwa się razem z nią */
  const setC = on => {
    const h0 = hd0.offsetHeight;
    document.body.classList.add("hm");
    document.body.classList.toggle("hcomp", on);
    const h1 = hd0.offsetHeight;
    document.body.classList.remove("hm");
    if (still.matches || h0 === h1) return;
    const hs = hd0.querySelector(".hstats");
    hd0.style.transition = "none";
    hd0.style.height = h0 + "px";
    void hd0.offsetHeight;
    hd0.style.transition = "height .26s cubic-bezier(.2,.8,.3,1)";
    hd0.style.height = h1 + "px";
    if (hs) {
      hs.classList.remove("hfade");
      void hs.offsetWidth;
      hs.classList.add("hfade");
    }
    clearTimeout(hd0._t);
    hd0._t = setTimeout(() => {
      hd0.style.height = "";
      hd0.style.transition = "";
      if (hs) hs.classList.remove("hfade");
    }, 300);
  };
  const hc = () => {
    if (document.body.classList.contains("hcomp")) document.body.classList.remove("hcomp");
  };
  /* lista i tier lista (telefon): w dół liczby się chowają, w górę wracają. Tylko gdy pod spodem jest zapas treści (inaczej zmiana wysokości
     sama przesuwałaby listę i migała) i nie w trakcie samej zmiany */
  const roll = v => {
    let y0 = 0,
      dir = 0,
      lock = 0;
    v.addEventListener(
      "scroll",
      () => {
        const y = v.scrollTop,
          d = y - y0,
          on = document.body.classList.contains("hcomp");
        y0 = y;
        if (!v.classList.contains("on") || document.body.classList.contains("wide") || performance.now() < lock) return;
        dir = Math.sign(d) === Math.sign(dir) ? dir + d : d;
        const go = !on && y > 70 && dir > 24 && v.scrollHeight - v.clientHeight - y > 160 ? true : on && (y < 8 || dir < -36) ? false : null;
        if (go === null) return;
        lock = performance.now() + 340;
        dir = 0;
        setC(go);
      },
      { passive: true }
    );
  };
  ["v-lista", "v-tier"].forEach(id => roll($(id)));
  /* mapa na telefonie: po przesunięciu palcem liczby się chowają (więcej mapy), wracają po stuknięciu w nagłówek */
  {
    let p = null;
    const w = $("mapwrap"),
      at = e => [e.touches[0].clientX, e.touches[0].clientY];
    w.addEventListener("touchstart", e => (p = e.target.closest("button, a, .legend") ? null : at(e)), { passive: true });
    w.addEventListener(
      "touchmove",
      e => {
        if (p && p !== true && Math.hypot(at(e)[0] - p[0], at(e)[1] - p[1]) > 40) p = true;
      },
      { passive: true }
    );
    w.addEventListener("touchend", e => {
      if (p !== true || e.touches.length) return;
      p = null;
      if (!document.body.classList.contains("wide") && !document.body.classList.contains("hcomp")) setC(true); // po geście, żeby mapa nie drgała pod palcem
    });
    hd0.addEventListener("click", e => {
      if (!e.target.closest("button") && document.body.classList.contains("hcomp")) setC(false);
    });
  }
  window.__hc = hc;
}
{
  const mq = matchMedia("(min-width:1100px)"),
    hd = document.querySelector("header"),
    nv = $("nav");
  const sz = () => {
    document.body.style.setProperty("--hh", hd.offsetHeight + "px");
    if (nv) document.body.style.setProperty("--navh", mq.matches ? "0px" : nv.offsetHeight + "px"); // na komputerze zakładki są w górnym pasku
  };
  const sync = () => {
    const was = document.body.classList.contains("wide");
    document.body.classList.toggle("wide", mq.matches);
    sz();
    if (was !== mq.matches && typeof show === "function" && show._t) {
      show(show._t === "lista" ? "mapa" : show._t);
      if (navOf(show._t) === "plany") renderTrips();
    }
  };
  mq.addEventListener ? mq.addEventListener("change", sync) : mq.addListener(sync);
  new ResizeObserver(sz).observe(hd);
  if (nv) new ResizeObserver(sz).observe(nv);
  sync();
}
/* skupienie: gdy robisz jedną rzecz z własnym wyjściem (układanie trasy, otwarta lista pakowania, otwarty wyjazd), nagłówek i dolny pasek znikają,
   po wyjściu wracają. Mapa rośnie, ale to, co na niej widać, zostaje w tym samym miejscu ekranu. Na komputerze bez zmian */
function focusUI() {
  const b = document.body,
    on =
      !b.classList.contains("wide") &&
      ((!!TR && show._t === "mapa") || (show._t === "pakowanie" && PACKS.some(x => x.id === packOpen)) || fabRound()) &&
      !$("tour");
  if (b.classList.contains("foc") === on) return;
  const box = ML && show._t === "mapa" && ML.getContainer(),
    mid = () => {
      const q = box.getBoundingClientRect();
      return q.top + q.height / 2;
    },
    y = box && mid();
  b.classList.toggle("foc", on);
  if (!box) return;
  ML.resize();
  ML.panBy([0, mid() - y], { duration: 0 });
}
/* przyciski dolnego paska i ich ekrany (pierwszy otwiera się po kliknięciu); ekrany jednej grupy przełączają zakładki .mtabs */
/* „znajomi” otwiera przycisk w nagłówku (#frbtn), w dolnym pasku nic nie jest wtedy zaznaczone */
const NAVG = { mapa: ["mapa", "lista"], plany: ["wyjazdy", "wyjscia", "pakowanie"], tier: ["tier"], staty: ["statystyki", "ksiazka", "ranking"] };
const navOf = t => Object.keys(NAVG).find(k => NAVG[k].includes(t)) || "";
/* po starcie, gdy telefon nic nie robi: zaległe ekrany (Plany, Tier lista) rysują się z wyprzedzeniem, po jednym */
function viewsWarm() {
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 60)),
    next = () => {
      const k = Object.keys(VLATER).find(k => k !== "lista");
      if (!k) return;
      VLATER[k]();
      idle(next, { timeout: 2000 });
    };
  idle(next, { timeout: 4000 });
}
/* przenikanie przy zmianie treści w miejscu (.xf, ten sam czas co zmiana ekranu) */
function xfade(el) {
  if (!el) return;
  el.classList.remove("xf");
  void el.offsetWidth;
  el.classList.add("xf");
}
/* niewidoczne ekrany nie rysują się przy każdej zmianie danych: VLATER pamięta, co narysować przy wejściu (show) */
const VLATER = {},
  viewOn = t => $("v-" + t).classList.contains("on");
function viewLater(t, fn) {
  delete VLATER[t];
  if (viewOn(t)) return fn();
  VLATER[t] = () => {
    delete VLATER[t];
    fn();
  };
}
function show(t) {
  if (t === "ksiazka" && MODE !== "s") t = "statystyki"; // książeczka tylko latem
  if (t !== "statystyki") dnDrop();
  if (document.body.classList.contains("wide") && t === "lista") t = "mapa";
  if (t === "grupy") {
    statRank.w = "groups";
    RKWHO = "me";
    RKMY.w = "groups";
    t = "ranking";
  }
  if (NAVG[t]) t = NAVG[t][0];
  if (!["mapa", "lista", "ranking", "statystyki", "ksiazka", "wyjazdy", "wyjscia", "pakowanie", "tier", "znajomi"].includes(t) || (navOf(t) === "plany" && RO))
    t = "mapa";
  {
    const same = !!show._t && show._t !== t && navOf(t) === navOf(show._t) && t !== "lista" && t !== "mapa";
    $("v-" + t).classList.toggle("sg", same); // zakładki w obrębie ekranu: pasek stoi, zmienia się tylko treść
    if (show._t === "znajomi" && t !== "znajomi") {
      SOC.newFol.clear();
      updFbdg();
    }
    show._t = t;
    meWatch();
  }
  if (t !== "mapa") {
    document.body.classList.remove("mfull");
    if (LOW) closeSheet();
  }
  document.body.classList.toggle("wtr", navOf(t) === "plany");
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "v-" + t));
  focusUI();
  if (document.body.classList.contains("wide") && t === "mapa") $("v-lista").classList.add("on");
  updateFab();
  tipHide();
  if (t === "tier") tip("tier");
  if (t === "wyjazdy") tip(tripOpen ? "wyjazd" : "plany");
  if (t === "ranking") renderRank();
  if (t === "ksiazka") renderBook();
  Object.keys(VLATER).forEach(k => viewOn(k) && VLATER[k]());
  if (t === "statystyki") renderStats(); // rysunki miejsc dociągają się dopiero na otwartym ekranie
  if (window.__hc) window.__hc();
  document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.t === navOf(t)));
  $("frbtn").classList.toggle("on", t === "znajomi");
  $("frbtn").setAttribute("aria-pressed", t === "znajomi");
  try {
    if (!RO && location.hash !== "#" + t && !/access_token|error_description/.test(location.hash))
      history.replaceState(lwTop() ? history.state : null, "", "#" + t);
  } catch (e) {}
  lwSync();
  if (t === "mapa")
    requestAnimationFrame(() => {
      if (mapFitted) applyVB();
      else fit();
    });
  if (t === "wyjazdy") {
    plArt(); // rysunki listy znają szerokość dopiero na widocznym ekranie
    loadShared(false);
  }
  if (t === "wyjazdy" || t === "wyjscia") loadOutings();
  if (t === "pakowanie") renderPacks();
  if (t === "znajomi") renderFriends();
}
document.querySelectorAll(".mtabs").forEach(m =>
  m.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b && b.dataset.v) show(b.dataset.v);
  })
);
/* stuknięcie w zakładkę: znak i kolor reagują w tej samej klatce, ekran rysuje się w następnej */
function navMark(k) {
  document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.t === k));
}
$("nav").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  navMark(b.dataset.t);
  cancelAnimationFrame(navGo.f);
  clearTimeout(navGo.t);
  navGo.f = requestAnimationFrame(() => (navGo.t = setTimeout(navGo, 0, b.dataset.t)));
});
function navGo(k) {
  msDrop(); // zakładka z menu: nie wracamy już do wyników lupki
  if (SETBK || SOC.ov === "account") leaveAccount(); // ustawienia zostawiają dolne menu, klik w nie zamyka ekran
  const same = navOf(show._t) === k,
    t = same && k !== "mapa" ? show._t : NAVG[k][0]; // ponowny klik zostaje na otwartej zakładce ekranu
  if (t === "mapa" && (filmMode || frMode)) setView("n");
  if (same) {
    try {
      if (t === "wyjazdy") {
        tripOpen = null;
        costEditId = null;
        renderTrips();
      } else if (t === "pakowanie") {
        packOpen = null;
        renderPacks();
      } else if (t === "mapa" && show._t === "lista") {
        /* z listy wraca na mapę */
      } else if (t === "mapa" && show._t === "mapa") {
        fit();
      }
      const vw = $("v-" + show._t);
      if (vw) vw.scrollTo ? vw.scrollTo({ top: 0, behavior: "smooth" }) : (vw.scrollTop = 0);
    } catch (err) {}
  }
  show(t);
}
window.addEventListener("hashchange", () => {
  if (RO || location.hash.slice(1) !== show._t) show(location.hash.slice(1));
});
let lastPt = { x: innerWidth / 2, y: innerHeight * 0.7 };
addEventListener(
  "pointerdown",
  e => {
    lastPt = { x: e.clientX, y: e.clientY };
  },
  true
);
function toast(msg) {
  let t = $("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    document.body.appendChild(t);
    swipeAway(
      t,
      () => {
        clearTimeout(toast._t);
        t.classList.remove("on", "u");
        t.style.transform = t.style.transition = t.style.opacity = "";
      },
      "translate(-50%,0)"
    );
  }
  t.style.transform = t.style.transition = t.style.opacity = "";
  t.textContent = msg;
  t.classList.remove("on");
  void t.offsetWidth;
  t.classList.add("on");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("on"), 2200);
}
/* dymek znika po przesunięciu w dół (palcem lub myszą) */
/* zsunięcie chmurki w dół: spada i znika (toast, paski „Cofnij”); `base` to jej stałe przesunięcie */
function swipeAway(t, gone, base = "") {
  let y0 = null,
    dy = 0;
  const at = y => `${base} translateY(${y}px)`;
  const end = e => {
    if (y0 === null) return;
    y0 = null;
    t.style.transition = "transform .25s ease-in,opacity .25s ease-in";
    if (dy > 24 && e.type === "pointerup") {
      t.style.transform = at(dy + 140);
      t.style.opacity = "0";
      setTimeout(() => t.isConnected && t.style.opacity === "0" && gone(), 250);
    } else t.style.transform = at(0);
  };
  t.style.touchAction = "none";
  t.addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return; // przechwycenie wskaźnika zabierało klik przyciskowi „Cofnij”
    y0 = e.clientY;
    dy = 0;
    try {
      t.setPointerCapture(e.pointerId);
    } catch (x) {}
  });
  t.addEventListener("pointermove", e => {
    if (y0 === null) return;
    dy = Math.max(0, e.clientY - y0);
    t.style.animation = "none";
    t.style.transition = "none";
    t.style.transform = at(dy);
  });
  t.addEventListener("pointerup", end);
  t.addEventListener("pointercancel", end);
}
function toastUndo(msg, fn) {
  toast(msg);
  const t = $("toast");
  t.classList.add("u");
  const b = document.createElement("button");
  b.textContent = "Cofnij";
  b.className = "tundo";
  b.onclick = () => {
    fn();
    t.classList.remove("on", "u");
  };
  t.appendChild(b);
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("on", "u"), 6000);
}
let _vPulse = null;
/* „Byłem”: pierścień przy palcu, a zielona kropka leci z niego w pierwszą liczbę nagłówka (gdy nagłówek widać) */
function burst(id) {
  try {
    navigator.vibrate && navigator.vibrate(18);
  } catch (e) {}
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const x = lastPt.x,
    y = lastPt.y,
    ring = document.createElement("i");
  ring.className = "vring";
  ring.style.cssText = `left:${x}px;top:${y}px`;
  document.body.appendChild(ring);
  setTimeout(() => ring.remove(), 700);
  const hb = document.querySelector("#hstats b"),
    hr = hb && hb.getBoundingClientRect(),
    seen = hr && hr.width && document.querySelector("header").contains(document.elementFromPoint(hr.left + hr.width / 2, hr.top + hr.height / 2));
  if (seen) {
    const d = document.createElement("i");
    d.className = "vdot";
    d.style.cssText = `left:${x}px;top:${y}px`;
    document.body.appendChild(d);
    d.getBoundingClientRect();
    d.style.transform = `translate(${hr.left + hr.width / 2 - x}px,${hr.top + hr.height / 2 - y}px) scale(.6)`;
    setTimeout(() => {
      d.remove();
      const h = document.querySelector("#hstats b"); // nagłówek mógł się w tym czasie przerysować
      if (!h) return;
      h.classList.remove("vpop");
      void h.offsetWidth;
      h.classList.add("vpop");
      setTimeout(() => h.classList.remove("vpop"), 600);
    }, 550);
  }
  if (id) {
    _vPulse = { id, t: Date.now() };
    mapPulse(id);
  }
}
function mapPulse(id) {
  try {
    if (typeof ML !== "undefined" && ML) return;
    const d = dots.find(z => z.r.id === id);
    if (!d || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const s = scale();
    const c = mk("circle", { cx: px(d.r.x) + (d._k || 0) * WW, cy: py(d.r.y) + (d._ky || 0) * WH, r: 9 / s, class: "vpulse", "stroke-width": 2.5 / s });
    gLbl.append(c);
    setTimeout(() => c.remove(), 1400);
  } catch (e) {}
}
function buildFx() {
  const h = document.querySelector("header");
  if (!h) return;
  let f = $("fx");
  if (!f) {
    f = document.createElement("div");
    f.id = "fx";
    h.prepend(f);
  }
  f.replaceChildren();
  const W = MODE === "w";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    f.className = W ? "snow" : "sun";
    return;
  }
  for (let i = 0; i < (W ? Math.max(16, Math.min(60, Math.round(h.offsetWidth / 26))) : 0); i++) {
    const p = document.createElement("i"),
      sz = W ? 6 + Math.random() * 6 : 2 + Math.random() * 2.5;
    p.style.cssText = `left:${Math.random() * 100}%;width:${sz}px;height:${sz}px;animation-duration:${(W ? 9 : 14) + Math.random() * 9}s;animation-delay:-${Math.random() * 18}s;opacity:${0.25 + Math.random() * 0.4}`;
    f.appendChild(p);
  }
  f.className = W ? "snow" : "sun";
}
/* słońce w nagłówku stoi, gdy mapa się rusza (przeliczanie ich w każdej klatce zabierało czas mapie) */
function fxHold(on) {
  clearTimeout(fxHold.t);
  const f = $("fx"),
    set = v => f && f.classList.toggle("hold", v);
  if (on) set(true);
  else fxHold.t = setTimeout(set, 250, false);
}
function skel(n) {
  return Array.from({ length: n || 4 }, (_, i) => `<span class="sk${i % 3 === 0 ? " l" : ""}" style="width:${88 - ((i * 11) % 40)}%"></span>`).join("");
}
let _fxT = 0;
function flipUI() {
  clearTimeout(_fxT);
  _fxT = setTimeout(buildFx, 320);
  const a = document.querySelector("main"),
    h = document.querySelector("header");
  [a, h].forEach(e => e && e.classList.remove("flip"));
  requestAnimationFrame(() => [a, h].forEach(e => e && e.classList.add("flip")));
  setTimeout(() => [a, h].forEach(e => e && e.classList.remove("flip")), 300);
}
const FILMS = [
  ["", "Wszystkie"],
  ["sw", "Star Wars"],
  ["lotr", "Władca Pierścieni"],
  ["hob", "Hobbit"],
  ["got", "Gra o tron"],
  ["hp", "Harry Potter"],
  ["pirates", "Piraci z Karaibów"],
  ["bond", "James Bond"],
  ["ij", "Indiana Jones"],
  ["mi", "Mission: Impossible"],
  ["dune", "Diuna"],
  ["nar", "Narnia"],
  ["int", "Interstellar"],
  ["sm", "Dźwięki muzyki"]
];
/* listy, wyjazd, staty i rankingi: krótka nazwa (`mn`), a `mrest` = pozostałe człony pełnej na drugą linię */
function sname(r) {
  return filmMode && r.fl ? dname(r) : r.mn || r.n;
}
function mrest(r) {
  if (!r.mn || (filmMode && r.fl)) return "";
  return r.n
    .replace(/\u200b/g, "")
    .split(r.mn)
    .join("|")
    .replace(
      /Skicircus|Skigebiet|Ski Area|Skiarea(?!l)|Skiarena|Skiareál|Smučišča|Mountain Resort|Ośrodek Narciarski|Estació d'Esquí|Estación de Esquí y Montaña de/g,
      "|"
    )
    .split(/\s*[|/():–]\s*|\s+-\s+/)
    .map(x => x.replace(/^[\s-]+|[\s-]+$/g, ""))
    .filter(x => x && x !== "Ski")
    .join(" · ");
}
function mname(r) {
  const n = dname(r);
  return filmMode && r.fl ? n : r.mn || n;
} /* nazwa na mapie: pole `mn` (bez nawiasu) tam, gdzie dodatek w nawiasie mało mówi; ważne dodatki (Tatry, Zillertal) zostają */
function dname(r) {
  if (!filmMode || !r.fl) return r.n;
  const k = fFilm && r.fl[fFilm] ? fFilm : Object.keys(r.fl).find(x => (r.fm || []).includes(x)) || Object.keys(r.fl)[0];
  const f = r.fl[k];
  return f ? f + " (" + r.n.replace(/\s*\(.*\)$/, "") + ")" : r.n;
}
function viewVal() {
  return filmMode ? "m" : frMode ? "f" : snowMode ? "z" : "n";
}
/* dane śniegu dla całej mapy; postęp i brak danych pokazuje legenda */
async function snowLoad() {
  const have = () => R.some(r => wxa(r.id)),
    st = v => ((snowSt = v), legSync());
  if (!have()) st("w");
  await wxAllLoad();
  if (snowMode && R.some(r => r.y != null && !wxa(r.id))) await wxAllLoad();
  if (!snowMode) return;
  st(have() ? "" : "x");
  mapRefresh(); // dane z pamięci telefonu nie odświeżają mapy same
}
/* w 3D warstwa śniegu jest niedostępna: wejście ją wyłącza, powrót na płasko przywraca (woła m3mChip przy każdej zmianie) */
function snow3d() {
  const on = !!(m3m.on || m3m.out);
  if (on && snowMode) {
    setView("n");
    snow3d.was = true;
  } else if (!on && snow3d.was) {
    snow3d.was = false;
    if (viewVal() === "n") setView("z");
  }
}
function setView(v) {
  if (v === "z") {
    if (MODE !== "w" || snowMode || m3m.on || m3m.out) return viewSync();
    exitFilm();
    setFrMode(false);
    snowMode = true;
    snowSt = "";
    snowLoad();
    mapRefresh();
    legSync();
    return;
  }
  const wasSnow = snowMode;
  snowMode = false;
  if (wasSnow) mapRefresh();
  if (v === "m") {
    if (filmMode) return;
    setFrMode(false);
    enterFilm();
    return;
  }
  if (v === "f") {
    if (!Object.keys(FRD).length) {
      toast("Brak znajomych do pokazania");
      viewSync();
      return;
    }
    exitFilm();
    setFrMode(true);
    viewSync();
    return;
  }
  exitFilm();
  setFrMode(false);
  viewSync();
}
function viewSync() {
  ["fview", "mfv"].forEach(i => {
    const e = $(i);
    if (e) e.value = viewVal();
  });
}
function filmBar() {
  $("filmchips").innerHTML = FILMS.map(([v, l]) => `<button data-f="${v}" class="${fFilm === v ? "on" : ""}">${l}</button>`).join("");
}
function enterFilm() {
  if (MODE === "w") setMode("s");
  filmMode = true;
  snowMode = false;
  fFilm = "";
  fCountry = "";
  fGroup = "";
  fMinKm = 0;
  fMinEl = 0;
  fMinR = 0;
  fMinN = 0;
  fMinC = 0;
  fPrice = 0;
  fCat = "";
  fHd = fHt = "";
  fWx = "";
  fWd = 0;
  fWs = 0;
  fWc = 0;
  fQ = "";
  $("q").value = "";
  [
    ["fcountry", ""],
    ["fminr", "0"],
    ["fminc", "0"],
    ["fcat", ""],
    ["fwx", ""],
    ["fwd", "0"],
    ["fwc", "0"]
  ].forEach(([i, v]) => {
    const e = $(i);
    if (e) e.value = v;
  });
  setFStat("all");
  showAll = true;
  document.body.classList.add("film");
  filmBar();
  renderList();
  mapRefresh();
  show("mapa");
  buildDots();
}
function exitFilm(quiet) {
  if (!filmMode) return;
  filmMode = false;
  fFilm = "";
  document.body.classList.remove("film");
  if (!quiet) {
    showAll = false;
    renderList();
    mapRefresh();
    buildDots();
  }
}
$("filmback").addEventListener("click", () => exitFilm());
$("filmchips").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  fFilm = b.dataset.f;
  filmBar();
  renderList();
  mapRefresh();
  buildDots();
  try {
    fit();
  } catch (e) {}
});
/* stan listy (szukanie, status, kraj, sortowanie, filtry) osobno dla zimy i lata: zapamiętany przy wyjściu z trybu, przywracany po powrocie */
const FMEM = {},
  FIDS = ["q", "fcat", "fminr", "fminc", "fminkm", "fminel", "fwc", "fwx", "fwd", "fws", "fwsort", "fsort"];
function fSave(m) {
  FMEM[m] = {
    v: [fCountry, fCat, fHd, fHt, fQ, fSort, fMinKm, fMinEl, fGroup, fMinR, fMinN, fMinC, fPrice, fWx, fWd, fWs, fWc, fStat],
    dom: FIDS.map(i => $(i).value),
    row6: $("frow6").style.display,
    mine: mineDone[m]
  };
}
function fLoad(m) {
  const s = FMEM[m];
  if (!s) return;
  [fCountry, fCat, fHd, fHt, fQ, fSort, fMinKm, fMinEl, fGroup, fMinR, fMinN, fMinC, fPrice, fWx, fWd, fWs, fWc] = s.v;
  setFStat(s.v[17]);
  FIDS.forEach((i, k) => ($(i).value = s.dom[k]));
  $("frow6").style.display = s.row6;
  mineDone[m] = s.mine;
}
function setMode(m) {
  if (m === MODE) return;
  fSave(MODE);
  if (MEP) meClose();
  closeSheet();
  snowMode = snow3d.was = false;
  MODE = m;
  syncVisits();
  const T = m === "w" ? WINTER : SUMMER;
  R = T.R;
  G = T.G;
  byId = m === "w" ? byIdW : byIdS;
  document.body.classList.toggle("summer", m === "s");
  if ($("mgla")) mglaDraw();
  try {
    syncBars();
  } catch (e) {}
  flipUI();
  try {
    if (ML) setTimeout(mlTheme, 0);
    m3Chip();
  } catch (e) {}
  document.querySelectorAll("#mode button").forEach(b => b.classList.toggle("on", b.dataset.m === m));
  OUTF = null;
  if ($("v-wyjscia").classList.contains("on") || $("v-wyjazdy").classList.contains("on")) loadOutings();
  else outCount();
  if (tripOpen) {
    const tt = allTrips().find(x => x.id === tripOpen);
    if (!tt || (tt.mode || "s") !== m) tripOpen = null;
  }
  packOpen = null;
  if ($("v-wyjazdy").classList.contains("on")) renderTrips();
  renderPacks();
  try {
    localStorage.setItem(LSM, m);
  } catch (e) {}
  exitFilm(true);
  fCountry = "";
  fCat = "";
  fHd = fHt = "";
  $("fcat").value = "";
  $("frow6").style.display = "none";
  $("frow5").classList.toggle("sm", m !== "w");
  fQ = "";
  fSort = "c";
  fMinKm = 0;
  fMinEl = 0;
  fGroup = "";
  fMinR = 0;
  fMinN = 0;
  fMinC = 0;
  fPrice = 0;
  $("fminr").value = "0";
  $("fminc").value = "0";
  $("fminkm").value = "0";
  $("fminel").value = "0";
  $("frow2").style.display = m === "w" ? "" : "none";
  $("q").value = "";
  fWx = "";
  fWd = 0;
  fWs = 0;
  fWc = 0;
  fixWxOpts(m);
  $("fwc").value = "0";
  $("fwx").value = "";
  $("fwd").value = "0";
  $("fws").value = "0";
  $("fwsort").value = "";
  $("fsort").value = "k";
  setFStat("all");
  mineDone[m] = false;
  {
    const so = $("fsort");
    [...so.options].forEach(o => {
      if (o.value === "k") o.textContent = m === "w" ? "Najwięksi" : "Najwięcej szlaków";
      if (o.value === "mkm" || o.value === "mdd") {
        o.hidden = o.disabled = m !== "w";
      }
    });
    so.value = "c";
  }
  fLoad(m);
  $("lview").style.display = m === "s" ? "" : "none";
  $("q").placeholder = tr(m === "s" ? "Szukaj miejsca lub celu" : "Szukaj ośrodka");
  buildCountrySelect();
  $("fcountry").value = fCountry;
  buildGroupSelect();
  showAll = autoAll();
  buildDots();
  renderAll();
  let cur = (document.querySelector(".view.on") || {}).id || "v-mapa";
  if (cur === "v-ksiazka" && m !== "s") (show("statystyki"), (cur = "v-statystyki"));
  if (cur !== "v-wyjazdy" && cur !== "v-ranking") {
    if (mapFitted) applyVB();
    else fit();
  }
}
document.querySelectorAll(".brand .tg").forEach(el => el.addEventListener("click", () => setMode(MODE === "w" ? "s" : "w")));
$("mode").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) setMode(b.dataset.m);
});
/* przytrzymanie przełącznika zima/lato (450 ms): dymek z kolorami bieżącego trybu i jasnym/ciemnym; zmiana od razu, stuknięcie obok zamyka */
function modePop() {
  if ($("modepop")) return;
  const o = document.createElement("div"),
    draw = () => {
      const light = document.body.classList.contains("light");
      o.firstChild.innerHTML = `${accDots(MODE)}<div class="lkname">${tr(ACCM[MODE].find(x => x[0] === accKey())[1])}</div><div class="seg big"><button type="button" data-v="light" class="${light ? "on" : ""}">${tr("Jasny")}</button><button type="button" data-v="dark" class="${light ? "" : "on"}">${tr("Ciemny")}</button></div>`;
    };
  o.id = "modepop";
  o.innerHTML = `<div class="mpb" role="dialog" aria-label="${tr("Kolor i motyw")}"></div>`;
  let down = false; /* puszczenie palca po przytrzymaniu nie zamyka */
  o.addEventListener("pointerdown", e => (down = e.target === o));
  o.addEventListener("click", e => {
    if (e.target === o) return down && o._x();
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.v) {
      try {
        localStorage.setItem("skibeen.theme", b.dataset.v);
      } catch (x) {}
      applyTheme();
    } else accPick(MODE, b.dataset.a);
    draw();
  });
  o._x = () => {
    o.remove();
    lwSync();
  };
  draw();
  document.body.append(o);
  const r = $("mode").getBoundingClientRect(),
    p = o.firstChild;
  p.style.top = r.bottom + 8 + "px";
  p.style.left = Math.max(12, Math.min(r.left, window.innerWidth - p.offsetWidth - 12)) + "px";
  lwSync();
}
{
  let t = 0,
    held = false,
    x = 0,
    y = 0;
  const M = $("mode"),
    stop = () => clearTimeout(t);
  M.addEventListener("pointerdown", e => {
    held = false;
    stop();
    if (e.button || RO) return;
    x = e.clientX;
    y = e.clientY;
    t = setTimeout(() => {
      held = true;
      modePop();
    }, 450);
  });
  M.addEventListener("pointermove", e => Math.hypot(e.clientX - x, e.clientY - y) > 10 && stop());
  ["pointerup", "pointercancel", "pointerleave"].forEach(n => M.addEventListener(n, stop));
  M.addEventListener("contextmenu", e => e.preventDefault());
  M.addEventListener(
    "click",
    e => {
      if (!held) return;
      held = false;
      e.stopPropagation(); // po przytrzymaniu tryb się nie przełącza
    },
    true
  );
}
