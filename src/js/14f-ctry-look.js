/* Wygląd odwiedzonych krajów (Ustawienia → Mapa): jednolite / barwa flagi / flaga (pasy), ledwo widoczne i znikające po przybliżeniu (MapLibre) */
const CMK = "skibeen.cm";
const cmMode = () => {
  try {
    const v = localStorage.getItem(CMK);
    return v === "col" || v === "flag" ? v : "solid";
  } catch (e) {
    return "solid";
  }
};
/* flagi jako pasy: d = h (poziome) / v (pionowe), b = [kolor, waga] */
const CFLG = {
  PL: ["h", ["#ffffff", 1], ["#dc143c", 1]],
  DE: ["h", ["#111111", 1], ["#dd0000", 1], ["#ffce00", 1]],
  AT: ["h", ["#ed2939", 1], ["#ffffff", 1], ["#ed2939", 1]],
  CH: ["h", ["#d52b1e", 1]],
  IT: ["v", ["#009246", 1], ["#ffffff", 1], ["#ce2b37", 1]],
  FR: ["v", ["#0055a4", 1], ["#ffffff", 1], ["#ef4135", 1]],
  CZ: ["h", ["#ffffff", 1], ["#d7141a", 1]],
  SK: ["h", ["#ffffff", 1], ["#0b4ea2", 1], ["#ee1c25", 1]],
  SI: ["h", ["#ffffff", 1], ["#005da4", 1], ["#ed1c24", 1]],
  ES: ["h", ["#c60b1e", 1], ["#ffc400", 2], ["#c60b1e", 1]],
  NL: ["h", ["#ae1c28", 1], ["#ffffff", 1], ["#21468b", 1]],
  BE: ["v", ["#111111", 1], ["#fdda24", 1], ["#ef3340", 1]],
  HU: ["h", ["#ce2939", 1], ["#ffffff", 1], ["#477050", 1]],
  HR: ["h", ["#ff0000", 1], ["#ffffff", 1], ["#171796", 1]],
  RO: ["v", ["#002b7f", 1], ["#fcd116", 1], ["#ce1126", 1]],
  BG: ["h", ["#ffffff", 1], ["#00966e", 1], ["#d62612", 1]],
  UA: ["h", ["#0057b7", 1], ["#ffd700", 1]],
  LT: ["h", ["#fdb913", 1], ["#006a44", 1], ["#c1272d", 1]],
  EE: ["h", ["#0072ce", 1], ["#111111", 1], ["#ffffff", 1]],
  IE: ["v", ["#169b62", 1], ["#ffffff", 1], ["#ff883e", 1]],
  NO: ["h", ["#ba0c2f", 1]],
  SE: ["h", ["#006aa7", 1]],
  FI: ["h", ["#003580", 1]],
  DK: ["h", ["#c8102e", 1]],
  GB: ["h", ["#012169", 1]],
  PT: ["v", ["#006600", 2], ["#ff0000", 3]],
  GR: ["h", ["#0d5eaf", 1]],
  TR: ["h", ["#e30a17", 1]],
  JP: ["h", ["#bc002d", 1]],
  US: ["h", ["#b22234", 1]],
  CA: ["h", ["#d80621", 1]],
  AD: ["v", ["#10069f", 1], ["#fedf00", 1], ["#d50032", 1]],
  LI: ["h", ["#002b7f", 1], ["#ce1126", 1]],
  ME: ["h", ["#c40308", 1]],
  GE: ["h", ["#d4202c", 1]],
  IS: ["h", ["#02529c", 1]],
  KZ: ["h", ["#00afca", 1]]
};
const cmIsStripe = c => CFLG[c] && CFLG[c].length > 2;
/* barwa wiodąca: najbardziej nasycony pas (poza białym i czarnym) */
const cmCol = c => {
  const f = CFLG[c];
  if (!f) return null;
  let best = null,
    bs = -1;
  f.slice(1).forEach(([h, w]) => {
    const r = parseInt(h.substr(1, 2), 16),
      g = parseInt(h.substr(3, 2), 16),
      b = parseInt(h.substr(5, 2), 16),
      mx = Math.max(r, g, b),
      mn = Math.min(r, g, b),
      s = (mx - mn) * (mx > 40 ? 1 : 0) * (1 + w * 0.01);
    if (s > bs) ((bs = s), (best = h));
  });
  return best;
};
const cmRev = () => {
  const m = {};
  Object.keys(ECN).forEach(c => (m[ECN[c]] = c));
  return m;
};
/* SVG: wzory flag (rozciągnięte na obrys kraju) */
function cmDefs(host) {
  if (cmDefs._d) return;
  cmDefs._d = 1;
  const d = mk("defs", {});
  Object.keys(CFLG).forEach(c => {
    const f = CFLG[c],
      v = f[0] === "v",
      bands = f.slice(1),
      tot = bands.reduce((a, x) => a + x[1], 0),
      pt = mk("pattern", { id: "cf-" + c, patternContentUnits: "objectBoundingBox", width: 1, height: 1, viewBox: "0 0 1 1", preserveAspectRatio: "none" });
    let o = 0;
    bands.forEach(([h, w]) => {
      const s = w / tot;
      pt.append(mk("rect", v ? { x: o, y: 0, width: s + 0.002, height: 1, fill: h } : { x: 0, y: o, width: 1, height: s + 0.002, fill: h }));
      o += s;
    });
    d.append(pt);
  });
  host.append(d);
}
function cmPaintSvg(p, c) {
  const m = cmMode();
  p.classList.toggle("cmf", m === "flag" && !!CFLG[c]);
  p.classList.toggle("cmc", m === "col" && !!CFLG[c]);
  if (m === "flag" && CFLG[c]) {
    cmDefs(gLand);
    p.style.setProperty("--ctryf", cmIsStripe(c) ? `url(#cf-${c})` : cmCol(c));
  } else if (m === "col" && CFLG[c]) p.style.setProperty("--ctryf", cmCol(c));
  else p.style.removeProperty("--ctryf");
}
/* MapLibre: przycinanie pierścieni do prostokąta (Sutherland–Hodgman), pasy flagi jako osobne wielokąty */
function cmClip(ring, x0, y0, x1, y1) {
  const edges = [
    [p => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]],
    [p => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [p => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]],
    [p => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]]
  ];
  let out = ring.slice(0, -1);
  for (const [inside, cut] of edges) {
    const inp = out;
    out = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i],
        b = inp[(i + 1) % inp.length];
      if (inside(b)) {
        if (!inside(a)) out.push(cut(a, b));
        out.push(b);
      } else if (inside(a)) out.push(cut(a, b));
    }
    if (!out.length) return null;
  }
  if (out.length < 3) return null;
  out.push(out[0]);
  return out;
}
function cmFeatures(on, CT) {
  const m = cmMode(),
    F = [],
    ex = c => ({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: CT[c] } });
  [...on]
    .filter(c => CT[c])
    .forEach(c => {
      if (m === "solid" || !CFLG[c]) return F.push(ex(c));
      if (m === "col" || !cmIsStripe(c))
        return F.push({ type: "Feature", properties: { col: cmCol(c) }, geometry: { type: "MultiPolygon", coordinates: CT[c] } });
      /* obwiednia głównego lądu: największy pierścień i pierścienie w jego pobliżu (bez zamorskich terytoriów) */
      let big = null;
      CT[c].forEach(po => {
        if (!big || po[0].length > big.length) big = po[0];
      });
      const bb = r => r.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [180, 90, -180, -90]),
        B0 = bb(big);
      let B = B0.slice();
      CT[c].forEach(po => {
        const b = bb(po[0]),
          cx = (b[0] + b[2]) / 2,
          cy = (b[1] + b[3]) / 2;
        if (cx > B0[0] - 8 && cx < B0[2] + 8 && cy > B0[1] - 8 && cy < B0[3] + 8)
          B = [Math.min(B[0], b[0]), Math.min(B[1], b[1]), Math.max(B[2], b[2]), Math.max(B[3], b[3])];
      });
      const f = CFLG[c],
        v = f[0] === "v",
        bands = f.slice(1),
        tot = bands.reduce((a, x) => a + x[1], 0);
      const W = B[2] - B[0],
        H = B[3] - B[1];
      let o = 0;
      bands.forEach(([h, w], i) => {
        const s = w / tot,
          last = i === bands.length - 1;
        /* pionowe: od lewej, poziome: od góry; skrajne pasy sięgają poza obwiednię */
        let lo, hi;
        if (v) {
          lo = i === 0 ? -1e3 : B[0] + o * W;
          hi = last ? 1e3 : B[0] + (o + s) * W;
        } else {
          hi = i === 0 ? 1e3 : B[3] - o * H;
          lo = last ? -1e3 : B[3] - (o + s) * H;
        }
        o += s;
        const co = [];
        CT[c].forEach(po => {
          const rs = po.map(r => (v ? cmClip(r, lo, -1e3, hi, 1e3) : cmClip(r, -1e3, lo, 1e3, hi)));
          if (rs[0]) co.push(rs.filter(Boolean));
        });
        if (co.length) F.push({ type: "Feature", properties: { col: h === "#ffffff" ? "#aebfd8" : h }, geometry: { type: "MultiPolygon", coordinates: co } });
      });
    });
  return F;
}
/* kolor i przezroczystość warstwy „vis”: przy barwie/fladze mocniej, bo kolory są rozproszone; zawsze znika przy przybliżeniu */
function cmPaint(light, sum) {
  const m = cmMode(),
    base = sum ? (light ? "#a58a66" : "#cfb591") : light ? "#5b7394" : "#93b4e0",
    z = m === "solid" ? (light ? [0.17, 0.11, 0.045] : [0.1, 0.065, 0.027]) : light ? [0.5, 0.34, 0.15] : [0.4, 0.27, 0.12];
  return {
    color: m === "solid" ? base : ["coalesce", ["get", "col"], base],
    opacity: ["interpolate", ["linear"], ["zoom"], 3.5, z[0], 4.5, z[1], 5.5, z[2], 6.5, 0]
  };
}
