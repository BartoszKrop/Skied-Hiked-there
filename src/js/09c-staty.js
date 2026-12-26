/* ===== Staty: „Moje” – góry sezonów (dane składa renderStats w 10g), „Rankingi” – podium i ranking społeczności ===== */
const STSEL = { w: null, s: null }; /* wybrany sezon (zima) / rok (lato); null = najnowszy */
let STM = null; /* dane gór i przycisków z ostatniego renderStats */
const STX = {}; /* przewinięcie gór w bok, osobno zima i lato */
const RKSEL = { w: "cr", s: "ch" }; /* wybrany ranking społeczności */
let comKind = { cv: "h", cp: "h" }; /* lato, „Popularne” i „Planowane”: h = szlaki (domyślnie), p = miejsca */

const rkNm = r => `<span class="rkl" data-id="${esc(r.id)}">${esc(sname(r))}</span>${mrest(r) ? `<div class="small mrest">${esc(mrest(r))}</div>` : ""}`;
const rkStars = n => (n ? `<span style="color:var(--warn)">${"★".repeat(n)}</span>` : `<span class="small">bez oceny</span>`);
const rkMoreBtn = (key, tot) =>
  tot > 10
    ? `<button class="btn" data-rkmore="${key}" style="width:100%;margin-top:8px">${RKOPEN[key] ? "Pokaż tylko top 10" : "Pokaż wszystkie (" + tot + ")"}</button>`
    : "";
/* klik w miejsce lub szlak (rankingi i góry): karta miejsca, a latem przy szlaku od razu jego strona */
function rkOpen(k) {
  if (!k || !k.dataset.id || !byId[k.dataset.id]) return;
  openSheet(k.dataset.id);
  if (MODE === "s" && k.dataset.hi != null) trvOpen(k.dataset.id, +k.dataset.hi);
}

/* ---------- góry sezonów ---------- */
const SMT_H = 240,
  SMT_TOP = 112,
  SMT_COL = 58; /* najmniej tyle na szczyt; przy większej liczbie sezonów góry przewija się w bok */
function stMountain() {
  const host = $("stats").querySelector(".smt-scroll");
  if (!host || !STM) return;
  const cw = host.clientWidth,
    L = STM.list,
    W = Math.round(Math.max(cw || 390, L.length * SMT_COL));
  STM.cw = cw;
  host.innerHTML = `<div class="smt-in" style="width:${W}px">${granSvg(
    L.map(x => ({ v: x.val, t: x.peak })),
    { m: MODE, W, H: SMT_H, top: SMT_TOP, seed: 4 }
  )}<div class="smt-cols">${L.map(
    x => `<button type="button" data-sk="${x.k}" aria-pressed="${x.k === STM.sel}" aria-label="${x.aria}"><span>${x.lab}</span></button>`
  ).join("")}</div></div>`;
  if (cw) {
    host.scrollLeft = STX[MODE] ?? host.scrollWidth;
    host.onscroll = () => (STX[MODE] = host.scrollLeft);
  }
}

/* ---------- linia sezonu: jak przybywały dni (zima) albo cele (lato); wybrany sezon grubo, poprzedni cienko ---------- */
const SLN_H = 150;
let SLN = null; /* geometria i punkty ostatnio narysowanej linii (do stuknięcia) */
const slnDay = (k, iso) => Math.round((Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(k, MODE === "w" ? 6 : 0, 1)) / 864e5);
/* zdarzenia sezonu k: {t: dzień od początku sezonu (null = bez miesiąca), n: przyrost, id, i: cel, iso, x: pobyt} */
function slnEvents(k, unit) {
  const W = MODE === "w",
    o = (W ? STM.SE : STM.YE)[k],
    pad = m => String(m).padStart(2, "0"),
    mid = x => (+x.m ? slnDay(k, `${W && +x.m < 7 ? k + 1 : k}-${pad(+x.m)}-15`) : null),
    ev = [];
  if (!o) return ev;
  if (unit === "d")
    Object.entries(o.p).forEach(([id, stays]) =>
      stays.forEach(x => {
        if (x.dl && x.dl.length) x.dl.forEach(d => ev.push({ t: slnDay(k, d.t), n: 1, id, x, iso: d.t }));
        else if (+x.d > 0) ev.push({ t: mid(x), n: +x.d, id, x });
      })
    );
  else if (unit === "c")
    (o.c || []).forEach(({ r, i }) => {
      const v = visits[r.id],
        iso =
          v.hd && v.hd[i]
            ? hikeDates(v.hd[i])
                .filter(x => x.startsWith(String(k)))
                .sort()[0]
            : "",
        x = v.stays.find(x => +x.y === k && +x.m);
      ev.push({ t: iso ? slnDay(k, iso) : x ? mid(x) : null, n: 1, id: r.id, i, iso, x: iso ? null : x });
    });
  else
    Object.entries(o.p).forEach(([id, stays]) => {
      const all = W ? stays : ((visits[id] || {}).stays || []).filter(x => +x.y === k),
        x = all.filter(x => +x.m).sort((a, b) => mid(a) - mid(b))[0];
      ev.push({ t: x ? mid(x) : null, n: 1, id, x });
    });
  return ev;
}
function stLine() {
  const host = $("stats").querySelector(".sline");
  if (!host || !STM || STM.sel == null) return;
  const W = MODE === "w",
    sel = STM.sel,
    o = (W ? STM.SE : STM.YE)[sel],
    unit = W ? (Object.values(o.p).some(a => a.some(x => +x.d > 0)) ? "d" : "r") : o.n ? "c" : "m",
    today = new Date(),
    iso = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0"),
    now = (W ? (today.getMonth() >= 6 ? today.getFullYear() : today.getFullYear() - 1) : today.getFullYear()) === sel ? slnDay(sel, iso) : null;
  const lines = [sel - 1, sel].map(k => ({ k, ev: slnEvents(k, unit) })).filter(l => l.ev.length);
  if (!lines.some(l => l.k === sel)) return void (host.innerHTML = "");
  let a = W ? slnDay(sel, sel + "-11-01") : 0,
    b = W ? slnDay(sel, sel + 1 + "-04-30") : slnDay(sel, sel + "-12-31");
  lines.forEach(l =>
    l.ev.forEach(e => {
      if (e.t === null) return;
      a = Math.min(a, e.t);
      b = Math.max(b, e.t);
    })
  );
  lines.forEach(l => {
    const pts = new Map();
    l.ev
      .map(e => ({ ...e, t: e.t === null ? a : e.t }))
      .sort((x, y) => x.t - y.t)
      .forEach(e => (pts.get(e.t) || pts.set(e.t, []).get(e.t)).push(e));
    let sum = 0;
    l.pts = [...pts].map(([t, ev]) => ({ t, ev, sum: (sum += ev.reduce((q, e) => q + e.n, 0)) }));
    l.total = sum;
    l.end = l.k === sel && now !== null ? Math.max(a, now, l.pts[l.pts.length - 1].t) : b;
    b = Math.max(b, l.end);
  });
  const w = host.clientWidth || 362,
    L = 4,
    Rg = 40,
    T = 14,
    B = 20,
    max = Math.max(1, ...lines.map(l => l.total)),
    X = t => L + ((t - a) / (b - a)) * (w - L - Rg),
    Y = v => T + (1 - v / max) * (SLN_H - T - B),
    path = l => {
      let d = `M${X(a).toFixed(1)} ${Y(0).toFixed(1)}`;
      l.pts.forEach(p => (d += `H${X(p.t).toFixed(1)}V${Y(p.sum).toFixed(1)}`));
      return d + `H${X(l.end).toFixed(1)}`;
    };
  const months = [];
  for (let m = new Date(Date.UTC(sel, W ? 6 : 0, 1 + a)); ; m.setUTCMonth(m.getUTCMonth() + 1, 1)) {
    const t = slnDay(sel, m.toISOString().slice(0, 8) + "01");
    if (t > b) break;
    if (t >= a) months.push({ t, m: m.getUTCMonth() });
  }
  const cur = lines.find(l => l.k === sel),
    name = k => (W ? k + "/" + String(k + 1).slice(2) : String(k)),
    UNIT = { d: "dni narastająco", r: "ośrodki narastająco", c: "cele narastająco", m: "miejsca narastająco" };
  SLN = { lines, X, Y, a, b, unit, sel };
  host.innerHTML = `<div class="sln-k">${lines
    .slice()
    .reverse()
    .map(l => `<span class="${l.k === sel ? "on" : ""}"><i></i>${name(l.k)}</span>`)
    .join("")}<em>${tr(UNIT[unit])}</em></div><svg width="${w}" height="${SLN_H}" role="img" aria-label="${tr(UNIT[unit])}: ${cur.total}">${months
    .filter((x, i) => months.length < 9 || !(i % 2))
    .map(x => `<text x="${X(x.t).toFixed(1)}" y="${SLN_H - 4}">${new Date(2000, x.m, 1).toLocaleDateString(LOC(), { month: "short" }).replace(".", "")}</text>`)
    .join("")}<line x1="${L}" x2="${w - L}" y1="${Y(0)}" y2="${Y(0)}"/>${lines
    .map(l => `<path class="${l.k === sel ? "cur" : "old"}" d="${path(l)}"/>`)
    .join(
      ""
    )}<circle class="hit" r="5" cx="-20" cy="-20"/><circle class="end" r="6" cx="${X(cur.end)}" cy="${Y(cur.total)}"/><text class="num" x="${X(cur.end) + 10}" y="${Y(cur.total) + 6}">${cur.total}</text></svg><div class="sln-v"></div>`;
  host.querySelector("svg").onclick = slnTap;
}
/* stuknięcie w wykres: najbliższy punkt tej linii, przy której jest palec, i lista jego wizyt pod spodem (bez przerysowania statów) */
function slnTap(e) {
  const box = this.getBoundingClientRect(),
    x = e.clientX - box.left,
    y = e.clientY - box.top,
    { X, Y, unit } = SLN,
    at = l => {
      const past = l.pts.filter(p => X(p.t) <= x);
      return Y(past.length ? past[past.length - 1].sum : 0);
    },
    l = SLN.lines.slice().sort((p, q) => Math.abs(at(p) - y) - Math.abs(at(q) - y))[0],
    p = l.pts.slice().sort((p, q) => Math.abs(X(p.t) - x) - Math.abs(X(q.t) - x))[0],
    dot = this.querySelector(".hit");
  dot.setAttribute("cx", X(p.t));
  dot.setAttribute("cy", Y(p.sum));
  const rows = new Map();
  p.ev.forEach(ev => {
    const key = unit === "c" ? ev.id + "|" + ev.i : ev.id,
      r = rows.get(key);
    if (r) r.n += ev.n;
    else rows.set(key, { ...ev });
  });
  this.parentNode.querySelector(".sln-v").innerHTML = [...rows.values()]
    .slice(0, 4)
    .map(ev => {
      const r = byId[ev.id];
      if (!r) return "";
      const hk = unit === "c" ? r.hikes[ev.i] : null,
        when = ev.iso
          ? new Date(ev.iso + "T12:00:00").toLocaleDateString(LOC(), { day: "numeric", month: "short", year: "numeric" })
          : ev.x && +ev.x.m
            ? `${tr(MONTHS[+ev.x.m - 1])} ${ev.x.y}`
            : tr("bez miesiąca");
      return `<button type="button" class="smt-li rkl" data-id="${esc(r.id)}"${hk ? ` data-hi="${ev.i}"` : ""}><span><b>${esc(hk ? hk.n : sname(r))}</b><small>${hk ? esc(sname(r)) + " · " : ""}${when}</small></span>${unit === "d" ? `<i>${ev.n} ${tr(plur(ev.n, "dzień", "dni", "dni"))}</i>` : ""}</button>`;
    })
    .join("");
}

/* ---------- Rankingi ---------- */
const rkKinds = () =>
  MODE === "w"
    ? [
        [
          ["cr", "Najlepsze"],
          ["cv", "Popularne"],
          ["cp", "Planowane"],
          ["cf", "Trasy"]
        ],
        [
          ["cn", "Najwięcej ocen"],
          ["ck", "Najwięcej km jednego dnia"],
          ["cpl", "Polskie ośrodki"]
        ]
      ]
    : [
        [
          ["ch", "Najlepsze"],
          ["cv", "Popularne"],
          ["cp", "Planowane"]
        ],
        [
          ...(HUBRATE
            ? [
                ["cr", "Najwyżej oceniane miejsca"],
                ["cn", "Najwięcej ocen miejsc"]
              ]
            : []),
          ["chn", "Najwięcej ocen szlaków"],
          ["cs", "Szarlotki (ranking ogólny)"],
          ["cpl", "Polskie szlaki"]
        ]
      ];

/* pozycje rankingu: {n: nazwa, sub, val, id, hi, vis}; kolejność i liczby jak dotąd (ranking społeczności) */
function rkData(pick) {
  const W = MODE === "w",
    cm = COM[MODE],
    wait = { wait: 1 },
    msg = t => ({ msg: t }),
    out = (L, empty, all) => (L.length ? { L: all ? L : L.slice(0, 50) } : { msg: empty }),
    pl = x => x + " " + plur(x, "osoba", "osoby", "osób"),
    star = a => "★ " + fmtAvg(a),
    cc = r => r.c.split(",")[0],
    seen = id => !RO && isVis(id),
    place = (r, val, sub) => ({
      n: sname(r),
      sub: sub ?? [mrest(r), cname(cc(r))].filter(Boolean).map(esc).join(" · "),
      at: mrest(r),
      val,
      id: r.id,
      vis: seen(r.id)
    }),
    hike = (x, val) => ({
      n: x.h.n,
      sub: esc(sname(x.r)),
      val,
      id: x.r.id,
      hi: x.i,
      vis: !RO && !!(visits[x.r.id] && visits[x.r.id].done && visits[x.r.id].done[x.i])
    }),
    hikes = (src, ok) => {
      const L = [];
      R.forEach(r => {
        const m = src[r.id] || {};
        Object.keys(m).forEach(i => {
          if (r.hikes[i] && !r.hikes[i].del && ok(m[i], r)) L.push({ h: r.hikes[i], i, r, ...m[i] });
        });
      });
      return L;
    },
    rr = RATE[MODE] || {},
    rated = () => R.filter(r => rr[r.id] && rr[r.id].n > 0);
  if (pick === "cf") {
    if (!PSF.done) return wait;
    const L = Object.entries(PSF.n)
      .map(([k, n]) => {
        const r = psResort(k),
          p = k.split("|");
        if (!r || !(n > 0)) return null;
        const nr = p.length === 3 ? PS_NAMES[k] || p[1] : "",
          name = !nr ? "Trasa bez numeru i nazwy" : psIsNum(nr) ? "Trasa " + nr : nr;
        return {
          n: name,
          at: sname(r) /* numer trasy bez ośrodka nic nie mówi: na podium dopisujemy ośrodek */,
          sub: (p.length === 3 ? `<i class="rkps ps${p[2]}"></i>` : "") + esc(sname(r)),
          val: `${n} ${IC.heart}`,
          id: r.id,
          vis: seen(r.id),
          c: n
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, "pl"));
    return out(L, "Jeszcze nikt nie dodał ulubionych tras.");
  }
  if (!cm) return wait;
  if (pick === "ck") {
    if (!COMK) return wait;
    if (COMK.err) return msg("Ten ranking wymaga uruchomienia pliku social13.sql w Supabase.");
    return out(
      COMK.filter(x => byId[x.pid])
        .sort((a, b) => b.km - a.km)
        .map(x => place(byId[x.pid], Math.round(x.km * 10) / 10 + " km")),
      "Jeszcze nikt nie ma zapisanych km z jednego dnia."
    );
  }
  if (cm.err) return msg("Ranking społeczności nie jest jeszcze włączony. Właściciel apki musi uruchomić plik SQL w Supabase.");
  if (pick === "cpl") {
    const PL = R.filter(r => cc(r) === "PL");
    if (W) {
      const q = r => (rr[r.id] && rr[r.id].n ? rr[r.id].a : 0),
        p = r => (cm[r.id] && cm[r.id].v) || 0;
      return out(
        PL.filter(r => q(r) || p(r))
          .sort((a, b) => q(b) - q(a) || p(b) - p(a))
          .map(r => place(r, q(r) ? star(q(r)) : "–", pl(p(r)))),
        "Jeszcze nikt nie zaznaczył polskich ośrodków.",
        true
      );
    }
    return out(
      hikes(RATEH, (m, r) => cc(r) === "PL" && m.n > 0)
        .sort((a, b) => b.a - a.a || b.n - a.n)
        .map(x => hike(x, `${star(x.a)} <small>(${x.n})</small>`)),
      "Jeszcze nikt nie ocenił polskich szlaków.",
      true
    );
  }
  if ((pick === "cv" || pick === "cp") && !W && comKind[pick] === "h") {
    const k = pick === "cv" ? "v" : "p",
      o = k === "v" ? "p" : "v";
    if (!COMH) return wait;
    if (COMH.err) return msg("Ranking szlaków wymaga uruchomienia pliku social10.sql w Supabase.");
    return out(
      hikes(COMH, m => m[k] > 0)
        .sort((a, b) => b[k] - a[k] || b[o] - a[o] || a.h.n.localeCompare(b.h.n, "pl"))
        .map(x => hike(x, pl(x[k]))),
      k === "v" ? "Jeszcze nikt nie odhaczył tu szlaków." : "Jeszcze nikt nie zaplanował tu szlaków."
    );
  }
  if (pick === "cv" || pick === "cp") {
    const k = pick === "cv" ? "v" : "p",
      o = k === "v" ? "p" : "v";
    return out(
      R.filter(r => cm[r.id] && cm[r.id][k] > 0)
        .sort((a, b) => cm[b.id][k] - cm[a.id][k] || cm[b.id][o] - cm[a.id][o] || a.n.localeCompare(b.n, "pl"))
        .map(r => place(r, pl(cm[r.id][k]))),
      k === "v" ? "Jeszcze nikt nie zaznaczył tu odwiedzin." : "Jeszcze nikt nie dodał tu planów."
    );
  }
  if (pick === "cr")
    return out(
      rated()
        .sort((a, b) => rr[b.id].a - rr[a.id].a || rr[b.id].n - rr[a.id].n)
        .map(r => place(r, `${star(rr[r.id].a)} <small>(${rr[r.id].n})</small>`)),
      "Jeszcze nikt nie ocenił miejsc."
    );
  if (pick === "cn")
    return out(
      rated()
        .sort((a, b) => rr[b.id].n - rr[a.id].n || rr[b.id].a - rr[a.id].a)
        .map(r => place(r, `${rr[r.id].n} <small>(${star(rr[r.id].a)})</small>`)),
      "Jeszcze nikt nie ocenił miejsc."
    );
  if (pick === "cs") {
    if (!COMP) return wait;
    if (COMP.err) return msg("Ranking szarlotek wymaga uruchomienia pliku SQL w Supabase.");
    return out(
      COMP.slice()
        .sort((a, b) => (a.a == null) - (b.a == null) || (b.a || 0) - (a.a || 0) || b.nr - a.nr || b.ate - a.ate || a.n.localeCompare(b.n, "pl"))
        .map(x => ({
          n: x.n,
          sub: `${byId[x.pid] ? esc(sname(byId[x.pid])) + " · " : ""}<span>jadło: ${x.ate}</span>`,
          val: x.a == null ? "<small>bez ocen</small>" : `${star(x.a)} <small>(${x.nr})</small>`,
          vis: !RO && !!(visits[x.pid] && visits[x.pid].sz && visits[x.pid].sz[x.n])
        })),
      "Jeszcze nikt nie zaznaczył szarlotki.",
      true
    );
  }
  const L = hikes(RATEH, m => m.n > 0);
  return pick === "chn"
    ? out(
        L.sort((a, b) => b.n - a.n || b.a - a.a).map(x => hike(x, `${x.n} <small>(${star(x.a)})</small>`)),
        "Jeszcze nikt nie ocenił szlaków."
      )
    : out(
        L.sort((a, b) => b.a - a.a || b.n - a.n).map(x => hike(x, `${star(x.a)} <small>(${x.n})</small>`)),
        "Jeszcze nikt nie ocenił szlaków."
      );
}

const RKP_H = 264,
  RKP_TOP = 120;
/* podium: trzy szczyty (2., 1., 3.), wysokość = miejsce, podpis nad szczytem */
function rkPodium() {
  const host = $("comrank").querySelector(".rks-art");
  if (!host) return;
  const cw = host.clientWidth,
    W = Math.round(cw || 390),
    T = host._top || [],
    ord = [1, 0, 2].filter(i => T[i]),
    vals = ord.map(i => [10, 7.4, 5.6][i]);
  host._cw = cw;
  host.innerHTML =
    granSvg(ord.length ? vals : [7.4, 10, 5.6], { m: MODE, W, H: RKP_H, top: RKP_TOP, seed: 8 }) +
    `<div class="rks-pk">${ord
      .map((i, k) => {
        const x = T[i],
          y = RKP_H - (RKP_H - RKP_TOP) * (0.34 + (0.66 * vals[k]) / 10); /* jak yOf w granSvg */
        return `<button type="button"${x.id ? ` data-id="${esc(x.id)}"` : ""}${x.hi != null ? ` data-hi="${x.hi}"` : ""}><span class="rks-lab" style="bottom:${Math.round(RKP_H - y + 3)}px"><b>${esc(x.n)}</b>${x.at ? `<em>${esc(x.at)}</em>` : ""}<span>${x.val}${x.vis ? ` <span class="rkok" role="img" aria-label="Byłeś tu">${IC.check}</span>` : ""}</span></span><i>${i + 1}</i></button>`;
      })
      .join("")}</div>`;
}

function renderRank() {
  const el = $("comrank");
  if (!el || !$("v-ranking").classList.contains("on")) return;
  const W = MODE === "w",
    md = MODE,
    ok = !!(SBC && store && store.sb),
    [main, extra] = rkKinds(),
    all = main.concat(extra);
  if (!all.some(k => k[0] === RKSEL[md])) RKSEL[md] = main[0][0];
  const pick = RKSEL[md],
    other = extra.find(k => k[0] === pick);
  if (ok) {
    loadCommunity();
    loadRatings();
    if (pick === "cf") {
      const first = !PSF.done;
      psCounts().then(() => first && PSF.done && renderRank());
    }
  }
  const d = ok ? rkData(pick) : { msg: "Brak połączenia" },
    L = d.L || [],
    key = "c" + md + pick,
    rows = (RKOPEN[key] ? L : L.slice(0, 10)).slice(3);
  const row = (x, k) => {
    const tag = x.id ? "button" : "div";
    return `<${tag}${x.id ? ` type="button" data-id="${esc(x.id)}"` : ""}${x.hi != null ? ` data-hi="${x.hi}"` : ""} class="rkrow"><span class="rkn">${k + 4}</span><span class="rkt"><b>${esc(x.n)}</b><small>${x.sub}</small></span>${x.vis ? `<span class="rkok" role="img" aria-label="Byłeś tu">${IC.check}</span>` : ""}<span class="rkv">${x.val}</span></${tag}>`;
  };
  const v = $("v-ranking"),
    y = v.scrollTop;
  el.innerHTML = `<div class="rks rks-${md}"><div class="rks-art"></div>${
    ok
      ? `<div class="rks-kinds">${main
          .map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="${k === pick}"><span>${l}</span></button>`)
          .join(
            ""
          )}<label class="rks-more${other ? " on" : ""}"><span>${IC.chev}</span><select id="rkx" aria-label="Więcej rankingów"><option value="" disabled${other ? "" : " selected"}>Więcej rankingów</option>${extra
          .map(([k, l]) => `<option value="${k}"${k === pick ? " selected" : ""}>${l}</option>`)
          .join("")}</select></label></div>`
      : ""
  }</div>
  <div class="rks-body">${other ? `<h2 class="st-t">${other[1]}</h2>` : ""}${
    ok && !W && (pick === "cv" || pick === "cp")
      ? `<div class="seg" id="rkkind"><button data-k="h" class="${comKind[pick] === "h" ? "on" : ""}">Szlaki</button><button data-k="p" class="${comKind[pick] === "h" ? "" : "on"}">Miejsca</button></div>`
      : ""
  }${d.wait ? `<div class="rks-msg">${skel(6)}</div>` : d.msg ? `<div class="rks-msg">${d.msg}</div>` : rows.map(row).join("") + rkMoreBtn(key, L.length)}</div>`;
  el.querySelector(".rks-art")._top = L.slice(0, 3);
  rkPodium();
  v.scrollTop = y;
}

$("comrank").addEventListener("click", e => {
  const k = e.target.closest("[data-kind]");
  if (k) {
    RKSEL[MODE] = k.dataset.kind;
    renderRank();
    return;
  }
  const s = e.target.closest("#rkkind button");
  if (s) {
    comKind[RKSEL[MODE]] = s.dataset.k;
    renderRank();
    return;
  }
  const m = e.target.closest("[data-rkmore]");
  if (m) {
    RKOPEN[m.dataset.rkmore] = !RKOPEN[m.dataset.rkmore];
    renderRank();
    return;
  }
  rkOpen(e.target.closest("[data-id]"));
});
$("comrank").addEventListener("change", e => {
  if (e.target.id !== "rkx" || !e.target.value) return;
  RKSEL[MODE] = e.target.value;
  renderRank();
});
/* rysunki mają szerokość ekranu: po pokazaniu zakładki albo zmianie rozmiaru okna rysujemy je na nowo */
if (window.ResizeObserver) {
  new ResizeObserver(() => {
    const h = $("stats").querySelector(".smt-scroll");
    if (h && h.clientWidth && STM && h.clientWidth !== STM.cw) {
      stMountain();
      stLine();
    }
  }).observe($("stats"));
  new ResizeObserver(() => {
    const h = $("comrank").querySelector(".rks-art");
    if (h && h.clientWidth && h.clientWidth !== h._cw) rkPodium();
  }).observe($("comrank"));
}
