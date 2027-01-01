/* ---------- strona ośrodka, miejsca i szlaku: najpierw samo miejsce, potem moja notatka, opinie i zwinięta reszta ---------- */
const PGO = new Set(); // rozwinięte części stron: „klucz|id”, przetrwają ponowne rysowanie
/* zwinięta część strony: nazwa, liczba i podpowiedź, co jest w środku */
function pgDet(key, title, n, sub, ...body) {
  const d = document.createElement("details"),
    k = key + "|" + curId;
  d.className = "pgd";
  d.open = PGO.has(k);
  d.innerHTML = `<summary><span><b>${tr(title)}${n ? ` <i>${n}</i>` : ""}</b>${sub ? `<small>${sub}</small>` : ""}</span>${IC.chev}</summary>`;
  d.append(...body.filter(Boolean));
  d.ontoggle = () => (d.open ? PGO.add(k) : PGO.delete(k));
  return d;
}
/* moja notatka z oceną w jednym polu; przyciski są tymi samymi elementami co dotąd */
function pgNote(stars, view) {
  const b = phEl("pgn", `<div class="pgnh"><b>${tr("Moja notatka")}</b></div>`);
  if (stars) b.firstChild.append(stars);
  if (view) b.append(view);
  return b;
}
/* jedna opinia: kto, ile gwiazdek, czy to znajomy, przy jakim celu; serce z liczbą po prawej */
function opRow(x) {
  const like = x.a
    ? `<button type="button" class="opk${x.ld ? " on" : ""}" ${x.k ? `data-k="${esc(x.k)}"` : ""} data-a="${esc(x.a)}" aria-pressed="${!!x.ld}" aria-label="${tr("Lubię tę opinię")}">${IC.heart}${x.lk || ""}</button>`
    : "";
  return `<div class="opr"><div class="oph">${x.u ? `<b class="nick" data-u="${esc(x.u)}">@${esc(x.u)}</b>` : `<b>${tr("Anonim")}</b>`}${x.st ? `<span class="ops1"><i>★</i>${x.st}</span>` : ""}${x.f ? `<span class="opf">${tr("znajomy")}</span>` : ""}${x.w ? `<button type="button" class="opw" data-hk="${x.i}">${esc(x.w)}</button>` : ""}${like}</div><p data-nt>${esc(x.t)}${tlBtn(x.t)}</p></div>`;
}
/* „znajomy tu był”: kółka z literami i nazwy, reszta jako liczba */
const pgWho = L =>
  `<span class="whoa">${L.slice(0, 3)
    .map(u => `<i>${esc(u.charAt(0).toUpperCase())}</i>`)
    .join("")}</span><span>${tr("Kto był")}: <b>${L.slice(0, 2)
    .map(u => "@" + esc(u))
    .join(", ")}</b>${L.length > 2 ? " +" + (L.length - 2) : ""}</span>${IC.chev}`;
/* mały kadr mapy w rogu zdjęć: znakowane szlaki wokół celu i kropka; stuknięcie leci tam główną mapą */
function pgThumb(r, i) {
  const h = r.hikes[i],
    b = document.createElement("button"),
    c = Math.cos((h.ll[1] * Math.PI) / 180),
    D = 0.021, // pół szerokości kadru w stopniach (ok. 1,5 km)
    X = x => +(50 + ((x - h.ll[0]) * 50) / D).toFixed(1),
    Y = y => +(50 - ((y - h.ll[1]) * 50) / (D * c)).toFixed(1),
    st = hkState(r.id, i),
    draw = F => {
      const L = F.map(f => {
        const P = f.geometry.coordinates.map(q => [X(q[0]), Y(q[1])]);
        return P.some(q => q[0] > -20 && q[0] < 120 && q[1] > -20 && q[1] < 120)
          ? `<path d="M${P.map(q => q.join(" ")).join("L")}" stroke="${TN_COL[f.properties.c] || TN_COL[5]}"/>`
          : "";
      }).join("");
      b.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="h" d="M-5 78C20 60 30 84 52 66S82 40 105 52M-5 52C18 36 34 58 54 42S84 16 105 28M-5 26C20 10 34 30 56 16S86-8 105 2M-5 104C24 88 40 108 62 90S88 68 105 78"/><g>${L}</g><circle class="${st}" cx="50" cy="50" r="8"/></svg>`;
    };
  b.type = "button";
  b.className = "pgth";
  b.setAttribute("aria-label", tr("Pokaż na mapie"));
  b.onclick = () => flyPlace(r.id, i);
  draw([]);
  pmTrailsAt(h.ll, new Set())
    .then(draw)
    .catch(() => {});
  return b;
}
/* wybór z listy: na telefonie mapa leci do miejsca i pokazuje niską kartę, na komputerze karta jest obok mapy */
function listGo(id, hi = null) {
  if (!document.body.classList.contains("wide")) return flyPlace(id, hi);
  openSheet(id);
  if (MODE === "s" && hi !== null && hi >= 0) goHike(id, hi);
}
/* dokąd i jak blisko leci mapa: cel z bliska, hub tak, żeby zmieścił swoje cele, ośrodek według wielkości */
function flyCam(r, h) {
  if (h && h.ll) return { center: h.ll, zoom: 13 };
  if (MODE === "w") return { center: [r.x, r.y], zoom: r.k > 250 ? 10.4 : r.k > 100 ? 11 : r.k > 40 ? 11.6 : 12.2 };
  const cam = ML.cameraForBounds(pmGeo(r).b, { padding: { top: 70, bottom: 190, left: 40, right: 40 } });
  return { center: cam ? cam.center : [r.x, r.y], zoom: cam ? Math.max(10.3, Math.min(12.5, cam.zoom)) : 11 };
}
let FLYN = 0; // numer ostatniego lotu: nowy wybór unieważnia poprzedni
/* mapa płynnie leci do miejsca lub celu, dopiero na miejscu pokazuje niską kartę; gdy widać je już z bliska, tylko karta */
function flyPlace(id, hi = null) {
  const r = byId[id],
    n = ++FLYN;
  if (!r) return;
  const h = hi === null || hi < 0 ? null : r.hikes[hi],
    side = document.body.classList.contains("wide") && curId && !LOW, // komputer: karta stoi obok mapy, więc zostaje
    hk = h ? hi : null,
    same = side && curId === id && (hk === null || (TRV && TRV.i === hk)), // ta strona jest już otwarta
    card = () => n === FLYN && !same && show._t === "mapa" && (side || !curId || LOW) && mapOpen(id, hk);
  if (!side && curId && !LOW) closeSheet();
  if (show._t !== "mapa") show("mapa");
  navMark("mapa");
  if (!ML) {
    mapGoTo(h && h.ll ? { x: h.ll[0], y: h.ll[1] } : r);
    return void setTimeout(card, 450);
  }
  const c = flyCam(r, h),
    p = ML.project(c.center),
    box = ML.getContainer(),
    near =
      ML.getZoom() > c.zoom - 1.6 && (h || ML.getZoom() < c.zoom + 1.5) && p.x > 30 && p.x < box.clientWidth - 30 && p.y > 50 && p.y < box.clientHeight - 210;
  if (near) return card();
  if (LOW) closeSheet();
  mapFitted = true;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches,
    far = Math.abs(ML.getZoom() - c.zoom),
    o = { center: c.center, zoom: h ? Math.max(c.zoom, Math.min(ML.getZoom(), c.zoom + 1.5)) : c.zoom, offset: [0, side ? 0 : -60] };
  requestAnimationFrame(() => {
    if (n !== FLYN) return;
    ML.resize();
    ML.once("moveend", () => setTimeout(card, 0));
    if (still) ML.jumpTo(o);
    else ML.flyTo({ ...o, duration: Math.min(1700, 800 + far * 170), essential: true });
  });
}
/* układanie trasy na głównej mapie od podanych punktów; bez mapy z kafelków zostaje zwykły kreator */
function trGo(r, p) {
  if (!ML || MODE !== "s") return rtBuild(r, p);
  FLYN++;
  if (curId) closeSheet();
  if (show._t !== "mapa") show("mapa");
  navMark("mapa");
  const x = p.length && rtFind(r, p[p.length - 1]),
    c = x && x.ll ? { center: x.ll, zoom: 13 } : flyCam(r, null);
  TR = { r, p: p.slice(), h: [], dest: p.length === 1 };
  trBar();
  requestAnimationFrame(() => {
    ML.resize();
    ML.once("moveend", trDraw);
    trDraw();
    ML.flyTo({ ...c, offset: [0, -40], duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1100, essential: true });
  });
}
/* ---------- plan dnia układanej trasy: godzina wyjścia, powrót na tle zachodu i godzina przy każdym punkcie ---------- */
let RTGO = 480; // minuty od północy
try {
  RTGO = +localStorage.getItem("sht_rtgo") || 480;
} catch (e) {}
const rtHm = m => Math.floor(m / 60) + ":" + String(Math.round(m) % 60).padStart(2, "0");
/* minuty marszu do punktu n (z profilu: 4,5 km/h i 600 m podejścia na godzinę), wyrównane do sumy pokazanej obok */
function rtMins(key) {
  const o = RTE.prof.get(key);
  if (!o) return null;
  const T = [0];
  for (let i = 1, at = o.prof[0][1], up = 0; i < o.prof.length; i++) {
    const e = o.prof[i][1];
    if (Math.abs(e - at) > 8) {
      if (e > at) up += e - at;
      at = e;
    }
    T.push((o.prof[i][0] / 4500 + up / 600) * 60);
  }
  const all = T[T.length - 1],
    tot = Math.max(15, Math.round(all / 15) * 15),
    f = all ? tot / all : 1;
  return { tot, at: o.marks.map(m => T[m.i] * f) };
}
/* rząd z godziną wyjścia i powrotu; ostrzega, gdy powrót wypada mniej niż pół godziny przed zachodem */
function rtDay(key) {
  const M = rtMins(key),
    o = RTE.prof.get(key);
  if (!M) return "";
  const [x, y] = o.pts[0],
    s = sunTimes(y, x),
    set = s ? s.set.getHours() * 60 + s.set.getMinutes() : 0,
    end = RTGO + M.tot,
    late = set && end > set - 30,
    b = (d, l, t) => `<button type="button" data-go="${d}" aria-label="${tr(l)}">${t}</button>`;
  return `<div class="rtday${late ? " late" : ""}" data-k="${esc(key)}"><span class="rtgo"><small>${tr("Start")}</small>${b(-30, "Wcześniej", "−")}<b>${rtHm(RTGO)}</b>${b(30, "Później", "+")}</span><span><small>${tr("Koniec")}</small><b>${end >= 1440 ? tr("po północy") : rtHm(end)}</b></span>${set ? `<span><small>${tr("Zachód")}</small><b>${rtHm(set)}</b></span>` : ""}</div>`;
}
/* godziny przy punktach na liście i rząd dnia; wołane po policzeniu trasy i po zmianie godziny wyjścia */
function rtDayFill() {
  document.querySelectorAll(".rtest").forEach(e => {
    const k = e.dataset.k,
      M = rtMins(k),
      d = e.querySelector(".rtday"),
      box = e.closest("#trsh,.rtvsh,.m3rt");
    if (d) d.outerHTML = rtDay(k);
    if (!box || !M) return;
    box.querySelectorAll(".rtol li>span").forEach((s, n) => {
      if (M.at[n] === undefined) return;
      let t = s.querySelector(".rttm");
      if (!t) s.append((t = Object.assign(document.createElement("small"), { className: "rttm" })));
      t.textContent = rtHm((RTGO + Math.round(M.at[n] / 5) * 5) % 1440);
    });
  });
}
addEventListener(
  "click",
  e => {
    const b = e.target.closest && e.target.closest(".rtday [data-go]");
    if (!b) return;
    e.stopPropagation();
    RTGO = Math.max(180, Math.min(1200, RTGO + +b.dataset.go));
    try {
      localStorage.setItem("sht_rtgo", RTGO);
    } catch (e) {}
    rtDayFill();
  },
  true
);
