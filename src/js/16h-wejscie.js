/* === pierwsze wejście: ekran startowy zmienia się w wybór zima/lato, potem „Gdzie już jeździłeś?” (opis: docs/jak-to-dziala.md) === */
/* popularne na start. Zima: początek id ośrodka i krótka nazwa; lato: miejsce, punkt, krótka nazwa */
const WP_POP = {
  w: [
    ["542b6410", "Szczyrk"],
    ["a12b471b", "Kasprowy"],
    ["fca6e2a2", "Val Gardena"],
    ["0295b165", "Kronplatz"],
    ["180faeea", "Saalbach"],
    ["fc76f378", "Zermatt"],
    ["78e5f98d", "Sölden"],
    ["7c2f2690", "Ischgl"],
    ["d5ff708c", "Laax"],
    ["0f8835a2", "Białka"],
    ["4c87ad2b", "Livigno"],
    ["fd830ae8", "Madonna"]
  ],
  s: [
    ["h-zakopane", "Morskie Oko", "Morskie Oko"],
    ["h-zakopane", "Wielki Giewont (1895 m)", "Giewont"],
    ["h-zakopane", "Rysy", "Rysy"],
    ["h-bieszczady", "Tarnica", "Tarnica"],
    ["h-karpacz", "Śnieżka", "Śnieżka"],
    ["h-seceda", "Seceda", "Seceda"],
    ["h-zakopane", "Kasprowy Wierch (1987 m)", "Kasprowy"],
    ["h-zawoja", "Babia Góra", "Babia Góra"],
    ["h-hallstatt", "Hallstätter See", "Hallstätter See"],
    ["h-szczawnica", "Trzy Korony", "Trzy Korony"],
    ["h-braies", "Lago di Braies dookoła", "Lago di Braies"],
    ["h-garmisch", "Zugspitze", "Zugspitze"]
  ]
};
let wpOn = false; /* wybór albo ekran miejsc jest (lub był) pokazany */
/* wejście z linku (wyjazd, zakładka, cudza mapa) od razu pokazuje to, co w linku */
const WP_DEEP = (() => {
  try {
    return !!localStorage.getItem("skibeen.join") || /^#trip\//.test(location.hash) || !/^#?(mapa)?$/.test(location.hash);
  } catch (e) {
    return false;
  }
})();
/* nowa osoba: bez konta, zapisanych miejsc, wyjazdów i wcześniejszego wyboru */
function wpFresh() {
  try {
    return (
      !RO &&
      !WP_DEEP &&
      sessionStorage.getItem("skibeen.haveacct") !== "1" &&
      !Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)) &&
      localStorage.getItem("skibeen.tour") !== "1" &&
      localStorage.getItem("skibeen.picked") !== "1" &&
      !(Object.keys(wVisits).length + Object.keys(sVisits).length + TRIPS.length)
    );
  } catch (e) {
    return false;
  }
}
/* wołane przy końcu ekranu startowego: true = zostaje i zamienia się w wybór */
if (window.__spl)
  __spl.first = sp => {
    if (wpOn || !wpFresh()) return false;
    wpChoice(sp);
    return true;
  };
function welcomePick() {
  if (wpOn) return;
  if (!wpFresh()) {
    if (WP_DEEP) instAfterOnboarding();
    else offerTour(false);
    return;
  }
  /* bez ekranu startowego (własne przeładowanie): ta sama scena z zapamiętanych znaczników */
  if (!window.__sph) return wpPlaces();
  document.body.insertAdjacentHTML("beforeend", window.__sph);
  document.documentElement.classList.add("spl");
  wpChoice($("splash"));
}
function wpChoice(sp) {
  wpOn = true;
  const half = (m, ic, t, u) =>
    `<button type="button" class="wch ${m}" data-m="${m}"><span class="wcb"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span><b>${tr(t)}</b><i>${tr(u)}</i></span></span></button>`;
  sp.insertAdjacentHTML(
    "beforeend",
    `<div class="wcs" role="dialog" aria-modal="true" aria-labelledby="wct"><h1 id="wct">${tr("Gdzie już byłeś?")}</h1>${half("w", '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/>', "Zimą", "na nartach")}${half("s", '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>', "Latem", "na szlaku")}</div>`
  );
  sp.classList.add("pick");
  sp.querySelector(".wcs").onclick = e => {
    const b = e.target.closest(".wch");
    if (!b || sp.dataset.go) return;
    const m = (sp.dataset.go = b.dataset.m);
    try {
      localStorage.setItem("skibeen.picked", "1");
    } catch (x) {}
    track("start-" + (m === "w" ? "zima" : "lato"));
    if (m === "s") hgtLoad();
    /* wybrana połowa zajmuje cały ekran, pod spodem powstaje następny */
    setTimeout(
      () => {
        setMode(m);
        wpPlaces();
        document.documentElement.classList.remove("spl");
        sp.classList.add("out");
        setTimeout(() => sp.remove(), 700);
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 380
    );
  };
}
function wpPlaces() {
  wpOn = true;
  const W = MODE === "w",
    sel = new Map() /* klucz → miejsce, w kolejności zaznaczania */,
    mine = new Set() /* wpisy założone na tym ekranie */,
    locked = new Set(); /* z importu: stuknięcie nie odznacza */
  let ctry = "",
    q = "",
    lim = 12;
  const key = x => x.r.id + "|" + x.i,
    hk = r => (r.hikes || []).map((h, i) => ({ r, i, h, n: h.n, sub: r.n })).filter(x => !x.h.del && !isLink(x.h)),
    place = r => ({ r, i: -1, n: r.n, sub: W ? "" : cname(r.c.split(",")[0]) }),
    inC = r => r.c.split(",").includes(ctry);
  const pop = WP_POP[MODE].map(p => {
    if (W) {
      const r = R.find(r => r.id.startsWith(p[0]));
      return r && Object.assign(place(r), { n: p[1] });
    }
    const x = byId[p[0]] && hk(byId[p[0]]).find(x => hkIs(x.h, p[1]));
    return x && Object.assign(x, { n: p[2], sub: "" });
  }).filter(Boolean);
  const popK = new Map(pop.map(x => [key(x), x]));
  const known = x => popK.get(key(x)) || x;
  const list = () => {
    const nq = norm(q.trim());
    if (nq) {
      const at = x => (norm(x.n).startsWith(nq) ? 0 : 1);
      if (W)
        return R.filter(r => matchR(r, nq))
          .sort((a, b) => b.k - a.k)
          .map(r => known(place(r)));
      const P = R.filter(r => matchT(r.s, nq)).map(place),
        H = R.flatMap(hk).filter(x => matchT(norm(x.n + " " + (x.h.on || "")), nq)),
        rest = P.length && P.length < 4 ? P.flatMap(x => hk(x.r)) : [];
      const out = new Map();
      [...[...P, ...H].sort((a, b) => at(a) - at(b)), ...rest].forEach(x => out.has(key(x)) || out.set(key(x), known(x)));
      return [...out.values()];
    }
    if (ctry) {
      const L = R.filter(inC);
      if (W) return L.sort((a, b) => b.k - a.k).map(r => known(place(r)));
      /* najpierw popularne, potem na zmianę po jednym punkcie z największych miejsc */
      const hs = L.map(hk).sort((a, b) => b.length - a.length),
        out = new Map(pop.filter(x => inC(x.r)).map(x => [key(x), x]));
      for (let i = 0; hs.some(h => h[i]); i++) hs.forEach(h => h[i] && !out.has(key(h[i])) && out.set(key(h[i]), h[i]));
      return [...out.values()];
    }
    return [...[...sel.values()].filter(x => !popK.has(key(x))).reverse(), ...pop];
  };
  const tile = x => {
    const k = key(x);
    return `<button type="button" class="wpi" data-k="${esc(k)}" aria-pressed="${sel.has(k)}"><span class="wpp">${W ? `<span class="odc" data-wpo="${esc(x.r.id)}"></span>` : punktSvg(x.r, x.h)}</span><b>${esc(x.n)}</b>${x.sub && (q || ctry) ? `<small>${esc(x.sub)}</small>` : ""}<i class="wpk">${IC.check}</i></button>`;
  };
  const cs = {};
  R.forEach(r => r.c.split(",").forEach(c => (cs[c] = (cs[c] || 0) + 1)));
  const co = ctryOrder(cs);
  const o = document.createElement("div");
  o.id = "wpick";
  o.setAttribute("role", "dialog");
  o.setAttribute("aria-modal", "true");
  o.setAttribute("aria-labelledby", "wph");
  o.innerHTML = `<div class="wpc"><div class="wpt"><div class="wpg"></div><h1 id="wph">${tr(W ? "Gdzie już jeździłeś?" : "Gdzie już byłeś?")}</h1><button type="button" class="wpskip">${tr("Pomiń")}</button></div>
    <div class="wpb"><label class="wpq">${IC.srch}<input type="search" placeholder="${esc(tr(W ? "Szukaj ośrodka" : "Szukaj szczytu, jeziora, miejsca"))}" aria-label="${esc(tr(W ? "Szukaj ośrodka" : "Szukaj szczytu, jeziora, miejsca"))}" autocomplete="off" enterkeyhint="search"></label>
    ${W ? `<button type="button" class="wpx-imp"><span>${tr("Masz to w innej aplikacji?")} <b>${tr("Wczytaj")}</b></span><small>${tr(hiAndroid() ? "plik .db lub GPX" : "Apple Zdrowie")}</small></button>` : ""}
    <textarea class="wpx-ta" rows="2" placeholder="${esc(tr("Wypisz, gdzie byłeś"))}: ${W ? "Zermatt, Szczyrk, Kronplatz" : "Rysy, Giewont, Śnieżka"}" aria-label="${esc(tr("Wypisz, gdzie byłeś"))}"></textarea><div class="wpx-res" aria-live="polite"></div>
    <div class="wpr">${["", ...co.main, ...co.rest].map(c => `<button type="button" data-c="${esc(c)}" aria-pressed="${!c}">${c ? esc(tr(cname(c))) : tr("Popularne")}</button>`).join("")}</div>
    <div class="wpl"></div></div>
    <div class="wpf"><button type="button" class="btn pri wpdone"></button></div></div>`;
  document.body.append(o);
  const el = s => o.querySelector(s),
    byK = new Map();
  const draw = () => {
    const L = list();
    byK.clear();
    L.forEach(x => byK.set(key(x), x));
    el(".wpl").innerHTML = L.length
      ? L.slice(0, lim).map(tile).join("") + (L.length > lim ? `<button type="button" class="btn wpmore">${tr("Pokaż więcej")}</button>` : "")
      : `<p>${tr("Nic nie znaleziono")}</p>`;
    /* ośrodek bez narysowanych tras: góra */
    el(".wpl")
      .querySelectorAll("[data-wpo]")
      .forEach(async e => {
        const r = byId[e.dataset.wpo],
          t = await odcGet(r);
        if (!t) e.className = "";
        e.innerHTML = t ? odcSvg(t) : goraSvg(r.e, r.id, "w");
      });
  };
  const hgt = x => (W ? x.r.e : x.h ? hikeHgt(x.r, x.h) : Math.max(0, ...hk(x.r).map(y => hikeHgt(y.r, y.h)))) || 1300;
  const top = fade => {
    const g = el(".wpg"),
      w = g.clientWidth,
      h = g.clientHeight,
      L = [...sel.values()].map(x => ({ v: 500 + hgt(x), j: !W && (x.h ? jezioroNazwa(x.n) : false) }));
    if (!w || !h) return;
    const d = document.createElement("div");
    d.innerHTML = granSvg(L.length ? L : [10, 12, 10], { m: MODE, W: w, H: h, top: L.length ? Math.max(h * 0.4, h - 160) : h * 0.74, las: 2200, seed: 4 });
    if (fade) d.className = "in";
    g.append(d);
    while (g.children.length > 2) g.firstChild.remove();
    if (!fade) while (g.children.length > 1) g.firstChild.remove();
    el(".wpdone").textContent = L.length ? `${tr("Pokaż moją mapę")} (${L.length})` : tr("Pokaż mapę");
  };
  const toggle = x => {
    const k = key(x),
      id = x.r.id;
    if (locked.has(k)) return;
    if (sel.has(k)) sel.delete(k);
    else sel.set(k, x);
    if (!visits[id]) {
      visits[id] = newEntry("v");
      mine.add(id);
    }
    const v = visits[id];
    v.s = "v";
    if (x.i >= 0) {
      if (sel.has(k)) v.done[x.i] = 1;
      else delete v.done[x.i];
    }
    if (mine.has(id) && ![...sel.values()].some(y => y.r.id === id)) {
      delete visits[id];
      mine.delete(id);
    }
    scheduleSave();
  };
  const onSize = () => top(false);
  addEventListener("resize", onSize);
  const finish = () => {
    removeEventListener("resize", onSize);
    if (sel.size) {
      track("start-zaznaczone-" + sel.size);
      track("pierwsze-bylem");
    }
    mineDone[MODE] = false;
    showAll = autoAll();
    renderAll();
    show("mapa");
    mapRefresh();
    if (sel.size) fit();
    o.classList.add("out");
    setTimeout(() => {
      o.remove();
      offerTour(true);
    }, 260);
  };
  el("input").oninput = e => {
    q = e.target.value;
    lim = 12;
    draw();
  };
  o.onclick = e => {
    const t = e.target.closest("button");
    if (!t || o.classList.contains("out")) return;
    if (t.matches(".wpi")) {
      toggle(byK.get(t.dataset.k));
      t.setAttribute("aria-pressed", sel.has(t.dataset.k));
      top(true);
    } else if (t.matches(".wpmore")) {
      lim += 12;
      draw();
    } else if (t.matches("[data-c]")) {
      ctry = t.dataset.c;
      q = el("input").value = "";
      lim = 12;
      o.querySelectorAll("[data-c]").forEach(b => b.setAttribute("aria-pressed", b === t));
      draw();
    } else if (t.matches(".wpskip,.wpdone")) finish();
  };
  wpExtras(o, {
    sel,
    locked,
    toggle,
    place,
    hk,
    known,
    key,
    refresh: () => {
      draw();
      top(true);
    }
  });
  draw();
  top(false);
  /* wysokości (tylko kształt gór) mogą dojść chwilę później */
  if (!W && !HGT)
    hgtLoad().then(() => {
      if (!o.isConnected) return;
      draw();
      top(false);
    });
}

/* „Też tu byłem” / „Planuję” ze strony miejsca (src/miejsca/strona.js zostawia skibeen.mark = {p, h, s}).
   Bez konta zapis od razu przy starcie; z kontem dopiero po wczytaniu jego danych (attachUser), do tego czasu czeka w przeglądarce.
   Niczego nie kasuje: „byłem” zostaje „byłem”, z planu robi „byłem” z zachowaniem reszty wpisu. */
function markRead() {
  try {
    const m = JSON.parse(localStorage.getItem("skibeen.mark") || "null"),
      r = m && (byIdW[m.p] || byIdS[m.p]);
    return r && (m.s === "v" || m.s === "p") ? { r, W: !!byIdW[m.p], s: m.s, i: m.h && r.hikes ? r.hikes.findIndex(h => !h.del && hkIs(h, m.h)) : -1 } : null;
  } catch (e) {
    return null;
  }
}
function markApply() {
  if (RO) return;
  const m = markRead();
  try {
    if (!m) return localStorage.removeItem("skibeen.mark");
  } catch (e) {
    return;
  }
  const { r, s, i } = m,
    V = m.W ? wVisits : sVisits,
    first = !R.some(x => isVis(x.id)),
    was = JSON.stringify(V[r.id]);
  if (!V[r.id]) V[r.id] = newEntry(s);
  const v = V[r.id];
  if (s === "v") v.s = "v";
  if (i >= 0) {
    v.hp = v.hp || {};
    v.done = v.done || {};
    if (s === "v") {
      v.done[i] = 1;
      delete v.hp[i];
    } else if (!v.done[i]) v.hp[i] = 1;
  }
  if (JSON.stringify(v) !== was) {
    scheduleSave();
    showAll = autoAll();
    renderAll();
    mapRefresh();
    if (curId === r.id) renderSheet();
    if (s === "v") track(first ? "pierwsze-bylem" : "bylem");
    const say = () => ($("splash") ? setTimeout(say, 250) : toast(s === "v" ? "Zapisano na mapie ✓" : "Dodano do planów"));
    setTimeout(say, 500);
  }
  localStorage.removeItem("skibeen.mark");
}
