/* ===== „Przejdź trasę”: wędrowiec idzie po gotowej trasie, linia rośnie dopiero za nim, lecą czas, kilometry i wskazówki „w lewo / w prawo”.
   Wszystkie szlaki w okolicy są cienkie, a droga za wędrowcem gruba. Działa w oknie 3D (domyślnie) i na płaskiej mapie, „2D/3D” przełącza w trakcie.
   Tylko poglądowo, na prawdziwych danych szlaków i terenu (te same liczby co w szacunku). Wejście: wkBtn w rtView ===== */
/* linia trasy jako kolejne punkty z kolorem szlaku i liczbą dróg w węźle: [{ll, c, n}] */
function wkPath(l, from) {
  const out = [];
  let at = from;
  l.legs.forEach(leg => {
    if (!leg.length) return;
    const z = leg[leg.length - 1].geometry.coordinates,
      back = rnM(leg[0].geometry.coordinates[0], at) > rnM(z[z.length - 1], at),
      F = back ? leg.slice().reverse() : leg;
    F.forEach(f => {
      const L = back ? f.geometry.coordinates.slice().reverse() : f.geometry.coordinates;
      L.forEach((c, i) => {
        const q = out[out.length - 1];
        if (q && rnM(q.ll, c) < 0.5) {
          if (!i) q.c = f.properties.c; // styk odcinków: dalej już w nowym kolorze
          return;
        }
        out.push({ ll: c, c: f.properties.c });
      });
    });
    at = out[out.length - 1].ll;
  });
  return out;
}
/* kierunek w stopniach (0 = północ) i różnica kierunków −180…180 (ujemna = w lewo) */
const wkBear = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180), b[1] - a[1]) * 180) / Math.PI,
  wkDiff = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
/* cały scenariusz: punkty z odległością, czasem marszu i czasem filmu, zakręty na rozwidleniach, punkty trasy */
async function wkPlan(r, p) {
  const l = await rtLine(r, p),
    key = r.id + "|" + p.join(";");
  if (!l || !l.path) return null;
  if (!RTE.prof.has(key)) await rtCount(r, p);
  const o = RTE.prof.get(key);
  if (!o) return null;
  const V = wkPath(l, rtFind(r, p[0]).ll),
    N = V.length;
  if (N < 2) return null;
  const mx = c => c[0] / 360,
    my = c => -Math.log(Math.tan(Math.PI / 4 + (c[1] * Math.PI) / 360)) / (2 * Math.PI);
  let d = 0,
    u = 0;
  V.forEach((v, i) => {
    if (i) {
      d += rnM(V[i - 1].ll, v.ll);
      u += Math.hypot(mx(v.ll) - mx(V[i - 1].ll), my(v.ll) - my(V[i - 1].ll));
    }
    v.d = d;
    v.u = u; // odległość na mapie: tak liczy ją „line-progress”
  });
  const len = d;
  V.forEach(v => (v.u /= u));
  const at = m => {
    /* miejsce na linii w odległości m: [punkt, numer odcinka, ułamek line-progress] */
    let a = 0,
      b = N - 1;
    while (b - a > 1) {
      const c = (a + b) >> 1;
      if (V[c].d <= m) a = c;
      else b = c;
    }
    const f = Math.max(0, Math.min(1, (m - V[a].d) / (V[b].d - V[a].d || 1)));
    return { ll: [V[a].ll[0] + (V[b].ll[0] - V[a].ll[0]) * f, V[a].ll[1] + (V[b].ll[1] - V[a].ll[1]) * f], i: a, u: V[a].u + (V[b].u - V[a].u) * f };
  };
  /* wysokość i czas: jak w szacunku, na końcu dokładnie ta sama liczba */
  const P = o.prof,
    k = len / P[P.length - 1][0],
    up = [0];
  let e0 = P[0][1];
  for (let i = 1; i < P.length; i++) {
    let q = up[i - 1];
    if (Math.abs(P[i][1] - e0) > 8) {
      if (P[i][1] > e0) q += P[i][1] - e0;
      e0 = P[i][1];
    }
    up.push(q);
  }
  const raw = (m, i) => m / 4500 + up[i] / 600,
    all = raw(P[P.length - 1][0], P.length - 1),
    tot = Math.max(15, Math.round(all * 4) * 15), // minuty, do kwadransa: rtTime
    at2 = m => {
      let a = 0,
        b = P.length - 1;
      while (b - a > 1) {
        const c = (a + b) >> 1;
        if (P[c][0] * k <= m) a = c;
        else b = c;
      }
      const f = Math.max(0, Math.min(1, (m / k - P[a][0]) / (P[b][0] - P[a][0] || 1)));
      return { e: P[a][1] + (P[b][1] - P[a][1]) * f, min: ((raw(P[a][0], a) * (1 - f) + raw(P[b][0], b) * f) / all) * tot };
    };
  const marks = o.marks.map(q => ({ d: P[q.i][0] * k, k: q.k, n: q.n }));
  /* zakręty: tylko tam, gdzie szlaki się rozchodzą; kierunek z ok. 45 m przed i za rozwidleniem, bo sama kreska drga */
  const g = await RN.g.get(l.id),
    ix = new Map();
  g.P.forEach((c, i) => ix.set(c.join(), i));
  let T = [];
  for (let i = 1; i < N - 1; i++) {
    const n = ix.get(V[i].ll.join()),
      deg = n == null ? 0 : g.A[n].length,
      col = V[i].c !== V[i - 1].c,
      a = wkBear(at(Math.max(0, V[i].d - 45)).ll, V[i].ll),
      b = wkBear(V[i].ll, at(Math.min(len, V[i].d + 45)).ll),
      w = wkDiff(a, b);
    if (Math.abs(w) > 150 || (deg > 2 && Math.abs(w) > 32) || (deg > 2 && col)) T.push({ d: V[i].d, w, c: V[i].c });
  }
  /* rozwidlenia obok siebie to jedna wskazówka: zostaje największy skręt */
  T = T.reduce((L, q) => {
    const z = L[L.length - 1];
    if (z && q.d - z.d < 90) Math.abs(q.w) > Math.abs(z.w) ? (L[L.length - 1] = q) : (z.c = q.c);
    else L.push(q);
    return L;
  }, []).filter(q => q.d > 60 && q.d < len - 60);
  /* film: ok. 12–40 s, przy zakręcie i punkcie trasy wędrowiec zwalnia */
  const base = Math.min(26, Math.max(9, 5 + (len / 1000) * 1.3)),
    slow = [...T.map(q => q.d), ...marks.slice(1, -1).map(q => q.d)],
    add = Math.min(0.9, 16 / (slow.length || 1)),
    R0 = Math.min(150, len / 12),
    M = 600,
    F = [0];
  for (let j = 1; j <= M; j++) {
    const m = ((j - 0.5) / M) * len;
    let s = base / M;
    slow.forEach(q => {
      const x = Math.abs(m - q) / R0;
      if (x < 1) s += (add * (1 - x) * (len / M)) / R0;
    });
    F.push(F[j - 1] + s);
  }
  const sec = F[M],
    toM = t => {
      let a = 0,
        b = M;
      while (b - a > 1) {
        const c = (a + b) >> 1;
        if (F[c] <= t) a = c;
        else b = c;
      }
      return ((a + Math.max(0, Math.min(1, (t - F[a]) / (F[b] - F[a])))) / M) * len;
    },
    toT = m => {
      const j = Math.max(0, Math.min(M, (m / len) * M)),
        a = Math.min(M - 1, Math.floor(j));
      return F[a] + (F[a + 1] - F[a]) * (j - a);
    };
  T.forEach(q => (q.t = toT(q.d)));
  marks.forEach(q => (q.t = toT(q.d)));
  const net = { type: "FeatureCollection", features: (await Promise.all(l.id.split(",").map(tnCell))).flat() };
  return { r, p, key, net, V, len, at, at2, marks, T, sec, toM, toT, tot };
}
/* 3D na start tylko tam, gdzie telefon i sieć to udźwigną */
const wk3ok = () => {
  const n = navigator.connection || {};
  return !!(
    window.WebGL2RenderingContext &&
    !n.saveData &&
    !/2g/.test(n.effectiveType || "") &&
    !(navigator.deviceMemory < 4) &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  );
};
/* przycisk w widoku trasy: pokazuje się, gdy trasa ma pełną linię i dane terenu. again(st) = ten widok jeszcze raz; walk = od razu ruszaj (powrót z 3D na płasko) */
function wkBtn(r, t, again, walk) {
  const b = $("rtwalk");
  if (!b) return;
  wkPlan(r, t.p)
    .then(async w => {
      if (!w || !b.isConnected) return;
      const solid = window.WebGL2RenderingContext && (st => route3d(r, t, () => again(), { ...st, flat: x => again(x) })),
        flat = st => {
          const box = $("rtmap");
          if (box && box.rtMl)
            wkOpen(w, {
              map: box.rtMl,
              card: document.querySelector("#acctov .rtv"),
              box,
              pins: (box.rtPins || []).map(m => ({ k: m.x.k, el: m.el })),
              st,
              solid
            });
        };
      b.hidden = false;
      b.onclick = () => (solid && wk3ok() ? solid({}) : flat({}));
      for (let i = 0; walk && i < 60 && b.isConnected; i++) {
        const m = ($("rtmap") || {}).rtMl;
        if (m && m.isStyleLoaded()) return flat(walk);
        await new Promise(k => setTimeout(k, 150));
      }
    })
    .catch(() => {});
}
/* okno 3D trasy: przycisk obok licznika punktów albo (st) od razu film; api = { still, pins, kb } z m3Open */
function wk3(r, t, map, ok, api, st, back) {
  wkPlan(r, t.p)
    .then(w => {
      if (!w || !ok()) return;
      const card = api.kb.closest(".m3c"),
        go = st => {
          api.still();
          wkOpen(w, {
            map,
            card,
            m3: true,
            ok,
            pins: api.pins.map((m, i) => ({ k: t.p[api.ix[i]], el: m.getElement() })),
            st,
            flat: st && st.flat,
            back: st && st.flat ? back : null
          });
        };
      if (st) return go(st);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn pri wk3b";
      b.innerHTML = IC.foot + tr("Przejdź trasę");
      b.onclick = () => go();
      api.kb.querySelector(".m3kt").append(b);
    })
    .catch(() => {});
}
const WK_MAN =
    '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="17" cy="6.500" r="3"/><path class="p" d="M13.500 11.500 10 12.500v6l3 .8"/><path d="M16 11.500 14.500 19"/><path class="a" d="m16 13 4 3 3-.5"/><path class="k" d="M23 13.500 24.500 27"/><g class="n1"><path d="m14.500 19 3.500 3.500V28"/></g><g class="n2"><path d="M14.500 19 13 23.500 9.500 27"/></g></svg>',
  WK_IC = { play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', stop: '<path d="M9 5.500v13M15 5.500v13"/>' },
  wkIc = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
/* strzałka skrętu: ta sama kreska obrócona o kąt zakrętu */
const wkArrow = w => {
  if (Math.abs(w) > 150) return wkIc('<path d="M17 21V9.500a4.750 4.750 0 0 0-9.500 0V16M3.500 12.500l4 4 4-4"/>');
  const a = (Math.max(-150, Math.min(150, w)) * Math.PI) / 180,
    x = 12 + Math.sin(a) * 8,
    y = 12 - Math.cos(a) * 8,
    h = s => `${(x - Math.sin(a + s) * 5).toFixed(1)} ${(y + Math.cos(a + s) * 5).toFixed(1)}`;
  return wkIc(`<path d="M12 21V12L${x.toFixed(1)} ${y.toFixed(1)}M${h(0.65)}L${x.toFixed(1)} ${y.toFixed(1)}L${h(-0.65)}"/>`);
};
const wkSay = w => {
  const a = Math.abs(w),
    l = w < 0;
  return a > 150
    ? "Zawróć"
    : a < 25
      ? "Prosto"
      : a < 50
        ? l
          ? "Lekko w lewo"
          : "Lekko w prawo"
        : a > 115
          ? l
            ? "Ostro w lewo"
            : "Ostro w prawo"
          : l
            ? "W lewo"
            : "W prawo";
};
/* film. o: { map, card, pins: [{k, el}], box (płaska mapa), m3 (okno 3D), ok, st: {t, sp, stop} skąd zacząć, flat(st) / solid(st) = to samo na drugiej mapie, back = dokąd po ✕ } */
function wkOpen(w, o) {
  const { map, card, pins, m3 } = o,
    st0 = o.st || {},
    box = o.box || {},
    ok = o.ok || (() => card.isConnected);
  if (!map || !card || card.querySelector(".wkp")) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
    pane = document.createElement("div"),
    prof = RTE.prof.get(w.key),
    hh = m => (m < 60 ? `${m} <i>min</i>` : m % 60 === 0 && m === w.tot ? `${m / 60} <i>h</i>` : `${Math.floor(m / 60)} <i>h</i> ${m % 60} <i>min</i>`),
    name = k => rtShort(rtFind(w.r, k));
  pane.className = "wkp";
  pane.innerHTML = `<div class="wkh"><span class="wki"></span><div><b class="wkt"></b><small class="wks"></small></div><button type="button" class="wkx" aria-label="${tr("Zakończ")}">${IC.x || "✕"}</button></div>
<div class="wkn"><span><b data-w="t"></b><small>${tr("czas")}</small></span><span><b data-w="d"></b><small>${tr("długość")}</small></span><span><b data-w="e"></b><small>${tr("wysokość")}</small></span></div>
<div class="wkpr" role="slider" tabindex="0" aria-label="${tr("Miejsce na trasie")}" aria-valuemin="0" aria-valuemax="100"></div>
<div class="wkb"><button type="button" class="btn" data-a="x"></button><button type="button" class="btn pri" data-a="p"></button><button type="button" class="btn" data-a="c" hidden>${IC.pin}${tr("Śledź")}</button>${(m3 ? o.flat : o.solid) ? `<button type="button" class="btn" data-a="m" aria-label="${tr(m3 ? "Widok z góry" : "Widok 3D")}">${m3 ? "2D" : "3D"}</button>` : ""}</div>
<small class="wkw">${tr("Poglądowo. W terenie prowadzą znaki na szlaku i mapa.")}</small>`;
  /* profil: blady cały i mocny do miejsca, w którym jest wędrowiec */
  const P = prof.prof,
    E = P.map(q => q[1]),
    lo = Math.min(...E),
    span = Math.max(100, Math.max(...E) - lo),
    pl = P[P.length - 1][0],
    st = Math.max(1, Math.ceil(P.length / 220)),
    line = P.filter((q, i) => !(i % st) || i === P.length - 1)
      .map(q => ((q[0] / pl) * 100).toFixed(2) + " " + (92 - ((q[1] - lo) / span) * 80).toFixed(2))
      .join("L"),
    svg = c =>
      `<svg class="${c}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="M0 100L${line}L100 100Z"/><path class="l" d="M${line}"/></svg>`,
    bar = pane.querySelector(".wkpr"),
    set = (k, h) => {
      const e = typeof k === "string" ? pane.querySelector(k) : k;
      if (e._h !== h) e.innerHTML = e._h = h;
    };
  bar.innerHTML = svg("all") + svg("don") + "<i></i>";
  card.classList.add("walk");
  card.append(pane);
  box.wk = true; // rtMap: bez układania nazw w każdej klatce
  /* linia: jedna kreska z kolorami szlaków, widoczna tylko do wędrowca (gradient, bez przeładowania danych) */
  const cols = [];
  w.V.forEach((v, i) => (!i || v.c !== w.V[i - 1].c) && cols.push([v.u, TN_COL[v.c] || TN_COL[5]]));
  const grad = (u, white) => {
    const L = ["step", ["line-progress"], white ? "#ffffff" : cols[0][1]];
    if (!white)
      cols.slice(1).forEach(([q, c]) => {
        if (q < u - 1e-6 && q > (L.length > 3 ? L[L.length - 2] : 0)) L.push(q, c);
      });
    if (u < 1) L.push(Math.max(u, 1e-6), "rgba(0,0,0,0)");
    else if (L.length < 5) L.push(1, L[2]); // „step” musi mieć choć jeden próg
    return L;
  };
  /* zwykłe szlaki i narysowana z góry trasa ustępują: w tle zostaje sama cienka sieć */
  const hide = ["rl-o", "rl-c", "rl-l", "tc", "tr"].filter(id => map.getLayer(id)),
    under = m3 ? pmTop(map) : undefined;
  hide.forEach(id => map.setLayoutProperty(id, "visibility", "none"));
  map.addSource("wkn", { type: "geojson", tolerance: 0.6, data: w.net });
  map.addLayer(
    {
      id: "wk-n",
      type: "line",
      source: "wkn",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": TN_LCOL, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.8, 13, m3 ? 1.6 : 1.3, 16, 2.2], "line-opacity": 0.8 }
    },
    under
  );
  map.addSource("wk", {
    type: "geojson",
    lineMetrics: true,
    tolerance: 0,
    data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: w.V.map(v => v.ll) } }
  });
  const wd = k => ["interpolate", ["linear"], ["zoom"], 9, 5 * k, 13, 7 * k, 16, 10 * k];
  [
    ["wk-c", wd(1.7), 1],
    ["wk-l", wd(1), 0]
  ].forEach(([id, lw, white]) =>
    map.addLayer(
      { id, type: "line", source: "wk", layout: { "line-cap": "butt", "line-join": "round" }, paint: { "line-width": lw, "line-gradient": grad(1e-6, white) } },
      under
    )
  );
  /* w 3D każda zmiana linii maluje od nowa tekstury całego terenu. Dlatego teren dostaje ją co ok. 1,6 s, a świeży kawałek za wędrowcem
     rysuje lekkie SVG nad mapą; potem kawałek znika, bo jest już na terenie */
  let tail = null,
    from = 0, // skąd rysuje SVG (m)
    done = 0, // dokąd linia jest na terenie (m)
    keep = 0,
    tc = 0;
  if (m3) {
    tail = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    tail.setAttribute("class", "wktail");
    map.getCanvas().after(tail);
  }
  const px = k => {
      const z = map.getZoom(),
        f = (a, b, x) => a + (b - a) * Math.max(0, Math.min(1, x));
      return (z < 13 ? f(5, 7, (z - 9) / 4) : f(7, 10, (z - 13) / 3)) * k;
    },
    drawTail = m => {
      if (keep && !--keep) from = done;
      const run = [];
      let d = "",
        c = null;
      const add = (ll, col) => {
        const q = map.project(ll),
          xy = q.x.toFixed(1) + " " + q.y.toFixed(1);
        if (col !== c) {
          if (d) run.push([d + "L" + xy, c]);
          d = "M" + xy;
          c = col;
        } else d += "L" + xy;
      };
      const a = w.at(from),
        z = w.at(m);
      add(a.ll, w.V[a.i].c);
      for (let i = a.i + 1; i <= z.i; i++) add(w.V[i].ll, w.V[i].c);
      add(z.ll, c);
      run.push([d, c]);
      tail.innerHTML =
        run.map(q => `<path d="${q[0]}" stroke="#fff" style="stroke-linecap:butt" stroke-width="${px(1.7).toFixed(1)}"/>`).join("") +
        run.map(q => `<path d="${q[0]}" stroke="${TN_COL[q[1]] || TN_COL[5]}" stroke-width="${px(1).toFixed(1)}"/>`).join("");
    };
  const man = document.createElement("div");
  man.className = "wkm";
  man.innerHTML = `<span>${WK_MAN}</span>`;
  const mk = new maplibregl.Marker({ element: man, ...(m3 ? { opacityWhenCovered: "1" } : {}) });
  if (m3) mk._updateOpacity = () => {}; // jak m3Calm, ale bez miejsca w kolizjach nazw (zmieniałoby się co klatkę)
  mk.setLngLat(w.V[0].ll).addTo(map);
  if (m3) m3Fly.n = (m3Fly.n || 0) + 1; // trwający lot okna 3D ustępuje
  const cam0 = {
      center: map.getCenter(),
      zoom: map.getZoom(),
      padding: map.getPadding(),
      ...(m3 ? { bearing: map.getBearing(), pitch: map.getPitch() } : { bearing: 0, pitch: 0 })
    },
    head = m => wkBear(w.at(Math.max(0, m - 60)).ll, w.at(Math.min(w.len, m + 220)).ll);
  let t = Math.min(w.sec - 0.01, st0.t || 0),
    run = true,
    sp = st0.sp || 1,
    last = 0,
    raf = 0,
    n = 0,
    follow = !calm,
    ended = false,
    flip = 1,
    B = head(w.toM(t)),
    Z = 0,
    p0 = map.getPitch(),
    b0 = map.getBearing(),
    tilt = m3 ? 60 : 45, // w 3D maleje, gdy góra zasłania wędrowca
    el = null, // wygładzona wysokość środka kamery (3D)
    seen = 0,
    z0 = cam0.zoom, // skąd zaczyna się przybliżanie
    hold = null; // palec na mapie: kamera czeka
  const zoom = m3 ? 13.7 : 14.1,
    pad = () => ({ top: 40, bottom: pane.offsetHeight + 10, left: 0, right: 0 });
  const paint = force => {
    const m = w.toM(t),
      q = w.at(m),
      z = w.at2(m);
    mk.setLngLat(q.ll);
    /* kreska co drugą klatkę: jej koniec i tak jest pod wędrowcem */
    const now = performance.now();
    if (force || (m3 ? now - tc > (map.m3slow ? 3000 : 1600) : !(n++ % 2))) {
      const u = t >= w.sec ? 1 : q.u;
      map.setPaintProperty("wk-c", "line-gradient", grad(u, 1));
      map.setPaintProperty("wk-l", "line-gradient", grad(u, 0));
      tc = now;
      if (force) from = Math.max(0, m - 1);
      else keep = 4; // stary kawałek zostaje, aż teren pokaże nową linię
      done = m;
    }
    const pc = (m / w.len) * 100;
    bar.style.setProperty("--p", pc.toFixed(2) + "%");
    bar.setAttribute("aria-valuenow", Math.round(pc));
    set('[data-w="t"]', hh(t >= w.sec ? w.tot : Math.floor(z.min)));
    set('[data-w="d"]', `${(m / 1000).toFixed(1).replace(".", LANG === "en" ? "." : ",")} <i>km</i>`);
    set('[data-w="e"]', `${Math.round(z.e / 5) * 5} <i>m</i>`);
    /* numery punktów pojawiają się dopiero, gdy wędrowiec do nich dojdzie */
    pins.forEach(({ k, el }) => {
      const c = w.marks.find(c => c.k === k);
      if (c) el.classList.toggle("wait", c.d > m + 5 && t < w.sec);
    });
    /* wskazówka: punkt trasy, najbliższy zakręt albo „prosto” */
    const next = w.marks.find(c => c.d > m + 5),
      here = w.marks.find(c => t >= c.t - 0.15 && t < c.t + 1.1),
      turn = w.T.find(c => t >= c.t - 1.5 && t < c.t + 0.7),
      col = `${tr((TN_NAME[turn ? turn.c : w.V[q.i].c] || TN_NAME[5]) + " szlak")}`,
      dot = `<i class="wkd" style="background:${TN_COL[turn ? turn.c : w.V[q.i].c] || TN_COL[5]}"></i>`,
      to = next ? `, ${tr("do:")} ${esc(name(next.k))}` : "";
    if (t >= w.sec) {
      set(".wki", IC.flag);
      set(".wkt", tr("Jesteś na miejscu"));
      set(".wks", esc(name(w.marks[w.marks.length - 1].k)));
    } else if (turn && !(here && here.d > 0 && Math.abs(here.t - t) < Math.abs(turn.t - t))) {
      set(".wki", wkArrow(turn.w));
      set(".wkt", tr(wkSay(turn.w)));
      set(".wks", dot + col + to);
    } else if (here) {
      set(".wki", here.d > 0 ? IC.check : wkArrow(0));
      set(".wkt", here.d > 0 ? esc(name(here.k)) : tr("Ruszasz"));
      set(".wks", here.d > 0 ? tr("Punkt na trasie") + to : `${tr("start")}: ${esc(name(here.k))}`);
    } else {
      set(".wki", wkArrow(0));
      set(".wkt", tr("Prosto"));
      set(".wks", dot + col + to);
    }
    return { m, q };
  };
  /* kamera rusza stąd, gdzie teraz stoi mapa */
  const from0 = () => {
      Z = 0;
      z0 = map.getZoom();
      p0 = map.getPitch();
      b0 = map.getBearing();
      el = null;
      if (m3) m3Fly.n = (m3Fly.n || 0) + 1;
    },
    speed = () => (pane.querySelector("[data-a=x]").textContent = String(sp).replace(".", LANG === "en" ? "." : ",") + "×");
  const btn = () => {
    set('[data-a="p"]', ended ? IC.ref + tr("Jeszcze raz") : wkIc(run ? WK_IC.stop : WK_IC.play) + tr(run ? "Pauza" : "Dalej"));
    man.classList.toggle("go", run && !ended && !calm);
    pane.querySelector('[data-a="c"]').hidden = follow || ended || calm;
  };
  let pt = tilt;
  /* 3D: czy między kamerą a wędrowcem stoi góra; wtedy patrzymy bardziej z góry, a gdy jest luz, wracamy do niskiego widoku */
  const look = (q, e) => {
    const T = map.transform;
    if (e == null || !T.getCameraLngLat) return;
    const c = T.getCameraLngLat(),
      h = T.getCameraAltitude();
    let free = Infinity;
    for (let i = 1; i < 9; i++) {
      const f = i / 14,
        g = map.queryTerrainElevation([q.ll[0] + (c.lng - q.ll[0]) * f, q.ll[1] + (c.lat - q.ll[1]) * f]);
      if (g != null) free = Math.min(free, (e + 25 + (h - e) * f - g) / f);
    }
    tilt = free < 0 ? Math.max(22, tilt - 7) : free > 900 ? Math.min(60, tilt + 2) : tilt;
  };
  /* kamera idzie za wędrowcem i miękko obraca się w kierunku marszu, więc „w lewo” jest po lewej stronie ekranu */
  const cam = (m, q, dt, now) => {
    const k = now ? 1 : 1 - Math.exp(-dt * (m3 ? 1.2 : 1.7)),
      e = m3 ? map.queryTerrainElevation(q.ll) : null;
    B += wkDiff(B, head(m)) * k;
    Z += (1 - Z) * (now ? 1 : 1 - Math.exp(-dt * 1.6));
    if (e != null) el = el === null || now ? e : el + (e - el) * (1 - Math.exp(-dt * 3));
    if (m3 && !(seen++ % 12)) look(q, e);
    const c0 = map.getCenter(),
      kc = now ? 1 : 1 - Math.exp(-dt * (2.5 + 9 * Z));
    if (m3) {
      map.m3end = performance.now() + 400; // cięższe dokładanie danych czeka (m3Still)
      map.setCenterClampedToGround(false);
    }
    map.jumpTo({
      center: [c0.lng + (q.ll[0] - c0.lng) * kc, c0.lat + (q.ll[1] - c0.lat) * kc],
      zoom: z0 + (Math.max(zoom, z0) - z0) * Z,
      bearing: b0 + wkDiff(b0, B) * Z,
      pitch: p0 + (pt - p0) * Z,
      ...(m3 && el != null ? { elevation: map.getCenterElevation() + (el - map.getCenterElevation()) * kc } : {}),
      padding: pad()
    });
    pt += (tilt - pt) * (now ? 1 : 1 - Math.exp(-dt * 1.5));
    const h = Math.sin(((wkBear(q.ll, w.at(Math.min(w.len, m + 60)).ll) - map.getBearing()) * Math.PI) / 180);
    if (Math.abs(h) > 0.3 && Math.sign(h) !== flip) man.style.setProperty("--f", (flip = Math.sign(h)));
  };
  const finish = () => {
    ended = true;
    run = false;
    pins.forEach(({ el }) => el.classList.remove("wait"));
    btn();
    if (!follow) return;
    /* cała trasa nad panelem */
    if (m3) return all3(1600);
    const b = new maplibregl.LngLatBounds();
    w.V.forEach(v => b.extend(v.ll));
    map.fitBounds(b, { padding: { top: 24, bottom: 24, left: 40, right: 40 }, bearing: 0, pitch: 0, maxZoom: 14, duration: 1100 }); // margines panelu mapa pamięta z jazdy kamery
  };
  /* 3D: kadr całej trasy liczymy od razu (bez rysowania), a potem kamera do niego leci */
  const all3 = ms => {
    const c = () => ({
        center: map.getCenter(),
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
        elevation: map.getCenterElevation(),
        padding: map.getPadding()
      }),
      now = c(),
      no = { top: 0, bottom: 0, left: 0, right: 0 },
      n = Math.max(1, Math.floor(w.V.length / 60));
    map.jumpTo({ ...cam0, padding: no });
    m3Fit(
      map,
      w.V.filter((v, i) => !(i % n) || i === w.V.length - 1).map(v => v.ll),
      { top: 90, bottom: pane.offsetHeight + 24, left: 46, right: 46 }
    );
    const to = c();
    map.jumpTo(now);
    m3Fly(map, [to.center.lng, to.center.lat], { zoom: to.zoom, pitch: to.pitch, bearing: to.bearing }, no, ms, ok);
  };
  let slow = 0,
    frames = 0;
  const loop = now => {
    if (!ok() || !pane.isConnected) return;
    const gap = now - last,
      dt = Math.max(0, Math.min(0.05, gap / 1000 || 0));
    last = now;
    /* 3D nie nadąża (40 klatek średnio ponad 45 ms): mniej pikseli, jak przy lotach w tym oknie */
    if (m3 && !map.m3slow && gap < 300) {
      slow += gap;
      if (++frames === 40) {
        if (slow / 40 > 45) m3Slow(map);
        slow = frames = 0;
      }
    }
    if (run) {
      t = Math.min(w.sec, t + dt * sp);
      const { m, q } = paint(t >= w.sec);
      if (t >= w.sec) {
        if (tail) tail.innerHTML = "";
        return finish();
      }
      if (follow && !hold) cam(m, q, dt);
      if (tail) drawTail(m);
      raf = requestAnimationFrame(loop);
    }
  };
  const go = () => {
    run = true;
    ended = false;
    last = performance.now();
    cancelAnimationFrame(raf);
    btn();
    raf = requestAnimationFrame(loop);
  };
  const seek = m => {
    t = Math.min(w.sec - 0.01, w.toT(Math.max(0, Math.min(w.len, m))));
    ended = false;
    map.stop();
    const { q } = paint(true);
    if (follow) cam(w.toM(t), q, 0, true);
    if (tail) drawTail(w.toM(t));
    btn();
  };
  /* wstrzymany film w 3D: kawałek SVG trzyma się terenu, gdy ruszasz mapą */
  const stay = () => tail && !run && !ended && drawTail(w.toM(t));
  map.on("move", stay);
  /* ruszysz mapę palcem: film leci dalej, kamera zostaje przy Tobie, „Śledź” wraca do wędrowca. Samo stuknięcie nic nie zmienia */
  const pad0 = map.getCanvasContainer(),
    free = () => {
      hold = null;
      if (!follow || ended) return;
      follow = false;
      btn();
    },
    on = {
      pointerdown: e => {
        hold = [e.clientX, e.clientY];
        if (m3) map.setCenterClampedToGround(true);
      },
      pointermove: e => hold && Math.hypot(e.clientX - hold[0], e.clientY - hold[1]) > 8 && free(),
      pointerup: () => (hold = null),
      pointercancel: () => (hold = null),
      wheel: free
    };
  Object.keys(on).forEach(k => pad0.addEventListener(k, on[k], { passive: true, capture: true }));
  const stop = () => {
    cancelAnimationFrame(raf);
    run = false;
    card._back = back0;
    Object.keys(on).forEach(k => pad0.removeEventListener(k, on[k], { capture: true }));
    if (o.back) return o.back(); // film otwarty z widoku trasy: wraca tam, a okno 3D się zwalnia
    map.off("move", stay);
    box.wk = false;
    mk.remove();
    if (tail) tail.remove();
    pane.remove();
    card.classList.remove("walk");
    pins.forEach(({ el }) => el.classList.remove("wait"));
    ["wk-c", "wk-l", "wk-n"].forEach(id => map.getLayer(id) && map.removeLayer(id));
    ["wk", "wkn"].forEach(id => map.getSource(id) && map.removeSource(id));
    hide.forEach(id => map.setLayoutProperty(id, "visibility", "visible"));
    if (m3) m3Fly(map, [cam0.center.lng, cam0.center.lat], cam0, cam0.padding, 900, ok);
    else map.easeTo({ ...cam0, duration: calm ? 0 : 500 });
  };
  const back0 = card._back;
  card._back = stop; // systemowe „wstecz” kończy film, a nie zamyka trasę
  pane.querySelector(".wkx").onclick = stop;
  pane.querySelector(".wkb").onclick = e => {
    const b = e.target.closest("[data-a]"),
      a = b && b.dataset.a;
    if (a === "x") {
      sp = sp === 1 ? 2 : sp === 2 ? 0.5 : 1;
      speed();
    } else if (a === "m") {
      cancelAnimationFrame(raf);
      card._back = back0;
      const x = { t: ended ? 0 : t, sp };
      m3 ? o.flat(x) : o.solid(x);
    } else if (a === "c") {
      follow = true;
      Z = 0;
      from0();
      z0 = Math.min(z0, zoom);
      btn();
      if (!run) cam(w.toM(t), w.at(w.toM(t)), 0, true);
    } else if (a === "p") {
      if (ended) {
        t = 0;
        B = head(0);
        from0();
        follow = !calm;
        map.stop();
        go();
      } else if (run) {
        run = false;
        cancelAnimationFrame(raf);
        btn();
      } else go();
    }
  };
  /* profil jest suwakiem: przesuń palcem, żeby cofnąć albo przeskoczyć */
  let was = false;
  const drag = e => {
    const b = bar.getBoundingClientRect();
    seek(((e.clientX - b.left) / b.width) * w.len);
  };
  bar.onpointerdown = e => {
    bar.setPointerCapture(e.pointerId);
    was = run;
    run = false;
    cancelAnimationFrame(raf);
    drag(e);
  };
  bar.onpointermove = e => bar.hasPointerCapture(e.pointerId) && drag(e);
  bar.onpointerup = bar.onpointercancel = () => was && go();
  bar.onkeydown = e => {
    const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!k) return;
    e.preventDefault();
    seek(w.toM(t) + (k * w.len) / 20);
  };
  track("trasa-spacer");
  speed();
  paint(true);
  btn();
  if (!m3) return go();
  /* 3D: rusza, gdy teren jest wczytany (najdłużej 3,5 s); dalej teren na trasie doczytuje się z wyprzedzeniem */
  let off = false;
  const on1 = () => {
    if (off || !ok() || !pane.isConnected) return;
    off = true;
    from0();
    if (run) go();
  };
  map.once("idle", on1);
  setTimeout(on1, 3500);
  (async () => {
    for (let m = 0; m < w.len && ok() && pane.isConnected; m += 2500) await m3Pre(map, w.at(m).ll);
  })();
}
