/* === „Gdzie jestem”: położenie liczone na urządzeniu, nigdzie nie wysyłane ani nie zapisywane ===
   GPS działa tylko po dotknięciu celownika (`meWatch.want`, do zamknięcia aplikacji), przy nagrywaniu i „Jestem na trasie”.
   Przy celu, którego nie masz jako „Byłem”, sama pojawia się karta „Jesteś przy punkcie” (`ptNear`).
   Panel po dotknięciu celownika: zimą ośrodek w pobliżu i „Dopisz dzisiejszy dzień”, latem najbliższe cele z oboma przyciskami */
let ME = null, // {x, y} ostatnie położenie, tylko w pamięci
  MEP = false, // panel otwarty
  MEW = null; // watchPosition
const ME_R = 8; // km: tyle od punktu ośrodka może mieć ktoś, kto na nim jest
const mePos = p => {
  const o = ME;
  ME = { x: p.coords.longitude, y: p.coords.latitude };
  mePos.a = p.coords.accuracy;
  mePos.t = Date.now();
  if (!o || !meMark.m || km2(o, ME) > 0.008) meMark();
  if (MEP && o && km2(o, ME) > 0.25) mePanel();
  if (NR.on) nrRead(p.coords, p.timestamp || Date.now());
  if (NA.on && !NA.sim) naRead([ME.x, ME.y], p.coords.accuracy, p.timestamp || Date.now());
  else if (!NR.on) ptNear(p.coords.accuracy);
};
/* śledzenie tylko, gdy widać mapę: w tle i na innych ekranach GPS stoi */
function meWatch() {
  const on = meWatch.ok && !document.hidden && ((NR.on && !NR.m.pz) || NA.on || (meWatch.want && (show._t === "mapa" || !show._t)));
  if (!on && !meWatch.want && !NR.on && !NA.on && ME && !document.hidden) {
    ME = null; // po nagrywaniu kropka nie zostaje w starym miejscu
    meMark();
  }
  if (on && MEW === null) {
    MEW = navigator.geolocation.watchPosition(
      mePos,
      e => {
        if (e.code !== 1) return;
        meWatch.ok = false;
        meWatch();
        if (MEP) meClose();
        ME = null;
        meMark();
      },
      { enableHighAccuracy: true, maximumAge: NR.on ? 0 : 15000 }
    );
  } else if (!on && MEW !== null) {
    navigator.geolocation.clearWatch(MEW);
    MEW = null;
  }
}
/* start: tylko sprawdza zgodę (bez pytania i bez włączania GPS) */
async function meInit() {
  try {
    const q = await navigator.permissions.query({ name: "geolocation" }),
      f = () => {
        meWatch.ok = q.state === "granted";
        meWatch();
        if (!meWatch.ok && q.state === "denied" && ME) {
          if (MEP) meClose();
          ME = null;
          meMark();
        }
      };
    q.onchange = f;
    f();
  } catch (e) {}
}
function meLocate() {
  if (!navigator.geolocation) return toast(tr("Ta przeglądarka nie podaje położenia"));
  const b = $("mebtn"),
    go = () => {
      if (curId) closeSheet();
      meMove();
      mePanel();
    };
  if (b.classList.contains("wait")) return;
  meWatch.want = true;
  if (ME && MEW !== null) return go();
  b.classList.add("wait");
  navigator.geolocation.getCurrentPosition(
    p => {
      b.classList.remove("wait");
      mePos(p);
      meWatch.ok = true;
      meWatch();
      go();
    },
    e => {
      b.classList.remove("wait");
      toast(tr(e.code === 1 ? "Włącz dostęp do położenia w ustawieniach przeglądarki" : "Nie udało się ustalić położenia"));
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
  );
}
addEventListener("visibilitychange", () => meWatch());
function meMove() {
  const z = MODE === "w" ? 11 : 12;
  if (ML)
    ML.flyTo({
      center: [ME.x, ME.y],
      zoom: Math.max(ML.getZoom(), z),
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900,
      padding: { bottom: 180 }
    });
  else mapGoTo(ME);
}
/* moja kropka: z daleka mała i blada, z bliska wyraźna, zawsze mniejsza niż punkty */
function meEl(map) {
  const e = document.createElement("div"),
    size = () => {
      const t = Math.max(0, Math.min(1, (map.getZoom() - 6) / 6));
      e.firstChild.style.cssText = `width:${5 + 5 * t}px;height:${5 + 5 * t}px;opacity:${0.4 + 0.6 * t};border-width:${1 + 0.5 * t}px;box-shadow:0 0 0 ${4 * t}px rgba(26,115,207,.2)`;
    };
  e.className = "medot";
  e.append(document.createElement("i"));
  size();
  map.on("zoom", size);
  e.off = () => map.off("zoom", size);
  return e;
}
function meMark() {
  if (meMark.m && meMark.m.getElement) meMark.m.getElement().off();
  if (meMark.m) meMark.m.remove();
  meMark.m = null;
  if (!ME) return;
  if (ML) {
    meMark.m = m3mMark(new maplibregl.Marker({ element: meEl(ML) }).setLngLat([ME.x, ME.y]).addTo(ML));
  } else {
    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("cx", px(ME.x));
    c.setAttribute("cy", py(ME.y));
    c.setAttribute("r", 0.025);
    c.setAttribute("class", "medots");
    $("map").append(c);
    meMark.m = c;
  }
}
const kmTxt = d => (d < 1 ? Math.max(50, Math.round(d * 20) * 50) + " m" : d.toLocaleString(LOC(), { maximumFractionDigits: d < 10 ? 1 : 0 }) + " km");
function meClose() {
  const b = $("mepn");
  if (b) b.hidden = true;
  document.body.classList.remove("meopen");
  MEP = false;
  lwSync();
}
const meDayKey = id => "skibeen.dzis." + id;
const meDone = id => {
  try {
    return localStorage.getItem(meDayKey(id)) === isoDay(new Date());
  } catch (e) {
    return false;
  }
};
/* jeden dzień więcej w wizycie z tego miesiąca (bez wizyt z importu, żeby późniejszy plik z zegarka nie zniknął jako powtórka) */
function meAddDay(r) {
  const n = new Date(),
    y = String(n.getFullYear()),
    m = String(n.getMonth() + 1).padStart(2, "0"),
    bk = visits[r.id] ? JSON.parse(JSON.stringify(visits[r.id])) : null,
    v = (visits[r.id] = visits[r.id] || newEntry("v"));
  v.s = "v";
  v.stays = v.stays || [];
  let s = v.stays.find(x => !x.dl && String(x.y) === y && String(x.m).padStart(2, "0") === m);
  if (!s) {
    s = { y, m, d: 0 };
    v.stays = sortStays([...v.stays, s]);
    s = v.stays.find(x => !x.dl && String(x.y) === y && x.m === m);
  }
  s.d = (+s.d || 0) + 1;
  try {
    localStorage.setItem(meDayKey(r.id), isoDay(n));
  } catch (e) {}
  scheduleSave();
  renderAll();
  mePanel();
  toastUndo(tr("Dopisano dzisiejszy dzień") + " ✓", () => {
    if (bk) visits[r.id] = bk;
    else delete visits[r.id];
    try {
      localStorage.removeItem(meDayKey(r.id));
    } catch (e) {}
    scheduleSave();
    renderAll();
    if (MEP) mePanel();
  });
}
/* „Byłem” z dzisiejszą datą; zwraca to, co wróciło z archiwum (ocena, notatka) */
function meTick(v, id, i) {
  v.s = "v";
  (v.done = v.done || {})[i] = 1;
  if (v.hp) delete v.hp[i];
  const back = arBackHike(id, v, i);
  v.hd = v.hd || {};
  v.hd[i] = v.hd[i] || isoDay(new Date());
  return back;
}
/* ----- „Jesteś przy punkcie”: lato, do 60 m od celu, którego nie mam jeszcze jako „Byłem”; zapisuje dopiero potwierdzenie ----- */
const PT = { no: new Set(), at: null, t: 0, show: null }; // no: „Nie teraz” do zamknięcia aplikacji (tylko w pamięci), at: czeka na potwierdzenie, show: na ekranie
const PT_IN = 0.06, // km
  PT_OUT = 0.15,
  PT_ACC = 50, // m: gorszy odczyt nic nie proponuje
  PT_WAIT = 6000; // tyle trzeba przy nim zostać, żeby samo przejście obok nie pytało
function ptFind(max) {
  let b = null;
  R.forEach(r => {
    if (Math.abs(r.y - ME.y) > 1.5) return;
    (r.hikes || []).forEach((h, i) => {
      if (h.del || isLink(h) || !onMap(h)) return;
      const k = r.id + "|" + i,
        d = km2(ME, { x: h.ll[0], y: h.ll[1] });
      if (d <= max && !PT.no.has(k) && hkState(r.id, i) !== "v" && (!b || d < b.d)) b = { r, h, i, k, d };
    });
  });
  return b;
}
/* po każdym odczycie położenia */
function ptNear(acc) {
  if (PT.show) {
    const h = PT.show.h;
    if (MODE !== "s" || !ME || hkState(PT.show.r.id, PT.show.i) === "v" || km2(ME, { x: h.ll[0], y: h.ll[1] }) > PT_OUT) ptHide();
    return;
  }
  const z = MODE === "s" && !RO && ME && !(acc > PT_ACC) ? ptFind(PT_IN) : null;
  if (!z) return (PT.at = null);
  if (!PT.at || PT.at.k !== z.k) {
    PT.at = { k: z.k, t: Date.now() };
    clearTimeout(PT.t);
    PT.t = setTimeout(() => ME && ptNear(), PT_WAIT + 100); // stojąc w miejscu, telefon może nie podać nowego odczytu
    return;
  }
  /* nie wchodzi na otwartą kartę, panel „Gdzie jestem” ani układanie trasy: zapyta przy następnym odczycie */
  if (Date.now() - PT.at.t < PT_WAIT || document.hidden || MEP || curId || show._t !== "mapa" || document.querySelector("#mapwrap.modeon,#acctov.in,#appdlg"))
    return;
  ptShow(z);
}
function ptHide() {
  PT.show = PT.at = null;
  if ($("ptbar")) $("ptbar").remove();
}
function ptShow(z) {
  ptHide();
  PT.show = z;
  const b = document.createElement("section"),
    pl = hkState(z.r.id, z.i) === "p",
    hg = hikeNameHgt(z.h);
  b.id = "ptbar";
  b.setAttribute("role", "status");
  b.innerHTML = `<small>${tr(pl ? "Jesteś przy punkcie z Twoich planów" : "Jesteś przy punkcie")}</small><h2>${esc(hkShort(z.h))}${hg ? ` <span>${hg} m</span>` : ""}</h2><div><button type="button" class="btn ok" data-p="v">${CHK}${tr("Byłem")}</button><button type="button" class="btn" data-p="n">${tr("Nie teraz")}</button></div>`;
  $("mapwrap").append(b);
  if (navigator.vibrate) navigator.vibrate(60); // Android; iPhone nie pozwala na to stronom
  const no = () => {
    PT.no.add(z.k);
    ptHide();
  };
  swipeAway(b, no);
  b.onclick = e => {
    const a = e.target.closest("[data-p]");
    if (!a) return;
    if (a.dataset.p === "n") return no();
    const id = z.r.id,
      bk = visits[id] ? JSON.stringify(visits[id]) : null;
    meTick((visits[id] = visits[id] || newEntry("v")), id, z.i);
    track("punkt-na-miejscu");
    ptHide();
    scheduleSave();
    renderAll();
    undoBar(`${esc(hkShort(z.h))}: ${tr("zapisane")}`, () => {
      if (bk) sVisits[id] = JSON.parse(bk);
      else delete sVisits[id];
      PT.no.add(z.k);
      scheduleSave();
      renderAll();
    });
  };
}
function mePanel() {
  ptHide();
  MEP = true;
  let b = $("mepn");
  if (!b) {
    b = document.createElement("section");
    b.id = "mepn";
    $("mapwrap").append(b);
    b.onclick = e => {
      const k = e.target.closest("[data-m]");
      if (!k || !ME) return;
      const [a, id, i] = k.dataset.m.split("|"),
        r = byId[id];
      if (a === "x") return meClose();
      if (a === "sos") return sosOpen();
      if (a === "rec") return nrStart(MODE);
      if (a === "recs") return nrMine();
      if (a === "day") return meAddDay(r);
      if (a === "open") {
        meClose();
        return mapOpen(id, i === undefined || i === "" ? null : +i);
      }
      const v = (visits[id] = visits[id] || newEntry(a === "v" ? "v" : "p"));
      if (a === "v") {
        v.s = "v";
        v.done = v.done || {};
        if (v.done[i]) {
          if ((v.hr && v.hr[i]) || (v.hn && v.hn[i])) return toast(tr("Ten cel ma ocenę albo notatkę, odznaczysz go na jego stronie"));
          hikeUndo(id, i, v, ["done", "hd"]);
          arHikes(id, v, [i]);
          delete v.done[i];
          if (v.hd) delete v.hd[i];
        } else {
          const back = meTick(v, id, i);
          if (back) arSay(back);
        }
      } else {
        v.hp = v.hp || {};
        if (v.done && v.done[i]) return;
        if (v.hp[i]) delete v.hp[i];
        else v.hp[i] = 1;
      }
      scheduleSave();
      renderAll();
      mePanel();
    };
  }
  const W = MODE === "w",
    x = `<button type="button" class="mex" data-m="x" aria-label="${tr("Zamknij")}">✕</button>`;
  let h = "";
  if (W) {
    const L = R.map(r => ({ r, d: km2(ME, r) })).sort((a, c) => a.d - c.d),
      n = L[0];
    if (n && n.d <= ME_R) {
      const r = n.r,
        v = visits[r.id],
        now = new Date(),
        s0 = now.getFullYear() - (now.getMonth() >= 6 ? 0 : 1),
        sea = Object.values(visits).reduce(
          (q, e) =>
            q + (e && e.s === "v" ? (e.stays || []).reduce((z, s) => z + (+s.y && (+s.m && +s.m >= 7 ? +s.y : +s.y - 1) === s0 ? +s.d || 0 : 0), 0) : 0),
          0
        ),
        here = v ? (v.stays || []).reduce((z, s) => z + (+s.d || 0), 0) : 0,
        dn = k => tr(k + " " + plur(k, "dzień", "dni", "dni"));
      h = `<small>${tr("Jesteś tutaj")}</small><h2>${esc(r.n)}</h2>${
        RO
          ? ""
          : meDone(r.id)
            ? `<div class="meok">${IC.check}${tr("Dzisiejszy dzień dopisany")}</div>`
            : `<button type="button" class="btn pri" data-m="day|${esc(r.id)}">${IC.plus}${tr("Dopisz dzisiejszy dzień")}</button>`
      }<div class="mef"><span>${here ? tr("Tutaj") + ": " + dn(here) : ""}</span><span>${sea ? tr("Sezon") + ": " + dn(sea) : ""}</span></div><button type="button" class="plnk" data-m="open|${esc(r.id)}">${tr("Zobacz ośrodek")}</button>`;
    } else
      h = `<h2>${tr("Najbliżej Ciebie")}</h2>${L.slice(0, 4)
        .map(
          z =>
            `<div class="mer"><button type="button" class="meb" data-m="open|${esc(z.r.id)}"><b>${esc(z.r.n)}</b><small>${kmTxt(z.d)}, ${tr(Math.round(z.r.k) + " km tras")}</small></button></div>`
        )
        .join("")}`;
  } else {
    const L = [];
    R.forEach(r => {
      if (Math.abs(r.y - ME.y) > 1.5) return;
      (r.hikes || []).forEach((g, i) => onMap(g) && L.push({ r, g, i, d: km2(ME, { x: g.ll[0], y: g.ll[1] }) }));
    });
    L.sort((a, c) => a.d - c.d);
    h = `<h2>${tr("Najbliżej Ciebie")}</h2>${
      L.slice(0, 4)
        .map(z => {
          const st = hkState(z.r.id, z.i),
            k = esc(z.r.id) + "|" + z.i;
          return `<div class="mer"><button type="button" class="meb" data-m="open|${k}"><b>${esc(z.g.n)}</b><small>${[kmTxt(z.d), z.g.d && tr(z.g.d), z.g.t].filter(Boolean).map(esc).join(", ")}</small></button>${
            RO
              ? ""
              : `<button type="button" class="tick${st === "v" ? " on" : ""}" data-m="v|${k}" aria-label="${tr("Byłem")}" aria-pressed="${st === "v"}">✓</button><button type="button" class="tick plan${st === "p" ? " pon" : ""}" data-m="p|${k}" aria-label="${tr("Planuję")}" aria-pressed="${st === "p"}">${IC.plan}</button>`
          }</div>`;
        })
        .join("") || `<div class="mef">${tr("W pobliżu nie ma celów z bazy")}</div>`
    }`;
  }
  if (NR_ON && !RO && !NR.on)
    h += `<div class="nrme"><button type="button" class="btn" data-m="rec">${W ? IC.skis : IC.foot}<span><b>${tr(W ? "Jeżdżę" : "Idę")}</b><small>${tr(W ? "licz zjazdy i zapisz dzień" : "zapisz drogę i odhacz punkty")}</small></span></button><button type="button" class="btn" data-m="recs">${tr("Moje nagrania")}</button></div>`;
  b.innerHTML = x + h + `<button type="button" class="mesos" data-m="sos">${IC.sos}${tr("Pomoc w górach")}</button>`;
  b.hidden = false;
  document.body.classList.add("meopen");
  lwSync();
}
