/* ===== „Idę” i „Jeżdżę” w drodze: start, panel na mapie, rozejścia, tryb do kieszeni, głos, wznowienie po awarii (docs/nagrywanie.md) ===== */
const nrPad = n => String(n).padStart(2, "0"),
  nrClock = s => `${Math.floor(s / 3600)}:${nrPad(Math.floor(s / 60) % 60)}`,
  nrKm = m => (m / 1000).toFixed(m < 99500 ? 1 : 0).replace(".", LANG === "en" ? "." : ","),
  nrName = k => {
    const [id, i] = k.split("|"),
      h = byIdS[id] && byIdS[id].hikes[+i];
    return h ? hkShort(h) : "";
  };
/* tylko jedna karta przeglądarki nagrywa */
const nrLock = () =>
  new Promise(ok => {
    if (!navigator.locks) return ok(true);
    navigator.locks
      .request("sht-nagranie", { ifAvailable: true }, l => {
        ok(!!l);
        return l && new Promise(end => (NR.unlock = end));
      })
      .catch(() => ok(true));
  });
async function nrStart(mode) {
  if (RO || NR.on) return;
  if (!navigator.geolocation) return toast(tr("Ta przeglądarka nie podaje położenia"));
  let seen = null;
  try {
    seen = localStorage.getItem("skibeen.nr1");
  } catch (e) {}
  if (!seen) return nrIntro(mode);
  const o = nrLs();
  if (o) {
    /* poprzednie nagranie nie zostało przeniesione: najpierw ono */
    await nrPark(o);
    if (nrLs()) return nrSum(o.m.id);
  }
  if (!(await nrLock())) return toast(tr("Nagrywanie trwa w innej karcie"));
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  const t0 = Date.now();
  nrOn({ id: t0, mode, t0, st: "rec", seen: 0, hits: [], off: [] }, [], 0, []);
  track(mode === "w" ? "nagranie-zima" : "nagranie-lato");
}
/* start z dowolnego miejsca (przycisk na mapie, aktywny wyjazd); gdy nagranie już trwa, tylko do niego przechodzi */
function nrGo(mode) {
  if (!NR.on && MODE !== mode) setMode(mode);
  goMap();
  if (!NR.on) nrStart(mode);
}
const nrLabel = () => tr(NR.on ? "Nagranie trwa" : "Zacznij nagrywanie");
/* pierwszy raz: co to robi i czego telefon wymaga */
function nrIntro(mode) {
  const W = mode === "w",
    li = (ic, t) => `<div class="nri">${ic}<span>${tr(t)}</span></div>`;
  rtFrame(
    tr(W ? "Zapisz dzień na nartach" : "Zapisz swoją wędrówkę"),
    "",
    `${li(W ? IC.skis : IC.check, W ? "Aplikacja sama liczy zjazdy i rozpoznaje, którymi trasami jeździsz." : "Punkty, obok których przejdziesz, odhaczą się same. Na koniec sprawdzisz listę i zapiszesz.")}
${li(IC.phone, "Ekran musi zostać włączony. „Do kieszeni” robi go czarnym i wyłącza dotyk, więc telefon może leżeć w kieszeni.")}
${li(IC.bolt, "GPS i ekran zużywają baterię. Na cały dzień weź powerbank.")}
${li(IC.cloud, "Zasięg nie jest potrzebny.")}
${li(IC.lock, "Ślad widzisz tylko Ty. Po zalogowaniu zapisuje się też na Twoim koncie, żeby nie zginął razem z telefonem. Wyłączysz to w ustawieniach.")}
<button type="button" class="btn pri" id="nrgo" style="width:100%;margin-top:14px">${tr("Zaczynam")}</button>`
  );
  $("rtcx").onclick = closeAccount;
  $("nrgo").onclick = () => {
    try {
      localStorage.setItem("skibeen.nr1", "1");
      localStorage.setItem("skibeen.trkinfo", "1");
    } catch (e) {}
    closeAccount();
    nrStart(mode);
  };
}
/* włącza nagrywanie: nowe, wznowione albo przywrócone z podsumowania */
function nrOn(m, P, n, tail) {
  if (MEP) meClose();
  Object.assign(NR, { on: true, m, P, n, tail, seen: m.seen || 0, last: P[P.length - 1] || null, pend: null, gap: 0, raw: null, bad: false, said: false });
  Object.assign(NR, { near: null, look: null, ski: null, skiT: 0, told: 0, ping: null, follow: true, lineT: 0 });
  nrKeep();
  /* nasłuch od nowa, bez odczytów z pamięci telefonu */
  if (MEW !== null) navigator.geolocation.clearWatch(MEW);
  MEW = null;
  meWatch();
  nrWake();
  nrPanel();
  if (!m.pz)
    navigator.geolocation.getCurrentPosition(
      p => {
        meWatch.ok = true;
        mePos(p);
        meWatch();
      },
      e => {
        if (e.code === 1) NR.no = true;
        else {
          meWatch.ok = true;
          meWatch();
        }
        nrDraw();
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  clearInterval(NR.i);
  NR.i = setInterval(nrTick, 1000);
  /* wznowione w trakcie przerwy: pilnowanie i przyciski przerwy od nowa */
  nrPauseWatch();
  if (m.pz && m.mode === "w") {
    $("nrp").classList.remove("min");
    nrPauseLook();
  }
  if (navigator.getBattery && !NR.bat)
    navigator
      .getBattery()
      .then(b => {
        NR.bat = b;
        b.addEventListener("levelchange", () => {
          if (!NR.on || b.charging || b.level > 0.15 || NR.low === NR.m.id) return;
          NR.low = NR.m.id;
          toast(tr("Mało baterii. Ślad jest zapisywany na bieżąco."));
        });
      })
      .catch(() => {});
}
function nrOff() {
  NR.on = false;
  clearInterval(NR.i);
  nrDark(false);
  if (NR.lock) NR.lock.release().catch(() => {});
  NR.lock = null;
  if (NR.unlock) NR.unlock();
  NR.unlock = null;
  document.body.classList.remove("nron");
  ["nrp", "nrpill"].forEach(id => $(id) && $(id).remove());
  if (ML && ML.getSource("nr")) {
    ["nr-l", "nr-c"].forEach(l => ML.getLayer(l) && ML.removeLayer(l));
    ML.removeSource("nr");
    ML.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
  }
  if (MEW !== null) navigator.geolocation.clearWatch(MEW);
  MEW = null;
  meWatch();
}
/* ekran nie gaśnie, dopóki nagrywamy; po powrocie do aplikacji blokadę trzeba wziąć od nowa */
async function nrWake() {
  if (!NR.on || NR.m.pz || document.hidden || NR.lock) return;
  try {
    const l = await navigator.wakeLock.request("screen");
    if (!NR.on) return l.release();
    NR.lock = l;
    l.addEventListener("release", () => NR.lock === l && (NR.lock = null));
  } catch (e) {
    if (NR.tip) return;
    NR.tip = true;
    toast(tr("Telefon może sam gasić ekran. Ustaw dłuższe wygaszanie w ustawieniach."));
  }
}
addEventListener("visibilitychange", () => {
  if (!NR.on) return;
  if (document.hidden) return nrKeep();
  nrWake();
  nrDraw();
});
addEventListener("pagehide", () => NR.on && nrKeep());
/* przenosi skończone nagranie do IndexedDB; localStorage czyści się dopiero po udanym zapisie */
async function nrPark(o) {
  try {
    const m = { ...o.m, st: o.m.st === "rec" ? "end" : o.m.st };
    await nrTx((s, p) => {
      s.put(m);
      return o.tail.length ? p.put(o.tail, [m.id, o.n]) : null;
    }, true);
    localStorage.removeItem("skibeen.nr");
    return true;
  } catch (e) {
    try {
      o.m.st = "end";
      localStorage.setItem("skibeen.nr", JSON.stringify(o));
    } catch (x) {}
    return false;
  }
}
async function nrStop() {
  const m = NR.m,
    P = NR.P,
    len = P.length > 1 ? nrStat(P, null).m : 0;
  nrOff();
  for (let i = 0; NR.busy && i < 40; i++) await new Promise(k => setTimeout(k, 50));
  if (len < 100) {
    await nrDel(m.id);
    return toast(tr("Za krótkie nagranie, nic nie zapisano"));
  }
  m.st = "end";
  nrKeep();
  for (let i = 0; NR.busy && i < 40; i++) await new Promise(k => setTimeout(k, 50));
  await nrPark({ m, n: NR.n, tail: NR.tail });
  nrSum(m.id);
}
/* z podsumowania z powrotem do nagrywania */
async function nrBack(id) {
  const L = await nrList(),
    m = L.find(x => x.id === id);
  if (!m || NR.on) return;
  if (!(await nrLock())) return toast(tr("Nagrywanie trwa w innej karcie"));
  const P = await nrPts(id),
    o = nrLs(),
    K = await nrTx((s, p) => p.getAllKeys(nrRange(id))).catch(() => []),
    here = o && o.m.id === id;
  closeAccount();
  if (MODE !== m.mode) setMode(m.mode);
  goMap();
  nrOn(
    { ...m, st: "rec", pz: false, seen: P.length ? Math.max(m.seen || 0, P[P.length - 1][2]) : 0 },
    P,
    here ? o.n : K.length ? K[K.length - 1][1] + 1 : 0,
    here ? o.tail : []
  );
}
const goMap = () => {
  if (show._t === "mapa") return;
  show("mapa");
  navMark("mapa");
};
/* start aplikacji: nagranie, którego nikt nie skończył. true = coś otwieramy */
function nrResume() {
  const o = nrLs();
  if (!o || !NR_ON || RO) return false;
  (async () => {
    const gone = Date.now() - (o.m.t0 + (o.m.seen || 0) * 1000);
    if (o.m.st === "rec" && gone < NR_BACK) {
      let mine = false;
      for (let i = 0; i < 4 && !(mine = await nrLock()); i++) await new Promise(k => setTimeout(k, 500)); // odświeżona strona zwalnia blokadę z opóźnieniem
      if (!mine) return;
      const P = await nrPts(o.m.id);
      if (MODE !== o.m.mode) setMode(o.m.mode);
      goMap();
      /* paczka mogła zdążyć do IndexedDB tuż przed zabiciem aplikacji: następna dostaje wolny numer */
      const K = await nrTx((s, p) => p.getAllKeys(nrRange(o.m.id))).catch(() => []);
      nrOn(o.m, P, Math.max(o.n, K.length ? K[K.length - 1][1] + 1 : 0), o.tail);
      if (gone > 90e3) toast(`${tr("Nagrywanie trwa dalej, przerwa:")} ${Math.round(gone / 60000)} min`);
      return;
    }
    if (o.m.st === "rec") {
      const P = await nrPts(o.m.id);
      if (P.length < 2 || nrStat(P, null).m < 100) return nrDel(o.m.id);
      await nrPark(o);
      return nrSum(o.m.id);
    }
    nrPark(o);
  })();
  return o.m.st === "rec";
}
/* ---------- w drodze ---------- */
const nrBuzz = () => navigator.vibrate && navigator.vibrate([80, 60, 80]);
function nrSay(t) {
  if (!NR.voice || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(t);
  u.lang = { pl: "pl-PL", en: "en-GB", de: "de-DE", it: "it-IT" }[LANG] || "pl-PL";
  speechSynthesis.speak(u);
}
/* po nowych punktach śladu */
function nrLive(add) {
  const P = NR.P,
    q = P[P.length - 1];
  if (NR.m.mode === "w") return nrLiveW();
  if (!NR.near || rnM(NR.near.at, q) > 700) NR.near = { at: q, L: nrNear([q], 0.03) };
  nrHits(P.slice(-add.length - 1), NR.near.L).forEach(h => {
    const m = NR.m,
      n = norm(hkShort(h.x.h));
    if (m.off.includes(h.k) || m.hits.some(x => x.k === h.k || norm(nrName(x.k)) === n)) return;
    m.hits.push({ k: h.k, t: Math.round(h.t) });
    NR.ping = { k: h.k, at: Date.now() };
    nrBuzz();
    nrSay(`${tr("Zaliczone:")} ${nrName(h.k)}`);
    nrKeep();
  });
  nrLook(q);
}
/* gdzie jestem na sieci szlaków, co przede mną i co na rozejściu */
async function nrLook(q) {
  if (NR.looking || (NR.lookT && Date.now() - NR.lookT < 3500)) return;
  NR.looking = true;
  try {
    const g = await nrGraph([q], 0.05);
    if (!NR.on) return;
    if (NR.near.g !== g.id) {
      NR.near.g = g.id;
      nrPin(NR.near.L, g);
    }
    NR.look = nrAhead(g, NR.P, NR.near.L);
    NR.lookT = Date.now();
    const s = NR.look.signs;
    if (s && s.length > 1 && s.id !== NR.signId) {
      NR.signId = s.id;
      nrBuzz();
      nrSay(s.map(x => `${tr(wkSay(x.w))}: ${x.to.length ? x.to.map(t => t.n).join(", ") : tr(TN_NAME[x.c] + " szlak")}`).join(". "));
    }
    nrDraw();
  } catch (e) {
  } finally {
    NR.looking = false;
  }
}
/* najkrótsze drogi po szlakach: start = [[węzeł, metry, etykieta]], nie przez węzeł ban; Map węzeł → [metry, etykieta] */
function nrFan(g, start, ban, max) {
  const D = new Map(),
    B = [], // kubełki co 50 m zamiast kopca: tu wystarczy
    put = (n, d, l) => {
      const o = D.get(n);
      if (n === ban || d > max || (o && o[0] <= d)) return;
      D.set(n, [d, l]);
      const k = Math.floor(d / 50);
      (B[k] = B[k] || []).push([n, d]);
    };
  start.forEach(([n, d, l]) => put(n, d, l));
  for (let k = 0; k < B.length; k++)
    for (let i = 0; B[k] && i < B[k].length; i++) {
      const [n, d] = B[k][i],
        o = D.get(n);
      if (o[0] < d) continue;
      for (const [m, w] of g.A[n]) put(m, d + w, o[1]);
    }
  return D;
}
/* tabliczki: nazwane punkty przypięte do sieci */
function nrNamed(g, near, q) {
  if (g.nm && g.nm.near === near) return g.nm;
  const L = near.map(x => ({ n: hkShort(x.h), ll: x.h.ll, hgt: x.hgt }));
  new Set(near.map(x => x.r)).forEach(r => (RT_STARTS[r.id] || []).forEach(([n, x, y]) => L.push({ n: n.replace(/\s*\([^)]*\)/g, ""), ll: [x, y] })));
  g.nm = L.map(x => ({ ...x, s: rnSnap(g, x.ll, 130) })).filter(x => x.s);
  g.nm.near = near;
  return g.nm;
}
function nrAhead(g, P, near) {
  const q = P[P.length - 1],
    s = g.G && rnSnap(g, q, 40);
  if (!s) return { off: true };
  let i = P.length - 1;
  while (i > 0 && !nrIs(P[i]) && rnM(P[i], q) < 25) i--;
  if (rnM(P[i], q) < 25) return { c: s.k };
  const head = wkBear(P[i], q),
    fwd = Math.abs(wkDiff(head, wkBear(g.P[s.a], g.P[s.b]))) < 90;
  let n = fwd ? s.b : s.a,
    prev = fwd ? s.a : s.b,
    d = rnM(s.c, g.P[n]);
  const N = nrNamed(g, near),
    reach = D => {
      /* najbliższe nazwane punkty z odległością i drogą, którą się do nich idzie */
      const M = new Map();
      N.forEach(x =>
        [x.s.a, x.s.b].forEach(v => {
          const o = D.get(v);
          if (!o) return;
          const m = o[0] + rnM(g.P[v], x.s.c),
            z = M.get(x.n);
          if (!z || m < z.m) M.set(x.n, { n: x.n, m, l: o[1], hgt: x.hgt });
        })
      );
      return [...M.values()].sort((a, b) => a.m - b.m);
    },
    ele = q[3],
    min = x => Math.max(5, Math.round((x.m / 75 + (ele != null && x.hgt > ele ? (x.hgt - ele) / 10 : 0)) / 5) * 5);
  /* następny punkt na wprost */
  const next = reach(nrFan(g, [[n, d, 0]], prev, 6000)).find(x => x.m > 40);
  const out = { c: s.k, next: next && { n: next.n, m: next.m } };
  /* rozejście w zasięgu 120 m */
  for (let k = 0; k < 60 && d < 120 && g.A[n].length === 2; k++) {
    const e = g.A[n].find(e => e[0] !== prev);
    if (!e) break;
    prev = n;
    n = e[0];
    d += e[1];
  }
  if (d >= 120 || g.A[n].length < 3) return out;
  const along = (a, b) => {
      /* kierunek drogi ok. 45 m za węzłem: pierwsza kreska bywa myląca */
      let u = a,
        v = b,
        m = rnM(g.P[a], g.P[b]);
      while (m < 45 && g.A[v].length === 2) {
        const e = g.A[v].find(e => e[0] !== u);
        if (!e) break;
        ((u = v), (v = e[0]), (m += e[1]));
      }
      return wkBear(g.P[a], g.P[v]);
    },
    inn = wkDiff(180, along(n, prev)),
    E = g.A[n].filter(e => e[0] !== prev),
    D = nrFan(
      g,
      E.map(([m, w], j) => [m, w, j]),
      n,
      9000
    ),
    T = reach(D).filter(x => x.m > 60),
    far = new Map();
  D.forEach(([m, l]) => far.set(l, Math.max(far.get(l) || 0, m)));
  const signs = E.map((e, j) => ({
    w: wkDiff(inn, along(n, e[0])),
    c: e[2],
    to: T.filter(x => x.l === j)
      .slice(0, 2)
      .map(x => ({ n: x.n, min: min(x) })),
    far: far.get(j) || 0
  })).filter(x => x.to.length || x.far > 150);
  signs.sort((a, b) => a.w - b.w);
  signs.id = g.id + n;
  signs.d = d;
  if (signs.length > 1) out.signs = signs;
  return out;
}
/* zima: przelicza dzień co 10 s albo rzadziej, gdy telefon liczy wolno */
async function nrLiveW() {
  if (NR.looking || Date.now() < NR.skiT) return;
  NR.looking = true;
  try {
    const T = await nrPisteAt(NR.P);
    if (!NR.on) return;
    const t = performance.now(),
      P = NR.P.slice(),
      S = nrSki(P, nrGpsEle(P), T);
    NR.skiT = Date.now() + Math.max(9000, (performance.now() - t) * 60);
    S.now = nrNow(P, T);
    const z = S.U[S.U.length - 1];
    if (!S.now && z && z.free && z.b >= P.length - 2) S.now = { lift: {}, free: true };
    NR.ski = S;
    /* numer zjazdu mówimy na wyciągu, gdy wiadomo już, którą trasą poszedł */
    const u = S.U[S.U.length - 1],
      d = S.D[S.D.length - 1];
    if (u && d && u.a >= d.b - 3 && NR.told !== S.D.length) {
      NR.told = S.D.length;
      nrSay(`${tr("Zjazd")} ${S.D.length}. ${d.runs.map(z => psTitle(z.o.p)).join(", ")}`);
    }
    nrDraw();
  } catch (e) {
  } finally {
    NR.looking = false;
  }
}
/* na czym teraz jestem: wyciąg albo trasa */
function nrNow(P, T) {
  const L = P.slice(-5),
    v = L.length > 1 ? nrV(L[0], L[L.length - 1]) : 0,
    A = L.map(q => nrAt(T, q)),
    all = (lift, max) =>
      [...A[A.length - 1].entries()]
        .filter(([o, z]) => !!o.lift === lift && z.d < max && A.filter(M => M.get(o) && M.get(o).d < max).length >= Math.min(4, L.length))
        .sort((a, b) => a[1].d - b[1].d)[0],
    up = all(true, 22),
    run = all(false, 40);
  if (up && v < 9 && L.length > 3) {
    const s = A.filter(M => M.get(up[0])).map(M => M.get(up[0]).s),
      ds = Math.abs(s[s.length - 1] - s[0]);
    if (ds > 25 && ds > 0.93 * rnM(L[0], L[L.length - 1])) return { lift: up[0].p };
  }
  return run ? { run: run[0].p } : null;
}
/* dziennik dnia w panelu: zjazdy i przerwy od najnowszego, wiersz 30 px */
function nrLog(S, m) {
  if (!S) return "";
  const at = t => naHour(m.t0 + t * 1000);
  return `<div class="nrlog">${[
    ...S.D.map((d, i) => ({
      t: d.t0,
      h: `<p><em>${i + 1}</em><span>${d.runs.length ? esc(psTitle(d.runs[0].o.p)) : tr("Zjazd")}</span><small>${nrKm(d.m)} km</small><b>${Math.round(d.vm)} km/h</b></p>`
    })),
    ...nrBreaks(NR.P, S.U, m)
      .filter(q => S.D.length && q.a >= S.D[0].t0)
      .map(q => ({ t: q.a, h: `<p class="brk"><em></em><span>${tr("Przerwa")}</span><small>${at(q.a)}–${at(q.b)}</small></p>` }))
  ]
    .sort((a, c) => c.t - a.t)
    .map(q => q.h)
    .join("")}</div>`;
}
/* ---------- panel ---------- */
function nrPanel() {
  nrPanel.sig = "";
  document.body.classList.add("nron");
  if ($("nrp")) $("nrp").remove();
  try {
    NR.voice = localStorage.getItem("skibeen.nrv") === "1";
  } catch (e) {}
  const W = NR.m.mode === "w",
    b = document.createElement("section");
  b.id = "nrp";
  b.className = "wkp";
  b.setAttribute("aria-label", tr("Nagrywanie"));
  b.innerHTML = `<button type="button" class="wkg" aria-expanded="true" aria-label="${tr("Zwiń panel")}"></button>
<div class="wkh"><span class="wki"></span><div><b class="wkt"></b><small class="wks"></small></div>${W ? `<div class="wkn"><span><b data-w="d"></b><small>km</small></span><span><b data-w="t"></b><small>${tr("czas")}</small></span></div><button type="button" class="nrp2" data-a="pz" aria-label="${tr("Przerwa")}">${wkIc(WK_IC.stop)}</button>` : ""}</div>
${
  W
    ? `<div class="nrlast"></div>`
    : `<div class="wkn"><span><b data-w="t"></b><small>${tr("czas")}</small></span><span><b data-w="d"></b><small>${tr("długość")}</small></span><span><b data-w="e"></b><small>${tr("w górę")}</small></span></div>`
}
<div class="nrx"></div>
<div class="wkb"><button type="button" class="btn pri" data-a="dark">${IC.phone}${tr("Do kieszeni")}</button><button type="button" class="btn" data-a="pz"></button><button type="button" class="btn" data-a="end">${IC.flag}${tr("Zakończ")}</button></div>
<div class="nrb"><button type="button" data-a="voice"></button><button type="button" data-a="fol">${IC.pin}${tr("Śledź")}</button><button type="button" data-a="sos">${IC.sos}${tr("Pomoc")}</button></div>`;
  $("mapwrap").append(b);
  wkFold(b, () => nrDraw());
  if (W) {
    /* zimą sam mały panel: dziennik i przyciski po wysunięciu uchwytu */
    b.classList.add("nrw", "min");
    const g = b.querySelector(".wkg");
    g.setAttribute("aria-expanded", "false");
    g.setAttribute("aria-label", tr("Rozwiń panel"));
  }
  b.onclick = e => {
    const k = e.target.closest("[data-a]"),
      a = k && k.dataset.a;
    if (a === "dark") nrDark(true);
    else if (a === "sos") sosOpen();
    else if (a === "end") nrStop();
    else if (a === "fol") {
      NR.follow = true;
      nrFollow(true);
      nrDraw();
    } else if (a === "voice") {
      NR.voice = !NR.voice;
      try {
        localStorage.setItem("skibeen.nrv", NR.voice ? "1" : "0");
      } catch (x) {}
      if (NR.voice) nrSay(tr("Głos włączony")); // iPhone pozwala mówić dopiero po dotknięciu
      nrDraw();
    } else if (a === "pz") nrPause();
    else if (a === "undo") {
      NR.m.hits = NR.m.hits.filter(h => h.k !== k.dataset.k);
      NR.m.off.push(k.dataset.k);
      NR.ping = null;
      nrKeep();
      nrDraw();
    }
  };
  if (!$("nrpill")) {
    const p = document.createElement("button");
    p.type = "button";
    p.id = "nrpill";
    p.onclick = goMap;
    document.body.append(p);
  }
  if (ML && !ML.nrFol) {
    ML.nrFol = true;
    ML.on("dragstart", e => {
      if (!NR.on || !e.originalEvent) return;
      NR.follow = false;
      nrDraw();
    });
  }
  nrDraw();
}
function nrPause() {
  const m = NR.m;
  m.pz = !m.pz;
  if (m.mode === "w") {
    const t = Math.round((Date.now() - m.t0) / 1000);
    m.brk = m.brk || [];
    if (m.pz) m.brk.push([t, t]);
    else if (m.brk.length) m.brk[m.brk.length - 1][1] = t;
    nrPauseWatch();
  }
  if (m.pz) {
    if (NR.lock) NR.lock.release().catch(() => {});
    NR.lock = null;
  } else {
    NR.gap = 2; // przerwa z wyboru: bez zgadywania drogi
    nrWake();
  }
  meWatch();
  nrKeep();
  /* w przerwie przyciski są na wierzchu: „Jadę dalej” i „Zakończ dzień” */
  if (m.mode === "w" && $("nrp")) $("nrp").classList.toggle("min", !m.pz);
  nrDraw();
}
/* zapomniana przerwa zimą nie może gubić zjazdów: co minutę i po każdym powrocie do aplikacji jeden odczyt, ruch ponad 150 m ją kończy */
function nrPauseWatch() {
  clearInterval(nrPauseWatch.t);
  nrPauseWatch.t = 0;
  if (!NR.on || !NR.m.pz || NR.m.mode !== "w") return;
  nrPauseWatch.t = setInterval(nrPauseLook, 60000);
}
function nrPauseLook() {
  if (!NR.on || !NR.m.pz || NR.m.mode !== "w") return nrPauseWatch();
  const z = NR.P[NR.P.length - 1];
  if (!z || document.hidden || !navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => {
      if (!NR.on || !NR.m.pz || c.accuracy > NR_ACC || rnM(z, [c.longitude, c.latitude]) <= 150) return;
      nrPause();
      toast(tr("Ruszyłeś, więc kończę przerwę"));
    },
    () => {},
    { enableHighAccuracy: true, maximumAge: 15000, timeout: 25000 }
  );
}
addEventListener("visibilitychange", () => !document.hidden && nrPauseWatch.t && nrPauseLook());
const nrDraw = () => {
  if (NR.raf || !NR.on || document.hidden) return;
  NR.raf = requestAnimationFrame(() => {
    NR.raf = 0;
    if (NR.on) nrPaint();
  });
};
/* zegar i kilometry; w trybie do kieszeni rzadziej */
function nrTick() {
  if (!NR.on || document.hidden) return;
  if (NR.dark && Date.now() % 15000 > 1000) return;
  nrPaint();
}
function nrSet(box, sel, h) {
  const e = box.querySelector(sel);
  if (e && e._h !== h) e.innerHTML = e._h = h;
}
function nrPaint() {
  const b = $("nrp"),
    m = NR.m,
    W = m.mode === "w",
    P = NR.P,
    now = Date.now();
  if (!b) return;
  /* liczby z całego śladu: tylko gdy przybyło punktów */
  if (NR.statN !== P.length || NR.statId !== m.id) {
    NR.statN = P.length;
    NR.statId = m.id;
    NR.stat = P.length > 1 ? nrStat(P, W ? null : nrGpsEle(P), 12) : { m: 0, up: 0 };
  }
  const S = NR.ski,
    st = NR.stat,
    L = NR.look || {},
    sec = m.pz && !W ? NR.seen : (now - m.t0) / 1000,
    dot = c => `<i class="wkd" style="background:${c}"></i>`,
    weak = NR.bad || (P.length && !m.pz && now - (m.t0 + NR.seen * 1000) > 45e3);
  let ic = W ? IC.skis : IC.foot,
    t = tr(W ? "Jeździsz" : "Idziesz"),
    s = tr("Nagrywanie trwa"),
    last = "",
    warn = false;
  if (m.pz && W)
    ((ic = wkIc(WK_IC.stop)), (t = tr("Przerwa")), (s = m.brk && m.brk.length ? `${tr("od")} ${naHour(m.t0 + m.brk[m.brk.length - 1][0] * 1000)}` : ""));
  else if (m.pz) ((ic = wkIc(WK_IC.stop)), (t = tr("Wstrzymane")), (s = tr("Ślad się nie zapisuje")));
  else if (NR.no && !P.length)
    ((ic = IC.warn), (t = tr("Nie widzę Twojego położenia")), (s = tr("Włącz dostęp do położenia w ustawieniach przeglądarki")), (warn = true));
  else if (!P.length) ((ic = IC.pin), (t = tr("Szukam Cię…")), (s = tr("GPS potrzebuje chwili pod gołym niebem")));
  else if (W) {
    const n = S && S.now;
    const d = S && S.D[S.D.length - 1];
    if (n && n.lift) {
      /* na wyciągu jest czas przeczytać, jak poszedł ostatni zjazd */
      ic = IC.lift;
      t = esc(n.lift.n || tr("Wyciąg"));
      s = n.free ? tr("Nie ma go na mapie") : `${tr("Następny zjazd:")} ${S.D.length + 1}`;
      if (d)
        last = `<span>${tr("Zjazd")} ${S.D.length}</span><b>${nrKm(d.m)} km</b><b>${Math.round(d.vm)} km/h</b><b>${Math.floor((d.t1 - d.t0 - (d.stop || 0)) / 60)}:${nrPad(Math.round(d.t1 - d.t0 - (d.stop || 0)) % 60)}</b>`;
    } else if (n && n.run) {
      const num = n.run.n && psIsNum(n.run.n);
      if (num) ic = `<i class="nrno" style="background:${nrRunCol(n.run.c)}">${esc(n.run.n)}</i>`;
      t = esc(num ? psName(n.run) || psTitle(n.run) : psTitle(n.run));
      s = (num ? "" : dot(nrRunCol(n.run.c))) + `${tr("Zjazd")} ${S.D.length || 1}`;
    } else if (S && S.D.length) s = `${S.D.length} ${tr(plur(S.D.length, "zjazd", "zjazdy", "zjazdów"))}`;
  } else if (L.c != null) {
    t = tr(TN_NAME[L.c] === "inny" ? "Szlak" : TN_NAME[L.c] + " szlak");
    t = t[0].toUpperCase() + t.slice(1);
    ic = `<i class="nrc" style="background:${TN_COL[L.c] || TN_COL[5]}"></i>`;
    s = L.next ? `${tr("Dalej:")} ${esc(L.next.n)}, ${naDist(L.next.m)}` : tr("Nagrywanie trwa");
  } else if (L.off) s = tr("Poza znakowanym szlakiem");
  if (weak && !m.pz) ((s = `${tr("Słaby GPS, ostatnie miejsce z")} ${naHour(m.t0 + NR.seen * 1000)}`), (warn = true));
  b.classList.toggle("warn", warn);
  nrSet(b, ".wki", ic);
  nrSet(b, ".wkt", t);
  nrSet(b, ".wks", s);
  nrSet(b, "[data-w=t]", nrClock(sec));
  nrSet(b, "[data-w=d]", W ? nrKm(S ? S.m : 0) : `${nrKm(st.m)} <i>km</i>`);
  if (W) nrSet(b, ".nrlast", last);
  else nrSet(b, "[data-w=e]", P.length && P[P.length - 1][3] == null ? "–" : `${Math.round(st.up / 10) * 10} <i>m</i>`);
  if (W) {
    b.querySelector(".nrp2").hidden = !!m.pz;
    b.querySelector(".wkb [data-a=dark]").hidden = !!m.pz;
    b.querySelector(".wkb [data-a=pz]").hidden = !m.pz;
    b.querySelector(".wkb [data-a=end]").hidden = !m.pz;
    nrSet(b, ".wkb [data-a=pz]", wkIc(WK_IC.play) + tr("Jadę dalej"));
    nrSet(b, ".wkb [data-a=end]", IC.flag + tr("Zakończ dzień"));
  } else nrSet(b, ".wkb [data-a=pz]", m.pz ? wkIc(WK_IC.play) + tr("Wznów") : wkIc(WK_IC.stop) + tr("Wstrzymaj"));
  nrSet(b, "[data-a=voice]", IC.vol + tr(NR.voice ? "Głos włączony" : "Głos"));
  b.querySelector("[data-a=voice]").setAttribute("aria-pressed", String(!!NR.voice));
  b.querySelector("[data-a=voice]").hidden = !window.speechSynthesis;
  b.querySelector("[data-a=fol]").hidden = NR.follow || !ML;
  /* środek panelu: rozejście, świeżo zaliczony punkt albo lista */
  let x = "";
  if (W) {
    x = b.classList.contains("min") ? null : nrLog(S, m); // zwinięty dziennik nic nie kosztuje
  } else {
    if (L.signs && !m.pz)
      x = L.signs
        .map(
          g =>
            `<div class="nrs"><span class="nra">${wkArrow(g.w)}</span><span><b>${dot(TN_COL[g.c] || TN_COL[5])}${g.to.length ? esc(g.to[0].n) + ` <small>${tr("ok.")} ${nrMin(g.to[0].min)}</small>` : tr(TN_NAME[g.c] === "inny" ? "Szlak" : TN_NAME[g.c] + " szlak")}</b>${g.to[1] ? `<small>${esc(g.to[1].n)}, ${nrMin(g.to[1].min)}</small>` : ""}</span></div>`
        )
        .join("");
    if (NR.ping && now - NR.ping.at < 20000)
      x =
        `<div class="nrh">${IC.check}<b>${esc(nrName(NR.ping.k))}</b><button type="button" class="btn" data-a="undo" data-k="${esc(NR.ping.k)}">${tr("Cofnij")}</button></div>` +
        x;
    else if (!x && m.hits.length)
      x = `<div class="nrr">${m.hits
        .slice(-6)
        .map(h => `<span>${IC.check}${esc(nrName(h.k))}</span>`)
        .join("")}</div>`;
  }
  if (x !== null) nrSet(b, ".nrx", x);
  nrSet(document.body, "#nrpill", `<i></i>${nrClock(sec)} · ${nrKm(W ? (S ? S.m : 0) : st.m)} km`);
  if (NR.dark)
    return nrDarkPaint(
      W ? String(S ? S.D.length : 0) : nrClock(sec),
      W ? tr(plur(S ? S.D.length : 0, "zjazd", "zjazdy", "zjazdów")) : `${nrKm(st.m)} km`,
      weak
    );
  nrLine();
  nrFollow();
}
const nrMin = m => (m < 60 ? m + " min" : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);
/* ślad na głównej mapie; w 3D rzadziej, bo każda zmiana linii maluje teren od nowa */
function nrLine() {
  if (!ML || show._t !== "mapa" || !ML.isStyleLoaded() || NR.P.length < 2) return;
  const had = ML.getSource("nr"),
    now = Date.now();
  if (had && (NR.lineN === NR.P.length || now - NR.lineT < (ML.terrain ? 15000 : 4000))) return;
  NR.lineT = now;
  NR.lineN = NR.P.length;
  const data = { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: nrParts(nrThin(NR.P, 4)) } };
  if (had) return had.setData(data);
  const top = (ML.getStyle().layers.find(l => l.type === "symbol") || {}).id,
    w = k => ["interpolate", ["linear"], ["zoom"], 9, 2.2 * k, 13, 4 * k, 16, 6 * k];
  ML.addSource("nr", { type: "geojson", data });
  [
    ["nr-c", "#ffffff", w(1.8)],
    ["nr-l", "#1a73cf", w(1)]
  ].forEach(([id, c, width]) =>
    ML.addLayer({ id, type: "line", source: "nr", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c, "line-width": width } }, top)
  );
}
/* kawałki śladu między przerwami */
function nrParts(P) {
  const out = [[]];
  P.forEach(q => {
    if (nrIs(q)) out.push([]);
    out[out.length - 1].push([q[0], q[1]]);
  });
  return out.filter(L => L.length > 1);
}
function nrFollow(now) {
  if (!ML || !ME || !NR.follow || NR.dark || curId || show._t !== "mapa" || document.querySelector("#acctov.in") || ML.isMoving()) return;
  const b = $("nrp"),
    low = b ? b.offsetHeight : 0,
    H = ML.getContainer().clientHeight,
    q = ML.project([ME.x, ME.y]),
    c = { x: ML.getContainer().clientWidth / 2, y: (H - low) / 2 };
  if (!now && Math.hypot(q.x - c.x, q.y - c.y) < 60) return;
  ML.easeTo({
    center: [ME.x, ME.y],
    zoom: Math.max(ML.getZoom(), 13),
    padding: { top: 0, left: 0, right: 0, bottom: low },
    duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700
  });
}
/* ---------- do kieszeni: czarny ekran bez dotyku; wraca po przytrzymaniu 1,2 s ---------- */
function nrDark(on) {
  const o = $("nrdark");
  NR.dark = on;
  /* pod czarnym ekranem mapa nie musi się rysować */
  $("mapwrap").style.visibility = on ? "hidden" : "";
  if (!on) {
    if (o) o.remove();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    return;
  }
  if (o) return;
  const d = document.createElement("div");
  d.id = "nrdark";
  d.innerHTML = `<div class="nrdi"><b></b><span></span><small>${tr("Przytrzymaj, żeby wrócić")}</small><i></i></div>`;
  let peek = 0;
  document.body.append(d);
  let t = 0;
  const end = () => {
      clearTimeout(t);
      d.classList.remove("hold");
    },
    stop = e => {
      e.preventDefault();
      e.stopPropagation();
    };
  /* w kieszeni dotyka kilka miejsc naraz: liczy się tylko jeden palec */
  d.addEventListener("pointerdown", e => {
    stop(e);
    end();
    if (!e.isPrimary) return;
    d.classList.add("hold", "peek");
    clearTimeout(peek);
    peek = setTimeout(() => d.classList.remove("peek"), 3000);
    nrPaint();
    t = setTimeout(() => {
      nrDark(false);
      nrDraw();
    }, 1200);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(k => d.addEventListener(k, end));
  d.addEventListener("pointermove", e => (Math.abs(e.movementX) > 14 || Math.abs(e.movementY) > 14) && end());
  ["touchstart", "touchmove", "contextmenu", "click", "wheel"].forEach(k => d.addEventListener(k, stop, { passive: false }));
  if (document.documentElement.requestFullscreen && hiAndroid()) document.documentElement.requestFullscreen().catch(() => {});
  nrPaint();
}
function nrDarkPaint(big, txt, weak) {
  const d = $("nrdark");
  if (!d) return;
  d.querySelector("b").textContent = big;
  d.querySelector("span").textContent = weak ? tr("Słaby GPS") : txt;
}
