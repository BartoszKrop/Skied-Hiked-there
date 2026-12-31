/* ---------- zima, z bliska: własne trasy i wyciągi (pistes/*.json z tools/pistes.py), bez napisów i ikon ---------- */
const PS_Z = 9.4,
  PS_FULL = 10.4 /* obwódki i wyciągi dopiero stąd: z daleka same kolorowe linie */,
  PS_CELL = 0.25,
  PS = { idx: null, cells: new Map() };
/* zimowy podkład z bliska: ostre kształty (las, drogi, potoki, budynki), żeby sama rozmyta rzeźba nie była tłem pod trasami */
function winterNear(light) {
  const base = { source: "omt", minzoom: 10.4 },
    w = (a, b) => ["interpolate", ["linear"], ["zoom"], 10.4, a, 15, b];
  return [
    { ...base, id: "w-river", type: "line", "source-layer": "waterway", paint: { "line-color": light ? "#86b3dc" : "#22608c", "line-width": w(0.6, 2) } },
    {
      ...base,
      id: "w-road",
      type: "line",
      "source-layer": "transportation",
      filter: ["match", ["get", "class"], ["motorway", "trunk", "primary", "secondary", "tertiary", "minor"], true, false],
      paint: { "line-color": light ? "#a7b4c7" : "#4a5d7c", "line-width": w(0.6, 3.5) }
    },
    { ...base, id: "w-house", type: "fill", "source-layer": "building", minzoom: 13, paint: { "fill-color": light ? "#b4bfcf" : "#3b4d6b" } }
  ];
}
/* linie pojawiają się miękko przy przybliżaniu, nie skokiem na progu */
const zFade = (z, v) => ["interpolate", ["linear"], ["zoom"], z, 0, z + 0.4, v];
function psLayers() {
  if (MODE !== "w" || ML.getSource("ps")) return;
  ML.addSource("ps", { type: "geojson", data: mlEmpty(), tolerance: 0.8, maxzoom: 14, attribution: "Trasy: © OpenStreetMap, OpenSkiMap" });
  const run = ["==", ["get", "t"], "r"],
    round = { "line-cap": "round", "line-join": "round" },
    w = (a, b, c) => ["interpolate", ["linear"], ["zoom"], 9, a * 0.55, 10.4, a, 13, b, 16, c];
  ML.addLayer({
    id: "ps-c",
    type: "line",
    source: "ps",
    minzoom: PS_FULL,
    filter: run,
    layout: round,
    paint: { "line-color": "#ffffff", "line-opacity": zFade(PS_FULL, 1), "line-width": w(2.4, 6, 12) }
  });
  ML.addLayer({
    id: "ps-r",
    type: "line",
    source: "ps",
    minzoom: PS_Z,
    filter: run,
    layout: round,
    paint: {
      "line-color": ["match", ["get", "c"], 0, "#2fae66", 1, "#2b72e0", 2, "#e0392f", 3, "#1c2430", "#8a93a3"],
      "line-opacity": zFade(PS_Z, 1),
      "line-width": w(1.3, 3.6, 8)
    }
  });
  /* ulubione i najczęściej polecane: ta sama trasa, tylko grubsza, z białym brzegiem */
  const col = ["match", ["get", "c"], 0, "#2fae66", 1, "#2b72e0", 2, "#e0392f", 3, "#1c2430", "#8a93a3"];
  [
    ["ps-fc", "#ffffff", w(4.6, 10.5, 20)],
    ["ps-fav", col, w(2.6, 6.8, 13.5)]
  ].forEach(([id, color, width]) =>
    ML.addLayer({ id, type: "line", source: "ps", minzoom: PS_Z, filter: psKeyFilter([]), layout: round, paint: { "line-color": color, "line-width": width } })
  );
  ML.addLayer({
    id: "ps-l",
    type: "line",
    source: "ps",
    minzoom: PS_FULL,
    filter: ["==", ["get", "t"], "l"],
    paint: { "line-color": "#4a5568", "line-width": w(0.8, 1.5, 2.5) }
  });
  ML.addLayer({
    id: "ps-s",
    type: "line",
    source: "ps",
    minzoom: 11.5,
    filter: ["==", ["get", "t"], "l"],
    paint: { "line-color": "#4a5568", "line-width": w(3, 5, 8), "line-dasharray": [0.15, 2.2] }
  });
  /* numer trasy w małym kółeczku w kolorze trasy, nad liniami tras i wyciągów */
  ["#2fae66", "#2b72e0", "#e0392f", "#1c2430", "#8a93a3"].forEach((c, i) => {
    mapIco("ps-o" + i, 54, 3, g => {
      g.arc(27, 27, 24, 0, 2 * Math.PI);
      g.fillStyle = c;
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = "#ffffff";
      g.stroke();
    });
  });
  ML.addLayer({
    id: "ps-num",
    type: "symbol",
    source: "ps",
    minzoom: 11.8,
    filter: ["!=", ["coalesce", ["get", "num"], ""], ""],
    layout: {
      "symbol-placement": "line-center",
      "icon-image": ["match", ["get", "c"], 0, "ps-o0", 1, "ps-o1", 2, "ps-o2", 3, "ps-o3", "ps-o4"],
      "icon-size": ["interpolate", ["linear"], ["zoom"], 11.8, 0.85, 14, 1.1],
      "icon-rotation-alignment": "viewport",
      "icon-padding": 5,
      "text-field": ["get", "num"],
      "text-font": ["Noto Sans Regular"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 11.8, 8, 14, 10.5],
      "text-rotation-alignment": "viewport"
    },
    paint: { "text-color": "#ffffff" }
  });
  /* nazwy miejscowości nad trasami i wyciągami, ale pod kropkami ośrodków */
  const top = ["pm-l", "pu-l", "pm-p", "pu-p"].find(l => ML.getLayer(l));
  ["label_village", "label_town", "label_city", "label_city_capital"].forEach(l => ML.getLayer(l) && ML.moveLayer(l, top));
  PS.sig = null;
  psLoad();
  psMarks();
  psCounts();
}
function psDecode(a) {
  const out = [];
  for (let i = 0, x = 0, y = 0; i < a.length; i += 2) out.push([(x += a[i]) / 1e5, (y += a[i + 1]) / 1e5]);
  return out;
}
/* p = skrót id ośrodka (tylko kraje alpejskie), k = klucz trasy (odcinki o tym samym numerze i kolorze to jedna trasa) */
function psFeature(t, c, a, n, p, m, x) {
  const xy = psDecode(a),
    props = { t, c, n: n || "", m: m || "", num: n && n.length <= 3 && psIsNum(n) ? n : "" };
  if (x) props.x = JSON.stringify(x);
  if (p) props.k = p + "|" + (n ? n + "|" + c : xy[0].map(v => v.toFixed(4)).join());
  return { type: "Feature", properties: props, geometry: { type: "LineString", coordinates: xy } };
}
function psCell(k) {
  let p = PS.cells.get(k);
  if (!p) {
    p = fetch("pistes/" + k + ".json")
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(j =>
        j.r
          .map(([c, a, n, p, m, x]) => psFeature("r", c, a, n, p, m, x))
          .concat(j.l.map((a, i) => psFeature("l", 0, a, (j.n || [])[i], "", "", (j.i || [])[i])))
      )
      .catch(() => {
        PS.cells.delete(k);
        return [];
      });
    PS.cells.set(k, p);
  }
  return p;
}
async function psLoad() {
  if (!ML || !ML.getSource("ps") || ML.getZoom() < PS_Z) return;
  if (!PS.idx) {
    PS.idx = fetch("pistes/index.json")
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(a => new Set(a))
      .catch(() => {
        PS.idx = null;
        return new Set();
      });
  }
  const idx = await PS.idx,
    b = m3mBounds(true),
    around = m => {
      /* m = zapas wokół widoku, w kafelkach */
      const cell = (v, d) => Math.floor(v / PS_CELL + d),
        out = [];
      for (let i = cell(b.getWest(), -m); i <= cell(b.getEast(), m); i++)
        for (let j = cell(b.getSouth(), -m); j <= cell(b.getNorth(), m); j++) if (idx.has(i + "_" + j)) out.push(i + "_" + j);
      return out;
    };
  /* widok z małym zapasem jest już wczytany: nie wysyłaj tras od nowa przy każdym przesunięciu */
  if (PS.sig && PS.have && around(0.4).every(k => PS.have.has(k))) return;
  const keys = around(1),
    sig = keys.join();
  if (sig === PS.sig) return;
  PS.sig = sig;
  PS.have = null;
  const parts = await Promise.all(keys.map(psCell));
  if (sig !== PS.sig || !ML || !ML.getSource("ps")) return;
  PS.have = new Set(keys);
  PS.F = psShare(parts.flat());
  ML.getSource("ps").setData({ type: "FeatureCollection", features: PS.F });
}
/* w polu numer|nazwa bywa sam numer („12”, „3a”, „19, 13”) */
const psIsNum = s => /^\d[\d ,/]*[a-z]?$/i.test(s);
const psName = p => [p.m, p.n].find(s => s && !psIsNum(s)) || "";
/* nazwy dopisane ręcznie (brak w OSM): klucz = ośrodek|numer|kolor */
const PS_NAMES = { "78e5f98d|31|3": "Schwarze Schneide" };
/* nazwa bywa wpisana tylko na części odcinków: przenosimy ją na resztę o tym samym numerze i kolorze w tym ośrodku, ale tylko gdy jest jedna */
function psShare(F) {
  F.forEach(({ properties: p }) => {
    if (PS_NAMES[p.k]) p.m = PS_NAMES[p.k];
  });
  const M = new Map();
  F.forEach(({ properties: p }) => {
    const s = p.k && psIsNum(p.n) && psName(p);
    if (s) M.set(p.k, M.has(p.k) && M.get(p.k) !== s ? "" : s);
  });
  F.forEach(({ properties: p }) => {
    if (p.k && !psName(p) && M.get(p.k)) p.m = M.get(p.k);
  });
  return F;
}
/* ulubione trasy (przytrzymanie albo serce w dymku) i polecane: ile kont ma daną trasę w ulubionych (`social22.sql`) */
const PS_CC = ["AT", "CH", "FR", "IT", "DE", "SI", "LI", "PL"]; /* jak ALPS w tools/pistes.py */
const PSF = { n: {}, at: 0, p: null, done: false };
const psKeyFilter = L => ["in", ["coalesce", ["get", "k"], ""], ["literal", L]];
const PS_COL = ["#2fae66", "#2b72e0", "#e0392f", "#1c2430"];
/* po 3 najczęściej wybierane trasy każdego ośrodka w każdym kolorze (bez zielonych) */
function psTop() {
  const G = {};
  Object.entries(PSF.n).forEach(([k, n]) => {
    const [p, , c] = k.split("|");
    if (n > 0 && c !== "0") (G[p + "|" + (c || "")] ||= []).push([k, n]);
  });
  return Object.values(G).flatMap(L =>
    L.sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(x => x[0])
  );
}
function psMarks() {
  pmMarks();
  if (!ML || !ML.getLayer("ps-fav")) return;
  const f = psKeyFilter([...new Set([...Object.keys(FAVR), ...psTop()])]);
  ["ps-fc", "ps-fav"].forEach(l => ML.setFilter(l, f));
}
/* zwraca tę samą obietnicę przez 5 minut; done = liczby są już pobrane (ranking „Trasy” czeka na nie) */
function psCounts() {
  if (!SBC || !store.sb) return Promise.resolve();
  if (PSF.p && Date.now() - PSF.at < 300000) return PSF.p;
  PSF.at = Date.now();
  return (PSF.p = (async () => {
    try {
      const r = await store.sb.rpc("get_run_favs");
      if (r.error) throw r.error;
      PSF.n = r.data || {};
    } catch (e) {}
    PSF.done = true;
    psMarks();
  })());
}
/* serce można dać tylko w ośrodku z „byłem” (to samo sprawdza `get_run_favs`) */
const psResort = k => R.find(r => r.id.slice(0, 8) === k.split("|")[0]);
function psToggle(k) {
  if (RO) return;
  const on = !FAVR[k],
    r = psResort(k);
  if (on && !(r && visits[r.id] && visits[r.id].s === "v")) return toast(tr("Najpierw zaznacz „Byłem”") + (r ? ": " + r.n : ""));
  if (on) FAVR[k] = 1;
  else delete FAVR[k];
  if (store.mode === "sb") PSF.n[k] = Math.max(0, (PSF.n[k] || 0) + (on ? 1 : -1));
  scheduleSave();
  psMarks();
  toast(tr(!on ? "Usunięto z ulubionych" : store.mode === "sb" ? "Dodano do ulubionych ♥" : "Zapisane. Zaloguj się, żeby liczyło się w rankingu"));
}
const psTitle = p => {
  const name = psName(p),
    num = p.n && psIsNum(p.n) ? p.n : "";
  return name ? name + (num ? ` (${num})` : "") : num || tr("Trasa bez numeru i nazwy");
};
/* karta ośrodka: „Zobacz trasy” → czarne, czerwone, niebieskie, od najczęściej polecanych */
const PS_OPEN = new Set(),
  PS_ALL = new Set();
/* trasy i wyciągi z kafelków wokół ośrodka */
function psIdx() {
  if (!PS.idx)
    PS.idx = fetch("pistes/index.json")
      .then(x => (x.ok ? x.json() : Promise.reject(x.status)))
      .then(a => new Set(a))
      .catch(() => {
        PS.idx = null;
        return new Set();
      });
  return PS.idx;
}
async function psNear(r) {
  await psIdx();
  const idx = await PS.idx,
    cell = v => Math.floor(v / PS_CELL),
    cells = [];
  for (let i = cell(r.x) - 1; i <= cell(r.x) + 1; i++) for (let j = cell(r.y) - 1; j <= cell(r.y) + 1; j++) if (idx.has(i + "_" + j)) cells.push(i + "_" + j);
  return psShare((await Promise.all(cells.map(psCell))).flat());
}
async function psRuns(r) {
  const F = await psNear(r),
    pre = r.id.slice(0, 8) + "|",
    M = new Map();
  F.forEach(({ properties: p }) => {
    if (p.k && p.k.startsWith(pre) && (p.n || psName(p)) && (!M.has(p.k) || psName(p))) M.set(p.k, p);
  });
  return [...M.values()];
}
/* najpierw polecane (ile osób ma je w ulubionych) i własne ulubione, pełna lista pod przyciskiem; PSR = ostatnio narysowana treść, żeby karta nie skakała */
const PSR = {},
  psHeart = (p, n) =>
    RO
      ? ""
      : `<button type="button" class="psh" data-fav="${esc(p.k)}" aria-pressed="${!!FAVR[p.k]}" aria-label="${esc(tr("Ulubione") + ": " + psTitle(p))}">${FAVR[p.k] ? IC.heartf : IC.heart}${n ? " " + n : ""}</button>`;
async function psCard(r) {
  const box = $("favruns");
  if (!box) return;
  const open = PS_OPEN.has(r.id),
    head = `<button type="button" class="btn favbtn" aria-expanded="${open}">${tr(open ? "Ukryj trasy" : "Wszystkie trasy")}</button>`;
  const draw = body => {
    if ($("favruns") !== box) return;
    const h = (PSR[r.id] = body);
    if (box._h !== h) box.innerHTML = box._h = h;
    const fb = box.querySelector(".favbtn");
    if (fb)
      fb.onclick = () => {
        if (!PS_OPEN.delete(r.id)) PS_OPEN.add(r.id);
        psCard(r);
      };
    box.querySelectorAll("[data-fav]").forEach(
      b =>
        (b.onclick = () => {
          psToggle(b.dataset.fav);
          psCard(r);
        })
    );
    box.querySelectorAll("[data-all]").forEach(
      b =>
        (b.onclick = () => {
          PS_ALL.add(b.dataset.all);
          psCard(r);
        })
    );
  };
  await psCounts();
  const all = await psRuns(r),
    n = p => PSF.n[p.k] || 0;
  if (!all.length) return draw("");
  const rec = all
      .filter(p => n(p) || FAVR[p.k])
      .sort((a, b) => n(b) - n(a) || !!FAVR[b.k] - !!FAVR[a.k])
      .slice(0, 3),
    recH = rec.length
      ? `<div class="sh"><b>${tr("Polecane trasy")}</b></div>${rec
          .map(
            p =>
              `<div class="favr rec"><i class="prb" style="background:${PS_COL[p.c] || "#8a93a3"}"></i><b>${esc(psTitle(p))} <span>${esc(tr(["zielona", "niebieska", "czerwona", "czarna"][p.c] || ""))}</span></b>${psHeart(p, n(p))}</div>`
          )
          .join("")}`
      : "";
  if (!open) return draw(recH + head);
  const groups = [
    [3, "Czarne"],
    [2, "Czerwone"],
    [1, "Niebieskie"]
  ].map(([c, label]) => {
    const L = all
      .filter(p => p.c === c)
      .sort((a, b) => n(b) - n(a) || !!FAVR[b.k] - !!FAVR[a.k] || !!psName(b) - !!psName(a) || psTitle(a).localeCompare(psTitle(b), "pl", { numeric: true }));
    if (!L.length) return "";
    const key = r.id + "|" + c,
      shown = PS_ALL.has(key) ? L : L.slice(0, 5);
    return `<div class="favg"><span class="tnd" style="background:${PS_COL[c]}"></span>${tr(label)}</div>${shown
      .map(p => `<div class="favr"><b>${esc(psTitle(p))}</b>${psHeart(p, n(p))}</div>`)
      .join("")}${L.length > shown.length ? `<button type="button" class="favmore" data-all="${key}">${tr("Pokaż wszystkie")} (${L.length})</button>` : ""}`;
  });
  draw(recH + head + (groups.join("") || `<div class="small" style="margin:8px 2px">${tr("Brak danych o trasach")}</div>`));
}
const psRunAt = pt =>
  ML.queryRenderedFeatures(
    [
      [pt.x - 11, pt.y - 11],
      [pt.x + 11, pt.y + 11]
    ],
    { layers: ["ps-r"] }
  ).find(x => x.properties.k);
/* przytrzymanie palca na trasie: do ulubionych / z ulubionych */
let psHeld = 0;
function psHoldBind() {
  let t = null,
    at = null;
  const stop = () => clearTimeout(t),
    down = e => {
      stop();
      if (RO || MODE !== "w" || !ML.getLayer("ps-r") || ML.getZoom() < PS_Z) return;
      if (e.originalEvent.touches && e.originalEvent.touches.length > 1) return;
      at = e.point;
      t = setTimeout(() => {
        const f = psRunAt(at);
        if (!f) return;
        psHeld = Date.now();
        if (psPop) psPop.remove();
        psToggle(f.properties.k);
      }, 550);
    },
    move = e => at && Math.hypot(e.point.x - at.x, e.point.y - at.y) > 8 && stop();
  ML.on("mousedown", down);
  ML.on("touchstart", down);
  ML.on("mousemove", move);
  ML.on("touchmove", move);
  ["mouseup", "touchend", "touchcancel", "movestart", "zoomstart"].forEach(n => ML.on(n, stop));
}
/* dymek trasy: nazwa (numer) i serce z liczbą polubień */
let psPop = null;
/* długość trasy w m: najdłuższe przejście po jej odcinkach (ten sam ośrodek, numer i kolor), żeby warianty się nie sumowały */
function psLen(k, ll) {
  return psLongest(
    (PS.F || []).filter(f => f.properties.k === k).map(f => f.geometry.coordinates),
    ll
  );
}
/* najdłuższe przejście po zbiorze linii (od części najbliższej stuknięcia): {m, path} */
function psLongest(lines, ll) {
  const A = new Map(),
    P = new Map(),
    kx = Math.cos((ll.lat * Math.PI) / 180);
  lines.forEach(L =>
    L.forEach((c, i) => {
      const n = c.join();
      if (!A.has(n)) (A.set(n, []), P.set(n, c));
      if (!i) return;
      const m = L[i - 1].join(),
        d = rnM(c, L[i - 1]);
      (A.get(n).push([m, d]), A.get(m).push([n, d]));
    })
  );
  if (!A.size) return { m: 0, path: [] };
  const far = from => {
    const D = new Map([[from, 0]]),
      back = new Map(),
      Q = [from];
    while (Q.length) {
      const n = Q.shift();
      for (const [m, d] of A.get(n))
        if (!D.has(m) || D.get(n) + d < D.get(m) - 0.5) {
          D.set(m, D.get(n) + d);
          back.set(m, n);
          Q.push(m);
        }
    }
    const [end, len] = [...D].reduce((a, b) => (b[1] > a[1] ? b : a));
    return { end, len, back };
  };
  const dist = n => Math.hypot((P.get(n)[0] - ll.lng) * kx, P.get(n)[1] - ll.lat);
  const F = far(far([...A.keys()].reduce((a, b) => (dist(b) < dist(a) ? b : a))).end),
    path = [];
  for (let n = F.end; n !== undefined; n = F.back.get(n)) path.push(P.get(n));
  return { m: F.len, path };
}
/* podświetlenie stukniętej trasy albo wyciągu (dokładnie ten przebieg, którego dotyczy dymek); null = zdejmij */
function psHi(path, map = ML) {
  if (!map) return;
  const data = path ? { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: path } } : mlEmpty();
  try {
    if (!map.getSource("ps-hi")) {
      if (!path) return;
      map.addSource("ps-hi", { type: "geojson", data });
    } else map.getSource("ps-hi").setData(data);
    [
      ["ps-hc", "#ffc400", 11],
      ["ps-h", "#ffffff", 3]
    ].forEach(([id, color, width]) => {
      if (!map.getLayer(id))
        map.addLayer({
          id,
          type: "line",
          source: "ps-hi",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": color, "line-width": width }
        });
    });
    ["ps-hc", "ps-h", "ps-num"].forEach(l => map.getLayer(l) && map.moveLayer(l));
  } catch (e) {}
}
/* cały przebieg stukniętej linii (z mapy przychodzi przycięta do kafelka) */
function psLine(f, ll, list = PS.F) {
  const same = JSON.stringify(f.properties),
    d = x => Math.min(...x.geometry.coordinates.map(c => rnM(c, [ll.lng, ll.lat]))),
    L = (list || []).filter(x => JSON.stringify(x.properties) === same);
  return (L.length ? L.reduce((a, b) => (d(b) < d(a) ? b : a)) : f).geometry.coordinates;
}
/* druga linijka dymka: to, co o trasie albo wyciągu jest w OpenStreetMap (czego brak, tego nie pokazujemy) */
const PS_LIFT = {
  cable_car: "Kolej linowa",
  gondola: "Gondola",
  chair_lift: "Krzesło",
  mixed_lift: "Kolej mieszana",
  drag_lift: "Orczyk",
  "t-bar": "Orczyk",
  "j-bar": "Orczyk",
  platter: "Talerzyk",
  rope_tow: "Wyciągarka",
  magic_carpet: "Taśma",
  funicular: "Kolej linowo-terenowa",
  railway: "Kolej zębata"
};
const psInfo = p => (p.x ? JSON.parse(p.x) : {});
const psLiftText = x =>
  [
    x.t && PS_LIFT[x.t] && tr(PS_LIFT[x.t]) + (x.o ? ` ${x.o} ${tr("os.")}` : ""),
    x.d && `≈ ${Math.max(1, Math.round(x.d / 60))} min`,
    x.c && `${x.c} ${tr("os./h")}`,
    x.b && tr("osłona"),
    x.h && tr("podgrzewane")
  ]
    .filter(Boolean)
    .join(" · ");
const psRunText = x => [x.l && tr("oświetlona"), x.g === "mogul" && tr("muldy"), x.g === "backcountry" && tr("nieratrakowana")].filter(Boolean);
/* różnica wysokości i średnie nachylenie zmierzonego przebiegu (z danych terenu) dopisują się do dymka po chwili */
async function psDrop(pop, path, len) {
  const S = [];
  path.forEach((b, i) => {
    const a = path[i - 1] || b,
      k = Math.max(1, Math.ceil(rnM(a, b) / 50));
    for (let j = 1; j <= k; j++) S.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  });
  const E = await Promise.all(S.map(rtEle)).catch(() => null),
    el = E && pop.isOpen() && pop.getElement().querySelector(".psd");
  if (!el) return;
  const h = Math.max(...E) - Math.min(...E);
  if (h < 10) return;
  el.textContent = [`↕\uFE0E ${Math.round(h / 10) * 10} m`, `${tr("śr.")} ${Math.round((h / len) * 100)}%`, el.textContent].filter(Boolean).join(" · ");
}
/* dymek trasy narciarskiej: ten sam na zwykłej mapie i w oknie 3D */
function psCardPop(map, p, ll, run) {
  const len = run.m,
    heart = () => `${FAVR[p.k] ? IC.heartf : IC.heart}${PSF.n[p.k] ? " " + PSF.n[p.k] : ""}`;
  if (psPop) psPop.remove();
  psPop = new maplibregl.Popup({ offset: 8, closeButton: false, focusAfterOpen: false, maxWidth: tnPopW(), className: "hmpop tnp psp" })
    .setLngLat(ll)
    .setHTML(
      `<div class="tnpop"><div class="tnr"><span class="tnd" style="background:${PS_COL[p.c] || "#8a93a3"}"></span><b>${esc(psTitle(p))}</b>${len ? `<span class="psl">≈ ${len < 950 ? Math.round(len / 50) * 50 + " m" : (len / 1000).toFixed(1).replace(".", ",") + " km"}</span>` : ""}${p.k && !RO ? `<button type="button" class="psh" aria-label="${esc(tr("Ulubione"))}">${heart()}</button>` : ""}</div><div class="psd">${esc(psRunText(psInfo(p)).join(" · "))}</div></div>`
    )
    .addTo(map);
  if (len) psDrop(psPop, run.path, len);
  const b = psPop.getElement().querySelector(".psh");
  if (b)
    b.onclick = () => {
      psToggle(p.k);
      b.innerHTML = heart();
    };
  return psPop;
}
/* dymek wyciągu z podświetleniem przebiegu (płaska mapa i okno 3D) */
function psLiftPop(map, l, ll, list) {
  if (psPop) psPop.remove();
  psPop = new maplibregl.Popup({ offset: 8, closeButton: false, focusAfterOpen: false, maxWidth: tnPopW(), className: "hmpop tnp psp" })
    .setLngLat(ll)
    .setHTML(
      `<div class="tnpop"><div class="tnr">${IC.lift}<b>${esc(l.properties.n || tr("Wyciąg bez nazwy"))}</b></div><div class="psd">${esc(psLiftText(psInfo(l.properties)))}</div></div>`
    )
    .addTo(map);
  psHi(psLine(l, ll, list), map);
  psPop.on("close", () => psHi(null, map));
}
/* ---------- lato: koleje z tych samych kafelków pistes/ (linowe, gondole, linowo-terenowe) na dużej mapie i mapach miejsc ----------
   Krzesełek, orczyków i taśm nie pokazujemy. Dane nie mówią, czy kolej kursuje latem, więc interfejs tego nie twierdzi */
const LF_Z = 9.4,
  LF_T = ["cable_car", "gondola", "mixed_lift", "funicular"],
  LF = new Map(),
  /* duża mapa: koleje razem ze znakowanymi szlakami, nie wcześniej */
  lfZ = map => (map === ML ? TN_Z : LF_Z);
function lfCell(k) {
  let p = LF.get(k);
  if (!p) {
    p = fetch("pistes/" + k + ".json")
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(j => j.l.flatMap((a, i) => (LF_T.includes(((j.i || [])[i] || {}).t) ? [psFeature("l", 0, a, (j.n || [])[i], "", "", j.i[i])] : [])))
      .catch(() => {
        LF.delete(k);
        return [];
      });
    LF.set(k, p);
  }
  return p;
}
/* stacje: końce linii; bez końców wspólnych dla odcinków tej samej kolei (mijanka) i bez krótkich kawałków do 200 m */
function lfStations(F) {
  const ends = f => [f.geometry.coordinates[0], f.geometry.coordinates[f.geometry.coordinates.length - 1]],
    id = (f, c) => f.properties.n.toLowerCase() + "|" + c.join(),
    n = new Map(),
    out = new Map();
  F.forEach(f => ends(f).forEach(c => n.set(id(f, c), (n.get(id(f, c)) || 0) + 1)));
  F.forEach(f => {
    const [a, b] = ends(f);
    if (rnM(a, b) < 200) return;
    [a, b].forEach(c => {
      if (n.get(id(f, c)) < 2) out.set(c.join(), { type: "Feature", properties: { t: "s" }, geometry: { type: "Point", coordinates: c } });
    });
  });
  return [...out.values()];
}
/* linie pod nazwami, punktami, szlakami i linią trasy */
function lfDraw(map, data) {
  const s = map.getSource("lf");
  if (s) return s.setData(data);
  map.addSource("lf", { type: "geojson", data, tolerance: 0.6, attribution: "Koleje: © OpenStreetMap, OpenSkiMap" });
  const low = ["tn-c", "tc", "rl-c", "hm-lab"],
    before = map.getLayersOrder().find(id => low.includes(id) || map.getLayer(id).type === "symbol"),
    w = (a, b, c) => ["interpolate", ["linear"], ["zoom"], 10, a, 13, b, 16, c],
    line = ["==", ["get", "t"], "l"],
    add = l => map.addLayer({ source: "lf", minzoom: lfZ(map), ...l }, before);
  add({ id: "lf-c", type: "line", filter: line, paint: { "line-color": "#ffffff", "line-width": w(2.4, 3.8, 5.5), "line-opacity": 0.75 } });
  add({ id: "lf-l", type: "line", filter: line, paint: { "line-color": "#4a5568", "line-width": w(0.9, 1.5, 2.5) } });
  add({ id: "lf-t", type: "line", minzoom: 12, filter: line, paint: { "line-color": "#4a5568", "line-width": w(3, 5, 8), "line-dasharray": [0.15, 2.2] } });
  add({
    id: "lf-s",
    type: "circle",
    filter: ["==", ["get", "t"], "s"],
    paint: { "circle-color": "#ffffff", "circle-radius": w(2.2, 3.4, 5), "circle-stroke-color": "#4a5568", "circle-stroke-width": 1.6 }
  });
}
/* tylko kafelki z okolicy kadru; liczone bez rzutowania, bo lot kamery w 3D woła to w każdej klatce */
async function lfLoad(map) {
  try {
    if (MODE !== "s" || map.getZoom() < lfZ(map)) return;
    const c = map.getCenter(),
      d = Math.min(0.35, (map.getContainer().clientWidth * 360) / (512 * 2 ** map.getZoom())) * (map.getPitch() > 30 ? 1.5 : 1),
      cell = v => Math.floor(v / PS_CELL),
      idx = await psIdx(),
      keys = [];
    for (let i = cell(c.lng - d); i <= cell(c.lng + d); i++)
      for (let j = cell(c.lat - d * 0.7); j <= cell(c.lat + d * 0.7); j++) if (idx.has(i + "_" + j)) keys.push(i + "_" + j);
    const sig = keys.join();
    if (map.lfSig === sig && (!sig || map.getSource("lf"))) return;
    map.lfSig = sig;
    const F = (await Promise.all(keys.map(lfCell))).flat();
    await m3Still(map);
    if (map.lfSig !== sig || MODE !== "s") return;
    map.lfF = F;
    lfDraw(map, { type: "FeatureCollection", features: F.concat(lfStations(F)) });
  } catch (e) {
    map.lfSig = null; // styl jeszcze się wczytuje albo mapa już usunięta: następna próba po „idle”
  }
}
const lfAt = (map, pt, d, layers) =>
  map.queryRenderedFeatures(
    [
      [pt.x - d, pt.y - d],
      [pt.x + d, pt.y + d]
    ],
    { layers: layers.filter(l => map.getLayer(l)) }
  )[0];
/* znak stacji pod palcem (i żadnego celu obok): wtedy szlak ustępuje, bo przy torach Gubałówki idzie tuż obok i inaczej nie dałoby się jej stuknąć */
function lfStationAt(map, pt) {
  if (MODE !== "s" || !map.getLayer("lf-s") || lfAt(map, pt, 16, ["pm-p", "pu-p", "hk-p", "pp", "po", "pn", "hm-lab"])) return null;
  return lfAt(map, pt, 8, ["lf-s"]) || null;
}
/* ten sam dymek co zimą; punkt celu i szlak (poza znakiem stacji) mają pierwszeństwo */
function lfTap(map, pt, ll) {
  if (MODE !== "s" || !map.getLayer("lf-l")) return false;
  const st = lfStationAt(map, pt);
  if (!st && (lfAt(map, pt, 16, ["pp", "po", "pn", "hm-lab"]) || lfAt(map, pt, 10, ["tr", "tn-r", "rl-l"]))) return false;
  const c = st && st.geometry.coordinates,
    l = st ? map.lfF.find(f => [f.geometry.coordinates[0], f.geometry.coordinates.at(-1)].some(e => rnM(e, c) < 30)) : lfAt(map, pt, 10, ["lf-l"]);
  if (!l) return false;
  psLiftPop(map, l, ll, map.lfF);
  return true;
}
/* mapy miejsc (mapka u góry karty, okno 3D, mapa szlaków huba); duża mapa ma to w swoich „idle” i „click” */
function lfBind(map) {
  if (map.lfOn) return;
  map.lfOn = true;
  map.on("moveend", () => lfLoad(map));
  map.on("idle", () => lfLoad(map));
  map.on("click", e => {
    const t = e.originalEvent && e.originalEvent.target;
    /* znacznik (cel, start) ma własne działanie; w czasie układania trasy stuknięcie należy do niej */
    if ((t && t.closest && t.closest(".maplibregl-marker")) || map.getContainer().closest(".rton")) return;
    lfTap(map, e.point, e.lngLat);
  });
  lfLoad(map);
}
function psTap(pt, ll) {
  if (Date.now() - psHeld < 900) return true; // puszczenie palca po przytrzymaniu
  if (MODE !== "w" || !ML.getLayer("ps-r") || ML.getZoom() < PS_Z) return false;
  const box = d => [
      [pt.x - d, pt.y - d],
      [pt.x + d, pt.y + d]
    ],
    dotL = ["pm-p", "pu-p"].filter(l => ML.getLayer(l));
  if (dotL.length && ML.queryRenderedFeatures(box(22), { layers: dotL }).length) return false; // kropka ośrodka ma pierwszeństwo
  const lift = d => ML.getLayer("ps-l") && ML.queryRenderedFeatures(box(d), { layers: ["ps-l"] })[0],
    F = ML.queryRenderedFeatures(box(10), { layers: ["ps-r"] }),
    f = F.find(x => x.properties.n) || F[0],
    l = lift(5) || (!f && lift(11)); // wyciąg wygrywa tylko, gdy stuknięto prosto w niego albo obok nie ma trasy
  if (l) {
    psLiftPop(ML, l, ll);
    return true;
  }
  if (!f) return false;
  const p = f.properties,
    run = p.k ? psLen(p.k, ll) : { m: 0, path: [] };
  const pop = psCardPop(ML, p, ll, run);
  psHi(run.path.length > 1 ? run.path : psLine(f, ll));
  pop.on("close", () => psHi(null));
  return true;
}
