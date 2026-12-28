// sztuczne ślady do tools/test_nagrywanie.py: SIM.day (narty na prawdziwych trasach i wyciągach) i SIM.rec (dowolna droga), z drganiem GPS, przerwami i brakiem wysokości
window.SIM = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    g = s => (rnd() + rnd() + rnd() - 1.5) * 2 * s;
  const along = L => {
    const D = [0];
    for (let i = 1; i < L.length; i++) D.push(D[i - 1] + rnM(L[i - 1], L[i]));
    const len = D[D.length - 1];
    return {
      len,
      at: m => {
        m = Math.max(0, Math.min(len, m));
        let i = 1;
        while (i < L.length - 1 && D[i] < m) i++;
        const f = (m - D[i - 1]) / (D[i] - D[i - 1] || 1);
        return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * f, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * f];
      }
    };
  };
  function rec(W) {
    const S = { P: [], seen: 0, last: null, pend: null, gap: 0 };
    let t = 0,
      nx = 0,
      ny = 0;
    return {
      S,
      get t() {
        return t;
      },
      skip(s) {
        t += s;
      },
      put(ll, e, dt, o = {}) {
        t += dt;
        nx = nx * 0.9 + g(o.noise ?? 2);
        ny = ny * 0.9 + g(o.noise ?? 2);
        const kx = 111320 * Math.cos((ll[1] * Math.PI) / 180);
        if (o.off) return;
        if (o.every && t - (S.lt || -99) < o.every) return;
        S.lt = t;
        nrStep(S, [ll[0] + nx / kx, ll[1] + ny / 110540, t, o.noe ? null : e + g(3), Math.round(6 + rnd() * 6)], W);
      }
    };
  }
  async function piste(r) {
    const F = await psNear(r);
    const T = nrPiste(F);
    return { F, T };
  }
  // pary: trasa, której początek jest przy górze wyciągu, a koniec przy jego dole
  function loops(T) {
    const out = [];
    const up = new Map();
    T.G.forEach(L =>
      L.forEach(s => {
        if (s.o.lift) (up.get(s.o) || up.set(s.o, []).get(s.o)).push(s);
      })
    );
    const lift = [...up].map(([o, S]) => {
      const u = [...new Set(S)].sort((a, b) => a.d - b.d);
      return { o, L: [u[0].a, ...u.map(s => s.b)] };
    });
    T.runs.forEach(o => {
      if (!o.p.n) return;
      const q = psLongest(o.L, { lng: o.L[0][0][0], lat: o.L[0][0][1] });
      if (q.m < 400) return;
      lift.forEach(l => {
        if (l.o.len < 300) return;
        for (const LL of [l.L, l.L.slice().reverse()])
          for (const R of [q.path, q.path.slice().reverse()]) {
            if (rnM(LL[LL.length - 1], R[0]) < 120 && rnM(LL[0], R[R.length - 1]) < 180) out.push({ o, run: R, lift: LL, lo: l.o, m: q.m });
          }
      });
    });
    return out;
  }
  function day(list, opt = {}) {
    const R = rec(true),
      truth = {},
      lt = {};
    let n = 0;
    list.forEach((x, ix) => {
      if (ix) R.skip(300);
      const A = along(x.lift),
        B = along(x.run),
        e0 = 1500,
        e1 = e0 + Math.max(60, x.lo.len * 0.28);
      for (let k = 0; k < 40; k++) R.put(x.lift[0], e0, 3, opt);
      for (let m = 0; m <= A.len; m += 5 * 2) R.put(A.at(m), e0 + ((e1 - e0) * m) / A.len, 2, opt);
      for (let k = 0; k < 20; k++) R.put(x.lift[x.lift.length - 1], e1, 3, opt);
      const c = along([x.lift[x.lift.length - 1], x.run[0]]);
      for (let m = 0; m < c.len; m += 3) R.put(c.at(m), e1, 1, opt);
      const off = opt.gapAt === ix;
      let v = 0;
      for (let m = 0; m <= B.len; m += v) {
        v = Math.min(9 + 4 * Math.sin(m / 90), v + 2);
        const a = B.at(m),
          b = B.at(m + 5),
          w = (wkBear(a, b) * Math.PI) / 180,
          s = 9 * Math.sin(m / 14),
          kx = 111320 * Math.cos((a[1] * Math.PI) / 180);
        R.put([a[0] + (Math.cos(w) * s) / kx, a[1] - (Math.sin(w) * s) / 110540], e1 + ((e0 - e1) * m) / B.len, 1, { ...opt, off: off && m > B.len * 0.15 });
        if (opt.stop && Math.abs(m - B.len / 2) < v / 2) for (let k = 0; k < 100; k++) R.put(a, e1 + ((e0 - e1) * m) / B.len, 3, opt);
      }
      const d = along([x.run[x.run.length - 1], x.lift[0]]);
      for (let m = 0; m < d.len; m += 3) R.put(d.at(m), e0, 1, { ...opt, off });
      truth[x.o.k] = (truth[x.o.k] || 0) + 1;
      n++;
    });
    return { R, truth, n };
  }
  return { rec, along, piste, loops, day, rnd, g };
})();
