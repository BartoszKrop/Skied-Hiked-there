/* ===== obrazy 9:16 z prawdziwymi górami w 3D (opis: docs/ui.md, „Obrazy 9:16”) =====
   „m3” = ośrodek, w którym byłeś (zima) albo zaliczony cel (lato); „rok3” = Twój rok: zima i lato razem, w tle góry, w których byłeś najwięcej.
   Mapa rysuje się raz poza ekranem w 1080 × 1920, przepisujemy ją na płótno i od razu usuwamy z pamięci. Bez terenu (brak sieci, stary telefon) obraz nie powstaje. */
const o3ok = () => !!window.WebGL2RenderingContext;
/* zdjęcie mapy: { r, mode, i cel | null } → { img, pt(ll) → [x, y] } */
async function o3Shot(r, W, i) {
  await mlLoad();
  const box = document.createElement("div");
  box.className = "o3box";
  document.body.append(box);
  let map = null;
  try {
    const C = mlStyle.C,
      [st, D] = await Promise.all([mlDetailStyle(), W ? pmRuns(r) : pmGeo(r)]);
    if (C) mlStyle.C = C;
    st.layers = st.layers.filter(l => l.type !== "symbol");
    m3Style(st, r.y, 1.45, true, W);
    const h = i != null && r.hikes[i],
      dir = W ? D.up : m3Dir(r);
    map = new maplibregl.Map({
      container: box,
      style: st,
      bounds: D.b,
      fitBoundsOptions: { padding: { top: 330, bottom: 330, left: 40, right: 60 }, bearing: dir, maxZoom: 13 },
      bearing: dir,
      pitch: 66,
      maxPitch: 75,
      pixelRatio: 2,
      interactive: false,
      attributionControl: false,
      canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true }
    });
    await new Promise((ok, no) => {
      map.once("style.load", ok);
      setTimeout(() => no(new Error("styl")), 15000);
    });
    const idle = ms => new Promise(ok => (map.once("idle", ok), setTimeout(ok, ms), map.triggerRepaint())),
      fit = () =>
        h
          ? m3Fly(map, h.ll, { zoom: 12.1, pitch: 66 }, { top: 300, bottom: 260 }, 0, () => false)
          : m3Fit(map, D.p, { top: 330, bottom: 385, left: 40, right: 60 });
    if (W) {
      pmWinter(map, r, D, true);
      pmFav(map);
      ["nm", "no"].forEach(l => map.getLayer(l) && map.removeLayer(l));
    } else {
      pmSummerNet(map, D);
      const f = await pmTrails(D.b).catch(() => []);
      if (f.length) map.getSource("tn").setData({ type: "FeatureCollection", features: f });
    }
    fit();
    await idle(12000);
    fit();
    await idle(9000);
    if (map.queryTerrainElevation(h ? h.ll : [r.x, r.y]) == null) throw new Error("teren");
    const cv = document.createElement("canvas");
    cv.width = OBR.W;
    cv.height = OBR.H;
    cv.getContext("2d").drawImage(map.getCanvas(), 0, 0, OBR.W, OBR.H);
    const P = {};
    (r.hikes || []).forEach((x, k) => {
      if (!x.ll) return;
      const p = map.project(x.ll);
      P[k] = [p.x * 2, p.y * 2];
    });
    return { cv, P };
  } finally {
    if (map) map.remove();
    box.remove();
  }
}
/* przyciemnienie pod napisy, u góry i na dole */
function o3Veil(c, W) {
  [
    [0, 760, 1],
    [1010, 1920, 0]
  ].forEach(([a, b, top]) => {
    const g = c.createLinearGradient(0, a, 0, b),
      col = W ? "13,30,62" : "20,32,30";
    g.addColorStop(top ? 0 : 1, `rgba(${col},${top ? 0.72 : 0.94})`);
    g.addColorStop(top ? 1 : 0, `rgba(${col},0)`);
    if (!top) g.addColorStop(0.42, `rgba(${col},.82)`);
    c.fillStyle = g;
    c.fillRect(0, a, OBR.W, b - a);
  });
}
function o3Head(c, small, name) {
  const N = obrName(c, name, OBR.R - OBR.L + 60),
    s = Math.min(N.s * 1.12, 170);
  obrTxt(c, small, OBR.L, 214, 46, 876, { w: 600, f: OBR.F });
  let y = 236 + s * 0.84;
  N.L.forEach(l => (obrTxt(c, l, OBR.L - 3, y, s, OBR.R - OBR.L + 60), (y += s * 0.96)));
}
const o3Foot = c => {
  obrTxt(c, "© OpenStreetMap, " + tr("teren") + " Mapzen / AWS", OBR.R, 1556, 26, 700, { a: "right", w: 600, f: OBR.F, c: "#c9d6ea" });
  obrBrand(c);
};
function o3Pin(c, [x, y], t) {
  c.fillStyle = "#fff";
  c.fillRect(x - 3, y - 92, 6, 92);
  c.beginPath();
  c.arc(x, y, 11, 0, 7);
  c.fill();
  c.font = `600 38px ${OBR.F}`;
  const w = c.measureText(t).width + 44,
    x0 = Math.max(24, Math.min(OBR.W - 24 - w, x - w / 2));
  c.fillStyle = "rgba(14,24,42,.86)";
  c.beginPath();
  c.roundRect(x0, y - 154, w, 62, 22);
  c.fill();
  obrTxt(c, t, x0 + 22, y - 110, 38, w, { w: 600, f: OBR.F });
}
/* ośrodek (zima) albo cel huba (lato): { r, i } */
async function obrM3({ r, i }) {
  const W = i == null,
    { cv, P } = await o3Shot(r, W, i),
    c = cv.getContext("2d"),
    v = (W ? wVisits : sVisits)[r.id] || {};
  o3Veil(c, W);
  const cc = r.c
    .split(",")
    .map(k => tr(cname(k)))
    .join(", ");
  let cells;
  if (W) {
    const S = v.stays || [],
      sum = f => S.reduce((a, x) => a + (+x[f] || 0), 0),
      d = sum("d"),
      km = Math.round(sum("km")),
      vm = Math.round(Math.max(0, ...S.map(x => +x.vm || 0)));
    o3Head(c, cc, r.n);
    cells = [
      d
        ? [String(d), tr(d === 1 ? "dzień na nartach" : "dni na nartach")]
        : S.length
          ? [String(S.length), tr(plur(S.length, "wizyta", "wizyty", "wizyt"))]
          : null,
      km ? [km.toLocaleString("pl-PL"), "km"] : null,
      vm ? [String(vm), tr("km/h max")] : null,
      !km && r.k ? [Math.round(r.k) + " km", tr("tras")] : null
    ];
  } else {
    const h = r.hikes[i],
      hg = hikeNameHgt(h),
      T = trasa(r, h),
      dt = v.hd && v.hd[i] ? fmtDays(v.hd[i]) : "",
      n = hkShort(h);
    o3Head(c, r.n.replace(/\s*\([^)]*\)/g, "").trim() + ", " + cc, n);
    if (P[i]) o3Pin(c, P[i], n);
    cells = [
      hg ? [hg + " m", tr("wysokość")] : null,
      T ? [String(T.km).replace(".", ",") + " km", tr("długość")] : h.t ? [h.t, tr("czas")] : null,
      dt ? [dt, tr("byłem")] : null
    ];
  }
  obrRow(c, cells.filter(Boolean).slice(0, 3), 1340);
  o3Foot(c);
  return cv;
}
/* ostatni rok z danymi: dni na nartach, ośrodki, cele i kraje; tło = miejsce z największą liczbą dni (zima) albo celów (lato) w tym roku */
function rokData() {
  const Y0 = new Date().getFullYear(),
    get = Y => {
      const y = String(Y),
        o = { y, d: 0, w: [], s: [], g: 0, c: new Set() };
      WINTER.R.forEach(r => {
        const v = wVisits[r.id],
          S = v && v.s === "v" ? (v.stays || []).filter(x => String(x.y) === y) : [];
        if (!S.length) return;
        const d = S.reduce((a, x) => a + (+x.d || 0), 0);
        o.d += d;
        o.w.push({ r, n: d || S.length });
        o.c.add(r.c.split(",")[0]);
      });
      SUMMER.R.forEach(r => {
        const v = sVisits[r.id];
        if (!v || !v.done) return;
        const L = Object.keys(v.done).filter(
          i => v.done[i] && r.hikes[i] && !isLink(r.hikes[i]) && hikeDates((v.hd || {})[i] || "").some(x => x.startsWith(y))
        );
        if (!L.length) return;
        o.g += L.length;
        o.s.push({ r, n: L.length, L });
        o.c.add(r.c.split(",")[0]);
      });
      return o.w.length || o.s.length ? o : null;
    };
  for (let Y = Y0; Y > Y0 - 12; Y--) {
    const o = get(Y);
    if (o) return o;
  }
  return null;
}
async function obrRok3() {
  const o = rokData();
  if (!o) return null;
  const top = L => L.sort((a, b) => b.n - a.n)[0],
    W = MODE === "w" ? !!o.w.length : !o.s.length,
    b = top(W ? o.w : o.s),
    { cv, P } = await o3Shot(b.r, W, null),
    c = cv.getContext("2d");
  o3Veil(c, W);
  o3Head(c, tr("Mój rok w górach"), o.y);
  if (!W) {
    /* najwyżej 4 nazwy, bez nachodzenia na siebie */
    const put = [];
    b.L.map(i => [i, +hikeNameHgt(b.r.hikes[i]) || 0])
      .sort((x, y) => y[1] - x[1])
      .forEach(([i]) => {
        const p = P[i];
        if (
          !p ||
          put.length > 3 ||
          p[0] < 60 ||
          p[0] > OBR.R ||
          p[1] < 640 ||
          p[1] > 1180 ||
          put.some(q => Math.abs(q[0] - p[0]) < 330 && Math.abs(q[1] - p[1]) < 90)
        )
          return;
        put.push(p);
        o3Pin(c, p, hkShort(b.r.hikes[i]));
      });
  }
  obrTxt(c, tr("najczęściej") + ": " + b.r.n, OBR.L, 1210, 44, 876, { w: 600, f: OBR.F });
  obrRow(
    c,
    [
      o.d ? [String(o.d), tr(o.d === 1 ? "dzień na nartach" : "dni na nartach")] : null,
      o.g ? [String(o.g), tr(plur(o.g, "szczyt i szlak", "szczyty i szlaki", "szczytów i szlaków"))] : null,
      o.w.length && (!o.d || !o.g) ? [String(o.w.length), tr(plur(o.w.length, "ośrodek", "ośrodki", "ośrodków"))] : null,
      [String(o.c.size), tr(plur(o.c.size, "kraj", "kraje", "krajów"))]
    ]
      .filter(Boolean)
      .slice(0, 3),
    1340
  );
  o3Foot(c);
  return cv;
}
