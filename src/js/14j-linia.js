/* ---------- linia trasy po szlakach (próba: Tatry): sieć z kafelków szlaki/ jako graf, najkrótsze przejście między punktami, długość i podejście ----------
   Gdzie punkt leży za daleko od szlaku albo szlaki się nie łączą, odcinka nie ma (bez prostych linii: zasada właściciela). */
const RT_NET = { "h-zakopane": [19.72, 49.1, 20.28, 49.36] };
const RN = { g: {}, leg: new Map(), dem: new Map() };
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
    const L = f.geometry.coordinates.map(node);
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]];
      if (a === b || A[a].some(e => e[0] === b)) continue;
      const d = rnM(P[a], P[b]);
      A[a].push([b, d]);
      A[b].push([a, d]);
      S.push([a, b]);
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
      if (s) [s.a, s.b].forEach(b => A[i].some(e => e[0] === b) || (A[i].push([b, s.d + rnM(s.c, P[b])]), A[b].push([i, s.d + rnM(s.c, P[b])])));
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
  for (const [a, b] of near) {
    if (a === skip || b === skip) continue;
    const ax = (g.P[a][0] - c[0]) * kx,
      ay = (g.P[a][1] - c[1]) * ky,
      bx = (g.P[b][0] - c[0]) * kx,
      by = (g.P[b][1] - c[1]) * ky,
      dx = bx - ax,
      dy = by - ay,
      t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))),
      d = Math.hypot(ax + dx * t, ay + dy * t);
    if (d < bd) ((bd = d), (best = { a, b, d, c: [c[0] + (ax + dx * t) / kx, c[1] + (ay + dy * t) / ky] }));
  }
  return best;
}
function rnPath(g, from, to) {
  const s = rnSnap(g, from, 250),
    e = rnSnap(g, to, 250);
  if (!s || !e) return null;
  if (s.a === e.a && s.b === e.b) return [s.c, e.c];
  const D = new Map(),
    prev = new Map(),
    done = new Set(),
    H = [], // kopiec [odległość, węzeł]
    put = (d, n, p) => {
      if (D.has(n) && D.get(n) <= d) return;
      D.set(n, d);
      prev.set(n, p);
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
  [s.a, s.b].forEach(n => put(rnM(s.c, g.P[n]), n, -1));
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
    for (const [m, l] of g.A[n]) if (!done.has(m)) put(d + l, m, n);
  }
  if (end < 0) return null;
  const L = [e.c];
  for (let n = end; n >= 0; n = prev.get(n)) L.push(g.P[n]);
  return [...L, s.c].reverse();
}
const rnKm = L => L.reduce((s, c, i) => (i ? s + rnM(L[i - 1], c) : 0), 0) / 1000;
/* wysokość z tych samych kafelków terenu, które rysuje mapa 3D (z12, ok. 25 m) */
function rnTile(k) {
  if (!RN.dem.has(k)) {
    if (RN.dem.size > 40) RN.dem.clear();
    RN.dem.set(
      k,
      fetch("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" + k + ".png")
        .then(r => (r.ok ? r.blob() : Promise.reject(r.status)))
        .then(b => createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" }))
        .then(b => {
          const c = document.createElement("canvas");
          c.width = c.height = 256;
          const x = c.getContext("2d", { willReadFrequently: true });
          x.drawImage(b, 0, 0);
          return x.getImageData(0, 0, 256, 256).data;
        })
        .catch(e => (RN.dem.delete(k), Promise.reject(e)))
    );
  }
  return RN.dem.get(k);
}
async function rnUp(L) {
  const n = 2 ** 12,
    Q = [];
  /* próbka co ok. 40 m */
  L.forEach((c, i) => {
    if (!i) return Q.push(c);
    const p = L[i - 1],
      m = Math.max(1, Math.round(rnM(p, c) / 40));
    for (let j = 1; j <= m; j++) Q.push([p[0] + ((c[0] - p[0]) * j) / m, p[1] + ((c[1] - p[1]) * j) / m]);
  });
  const E = await Promise.all(
    Q.map(async ([x, y]) => {
      const u = ((x + 180) / 360) * n * 256 - 0.5,
        v = ((1 - Math.asinh(Math.tan((y * Math.PI) / 180)) / Math.PI) / 2) * n * 256 - 0.5,
        at = async (a, b) => {
          const d = await rnTile("12/" + (a >> 8) + "/" + (b >> 8)),
            o = ((b & 255) * 256 + (a & 255)) * 4;
          return d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768;
        },
        [a, b] = [Math.floor(u), Math.floor(v)],
        [p, q, r, s] = await Promise.all([at(a, b), at(a + 1, b), at(a, b + 1), at(a + 1, b + 1)]);
      return (p * (a + 1 - u) + q * (u - a)) * (b + 1 - v) + (r * (a + 1 - u) + s * (u - a)) * (v - b);
    })
  );
  return rnGain(E);
}
/* suma podejść bez drobnych drgań terenu (próg 15 m) */
function rnGain(E) {
  let up = 0,
    lo = E[0],
    hi = E[0];
  E.forEach(e => {
    if (e > hi) hi = e;
    if (hi - e > 15) {
      if (hi - lo > 15) up += hi - lo;
      lo = hi = e;
    } else if (e < lo) lo = hi = e;
  });
  return up + (hi - lo > 15 ? hi - lo : 0);
}
/* linia całej trasy: { geo, km, up, gaps }; null poza obszarem próby */
async function rtLine(r, p) {
  const b = RT_NET[r.id],
    P = p.map(k => (rtFind(r, k) || {}).ll).filter(Boolean);
  if (!b || P.length < 2) return null;
  const g = await (RN.g[r.id] ||= pmTrails([
    [b[0], b[1]],
    [b[2], b[3]]
  ]).then(F => (F.length ? rnBuild(F) : ((RN.g[r.id] = null), null))));
  if (!g) return null;
  const legs = P.slice(1).map((c, i) => {
      const k = P[i].join() + ">" + c.join();
      if (!RN.leg.has(k)) {
        if (RN.leg.size > 200) RN.leg.clear();
        RN.leg.set(k, rnPath(g, P[i], c));
      }
      return RN.leg.get(k);
    }),
    ok = legs.filter(Boolean),
    gaps = legs.length - ok.length;
  return {
    geo: { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: ok } },
    gaps,
    km: gaps ? null : ok.reduce((s, L) => s + rnKm(L), 0),
    up: () => (gaps ? Promise.resolve(null) : rnUp(ok.flat()).catch(() => null))
  };
}
/* „ok. 9,8 km, podejście ok. 650 m”: długość od razu, podejście po wczytaniu terenu; przerwa w szlakach = bez liczb */
async function rtLineTxt(l, put) {
  if (!l) return;
  if (l.gaps) return put(tr("Nie wszystkie punkty łączą szlaki"));
  const km = tr("ok.") + " " + l.km.toFixed(1).replace(".", LANG === "en" ? "." : ",") + " km";
  put(km);
  const up = await l.up();
  if (up != null) put(km + ", " + tr("podejście") + " " + tr("ok.") + " " + Math.round(up / 50) * 50 + " m");
}
/* linia na dowolnej mapie MapLibre; null = zdejmij */
function rtLineOn(map, l, under) {
  const d = l ? l.geo : mlEmpty(),
    s = map.getSource("rl");
  if (s) return s.setData(d);
  if (!l) return;
  map.addSource("rl", { type: "geojson", data: d });
  [
    ["rl-c", "#ffffff", 8],
    ["rl-l", "#ff4d2e", 4.5]
  ].forEach(([id, c, w]) =>
    map.addLayer(
      { id, type: "line", source: "rl", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c, "line-width": w } },
      under && map.getLayer(under) ? under : undefined
    )
  );
}
