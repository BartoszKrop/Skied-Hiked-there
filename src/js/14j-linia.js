/* ---------- rysunek trasy po szlakach: sieć z kafelków szlaki/ jako graf, najkrótsze przejście między punktami = pogrubione szlaki w ich kolorach ----------
   Tylko obrazek „tędy mniej więcej”, bez liczb i bez nawigacji (decyzja właściciela); do pójścia służy Mapy.com.
   Gdzie punkt leży za daleko od szlaku albo szlaki się nie łączą, odcinka nie ma (bez prostych linii). */
const RN = { g: new Map(), leg: new Map() };
const rnM = (a, b) => Math.hypot((a[0] - b[0]) * 111320 * Math.cos((a[1] * Math.PI) / 180), (a[1] - b[1]) * 110574);
function rnBuild(F) {
  const id = new Map(),
    P = [],
    A = [],
    S = [],
    G = new Map(), // odcinki w kratkach 0,004° (szukanie najbliższego szlaku)
    node = c => {
      const k = Math.round(c[0] * 1e5) * 1e8 + Math.round(c[1] * 1e5);
      let i = id.get(k);
      if (i == null) (id.set(k, (i = P.length)), P.push(c), A.push([]));
      return i;
    };
  F.forEach(f => {
    const L = f.geometry.coordinates.map(node),
      c = f.properties.c;
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]];
      if (a === b || A[a].some(e => e[0] === b)) continue;
      const d = rnM(P[a], P[b]);
      A[a].push([b, d, c]);
      A[b].push([a, d, c]);
      S.push([a, b, c]);
      const [x0, x1] = [P[a][0], P[b][0]].map(v => Math.floor(v / 0.004)).sort((q, w) => q - w),
        [y0, y1] = [P[a][1], P[b][1]].map(v => Math.floor(v / 0.004)).sort((q, w) => q - w);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) (G.get(x + "_" + y) || G.set(x + "_" + y, []).get(x + "_" + y)).push(S[S.length - 1]);
    }
  });
  const g = { P, A, G };
  /* uproszczenie linii gubi czasem węzeł rozwidlenia: luźny koniec doczepiamy do szlaku obok (do 25 m) */
  A.map((e, i) => (e.length === 1 ? i : -1))
    .filter(i => i >= 0)
    .forEach(i => {
      const s = rnSnap(g, P[i], 25, i);
      if (s) [s.a, s.b].forEach(b => A[i].some(e => e[0] === b) || (A[i].push([b, s.d + rnM(s.c, P[b]), s.k]), A[b].push([i, s.d + rnM(s.c, P[b]), s.k])));
    });
  return g;
}
/* najbliższe miejsce na szlaku (max do ok. 280 m: sąsiednie kratki) */
function rnSnap(g, c, max, skip = -1) {
  const kx = 111320 * Math.cos((c[1] * Math.PI) / 180),
    ky = 110574;
  let best = null,
    bd = max;
  const X = Math.floor(c[0] / 0.004),
    Y = Math.floor(c[1] / 0.004),
    near = [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => g.G.get(X + i + "_" + (Y + j)) || []));
  for (const [a, b, k] of near) {
    if (a === skip || b === skip) continue;
    const ax = (g.P[a][0] - c[0]) * kx,
      ay = (g.P[a][1] - c[1]) * ky,
      bx = (g.P[b][0] - c[0]) * kx,
      by = (g.P[b][1] - c[1]) * ky,
      dx = bx - ax,
      dy = by - ay,
      t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))),
      d = Math.hypot(ax + dx * t, ay + dy * t);
    if (d < bd) ((bd = d), (best = { a, b, k, d, c: [c[0] + (ax + dx * t) / kx, c[1] + (ay + dy * t) / ky] }));
  }
  return best;
}
function rnPath(g, from, to) {
  const s = rnSnap(g, from, 250),
    e = rnSnap(g, to, 250);
  if (!s || !e) return [];
  if (s.a === e.a && s.b === e.b) return rnGeo([s.c, e.c], [s.k]);
  const D = new Map(),
    prev = new Map(),
    done = new Set(),
    H = [], // kopiec [odległość, węzeł]
    put = (d, n, p, k) => {
      if (D.has(n) && D.get(n) <= d) return;
      D.set(n, d);
      prev.set(n, [p, k]);
      let i = H.push([d, n]) - 1;
      while (i) {
        const u = (i - 1) >> 1;
        if (H[u][0] <= H[i][0]) break;
        [H[u], H[i]] = [H[i], H[u]];
        i = u;
      }
    },
    pop = () => {
      const top = H[0],
        z = H.pop();
      if (H.length) {
        H[0] = z;
        for (let i = 0; ;) {
          let m = i;
          for (const c of [2 * i + 1, 2 * i + 2]) if (c < H.length && H[c][0] < H[m][0]) m = c;
          if (m === i) break;
          [H[m], H[i]] = [H[i], H[m]];
          i = m;
        }
      }
      return top;
    };
  [s.a, s.b].forEach(n => put(rnM(s.c, g.P[n]), n, -1, s.k));
  let best = Infinity,
    end = -1;
  while (H.length) {
    const [d, n] = pop();
    if (d >= best) break;
    if (done.has(n)) continue;
    done.add(n);
    if (n === e.a || n === e.b) {
      const q = d + rnM(g.P[n], e.c);
      if (q < best) ((best = q), (end = n));
    }
    for (const [m, l, k] of g.A[n]) if (!done.has(m)) put(d + l, m, n, k);
  }
  if (end < 0) return [];
  const L = [e.c],
    K = [e.k]; // K[i] = kolor odcinka L[i]–L[i + 1]
  for (let n = end; n >= 0;) {
    const [p, k] = prev.get(n);
    L.push(g.P[n]);
    K.push(k);
    n = p;
  }
  return rnGeo([...L, s.c], K);
}
/* kolejne odcinki tego samego koloru w jedną linię */
function rnGeo(L, K) {
  const out = [];
  K.forEach((c, i) => {
    const z = out[out.length - 1];
    if (z && z.properties.c === c) z.geometry.coordinates.push(L[i + 1]);
    else out.push({ type: "Feature", properties: { c }, geometry: { type: "LineString", coordinates: [L[i], L[i + 1]] } });
  });
  return out;
}
/* cała trasa jako GeoJSON; null, gdy nie ma tu sieci szlaków. Graf z kafelków wokół punktów huba (ten sam przy kolejnych punktach),
   a gdy hub jest rozległy, tylko wokół samej trasy; pamiętane 3 ostatnie */
async function rtLine(r, p) {
  const P = p.map(k => (rtFind(r, k) || {}).ll).filter(Boolean);
  if (P.length < 2) return null;
  const idx = await tnIdx(),
    cells = (L, m) => {
      const [X, Y] = [0, 1].map(a => L.map(q => q[a])),
        [x0, x1, y0, y1] = [Math.min(...X) - m, Math.max(...X) + m, Math.min(...Y) - m, Math.max(...Y) + m].map(v => Math.floor(v / TN_CELL)),
        out = [];
      for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) if (idx.has(a + "_" + b)) out.push(a + "_" + b);
      return out;
    },
    hub = cells([...pmGeo(r).p, ...P], 0.02),
    C = hub.length <= 9 ? hub : cells(P, 0.03);
  if (!C.length || C.length > 12) return null;
  const id = C.join();
  if (!RN.g.has(id)) {
    RN.leg.clear();
    if (RN.g.size > 2) RN.g.delete(RN.g.keys().next().value);
    const g = Promise.all(C.map(tnCell)).then(F => rnBuild(F.flat()));
    RN.g.set(id, g);
    g.catch(() => RN.g.delete(id));
  }
  const g = await RN.g.get(id);
  let full = true; // czy każdy odcinek dało się poprowadzić po szlakach
  const path = [];
  const out = {
    type: "FeatureCollection",
    legs: P.slice(1).map((c, i) => {
      const k = id + "|" + P[i].join() + ">" + c.join();
      if (!RN.leg.has(k)) {
        if (RN.leg.size > 200) RN.leg.clear();
        RN.leg.set(k, rnPath(g, P[i], c));
      }
      const F = RN.leg.get(k),
        L = F.flatMap(x => x.geometry.coordinates);
      if (!L.length) full = false;
      else path.push(...(rnM(L[0], P[i]) > rnM(L[L.length - 1], P[i]) ? L.reverse() : L));
      return F;
    }),
    path: full ? path : null,
    id // graf w RN.g („Przejdź trasę”, 14m)
  };
  out.features = out.legs.flat();
  /* czy trasa idzie którymś odcinkiem z łańcuchami: porównanie kolejnych par węzłów linii z odcinkami z kafelków */
  const key = (a, b) => [a.join(), b.join()].sort().join(" "),
    hard = new Set();
  (await Promise.all(C.map(tnCell))).flat().forEach(f => {
    if (f.properties.h) f.geometry.coordinates.forEach((c, i, L) => i && hard.add(key(L[i - 1], c)));
  });
  /* te odcinki jako osobne linie (czerwony brzeg na mapie) i jako przedziały w metrach od startu (profil, film, „Jestem na trasie”) */
  const cut = (L, put) => {
    let run = null,
      d = 0;
    L.forEach((c, i) => {
      if (!i) return;
      const h = hard.has(key(L[i - 1], c)),
        d0 = d;
      d += rnM(L[i - 1], c);
      if (h && run) (run.c.push(c), (run.b = d));
      else if (h) put((run = { a: d0, b: d, c: [L[i - 1], c] }));
      else run = null;
    });
  };
  out.hard = [];
  out.hr = [];
  if (hard.size) {
    out.features.forEach(f => cut(f.geometry.coordinates, q => out.hard.push(q)));
    if (out.path) cut(out.path, q => out.hr.push(q));
  }
  out.chain = out.hard.length > 0;
  return out;
}
/* szacunek dla trasy: km po szlakach, podejścia z danych terenu, czas 4,5 km/h + 1 h na 600 m w górę; bez pełnej linii nic */
const RTE = { num: new Map(), tiles: new Map(), chain: new Map(), prof: new Map() };
function rtEleTile(x, y) {
  const k = x + "/" + y;
  if (!RTE.tiles.has(k)) {
    const g = demGet("11/" + k, null, true).then(
      d =>
        new Promise((ok, no) => {
          const img = new Image(),
            u = URL.createObjectURL(new Blob([d]));
          img.onload = () => {
            const c = document.createElement("canvas");
            c.width = c.height = 512;
            const q = c.getContext("2d", { willReadFrequently: true });
            q.drawImage(img, 0, 0);
            URL.revokeObjectURL(u);
            ok(q.getImageData(0, 0, 512, 512).data);
          };
          img.onerror = no;
          img.src = u;
        })
    );
    RTE.tiles.set(k, g);
    g.catch(() => RTE.tiles.delete(k));
  }
  return RTE.tiles.get(k);
}
async function rtEle([lon, lat]) {
  const n = 2048,
    s = Math.sin((lat * Math.PI) / 180),
    x = ((lon + 180) / 360) * n,
    y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n,
    d = await rtEleTile(Math.floor(x), Math.floor(y)),
    i = (Math.floor((y % 1) * 512) * 512 + Math.floor((x % 1) * 512)) * 4;
  return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
}
/* punkty co ok. 50 m wzdłuż linii, ich wysokości → {up, down} w metrach */
async function rtClimb(L) {
  const S = [L[0]];
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1],
      b = L[i],
      k = Math.ceil(rnM(a, b) / 50);
    for (let j = 1; j <= k; j++) S.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  }
  const E = await Promise.all(S.map(rtEle));
  let d = 0;
  const prof = E.map((e, i) => [(d += i ? rnM(S[i - 1], S[i]) : 0), e]);
  let up = 0,
    down = 0,
    at = E[0];
  E.forEach(e => {
    if (Math.abs(e - at) > 8) {
      // próg 8 m tłumi szum terenu
      if (e > at) up += e - at;
      else down += at - e;
      at = e;
    }
  });
  return { up, down, prof, pts: S };
}
/* czas przejścia: 4,5 km/h + 1 h na 600 m w górę, do kwadransa */
function rtTime(m, up) {
  const min = Math.max(15, Math.round((m / 4500 + up / 600) * 4) * 15);
  return min < 60 ? min + " min" : Math.floor(min / 60) + " h" + (min % 60 ? " " + (min % 60) + " min" : "");
}
/* przedziały z łańcuchami: krótkie przerwy (do 120 m) sklejone, bo między łańcuchami i tak trzeba uważać; m = ile ich jest naprawdę */
function rtHard(L) {
  const R = [];
  let m = 0;
  L.forEach(({ a, b }) => {
    m += b - a;
    const z = R[R.length - 1];
    if (z && a - z[1] < 120) z[1] = Math.max(z[1], b);
    else R.push([a, b]);
  });
  return { R, m };
}
/* czerwone pasy na profilu; len = długość profilu w metrach */
const rtHardBars = (R, len) =>
  R.map(([a, b]) => `<u style="left:${((a / len) * 100).toFixed(2)}%;width:${Math.max(2, ((b - a) / len) * 100).toFixed(2)}%"></u>`).join("");
/* {km, up, down, t}; null = nie wszystkie punkty łączą szlaki; undefined = nie ma tu sieci szlaków; bez danych terenu samo km */
async function rtCount(r, p) {
  const l = await rtLine(r, p),
    L = l && l.path,
    key = r.id + "|" + p.join(";");
  if (l && l.chain) RTE.chain.set(key, rtHard(l.hr));
  if (!l) return undefined;
  if (!L || !L.length) return null;
  let m = 0;
  for (let i = 1; i < L.length; i++) m += rnM(L[i - 1], L[i]);
  const km = (m / 1000).toFixed(1).replace(".", ",");
  try {
    const { up, down, prof, pts } = await rtClimb(L),
      h = v => Math.round(v / 10) * 10;
    /* gdzie na linii leżą punkty trasy: pierwsze zbliżenie, licząc od poprzedniego punktu */
    let from = 0;
    const marks = [];
    p.forEach((k, n) => {
      const c = (rtFind(r, k) || {}).ll;
      if (!c) return;
      let best = from,
        bd = Infinity;
      for (let i = from; i < pts.length; i++) {
        const q = rnM(pts[i], c);
        if (q < bd) ((bd = q), (best = i));
        else if (bd < 80 && q > 200) break;
      }
      from = best;
      marks.push({ i: best, n: n + 1, k });
    });
    RTE.prof.set(key, { r, prof, pts, marks });
    return { km, up: h(up), down: h(down), t: rtTime(m, up) };
  } catch (e) {
    return { km };
  }
}
/* trzy liczby, profil i ostrzeżenie; q: undefined = jeszcze liczy (puste pola tej samej wysokości, panel nie skacze) */
function rtEstHtml(key, q) {
  const c = (v, s) => `<span><b>${v}</b><small>${s}</small></span>`,
    u = (v, m) => `${v} <i>${m}</i>`;
  if (q === undefined) return `<div class="rtnum wait">${c("&nbsp;", "&nbsp;").repeat(3)}</div><div class="rtprof wait"></div>`;
  if (!q) return `<div class="rtnone">${tr("Tych punktów nie łączą znakowane szlaki, więc nie policzę długości i czasu.")}</div>`;
  return `<div class="rtnum">${c(u(q.km, "km"), tr("długość"))}${q.t ? c("↑ " + u(q.up, "m"), "↓ " + q.down + " m") + c(q.t.replace(/(h|min)/g, "<i>$1</i>"), tr("szacowany czas")) : ""}</div>${
    RTE.prof.has(key) ? `<div class="rtprof" data-k="${esc(key)}" onclick="rtProfTap(event, this)">${rtProfSvg(key)}</div>` : ""
  }${RTE.chain.has(key) ? `<div class="rtwarn" role="alert">${IC.warn}<span>${tr("Na trasie są łańcuchy lub inne ubezpieczenia")}<small><i></i>${tr("na czerwono")}${RTE.chain.get(key).m >= 50 ? `, ${tr("razem ok.")} ${rtHardM(RTE.chain.get(key).m)}` : ""}</small></span></div>` : ""}${rtDay(key)}`;
}
const rtHardM = m => (m < 1000 ? Math.round(m / 50) * 50 + " m" : (m / 1000).toFixed(1).replace(".", LANG === "en" ? "." : ",") + " km");
/* blok z szacunkiem; dopełnia się sam po policzeniu */
function rtEst(r, p) {
  const key = r.id + "|" + p.join(";"),
    had = RTE.num.get(key);
  if (had === undefined && p.length > 1)
    setTimeout(async () => {
      let q, h;
      try {
        q = await rtCount(r, p);
        if (q === null || (q && q.t)) RTE.num.set(key, q);
        h = q === undefined ? "" : rtEstHtml(key, q);
      } catch (e) {
        h = ""; // brak sieci: policzy przy następnym otwarciu
      }
      document.querySelectorAll(".rtest").forEach(el => {
        if (el.dataset.k !== key) return;
        el.innerHTML = h;
        el.classList.add("in");
      });
      rtDayFill();
    });
  if (had) setTimeout(rtDayFill);
  return `<div class="rtest" data-k="${esc(key)}">${p.length > 1 ? rtEstHtml(key, had) : ""}</div>`;
}
/* profil wysokości: linia, krążki punktów trasy, wysokość najwyższego miejsca, pod osią kilometry */
function rtProfSvg(key) {
  const o = RTE.prof.get(key);
  if (!o) return "";
  const P = o.prof,
    len = P[P.length - 1][0],
    E = P.map(q => q[1]),
    lo = Math.min(...E),
    hi = Math.max(...E),
    top = P[E.indexOf(hi)],
    span = Math.max(100, hi - lo), // płaska trasa nie udaje gór
    x = m => +((m / len) * 100).toFixed(2),
    y = e => +(94 - ((e - lo) / span) * 78).toFixed(2),
    step = Math.max(1, Math.ceil(P.length / 200)),
    line = P.filter((q, i) => !(i % step) || i === P.length - 1)
      .map(q => x(q[0]) + " " + y(q[1]))
      .join("L"),
    km = len / 1000,
    tick = [0.5, 1, 2, 5, 10, 20, 50].find(s => km / s <= 5) || 100,
    ticks = [];
  for (let v = 0; v < km - tick * 0.7; v += tick) ticks.push(v);
  ticks.push(km);
  const n = v => (Math.round(v * 10) / 10).toString().replace(".", ",");
  let last = -9; // krążki obok siebie: drugi zostaje samą kropką
  const marks = o.marks
    .map(({ i, n, k }) => {
      const at = x(P[i][0]),
        near = at - last < 5;
      if (!near) last = at;
      return `<b class="rtno ${rtKind(o.r, k)}${near ? " dot" : ""}" style="left:${at}%;top:${y(P[i][1])}%">${near ? "" : n}</b>`;
    })
    .join("");
  return `<div class="rtpg" role="img" aria-label="${esc(tr("Profil wysokości"))}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="M0 100L${line}L100 100Z"/><path class="l" d="M${line}"/></svg>${RTE.chain.has(key) ? rtHardBars(RTE.chain.get(key).R, len) : ""}<em style="left:${Math.min(92, Math.max(8, x(top[0])))}%">${Math.round(hi)} m</em>${marks}<s hidden></s></div><div class="rtpx">${ticks.map((v, i) => `<span style="left:${x(v * 1000)}%">${n(v)}${i === ticks.length - 1 ? " km" : ""}</span>`).join("")}</div>`;
}
/* stuknięcie w profil: kropka na profilu i na mapie; mapa przesuwa się tylko, gdy miejsce jest poza widokiem (bez zmiany zoomu) */
function rtProfTap(e, el) {
  const o = RTE.prof.get(el.dataset.k),
    g = el.querySelector(".rtpg"),
    sh = el.closest("#trsh, #rtsh, .m3rt"), // w kreatorze profil jest pod mapą
    in3 = sh && sh.matches(".m3rt"),
    map = in3 ? M3 && M3.map : sh && (sh.id === "trsh" || (RV && sh.id === "rtsh")) ? ML : ($("rtmap") || {}).rtMl;
  if (!o || !g) return;
  const b = g.getBoundingClientRect(),
    len = o.prof[o.prof.length - 1][0],
    d = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * len,
    i = Math.max(
      0,
      o.prof.findIndex(q => q[0] >= d)
    ),
    c = g.querySelector("s");
  c.hidden = false;
  c.style.left = (o.prof[i][0] / len) * 100 + "%";
  if (!map) return;
  if (map.rtAt) map.rtAt.remove();
  const dot = document.createElement("div");
  dot.className = "rtat";
  map.rtAt = (in3 ? m3Calm : m3mMark)(new maplibregl.Marker({ element: dot }).setLngLat(o.pts[i]).addTo(map));
  if (in3) return; // kamery w 3D nie ruszamy
  const q = map.project(o.pts[i]),
    m = map.getContainer().getBoundingClientRect(),
    under = sh ? sh.getBoundingClientRect().top - m.top : m.height;
  if (q.x < 10 || q.x > m.width - 10 || q.y < 10 || q.y > Math.min(m.height, under) - 10)
    map.easeTo({ center: o.pts[i], offset: [0, -(m.height - under) / 2], duration: 300 });
}
/* linia na dowolnej mapie MapLibre; null = zdejmij. Gdy trasie przybył tylko ostatni odcinek, linia do niego dojeżdża (nie na terenie 3D i nie przy ograniczonym ruchu) */
/* odcinki z łańcuchami: szeroki czerwony brzeg pod białym (widać go też na czerwonym szlaku) i trójkąt na początku */
function rtHardOn(map, H) {
  const f = (geometry, properties = {}) => ({ type: "Feature", properties, geometry }),
    at = [];
  H.forEach(q => at.every(p => rnM(p, q.c[0]) > 350) && at.push(q.c[Math.floor(q.c.length / 2)]));
  const d = {
    type: "FeatureCollection",
    features: [...H.map(q => f({ type: "LineString", coordinates: q.c })), ...at.map(c => f({ type: "Point", coordinates: c }))]
  };
  if (map.getSource("rlh")) return map.getSource("rlh").setData(d);
  if (!H.length) return;
  map.addSource("rlh", { type: "geojson", data: d });
  if (!map.hasImage("rl-w")) {
    const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    g.canvas.width = g.canvas.height = 66;
    g.lineJoin = g.lineCap = "round";
    g.beginPath();
    g.moveTo(33, 13);
    g.lineTo(55, 51);
    g.lineTo(11, 51);
    g.closePath();
    [
      ["#fff", 17],
      ["#d3201c", 9]
    ].forEach(([c, w]) => ((g.strokeStyle = c), (g.lineWidth = w), g.stroke()));
    g.fillStyle = "#d3201c";
    g.fill();
    g.strokeStyle = "#fff";
    g.lineWidth = 5.5;
    g.beginPath();
    g.moveTo(33, 25);
    g.lineTo(33, 37);
    g.moveTo(33, 46);
    g.lineTo(33, 46.1);
    g.stroke();
    map.addImage("rl-w", g.getImageData(0, 0, 66, 66), { pixelRatio: 2.4 });
  }
  map.addLayer(
    {
      id: "rl-h",
      type: "line",
      source: "rlh",
      filter: ["==", ["geometry-type"], "LineString"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#e3241f", "line-width": ["interpolate", ["linear"], ["zoom"], 9, 13, 13, 16.5, 16, 22] }
    },
    map.getLayer("rl-c") ? "rl-c" : undefined
  );
  map.addLayer({
    id: "rl-w",
    type: "symbol",
    source: "rlh",
    filter: ["==", ["geometry-type"], "Point"],
    layout: { "icon-image": "rl-w", "icon-anchor": "bottom", "icon-offset": [0, -8], "icon-allow-overlap": true, "icon-ignore-placement": true }
  });
}
function rtLineOn(map, l, under) {
  const d = l || mlEmpty(),
    s = map.getSource("rl"),
    G = (l && l.legs) || [],
    was = (s && map.rtLegs) || [],
    grow = G.length === was.length + 1 && was.every((f, i) => f === G[i]) && G[G.length - 1].length;
  map.rtLegs = G;
  clearTimeout(map.rtGrow);
  if (!s) {
    if (!l) return;
    map.addSource("rl", { type: "geojson", data: d });
    /* cień, biały brzeg i kolor szlaku: czytelne na jasnym i na ciemnym podkładzie */
    const w = k => ["interpolate", ["linear"], ["zoom"], 9, 5 * k, 13, 6.5 * k, 16, 9 * k];
    [
      ["rl-o", "rgba(24,16,8,.3)", w(2.1)],
      ["rl-c", "#ffffff", w(1.6)],
      ["rl-l", ["match", ["get", "c"], 0, TN_COL[0], 1, TN_COL[1], 2, TN_COL[2], 3, TN_COL[3], 4, TN_COL[4], TN_COL[5]], w(0.95)]
    ].forEach(([id, c, w]) =>
      map.addLayer(
        {
          id,
          type: "line",
          source: "rl",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": c, "line-width": w, "line-blur": id === "rl-o" ? 2.5 : 0 }
        },
        under && map.getLayer(under) ? under : undefined
      )
    );
  }
  rtHardOn(map, (l && l.hard) || []);
  const src = map.getSource("rl");
  if (!grow || map.terrain || matchMedia("(prefers-reduced-motion: reduce)").matches) return src.setData(d);
  const base = G.slice(0, -1).flat(),
    leg = G[G.length - 1],
    end = base.length && base[base.length - 1].geometry.coordinates,
    first = leg[0].geometry.coordinates,
    z = leg[leg.length - 1].geometry.coordinates,
    /* szlak bywa zapisany w drugą stronę: rysuj od końca poprzedniego odcinka */
    back =
      end &&
      Math.min(...[end[0], end[end.length - 1]].map(e => rnM(first[0], e))) > Math.min(...[end[0], end[end.length - 1]].map(e => rnM(z[z.length - 1], e))),
    F = back
      ? leg
          .slice()
          .reverse()
          .map(f => ({ ...f, geometry: { type: "LineString", coordinates: f.geometry.coordinates.slice().reverse() } }))
      : leg,
    all = F.reduce((n, f) => n + f.geometry.coordinates.length, 0),
    N = 9;
  let i = 0;
  const step = () => {
    if (!map.style || map.getSource("rl") !== src) return; // bez stylu = mapa już zwolniona
    if (++i >= N) return src.setData(d);
    let left = Math.ceil(all * (1 - (1 - i / N) ** 2));
    const part = [];
    for (const f of F) {
      const c = f.geometry.coordinates.slice(0, left);
      if (c.length > 1) part.push({ ...f, geometry: { type: "LineString", coordinates: c } });
      if ((left -= f.geometry.coordinates.length) < 1) break;
    }
    src.setData({ type: "FeatureCollection", features: base.concat(part) });
    map.rtGrow = setTimeout(step, 40);
  };
  step();
}
