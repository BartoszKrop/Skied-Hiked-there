/* ===== zapis dnia na szlaku: mapa, wykres wysokości w czasie, punkty, odcinki i przerwy (ten sam ekran co dzień na nartach, 14r) ===== */
const WD_COL = "#e8590c",
  wdHm = s => {
    const m = Math.round(s / 60);
    return `${Math.floor(m / 60)}:${nrPad(m % 60)}`;
  };
/* czas marszu i przerw; przerwa w środku nie jest marszem, choćby GPS drgał */
function wdTimes(o) {
  const rest = Math.round(o.brk.reduce((s, b) => s + b.b - b.a, 0));
  return { rest, walk: Math.round(Math.max(1, Math.min(o.move, o.to - o.from - rest))) };
}
/* wyjście jako przystanki (start, punkty, przerwy, koniec) i odcinki między nimi; czasy w sekundach śladu */
function wdPlan(m, o) {
  const { V } = nrLineOf(m, o),
    lerp = t => {
      let i = V.findIndex(v => v.t >= t);
      if (i <= 0) return i ? V[V.length - 1] : V[0];
      const a = V[i - 1],
        b = V[i],
        f = (t - a.t) / (b.t - a.t || 1);
      return { ll: [0, 1].map(k => a.ll[k] + (b.ll[k] - a.ll[k]) * f), t, d: a.d + (b.d - a.d) * f, e: a.e + (b.e - a.e) * f };
    },
    near = (p, x) => {
      const z = x.b ? { ll: o.P[x.b.i], d: (V.find(v => v.t >= x.b.a) || p).d } : lerp(x.t);
      return rnM(p.ll, z.ll) < (x.b ? 200 : 120) && Math.abs(p.d - z.d) < 300;
    },
    in_ = t => Math.max(o.from, Math.min(o.to, t)),
    S = [{ t: o.from, k: "a" }, ...o.brk.map(b => ({ t: b.a, b })), { t: o.to, k: "z" }];
  o.hits
    .filter(h => !(m.off || []).includes(h.k))
    .forEach(h => {
      /* dwa wpisy tego samego szczytu („Rysy” i „Rysy ze strony słowackiej”) to jeden przystanek */
      if (S.some(x => x.h && Math.abs(x.h.t - h.t) < 900 && rnM(x.h.x.h.ll, h.x.h.ll) < 150)) return;
      const p = lerp(in_(h.t)),
        /* punkt przy przerwie, na starcie albo na końcu to jeden przystanek */
        s = S.find(x => !x.h && (x.b ? h.t > x.b.a - 900 && h.t < x.b.b + 900 : true) && near(p, x));
      if (s) s.h = h;
      else S.push({ t: in_(h.t), h });
    });
  S.sort((a, b) => a.t - b.t || (a.k === "a" || b.k === "z" ? -1 : 1));
  let no = 0;
  /* w linii postój to jeden punkt z czasem końca, więc miejsce przerwy bierzemy z samego śladu */
  const stop = b => ({ ...(V.find(v => v.t >= b.a) || V[V.length - 1]), ll: [o.P[b.i][0], o.P[b.i][1]], t: b.a });
  S.forEach(s => Object.assign(s, { p: s.b ? stop(s.b) : lerp(s.t), end: s.b ? s.b.b : s.t, no: s.h ? ++no : 0 }));
  const legs = S.slice(1).map((s, j) => {
    const a = S[j],
      A = a.p,
      B = s.p,
      P = [A, ...V.filter(v => v.t > a.end && v.t < s.t), B],
      n = Math.ceil(P.length / 90),
      L = P.filter((_, i) => !(i % n) || i === P.length - 1);
    let up = 0,
      dn = 0,
      e = A.e;
    P.forEach(v => {
      if (Math.abs(v.e - e) < 8) return;
      v.e > e ? (up += v.e - e) : (dn += e - v.e);
      e = v.e;
    });
    return { L: L.map(v => v.ll), E: o.E ? L.map(v => v.e) : null, D: L.map(v => v.d - A.d), m: Math.max(0, B.d - A.d), s: s.t - a.end, t: a.end, up, dn };
  });
  return { V, S, legs };
}
const wdUp = l =>
  [`${skdNum(l.m / 1000)} km`, l.up >= 10 && "↑ " + Math.round(l.up / 10) * 10 + " m", l.dn >= 10 && "↓ " + Math.round(l.dn / 10) * 10 + " m"].filter(Boolean);
/* wysokość na jednym odcinku */
function wdProf(l) {
  if (!l.E || l.m < 200) return "";
  const lo = Math.min(...l.E),
    hi = Math.max(...l.E, lo + 60),
    P = l.E.map((e, i) => `${((360 * l.D[i]) / l.m).toFixed(1)} ${(84 - (62 * (e - lo)) / (hi - lo)).toFixed(1)}`).join("L");
  return `<svg class="skv wdv" viewBox="0 0 360 100" role="img" aria-label="${tr("Wysokość na odcinku")}"><path class="a" d="M0 84L${P}L360 84z"/><path class="p" d="M${P}"/><text x="0" y="12">${Math.round(Math.max(...l.E))} m</text><text x="0" y="98">0</text><text x="360" y="98" text-anchor="end">${skdNum(l.m / 1000)} km</text></svg>`;
}
/* ekran jednej wędrówki; o = już policzone nagranie, from = punkt, z którego strony się tu weszło (od razu wybrany) */
async function wdOpen(m, o, from) {
  if (MODE !== "s") setMode("s"); // podkład i kolory lata
  if (!o) {
    rtFrame(m.name || tr("Wędrówka"), nrDate(m.t0), `<p class="small">${tr("Liczę…")}</p>`);
    $("rtcx").onclick = closeAccount;
    const c = $("rtcx");
    o = await nrCalc(m).catch(() => null);
    if (!c.isConnected || $("acctov").style.display === "none") return;
    if (!o) return nrSum(m.id);
  }
  const { V, S, legs } = wdPlan(m, o),
    at = t => m.t0 / 1000 + t,
    hm = t => skdHm(at(t)),
    Q = S.slice(1),
    X = t => (350 * (t - o.from)) / Math.max(1, o.to - o.from),
    wide = matchMedia("(min-width: 900px)").matches,
    { rest, walk } = wdTimes(o),
    km = o.m + o.gapM,
    title = m.name || nrTitle(m, o),
    top = o.E && V.filter(v => v.t >= o.from && v.t <= o.to).reduce((a, v) => (v.e > a.e ? v : a), V[0]),
    /* gdzie to było: punkt przystanku albo najbliższy minięty do 300 m */
    where = s => {
      if (s.h) return nrName(s.h.k);
      const z = S.filter(x => x.h && rnM(x.p.ll, s.p.ll) < 300).sort((a, b) => rnM(a.p.ll, s.p.ll) - rnM(b.p.ll, s.p.ll))[0];
      return z ? nrName(z.h.k) : "";
    },
    name = s => (s.h ? nrName(s.h.k) : s.k === "a" ? tr("Start") : s.k === "z" ? tr("Koniec") : tr("Przerwa")),
    alt = p => (o.E ? `<u><b>${Math.round(p.e)}</b> m</u>` : "<u></u>"),
    pause = s => `<span class="wdp">${IC.clock}<b>${tr("Przerwa")}</b>${nrMin(Math.round((s.b.b - s.b.a) / 60))}</span>`,
    row = (s, j) => {
      const l = legs[j],
        only = s.b && !s.h,
        dot = s.no ? `<i class="skno" style="background:${WD_COL}">${s.no}</i>` : only ? "" : `<i class="wde">${s.k === "z" ? IC.flag : ""}</i>`;
      return `<div data-g="${j}"><p class="skup"><i></i><span>${IC.boot}${[...wdUp(l), nrMin(Math.max(1, Math.round(l.s / 60)))].join(", ")}</span></p><button type="button" class="skrun" data-run="${j}" aria-expanded="${wide}"><em>${hm(s.t)}</em><i style="background:${only ? "#e8a93a" : WD_COL}"></i><span>${only ? pause(s) : `${dot}<b>${esc(name(s))}</b>`}</span>${alt(s.p)}</button>${s.b && s.h ? `<p class="skup wdb"><i></i>${pause(s)}</p>` : ""}<div class="skdet"${wide ? "" : " hidden"}></div></div>`;
    },
    /* płasko (miasto, spacer koło domu): zamiast gór mapa z ulicami, a podejście i najwyższy punkt nic nie mówią */
    flat = !o.E || Math.max(...V.map(v => v.e)) - Math.min(...V.map(v => v.e)) < 120,
    pace = skdNum((km / walk) * 3.6),
    up = o.E ? Math.round(o.up / 10) * 10 : 0,
    longest = S.filter(s => s.b).sort((a, b) => b.b.b - b.b.a - (a.b.b - a.b.a))[0],
    facts = [
      top && !flat && [tr("Najwyższy punkt"), Math.round(top.e) + " m", [where({ p: top }), hm(top.t)].filter(Boolean).join(", ")],
      longest && [tr("Najdłuższa przerwa"), nrMin(Math.round((longest.b.b - longest.b.a) / 60)), [where(longest), hm(longest.t)].filter(Boolean).join(", ")],
      up && [tr("Tempo marszu"), pace + " km/h", tr("bez przerw")]
    ].filter(Boolean),
    prof = () => {
      if (!o.E) return "";
      const W = V.filter(v => v.t >= o.from && v.t <= o.to),
        lo = Math.min(...W.map(v => v.e)),
        hi = Math.max(...W.map(v => v.e), lo + 80),
        Y = e => (42 - (36 * (e - lo)) / (hi - lo)).toFixed(1),
        /* linia ma koniec postoju, więc początek przerwy trzeba dołożyć */
        P = [...W, ...o.brk.map(b => ({ t: b.a, e: (W.find(v => v.t >= b.a) || W[0]).e }))]
          .sort((a, b) => a.t - b.t)
          .map(v => `${X(v.t).toFixed(1)} ${Y(v.e)}`)
          .join("L");
      return `<path class="a" d="M0 44L${P}L350 44z"/><path class="l" d="M${P}"/>`;
    };
  rtFrame(
    title,
    `${nrDate(m.t0)} · ${hm(o.from)}–${hm(o.to)}`,
    `<div class="skday wday"><div id="skview"><div class="skmp"><div id="skmp"></div><div class="skmb"><button type="button" class="btn" id="skzoom" aria-pressed="false">${tr("Przybliż")}</button><button type="button" class="btn pri" id="skmov">${wkIc(WK_IC.play)}${tr("Film z dnia")}</button></div></div>
<div class="skbr"${flat && Q.length < 2 ? " hidden" : ""}><svg viewBox="0 0 350 44" preserveAspectRatio="none" aria-hidden="true">${o.brk.map(b => `<rect class="p" x="${X(b.a).toFixed(1)}" y="2" width="${Math.max(2, X(b.b) - X(b.a)).toFixed(1)}" height="42" rx="2"/>`).join("")}${prof()}<rect class="now" y="1" height="42" rx="5"/></svg><input type="range" id="sktime" min="0" max="${Q.length - 1}" value="0" aria-label="${tr("Godzina dnia")}"></div></div>
<div class="skls"><div class="rtnum skn4"><span><b>${skdNum(km / 1000)}</b><small>km</small></span><span><b>${up || pace}</b><small>${up ? tr("m w górę") : "km/h"}</small></span><span><b>${wdHm(walk)}</b><small>${tr("w marszu")}</small></span><span><b>${wdHm(rest)}</b><small>${tr("przerwy")}${o.brk.length > 1 ? " ×" + o.brk.length : ""}</small></span></div>${dnTopOf(x => x.rec && x.rec.id === m.id)}
<div class="skruns"><p class="skrun wds"><em>${hm(o.from)}</em><i style="background:${WD_COL}"></i><span>${S[0].no ? `<i class="skno" style="background:${WD_COL}">${S[0].no}</i>` : `<i class="wde"></i>`}<b>${esc(name(S[0]))}</b></span>${alt(S[0].p)}</p>${Q.map(row).join("")}</div>
<div class="wdf">${facts.map(([a, b, c]) => `<p><span>${a}<small>${esc(c)}</small></span><b>${b}</b></p>`).join("")}</div>
<div class="nrb"><button type="button" id="skrec">${tr("Nagranie i GPX")}</button></div></div></div>`
  );
  $("rtcx").onclick = closeAccount;
  $("skrec").onclick = () => nrSum(m.id);
  const view = $("skview"),
    card = view.closest(".card"),
    cells = [...card.querySelectorAll("[data-g]")],
    hi = o.E ? V.reduce((a, v) => (v.e > a.e ? v : a)) : V.reduce((a, v) => (rnM(v.ll, V[0].ll) > rnM(a.ll, V[0].ll) ? v : a)),
    lo = o.E ? V.reduce((a, v) => (v.e < a.e ? v : a)) : V[0],
    G = {
      runs: legs.map(l => ({ L: l.L.length > 1 ? l.L : [], E: flat ? null : l.E, v: null, up: null })),
      pins: S.filter(s => s.h || s.k).map(s => ({ ll: s.p.ll, no: s.no })),
      hill: [hi.ll, lo.ll]
    },
    num = i => (Q[i].no ? String(Q[i].no) : Q[i].b ? "II" : "•"),
    /* w filmie idzie się do następnego punktu, a nie „do przerwy” */
    goal = i =>
      Math.max(
        i,
        Q.findIndex((s, k) => k >= i && (s.h || s.k))
      ),
    col = () => WD_COL,
    M = skdView($("skmp"), G, { num, col, key: i => i }),
    det = j => {
      const el = cells[j].querySelector(".skdet"),
        l = legs[j];
      if (el.firstChild) return;
      el.innerHTML = `<div class="skd1">${M.shot && G.runs[j].L.length ? skdShape(M.shot.at[2 * j], WD_COL) : ""}<div><p class="sknr">${[...wdUp(l), l.s > 60 && `${tr("średnio")} ${skdNum((l.m / l.s) * 3.6)} km/h`].filter(Boolean).join(", ")}</p></div></div>${flat ? "" : wdProf(l)}`;
    },
    all = V.map(v => v.ll),
    near = o.hits[0] && o.hits[0].x.r,
    p = near || SUMMER.R.reduce((a, b) => (km2({ x: all[0][0], y: all[0][1] }, b) < km2({ x: all[0][0], y: all[0][1] }, a) ? b : a)),
    net = await pmTrails(pmBox(all, p)).catch(() => []);
  if (!view.isConnected) return;
  card.classList.add("skcard");
  skdPane({
    view,
    M,
    n: Q.length,
    det,
    start: Math.max(
      0,
      Q.findIndex(s => s.h && s.h.k === from)
    ),
    run: j => (G.runs[j].L.length ? j : -1),
    span: j => [X(legs[j].t), X(Q[j].end)],
    at: j => hm(Q[j].t)
  });
  skdPics({
    view,
    M,
    key: "s|" + m.id + "|" + Q.length,
    flat: () => skdFlat(G, net),
    solid: () => (flat ? Promise.reject() : skdShot3(p, G, net, false)).catch(() => skdShot3(p, G, [], false, true)),
    all: () => wide && Q.forEach((_, j) => det(j)),
    film: (shot, wait) =>
      skdFilm({
        lato: true,
        r: { runs: legs.map((l, i) => ({ s: at(l.t), d: Math.max(1, l.s), m: l.m, k: [i + 1] })) },
        G,
        Q: Q.flatMap((s, i) => [{ I: [i] }, ...(s.b ? [{ b: s.b, s }] : [])]),
        S: {},
        shot,
        wait,
        title,
        day: nrDay0(m),
        num: i => (Q[goal(i)].no ? String(Q[goal(i)].no) : "•"),
        col,
        name: x => (s => (s.h ? name(s) : title))(Q[goal(x.k[0] - 1)]),
        brk: q => [`${tr("Przerwa")} ${nrMin(Math.round((q.b.b - q.b.a) / 60))}`, where(q.s) || `${hm(q.b.a)}–${hm(q.b.b)}`],
        big: skdNum(km / 1000) + " km",
        cells: [up && [String(up), tr("m w górę")], [wdHm(walk), tr("w marszu")], rest && [wdHm(rest), tr("przerwy")], [pace, "km/h"]]
          .filter(Boolean)
          .slice(0, 3)
      })
  });
}
