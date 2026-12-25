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
    features: P.slice(1).flatMap((c, i) => {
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
    path: full ? path : null
  };
  /* czy trasa idzie którymś odcinkiem z łańcuchami: porównanie kolejnych par węzłów linii z odcinkami z kafelków */
  const key = (a, b) => [a.join(), b.join()].sort().join(" "),
    hard = new Set();
  (await Promise.all(C.map(tnCell))).flat().forEach(f => {
    if (f.properties.h) f.geometry.coordinates.forEach((c, i, L) => i && hard.add(key(L[i - 1], c)));
  });
  out.chain = hard.size > 0 && out.features.some(f => f.geometry.coordinates.some((c, i, L) => i && hard.has(key(L[i - 1], c))));
  return out;
}
/* szacunek dla trasy: km po szlakach, podejścia z danych terenu, czas 4,5 km/h + 1 h na 600 m w górę; bez pełnej linii nic */
const RTE = { txt: new Map(), tiles: new Map(), chain: new Set() };
function rtEleTile(x, y) {
  const k = x + "/" + y;
  if (!RTE.tiles.has(k)) {
    const g = new Promise((ok, no) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const q = c.getContext("2d", { willReadFrequently: true });
        q.drawImage(img, 0, 0);
        ok(q.getImageData(0, 0, 256, 256).data);
      };
      img.onerror = no;
      img.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/${x}/${y}.png`;
    });
    RTE.tiles.set(k, g);
    g.catch(() => RTE.tiles.delete(k));
  }
  return RTE.tiles.get(k);
}
async function rtEle([lon, lat]) {
  const n = 4096,
    s = Math.sin((lat * Math.PI) / 180),
    x = ((lon + 180) / 360) * n,
    y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n,
    d = await rtEleTile(Math.floor(x), Math.floor(y)),
    i = (Math.floor((y % 1) * 256) * 256 + Math.floor((x % 1) * 256)) * 4;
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
  return { up, down };
}
/* czas przejścia: 4,5 km/h + 1 h na 600 m w górę, do kwadransa */
function rtTime(m, up) {
  const min = Math.max(15, Math.round((m / 4500 + up / 600) * 4) * 15);
  return min < 60 ? min + " min" : Math.floor(min / 60) + " h" + (min % 60 ? " " + (min % 60) + " min" : "");
}
async function rtEstText(r, p) {
  const l = await rtLine(r, p),
    L = l && l.path;
  if (l && l.chain) RTE.chain.add(r.id + "|" + p.join(";"));
  if (!L || !L.length) return "";
  let m = 0;
  for (let i = 1; i < L.length; i++) m += rnM(L[i - 1], L[i]);
  const km = `≈ ${(m / 1000).toFixed(1).replace(".", ",")} km`;
  try {
    const { up, down } = await rtClimb(L),
      h = v => Math.round(v / 10) * 10 + " m";
    return `${km} · ↑ ${h(up)} ↓ ${h(down)} · ≈ ${rtTime(m, up)}`;
  } catch (e) {
    return km; // bez danych terenu same kilometry
  }
}
const rtWarn = key => (RTE.chain.has(key) ? "⚠ " + tr("Na trasie są łańcuchy lub inne ubezpieczenia") : "");
/* wiersz z szacunkiem; dopełnia się sam po policzeniu */
function rtEst(r, p) {
  const key = r.id + "|" + p.join(";"),
    had = RTE.txt.get(key);
  if (had === undefined)
    setTimeout(async () => {
      const t = await rtEstText(r, p).catch(() => "");
      if (t.includes(" · ")) RTE.txt.set(key, t);
      document.querySelectorAll(".rtest").forEach(el => {
        if (el.dataset.k === key) el.textContent = t;
      });
      document.querySelectorAll(".rtwarn").forEach(el => {
        if (el.dataset.k === key) el.textContent = rtWarn(key);
      });
    });
  return `<div class="small rtest" data-k="${esc(key)}">${esc(had || "")}</div><div class="small rtwarn" role="alert" data-k="${esc(key)}">${esc(rtWarn(key))}</div>`;
}
/* linia na dowolnej mapie MapLibre; null = zdejmij */
function rtLineOn(map, l, under) {
  const d = l || mlEmpty(),
    s = map.getSource("rl");
  if (s) return s.setData(d);
  if (!l) return;
  map.addSource("rl", { type: "geojson", data: d });
  [
    ["rl-c", "#ffffff", 10],
    ["rl-l", ["match", ["get", "c"], 0, TN_COL[0], 1, TN_COL[1], 2, TN_COL[2], 3, TN_COL[3], 4, TN_COL[4], TN_COL[5]], 6]
  ].forEach(([id, c, w]) =>
    map.addLayer(
      { id, type: "line", source: "rl", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c, "line-width": w } },
      under && map.getLayer(under) ? under : undefined
    )
  );
}
