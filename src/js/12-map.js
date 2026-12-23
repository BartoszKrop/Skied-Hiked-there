/* ---------- mapa ---------- */
const svg = $("map"),
  NS = "http://www.w3.org/2000/svg";
const COS = Math.cos((47 * Math.PI) / 180);
const px = lon => lon * COS,
  py = lat => -lat;
const WW = 360 * COS,
  WH = 180;
let vb = { x: 0, y: 0, w: 10, h: 10 },
  base = null,
  dots = [],
  gGrat,
  gLand,
  gDots,
  gLbl;
const mk = (n, a) => {
  const e = document.createElementNS(NS, n);
  for (const k in a) e.setAttribute(k, a[k]);
  return e;
};
