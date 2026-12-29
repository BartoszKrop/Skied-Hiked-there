/* ===== dni na nartach zjazd po zjeździe: zapis (telefon, potem konto), lista dni, zapis dnia i rekordy (docs/nagrywanie.md) ===== */
const SKD_KEY = "skibeen.skid",
  SKD = { pulled: "", f: "all", shut: {} };
/* wiersz dnia: {place, day, src, t0, t1, lifts, runs:[{s,d,m,dr,v,e0,e1,k}], breaks:[{a,b,hand}], rec (id śladu w telefonie), up (do wysłania), own} */
const skdRaw = () => {
    try {
      return JSON.parse(localStorage.getItem(SKD_KEY)) || [];
    } catch (e) {
      return [];
    }
  },
  skdPut = L => {
    try {
      localStorage.setItem(SKD_KEY, JSON.stringify(L));
    } catch (e) {}
  },
  skdOwn = () => (store && store.uid) || "",
  skdKey = r => r.own + "|" + r.place + "|" + r.day,
  /* moje dni; dni zapisane bez konta przechodzą na konto po zalogowaniu */
  skdAll = () => skdRaw().filter(r => (!r.own || r.own === skdOwn()) && !r.del),
  skdDay = (id, day) => skdAll().find(r => r.place === id && r.day === day),
  skdSum = r => ({
    n: r.runs.length,
    km: r.runs.reduce((s, x) => s + x.m, 0) / 1000,
    dr: r.runs.reduce((s, x) => s + (x.dr || 0), 0),
    vm: r.runs.reduce((s, x) => Math.max(s, x.v || 0), 0)
  }),
  skdHm = t => new Date(t * 1000).toTimeString().slice(0, 5),
  skdNum = (x, d = 1) => x.toFixed(d).replace(".", LANG === "en" ? "." : ",");
/* policzone nagranie → wiersz dnia; czasy w sekundach od epoki */
function skdFromDay(m, o, place, day) {
  const t0 = Math.round(m.t0 / 1000),
    r1 = x => Math.round(x * 10) / 10,
    runs = o.D.map(d => ({
      s: t0 + Math.round(d.t0),
      d: Math.max(1, Math.round(d.t1 - d.t0)),
      m: Math.round(d.m),
      dr: d.drop === null ? null : Math.round(d.drop),
      v: r1(d.vm),
      e0: o.E ? Math.round(o.E[d.a]) : null,
      e1: o.E ? Math.round(o.E[d.b]) : null,
      k: (d.runs || []).map(z => z.o.k)
    }));
  return {
    place,
    day,
    src: m.src || "nr",
    t0,
    t1: t0 + Math.round(o.P[o.P.length - 1][2]),
    lifts: o.U.filter(u => !u.down).length,
    runs,
    breaks: nrBreaks(o.P, o.U, m).map(b => ({ a: t0 + Math.round(b.a), b: t0 + Math.round(b.b), hand: b.hand ? 1 : 0 })),
    rec: m.id
  };
}
/* drugie nagranie tego samego dnia dokłada zjazdy; to samo nagranie (albo ten sam ślad z importu) podmienia */
function skdSave(row) {
  const L = skdRaw(),
    own = skdOwn(),
    i = L.findIndex(r => r.place === row.place && r.day === row.day && (!r.own || r.own === own)),
    old = i >= 0 && !L[i].del ? L[i] : null;
  let out = { ...row, own, up: 1 };
  if (old) {
    const hit = (x, y) => Math.min(x.s + x.d, y.s + y.d) - Math.max(x.s, y.s) > 0.5 * Math.min(x.d, y.d),
      rest = old.runs.filter(x => !row.runs.some(y => hit(x, y)));
    if (rest.length) {
      out.runs = [...rest, ...row.runs].sort((a, b) => a.s - b.s);
      out.breaks = [...old.breaks.filter(b => b.b <= row.t0 || b.a >= row.t1), ...row.breaks].sort((a, b) => a.a - b.a);
      out.lifts = old.lifts + row.lifts;
      out.t0 = Math.min(old.t0, row.t0);
      out.t1 = Math.max(old.t1, row.t1);
    }
  }
  if (i >= 0) L[i] = out;
  else L.push(out);
  skdPut(L);
  skdSync();
  return old;
}
/* po usunięciu importu znikają też jego zjazdy */
function skdPrune() {
  skdAll()
    .filter(r => r.src === "gpx" && !((wVisits[r.place] || {}).stays || []).some(s => (s.dl || []).some(x => x.t === r.day)))
    .forEach(r => skdRestore(r.place, r.day, null));
}
/* przywraca stan sprzed zapisu („Cofnij”) */
function skdRestore(place, day, old) {
  const L = skdRaw(),
    i = L.findIndex(r => r.place === place && r.day === day && r.own === skdOwn());
  if (i < 0) return;
  L[i] = old ? { ...old, up: 1 } : { ...L[i], del: 1, up: 1 };
  skdPut(L);
  skdSync();
}
/* wysyła niewysłane i raz na sesję pobiera z konta; bez tabeli albo sieci wszystko zostaje w telefonie */
async function skdSync() {
  const uid = skdOwn();
  if (!store || !store.sb || !uid || skdSync.busy) return false;
  skdSync.busy = true;
  let got = false;
  try {
    const T = () => store.sb.from("ski_days");
    if (SKD.pulled !== uid) {
      const r = await T().select("*");
      if (r.error) return false;
      const L = skdRaw(),
        mine = new Map(L.filter(x => !x.own || x.own === uid).map(x => [x.place + "|" + x.day, x]));
      (r.data || []).forEach(q => {
        const have = mine.get(q.place_id + "|" + q.day);
        if (have && have.up) return;
        const row = {
          place: q.place_id,
          day: q.day,
          src: q.src,
          t0: q.t0,
          t1: q.t1,
          lifts: q.lifts,
          runs: q.runs || [],
          breaks: q.breaks || [],
          own: uid
        };
        if (have) Object.assign(have, row);
        else (L.push(row), (got = true));
      });
      skdPut(L);
      SKD.pulled = uid;
    }
    for (const x of skdRaw().filter(x => x.up && (!x.own || x.own === uid))) {
      const r = x.del
        ? await T().delete().eq("user_id", uid).eq("place_id", x.place).eq("day", x.day)
        : await T().upsert(
            { user_id: uid, place_id: x.place, day: x.day, src: x.src, t0: x.t0, t1: x.t1, lifts: x.lifts, runs: x.runs, breaks: x.breaks },
            { onConflict: "user_id,place_id,day" }
          );
      if (r.error) break;
      const L = skdRaw(),
        i = L.findIndex(y => y.place === x.place && y.day === x.day && y.own === x.own);
      if (i < 0) continue;
      if (x.del) L.splice(i, 1);
      else L[i] = { ...x, own: uid, up: 0 };
      skdPut(L);
    }
  } catch (e) {
    console.warn("ski_days:", e);
  } finally {
    skdSync.busy = false;
  }
  return got;
}
/* dni w ośrodku: z nagrań i importu (ze zjazdami) oraz same sumy z dawnego importu */
function skdList(id) {
  const M = new Map();
  ((wVisits[id] && wVisits[id].stays) || []).forEach(s => (s.dl || []).forEach(x => M.set(x.t, { place: id, day: x.t, km: x.km, vm: x.vm })));
  skdAll()
    .filter(r => r.place === id)
    .forEach(r => {
      const s = skdSum(r);
      const have = M.get(r.day) || {};
      /* dzień z importu zachowuje swoje km i prędkość */
      M.set(r.day, { place: id, day: r.day, km: have.km || s.km, vm: have.vm || s.vm, t0: r.t0, t1: r.t1, full: 1 });
    });
  return [...M.values()].sort((a, b) => b.day.localeCompare(a.day));
}
const skdSeason = d => {
    const y = +d.slice(0, 4) - (+d.slice(5, 7) < 8 ? 1 : 0);
    return String(y).slice(2) + "/" + String(y + 1).slice(2);
  },
  skdRow = x =>
    `<${x.full ? `button type="button" data-skd="${esc(x.place)}|${x.day}"` : "div"} class="skdn"><b>${x.day.slice(8)}.${x.day.slice(5, 7)}</b><span>${x.t0 ? `${skdHm(x.t0)}–${skdHm(x.t1)}` : ""}</span><b>${skdNum(+x.km || 0)} km</b><b>${x.vm ? Math.round(x.vm) + " km/h" : ""}</b></${x.full ? "button" : "div"}>`;
function skdListHtml(L) {
  if (SKD.f === "all") return L.map(skdRow).join("");
  const G = new Map();
  L.forEach(x => {
    const k = SKD.f === "season" ? skdSeason(x.day) : x.day.slice(0, 4);
    (G.get(k) || G.set(k, []).get(k)).push(x);
  });
  return [...G]
    .map(([k, l], i) => {
      const open = SKD.shut[k] === undefined ? i === 0 : !SKD.shut[k];
      return `<button type="button" class="skgr" data-skg="${k}" aria-expanded="${open}"><b>${k}</b><span>${l.length} ${tr(plur(l.length, "dzień", "dni", "dni"))} · ${skdNum(
        l.reduce((s, x) => s + (+x.km || 0), 0),
        0
      )} km</span></button>${open ? l.map(skdRow).join("") : ""}`;
    })
    .join("");
}
/* karta ośrodka: trzy widoki tych samych dni obok siebie */
function skdDaysHtml(id) {
  if (MODE !== "w" || RO) return "";
  skdSync().then(got => got && curId === id && renderSheet());
  const L = skdList(id);
  if (!L.length) return "";
  return `<div class="skbox" data-skbox="${esc(id)}"><h4 class="nrh4">${tr("Dni na nartach")} <small>${L.length}</small></h4><div class="skf">${[
    ["all", "Wszystkie"],
    ["season", "Sezony"],
    ["year", "Lata"]
  ]
    .map(([k, n]) => `<button type="button" data-skf="${k}" aria-pressed="${SKD.f === k}">${tr(n)}</button>`)
    .join("")}</div><div class="skl">${skdListHtml(L)}</div></div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-skf],[data-skg],[data-skd]");
  if (!b) return;
  if (b.dataset.skd) {
    const [id, day] = b.dataset.skd.split("|");
    return skdOpen(id, day);
  }
  const box = b.closest("[data-skbox]");
  if (!box) return;
  if (b.dataset.skf) ((SKD.f = b.dataset.skf), (SKD.shut = {}));
  else SKD.shut[b.dataset.skg] = b.getAttribute("aria-expanded") === "true";
  box.querySelectorAll("[data-skf]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.skf === SKD.f)));
  box.querySelector(".skl").innerHTML = skdListHtml(skdList(box.dataset.skbox));
});
/* ---------- zapis dnia: liczby, Wykres albo Mapa, czas dnia, zjazdy i przerwy ---------- */
const skdSpeedCol = v => (v < 20 ? "#3b82f6" : v < 35 ? "#22b07d" : v < 50 ? "#e8a93a" : "#e5484d");
/* grań dnia: wyciąg w górę (przerywana), zjazd w dół, przerwa płasko */
function skdChart(r, sel) {
  const R = r.runs.filter(x => x.e0 !== null);
  if (!R.length) return `<p class="small">${tr("Brak wysokości, więc nie ma wykresu.")}</p>`;
  const lo = Math.min(...R.map(x => x.e1)),
    hi = Math.max(...R.map(x => x.e0)),
    X = t => 6 + (348 * (t - r.t0)) / Math.max(1, r.t1 - r.t0),
    Y = e => 118 - (100 * (e - lo)) / Math.max(1, hi - lo),
    f = n => n.toFixed(1);
  let up = "",
    prev = [X(r.t0), Y(R[0].e1)],
    out = "";
  r.runs.forEach((x, i) => {
    if (x.e0 === null) return;
    const a = [X(x.s), Y(x.e0)],
      b = [X(x.s + x.d), Y(x.e1)];
    up += `M${f(prev[0])} ${f(prev[1])}L${f(a[0])} ${f(a[1])}`;
    out += `<g data-run="${i}" class="${i === sel ? "on" : ""}"><path class="hit" d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"/><path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"/></g>`;
    prev = b;
  });
  return `<svg class="skch" viewBox="0 0 360 136" role="img" aria-label="${tr("Wykres dnia")}"><path class="up" d="${up}"/>${out}<text x="6" y="133">${skdHm(r.t0)}</text><text x="354" y="133" text-anchor="end">${skdHm(r.t1)}</text><text x="6" y="11">${hi} m</text></svg>`;
}
/* mapa dnia ze śladu w telefonie: wybrany zjazd kolorami prędkości, reszta szara */
function skdMapSvg(r, P, sel) {
  if (!P || P.length < 2) return `<p class="small">${tr("Ślad tego dnia jest tylko w telefonie, na którym go nagrano.")}</p>`;
  const kx = Math.cos((P[0][1] * Math.PI) / 180),
    xs = P.map(q => q[0] * kx),
    ys = P.map(q => -q[1]),
    x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    w = Math.max(...xs) - x0 || 1e-4,
    h = Math.max(...ys) - y0 || 1e-4,
    k = Math.min(340 / w, 240 / h),
    XY = i => `${(10 + (340 - w * k) / 2 + (xs[i] - x0) * k).toFixed(1)} ${(10 + (240 - h * k) / 2 + (ys[i] - y0) * k).toFixed(1)}`,
    t0 = Math.round(r.recT0 / 1000),
    run = r.runs[sel];
  let grey = "",
    col = "";
  for (let i = 1; i < P.length; i++) {
    if (nrIs(P[i])) continue;
    const seg = `M${XY(i - 1)}L${XY(i)}`,
      t = t0 + P[i][2];
    if (run && t > run.s && t <= run.s + run.d + 1) col += `<path d="${seg}" stroke="${skdSpeedCol(nrV(P[i - 1], P[i]) * 3.6)}"/>`;
    else grey += seg;
  }
  return `<svg class="skmap" viewBox="0 0 360 260" role="img" aria-label="${tr("Mapa dnia")}"><path class="g" d="${grey}"/>${col}</svg><div class="skleg">${[
    0, 20, 35, 50
  ]
    .map((v, i) => `<span><i style="background:${skdSpeedCol(v)}"></i>${["<20", "20–35", "35–50", "50+"][i]} km/h</span>`)
    .join("")}</div>`;
}
/* na co poszedł dzień */
function skdSplit(r) {
  const ride = r.runs.reduce((s, x) => s + x.d, 0),
    brk = r.breaks.reduce((s, b) => s + b.b - b.a, 0),
    rest = Math.max(0, r.t1 - r.t0 - ride - brk),
    all = ride + brk + rest || 1;
  const P = [
    ["Jazda", ride, "var(--accent)"],
    ["Wyciągi i postoje", rest, "var(--line)"],
    ["Przerwa", brk, "#e8a93a"]
  ].filter(p => p[1] > 0);
  return `<div class="skbar">${P.map(p => `<i style="flex:${p[1] / all};background:${p[2]}"></i>`).join("")}</div><div class="skleg">${P.map(p => `<span><i style="background:${p[2]}"></i>${tr(p[0])} ${nrMin(Math.round(p[1] / 60))}</span>`).join("")}</div>`;
}
function skdRunName(x) {
  const k = x.k[0];
  return k ? nrRunTitle(k).t : tr("Zjazd poza trasami");
}
async function skdOpen(id, day) {
  const r = skdDay(id, day),
    p = byIdW[id];
  if (!r) return;
  const rec = r.rec && (await nrList().catch(() => [])).find(x => x.id === r.rec),
    P = rec ? await nrPts(r.rec).catch(() => null) : null;
  r.recT0 = rec ? rec.t0 : 0;
  const names = new Map((await psRuns(p).catch(() => [])).map(q => [q.k, psTitle(q)]));
  let tab = "chart",
    sel = 0;
  r.runs.forEach((x, i) => x.v > r.runs[sel].v && (sel = i));
  const S = skdSum(r),
    name = x => names.get(x.k[0]) || skdRunName(x),
    items = [...r.runs.map((x, i) => ({ t: x.s, x, i })), ...r.breaks.map(b => ({ t: b.a, b }))].sort((a, b) => a.t - b.t);
  rtFrame(
    p ? p.n : tr("Dzień na nartach"),
    `${day.slice(8)}.${day.slice(5, 7)}.${day.slice(0, 4)} · ${skdHm(r.t0)}–${skdHm(r.t1)}`,
    `<div class="rtnum skn4"><span><b>${S.n}</b><small>${tr(plur(S.n, "zjazd", "zjazdy", "zjazdów"))}</small></span><span><b>${skdNum(S.km)}</b><small>km</small></span><span><b>${Math.round(S.vm)}</b><small>km/h max</small></span><span><b>${S.dr}</b><small>${tr("m w dół")}</small></span></div>
<div class="skf"><button type="button" data-skt="chart">${tr("Wykres")}</button><button type="button" data-skt="map">${tr("Mapa")}</button></div><div id="skview"></div><div id="skone"></div>${skdSplit(r)}<div class="skruns">${items
      .map(q =>
        q.b
          ? `<div class="skbrk">${tr("Przerwa")} · ${skdHm(q.b.a)}–${skdHm(q.b.b)}</div>`
          : `<button type="button" class="skrun" data-run="${q.i}"><em>${q.i + 1}</em><span><b>${esc(name(q.x))}</b><small>${skdHm(q.x.s)} · ${skdNum(q.x.m / 1000)} km${q.x.dr ? " · " + q.x.dr + " m" : ""}</small></span><b>${Math.round(q.x.v)}<i> km/h</i></b></button>`
      )
      .join("")}</div>`
  );
  $("rtcx").onclick = closeAccount;
  const view = $("skview"),
    card = view.closest(".card"),
    draw = () => {
      const x = r.runs[sel];
      view.innerHTML = tab === "map" ? skdMapSvg(r, P, sel) : skdChart(r, sel);
      $("skone").innerHTML = x
        ? `<div class="skone"><b>${sel + 1}. ${esc(name(x))}</b><div class="rtnum skn4"><span><b>${Math.round(x.v)}</b><small>km/h max</small></span><span><b>${Math.round((x.m / x.d) * 3.6)}</b><small>km/h ${tr("średnio")}</small></span><span><b>${Math.floor(x.d / 60)}:${nrPad(x.d % 60)}</b><small>${tr("czas")}</small></span><span><b>${x.dr == null ? "–" : x.dr}</b><small>${tr("m w dół")}</small></span></div></div>`
        : "";
      card.querySelectorAll("[data-skt]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.skt === tab)));
      card.querySelectorAll(".skrun").forEach(b => b.classList.toggle("on", +b.dataset.run === sel));
    };
  card.addEventListener("click", e => {
    const t = e.target.closest("[data-skt]"),
      n = e.target.closest("[data-run]");
    if (t) tab = t.dataset.skt;
    else if (n) sel = +n.dataset.run;
    else return;
    draw();
  });
  draw();
}
/* ---------- rekordy zjazdów: dodatek dla chętnych, jedna linijka na dole Statów ---------- */
const skdStatRow = () =>
  MODE === "w" && !RO && skdAll().length ? `<button type="button" class="btn skstat" id="skstat">${IC.skis}<span>${tr("Analiza jazdy")}</span></button>` : "";
function skdStats() {
  const D = skdAll(),
    R = D.flatMap(d => d.runs.map(x => ({ x, d })));
  if (!R.length) return;
  const top = f => R.reduce((a, b) => (f(b.x) > f(a.x) ? b : a)),
    S = D.map(d => ({ d, ...skdSum(d) })),
    day = f => S.reduce((a, b) => (f(b) > f(a) ? b : a)),
    lab = d => `${(byIdW[d.place] || {}).n || ""} · ${d.day.slice(8)}.${d.day.slice(5, 7)}.${d.day.slice(2, 4)}`,
    row = (n, v, d) =>
      `<button type="button" class="skrec" data-skd="${esc(d.place)}|${d.day}"><span><b>${tr(n)}</b><small>${esc(lab(d))}</small></span><b>${v}</b></button>`,
    a = top(x => x.v),
    b = top(x => x.m),
    c = day(s => s.n),
    e = day(s => s.dr);
  rtFrame(
    tr("Analiza jazdy"),
    `${D.length} ${tr(plur(D.length, "dzień", "dni", "dni"))} · ${R.length} ${tr(plur(R.length, "zjazd", "zjazdy", "zjazdów"))}`,
    row("Najszybszy zjazd", Math.round(a.x.v) + " km/h", a.d) +
      row("Najdłuższy zjazd", skdNum(b.x.m / 1000) + " km", b.d) +
      row("Najwięcej zjazdów w dniu", c.n, c.d) +
      row("Najwięcej metrów w dół", e.dr + " m", e.d)
  );
  $("rtcx").onclick = closeAccount;
}
document.addEventListener("click", e => e.target.closest("#skstat") && skdStats());
