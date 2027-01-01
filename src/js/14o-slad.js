/* ===== nagrywanie wyjścia: odczyty GPS, zapis odporny na awarie i liczenie (docs/nagrywanie.md). Bez ekranu: ten jest w 14p i 14q =====
   Punkt śladu: [lon, lat, sekundy od startu, wysokość albo null, dokładność, przerwa przed nim: 1 = brak odczytów, 2 = wstrzymane ręcznie] */
const NR_ON = true;
const NR_ACC = 50, // m: gorszy odczyt pomijamy
  NR_GAP = 60, // s bez odczytu = przerwa w śladzie
  NR_IN = 60, // m od celu = byłem przy nim
  NR_LAKE = 200, // jezioro ma pinezkę na środku
  NR_BACK = 3 * 3600e3; // po tylu ms bez odczytu nie wznawiamy, tylko pokazujemy podsumowanie
const NR_BREAK = 300, // s, postój na szlaku
  NR_BRKW = 900; // s, przerwa na nartach (decyzja właściciela: od 15 min)
const NR = { on: false, m: null, P: [], tail: [], n: 0 }; // m = opis nagrania {id, mode, t0, st: rec|end|ok, seen, pz, hits, off}, tail = punkty jeszcze poza IndexedDB, n = ile paczek już tam jest
/* ---------- zapis ---------- */
const nrDb = () =>
  (nrDb.p =
    nrDb.p ||
    new Promise((ok, no) => {
      const q = indexedDB.open("sht-slady", 1);
      q.onupgradeneeded = () => {
        q.result.createObjectStore("m", { keyPath: "id" });
        q.result.createObjectStore("p");
      };
      q.onsuccess = () => ok(q.result);
      q.onerror = q.onblocked = () => no(q.error);
    }).catch(e => {
      nrDb.p = null;
      throw e;
    }));
/* jedna operacja: fn(sklepy m, p) → żądanie albo nic; wynik po zatwierdzeniu, więc „zapisane” znaczy zapisane */
async function nrTx(fn, w) {
  const db = await nrDb();
  return new Promise((ok, no) => {
    const t = db.transaction(["m", "p"], w ? "readwrite" : "readonly"),
      q = fn(t.objectStore("m"), t.objectStore("p"));
    t.oncomplete = () => ok(q && q.result);
    t.onerror = t.onabort = () => no(t.error);
  });
}
const nrRange = id => IDBKeyRange.bound([id, 0], [id, 1e9]),
  nrLs = () => {
    try {
      return JSON.parse(localStorage.getItem("skibeen.nr") || "null");
    } catch (e) {
      return null;
    }
  };
/* bieżące nagranie: od razu w localStorage (przeżywa zabicie aplikacji), paczki po 40 punktów w IndexedDB */
function nrKeep() {
  try {
    localStorage.setItem("skibeen.nr", JSON.stringify({ m: NR.m, n: NR.n, tail: NR.tail }));
    NR.lsBad = false;
  } catch (e) {
    NR.lsBad = true;
  }
  if (NR.tail.length >= 40) nrFlush();
}
async function nrFlush() {
  if (NR.busy || !NR.tail.length || !NR.m) return;
  const id = NR.m.id,
    part = NR.tail.slice();
  NR.busy = true;
  try {
    await nrTx((m, p) => p.put(part, [id, NR.n]), true);
    if (NR.m && NR.m.id === id) {
      NR.n++;
      NR.tail = NR.tail.slice(part.length);
      nrKeep();
    }
  } catch (e) {
    /* bez IndexedDB (tryb prywatny, pełna pamięć) ogon zostaje w localStorage; dopiero gdy i tam brak miejsca, mówimy o tym */
    if (NR.lsBad && !NR.said) {
      NR.said = true;
      toast(tr("Brak miejsca w telefonie, ślad może się nie zapisać"));
    }
  }
  NR.busy = false;
}
/* punkty nagrania: paczki i ogon, bez powtórek po przerwanym zapisie */
async function nrPts(id) {
  const o = nrLs(),
    L = await nrTx((m, p) => p.getAll(nrRange(id))).catch(() => []);
  /* nagranie z innego urządzenia: punkty przychodzą z konta */
  if (!L.length && !(o && o.m.id === id)) L.push(...[await trkLoad(id).catch(() => [])]);
  let t = -1;
  return L.flat()
    .concat(o && o.m.id === id ? o.tail : [])
    .filter(q => q[2] > t && ((t = q[2]), true));
}
/* wszystkie nagrania od najnowszego; także to, którego nie udało się przenieść do IndexedDB */
async function nrList() {
  const L = (await trkAll()).filter(x => x.mode !== "i"),
    o = nrLs();
  if (o && o.m.st !== "rec" && !L.some(x => x.id === o.m.id)) L.push(o.m);
  return L.sort((a, b) => b.id - a.id);
}
const nrMeta = m => (trkSoon(), nrTx(s => s.put(JSON.parse(JSON.stringify(m))), true));
/* here = tylko na tym urządzeniu; inaczej usunięcie idzie też na konto */
async function nrDel(id, here) {
  if (!here && trkReg().sent[id]) {
    const g = trkReg();
    g.del.push(id);
    trkPut(g);
    trkSoon();
  }
  const o = nrLs();
  if (o && o.m.id === id) localStorage.removeItem("skibeen.nr");
  await nrTx((m, p) => (m.delete(id), p.delete(nrRange(id)), null), true).catch(() => {});
}
/* ---------- odczyty ---------- */
const nrV = (a, b) => rnM(a, b) / Math.max(1, b[2] - a[2]);
/* czysta część: S = {P, seen, last, pend, gap}; zwraca nowe punkty (0–3) albo null, gdy odczyt odpada */
function nrStep(S, q, W) {
  const P = S.P,
    z = P[P.length - 1],
    out = [];
  if (!z) {
    S.seen = q[2];
    S.last = q;
    P.push(q);
    return [q];
  }
  if (q[2] <= S.seen) return null;
  /* stojący telefon potrafi długo nie podać odczytu: ta sama okolica to postój, nie przerwa */
  const gap = S.gap || (q[2] - S.seen > NR_GAP && rnM(z, q) > 40 ? 1 : 0);
  if (!gap && nrV(S.last, q) > (W ? 45 : 12)) {
    /* skok: czekamy, czy następny odczyt go potwierdzi (auto, pociąg) czy wróci na miejsce (błąd GPS) */
    const o = S.pend;
    S.pend = q;
    if (!o || nrV(o, q) > 70 || q[2] <= o[2]) return null;
    out.push(o);
  }
  S.pend = null;
  const d = rnM(z, q),
    a = q[4] || 10,
    min = W ? Math.max(8, Math.min(25, a * 0.6)) : Math.max(6, Math.min(20, a * 0.7));
  if (!gap && !out.length && d < min) {
    S.seen = q[2];
    S.last = q;
    return [];
  }
  /* postój albo przerwa: drugi punkt w tym samym miejscu, żeby czas stania nie rozlał się na drogę */
  if (!gap && q[2] - S.seen > NR_GAP) S.seen = q[2] - 1;
  if (S.seen - z[2] > (gap ? 1 : 25)) out.unshift([z[0], z[1], S.seen, z[3], z[4]]);
  if (gap) q[5] = gap;
  S.gap = 0;
  out.push(q);
  P.push(...out);
  S.seen = q[2];
  S.last = q;
  return out;
}
/* odczyt z telefonu (mePos w 16l) albo z próby */
function nrRead(c, at) {
  if (!NR.on || NR.m.pz) return;
  if (Math.abs(at - Date.now()) > 12 * 3600e3 && !NR.sim) at = Date.now(); // niektóre telefony podają zły czas odczytu
  const t = Math.round((at - NR.m.t0) / 100) / 10;
  if (t < -5) return;
  NR.raw = { ll: [c.longitude, c.latitude], acc: c.accuracy, at };
  if (c.accuracy > NR_ACC) {
    NR.bad = true;
    return nrDraw();
  }
  NR.bad = false;
  const e = c.altitude == null || c.altitudeAccuracy > 40 ? null : Math.round(c.altitude * 10) / 10,
    r5 = v => Math.round(v * 1e6) / 1e6,
    q = [r5(c.longitude), r5(c.latitude), Math.max(0, t), e, Math.round(c.accuracy || 0)],
    add = nrStep(NR, q, NR.m.mode === "w");
  if (!add) return;
  NR.m.seen = NR.seen;
  if (add.length) {
    NR.tail.push(...add);
    nrKeep();
    nrLive(add);
  } else if (!(NR.kept > NR.seen - 20)) {
    NR.kept = NR.seen;
    nrKeep();
  }
  nrDraw();
}
/* ---------- wspólne liczenie ---------- */
const nrIs = q => q[5] > 0;
/* wysokości punktów: GPS wygładzony medianą, a gdy telefon ich nie daje (albo dem = true), z danych terenu; null, gdy nie ma skąd */
async function nrEle(P, dem) {
  const own = P.filter(q => q[3] != null).length > P.length * 0.6;
  if (dem || !own) {
    const E = await Promise.race([Promise.all(P.map(q => rtEle(q))).catch(() => null), new Promise(k => setTimeout(k, 9000, null))]);
    if (E && E.every(isFinite)) return E;
  }
  return own ? nrGpsEle(P) : null;
}
function nrGpsEle(P) {
  if (P.filter(q => q[3] != null).length < P.length * 0.6) return null;
  let last = P.find(q => q[3] != null)[3];
  const e = P.map(q => (last = q[3] ?? last));
  return e.map((v, i) => {
    const w = e.slice(Math.max(0, i - 2), i + 3).sort((a, b) => a - b);
    return w[w.length >> 1];
  });
}
/* {km, up, down, sec, move}: km bez przerw; podejścia z progiem, który tłumi szum */
function nrStat(P, E, thr = 8) {
  let m = 0,
    up = 0,
    down = 0,
    move = 0,
    at = E && E[0];
  /* km z drogi bez drgań GPS (inaczej wychodzi ok. 10% za dużo) */
  nrThin(P, 6).forEach((q, i, L) => (m += i && !nrIs(q) ? rnM(L[i - 1], q) : 0));
  P.forEach((q, i) => {
    if (i && !nrIs(q)) {
      const d = rnM(P[i - 1], q),
        t = q[2] - P[i - 1][2];
      if (d > 1) move += Math.min(t, 30 + d / 0.4);
    }
    if (!E || Math.abs(E[i] - at) <= thr) return;
    if (E[i] > at) up += E[i] - at;
    else down += at - E[i];
    at = E[i];
  });
  return { m, up, down, sec: P.length ? P[P.length - 1][2] - P[0][2] : 0, move };
}
/* mniej punktów do rysowania: odchyłka do tol metrów, końce przerw i start zostają */
function nrThin(P, tol = 4) {
  if (P.length < 3) return P.slice();
  const keep = new Uint8Array(P.length),
    kx = 111320 * Math.cos((P[0][1] * Math.PI) / 180),
    S = [];
  let a = 0;
  keep[0] = keep[P.length - 1] = 1;
  P.forEach((q, i) => {
    if (!i || !nrIs(q)) return;
    keep[i] = keep[i - 1] = 1;
    S.push([a, i - 1]);
    a = i;
  });
  S.push([a, P.length - 1]);
  while (S.length) {
    const [i, j] = S.pop();
    let bd = tol,
      b = -1;
    const x = (P[j][0] - P[i][0]) * kx,
      y = (P[j][1] - P[i][1]) * 110574,
      n = x * x + y * y || 1;
    for (let k = i + 1; k < j; k++) {
      const u = (P[k][0] - P[i][0]) * kx,
        v = (P[k][1] - P[i][1]) * 110574,
        f = Math.max(0, Math.min(1, (u * x + v * y) / n)),
        d = Math.hypot(u - x * f, v - y * f);
      if (d > bd) ((bd = d), (b = k));
    }
    if (b > 0) ((keep[b] = 1), S.push([i, b], [b, j]));
  }
  return P.filter((q, i) => keep[i]);
}
/* kafelki danych (szlaki albo trasy narciarskie), przez które idzie ślad, z zapasem m stopni */
function nrCells(P, m, has) {
  const S = new Set();
  let z = null;
  P.forEach(q => {
    if (z && Math.abs(z[0] - q[0]) < 0.004 && Math.abs(z[1] - q[1]) < 0.004) return;
    z = q;
    for (const a of [-m, m])
      for (const b of [-m, m]) {
        const k = Math.floor((q[0] + a) / 0.25) + "_" + Math.floor((q[1] + b) / 0.25);
        if (has(k)) S.add(k);
      }
  });
  return [...S];
}
/* ---------- lato ---------- */
/* graf szlaków wokół śladu; miss = danych nie udało się wczytać (brak zasięgu) */
async function nrGraph(P, m = 0.02) {
  const idx = await tnIdx(),
    C = nrCells(P, m, k => idx.has(k)),
    id = C.slice().sort().join();
  if (nrGraph.id === id && nrGraph.g) return nrGraph.g;
  const F = await Promise.all(C.map(tnCell)),
    g = rnBuild(F.flat());
  g.miss = !idx.size || F.some(f => !f.length);
  g.id = id;
  if (!g.miss) Object.assign(nrGraph, { id, g });
  return g;
}
const nrLake = h => /staw|jezior|pleso|\blake\b|\blago\b|see\b|\bvatn|\blac\b/i.test(h.n);
/* cele w okolicy śladu */
function nrNear(P, m = 0.02) {
  const X = P.map(q => q[0]),
    Y = P.map(q => q[1]),
    min = L => L.reduce((a, b) => Math.min(a, b)),
    max = L => L.reduce((a, b) => Math.max(a, b)),
    [x0, x1, y0, y1] = [min(X) - m, max(X) + m, min(Y) - m, max(Y) + m],
    out = [];
  SUMMER.R.forEach(
    r =>
      Math.abs(r.y - (y0 + y1) / 2) < 2 + (y1 - y0) &&
      (r.hikes || []).forEach((h, i) => {
        if (onMap(h) && !isLink(h) && h.ll[0] > x0 && h.ll[0] < x1 && h.ll[1] > y0 && h.ll[1] < y1)
          out.push({ k: r.id + "|" + i, r, h, i, hgt: hikeNameHgt(h), max: nrLake(h) ? NR_LAKE : NR_IN });
      })
  );
  return out;
}
/* cel z pinezką obok szlaku (polana, wodospad): liczy się też najbliższe mu miejsce na szlaku, do 250 m */
function nrPin(near, g) {
  if (g.G)
    near.forEach(x => {
      const s = rnSnap(g, x.h.ll, 250);
      x.at = s && s.d > 40 ? s.c : null;
    });
  return near;
}
/* odległość punktu od odcinka w metrach i ułamek odcinka */
function nrSeg(c, a, b) {
  const kx = 111320 * Math.cos((c[1] * Math.PI) / 180),
    ax = (a[0] - c[0]) * kx,
    ay = (a[1] - c[1]) * 110574,
    dx = (b[0] - a[0]) * kx,
    dy = (b[1] - a[1]) * 110574,
    f = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return [Math.hypot(ax + dx * f, ay + dy * f), f];
}
/* cele minięte po drodze: [{k, t, d, gap}]; po linii, nie po samych odczytach; auto i kolejka nie liczą się */
function nrHits(P, near, fills = []) {
  const best = new Map(),
    put = (x, d, t, gap) => {
      const o = best.get(x.k);
      if (d <= x.max && (!o || (o.gap && !gap) || (d < o.d && !!o.gap === !!gap)))
        best.set(x.k, { k: x.k, x, d, t: o && !o.gap === !gap ? Math.min(o.t, t) : t, gap });
    };
  const best2 = (x, a, b) => {
    const p = nrSeg(x.h.ll, a, b),
      q = x.at && nrSeg(x.at, a, b);
    return q && q[0] <= NR_IN && q[0] < p[0] ? q : p;
  };
  near.forEach(x => {
    for (let i = 0; i < P.length; i++) {
      const b = P[i],
        a = i && !nrIs(b) ? P[i - 1] : b;
      if (Math.abs(b[1] - x.h.ll[1]) > 0.008 && Math.abs(a[1] - x.h.ll[1]) > 0.008) continue;
      if (a !== b && nrV(a, b) > 4.5) continue;
      const e = b[3];
      if (x.hgt && e != null && Math.abs(e - x.hgt) > 150) continue;
      const [d, f] = best2(x, a, b);
      put(x, d, a[2] + (b[2] - a[2]) * f);
    }
    fills.forEach(({ L, t0, t1 }) => {
      let m = 0;
      const all = L.reduce((s, c, i) => s + (i ? rnM(L[i - 1], c) : 0), 0);
      L.forEach((c, i) => {
        if (!i) return;
        const [d, f] = best2(x, L[i - 1], c),
          w = rnM(L[i - 1], c);
        put(x, d, t0 + ((t1 - t0) * (m + w * f)) / (all || 1), 1);
        m += w;
      });
    });
  });
  /* ten sam szczyt bywa w dwóch miejscach bazy: zostaje bliższy */
  const L = [...best.values()].sort((a, b) => a.d - b.d);
  return L.filter((q, i) => !L.slice(0, i).some(o => rnM(o.x.h.ll, q.x.h.ll) < 150 && norm(hkShort(o.x.h)) === norm(hkShort(q.x.h)))).sort((a, b) => a.t - b.t);
}
/* dojazd autem na początku i końcu: [od, do] punktów, które zostają */
function nrTrim(P) {
  const fast = P.map((q, i) => {
    let j = i;
    while (j > 0 && q[2] - P[j][2] < 25 && !nrIs(P[j])) j--;
    return j < i && nrV(P[j], q) > 8.5;
  });
  const S = [];
  fast.forEach((f, i) => {
    if (!f) return;
    const z = S[S.length - 1];
    if (z && P[i][2] - P[z[1]][2] < 120) z[1] = i;
    else S.push([Math.max(0, i - 1), i]);
  });
  const long = S.filter(([a, b]) => P[b][2] - P[a][2] >= 60),
    len = (a, b) => {
      let m = 0;
      for (let i = a + 1; i <= b; i++) m += nrIs(P[i]) ? 0 : rnM(P[i - 1], P[i]);
      return m;
    };
  let from = 0,
    to = P.length - 1;
  for (const [a, b] of long) if (len(from, a) < 500 && b < to) from = b;
  for (const [a, b] of long.slice().reverse()) if (a > from && len(b, to) < 500) to = a;
  return to - from < 2 ? [0, P.length - 1] : [from, to];
}
/* luki po zablokowanym telefonie: droga szlakiem między końcami, gdy jest realna */
function nrFill(P, g) {
  const out = [];
  P.forEach((b, i) => {
    if (b[5] !== 1 || !i) return;
    const a = P[i - 1],
      d = rnM(a, b);
    if (d < 60 || !rnSnap(g, a, 80) || !rnSnap(g, b, 80)) return;
    const L = rnPath(g, a, b).flatMap(f => f.geometry.coordinates);
    if (L.length < 2) return;
    if (rnM(L[0], a) > rnM(L[L.length - 1], a)) L.reverse();
    const m = L.reduce((s, c, j) => s + (j ? rnM(L[j - 1], c) : 0), 0);
    if (m <= 3 * d + 300 && m / (b[2] - a[2]) < 2.3) out.push({ i, L: [a.slice(0, 2), ...L, b.slice(0, 2)], m, t0: a[2], t1: b[2] });
  });
  return out;
}
/* przerwy w wędrówce (≥5 min w miejscu, pauza, zablokowany telefon bez drogi): { brk: [{a, b, i}], from, to }; postój przed ruszeniem i po dojściu się nie liczy */
function nrRests(P) {
  const z = P.length - 1,
    len = [0],
    L = nrStays(P, 0, z, NR_BREAK).map(({ i, j }) => ({ i, j }));
  P.forEach((q, i) => {
    if (!i) return;
    const d = rnM(P[i - 1], q);
    len.push(len[i - 1] + (nrIs(q) && d < 100 ? 0 : d));
    if (nrIs(q) && d < 100 && q[2] - P[i - 1][2] >= NR_BREAK) L.push({ i: i - 1, j: i });
  });
  const brk = [];
  L.sort((p, q) => p.i - q.i).forEach(q => {
    const y = brk[brk.length - 1];
    if (y && (q.i <= y.j || (P[q.i][2] - P[y.j][2] < 90 && rnM(P[q.i], P[y.j]) < 80))) y.j = Math.max(y.j, q.j);
    else brk.push({ ...q });
  });
  let from = P[0][2],
    to = P[z][2];
  while (brk.length && len[brk[0].i] < 150) from = P[brk.shift().j][2];
  while (brk.length && len[z] - len[brk[brk.length - 1].j] < 150) to = P[brk.pop().i][2];
  return { brk: brk.map(({ i, j }) => ({ a: P[i][2], b: P[j][2], i })), from, to };
}
/* całe wyjście letnie; cut = false: bez odcinania dojazdu */
async function nrWalk(all, cut = true) {
  const [a, b] = cut ? nrTrim(all) : [0, all.length - 1],
    P = all.slice(a, b + 1);
  if (nrIs(P[0])) P[0] = P[0].slice(0, 5);
  const [g, E] = await Promise.all([nrGraph(P).catch(() => ({ miss: true })), nrEle(P, true)]),
    fills = g.G ? nrFill(P, g) : [],
    st = nrStat(P, E),
    gapM = fills.reduce((s, f) => s + f.m, 0);
  /* podejście w uzupełnionych lukach z danych terenu */
  for (const f of fills) {
    const c = await rtClimb(f.L).catch(() => null);
    if (c) ((f.prof = c), (st.up += Math.max(0, c.up - Math.max(0, E ? E[f.i] - E[f.i - 1] : 0))));
  }
  const rest = nrRests(P);
  return {
    P,
    E,
    fills,
    ...st,
    ...rest,
    sec: rest.to - rest.from,
    gapM,
    hits: nrHits(P, nrPin(nrNear(P), g), fills),
    gaps: P.filter(q => q[5] === 1).length,
    cut: all.length - P.length > 1,
    miss: !!g.miss,
    g
  };
}
/* ---------- zima ---------- */
const nrKey = (p, L) => p.k || "|" + (p.n ? p.n + "|" + p.c : L[0].map(v => v.toFixed(4)).join());
/* trasy i wyciągi z okolicy w kratkach; ta sama linia bywa w dwóch kafelkach */
function nrPiste(F) {
  const runs = new Map(),
    lifts = [],
    G = new Map(),
    seen = new Set();
  F.forEach(f => {
    const p = f.properties,
      L = f.geometry.coordinates,
      id = p.t + L[0].join() + L[L.length - 1].join() + L.length;
    if (seen.has(id) || L.length < 2) return;
    seen.add(id);
    let o,
      d = 0;
    if (p.t === "l") lifts.push((o = { lift: true, p, len: 0 }));
    else {
      const k = nrKey(p, L);
      o = runs.get(k);
      if (!o) runs.set(k, (o = { k, p, L: [] }));
      else if (!psName(o.p) && psName(p)) o.p = p;
      o.L.push(L);
    }
    for (let i = 1; i < L.length; i++) {
      const s = { o, a: L[i - 1], b: L[i], d, m: rnM(L[i - 1], L[i]) };
      d += s.m;
      const [x0, x1] = [s.a[0], s.b[0]].map(v => Math.floor(v / 0.004)).sort((q, w) => q - w),
        [y0, y1] = [s.a[1], s.b[1]].map(v => Math.floor(v / 0.004)).sort((q, w) => q - w);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) (G.get(x + "_" + y) || G.set(x + "_" + y, []).get(x + "_" + y)).push(s);
    }
    if (o.lift) o.len = d;
  });
  return { runs, lifts, G, c: new WeakMap() };
}
/* linie do 250 m od punktu: Map linia → {d, s (metry od początku wyciągu), w (kierunek odcinka)}; pamiętane przy punkcie */
function nrAt(T, q) {
  let M = T.c.get(q);
  if (M) return M;
  T.c.set(q, (M = new Map()));
  const X = Math.floor(q[0] / 0.004),
    Y = Math.floor(q[1] / 0.004);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      for (const s of T.G.get(X + i + "_" + (Y + j)) || []) {
        const [d, f] = nrSeg(q, s.a, s.b),
          o = M.get(s.o);
        if (d < 250 && (!o || d < o.d)) M.set(s.o, { d, s: s.d + s.m * f, w: wkBear(s.a, s.b) });
      }
  return M;
}
const nrPath = (P, a, b) => {
  let m = 0;
  for (let i = a + 1; i <= b; i++) m += rnM(P[i - 1], P[i]);
  return m;
};
/* przejazdy wyciągami: [{a, b, o, down}] */
function nrRides(P, E, T) {
  const by = new Map(),
    out = [];
  P.forEach((q, i) =>
    nrAt(T, q).forEach((z, o) => {
      if (o.lift && z.d <= Math.max(30, Math.min(45, (q[4] || 0) + 15))) (by.get(o) || by.set(o, []).get(o)).push({ i, s: z.s, d: z.d });
    })
  );
  by.forEach((L, o) => {
    const done = (a, b) => {
      const A = L[a],
        B = L[b],
        ds = Math.abs(B.s - A.s),
        t = P[B.i][2] - P[A.i][2];
      if (ds < Math.max(80, 0.55 * o.len) || t < 5) return;
      const v = ds / t,
        way = nrPath(P, A.i, B.i) / ds,
        off = L.slice(a, b + 1).reduce((s, q) => s + q.d, 0) / (b - a + 1),
        dz = E ? E[B.i] - E[A.i] : null;
      let down = false;
      if (dz !== null && dz < -8) {
        down = off < 12 && way < 1.03 && v < 12 && ds > 0.8 * o.len; // gondola w dół
        if (!down) return;
      } else if (dz === null) {
        /* bez wysokości: droga prosta (bez drgań GPS) i spokojne tempo */
        const Z = nrThin(P.slice(A.i, B.i + 1), 16);
        if (nrPath(Z, 0, Z.length - 1) > 1.05 * ds || v > 8) return;
      }
      if (v > 14 || way > (E ? 1.5 : 2.2)) return;
      out.push({ a: A.i, b: B.i, o, ds, down, off });
    };
    /* kawałki z postępem w jedną stronę; zawrócenie o 30 m albo dłuższe zejście z linii kończy */
    let a = 0,
      x = 0,
      dir = 0;
    for (let i = 1; i <= L.length; i++) {
      const q = L[i],
        z = L[i - 1],
        cut = !q || (q.i - z.i > 5 && P[q.i][2] - P[z.i][2] > 40 && !P.slice(z.i + 1, q.i + 1).some(nrIs));
      if (!cut) {
        const m = q.s - L[x].s;
        if (!dir) {
          if (Math.abs(q.s - L[a].s) > 30) ((dir = Math.sign(q.s - L[a].s)), (x = i));
          continue;
        }
        if (m * dir >= 0) {
          x = i;
          continue;
        }
        if (-m * dir < 30) continue;
      }
      if (dir) done(a, x);
      a = cut ? i : x;
      x = a;
      dir = 0;
      if (!cut) i = a;
    }
  });
  out.sort((p, q) => q.ds - 15 * q.off - (p.ds - 15 * p.off)); // z dwóch wyciągów obok siebie wygrywa bliższy
  return out
    .filter((q, i, L) => {
      q.ok = !L.slice(0, i).some(o => o.ok && Math.min(o.b, q.b) - Math.max(o.a, q.a) > 0.2 * (q.b - q.a));
      return q.ok;
    })
    .sort((p, q) => p.a - q.a);
}
/* pod górę poza liniami wyciągów też jest wjazdem (nieznany wyciąg, podejście z nartami): ≥50 m w ≥90 s, wolniej niż auto */
function nrClimbs(P, E, U) {
  const out = [];
  let lo = 0,
    hi = 0;
  const close = () => {
      let a = lo,
        b = hi;
      while (a < b - 1 && E[a + 1] < E[lo] + 5) a++;
      while (b > a + 1 && E[b - 1] > E[hi] - 5) b--;
      const t = P[b][2] - P[a][2];
      if (E[hi] - E[lo] >= 50 && t >= 90 && nrPath(P, a, b) / t < 7 && rnM(P[a], P[b]) > 0.8 * (E[hi] - E[lo]))
        out.push({ a, b, o: { p: {}, len: 0 }, ds: nrPath(P, a, b), down: false, off: 0, free: true });
    },
    taken = i => U.some(u => i > u.a && i <= u.b);
  for (let i = 1; i < P.length; i++) {
    if (taken(i) || nrIs(P[i])) {
      close();
      lo = hi = i;
    } else if (hi === lo && E[i] <= E[lo]) lo = hi = i;
    else if (E[i] >= E[hi]) hi = i;
    else if (E[hi] - E[i] > 15) {
      close();
      lo = hi = i;
    }
  }
  close();
  /* kawałek tuż przed albo po wyciągu z mapy to ten sam wjazd */
  return out.filter(c => !U.some(u => Math.abs(P[u.a][2] - P[c.b][2]) < 60 || Math.abs(P[c.a][2] - P[u.b][2]) < 60));
}
/* postoje: odcinki śladu mieszczące się w 50 m od swojego środka przez co najmniej min sekund (drgania GPS w schronisku ich nie dzielą) */
function nrStays(P, a, b, min) {
  const out = [];
  let i = a;
  while (i < b) {
    let x = P[i][0],
      y = P[i][1],
      j = i;
    while (j < b && !nrIs(P[j + 1]) && rnM([x, y], P[j + 1]) < 50) {
      j++;
      x += (P[j][0] - x) / (j - i + 1);
      y += (P[j][1] - y) / (j - i + 1);
    }
    if (P[j][2] - P[i][2] < min) {
      i++;
      continue;
    }
    const z = out[out.length - 1];
    if (z && P[i][2] - P[z.j][2] < 60 && rnM(P[z.j], P[i]) < 80) z.j = j;
    else out.push({ i, j });
    i = j;
  }
  return out;
}
/* przerwy: włączone ręcznie (m.brk) i postoje ≥5 min; do 15 min przed wjazdem to kolejka, a na wyciągu to stojący wyciąg */
function nrBreaks(P, U, m) {
  const hand = ((m && m.brk) || []).filter(b => b[1] > b[0]).map(b => ({ a: b[0], b: b[1], hand: true })),
    out = nrStays(P, 0, P.length - 1, NR_BRKW)
      .map(({ i, j }) => ({ i, j, a: P[i][2], b: P[j][2] }))
      .filter(
        q =>
          !U.some(u => {
            if (u.a > q.j ? P[u.a][2] - q.b > 90 : u.b <= q.i) return false;
            const top = rnM(P[q.j], P[u.b]) < 60; // postój na górze, już po wjeździe
            if (u.a < q.i && rnM(P[u.a], P[q.i]) > 80) return !top;
            return q.b - q.a < 900;
          }) && !hand.some(h => h.a < q.b && h.b > q.a)
      )
      .map(({ a, b }) => ({ a, b }));
  return [...hand, ...out].sort((p, q) => p.a - q.a);
}
/* zjazd na trasach: najtańszy ciąg tras dla całego zjazdu; [{o, m}] w kolejności jazdy */
function nrMatch(P, a, b, T) {
  const I = [a];
  for (let i = a + 1; i <= b; i++) if (rnM(P[I[I.length - 1]], P[i]) >= 12 || i === b) I.push(i);
  if (I.length < 3) return [];
  let cost = new Map([[null, 0]]);
  const back = [];
  I.forEach((i, n) => {
    const h = wkBear(P[I[Math.max(0, n - 1)]], P[I[Math.min(I.length - 1, n + 1)]]),
      C = [[null, 3.2]];
    [...nrAt(T, P[i])]
      .filter(([o, z]) => !o.lift && z.d < 45)
      .sort((p, q) => p[1].d - q[1].d)
      .slice(0, 7)
      .forEach(([o, z]) => {
        const w = Math.abs(wkDiff(h, z.w));
        C.push([o, (z.d / 18) ** 2 / 2 + (w > 50 && w < 130 ? 1.2 : w >= 130 ? 0.4 : 0)]);
      });
    const next = new Map(),
      B = new Map();
    let lo = null;
    cost.forEach((v, o) => (lo === null || v < cost.get(lo)) && (lo = o));
    C.forEach(([o, e]) => {
      const stay = cost.has(o) ? cost.get(o) : Infinity,
        jump = cost.get(lo) + (o === null || lo === null ? 3 : 4),
        from = stay <= jump ? o : lo;
      next.set(o, Math.min(stay, jump) + e);
      B.set(o, from);
    });
    back.push(B);
    cost = next;
  });
  let o = [...cost].sort((p, q) => p[1] - q[1])[0][0];
  const S = [];
  for (let n = I.length - 1; n >= 0; n--) {
    S[n] = o;
    o = back[n].get(o);
  }
  const M = new Map();
  S.forEach((o, n) => {
    if (n && o && !nrIs(P[I[n]])) M.set(o, (M.get(o) || 0) + rnM(P[I[n - 1]], P[I[n]]));
  });
  return [...M].map(([o, m]) => ({ o, m }));
}
const nrLen = o => (o.full = o.full || psLongest(o.L, { lng: o.L[0][0][0], lat: o.L[0][0][1] }).m);
/* cały dzień na nartach: D zjazdy, U wyciągi, runs/lifts = ile razy, km i m w dół tylko ze zjazdów */
function nrSki(P, E, T) {
  const U = nrRides(P, E, T),
    D = [],
    data = T.runs.size + T.lifts.length > 0;
  if (E && data) {
    U.push(...nrClimbs(P, E, U));
    U.sort((p, q) => p.a - q.a);
  }
  const cuts = [...U, { a: P.length - 1, b: P.length - 1, end: true }];
  /* droga daleko od tras i wyciągów to nie zjazd (auto, spacer po mieście) */
  const real = (a, b) => {
    if (!data) return true;
    let n = 0,
      k = 0;
    for (let i = a; i <= b; i++) (n++, nrAt(T, P[i]).size && k++);
    return k >= 0.4 * n;
  };
  const add = (a, b, lone) => {
    const m = nrPath(P, a, b),
      t = P[b][2] - P[a][2],
      drop = E ? E[a] - E[b] : null;
    if (m < 150 || (drop !== null && drop < (lone ? 20 : 12)) || !real(a, b)) return;
    let mv = 0;
    for (let i = a + 1; i <= b; i++) if (nrV(P[i - 1], P[i]) > 0.7) mv += P[i][2] - P[i - 1][2];
    if (m / Math.max(1, mv) < 1.8 && t > 60) return; // pieszo
    D.push({ a, b });
  };
  const piece = (a, b, lone) => {
    if (b - a < 1) return;
    if (!E) return add(a, b, lone);
    let hi = a,
      lo = a;
    for (let i = a + 1; i <= b; i++) {
      if (E[i] >= E[hi]) hi = lo = i;
      else if (E[i] < E[lo]) lo = i;
      else if (E[i] - E[lo] > 25) {
        add(hi, lo, true);
        hi = lo = i;
      }
    }
    if (lo > hi) add(hi, lo, lone);
  };
  let from = 0;
  cuts.forEach((u, n) => {
    const to = u.a,
      lone = !n || !!u.end;
    let a = from;
    for (let i = from + 1; i <= to; i++) {
      if (!nrIs(P[i])) continue;
      piece(a, i - 1, true);
      if (P[i][5] === 1 && E && E[i - 1] - E[i] > 40 && real(i - 1, i)) D.push({ a: i - 1, b: i, gap: 1 });
      a = i;
    }
    piece(a, to, lone || a !== from);
    from = Math.max(from, u.b);
  });
  /* jeden zjazd z postojem albo przerwą pośrodku: bez podjazdu między częściami to dalej jeden */
  const M = [];
  D.sort((p, q) => p.a - q.a).forEach(d => {
    const z = M[M.length - 1];
    if (
      z &&
      !U.some(u => u.a >= z.b - 2 && u.b <= d.a + 2) &&
      (E ? E[d.a] - E[z.b] < 25 : d.a - z.b < 4) &&
      !(P[d.a][5] === 2) &&
      P[d.a][2] - P[z.b][2] < 2700
    ) {
      z.b = d.b;
      z.gap = z.gap || d.gap;
    } else M.push(d);
  });
  const runs = new Map(),
    lifts = new Map();
  let m = 0,
    drop = 0,
    vm = 0;
  M.forEach(d => {
    /* czas zjazdu bez stania pod wyciągiem i na górze */
    let a = d.a,
      b = d.b;
    while (a < b - 1 && nrV(P[a], P[a + 1]) < 2.5) a++;
    while (b > a + 1 && nrV(P[b - 1], P[b]) < 2.5) b--;
    d.t0 = P[a][2];
    d.t1 = P[b][2];
    /* dłuższe stanie w środku (schronisko, czekanie na resztę) to nie jazda */
    d.stop = nrStays(P, a, b, 120).reduce((s, q) => s + P[q.j][2] - P[q.i][2], 0);
    d.m = 0;
    d.vm = 0;
    let j = d.a;
    const V = [];
    for (let i = d.a + 1; i <= d.b; i++) {
      if (nrIs(P[i])) {
        j = i;
        continue;
      }
      d.m += rnM(P[i - 1], P[i]);
      while (j < i - 1 && P[i][2] - P[j + 1][2] >= 4) j++;
      if (P[i][2] - P[j][2] >= 3.5) V.push(nrV(P[j], P[i]) * 3.6);
    }
    V.sort((p, q) => q - p);
    d.vm = Math.min(150, V[Math.min(2, V.length - 1)] || 0); // trzeci najszybszy odczyt: jeden błąd nie robi rekordu
    d.drop = E ? Math.max(0, E[d.a] - E[d.b]) : null;
    d.runs = nrMatch(P, d.a, d.b, T).filter(({ o, m }) => {
      const l = nrLen(o);
      return m >= Math.max(80, Math.min(500, (l < 250 ? 0.7 : 0.35) * l));
    });
    d.runs.forEach(({ o, m }) => {
      const z = runs.get(o.k) || runs.set(o.k, { k: o.k, p: o.p, n: 0, m: 0 }).get(o.k);
      z.n++;
      z.m += m;
    });
    m += d.m;
    drop += d.drop || 0;
    vm = Math.max(vm, d.vm);
  });
  U.forEach(u => {
    if (u.down) return;
    const k = u.o.p.n || "";
    lifts.set(k, (lifts.get(k) || 0) + 1);
  });
  return { D: M, U, runs, lifts, m, drop, vm, data };
}
/* linia leży w kafelku swojego środka, więc zapas musi objąć pół długiej trasy */
async function nrPisteAt(P, m = 0.045) {
  const idx = await psIdx().then(() => PS.idx),
    C = nrCells(P, m, k => !!idx && idx.has(k)),
    id = C.slice().sort().join();
  if (nrPisteAt.id === id && nrPisteAt.T) return nrPisteAt.T;
  const F = await Promise.all(C.map(psCell)),
    T = nrPiste(psShare(F.flat()));
  T.miss = !idx || !idx.size || F.some(f => !f.length);
  if (!T.miss) Object.assign(nrPisteAt, { id, T });
  return T;
}
async function nrDay(P) {
  const [T, E] = await Promise.all([nrPisteAt(P), nrEle(P)]);
  return { P, E, T, miss: T.miss || !E, gaps: P.filter(q => q[5] === 1).length, sec: P[P.length - 1][2] - P[0][2], ...nrSki(P, E, T) };
}
/* ośrodek nagrania: najbliżej połowy zjazdów (albo środka śladu), do 15 km; [najbliższe] */
function nrResorts(P, S) {
  const L = S && S.D.length ? S.D.map(d => P[d.a]) : [P[P.length >> 1]],
    med = i => L.map(q => q[i]).sort((a, b) => a - b)[L.length >> 1],
    c = { x: med(0), y: med(1) },
    near = WINTER.R.map(r => ({ r, d: km2(c, r) }))
      .filter(q => q.d <= 15)
      .sort((a, b) => a.d - b.d);
  /* trasy mają w kluczu skrót ośrodka: to pewniejsze niż odległość */
  if (S) {
    const N = {};
    S.runs.forEach(z => (N[z.k.split("|")[0]] = (N[z.k.split("|")[0]] || 0) + z.n));
    const top = Object.entries(N).sort((a, b) => b[1] - a[1])[0],
      hit = top && top[0] && near.find(q => q.r.id.slice(0, 8) === top[0]);
    if (hit) return [hit, ...near.filter(q => q !== hit)].slice(0, 5);
  }
  return near.slice(0, 5);
}
