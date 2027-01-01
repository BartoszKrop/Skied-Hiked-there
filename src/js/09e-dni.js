/* ===== Staty → Dni: te same dni jako dziennik, kalendarz i mapa; wybór roku albo sezonu w oknie z górami lat, wyniki top 3 (docs/statystyki.md) ===== */
const DN = { v: "list", day: null, open: false, reg: null, map: null, sig: "", pts: new Map(), sh: null, busy: false };
const dnKey = (y, m) => (MODE === "w" ? (m && m >= 7 ? y : y - 1) : y),
  dnLab = k => (MODE === "w" ? String(k).slice(2) + "/" + String(k + 1).slice(2) : String(k)),
  dnNum = n => (n >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString(LOC()),
  dnH = s => (s < 36e3 ? skdNum(s / 3600) : Math.round(s / 3600)) + " h";
/* pasma, które na mapie mają być jednym miejscem mimo kilku miejsc w bazie: [nazwa, zachód, południe, wschód, północ] */
const DN_RG = [
  ["Tatry", 19.55, 49.08, 20.45, 49.345],
  ["Karkonosze", 15.35, 50.68, 15.95, 50.88],
  ["Bieszczady", 22.1, 48.95, 22.95, 49.35],
  ["Pieniny", 20.2, 49.36, 20.65, 49.48]
];
const dnRg = r => {
  const g = MODE === "s" && DN_RG.find(q => r.x >= q[1] && r.x <= q[3] && r.y >= q[2] && r.y <= q[4]);
  return g ? { k: g[0], n: g[0] } : { k: r.id, n: sname(r) };
};
/* wszystkie dni od najnowszego: { k: sezon albo rok, day | y, m (bez dnia), n: nazwa, id: miejsce, km, vm, runs, up, sec, hi, rec, full, c: ile dni } */
function dnDays() {
  const W = MODE === "w",
    D = [];
  if (W) {
    const by = new Map();
    if (!RO) skdAll().forEach(r => (by.get(r.place) || by.set(r.place, []).get(r.place)).push(r));
    R.forEach(r => {
      const S = isVis(r.id) ? visits[r.id].stays || [] : [],
        M = new Map(),
        n = sname(r);
      S.forEach(s => (s.dl || []).forEach(x => M.set(x.t, { day: x.t, km: +x.km || 0, vm: +x.vm || 0, runs: +x.n || 0, dl: 1 })));
      (by.get(r.id) || []).forEach(q => {
        const s = skdSum(q),
          h = M.get(q.day) || {};
        M.set(q.day, { day: q.day, km: h.km || s.km, vm: h.vm || s.vm, runs: s.n, dl: h.dl, full: 1 });
      });
      /* wizyta wpisana ręcznie: zostają dni, które nie mają swojego zapisu */
      S.forEach(s => {
        if ((s.dl && s.dl.length) || !+s.y) return;
        const mo = `${s.y}-${String(s.m).padStart(2, "0")}`,
          H = +s.m ? [...M.values()].filter(x => !x.dl && x.day.startsWith(mo)) : [],
          c = (+s.d || 0) - H.length;
        if (H.length && c <= 0) return;
        const km = Math.max(0, (+s.km || 0) - H.reduce((a, x) => a + x.km, 0));
        D.push({ day: "", y: +s.y, m: +s.m || 0, k: dnKey(+s.y, +s.m), id: r.id, n, km: km > 0.5 ? km : 0, vm: H.length ? 0 : +s.vm || 0, c: Math.max(c, 0) });
      });
      M.forEach(x => D.push({ ...x, k: dnKey(+x.day.slice(0, 4), +x.day.slice(5, 7)), id: r.id, n, c: 1 }));
    });
  } else {
    const at = new Map();
    if (!RO)
      (WDS.L || []).forEach(m => {
        const s = m.sum || {},
          day = wdDay(m),
          K = (s.k || []).map(q => q[0].split("|")[0]);
        K.forEach(id => at.set(day + id, 1));
        D.push({
          day,
          k: +day.slice(0, 4),
          rec: m,
          id: K[0] || "",
          n: m.name || tr("Wędrówka"),
          km: (s.m || 0) / 1000,
          up: s.up || 0,
          sec: s.sec || 0,
          hi: s.hi || 0,
          c: 1
        });
      });
    R.forEach(r => {
      const v = visits[r.id];
      if (!v) return;
      const G = new Map(),
        hd = v.hd || {};
      doneIx(r, v).forEach(i => hd[i] && hikeDates(hd[i]).forEach(d => (G.get(d) || G.set(d, []).get(d)).push(+i)));
      G.forEach((I, d) => {
        if (at.has(d + r.id) || !+d.slice(0, 4)) return;
        const N = I.map(i => hkShort(r.hikes[i])),
          y = +d.slice(0, 4);
        D.push({
          ...(d.length === 10 ? { day: d } : { day: "", y, m: +d.slice(5, 7) || 0 }),
          k: y,
          id: r.id,
          I,
          n: N.slice(0, 2).join(", ") + (N.length > 2 ? ` +${N.length - 2}` : ""),
          hi: Math.max(...I.map(i => hikeNameHgt(r.hikes[i]))),
          c: d.length === 10 ? 1 : 0
        });
      });
      /* pobyt bez żadnego celu z datą */
      if (isVis(r.id))
        (v.stays || []).forEach(s => {
          const mo = s.y + (+s.m ? "-" + String(s.m).padStart(2, "0") : "");
          if (+s.y && ![...G.keys()].some(d => d.startsWith(mo) || mo.startsWith(d)))
            D.push({ day: "", y: +s.y, m: +s.m || 0, k: +s.y, id: r.id, n: sname(r), c: 0, d: +s.d || 0 });
        });
    });
  }
  const o = x => x.day || `${x.y}-${String(x.m || 0).padStart(2, "0")}`;
  D.sort((a, b) => o(b).localeCompare(o(a)));
  dnTop(D);
  return D;
}
/* top 3 ze wszystkich dni: x.top = [[miejsce, co]]; miejsce pokazujemy dopiero, gdy jest z kim przegrać */
const DN_T = {
  w: [
    ["vm", "prędkość"],
    ["km", "kilometry"],
    ["runs", "zjazdy"]
  ],
  s: [
    ["up", "podejście"],
    ["hi", "wysokość"],
    ["km", "dystans"]
  ]
};
function dnTop(D) {
  DN_T[MODE].forEach(([f, l]) => {
    const L = D.filter(x => x.day && x[f] > 0).sort((a, b) => b[f] - a[f] || a.day.localeCompare(b.day));
    L.slice(0, Math.min(3, L.length - 1)).forEach((x, i) => (x.top = x.top || []).push([i + 1, l]));
  });
}
const dnTopHtml = x => (x && x.top ? `<span class="dnt">${x.top.map(([n, l]) => `<span><i class="t${n}">${n}</i>${tr(l)}</span>`).join("")}</span>` : "");
/* wyniki jednego dnia do jego zapisu */
const dnTopOf = f => dnTopHtml(dnDays().find(f));

/* ---------- kształt dnia na nartach: ze śladu, liczony w tle i pamiętany w telefonie ---------- */
const DN_SH = "skibeen.dnsh",
  dnShapes = () => {
    if (!DN.sh)
      try {
        DN.sh = JSON.parse(localStorage.getItem(DN_SH) || "{}");
      } catch (e) {
        DN.sh = {};
      }
    return DN.sh;
  },
  dnSvg = s => {
    let d = "";
    for (let i = 0; i < s.length; i += 2) d += (i ? "L" : "M") + s[i] + " " + s[i + 1];
    return `<span class="wdpic"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="${d}"/><circle cx="${s[0]}" cy="${s[1]}" r="3.6"/></svg></span>`;
  };
function dnPic(x) {
  if (x.rec) return ((x.rec.sum && x.rec.sum.s) || []).length > 3 ? wdPic(x.rec) : "";
  const s = x.full && dnShapes()[x.id + "|" + x.day];
  return s && s.length > 3 ? dnSvg(s) : ""; // bez śladu nie ma obrazka (ta sama ikona przy każdym dniu nic nie mówiła)
}
async function dnShape(L) {
  if (DN.busy || MODE !== "w") return;
  const S = dnShapes(),
    T = L.filter(x => x.full && !S[x.id + "|" + x.day]);
  if (!T.length) return;
  DN.busy = true;
  try {
    const all = await trkAll().catch(() => []);
    for (const x of T) {
      const r = skdDay(x.id, x.day);
      if (!r) continue;
      const ids = new Set([...skdRecs(r).map(q => q.i), ...trkOfDay(r, all).map(m => m.id)]);
      let P = [];
      for (const i of ids) P.push(...(await nrPts(i).catch(() => [])));
      if (ids.size && !P.length) continue; // punkty są na koncie, a nie ma zasięgu
      const k = Math.cos(((P[0] || [0, 0])[1] * Math.PI) / 180),
        n = Math.max(1, Math.ceil(P.length / 90)),
        Q = P.filter((_, i) => !(i % n)).map(q => [q[0] * k, -q[1]]),
        [X, Y] = [0, 1].map(j => Q.map(q => q[j])),
        [x0, x1, y0, y1] = Q.length ? [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)] : [0, 0, 0, 0],
        z = 52 / Math.max(x1 - x0, y1 - y0, 1e-5);
      S[x.id + "|" + x.day] =
        Q.length > 2 ? Q.flatMap(q => [32 + (q[0] - (x0 + x1) / 2) * z, 32 + (q[1] - (y0 + y1) / 2) * z].map(v => Math.round(v * 10) / 10)) : [0];
      const el = document.querySelector(`#stats [data-dnp="${x.id}|${x.day}"]`);
      if (el && Q.length > 2) el.innerHTML = dnPic(x);
    }
    localStorage.setItem(DN_SH, JSON.stringify(S));
  } catch (e) {}
  DN.busy = false;
}

/* ---------- wiersz dnia ---------- */
/* jedna linia bez ramki; obrazek tylko, gdy dzień ma ślad */
function dnRow(x, yr) {
  const W = MODE === "w",
    d = new Date(x.day ? x.day + "T12:00" : `${x.y}-${String(x.m || 1).padStart(2, "0")}-15T12:00`),
    mon = d.toLocaleDateString(LOC(), { month: "short" }).replace(".", ""),
    y = x.day ? x.day.slice(0, 4) : String(x.y),
    big = x.day ? +x.day.slice(8) : x.m ? mon : y,
    low = x.day ? mon + (yr ? " " + y.slice(2) : "") : x.m ? y : "",
    r = byId[x.id],
    cnt = x.c > 1 || (!x.day && x.c) ? x.c : x.d || 0,
    sub = W
      ? [
          cnt && `${cnt} ${tr(plur(cnt, "dzień", "dni", "dni"))}`,
          x.runs && `${x.runs} ${tr(plur(x.runs, "zjazd", "zjazdy", "zjazdów"))}`,
          x.km && dnNum(x.km) + " km"
        ]
      : x.rec
        ? [x.km && dnNum(x.km) + " km", x.sec && nrMin(Math.round(x.sec / 60))]
        : [x.I && r && esc(sname(r)), cnt && `${cnt} ${tr(plur(cnt, "dzień", "dni", "dni"))}`],
    val = W ? (x.vm ? [Math.round(x.vm), "km/h"] : null) : x.up ? [x.up, tr("m w górę")] : null,
    act = x.rec ? `data-wdo="${x.rec.id}"` : W && x.day ? `data-skd="${esc(x.id)}|${x.day}"` : `data-id="${esc(x.id)}"${x.I ? ` data-hi="${x.I[0]}"` : ""}`;
  return `<div class="dnr"><span class="dnd"><b class="${typeof big === "number" ? "" : "s"}">${big}</b><small>${low}</small></span><button type="button" class="dnc" ${act}><span class="dnc1"><span data-dnp="${esc(x.id)}|${x.day}">${dnPic(x)}</span><span class="dnn"><b>${esc(x.n)}</b><small>${sub.filter(Boolean).join(", ")}</small></span>${val ? `<span class="dnv"><b>${val[0]}</b><small>${val[1]}</small></span>` : ""}</span>${dnTopHtml(x)}</button></div>`;
}

/* ---------- widoki ---------- */
function dnList(L, all) {
  const max = DN.open ? L.length : 10;
  let last = null;
  return `${L.slice(0, max)
    .map(x => {
      const h = all && x.k !== last ? `<h2 class="st-h">${tr(MODE === "w" ? "Sezon" : "Rok")} ${dnLab(x.k)}</h2>` : "";
      last = x.k;
      return h + dnRow(x);
    })
    .join(
      ""
    )}${L.length > 10 ? `<button type="button" class="btn dnmore">${DN.open ? tr("Pokaż mniej") : `${tr("Pokaż wszystkie")} (${L.length})`}</button>` : ""}`;
}
/* kalendarz: miesiące sezonu, w których się chodzi albo jeździ, i te, w których coś było */
function dnCal(L, keys) {
  const W = MODE === "w",
    M = new Map(),
    lv = W ? [20, 35] : [14, 20],
    std = W ? [11, 12, 1, 2, 3, 4] : [5, 6, 7, 8, 9, 10],
    ord = W ? [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    D = L.filter(x => x.day);
  D.forEach(x => (M.get(x.day) || M.set(x.day, []).get(x.day)).push(x));
  if (!M.has(DN.day)) DN.day = D.length ? D[0].day : null;
  const one = k => {
    const has = new Set(D.filter(x => x.k === k).map(x => +x.day.slice(5, 7)));
    return `${keys.length > 1 ? `<h2 class="st-h">${tr(W ? "Sezon" : "Rok")} ${dnLab(k)}</h2>` : ""}<div class="dncal">${ord
      .filter(m => has.has(m) || (std.includes(m) && keys.length === 1))
      .map(m => {
        const y = W && m < 7 ? k + 1 : k,
          t = new Date(y, m - 1, 1),
          pre = (t.getDay() + 6) % 7,
          n = new Date(y, m, 0).getDate();
        let c = "";
        for (let d = 1; d <= n; d++) {
          const day = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
            q = M.get(day),
            km = q ? q.reduce((a, x) => a + (x.km || 0), 0) : 0,
            st = d === 1 && pre ? ` style="grid-column:${pre + 1}"` : "";
          c += q
            ? `<button type="button" class="l${km > lv[1] ? 3 : km > lv[0] ? 2 : 1}" data-dnd="${day}" aria-pressed="${day === DN.day}" aria-label="${esc(wdDate(day))}, ${esc(q.map(x => x.n).join(", "))}"${st}></button>`
            : `<i${st}></i>`;
        }
        return `<div><b>${t.toLocaleDateString(LOC(), { month: "long" })}</b><div class="dncg">${c}</div></div>`;
      })
      .join("")}</div>`;
  };
  const rest = L.filter(x => !x.day);
  return `${keys
    .filter(k => keys.length === 1 || D.some(x => x.k === k))
    .map(one)
    .join(
      ""
    )}${D.some(x => x.km) ? `<div class="dnleg">0–${lv[0]} km<i class="l1"></i><i class="l2"></i><i class="l3"></i>${lv[1]}+ km</div>` : ""}<div id="dnsel">${dnSel(M.get(DN.day))}</div>${rest.length ? `<h2 class="st-h">${tr("Bez dokładnej daty")}</h2>${rest.map(x => dnRow(x)).join("")}` : ""}`;
}
const dnSel = q => (q || []).map(x => dnRow(x)).join("");

/* mapa: latem ślady i zaliczone cele na sieci szlaków (MapLibre), zimą lekki rysunek krajów z kółkami ośrodków (dnWMap) */
function dnRegs(L) {
  const M = new Map();
  L.forEach(x => {
    const r = byId[x.id];
    if (!r && !x.rec) return;
    const g = r ? dnRg(r) : { k: "-", n: tr("Poza górami") },
      q = M.get(g.k) || M.set(g.k, { ...g, L: [], ids: new Set() }).get(g.k);
    q.L.push(x);
    if (r) q.ids.add(r.id);
  });
  return [...M.values()];
}
const dnMapHtml = L => {
  const G = dnRegs(L);
  if (!G.length) return "";
  if (!G.some(g => g.k === DN.reg)) DN.reg = (G.find(g => g.L.some(x => x.rec || x.full)) || G[0]).k;
  return `<div class="rks-kinds dnmc">${G.map(g => `<button type="button" data-dng="${esc(g.k)}" aria-pressed="${g.k === DN.reg}">${esc(g.n)}</button>`).join("")}</div><div id="dnmap"${MODE === "w" ? ' class="dnw"' : ""}></div><div id="dnml">${dnMapList(G)}</div>`;
};
const dnMapList = G => {
  const g = G.find(q => q.k === DN.reg);
  return g
    ? `<h2 class="st-h">${esc(g.n)}</h2>${dnSums(g.L)}${g.L.slice(0, 20)
        .map(x => dnRow(x, true))
        .join("")}`
    : "";
};
function dnDrop() {
  if (DN.map) DN.map.remove();
  DN.map = null;
  DN.sig = "";
}
const dnLine = async id => {
  if (!DN.pts.has(id)) {
    const P = await nrPts(id).catch(() => []),
      n = Math.max(1, Math.ceil(P.length / 500));
    DN.pts.set(
      id,
      P.filter((_, i) => !(i % n) || i === P.length - 1).map(q => [q[0], q[1]])
    );
  }
  return DN.pts.get(id);
};
/* dane mapy dla jednego miejsca: { bg: sieć w tle, on: przebyte, pt: kropki, B: kadr } */
async function dnMapData(g) {
  const F = [],
    on = [],
    pt = [],
    B = [],
    line = (C, c, x) => on.push({ type: "Feature", properties: { c, x }, geometry: { type: "LineString", coordinates: C } });
  for (const x of g.L) {
    if (!x.rec) continue;
    const C = await dnLine(x.rec.id);
    if (C.length > 1) (line(C, "#e8590c", String(x.rec.id)), B.push(...C));
  }
  g.ids.forEach(id => {
    const r = byId[id],
      I = new Set(g.L.flatMap(x => (x.id === id && x.I) || []));
    g.L.forEach(x => x.rec && ((x.rec.sum && x.rec.sum.k) || []).forEach(([k]) => k.split("|")[0] === id && I.add(+k.split("|")[1])));
    I.forEach(i => r.hikes[i] && r.hikes[i].ll && (pt.push([...r.hikes[i].ll, hkShort(r.hikes[i])]), B.push(r.hikes[i].ll)));
  });
  if (!B.length) g.ids.forEach(id => B.push([byId[id].x - 0.03, byId[id].y - 0.02], [byId[id].x + 0.03, byId[id].y + 0.02]));
  const cell = v => Math.floor(v / TN_CELL),
    idx = await tnIdx(),
    K = [];
  const [a, b, c, d] = dnBox(B);
  for (let i = cell(a); i <= cell(c); i++) for (let j = cell(b); j <= cell(d); j++) if (idx.has(i + "_" + j)) K.push(i + "_" + j);
  F.push(...(await Promise.all(K.slice(0, 9).map(tnCell))).flat());
  return { bg: F, on, pt, B };
}
const dnBox = B => B.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [180, 90, -180, -90]);
/* podpisy kropek nie wchodzą na siebie: zostaje pierwszy, reszta pokaże się po przybliżeniu */
function dnTidy(map) {
  const on = [];
  (map.dnMk || []).forEach(m => {
    const t = m.getElement().lastElementChild;
    t.style.visibility = "";
    const a = t.getBoundingClientRect(),
      hit = on.some(b => a.left < b.right + 4 && a.right + 4 > b.left && a.top < b.bottom + 1 && a.bottom + 1 > b.top);
    hit ? (t.style.visibility = "hidden") : on.push(a);
  });
}
/* zima: kraje i kółka ośrodków (wielkość = dni); bez kafelków, więc od razu i bez zasięgu. Stuknięcie pokazuje dni ośrodka pod mapą */
async function dnWMap(box, L) {
  const G = dnRegs(L)
      .filter(g => byId[g.k])
      .map(g => ({ g, r: byId[g.k], d: g.L.reduce((a, x) => a + (x.c || 0), 0) || 1 }))
      .sort((a, b) => b.d - a.d),
    land = await ctryGet();
  if (!box.isConnected || MODE !== "w" || !G.length) return;
  const W = 360,
    H = 300,
    my = y => (Math.log(Math.tan(Math.PI / 4 + (y * Math.PI) / 360)) * 180) / Math.PI,
    X = G.map(q => q.r.x),
    Y = G.map(q => my(q.r.y)),
    [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
    k = Math.min((W - 90) / Math.max(x1 - x0, 2.6), (H - 84) / Math.max(y1 - y0, 2)),
    at = (x, m) => [W / 2 + (x - (x0 + x1) / 2) * k, H / 2 - (m - (y0 + y1) / 2) * k],
    f = v => v.toFixed(1),
    rings = Object.values(land)
      .flatMap(P => P.map(p => p[0].map(q => at(q[0], my(Math.max(-80, Math.min(80, q[1])))))))
      .filter(
        R =>
          Math.max(...R.map(q => q[0])) > -20 &&
          Math.min(...R.map(q => q[0])) < W + 20 &&
          Math.max(...R.map(q => q[1])) > -20 &&
          Math.min(...R.map(q => q[1])) < H + 20
      ),
    /* kraje, w których się jeździło, są lekko podbarwione */
    been = R =>
      G.some(q =>
        (([x, y]) =>
          R.reduce(
            (s, a, i) => ((b => a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])(R[(i || R.length) - 1]) ? !s : s),
            false
          ))(at(q.r.x, my(q.r.y)))
      ),
    path = L => L.map(R => "M" + R.map(q => f(q[0]) + " " + f(q[1])).join("L") + "z").join(""),
    top = Math.max(...G.map(q => q.d)),
    used = [],
    C = G.map(q => {
      const [x, y] = at(q.r.x, my(q.r.y));
      return { ...q, x, y, R: 6 + 13 * Math.sqrt(q.d / top) };
    });
  /* sąsiednie ośrodki rozsuwają się, żeby każdy dało się stuknąć */
  for (let n = 0; n < 60; n++)
    for (let i = 0; i < C.length; i++)
      for (let j = i + 1; j < C.length; j++) {
        const a = C[i],
          b = C[j],
          dx = b.x - a.x || 0.1,
          dy = b.y - a.y || 0.1,
          l = Math.hypot(dx, dy),
          o = (a.R + b.R + 2 - l) / 2;
        if (o > 0) ((a.x -= (dx / l) * o), (a.y -= (dy / l) * o), (b.x += (dx / l) * o), (b.y += (dy / l) * o));
      }
  C.forEach(c => ((c.x = Math.max(c.R + 2, Math.min(W - c.R - 2, c.x))), (c.y = Math.max(c.R + 2, Math.min(H - c.R - 2, c.y)))));
  C.forEach(c => used.push([c.x - c.R, c.y - c.R, c.x + c.R, c.y + c.R, c]));
  C.forEach(c => {
    /* nazwa pod, nad albo obok kółka; gdzie się nie mieści, zostaje samo kółko */
    const n = c.g.n,
      w = n.length * 5.9 + 4;
    for (const [dx, dy, a] of [
      [0, c.R + 12, 0],
      [0, -c.R - 5, 0],
      [c.R + 4, 4, 1],
      [-c.R - 4, 4, -1]
    ]) {
      const l = c.x + dx - (a === 1 ? 0 : a ? w : w / 2),
        b = [l, c.y + dy - 10, l + w, c.y + dy + 3];
      if (b[0] < 3 || b[2] > W - 3 || b[1] < 2 || b[3] > H - 2 || used.some(u => u[4] !== c && b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]))
        continue;
      used.push([...b, null]);
      c.t = `<text x="${f(c.x + dx)}" y="${f(c.y + dy)}" text-anchor="${a === 1 ? "start" : a ? "end" : "middle"}">${esc(n)}</text>`;
      break;
    }
  });
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="group" aria-label="${tr("Mapa")}"><path class="ld0" d="${path(rings)}"/><path class="ld0 be" d="${path(rings.filter(been))}"/>${C.map(
    c =>
      `<g data-dng="${esc(c.g.k)}" aria-pressed="${c.g.k === DN.reg}"><circle class="h" cx="${f(c.x)}" cy="${f(c.y)}" r="${f(Math.max(c.R, 15))}"/><circle class="c" cx="${f(c.x)}" cy="${f(c.y)}" r="${f(c.R)}"/>${c.R > 9 ? `<text class="n" x="${f(c.x)}" y="${f(c.y + 4)}" text-anchor="middle">${c.d}</text>` : ""}${c.t || ""}</g>`
  ).join("")}</svg>`;
}
async function dnMap(L) {
  const box = $("dnmap");
  if (!box) return;
  if (MODE === "w") return dnWMap(box, L);
  const g = dnRegs(L).find(q => q.k === DN.reg),
    here = () => box.isConnected && DN.reg === (g && g.k),
    fc = f => ({ type: "FeatureCollection", features: f });
  if (!g) return;
  box.classList.add("ld");
  try {
    const [o] = await Promise.all([dnMapData(g), mlLoad()]);
    if (!here()) return;
    const [a, b, c, d] = dnBox(o.B),
      fit = { padding: { top: 30, bottom: 30, left: 34, right: 34 }, maxZoom: 14.5, duration: 0 };
    let map = DN.map;
    const set = () => {
      map.getSource("dnb").setData(fc(o.bg));
      map.getSource("dno").setData(fc(o.on));
      (map.dnMk || []).forEach(m => m.remove());
      map.dnMk = o.pt.map(([x, y, n]) => {
        const e = document.createElement("div");
        e.className = "dnmk";
        e.innerHTML = `<i></i><span>${esc(n)}</span>`;
        return new maplibregl.Marker({ element: e }).setLngLat([x, y]).addTo(map);
      });
      box.classList.remove("ld");
      dnTidy(map);
    };
    if (map && map.getContainer() === box) {
      map.fitBounds([a, b, c, d], fit);
      return map.getSource("dno") ? set() : void map.once("load", () => here() && set());
    }
    const style = await rtStyle();
    if (!here()) return;
    if (DN.map) DN.map.remove();
    map = DN.map = new maplibregl.Map({
      container: box,
      style,
      bounds: [a, b, c, d],
      fitBoundsOptions: fit,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
    map.on("load", () => {
      const w = k => ["interpolate", ["linear"], ["zoom"], 8, 1.4 * k, 12, 3.4 * k, 16, 6 * k],
        layout = { "line-cap": "round", "line-join": "round" };
      ["dnb", "dno"].forEach(id => map.addSource(id, { type: "geojson", data: fc([]) }));
      [
        ["dnb", "dnb", w(0.4), "#8f8468"],
        ["dnc", "dno", w(1.9), "#ffffff"],
        ["dno", "dno", w(1.1), ["get", "c"]]
      ].forEach(([id, source, width, color]) => map.addLayer({ id, source, type: "line", layout, paint: { "line-width": width, "line-color": color } }));
      if (here()) set();
    });
    map.on("moveend", () => dnTidy(map));
    /* stuknięcie w ślad otwiera jego dzień */
    map.on("click", e => {
      const f = map.queryRenderedFeatures(
          [
            [e.point.x - 12, e.point.y - 12],
            [e.point.x + 12, e.point.y + 12]
          ],
          { layers: ["dno"] }
        )[0],
        x = f && f.properties.x;
      if (!x) return;
      const m = (WDS.L || []).find(q => String(q.id) === x);
      if (m) wdOpen(m);
    });
  } catch (e) {
    if (here()) ((box.innerHTML = `<div class="rks-msg">${tr("Nie udało się wczytać mapy.")}</div>`), box.classList.remove("ld"));
  }
}

/* ---------- całość ---------- */
function dnSums(L) {
  const W = MODE === "w",
    s = f => L.reduce((a, x) => a + (+x[f] || 0), 0),
    days = W ? s("c") : new Set(L.filter(x => x.day).map(x => x.day)).size,
    km = s("km"),
    n = new Set(L.map(x => x.id).filter(Boolean)).size,
    runs = s("runs"),
    goals = new Set(L.flatMap(x => (x.I ? x.I.map(i => x.id + "|" + i) : x.rec && x.rec.sum ? (x.rec.sum.k || []).map(q => q[0]) : []))).size,
    q = (v, a, b, c) => [v, tr(plur(v, a, b, c))];
  return `<div class="smt-row">${stFx(
    W
      ? [q(days, "dzień", "dni", "dni"), [km && dnNum(km), "km"], q(runs, "zjazd", "zjazdy", "zjazdów"), q(n, "ośrodek", "ośrodki", "ośrodków")]
      : [
          q(days, "dzień", "dni", "dni"),
          [km && dnNum(km), "km"],
          [s("up") && s("up").toLocaleString(LOC()), tr("m w górę")],
          [s("sec") && dnH(s("sec")), tr("na szlaku")],
          q(goals, "cel", "cele", "celów"),
          q(n, "miejsce", "miejsca", "miejsc")
        ]
  )}</div>`;
}
/* P = { foot: dół ekranu z renderStats } */
function dnRender(P) {
  const el = $("stats"),
    W = MODE === "w",
    D = dnDays(),
    keys = [...new Set([...STM.list.map(x => x.k), ...D.map(x => x.k)])].sort((a, b) => b - a),
    all = STSEL[MODE] === "all" && keys.length > 0;
  let sel = STSEL[MODE];
  if (!all && !keys.includes(sel)) sel = keys[0];
  STM.sel = all ? null : sel;
  STM.per = W && !all && sel != null ? periodOptions().find(x => x.v === "s" + sel) || null : null;
  DN.D = D;
  DN.keys = keys;
  const L = (DN.L = all ? D : D.filter(x => x.k === sel)),
    head = `<div class="dnh"><button type="button" class="dny" data-dny aria-haspopup="dialog">${all ? tr("Wszystkie") : `${tr(W ? "Sezon" : "Rok")} ${dnLab(sel)}`}${IC.chev}</button><div class="dnsw" role="group" aria-label="${tr("Widok dni")}">${[
      ["list", "list", "Dziennik"],
      ["cal", "cal", "Kalendarz"],
      ["map", "map", "Mapa"]
    ]
      .map(([k, i, n]) => `<button type="button" data-dnv="${k}" aria-pressed="${DN.v === k}" aria-label="${tr(n)}">${IC[i]}</button>`)
      .join("")}</div></div>${DN.v === "map" ? "" : dnSums(L)}`,
    share =
      L.length && !RO && !all && (!W || STM.per)
        ? `<button type="button" class="btn smt-share">${IC.share}${tr(W ? "Udostępnij sezon" : "Udostępnij rok")}</button>`
        : "",
    onMap = W && !all && STM.SE[sel] ? `<button type="button" class="btn senmap" data-s="${sel}">${IC.map}${tr("Na mapie")}</button>` : "",
    foot = (share || onMap ? `<div class="st-act">${share}${onMap}</div>` : "") + P.foot;
  if (!keys.length) {
    dnDrop();
    el.innerHTML = `<div class="wdno">${W ? IC.skis : IC.boot}<b>${tr("Tu pojawią się Twoje dni")}</b>${RO ? "" : `<button type="button" class="btn pri smt-add">${tr("Dodaj wizytę")}</button>`}</div>${P.foot}`;
    return;
  }
  /* mapa zostaje, gdy zmieniło się coś poza nią */
  const sig = [MODE, sel, all, L.map(x => x.id + x.day + (x.rec ? x.rec.id : "")).join()].join("|");
  if (DN.v === "map" && DN.sig === sig && $("dnmap")) {
    $("dnhead").innerHTML = head;
    $("dnfoot").innerHTML = foot;
    return;
  }
  dnDrop();
  el.innerHTML = `<div id="dnhead">${head}</div><div id="dnbody">${DN.v === "map" ? dnMapHtml(L) : DN.v === "cal" ? dnCal(L, all ? keys : [sel]) : dnList(L, all)}</div><div id="dnfoot">${foot}</div>`;
  if (DN.v === "map") {
    DN.sig = sig;
    dnMap(L);
  }
  dnShape(L.slice(0, 40));
}
/* wybór roku albo sezonu: góry lat (wysokość = dni) i lista */
function dnYears() {
  const W = MODE === "w",
    K = DN.keys,
    A = K.slice().reverse(),
    st = k => {
      const L = k == null ? DN.D : DN.D.filter(x => x.k === k),
        d = W ? L.reduce((a, x) => a + x.c, 0) : new Set(L.filter(x => x.day).map(x => x.day)).size,
        km = L.reduce((a, x) => a + (x.km || 0), 0);
      return { d, km, n: L.length };
    },
    V = A.map(k => st(k)),
    val = V.map(v => v.d || 0.5),
    cur = STM.sel,
    w = Math.max(Math.min(innerWidth - 20, 440), A.length * SMT_COL),
    H = 276,
    days = n => `${n} ${tr(plur(n, "dzień", "dni", "dni"))}`,
    row = (k, n, v) =>
      `<button type="button" class="dnyr" data-dnk="${k}" aria-pressed="${k === (cur == null ? "all" : cur)}"><b>${n}</b><span>${[v.d && days(v.d), v.km && dnNum(v.km) + " km"].filter(Boolean).join(", ")}</span><i>${k === (cur == null ? "all" : cur) ? IC.check : ""}</i></button>`;
  ovBox().innerHTML = `<div class="card dnyc"><div class="dnys smt-${MODE}"><div class="smt-in" style="width:${w}px;height:${H}px">${scSvg({
    W: w,
    H,
    top: 12,
    vals: val,
    k: cur == null ? -1 : A.indexOf(cur),
    lab: A.map((k, i) => (V[i].d ? (k === cur ? days(V[i].d) : String(V[i].d)) : ""))
  })}<div class="smt-cols">${A.map(k => `<button type="button" data-dnk="${k}" aria-pressed="${k === cur}"><span>${dnLab(k)}</span></button>`).join("")}</div></div></div><div class="dnyl">${K.map((k, i) => row(k, `${tr(W ? "Sezon" : "Rok")} ${dnLab(k)}`, V[V.length - 1 - i])).join("")}${K.length > 1 ? row("all", tr("Wszystkie"), st(null)) : ""}</div></div>`;
  const c = document.querySelector("#acctov>.dnyc");
  c.querySelector(".dnys").scrollLeft = 1e5;
  c.onclick = e => {
    const b = e.target.closest("[data-dnk]");
    if (!b) return;
    STSEL[MODE] = b.dataset.dnk === "all" ? "all" : +b.dataset.dnk;
    DN.open = false;
    closeAccount();
    renderStats();
  };
}
$("v-statystyki").addEventListener("click", e => {
  const b = e.target.closest("[data-dny],[data-dnv],[data-dnd],[data-dng],.dnmore,.dnc[data-id],[data-dnrec]");
  if (!b) return;
  if (b.dataset.dny != null) return dnYears();
  if (b.dataset.dnrec != null) return void nrMine();
  if (b.dataset.id) return rkOpen(b);
  if (b.dataset.dnv) {
    DN.v = b.dataset.dnv;
    return renderStats();
  }
  if (b.dataset.dnd) {
    DN.day = b.dataset.dnd;
    document.querySelectorAll("#stats [data-dnd]").forEach(x => x.setAttribute("aria-pressed", x === b));
    $("dnsel").innerHTML = dnSel(DN.L.filter(x => x.day === DN.day));
    return;
  }
  if (b.dataset.dng) {
    DN.reg = b.dataset.dng;
    document.querySelectorAll("#stats [data-dng]").forEach(x => {
      const on = x.dataset.dng === DN.reg;
      x.setAttribute("aria-pressed", on);
      if (on && x !== b && x.tagName === "BUTTON") x.parentNode.scrollLeft = x.offsetLeft - 60;
    });
    $("dnml").innerHTML = dnMapList(dnRegs(DN.L));
    return void (MODE === "s" && dnMap(DN.L));
  }
  DN.open = !DN.open;
  renderStats();
});
