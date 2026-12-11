// Upraszcza obrysy krajów przy buildzie (mapa pokazuje je tylko do zoomu ~6.5 i na małych mapkach canvas).
// Douglas-Peucker z tolerancją TOL stopni, odrzuca bardzo małe wyspy (zostawia największy wielokąt kraju).
const TOL = 0.05, MINA = 0.01;
function dp(pts, tol) {
  if (pts.length < 5) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let mx = -1, mi = -1;
    const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1e-12;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L; if (d > mx) { mx = d; mi = i; } }
    if (mx > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
/* pierścień zamknięty: dzielimy w punkcie najdalszym od początku, inaczej odcinek bazowy ma długość 0 */
function dpRing(r, tol) {
  let m = 1, md = -1;
  for (let i = 1; i < r.length - 1; i++) { const d = Math.hypot(r[i][0] - r[0][0], r[i][1] - r[0][1]); if (d > md) { md = d; m = i; } }
  return dp(r.slice(0, m + 1), tol).concat(dp(r.slice(m), tol).slice(1));
}
const area = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(s / 2); };
export function simplifyCountries(json) {
  const C = JSON.parse(json), out = {};
  for (const k of Object.keys(C)) {
    const polys = C[k].map(p => p.map(r => dpRing(r, TOL)).filter(r => r.length >= 4));
    const big = Math.max(...polys.map(p => (p[0] ? area(p[0]) : 0)));
    out[k] = polys.filter(p => p[0] && (area(p[0]) >= MINA || area(p[0]) === big)).map(p => [p[0], ...p.slice(1).filter(h => area(h) >= MINA)]);
  }
  return JSON.stringify(out);
}
