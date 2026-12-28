/* ===== „Jestem na trasie” (etap 2 z docs/nawigacja.md): moja pozycja na ułożonej trasie, następny zakręt, ile zostało, pytanie przy punktach.
   Ekran i mapa z „Przejdź trasę” (14m, tryb live). Włączone dla wszystkich. COFNIĘCIE: NAV_ON = false; na jednym urządzeniu ?nav=0 wyłącza, ?nav=1 włącza (skibeen.nav).
   Pozycja zostaje w telefonie. Zapamiętane jest tylko miejsce na trasie (skibeen.wt), do zakończenia albo na 14 h, żeby wrócić po odblokowaniu. */
const NAV_ON = true;
const naFlag = (() => {
  try {
    const q = new URLSearchParams(location.search).get("nav");
    if (q === "1" || q === "0") localStorage.setItem("skibeen.nav", q);
    const v = localStorage.getItem("skibeen.nav");
    return v === "1" || (NAV_ON && v !== "0");
  } catch (e) {
    return NAV_ON;
  }
})();
const NA = { on: false }; // trwające wyjście: patrz naBegin
const NA_OFF = 60, // m od linii: dalej = poza trasą
  NA_ACC = 50, // gorszy odczyt nie zmienia wskazówki
  NA_FAR = 1000;
const naLL = (ll, w) => [(ll[0] - w.V[0].ll[0]) * w.kx, (ll[1] - w.V[0].ll[1]) * 110540];
/* najbliższe miejsce linii w każdym jej kawałku po ok. 50 m: [{ m, bok }] */
function naFoots(w, P) {
  const C = [];
  for (let i = 1; i < w.V.length; i++) {
    const s = w.V[i - 1],
      e = w.V[i],
      dx = e.x - s.x,
      dy = e.y - s.y,
      f = Math.max(0, Math.min(1, ((P[0] - s.x) * dx + (P[1] - s.y) * dy) / (dx * dx + dy * dy || 1))),
      m = s.d + (e.d - s.d) * f,
      bok = Math.hypot(P[0] - s.x - dx * f, P[1] - s.y - dy * f),
      z = C[C.length - 1];
    if (z && Math.floor(z.m / 50) === Math.floor(m / 50)) bok < z.bok && (C[C.length - 1] = { m, bok });
    else C.push({ m, bok });
  }
  return C;
}
/* gdzie jestem na linii. H = możliwe miejsca [{m, bok, c, s, bad}]: na drodze tam i z powrotem albo na pętli kilka pasuje tak samo, więc
   prowadzimy je równolegle, a rozstrzyga kierunek marszu: s to miejsce uśrednione z ok. 1,5 min i kto się względem niego cofa, ten płaci (c).
   acc w metrach, dt w sekundach od poprzedniego dobrego odczytu. Pierwsze w wyniku = najlepsze */
function naAt(w, H, ll, acc, dt) {
  if (!w.kx) {
    w.kx = 111320 * Math.cos((w.V[0].ll[1] * Math.PI) / 180);
    w.V.forEach(v => ([v.x, v.y] = naLL(v.ll, w)));
  }
  const C = naFoots(w, naLL(ll, w)),
    /* lokalne minima: jedno na gap metrów, tylko prawie tak dobre jak najlepsze */
    peaks = (L, cost, room, gap) => {
      const lo = Math.min(...L.map(cost)),
        out = [];
      L.forEach(q => {
        if (cost(q) > lo + room) return;
        const z = out[out.length - 1];
        if (z && q.m - z.m < gap) cost(q) < cost(z) && (out[out.length - 1] = q);
        else out.push(q);
      });
      return out;
    },
    fresh = () =>
      peaks(C, q => q.bok, 25 + acc * 0.5, 150)
        .slice(0, 6)
        .map(q => ({ ...q, c: 0, s: q.m, bad: 0 })); // równe szanse: wygrywa bliższe początku
  if (!H || !H.length) return fresh();
  const N = [];
  H.forEach((h, j) => {
    const lo = h.m - 60 - acc - dt * 1.3,
      hi = h.m + 160 + acc + dt * 2.2,
      cost = q => q.bok + Math.max(0, h.m - q.m) * 0.3 + Math.max(0, q.m - h.m - 30 - dt * 1.5) * 0.1,
      L = C.filter(q => q.m >= lo && q.m <= hi);
    if (!L.length) L.push(C.reduce((a, q) => (Math.abs(q.m - h.m) < Math.abs(a.m - h.m) ? q : a)));
    const K = peaks(L, cost, 25 + acc * 0.5, 70), // gęsto: po zawróceniu droga powrotna leży tuż obok
      best = K.reduce((a, q) => (cost(q) < cost(a) ? q : a));
    K.forEach(q =>
      N.push({
        ...q,
        c: h.c * 0.8 + cost(q) + Math.max(0, h.s - q.m - 10 - acc * 0.4) * 0.5,
        s: h.s + (q.m - h.s) * (1 - Math.exp(-dt / 90)),
        bad: q.bok > NA_OFF + acc ? h.bad + 1 : 0,
        top: !j && q === best
      })
    );
  });
  /* sklejone miejsca to jedno; dotychczasowe zostaje pierwsze, dopóki inne nie jest wyraźnie lepsze */
  const out = [];
  N.sort((a, b) => a.c - b.c).forEach(q => {
    const z = out.find(o => Math.abs(o.m - q.m) < 60);
    if (z) z.top = z.top || q.top;
    else if (out.length < 6) out.push(q);
  });
  const i = out.findIndex(q => q.top);
  if (i > 0 && out[i].c < out[0].c + 6) out.unshift(...out.splice(i, 1));
  /* zgubione: trzy odczyty daleko od linii w okolicy, a gdzie indziej linia jest blisko */
  if (out[0].bad > 2) {
    const f = fresh();
    if (f[0].bok < out[0].bok - 60) return f;
  }
  return out;
}
/* początek; s = zapamiętane wyjście (powrót po zamknięciu aplikacji) */
function naBegin(w, t, s) {
  naEnd();
  Object.assign(NA, {
    on: true,
    w,
    t,
    H: s ? [{ m: s.m, bok: 0, c: 0, s: s.m, bad: 0 }] : null,
    m: s ? s.m : 0,
    m0: s ? s.m0 : null, // skąd ruszyłem (m)
    t0: s ? s.t0 : 0,
    last: s ? s.at : 0,
    seen: s ? s.at : 0,
    asked: new Set(s ? s.asked : []),
    near: {},
    ask: null, // { L: [klucze], past, done, undo }
    st: "wait", // wait | no (brak zgody) | far | bad | off | go | end
    ll: null,
    bok: 0,
    sim: null,
    draw: null
  });
  meWatch();
  if (!navigator.geolocation) return void (NA.st = "no");
  /* świeże położenie z mapy: stojąc w miejscu, telefon może długo nie podać nowego */
  if (ME && Date.now() - mePos.t < 300e3) naRead([ME.x, ME.y], mePos.a, mePos.t);
  /* pierwszy odczyt; tu też przeglądarka pyta o zgodę */
  navigator.geolocation.getCurrentPosition(
    p => {
      meWatch.ok = true;
      if (NA.on) mePos(p);
      meWatch();
    },
    e => {
      if (!NA.on || NA.sim) return;
      if (e.code !== 1) {
        /* pierwszy odczyt się spóźnił (zimny GPS): nasłuch i tak musi ruszyć, inaczej zostaje „Szukam Cię…” */
        meWatch.ok = true;
        return meWatch();
      }
      NA.st = "no";
      if (NA.draw) NA.draw();
    },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 }
  );
}
function naEnd(clean) {
  if (NA.sim) clearInterval(NA.sim.i);
  clearTimeout(NA.askT);
  NA.on = false;
  NA.draw = NA.sim = null;
  if (clean)
    try {
      localStorage.removeItem("skibeen.wt");
    } catch (e) {}
  meWatch();
}
/* każdy odczyt położenia (mePos w 16l albo próba) */
function naRead(ll, acc, at) {
  if (!NA.on) return;
  const w = NA.w;
  if (acc > NA_ACC) {
    if (NA.st !== "wait" && NA.st !== "far") NA.st = "bad";
    return NA.draw && NA.draw();
  }
  const dt = NA.last ? Math.min(6 * 3600, Math.max(0, (at - NA.last) / 1000)) : 0,
    H = naAt(w, NA.H, ll, acc, dt),
    q = H[0],
    was = NA.m;
  NA.last = NA.seen = at;
  NA.ll = ll;
  if (NA.m0 === null && q.bok > NA_FAR) {
    NA.st = "far";
    NA.bok = q.bok;
    return NA.draw && NA.draw();
  }
  NA.H = H;
  NA.bok = q.bok;
  NA.foot = w.at(q.m).ll;
  if (NA.m0 === null) {
    NA.m0 = q.m;
    NA.t0 = at;
  }
  if (q.bad > 1) NA.st = "off";
  else {
    NA.m = q.m;
    NA.st = q.m > w.len - 40 ? "end" : "go";
  }
  naMarks(ll, at, was);
  if (!NA.sim)
    try {
      localStorage.setItem("skibeen.wt", JSON.stringify({ id: w.r.id, p: w.p, name: NA.t.name, m: NA.m, m0: NA.m0, t0: NA.t0, at, asked: [...NA.asked] }));
    } catch (e) {}
  if (NA.draw) NA.draw();
}
/* punkty trasy: pytanie po 6 s przy punkcie albo gdy już go minąłem (np. telefon był w kieszeni); każdy punkt raz */
function naMarks(ll, at, was) {
  if (NR.on && NR.m.mode === "s" && !NA.sim) return; // trwa nagranie: punkty odhacza ono
  const L = [];
  NA.w.marks.forEach(q => {
    const x = rtFind(NA.w.r, q.k);
    if (!x || x.start || x.own || x.i == null || !x.ll || NA.asked.has(q.k) || L.some(z => z.k === q.k) || hkState(NA.w.r.id, x.i) === "v") return;
    const by = rnM(ll, x.ll) < NA_OFF || (NA.st !== "off" && Math.abs(NA.m - q.d) < 40);
    if (by) NA.near[q.k] = NA.near[q.k] || at;
    if (by ? at - NA.near[q.k] >= 6000 : NA.st !== "off" && q.d >= NA.m0 - NA_OFF && NA.m > q.d + 120 && q.d > was - 2000) L.push({ k: q.k, past: !by });
  });
  if (!L.length) return;
  L.forEach(q => NA.asked.add(q.k));
  const a = NA.ask && !NA.ask.done ? NA.ask.L : [];
  NA.ask = { L: [...a, ...L.map(q => q.k)], past: L.some(q => q.past) || (NA.ask && !NA.ask.done && NA.ask.past) };
  if (navigator.vibrate) navigator.vibrate(60);
}
/* odpowiedź na pytanie: „Byłem” zapisuje dzisiejszą datę (w próbie nic), przez 8 s można cofnąć */
function naAnswer(yes) {
  const a = NA.ask,
    id = NA.w.r.id;
  if (!a) return;
  if (!yes) NA.ask = null;
  else {
    a.done = true;
    if (!NA.sim) {
      const bk = sVisits[id] ? JSON.stringify(sVisits[id]) : null,
        v = (sVisits[id] = sVisits[id] || newEntry("v"));
      a.L.forEach(k => meTick(v, id, rtFind(NA.w.r, k).i));
      a.undo = () => {
        if (bk) sVisits[id] = JSON.parse(bk);
        else delete sVisits[id];
        scheduleSave();
        renderAll();
      };
      scheduleSave();
      renderAll();
    }
    clearTimeout(NA.askT);
    NA.askT = setTimeout(() => {
      if (NA.ask === a) NA.ask = null;
      if (NA.draw) NA.draw();
    }, 8000);
  }
  if (NA.draw) NA.draw();
}
const naDist = m => (m < 95 ? Math.max(10, Math.round(m / 10) * 10) + " m" : m < 975 ? Math.round(m / 50) * 50 + " m" : kmTxt(m / 1000)),
  naHour = t => new Date(t).toLocaleTimeString(LOC(), { hour: "2-digit", minute: "2-digit" });
/* co pokazać u góry panelu: { ic, t, s }; bear = obrót mapy (strzałka do trasy ma wskazywać ekran, nie północ) */
function naHint(bear) {
  const w = NA.w,
    m = NA.m,
    nm = k => esc(rtShort(rtFind(w.r, k))),
    next = w.marks.find(q => q.d > m + 30),
    to = next ? `, ${nm(next.k)} ${naDist(next.d - m)}` : "",
    line = c => `<i class="wkd" style="background:${TN_COL[c] || TN_COL[5]}"></i>${tr(TN_NAME[c] || TN_NAME[5])}`;
  if (NA.st === "wait") return { ic: IC.pin, t: tr("Szukam Cię…"), s: tr("GPS potrzebuje chwili pod gołym niebem") };
  if (NA.st === "no") return { ic: IC.warn, t: tr("Nie widzę Twojego położenia"), s: tr("Włącz dostęp do położenia w ustawieniach przeglądarki"), warn: 1 };
  if (NA.st === "far") return { ic: IC.plane, t: `${tr("Do trasy masz")} ${naDist(NA.bok)}`, s: tr("Wskazówki ruszą, gdy będziesz przy trasie") };
  if (NA.st === "off")
    return {
      ic: wkArrow(Math.max(-149, Math.min(149, wkDiff(bear, wkBear(NA.ll, NA.foot))))),
      t: `${tr("Do trasy masz")} ${naDist(NA.bok)}`,
      s: tr("Nie idź na przełaj, wróć szlakiem"),
      warn: 1
    };
  if (NA.st === "end") return { ic: IC.flag, t: tr("Jesteś na miejscu"), s: nm(w.marks[w.marks.length - 1].k) };
  const turn = w.T.find(q => q.d > m - 15),
    d = turn ? turn.d - m : Infinity;
  const h =
    d < 25
      ? { ic: wkArrow(turn.w), t: tr(wkSay(turn.w)), s: line(turn.c) + to }
      : d < 450
        ? { ic: wkArrow(turn.w), t: `${tr("Za")} ${naDist(d)} ${tr(wkSay(turn.w)).toLocaleLowerCase(LOC())}`, s: line(turn.c) + to }
        : { ic: wkArrow(0), t: tr("Prosto"), s: line(w.V[w.at(m).i].c) + to };
  /* łańcuchy: uprzedzenie 300 m wcześniej i na miejscu; bliski zakręt ma pierwszeństwo */
  const c = d < 60 ? null : w.hard.find(([a, b]) => m > a - 300 && m < b);
  if (c && NA.st !== "bad")
    return {
      ic: IC.warn,
      t: m < c[0] - 15 ? `${tr("Za")} ${naDist(c[0] - m)} ${tr("Łańcuchy").toLocaleLowerCase(LOC())}` : tr("Łańcuchy"),
      s: tr("Tu trzeba uważać") + to,
      warn: 1
    };
  if (NA.st === "bad") return { ...h, s: `${tr("Słaby GPS, miejsce z")} ${naHour(NA.seen)}`, warn: 1 };
  return h;
}
/* ile zostało: czas (po 30 min marszu poprawiony o moje tempo), km i podejście */
function naLeft() {
  const w = NA.w,
    a = w.at2(NA.m),
    b = w.at2(w.len),
    went = NA.m0 === null ? 0 : a.min - w.at2(NA.m0).min,
    real = (NA.last - NA.t0) / 60000,
    f = !NA.sim && real > 30 && went > 20 ? Math.max(0.6, Math.min(2, real / went)) : 1,
    min = Math.max(0, Math.round(((b.min - a.min) * f) / 5) * 5);
  return { min, m: Math.max(0, w.len - NA.m), up: Math.max(0, Math.round((b.up - a.up) / 10) * 10) };
}
/* próba w domu: marsz po trasie 60 razy szybciej, z błędem GPS, słabym sygnałem, zejściem z trasy i telefonem w kieszeni. Niczego nie zapisuje */
function naSim() {
  const w = NA.w,
    t = NA.t,
    d0 = NA.draw;
  naBegin(w, t);
  NA.draw = d0;
  try {
    localStorage.removeItem("skibeen.wt");
  } catch (e) {}
  const S = (NA.sim = { m: 0, at: Date.now(), say: "", n: 0 }),
    g = s => (Math.random() + Math.random() + Math.random() - 1.5) * s * 1.6,
    mid = w.marks.slice(1, -1)[0],
    skip = mid ? Math.max(0, mid.d - 500) : w.len * 0.5,
    bad = w.len * 0.12,
    off = w.len * 0.24;
  S.i = setInterval(() => {
    if (document.hidden || !NA.on) return;
    let sec = 40,
      acc = 8 + Math.random() * 10,
      side = 0;
    S.say = "";
    if (S.m > bad && S.m < bad + 300) {
      acc = 90;
      S.say = "Próba: słaby sygnał GPS";
    } else if (S.m > off && S.m < off + 420) {
      side = 190;
      S.say = "Próba: zejście z trasy";
    } else if (!S.did && S.m > skip) {
      S.did = 1;
      S.gap = 6;
      S.m = Math.min(w.len - 200, S.m + 900);
      sec = 780;
    }
    if (S.gap && S.gap--) S.say = "Próba: telefon był 13 min w kieszeni";
    S.at += sec * 1000;
    S.m = Math.min(w.len, S.m + (sec === 40 ? 48 : 0));
    const a = w.at(S.m).ll,
      b = (wkBear(w.at(Math.max(0, S.m - 40)).ll, w.at(Math.min(w.len, S.m + 40)).ll) * Math.PI) / 180,
      kx = 111320 * Math.cos((a[1] * Math.PI) / 180);
    naRead([a[0] + (Math.cos(b) * side + g(8)) / kx, a[1] + (-Math.sin(b) * side + g(8)) / 110540], acc, S.at);
    if (S.m >= w.len && ++S.n > 3) clearInterval(S.i);
  }, 700);
}
/* po starcie aplikacji: niedokończone wyjście z dzisiaj otwiera się samo w tym samym miejscu trasy */
function naResume() {
  if (!naFlag || RO) return;
  try {
    const s = JSON.parse(localStorage.getItem("skibeen.wt") || "null");
    if (!s) return;
    if (Date.now() - s.at > 14 * 3600e3 || !byIdS[s.id] || !s.p.every(k => rtFind(byIdS[s.id], k))) return naEnd(true);
    rtView(byIdS[s.id], "", { draft: { p: s.p, name: s.name }, map: true, walk: { resume: s } });
    return true;
  } catch (e) {}
}
