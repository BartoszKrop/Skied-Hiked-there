// Które cele leżą przy szlaku i czy da się między nimi przejść: node tools/szlaki_test.mjs PL [idHuba]
import fs from "fs";
const [cc = "PL", only] = process.argv.slice(2),
  idx = new Set(JSON.parse(fs.readFileSync("szlaki/index.json"))),
  mem = {},
  cell = k => (mem[k] ||= JSON.parse(fs.readFileSync(`szlaki/${k}.json`)).t.map(([c, a]) => {
    let x = 0, y = 0;
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([(x += a[i]) / 1e5, (y += a[i + 1]) / 1e5]);
    return { geometry: { coordinates: o }, properties: { c } };
  })),
  src = fs.readFileSync("src/js/14j-linia.js", "utf8").split("/* cała trasa jako GeoJSON")[0],
  { rnBuild, rnSnap } = new Function(src + ";return { rnBuild, rnSnap }")(),
  hubs = fs.readFileSync("src/js/data.js", "utf8").split("\n").filter(l => l.startsWith('{"id":"h-')).map(l => JSON.parse(l.replace(/(,|\]\};)\s*$/, "")));
let all = 0, near = 0, joined = 0;
for (const r of hubs.filter(r => (only ? r.id === only : r.c === cc))) {
  const P = r.hikes.filter(h => !h.del && !h.rt && h.ll), no = r.hikes.filter(h => !h.del && !h.rt && !h.ll).map(h => h.n), C = new Set(), f = v => Math.floor(v / 0.25);
  P.forEach(({ ll: [x, y] }) => { for (let i = f(x - 0.05); i <= f(x + 0.05); i++) for (let j = f(y - 0.05); j <= f(y + 0.05); j++) if (idx.has(i + "_" + j)) C.add(i + "_" + j); });
  const g = rnBuild([...C].flatMap(cell)), grp = new Int32Array(g.P.length).fill(-1), cnt = {};
  let n = 0;
  g.P.forEach((_, i) => { if (grp[i] >= 0) return; const q = [i]; grp[i] = n; while (q.length) for (const [v] of g.A[q.pop()]) if (grp[v] < 0) (grp[v] = n), q.push(v); n++; });
  const far = P.filter(h => { const s = rnSnap(g, h.ll, 250); if (!s) return true; cnt[grp[s.a]] = (cnt[grp[s.a]] || 0) + 1; }), mx = Math.max(0, ...Object.values(cnt));
  all += P.length; near += P.length - far.length; joined += mx;
  console.log(`${r.id}: przy szlaku ${P.length - far.length} z ${P.length}, połączone ${mx}` + (far.length ? ` | DALEKO: ${far.map(h => h.n + " " + h.ll).join("; ")}` : "") + (no.length ? ` | bez pinezki: ${no.join("; ")}` : ""));
}
console.log(`RAZEM ${cc}: przy szlaku ${near} z ${all}, połączone w obrębie miejsca ${joined}`);
