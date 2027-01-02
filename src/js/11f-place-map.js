/* ---------- mapa: niska karta punktu, „wstecz” dla karty miejsca, mapa u góry pełnego widoku ---------- */
let LOW = false /* otwarta niska karta (curId ustawione, #sheet schowany) */,
  LWFROM = false /* pełny widok otwarty z niskiej karty: „wstecz” wraca do niej */,
  LOWH = null; /* indeks punktu huba (lato, z bliska) albo null = całe miejsce */
/* stuknięcie w punkt mapy; gdy pełna karta już stoi obok mapy (komputer), podmienia jej treść */
function mapOpen(id, hi = null) {
  if (MEP) meClose();
  if (OUTF && OUTF.out && outAt(id)) return;
  if (!byId[id]) return;
  if (curId && !LOW) return hi === null ? openSheet1(id) : goHike(id, hi, true);
  if (curId !== id) {
    hkOpen.clear();
    hkMine.clear();
  }
  TRV = null;
  const was = LOW;
  curId = id;
  LOWH = hi;
  LOW = true;
  LWFROM = false;
  LWASK = null;
  lowShow(!was);
}
function lowShow(anim) {
  document.body.classList.add("lowopen");
  lowDraw();
  const c = $("lowc");
  clearTimeout(lowHide.t);
  c.classList.remove("bye");
  c.style.display = "block";
  c.style.transform = c.style.opacity = "";
  c.classList.toggle("in", !!anim);
  mapRefresh();
  hkSel();
  lwSync();
  lowNudge();
}
/* punkt schowany pod kartą: mapa podjeżdża tylko tyle, żeby było go widać (bez zmiany przybliżenia) */
function lowNudge() {
  const r = byId[curId],
    h = r && LOWH !== null && r.hikes[LOWH],
    ll = h && h.ll ? h.ll : r && [r.x, r.y],
    m = $("mapwrap").getBoundingClientRect(),
    k = $("lowc").getBoundingClientRect();
  if (!ll || !m.height || !k.height) return;
  if (ML) {
    const p = ML.project(ll),
      d = p.y - (m.height - k.height - 18 - 34);
    if (d > 0 && p.y < m.height + 40) ML.panBy([0, d], { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 260 });
    return;
  }
  const s = scale(),
    dot = dots.find(x => x.r.id === r.id),
    d = (py(ll[1]) + ((dot && dot._ky) || 0) * WH - vb.y) * s - (m.height - k.height - 18 - 34);
  if (d > 0 && d < k.height + 80) {
    vb.y += d / s;
    applyVB();
  }
}
/* zamknięcie (bye): zjeżdża w dół od miejsca, w którym puścił palec; przy zamianie na pełną znika od razu */
function lowHide(bye) {
  LOW = false;
  document.body.classList.remove("lowopen");
  const c = $("lowc");
  clearTimeout(lowHide.t);
  if (c && bye && c.style.display === "block" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    c.classList.remove("in");
    c.classList.add("bye");
    void c.offsetWidth;
    c.style.transform = `translateY(${c.offsetHeight + 80}px)`;
    c.style.opacity = "0";
    lowHide.t = setTimeout(() => lowGone(c), 210);
  } else if (c) lowGone(c);
  hkSel();
}
function lowGone(c) {
  c.style.display = "none";
  c.classList.remove("bye");
  c.style.transform = c.style.opacity = "";
}
function lowFull() {
  const id = curId,
    hi = LOWH;
  if (!id) return;
  openSheet1(id);
  if (hi !== null) {
    trvOpen(id, hi);
    TRV.low = true;
  }
}
/* strzałka w pełnym widoku, przeciągnięcie w dół i „wstecz”: do niskiej karty, a gdy jej nie było, zamknięcie */
function sheetBack(v) {
  if (!LWFROM || !$("v-mapa").classList.contains("on")) return closeSheet();
  if (TRV && LOWH !== null) LOWH = TRV.i;
  TRV = null;
  LOW = true;
  LWFROM = false;
  document.body.classList.remove("shopen");
  lowShow(!growOk());
  sheetToLow(v);
}
const starSvg =
  '<svg class="stt" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
/* „Włochy, 56 km tras, do 2504 m” / „Polska, 56 miejsc, byłeś w 4” */
function placeSum(r, ctry) {
  const L = ctry ? r.c.split(",").map(c => esc(tr(cname(c)))) : [];
  if (MODE === "w") {
    if (r.k) L.push(tr(Math.round(r.k) + " km tras"));
    if (r.e) L.push(tr("do " + r.e + " m"));
  } else {
    const n = liveN(r),
      v = visits[r.id],
      d = doneIx(r, v).length;
    L.push(tr(n + " " + plur(n, "cel", "cele", "celów")));
    if (d && !RO) L.push(tr("byłeś w") + " " + d);
  }
  return L.join(", ");
}
const rateHtml = (q, name) =>
  q && q.n ? `<span class="rtg">${starSvg}${name ? `<span class="rgn">${esc(name)}</span>` : ""}<b>${fmtAvg(q.a)}</b> (${q.n})</span>` : "";
/* zimą ocena ośrodka, latem najlepiej oceniony punkt (całe miejsca nie mają ocen) */
function placeRate(r) {
  if (rateOn()) return rateHtml(rateOf(r.id));
  const T = RATEH[r.id] || {},
    k = Object.keys(T)
      .filter(i => T[i] && T[i].n && r.hikes[i] && !r.hikes[i].del)
      .sort((a, b) => T[b].a - T[a].a || T[b].n - T[a].n)[0];
  return k === undefined ? "" : rateHtml(T[k], hkShort(r.hikes[k]));
}
const hkShort = h => h.n.replace(/\s*\([^)]*\)/g, "");
/* rodzaj punktu na mapach: szczyt, jezioro, inne */
const pkKind = h => (hikeNameHgt(h) ? "t" : h.ct === "j" ? "j" : "o");
/* blada grań w rogu niskiej karty: tło, nie wykres (liczba obok jest prawdziwa) */
const lwProfil = m =>
  `<svg class="lwp" viewBox="0 0 220 112" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${
    m === "w"
      ? '<path class="a" d="M0 112L38 78L62 90L108 30L134 60L152 46L220 98V112z"/><path class="b" d="M108 30L134 60L152 46L220 98V112H122L112 76z"/><path class="c" d="M108 30L126 51L116 60L107 50L97 58L90 53z"/>'
      : '<path class="a" d="M0 112L56 76L86 86L136 26L162 48L184 36L220 82V112z"/><path class="b" d="M136 26L162 48L184 36L220 82V112H146L152 68z"/>'
  }</svg>`;
function lowDraw() {
  const r = byId[curId];
  if (!r) return;
  let c = $("lowc");
  if (!c) {
    c = document.createElement("section");
    c.id = "lowc";
    c.innerHTML = `<button type="button" class="lwh"><i class="lwg"></i><span class="lwt"></span><span class="lwz"></span><svg class="ic lwv" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button><div class="lwb"></div><div class="lwq"></div>`;
    $("mapwrap").append(c);
    c.querySelector(".lwh").onclick = () => (lowDrag.on ? 0 : lowGrow());
    c.querySelector(".lwb").onclick = e => {
      const b = e.target.closest("button");
      if (!b) return;
      const was = LOWH === null ? (visits[curId] || {}).s : hkState(curId, LOWH);
      LWASK = b.dataset.s === "v" && was !== "v" ? { k: curId + "|" + LOWH, y: "" } : null;
      if (LOWH === null) statusTap(b.dataset.s);
      else if (b.dataset.s === "v") toggleHike(LOWH);
      else togglePlanHike(LOWH);
    };
    lowAskBind(c);
    lowDrag(c);
  }
  const h = LOWH === null ? null : r.hikes[LOWH],
    v = visits[r.id],
    st = h ? hkState(r.id, LOWH) : v ? v.s : "",
    key = MODE + r.id;
  if (c.dataset.k !== key) {
    c.dataset.k = key;
    const p = c.querySelector(".lwp");
    if (p) p.remove();
    c.insertAdjacentHTML("afterbegin", lwProfil(MODE));
  }
  const fr = h ? hikeWho(r, LOWH) : RO ? [] : friendsAt(r.id),
    q = h ? (RATEH[r.id] || {})[LOWH] : null,
    rate = h ? rateHtml(q) : placeRate(r),
    df = h ? Math.max(0, DIFF.indexOf(h.d)) : 0,
    sum = h
      ? `${h.d ? `<i class="ddot d${df}"></i>` : ""}${[h.d && tr(h.d), h.t].filter(Boolean).map(esc).join(", ")}`
      : MODE === "w"
        ? r.k
          ? tr(Math.round(r.k) + " km tras")
          : esc(tr(cname(r.c.split(",")[0])))
        : placeSum(r),
    hg = h ? hikeNameHgt(h) : MODE === "w" ? r.e : 0;
  c.querySelector(".lwz").textContent = hg ? hg + " m" : "";
  c.querySelector(".lwt").innerHTML = `<b class="lwn">${esc(h ? (hg ? h.n.replace(/\s*\(\d{3,4}\s?m\)/, "") : h.n) : r.n)}</b><span class="lwm">${sum}</span>${
    rate || fr.length
      ? `<span class="lwr">${rate}${
          fr.length
            ? `<span class="lwf" role="img" aria-label="${esc(tr("Znajomi"))}: ${fr.map(x => "@" + esc(x.u)).join(", ")}">${fr
                .slice(0, 4)
                .map((x, i) => `<i class="c${i}">${esc(x.u.charAt(0).toUpperCase())}</i>`)
                .join("")}${fr.length > 4 ? `<i class="c4">+${fr.length - 4}</i>` : ""}</span>`
            : ""
        }</span>`
      : ""
  }`;
  const B = (s, ic, t) => `<button type="button" data-s="${s}" class="${st === s ? "on" : ""}" aria-pressed="${st === s}">${ic} ${tr(t)}</button>`;
  c.querySelector(".lwb").innerHTML = RO ? "" : B("v", CHK, "Byłem") + B("p", IC.plan, "Planuję");
  lowAsk(c, r, st);
}
/* po „Byłem”: kiedy i jak było, dwa niskie rzędy do pominięcia (znikają z kartą). Zimą sezon (rok bez miesiąca = sezon kończący się w tym roku,
   bieżący sezon = bieżący miesiąc), latem rok; ośrodek i całe miejsce → stays, punkt huba → hd[i] / hr[i] */
let LWASK = null;
function lowAsk(c, r, st) {
  const box = c.querySelector(".lwq"),
    on = !RO && LWASK && LWASK.k === r.id + "|" + LOWH && st === "v";
  box.hidden = !on;
  if (!on) return (box.innerHTML = "");
  const now = new Date(),
    v = visits[r.id],
    Y = now.getFullYear() + (MODE === "w" && now.getMonth() >= 6 ? 1 : 0),
    lab = y => (MODE === "w" ? String(y - 1).slice(2) + "/" + String(y).slice(2) : String(y)),
    L = [Y, Y - 1, Y - 2],
    old = LWASK.y && !L.includes(+LWASK.y),
    star = LOWH !== null || rateOn(),
    n = LOWH !== null ? (v.hr || {})[LOWH] || 0 : v.r || 0;
  box.innerHTML = `<div class="lwqr"><span>${tr("Kiedy?")}</span>${L.map(y => `<button type="button" data-y="${y}" aria-pressed="${+LWASK.y === y}">${lab(y)}</button>`).join("")}<label class="lwqo${old ? " on" : ""}">${old ? lab(+LWASK.y) : tr("Dawniej")}<select aria-label="${tr("Dawniej")}"><option value=""></option>${Array.from({ length: 40 }, (_, i) => `<option value="${Y - 3 - i}"${+LWASK.y === Y - 3 - i ? " selected" : ""}>${lab(Y - 3 - i)}</option>`).join("")}</select></label></div>${
    star
      ? `<div class="lwqr"><span>${tr("Jak było?")}</span><span class="lwqs">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-r="${i}" class="${n >= i ? "on" : ""}" aria-label="${i}/5">${starSvg}</button>`).join("")}</span></div>`
      : ""
  }`;
}
function lowAskBind(c) {
  const box = c.querySelector(".lwq"),
    setY = y => {
      const v = visits[curId],
        q = LWASK;
      if (!v || !q) return;
      const off = +q.y === +y;
      if (LOWH !== null) {
        v.hd = v.hd || {};
        if (off) delete v.hd[LOWH];
        else v.hd[LOWH] = String(y);
      } else {
        const at = q.st ? v.stays.findIndex(x => x.y === q.st.y && x.m === q.st.m && !x.d) : -1;
        if (at >= 0) v.stays.splice(at, 1);
        q.st = null;
        if (!off) {
          const now = new Date(),
            cur = MODE === "w" && +y === now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
          q.st = cur ? { y: String(now.getFullYear()), m: String(now.getMonth() + 1).padStart(2, "0") } : { y: String(y), m: "" };
          v.stays = sortStays([...(v.stays || []), q.st]);
        }
      }
      q.y = off ? "" : String(y);
      scheduleSave();
      renderAll();
      renderSheet();
    };
  box.addEventListener("click", e => {
    const b = e.target.closest("button"),
      v = visits[curId];
    if (!b || !v) return;
    if (b.dataset.y) return setY(b.dataset.y);
    const n = +b.dataset.r;
    if (LOWH !== null) return setHikeRating(LOWH, n);
    v.r = v.r === n ? 0 : n;
    scheduleSave();
    renderAll();
    renderSheet();
  });
  box.addEventListener("change", e => e.target.value && setY(e.target.value));
}
const CHK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
/* niska karta rośnie w pełną: pełna zaczyna w miejscu niskiej, jedzie za palcem 1:1 i przenika się z nią; po puszczeniu decyduje prędkość albo połowa drogi.
   Komputer i „ogranicz ruch”: pełna otwiera się od razu */
let GROW = null;
const growOk = () => !document.body.classList.contains("wide") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
function growStart() {
  const c = $("lowc"),
    top = c.getBoundingClientRect().top,
    sh = $("sheet"),
    bg = $("sheetbg");
  c.style.transform = "";
  c.classList.remove("in");
  lowFull();
  c.style.display = "block"; // zostaje pod spodem na czas ruchu
  sh.classList.remove("open");
  sh.style.animation = bg.style.animation = "none";
  GROW = { c, sh, bg, from: Math.max(1, top - sh.getBoundingClientRect().top) };
  growSet(0);
}
function growSet(p) {
  const { sh, bg, from } = GROW;
  sh.style.transform = `translateY(${from * (1 - p)}px)`;
  sh.style.opacity = Math.min(1, p * 4);
  bg.style.opacity = p;
}
/* czas dojazdu karty z prędkości palca (v w px/ms): szybki ruch domyka szybko, wolny i stuknięcie jak dotąd 0,26 s */
const swingMs = (dist, v) => Math.round(Math.max(160, Math.min(260, Math.abs(v) > 0.05 ? (1.6 * Math.abs(dist)) / Math.abs(v) : 260)));
function growEnd(open, v) {
  if (!GROW) return;
  const { c, sh, bg, from } = GROW;
  GROW = null;
  if (!open) return sheetBack(v); // rozmyślony: z miejsca, w którym puścił palec, wraca do niskiej
  const ms = swingMs(new DOMMatrix(getComputedStyle(sh).transform).m42, v || 0);
  sh.style.transition = `transform ${ms}ms cubic-bezier(.2,.8,.3,1), opacity .18s`;
  bg.style.transition = `opacity ${ms}ms`;
  sh.style.transform = `translateY(0)`;
  sh.style.opacity = bg.style.opacity = "1";
  setTimeout(() => {
    if (!LOW) c.style.display = "none";
    sheetClean();
  }, ms + 20);
}
function sheetClean() {
  const sh = $("sheet"),
    bg = $("sheetbg");
  sh.style.transition = sh.style.transform = sh.style.opacity = sh.style.animation = "";
  bg.style.transition = bg.style.opacity = bg.style.animation = "";
}
function lowGrow() {
  if (!growOk()) return lowFull();
  growStart();
  requestAnimationFrame(() => requestAnimationFrame(() => growEnd(true)));
}
/* pełna karta zjeżdża w dół w miejsce niskiej (która jest już pod spodem) i się z nią przenika */
function sheetToLow(v) {
  const sh = $("sheet"),
    bg = $("sheetbg"),
    c = $("lowc");
  if (sh.style.display !== "block" || !growOk() || !c.offsetParent) return sheetOut();
  const now = new DOMMatrix(getComputedStyle(sh).transform).m42,
    to = c.getBoundingClientRect().top - (sh.getBoundingClientRect().top - now);
  sh.classList.remove("open");
  sh.classList.add("out", "tolow");
  bg.classList.add("tolow");
  sh.style.animation = bg.style.animation = "none";
  const ms = swingMs(to - now, v || 0);
  sh.style.transition = `transform ${ms}ms cubic-bezier(.3,.7,.3,1), opacity ${Math.round(ms * 0.7)}ms ${Math.round(ms * 0.3)}ms`;
  bg.style.transition = `opacity ${ms}ms`;
  requestAnimationFrame(() => {
    sh.style.transform = `translateY(${to}px)`;
    sh.style.opacity = bg.style.opacity = "0";
  });
  clearTimeout(closeSheet._t);
  closeSheet._t = setTimeout(() => {
    sh.style.display = bg.style.display = "none";
    sh.classList.remove("out", "tolow");
    bg.classList.remove("tolow");
    sheetClean();
  }, ms + 30);
}
/* przeciągnięcie: w górę pełny widok za palcem, w dół zamknięcie; zwykłe stuknięcie w nagłówek też otwiera */
function lowDrag(c) {
  let g = null;
  /* za krótkie pociągnięcie: karta opada na miejsce, a nie przeskakuje */
  const home = () => {
    c.style.transition = "transform .2s cubic-bezier(.2,.8,.3,1)";
    c.style.transform = "";
    clearTimeout(home.t);
    home.t = setTimeout(() => (c.style.transition = ""), 220);
  };
  c.addEventListener("pointerdown", e => {
    clearTimeout(home.t);
    c.style.transition = "";
    lowDrag.on = false;
    if (e.button || GROW || e.target.closest(".lwb,.lwq")) return;
    g = { y: e.clientY, id: e.pointerId, d: 0, v: 0, t: e.timeStamp, ly: e.clientY, grow: false };
  });
  addEventListener("pointermove", e => {
    if (!g || e.pointerId !== g.id) return;
    g.d = e.clientY - g.y;
    if (Math.abs(g.d) < 8 && !lowDrag.on) return;
    lowDrag.on = true;
    const dt = e.timeStamp - g.t;
    if (dt > 8) {
      g.v = (e.clientY - g.ly) / dt;
      g.t = e.timeStamp;
      g.ly = e.clientY;
    }
    if (!g.grow && g.d < 0 && growOk() && LOW) {
      g.grow = true;
      growStart();
    }
    if (g.grow) return GROW && growSet(Math.min(1, Math.max(0, -g.d / GROW.from)));
    c.classList.remove("in");
    c.style.transform = `translateY(${g.d < 0 ? g.d * 0.5 : g.d}px)`;
  });
  const end = e => {
    if (!g || e.pointerId !== g.id) return;
    const { d, v, grow } = g;
    g = null;
    if (!lowDrag.on) return;
    setTimeout(() => (lowDrag.on = false), 60);
    if (grow) return GROW && growEnd(e.type !== "pointercancel" && (v < -0.35 || (-d > GROW.from / 2 && v < 0.35)), v);
    if (e.type === "pointercancel" || !LOW) return home();
    if (d < -36) lowFull();
    else if (d > 44) closeSheet();
    else home();
  };
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
}
addEventListener("keydown", e => {
  if (e.key === "Escape" && LOW && !document.querySelector("#msrch,#fabw.open")) closeSheet();
});
/* „Byłem” / „Planuję”: wybór albo zdjęcie zaznaczenia (dane czekają w ARCH, „Cofnij” przywraca od razu) */
async function statusTap(s) {
  const v = visits[curId];
  if (!v || s !== v.s) {
    setStatus(curId, s);
    return renderSheet();
  }
  const bk = JSON.parse(JSON.stringify(v)),
    bid = curId,
    V = MODE === "w" ? "w" : "s";
  arPlace(bid, v);
  delete visits[curId];
  scheduleSave();
  renderAll();
  renderSheet();
  const hiked = Object.keys(bk.done || {}).length;
  (hiked ? undoBar : toastUndo)(hiked ? "Odznaczono" : "Usunięto z mapy", () => {
    (V === "w" ? wVisits : sVisits)[bid] = bk;
    if (ARCH[arKey(bid, V)]) delete ARCH[arKey(bid, V)].e;
    arTidy(bid, V);
    scheduleSave();
    renderAll();
    if (curId === bid) renderSheet();
  });
}
/* poświata wybranego punktu huba na dokładnej mapie */
function hkSel() {
  if (!ML) return;
  try {
    if (ML.getLayer("hk-s"))
      ML.setFilter("hk-s", ["all", ["==", ["get", "r"], (LOW && LOWH !== null && curId) || ""], ["==", ["get", "k"], LOWH === null ? -1 : LOWH]]);
  } catch (e) {}
}

/* ---------- „wstecz” w przeglądarce: jeden mechanizm dla wszystkiego, co się otwiera ----------
   lwLayers() mówi, co jest teraz otwarte (od spodu do wierzchu), i czym zamknąć każdą warstwę. Historia ma na każdą warstwę jeden wpis {lw: 1, 2…}; dokłada je i zdejmuje tylko lwSync, z opóźnieniem. „Wstecz” zdejmuje warstwy z wierzchu, aż zostanie ich tyle, ile wpisów. Nowe okno: dopisz je tutaj; nic innego nie rusza historii (wyjątek: Znajomi, openFriends). */
const lwTop = () => (history.state && history.state.lw) || 0;
let DAYOPEN = ""; /* wyjazd otwarty sam na starcie dnia: „wstecz” prowadzi z niego na mapę, nie na listę wyjazdów */
function lwLayers() {
  const tour = $("tour");
  if (tour) return [() => tour._x()]; // przewodnik sam otwiera i zamyka ekrany: liczy się tylko on
  const L = [],
    shown = (id, fn) => {
      const e = $(id);
      if (e && e.style.display && e.style.display !== "none") L.push(fn || (() => e._x()));
    },
    has = (sel, fn) => {
      const e = document.querySelector(sel);
      if (e) L.push(fn || (() => e._x()));
    };
  if (!RO) {
    if (tripOpen && show._t === "wyjazdy" && (DAYOPEN === tripOpen || !document.body.classList.contains("wide")))
      L.push(
        DAYOPEN === tripOpen
          ? () => {
              DAYOPEN = tripOpen = "";
              renderTrips();
              show("mapa");
              navMark("mapa");
            }
          : () => $("tback") && $("tback").click() // otwarty wyjazd → lista wyjazdów
      );
    if (show._t === "pakowanie" && PACKS.some(x => x.id === packOpen)) L.push(() => $("pkback") && $("pkback").click());
    if (MSBACK && $("msrch") && show._t !== "mapa")
      L.push(() => {
        MSBACK = false;
        show("mapa");
        navMark("mapa");
      });
  }
  has("body.mfull", () => {
    document.body.classList.remove("mfull");
    setTimeout(() => dispatchEvent(new Event("resize")), 60);
  });
  if (TR && show._t === "mapa") L.push(trEnd); // „wstecz” kończy układanie trasy, a nie aplikację
  if (!RO && curId) {
    /* pełny widok otwarty z niskiej karty wraca do niej, dopiero potem mapa */
    L.push(closeSheet);
    if (!LOW && LWFROM) L.push(sheetBack);
    if (TRV && !TRV.low) L.push(trvClose);
  }
  has(".view.on #msrch:not(.out)");
  has("body.meopen #v-mapa.on", meClose);
  has("#fabw.open", fabClose);
  has("#tappick");
  const ov = $("acctov");
  if (ov && ov.classList.contains("in") && ov.style.display !== "none") {
    L.push(closeAccount);
    if (SETBK) L.push(closeAccount); // okno otwarte z ustawień: najpierw wraca do nich
    if (ov.querySelector(":scope>.okpick")) L.push(closeAccount); // wybór okładki: najpierw wraca do edycji
    if (AI.rb && ov.querySelector(".rtv,.rtc,.outf")) L.push(closeAccount); // trasa albo formularz z czatu
  }
  shown("shareov");
  if (PC.open) L.push(closePerson);
  has(".trvz");
  shown("nickpop", hideNickPop);
  has("#appdlg");
  has("body > .ddm:not(.gh)", ddClose);
  has("#modepop");
  has("#sos");
  return L;
}
let lwT = 0,
  lwPop = 0;
function lwSync() {
  clearTimeout(lwT);
  lwT = setTimeout(() => {
    lwT = 0;
    if (lwPop) return lwSync();
    const want = lwLayers().length;
    let top = lwTop();
    try {
      if (top > want) {
        lwPop = 1;
        setTimeout(() => (lwPop = 0), 600);
        history.go(want - top);
      } else for (; top < want;) history.pushState({ lw: ++top }, "");
    } catch (e) {}
  }, 80);
}
/* cofnięty wpis może mieć adres zakładki sprzed otwarcia okna: bez poprawki hashchange (15) przerzuciłby na nią */
const lwHash = () => {
  if (!RO && show._t && location.hash !== "#" + show._t) history.replaceState(history.state, "", "#" + show._t);
};
addEventListener("popstate", () => {
  if (lwPop) {
    lwPop = 0;
    lwHash();
    return lwSync();
  }
  const top = lwTop();
  let L = lwLayers(),
    shut = false;
  while (L.length > top) {
    const n = L.length;
    L.pop()();
    shut = true;
    L = lwLayers();
    if (L.length >= n) break;
  }
  if (shut) lwHash();
  lwSync();
});
/* okna pojawiają się w wielu miejscach kodu: zamiast wołać lwSync w każdym, patrzymy na dzieci <body> i ich klasy/widoczność */
{
  const opt = { attributes: true, attributeFilter: ["class", "style"] },
    ids = ["acctov", "shareov", "pcbg", "nickpop", "fabw", "sheet"],
    mo = new MutationObserver(recs => {
      recs.forEach(r => r.addedNodes.forEach(n => ids.includes(n.id) && mo.observe(n, opt)));
      if (!lwT && lwLayers().length !== lwTop()) lwSync();
    });
  mo.observe(document.body, { childList: true, ...opt });
  ids.forEach(id => $(id) && mo.observe($(id), opt));
}
/* po przeładowaniu strony nic nie jest otwarte */
if (lwTop()) history.replaceState(null, "", location.href);

/* ---------- mapa u góry pełnego widoku: teren, drogi i miejscowości z podkładu 14d, na tym trasy (zima) albo szlaki i punkty (lato) ---------- */
let MINI = null;
/* zdjęta mapka czeka chwilę na następne miejsce: nowa karta dostaje ją z gotową grafiką (kontekst i shadery), zamiast budować mapę od zera.
   Zawsze najwyżej jedna; znika po 45 s, przy chowaniu aplikacji, na słabym telefonie od razu */
let MMOLD = null;
function miniDrop() {
  const M = MINI;
  MINI = null;
  if (M && M.map) {
    mmFree();
    if (M.h && M.ok && !document.hidden && !liteLevel() && !(navigator.deviceMemory < 4)) {
      mmClean(M);
      MMOLD = { map: M.map, h: M.h, box: M.el.querySelector(".mmbox"), t: setTimeout(mmFree, 45000) };
    } else M.map.remove();
  }
  m3mSync();
}
function mmFree() {
  const o = MMOLD;
  MMOLD = null;
  if (!o) return;
  clearTimeout(o.t);
  o.map.remove();
}
document.addEventListener("visibilitychange", () => document.hidden && mmFree());
/* wszystko, co poprzednie miejsce podpięło do mapy: zdarzenia i znaczniki */
function mmTrack(map) {
  const h = [];
  ["on", "once"].forEach(k => {
    const f = map[k];
    map[k] = function (...a) {
      if (typeof a[a.length - 1] === "function") h.push(a);
      return f.apply(this, a);
    };
  });
  return h;
}
function mmClean(M) {
  const map = M.map;
  map.stop();
  if (M.pin) M.pin.remove();
  M.h.splice(0).forEach(a => map.off(...a));
  if (map.m3mk) map.m3mk.clear();
  map.lfOn = map.lfSig = false;
}
/* mapka po poprzednim miejscu z nowym stylem i kadrem albo null */
function mmTake(M, box, st, D, cam) {
  const o = MMOLD;
  MMOLD = null;
  if (!o) return null;
  clearTimeout(o.t);
  const map = o.map;
  try {
    if (!cam || map.painter.context.gl.isContextLost()) throw 0;
    M.h = o.h;
    box.replaceWith(o.box);
    map.setTerrain(null);
    map.resize();
    map.setStyle(st, { diff: false });
    map.jumpTo({ ...map.cameraForBounds(D.b, { padding: cam.pad, maxZoom: 13, bearing: cam.dir }), bearing: cam.dir, pitch: 60 });
    return map;
  } catch (e) {
    if (o.box.isConnected) o.box.replaceWith(box);
    map.remove();
    return null;
  }
}
/* ekran wczytywania mapki: krajobraz 3D z trójkątów wyrasta rzędami z płaskiego terenu, potem po graniach przechodzi światło, aż mapa będzie gotowa.
   Rzędy animuje samo transform/opacity, więc ruch nie staje, gdy telefon buduje mapę. Kształt zależy od miejsca (id) */
function mmHill(id) {
  const light = document.body.classList.contains("light"),
    W = MODE === "w",
    C = 18,
    N = 10;
  let sd = 7;
  for (const c of id) sd = (sd * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0), sd / 4294967296),
    top = [0.5 + (rnd() - 0.5) * 0.16, 3, 1, 0.17],
    P = [top, [top[0] - 0.27 - rnd() * 0.06, 2, 0.58, 0.15], [top[0] + 0.26 + rnd() * 0.07, 3, 0.66, 0.16], [0.02, 4, 0.5, 0.17], [0.98, 5, 0.45, 0.17]],
    /* wysokość 0–1: ostre stożki i trochę nierówności */
    V = Array.from({ length: N + 1 }, (_, j) =>
      Array.from({ length: C + 1 }, (_, i) => {
        const u = i / C + (i && i < C ? (rnd() - 0.5) * 0.022 : 0),
          t = j / N,
          h = Math.max(...P.map(([x, z, a, w]) => a * Math.pow(Math.max(0, 1 - Math.hypot((u - x) / w, (j - z) / 3.4) * 0.62), 1.5))) + rnd() * 0.06;
        return { x: 200 + (u - 0.5) * 470 * (1 + 0.5 * t), b: 168 + 172 * Math.pow(t, 1.25), h, u, j };
      })
    );
  V.flat().forEach(v => (v.y = v.b - v.h * 124));
  const pal = W
      ? light
        ? ["#b9cde4", "#cfdeee", "#e6eff8", "#ffffff"]
        : ["#2b4066", "#3c5580", "#6480ab", "#a9c0e0"]
      : light
        ? ["#7fa968", "#9cb678", "#b3a68f", "#ffffff"]
        : ["#2f4a35", "#435a3f", "#625d56", "#b7bdc9"],
    rgb = q => [1, 3, 5].map(k => parseInt(q.slice(k, k + 2), 16)),
    tri = (a, b, c) => {
      const h = (a.h + b.h + c.h) / 3,
        [p, q, r] = [a, b, c].map(v => [v.u * 5, v.h * 1.5, v.j * 0.36]),
        d = [0, 1, 2].map(k => q[k] - p[k]),
        e = [0, 1, 2].map(k => r[k] - p[k]);
      let n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
      const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1) || 1;
      const lit = Math.max(0, (-0.62 * n[0] + 0.66 * n[1] + 0.42 * n[2]) / l),
        k = 0.56 + 0.56 * lit,
        f = rgb(pal[h > 0.6 ? 3 : h > 0.4 ? 2 : h > 0.2 ? 1 : 0]).map((x, c) => Math.min(255, Math.round(x * (k + (1 - Math.min(1, k)) * [0, 0.12, 0.34][c]))));
      const fill = `rgb(${f})`;
      return `<path d="M${[a, b, c].map(v => v.x.toFixed(1) + " " + v.y.toFixed(1)).join("L")}z" fill="${fill}" stroke="${fill}"/>`;
    };
  let h = "";
  for (let j = 0; j < N; j++) {
    const A = V[j],
      B = V[j + 1];
    /* zasłona pod rzędem: w czasie wyrastania między rzędami nie prześwituje niebo */
    const low = rgb(pal[0]).map(x => Math.round(x * 0.8));
    let f = `<path d="M${B.map(v => v.x.toFixed(1) + " " + (v.y - 1).toFixed(1)).join("L")}L${B[C].x.toFixed(1)} ${B[0].b.toFixed(1)}L${B[0].x.toFixed(1)} ${B[0].b.toFixed(1)}z" fill="rgb(${low})"/>`;
    for (let i = 0; i < C; i++)
      f += (i + j) % 2 ? tri(A[i], A[i + 1], B[i]) + tri(A[i + 1], B[i + 1], B[i]) : tri(A[i], A[i + 1], B[i + 1]) + tri(A[i], B[i + 1], B[i]);
    const vb = `viewBox="0 0 400 340" preserveAspectRatio="xMidYMax slice"`;
    h += `<span style="transform-origin:50% ${((B[0].b / 340) * 100).toFixed(1)}%;animation-delay:${(0.08 + j * 0.07).toFixed(2)}s"><svg ${vb}>${f}</svg><svg ${vb} class="g" style="animation-delay:${(1.5 + (N - j) * 0.13).toFixed(2)}s"><path d="M${A.map(v => v.x.toFixed(1) + " " + v.y.toFixed(1)).join("L")}"/></svg></span>`;
  }
  return `<span class="mmload" aria-hidden="true"><svg viewBox="0 0 400 340" preserveAspectRatio="xMidYMax slice"><path d="M-200 168H600V340H-200z" fill="rgb(${rgb(pal[0]).map(x => Math.round(x * 0.8))})"/></svg>${h}</span>`;
}
function placeMap(r, hi = null) {
  const key = [r.id, MODE, document.body.classList.contains("light"), LANG].join("|");
  if (!MINI || MINI.key !== key) {
    miniDrop();
    const el = document.createElement("button"),
      M = { key, r, el, map: null };
    el.type = "button";
    el.className = "minimap";
    el.setAttribute("aria-label", tr("Otwórz mapę"));
    el.innerHTML = `${mmHill(r.id)}<span class="mmbox"></span><span class="mmat">© OpenFreeMap, OpenMapTiles, OpenStreetMap</span>`;
    el.onclick = () => {
      flyPlace(curId); // jedna mapa w całej aplikacji: główna, przybliżona na to miejsce
    };
    M.hi = hi;
    MINI = M;
    mmShow(M);
    /* pobieranie rusza od razu, rysowanie dopiero po animacji karty */
    mlLoad().catch(() => {});
    hkStyleLoad().catch(() => {});
    /* dopiero po wjechaniu karty, żeby animacja była płynna */
    setTimeout(() => MINI === M && pmStart(M, el.querySelector(".mmbox"), false), 300);
  } else {
    pmMarks();
    if (MINI.hi !== hi) {
      MINI.hi = hi;
      const M = MINI;
      if (M.fit) setTimeout(() => M.fit(900), 60);
    }
  }
  requestAnimationFrame(() => MINI && MINI.map && MINI.map.resize());
  return MINI.el;
}
/* ostatni widok mapki 3D zapamiętany jako obraz: przy kolejnym wejściu widać go od razu, a żywa mapa wczytuje się pod spodem.
   Zostaje po aktualizacji aplikacji (sw.js ma "sht-mm" na liście) */
const mmKey = M => "/mm4/" + encodeURIComponent(M.key); // zmiana wyglądu mapki = następna cyfra, stare obrazy znikają same
async function mmShow(M) {
  try {
    const hit = await (await caches.open("sht-mm")).match(mmKey(M));
    if (!hit || MINI !== M || M.done) return;
    const img = new Image();
    img.className = "mmpost";
    img.alt = "";
    img.src = URL.createObjectURL(await hit.blob());
    img.onload = () => URL.revokeObjectURL(img.src);
    if (!M.done) M.el.querySelector(".mmbox").after(img);
  } catch (e) {}
}
/* mapa gotowa: pokaż ją łagodnie zamiast ekranu wczytywania (mmShown), potem zapisz świeży obraz (najwyżej 30 miejsc) */
const mmShown = M => M.el && M.el.classList.add("on");
function mmKeep(M, map, save) {
  M.done = true;
  mmShown(M);
  const img = M.el.querySelector(".mmpost");
  if (img) {
    img.classList.add("out");
    setTimeout(() => img.remove(), 300);
  }
  if (!save) return;
  /* odczyt obrazu chwilę później, żeby nie przyciął pojawienia się mapy */
  setTimeout(() => MINI === M && M.hi == null && mmSnap(M, map), 1500);
}
function mmSnap(M, map) {
  map.once("render", () =>
    map.getCanvas().toBlob(
      async b => {
        try {
          if (!b) return;
          const c = await caches.open("sht-mm");
          await c.delete(mmKey(M));
          await c.put(mmKey(M), new Response(b));
          const K = await c.keys();
          await Promise.all(K.slice(0, -30).map(k => c.delete(k)));
        } catch (e) {}
      },
      "image/jpeg",
      0.82
    )
  );
  map.triggerRepaint();
}
async function pmStart(M, box, live) {
  try {
    await mlLoad();
    const C = mlStyle.C,
      [st, D] = await Promise.all([mlDetailStyle(), MODE === "w" ? pmRuns(M.r) : pmGeo(M.r)]);
    if (MODE === "s") D.tr = pmTrails(D.b);
    if (C) mlStyle.C = C;
    if (!live && SHUNTIL > Date.now()) await new Promise(r => setTimeout(r, SHUNTIL - Date.now()));
    if (!box.isConnected && MINI !== M) return;
    st.layers.forEach(l => {
      if (/^label_(city|town)/.test(l.id)) l.minzoom = 8;
      if (l.type === "symbol") l.paint = { ...l.paint, "text-opacity": 1 };
    });
    /* teren 3D; bez WebGL2, przy oszczędzaniu danych i w większej mapie zostaje płaska */
    const d3 = !live && window.WebGL2RenderingContext && !(navigator.connection || {}).saveData,
      pad = { top: 66, bottom: 112, left: 34, right: 34 };
    const dir = d3 && (MODE === "w" ? D.up : m3Dir(M.r));
    if (d3) {
      m3Style(st, M.r.y, 1.5);
      /* mapka u góry karty: teren z ok. 4× mniejszej liczby kafelków, żeby pokazała się szybciej (duże okno ma pełny) */
      st.sources.dem3 = { ...st.sources.dem3, tileSize: 512, maxzoom: 10 };
    }
    const old = live ? null : mmTake(M, box, st, D, d3 && { pad, dir }),
      map = (M.map =
        old ||
        new maplibregl.Map({
          container: box,
          style: st,
          bounds: D.b,
          fitBoundsOptions: { padding: live ? 40 : pad, maxZoom: d3 ? 13 : 14, ...(d3 ? { bearing: dir } : {}) },
          ...(d3 ? { bearing: dir, pitch: 60, maxPitch: 75, pixelRatio: Math.min(devicePixelRatio || 1, 1.5) } : {}),
          interactive: live,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          attributionControl: live ? { compact: true } : false
        }));
    if (!live && !old) M.h = mmTrack(map);
    if (live) {
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    }
    map.on("style.load", () => {
      M.ok = true;
      if (d3) m3Hide(map);
      (MODE === "w" ? pmWinter : pmSummer)(map, M.r, D);
      if (D.tr) pmLate(map, D, () => (live ? pmBig : MINI) === M);
      pmMarks();
      if (!d3) map.once("idle", () => mmShown(M));
      else setTimeout(() => mmShown(M), 8000); // słaba sieć: nie trzymaj ekranu wczytywania w nieskończoność
      if (d3) {
        /* cały obszar w kadrze (M.cam), a na stronie szczytu przelot do niego i z powrotem */
        M.fit = ms => {
          if (MINI !== M || !M.cam) return;
          const h = M.hi != null && M.r.hikes[M.hi],
            t = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms;
          if (M.pin) M.pin.remove();
          M.pin = null;
          if (!h || !h.ll) return m3Fly(map, M.cam.ll, M.cam, {}, t, () => MINI === M && M.hi == null);
          const e = document.createElement("div");
          e.className = "m3p on nolab";
          e.innerHTML = "<i></i>";
          M.pin = new maplibregl.Marker({ element: e, anchor: "bottom" }).setLngLat(h.ll).addTo(map);
          m3Reg(M.pin);
          m3Fly(map, h.ll, { zoom: 12.2, pitch: 60 }, { top: 80, bottom: 90 }, t, () => MINI === M && M.hi != null);
        };
        m3Fit(map, D.p, pad);
        let bad = false;
        map.on("error", () => (bad = true));
        Promise.resolve(D.tr).then(() =>
          setTimeout(() => {
            if (MINI !== M) return;
            map.once("idle", () => MINI === M && mmKeep(M, map, !bad && M.hi == null));
            map.triggerRepaint();
          })
        );
        /* wysokości są znane dopiero po wczytaniu terenu */
        map.once("idle", () => {
          if (MINI !== M) return;
          m3Fit(map, D.p, pad);
          const c = map.getCenter();
          M.cam = { ll: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), elev: map.getCenterElevation() };
          if (M.hi != null) M.fit(1000);
        });
      }
    });
  } catch (e) {
    M.el.classList.add("off");
  }
}
/* zakres: skrajne punkty z zapasem, nie mniejszy niż ok. 2 km */
function pmBox(L, r) {
  const P = L.length ? L : [[r.x, r.y]],
    X = P.map(p => p[0]),
    Y = P.map(p => p[1]),
    c = [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Y) + Math.max(...Y)) / 2],
    w = Math.max(0.016, (Math.max(...X) - Math.min(...X)) / 2),
    h = Math.max(0.011, (Math.max(...Y) - Math.min(...Y)) / 2);
  return [
    [c[0] - w, c[1] - h],
    [c[0] + w, c[1] + h]
  ];
}
/* największy zwarty obszar tras (przerwa do ok. 2 km): odległa grupka dopisana do ośrodka nie psuje kadru */
function pmBlok(F) {
  const G = new Map();
  F.forEach((f, i) =>
    f.geometry.coordinates.forEach(p => {
      const k = Math.floor(p[0] / 0.014) + "_" + Math.floor(p[1] / 0.01);
      (G.get(k) || G.set(k, new Set()).get(k)).add(i);
    })
  );
  const seen = new Set();
  let best = new Set();
  for (const k0 of G.keys()) {
    if (seen.has(k0)) continue;
    const q = [k0],
      S = new Set();
    seen.add(k0);
    while (q.length) {
      const k = q.pop(),
        [x, y] = k.split("_").map(Number);
      G.get(k).forEach(i => S.add(i));
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++) {
          const n = x + a + "_" + (y + b);
          if (G.has(n) && !seen.has(n)) (seen.add(n), q.push(n));
        }
    }
    if (S.size > best.size) best = S;
  }
  return best.size >= F.length * 0.45 ? F.filter((f, i) => best.has(i)) : F;
}
async function pmRuns(r) {
  const F = await psNear(r),
    own = F.filter(f => f.properties.k && f.properties.k.startsWith(r.id.slice(0, 8) + "|")),
    loc = pmBlok(own.length ? own : F.filter(f => Math.hypot((f.geometry.coordinates[0][0] - r.x) * 0.7, f.geometry.coordinates[0][1] - r.y) < 0.03)),
    b = pmBox(
      loc.flatMap(f => f.geometry.coordinates),
      r
    ),
    [px0, py0] = [b[1][0] - b[0][0], b[1][1] - b[0][1]],
    inB = p => p[0] > b[0][0] - px0 && p[0] < b[1][0] + px0 && p[1] > b[0][1] - py0 && p[1] < b[1][1] + py0;
  /* p: skrajne punkty tras, żeby pochylona mapa zmieściła cały ośrodek */
  const P = loc.flatMap(f => f.geometry.coordinates),
    by = [p => p[0], p => p[1], p => p[0] + p[1], p => p[0] - p[1]].map(k => P.slice().sort((a, b) => k(a) - k(b)));
  return {
    own: own.length ? own : loc,
    b,
    p: P.length ? by.flatMap(L => [L[0], L[L.length - 1]]) : [[r.x, r.y]],
    up: m3Up(loc, r),
    f: F.filter(f => inB(f.geometry.coordinates[0]))
  };
}
const PM_COL = ["match", ["get", "c"], 0, "#2fae66", 1, "#2b72e0", 2, "#e0392f", 3, "#1c2430", "#8a93a3"],
  pmW = (a, b) => ["interpolate", ["linear"], ["zoom"], 9, a, 14, b],
  pmTop = map => (map.getStyle().layers.find(l => l.type === "symbol") || {}).id;
function pmLine(map, id, src, color, width, filter, extra) {
  map.addLayer(
    {
      id,
      type: "line",
      source: src,
      ...(filter ? { filter } : {}),
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": color, "line-width": width, ...extra }
    },
    pmTop(map)
  );
}
function pmWinter(map, r, D, big) {
  map.addSource("ps", { type: "geojson", data: { type: "FeatureCollection", features: D.f }, tolerance: 0.6 });
  const run = ["==", ["get", "t"], "r"];
  pmLine(map, "pl", "ps", "#5b6880", pmW(0.6, 1.6), ["==", ["get", "t"], "l"]);
  pmLine(map, "pc", "ps", "#ffffff", pmW(1.8, 6), run);
  pmLine(map, "pr", "ps", PM_COL, pmW(1.1, 3.6), run);
  pmLine(map, "pfc", "ps", "#ffffff", pmW(5, 12), psKeyFilter([]));
  pmLine(map, "pf", "ps", PM_COL, pmW(3.2, 8), psKeyFilter([]));
  if (!D.f.length) pmDot(map, r);
  else pmNums(map, D, big);
}
/* numer trasy w kółku w jej kolorze, raz na trasę (środek najdłuższego odcinka, dłuższe trasy mają pierwszeństwo); bez numeru: w dużym oknie nazwa */
const pmNum = p => p.num || ((p.n || "").match(/^\[?(\d{1,3}[a-z]?)(?=[\]\s,./-]|$)/i) || [])[1] || "";
function pmNums(map, D, big) {
  const best = new Map();
  D.f.forEach(f => {
    const p = f.properties,
      c = f.geometry.coordinates;
    if (p.t !== "r") return;
    const n = pmNum(p),
      m = n ? "" : psName(p);
    if (!n && !(big && m)) return;
    let L = 0;
    const d = c.map((q, i) => (i ? (L += Math.hypot((q[0] - c[i - 1][0]) * 0.7, q[1] - c[i - 1][1])) : 0)),
      k = (p.k ? p.k.split("|")[0] : Math.round(c[0][0] * 20) + "," + Math.round(c[0][1] * 20)) + "|" + (n || m) + "|" + p.c;
    if (best.has(k) && best.get(k).properties.l >= L) return;
    const i = Math.max(
        1,
        d.findIndex(x => x >= L / 2)
      ),
      u = (L / 2 - d[i - 1]) / (d[i] - d[i - 1] || 1),
      a = c[i - 1],
      b = c[i] || a;
    best.set(k, {
      type: "Feature",
      properties: { n, m, c: p.c, l: L, q: p.q || "" },
      geometry: { type: "Point", coordinates: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] }
    });
  });
  ["#2fae66", "#2b72e0", "#e0392f", "#1c2430", "#8a93a3"].forEach((c, i) => {
    const g = document.createElement("canvas").getContext("2d");
    g.canvas.width = g.canvas.height = 54;
    g.arc(27, 27, 24, 0, 2 * Math.PI);
    g.fillStyle = c;
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = "#fff";
    g.stroke();
    map.addImage("no" + i, g.getImageData(0, 0, 54, 54), { pixelRatio: 3 });
  });
  map.addSource("nr", { type: "geojson", maxzoom: 11, data: { type: "FeatureCollection", features: [...best.values()] } });
  const light = document.body.classList.contains("light"),
    sort = { "symbol-sort-key": ["-", 0, ["get", "l"]] };
  map.addLayer({
    id: "nm",
    type: "symbol",
    source: "nr",
    minzoom: 11.3,
    filter: ["==", ["get", "n"], ""],
    layout: { ...sort, "text-field": ["get", "m"], "text-font": ["Noto Sans Regular"], "text-size": 11, "text-max-width": 8, "text-padding": 6 },
    paint: { "text-color": light ? "#14223f" : "#e8f0ff", "text-halo-color": light ? "#ffffff" : "#0b1526", "text-halo-width": 1.6 }
  });
  map.addLayer({
    id: "no",
    type: "symbol",
    source: "nr",
    minzoom: 9.4,
    filter: ["!=", ["get", "n"], ""],
    layout: {
      ...sort,
      "icon-image": ["match", ["get", "c"], 0, "no0", 1, "no1", 2, "no2", 3, "no3", "no4"],
      "icon-size": big ? 1.1 : 0.85,
      "icon-padding": big ? 3 : 1,
      "text-field": ["get", "n"],
      "text-font": ["Noto Sans Regular"],
      "text-size": big ? 10.5 : 8
    },
    paint: { "text-color": "#ffffff" }
  });
}
/* w 3D: miejsce w kolizjach pod każdym punktem źródła, tuż pod warstwą „before” (nazwa z podkładu w tym miejscu znika) */
function pmBlk(map, source, before) {
  if (!map.getTerrain()) return;
  if (!map.hasImage("blkp")) map.addImage("blkp", { width: 18, height: 18, data: new Uint8Array(18 * 18 * 4) });
  map.addLayer({ id: "blk-" + source, type: "symbol", source, layout: { "icon-image": "blkp", "icon-allow-overlap": true, "icon-padding": 0 } }, before);
}
function pmDot(map, r) {
  map.addSource("me", { type: "geojson", data: { type: "Point", coordinates: [r.x, r.y] } });
  map.addLayer({
    id: "me",
    type: "circle",
    source: "me",
    paint: {
      "circle-radius": 8,
      "circle-color": isVis(r.id) ? "#17a673" : isPlan(r.id) ? "#f0a92e" : "#4f8ff0",
      "circle-stroke-color": "#fff",
      "circle-stroke-width": 2.2
    }
  });
  pmBlk(map, "me", "me");
}
/* zakres mapy huba: od razu, bez sieci */
function pmGeo(r) {
  const core = m3Core(
    r,
    hkList(r)
      .filter(([h]) => !h.rt)
      .map(([h]) => h.ll)
  );
  return { b: pmBox(core, r), p: core.length ? core : [[r.x, r.y]], f: [] };
}
/* sieć szlaków wokół jednego celu (plan wyjazdu bywa rozrzucony po całych Alpach) */
async function pmTrailsAt(ll, seen) {
  const idx = await tnIdx(),
    cell = v => Math.floor(v / TN_CELL),
    keys = [];
  for (let i = cell(ll[0] - 0.09); i <= cell(ll[0] + 0.09); i++)
    for (let j = cell(ll[1] - 0.06); j <= cell(ll[1] + 0.06); j++) {
      const k = i + "_" + j;
      if (idx.has(k) && !seen.has(k)) (seen.add(k), keys.push(k));
    }
  return (await Promise.all(keys.map(tnCell))).flat();
}
/* sieć szlaków tylko z kafelków pod mapą (najwyżej 9); pliki po 200–400 KB, więc mapa na nie nie czeka i linie dochodzą, gdy są gotowe */
async function pmTrails(b, seen = new Set()) {
  const idx = await tnIdx(),
    cell = v => Math.floor(v / TN_CELL),
    keys = [];
  for (let i = cell(b[0][0]); i <= cell(b[1][0]); i++) for (let j = cell(b[0][1]); j <= cell(b[1][1]); j++) if (idx.has(i + "_" + j)) keys.push(i + "_" + j);
  if (keys.length > 9) return [];
  keys.forEach(k => seen.add(k));
  return (await Promise.all(keys.map(tnCell))).flat();
}
const pmLate = (map, D, ok) =>
  D.tr.then(async f => {
    await m3Still(map);
    if (f.length && ok()) map.getSource("tn")?.setData({ type: "FeatureCollection", features: f });
  });
const PM_PT = ["match", ["get", "s"], "v", "#2f8f2a", "p", "#e8940c", ["match", ["get", "g"], "t", "#7a5a3c", "j", "#2f86bd", "#a98a5f"]];
function pmPts(r) {
  return {
    type: "FeatureCollection",
    features: hkList(r)
      .filter(([h]) => !h.rt)
      .map(([h, k]) => pmPt(r, h, k))
  };
}
function pmPt(r, h, k) {
  const s = hkState(r.id, k),
    d = DIFF.indexOf(h.d);
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: h.ll },
    properties: {
      n: hkShort(h),
      g: pkKind(h),
      s,
      o: (s === "v" ? 0 : 5) + (pkKind(h) === "t" ? 0 : 1),
      no: HKNO.id === r.id ? String(HKNO.m[k] || "") : "",
      nc: s === "v" ? "nv" : "n" + (d < 0 ? 1 : d)
    }
  };
}
/* mapa u góry strony miejsca: krążki z numerami jak na liście; gdzie się nie mieszczą, zostaje mała kropka */
function pmNos(map) {
  const css = getComputedStyle(document.documentElement),
    K = { nv: "#0c7a58", n0: "--nr0", n1: "--nr1", n2: "--nr2" };
  Object.keys(K).forEach(k => K[k][0] === "-" && (K[k] = css.getPropertyValue(K[k]).trim()));
  /* krążek z numerem jako obraz (bez pobierania czcionki mapy), rysowany dopiero, gdy mapa go potrzebuje */
  map.on("styleimagemissing", e => {
    const [k, n] = e.id.split("-");
    if (!K[k] || !n || map.hasImage(e.id)) return;
    const g = document.createElement("canvas").getContext("2d");
    g.canvas.width = g.canvas.height = 84;
    g.beginPath();
    g.arc(42, 42, 37, 0, 7);
    g.fillStyle = K[k];
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = g.fillStyle = "#fff";
    g.stroke();
    g.font = "700 38px " + getComputedStyle(document.body).fontFamily;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(n, 42, 44);
    map.addImage(e.id, g.getImageData(0, 0, 84, 84), { pixelRatio: 3 });
  });
  map.addLayer({
    id: "po",
    type: "circle",
    source: "pt",
    paint: {
      "circle-color": ["match", ["get", "nc"], "nv", K.nv, "n0", K.n0, "n2", K.n2, K.n1],
      "circle-radius": 4,
      "circle-stroke-color": "#fff",
      "circle-stroke-width": 1.5
    }
  });
  map.addLayer({
    id: "pn",
    type: "symbol",
    source: "pt",
    filter: ["!=", ["get", "no"], ""],
    layout: { "icon-image": ["concat", ["get", "nc"], "-", ["get", "no"]], "icon-padding": 0, "symbol-sort-key": ["to-number", ["get", "no"]] }
  });
}
/* sieć szlaków w kolorach znaków */
function pmSummerNet(map, D) {
  map.addSource("tn", { type: "geojson", data: { type: "FeatureCollection", features: D.f }, tolerance: 0.8 });
  pmLine(map, "tc", "tn", "#ffffff", pmW(1.6, 5), null, { "line-opacity": 0.7 });
  pmLine(map, "tr", "tn", ["match", ["get", "c"], 0, TN_COL[0], 1, TN_COL[1], 2, TN_COL[2], 3, TN_COL[3], 4, TN_COL[4], TN_COL[5]], pmW(0.8, 3));
}
function pmSummer(map, r, D) {
  pmSummerNet(map, D);
  lfBind(map);
  const P = pmPts(r);
  if (!P.features.length) return pmDot(map, r);
  map.addSource("pt", { type: "geojson", data: P, maxzoom: 10 }); // punktów nie trzeba ciąć na drobne kafelki
  if (MINI && MINI.map === map) return pmNos(map);
  ["#2f8f2a", "#e8940c", "#7a5a3c"].forEach((c, i) => {
    const g = document.createElement("canvas").getContext("2d");
    g.canvas.width = g.canvas.height = 48;
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(24, 8);
    g.lineTo(42, 39);
    g.lineTo(6, 39);
    g.closePath();
    g.lineWidth = 7;
    g.strokeStyle = "#fff";
    g.stroke();
    g.fillStyle = c;
    g.fill();
    map.addImage("tri" + i, g.getImageData(0, 0, 48, 48), { pixelRatio: 3 });
  });
  map.addLayer({
    id: "po",
    type: "circle",
    source: "pt",
    filter: ["!=", ["get", "g"], "t"],
    layout: { "circle-sort-key": ["-", 0, ["get", "o"]] },
    paint: { "circle-color": PM_PT, "circle-radius": ["case", ["==", ["get", "s"], "v"], 6.5, 5], "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 }
  });
  map.addLayer({
    id: "pp",
    type: "symbol",
    source: "pt",
    filter: ["==", ["get", "g"], "t"],
    layout: {
      "icon-image": ["match", ["get", "s"], "v", "tri0", "p", "tri1", "tri2"],
      "icon-size": ["case", ["==", ["get", "s"], "v"], 1.15, 0.9],
      "icon-allow-overlap": true,
      "icon-ignore-placement": true
    }
  });
  pmBlk(map, "pt", "po");
  map.addLayer({
    id: "pn",
    type: "symbol",
    source: "pt",
    layout: {
      "text-field": ["get", "n"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 11,
      "text-variable-anchor": ["top", "bottom", "left", "right"],
      "text-radial-offset": 0.9,
      "text-padding": 3,
      "text-max-width": 9,
      "symbol-sort-key": ["get", "o"]
    },
    paint: document.body.classList.contains("light")
      ? { "text-color": "#2a2014", "text-halo-color": "#f6eedc", "text-halo-width": 1.6 }
      : { "text-color": "#f6efe4", "text-halo-color": "#18130d", "text-halo-width": 1.6 }
  });
}
const pmFav = map => ["pfc", "pf"].forEach(l => map.setFilter(l, psKeyFilter([...new Set([...Object.keys(FAVR), ...psTop()])])));
/* serca i „byłem” zmieniają tylko filtr albo kolory, mapa zostaje */
function pmMarks() {
  [MINI, pmBig].forEach(M => {
    if (!M || !M.ok || !M.map) return;
    try {
      if (M.map.getLayer("pf")) pmFav(M.map);
      if (M.map.getSource("pt")) M.map.getSource("pt").setData(pmPts(M.r));
    } catch (e) {}
  });
}
/* ta sama mapa większa, do przesuwania i przybliżania */
let pmBig = null;
function openPlaceMap(r) {
  const ov = ovBox();
  ov.innerHTML = `<div class="card hmc"><button type="button" class="ovx" id="hmx" aria-label="Zamknij">✕</button><h3>${esc(r.n)}</h3><div class="hmmap pmbig"></div></div>`;
  $("hmx").onclick = () => closeAccount();
  const box = ov.querySelector(".pmbig");
  pmBig = { r, el: box, map: null };
  pmStart(pmBig, box, true);
}

/* ---------- układ pełnego widoku ---------- */
function placeCard(r, v) {
  const sh = $("sheet"),
    W = MODE === "w",
    q = s => sh.querySelector(s),
    sect = s => q(s) && q(s).closest(".sect"),
    been = !!(v && v.s === "v"),
    hero = q(".hero"),
    meta = hero.querySelector(".meta"),
    pill = hero.querySelector(".gpill"),
    close = $("sclose").parentNode,
    link = q(".offs") || q("a.offl"),
    row = q(".hkmap") && q(".hkmap").parentNode,
    tiles = q(".tiles");
  /* mapa z przyciskami */
  const top = document.createElement("div"),
    bar = document.createElement("div"),
    back = $("hclose");
  top.className = "phero";
  bar.className = "phbar";
  back.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>';
  back.title = tr("Wróć");
  back.setAttribute("aria-label", tr("Wróć"));
  bar.append(back, $("hgear"));
  hero.querySelector(".hbtns").remove();
  top.append(placeMap(r));
  if (q(".snav")) top.append(q(".snav"));
  sh.prepend(bar, top); // pasek „wstecz” i menu zostaje u góry przy przewijaniu
  top.insertAdjacentHTML("beforeend", `<span class="pgm">${IC.map}${tr("Na mapie")}</span>`);
  /* nazwa na obrazie gór */
  const nm = document.createElement("div"),
    h2 = hero.querySelector("h2");
  nm.className = "phn lo";
  if (pill) pill.remove();
  nm.append(h2);
  nm.insertAdjacentHTML("beforeend", `<div class="phsub">${placeSub(r)}</div>`);
  fitName(h2);
  let desc = hero.nextElementSibling;
  if (desc && !desc.classList.length) {
    desc.className = "smdesc open";
  } else desc = null;
  tiles.querySelectorAll(".tile:not(.dbt),.pst").forEach(t => t.remove());
  if (W) tiles.innerHTML = pisteBar(r);
  if (!W || !tiles.children.length) tiles.remove();
  const first = q(".stay.ro");
  if (first) {
    const box = document.createElement("div");
    box.className = "clst";
    first.before(box);
    while (box.nextElementSibling && box.nextElementSibling.matches(".stay.ro,.hidet")) box.append(box.nextElementSibling);
  }
  const rate = q("#sstars") && q("#sstars").closest(".fld"),
    note = [...sh.querySelectorAll(":scope>.fld")].find(f => f !== rate),
    wx = q(".wxn");
  if (link) {
    link.classList.add("offs");
    link.removeAttribute("style");
    if (W && r.w) link.firstChild.textContent = r.w.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "") + " ";
  }
  /* wariant A: miejsce (fakty, opis, link, Byłem/Planuję), moja notatka, opinie, trasy albo cele; wizyty zwinięte, bo mało kto je wpisuje */
  const stays = sect("#saddstay"),
    mine = been && !RO ? pgNote(q("#sstars"), note && note.querySelector(".nview")) : null,
    act = [q("#sstat") || q(".two"), q(".frwant")],
    fav = q("#favruns"),
    ops = sect("#opsec"),
    hikes = q(".hks"),
    lead = phLead(),
    fr = friendsAt(r.id);
  let who = q("#opfr");
  if (!who && fr.length) {
    who = phEl("", friendsHtml(r.id));
    who.id = "opfr";
  }
  if (ops) ops.remove();
  if (rate) rate.remove();
  if (note) note.remove();
  const oq = q(".outq");
  if (oq) oq.remove(); // „Kto ze mną?” jest w menu ⋮
  let runs = null;
  if (W && (fav || tiles.children.length)) {
    runs = phEl("sect pgr", `<div class="sh"><b>${tr("Trasy")}</b>${r.k ? `<span>${Math.round(r.k)} km</span>` : ""}</div>`);
    runs.append(...[tiles.children.length ? tiles : null, fav].filter(Boolean));
  }
  const last = ((v && v.stays) || []).slice().sort((a, b) => (+b.y || 0) - (+a.y || 0) || (+b.m || 0) - (+a.m || 0))[0],
    visit =
      stays &&
      pgDet(
        "vis",
        W ? "Moje wizyty" : "Kiedy byłem",
        v.stays.length,
        last && last.y ? `${tr("ostatnio")} ${esc(fmtYM(String(last.y), last.m ? String(last.m).padStart(2, "0") : ""))}` : "",
        stays
      ),
    about = phAbout(null, wx);
  hero.remove();
  [nm, desc, link, ...act, mine, ...(W ? [lead, who, runs, simResorts(r)] : [hikes, lead, who]), visit, q(":scope>.rcat"), about]
    .filter(Boolean)
    .forEach(e => close.before(e));
  fitName(h2);
  if (desc && !W) pgClamp(desc);
  if (row && row !== link) row.remove();
  obrBtn(r, v);
  phBody(sh, top, [
    ["Opinie", lead],
    [W ? "Trasy" : "Cele", W ? runs : hikes],
    ["Moje", mine]
  ]);
  phLeadFill(r);
}
/* długi opis miejsca latem: dwie linie i „Cały opis”, żeby cele były bliżej */
function pgClamp(d) {
  const k = "ds|" + curId;
  if (PGO.has(k) || d.textContent.length < 130) return;
  const b = phEl("pgc");
  b.innerHTML = `<button type="button">${tr("Cały opis")}</button>`;
  d.classList.add("cut");
  d.after(b);
  b.firstChild.onclick = () => {
    PGO.add(k);
    d.classList.remove("cut");
    b.remove();
  };
}
/* ---------- wspólny układ strony ośrodka, miejsca i szczytu: góry w 3D zostają pod spodem, treść na nie wjeżdża ---------- */
const phEl = (c, html = "") => {
    const d = document.createElement("div");
    d.className = c;
    d.innerHTML = html;
    return d;
  },
  phLead = () => phEl("phq"),
  phFacts = L => (L.length ? phEl("phf", L.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join("")) : null);
function phAbout(desc, ...x) {
  const L = [desc, ...x].filter(Boolean);
  if (!L.length) return null;
  const d = phEl("sect pha", desc ? `<div class="sh"><b>${tr("O miejscu")}</b></div>` : "");
  d.append(...L);
  return d;
}
/* do czterech liczb; bez danych = bez pola */
function placeFacts(r) {
  const W = MODE === "w",
    q = W || rateOn() ? rateOf(r.id) : null,
    L = [],
    fr = friendsAt(r.id).length;
  if (W && r.k) L.push([Math.round(r.k) + " km", tr("tras")]);
  if (W && r.e) L.push([r.e + " m", tr("najwyżej")]);
  if (!W) {
    const n = liveN(r),
      d = doneIx(r, visits[r.id]).length;
    L.push([d ? d + " " + tr("z") + " " + n : n, tr(d ? "celów za Tobą" : plur(n, "cel", "cele", "celów"))]);
    const m = Math.max(0, ...r.hikes.filter(h => !h.del).map(h => +hikeNameHgt(h) || 0));
    if (m) L.push([m + " m", tr("najwyżej")]);
  }
  if (q && q.n) L.push([`★ ${fmtAvg(q.a)}`, nRat(q.n)]);
  if (fr) L.push([fr, tr(plur(fr, "znajomy", "znajomych", "znajomych"))]);
  return L.slice(0, 4);
}
/* opinie z tekstem na stronie miejsca: najpierw znajomi, potem najbardziej lubiane; latem z nazwą celu */
function phVoices(r) {
  const X = [],
    fl = frLow(),
    low = u => String(u || "").toLowerCase(),
    W = MODE === "w",
    L = W || rateOn() ? (OPN[opKey(r.id)] || {}).list || [] : (HOP[r.id] || {}).list || [],
    lk = z => (z ? { a: z.author, lk: +z.likes || 0, ld: !!z.liked } : {});
  friendsAt(r.id).forEach(x => {
    const t = (x.e.n || "").trim();
    if (t) X.push({ u: x.u, st: x.e.r, t, f: 1, o: 1e6, ...lk(W || rateOn() ? L.find(z => low(z.username) === low(x.u)) : null) });
    if (!W)
      Object.keys(x.e.hn || {}).forEach(i => {
        const h = r.hikes[i],
          n = (x.e.hn[i] || "").trim();
        if (h && !h.del && n && x.e.done && x.e.done[i])
          X.push({
            u: x.u,
            st: (x.e.hr || {})[i],
            t: n,
            w: hkShort(h),
            i,
            k: r.id + ":" + i,
            f: 1,
            o: 1e6 - 1,
            ...lk(L.find(z => +z.hike === +i && low(z.username) === low(x.u)))
          });
      });
  });
  L.forEach(x => {
    const t = String(x.note || "").trim(),
      h = W || rateOn() ? null : r.hikes[+x.hike];
    if (!t || x.author === store.uid || fl.includes(low(x.username)) || (!W && !rateOn() && (!h || h.del))) return;
    X.push({ u: x.username, st: +x.rating, t, o: opOrd(x), ...lk(x), ...(h ? { w: hkShort(h), i: +x.hike, k: r.id + ":" + x.hike } : {}) });
  });
  return X.sort((a, b) => b.o - a.o);
}
/* średnia i liczba ocen: ośrodek albo szlak; latem miejsce = wszystkie jego szlaki razem */
function phAvg(r) {
  const H = RATEH[r.id] || {},
    q = TRV && TRV.id === r.id ? H[TRV.i] : rateOn() ? rateOf(r.id) : null;
  if (q && q.n) return [q.a, q.n];
  if (MODE === "w" || TRV) return [0, 0];
  const L = Object.keys(H)
      .filter(i => r.hikes[i] && !r.hikes[i].del && H[i].n)
      .map(i => H[i]),
    n = L.reduce((k, x) => k + x.n, 0);
  return [n ? L.reduce((k, x) => k + x.a * x.n, 0) / n : 0, n];
}
const phOpHead = (a, n) => `<b class="phoh">${tr("Opinie")}</b>${n ? `<span class="phoa" title="${nRat(n)}"><i>★</i> <b>${fmtAvg(a)}</b> (${n})</span>` : ""}`;
/* nad nazwą nic nie leży: kraj i ile celów za Tobą */
function placeSub(r) {
  const c = r.c
    .split(",")
    .map(c => esc(tr(cname(c))))
    .join(", ");
  if (MODE === "w")
    return [c, r.k ? `${Math.round(r.k)} km ${tr("tras")}` : "", r.e ? `${tr("do")} ${r.e} m` : "", r.g.length ? esc(r.g[r.g.length - 1]) : ""]
      .filter(Boolean)
      .join(" · ");
  const n = liveN(r),
    d = doneIx(r, visits[r.id]).length;
  return `${c}, ${d ? `${tr("byłeś w")} ${d} ${tr("z")} ${n}` : `${n} ${tr(plur(n, "cel", "cele", "celów"))}`}`;
}
function phLeadFill(r) {
  const b = document.querySelector("#sheet .phq");
  if (!b || !r) return;
  const X = phVoices(r),
    [a, n] = phAvg(r),
    all = b.dataset.all === "1";
  b.hidden = !X.length && !n;
  if (b.hidden) return;
  b.innerHTML = `<div class="sh">${phOpHead(a, n)}</div>${(all ? X : X.slice(0, 3)).map(opRow).join("") || `<div class="small">${tr("Brak opinii z tekstem.")}</div>`}${X.length > 3 ? `<button type="button" class="pgall">${all ? tr("Pokaż mniej") : `${tr("Pokaż wszystkie")} (${X.length})`}</button>` : ""}`;
  b.onclick = e => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.matches(".pgall")) {
      b.dataset.all = all ? "" : "1";
      phLeadFill(r);
    } else if (t.matches(".opk")) t.dataset.k ? likeHikeOp(t.dataset.k, t.dataset.a) : likeOpinion(r.id, t.dataset.a);
    else if (t.matches(".opw")) trvOpen(r.id, +t.dataset.hk);
  };
}

/* treść w jednym pudełku nad obrazem i przyciski do części strony (zostają u góry przy przewijaniu) */
function phBody(sh, top, tabs) {
  const b = phEl("phb"),
    T = tabs.filter(t => t[1] && t[1].isConnected);
  while (top.nextSibling) b.append(top.nextSibling);
  let n = null,
    lock = 0;
  const btn = [],
    mark = k => btn.forEach((x, i) => (i === k ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current"))),
    /* znacznik: ostatnia część, której góra minęła pasek; na samym dole ostatnia */
    spy = () => {
      if (!n) return;
      const line = sh.getBoundingClientRect().top + n.offsetHeight + 64;
      let k = 0;
      T.forEach(([, el], i) => el.offsetParent && el.getBoundingClientRect().top <= line && (k = i));
      if (sh.scrollTop > 0 && sh.scrollTop + sh.clientHeight >= sh.scrollHeight - 2) k = T.length - 1;
      mark(k);
    };
  /* tło pod paskiem dopiero, gdy treść wjedzie na samą górę; po stuknięciu w zakładkę znacznik czeka, aż przewijanie stanie */
  sh.onscroll = () => {
    sh.classList.toggle("stk", !!top.isConnected && sh.scrollTop > top.offsetHeight - 40);
    if (lock) {
      clearTimeout(lock);
      lock = setTimeout(() => (lock = 0), 150);
    } else spy();
  };
  setTimeout(sh.onscroll, 0);
  sh.append(b);
  if (T.length < 2) return;
  /* zakładki w kolejności treści */
  T.sort((x, y) => (x[1].compareDocumentPosition(y[1]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  n = phEl("pht");
  n.setAttribute("role", "navigation");
  T.forEach(([l, el], i) => {
    const x = document.createElement("button");
    x.type = "button";
    x.textContent = tr(l);
    x.onclick = () => {
      const y = el.getBoundingClientRect().top - sh.getBoundingClientRect().top + sh.scrollTop - n.offsetHeight - 40;
      mark(i);
      clearTimeout(lock);
      lock = setTimeout(() => (lock = 0), 150);
      sh.scrollTo({ top: y, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    btn.push(x);
    n.append(x);
  });
  b.prepend(n);
}
/* działania strony celu, które są pod ⋮ (dojazd, kto ze mną, obraz, wyślij…) */
function pgActs(r, i) {
  const h = r.hikes[i],
    mine = hkState(r.id, i) === "v";
  return [
    {
      ic: IC.plane,
      l: "Dojazd",
      fn: () => window.open("https://www.google.com/maps/dir/?api=1&destination=" + (h.ll ? h.ll[1] + "," + h.ll[0] : r.y + "," + r.x), "_blank", "noopener")
    },
    SBC && { ic: IC.users, l: "Kto ze mną?", fn: () => outQuick(r.id, i) },
    mine && h.ll && o3ok() && { ic: IC.img, l: "Obraz 9:16", fn: () => openShare("m3", { r, i }) },
    trvUrl(r, i) && { ic: IC.share, l: "Udostępnij", fn: () => trvShare(i) },
    h.rid && TRK_ON && { ic: IC.pin, l: "Pokaż trasę", fn: () => openTrack(h.rid, h.n) }
  ].filter(Boolean);
}
/* droga przez kolejne punkty trasy (h.rt): które masz za sobą, stuknięcie otwiera punkt */
function trvWay(r, h) {
  const L = (h.rt || []).map(n => r.hikes.findIndex(x => !x.rt && !x.del && (x.on || x.n) === n)).filter(k => k >= 0);
  if (L.length < 2) return null;
  const e = phEl(
    "trvway",
    `<div class="sh"><b>${tr("Droga")}</b></div>${L.map(k => {
      const x = r.hikes[k],
        hg = hikeNameHgt(x),
        on = hkState(r.id, k) === "v";
      return `<button type="button" data-k="${k}"${on ? ' class="on"' : ""}><i>${on ? CHK : ""}</i><span><b>${esc(hkShort(x))}</b>${hg ? `<small>${hg} m</small>` : ""}</span>${IC.chev}</button>`;
    }).join("")}`
  );
  e.onclick = ev => {
    const b = ev.target.closest("[data-k]");
    if (b) trvOpen(r.id, +b.dataset.k);
  };
  return e;
}
/* strona celu: zdjęcia i mapka w rogu, fakty w jednym rzędzie, opis, Byłem/Planuję, Ułóż trasę i Mapy.com, notatka, opinie, trasa */
function trvCard(r, i) {
  const sh = $("sheet"),
    h = r.hikes[i],
    q = s => sh.querySelector(s),
    hk = q(".trvb"),
    hg = hikeNameHgt(h),
    top = phEl("pgh trvk", mmHill(r.id)),
    pb = phEl("phbar trvk"),
    st = phEl("phst"),
    back = q(".trvback"),
    gear = q(".trvpills .hkgear"),
    nm = phEl(
      "phn lo",
      `<h2>${esc(hg ? h.n.replace(/\s*\(\d{3,4}\s?m\)/, "") : h.n)}</h2><div class="phsub">${[r.n.replace(/\s*\([^)]*\)/g, "").trim(), tr(cname(r.c.split(",")[0])), h.sk].filter(Boolean).map(esc).join(" · ")}</div>`
    );
  back.className = "hclose";
  back.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>';
  back.setAttribute("aria-label", tr("Wróć") + ": " + r.n);
  pb.append(back);
  if (gear) {
    gear.className = "hgear hkgear";
    pb.append(gear);
  }
  hk.querySelectorAll(".tk2 .tick").forEach((e, n) => {
    e.className =
      "tick" +
      ["plan", "on", "pon"]
        .filter(c => e.classList.contains(c))
        .map(c => " " + c)
        .join("");
    e.innerHTML = (n ? IC.plan : CHK) + tr(n ? "Planuję" : "Byłem");
    st.append(e);
  });
  const pie = hk.querySelector(".hkpie");
  if (pie) st.append(pie);
  const lat = h.ll ? h.ll[1] : r.y,
    lon = h.ll ? h.ll[0] : r.x,
    set = sunset(lat, lon),
    go = startBy(h, lat, lon),
    T = trasa(r, h),
    fx = phFacts(
      [
        h.d && [`<i class="ddot d${Math.max(0, DIFF.indexOf(h.d))}"></i>${esc(tr(h.d))}`, tr("trudność")],
        h.t && [esc(h.t), tr("czas")],
        hg && [hg + " m", tr("wysokość")],
        T && [String(T.km).replace(".", ",") + " km", tr("długość")],
        set && [set, tr("zachód dziś")]
      ]
        .filter(Boolean)
        .slice(0, 4)
    ),
    late = go ? phEl("pgs", go.at ? `${tr("Wyjdź najpóźniej o")} ${go.at}` : IC.warn + tr("Dziś dzień jest za krótki na tę trasę")) : null,
    o = hk.querySelector(".hkd"),
    gl = hk.querySelector(".hkg"),
    hb = hk.querySelector(".hb"),
    mine = hk.classList.contains("done"),
    sec = hk.querySelectorAll(".trvsec"),
    way = trvWay(r, h),
    rt0 = hb.querySelector(":scope>.small"),
    nv = hk.querySelector(".nview"),
    txt = nv && !nv.matches(".nvempty") && !nv.querySelector(".empty"),
    note = mine || txt ? pgNote(hk.querySelector(".szs.hs"), nv) : null,
    ph = hk.querySelector(".trvph"),
    who = hikeWho(r, i);
  if (o) o.className = "smdesc open";
  if (way && rt0) rt0.remove();
  if (ph) top.append(ph);
  if (h.ll) top.append(pgThumb(r, i));
  const key = rtOn(r) && h.ll ? (rtPool(r).find(x => x.i === i) || {}).k : null,
    acts = h.ll
      ? phEl(
          "pga",
          `${key ? `<button type="button" class="pri" data-rtn>${IC.route}${tr("Ułóż trasę")}</button>` : ""}<a target="_blank" rel="noopener" href="${mapyTo(h.ll)}">${IC.map}Mapy.com</a>`
        )
      : null;
  if (acts && key) acts.firstChild.onclick = () => trGo(r, [key]);
  const v = sVisits[r.id],
    hd = v && v.hd && v.hd[i],
    when = mine
      ? phEl(
          "pgw",
          `${IC.boot}<span>${hd ? `${tr("Byłeś tu")} <b>${fmtDays(hd)}</b>` : tr("Byłeś tu")}</span><button type="button" class="hkdate" data-h="${i}">${tr(hd ? "Zmień" : "Dodaj datę")}</button>`
        )
      : null,
    whoL = who.length ? phEl("pgwho", `<button type="button" class="hkwho" data-h="${i}">${pgWho(who.map(x => x.u || x))}</button>`) : null,
    wd = phEl("trvsec wdsec", wdPoint(r, i));
  sec[1].insertAdjacentHTML("afterbegin", `<div class="sh">${phOpHead(...phAvg(r))}</div>`);
  ((wd.dataset.wdp = i), (wd.hidden = !wd.innerHTML));
  /* zapisane trasy przez ten cel */
  const mineR = key ? (ROUTES[r.id] || []).filter(t => t.p.includes(key)) : [],
    rts = mineR.length
      ? phEl(
          "trvsec",
          `<div class="sh"><b class="phoh">${tr("Moje trasy")}</b></div>${mineR.map(t => `<button type="button" class="pgrt" data-rtv="${esc(t.id)}">${IC.route}<span><b>${esc(t.name)}</b><small>${t.p.length} ${tr(plur(t.p.length, "punkt", "punkty", "punktów"))}</small></span><i>›</i></button>`).join("")}`
        )
      : null;
  if (rts)
    rts.onclick = e => {
      const b = e.target.closest("[data-rtv]");
      if (b) rtView(r, b.dataset.rtv);
    };
  sec[0].remove();
  hb.prepend(...[nm, fx, late, o, gl, st, acts, note, when, sec[1], whoL, way, rts, simSec(r, i), wd].filter(Boolean));
  ["trvh", "trvmapw", "trvnav", "trvoth"].forEach(c => q("." + c) && q("." + c).remove());
  sh.prepend(pb, top);
  phBody(sh, top, [
    ["Opinie", sec[1]],
    [way ? "Droga" : "Trasy", way || rts],
    ["Moje", note]
  ]);
  fitName(nm.firstChild);
  sh.querySelectorAll(":scope>.phb>:not(.trvk):not(.pht)").forEach(e => (e.hidden = true));
  q(".phb").classList.add("trvk");
}
/* zima: pasek trudności z procentami (km tras z OpenSkiMap) */
function pisteBar(r) {
  const d = Array.isArray(r.d) ? r.d.map(x => +x || 0) : [],
    T = d.reduce((a, b) => a + b, 0);
  if (!T) return "";
  const p = d.map(x => Math.round((x / T) * 100));
  return `<div class="tile dbt"><div class="dbar">${p.map((n, k) => (n ? `<i class="sb${k}" style="flex:${n}"></i>` : "")).join("")}</div><span class="dbn">${p
    .map((n, k) => (n ? `<span><i class="sb${k}"></i>${esc(tr(["zielone", "niebieskie", "czerwone", "czarne"][k]))} ${n}%</span>` : ""))
    .join("")}</span></div>`;
}
