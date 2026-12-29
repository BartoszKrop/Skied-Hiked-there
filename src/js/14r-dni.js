/* ===== dni na nartach zjazd po zjeździe: zapis (telefon, potem konto), lista dni, zapis dnia i rekordy (docs/nagrywanie.md) ===== */
const SKD_KEY = "skibeen.skid",
  SKD = { pulled: "", f: "all", shut: {} };
/* wiersz dnia: {place, day, src, t0, t1, lifts, runs:[{s,d,w,m,dr,v,e0,e1,k}] (d = jazda, w = stanie w środku), breaks:[{a,b,hand}], recs:[{i,t}] (ślady w telefonie: id i początek w ms; dawniej rec), up (do wysłania), own} */
const skdRaw = () => {
    if (SKD.mem) return JSON.parse(SKD.mem);
    try {
      return JSON.parse(localStorage.getItem(SKD_KEY)) || [];
    } catch (e) {
      return [];
    }
  },
  skdPut = L => {
    const t = JSON.stringify(L);
    try {
      localStorage.setItem(SKD_KEY, t);
      SKD.mem = "";
    } catch (e) {
      SKD.mem = t; // pełna pamięć telefonu: dzień trzyma się w aplikacji, aż poleci na konto
    }
  },
  skdOwn = () => (store && store.uid) || "",
  /* dzień żyje razem z wizytą: po jej usunięciu znika, a „Cofnij” przy wizycie go przywraca */
  skdLive = r =>
    ((wVisits[r.place] || {}).stays || []).some(
      s => (s.dl || []).some(x => x.t === r.day) || (String(s.y) === r.day.slice(0, 4) && (!+s.m || +s.m === +r.day.slice(5, 7)))
    ),
  skdMine = () => skdRaw().filter(r => (!r.own || r.own === skdOwn()) && !r.del),
  /* moje dni; dni zapisane bez konta przechodzą na konto po zalogowaniu */
  skdAll = () => skdMine().filter(skdLive),
  skdEnd = x => x.s + x.d + (x.w || 0),
  skdRecs = r => r.recs || (r.rec ? [{ i: r.rec, t: r.rec }] : []),
  skdDay = (id, day) => skdAll().find(r => r.place === id && r.day === day),
  skdSum = r => ({
    n: r.runs.length,
    km: r.runs.reduce((s, x) => s + x.m, 0) / 1000,
    dr: r.runs.reduce((s, x) => s + (x.dr || 0), 0),
    vm: r.runs.reduce((s, x) => Math.max(s, x.v || 0), 0)
  }),
  skdHm = t => new Date(t * 1000).toTimeString().slice(0, 5),
  skdNum = (x, d = 1) => x.toFixed(d).replace(".", LANG === "en" ? "." : ",");
/* dzień trwa od pierwszego wjazdu albo zjazdu do ostatniego: dojazd i zapomniane „Zakończ” się nie liczą (sekundy śladu) */
function skdSpan(o) {
  const L = [...o.D.map(d => [d.t0, d.t1]), ...o.U.map(u => [o.P[u.a][2], o.P[u.b][2]])];
  return L.length ? [Math.min(...L.map(x => x[0])), Math.max(...L.map(x => x[1]))] : [o.P[0][2], o.P[o.P.length - 1][2]];
}
/* policzone nagranie → wiersz dnia; czasy w sekundach od epoki */
function skdFromDay(m, o, place, day) {
  const t0 = Math.round(m.t0 / 1000),
    span = skdSpan(o),
    r1 = x => Math.round(x * 10) / 10,
    runs = o.D.map(d => ({
      s: t0 + Math.round(d.t0),
      d: Math.max(1, Math.round(d.t1 - d.t0 - (d.stop || 0))),
      ...(d.stop ? { w: Math.round(d.stop) } : null),
      m: Math.round(d.m),
      dr: d.drop === null ? null : Math.round(d.drop),
      v: r1(d.vm),
      e0: o.E ? Math.round(o.E[d.a]) : null,
      e1: o.E ? Math.round(o.E[d.b]) : null,
      k: (d.runs || [])
        .slice()
        .sort((p, q) => q.m - p.m)
        .map(z => z.o.k)
    }));
  return {
    place,
    day,
    src: m.src || "nr",
    t0: t0 + Math.round(span[0]),
    t1: t0 + Math.round(span[1]),
    lifts: o.U.filter(u => !u.down).length,
    runs,
    breaks: nrBreaks(o.P, o.U, m)
      .map(b => ({ a: Math.max(b.a, span[0]), b: Math.min(b.b, span[1]), hand: b.hand ? 1 : 0 }))
      .filter(b => b.b - b.a >= (b.hand ? 1 : NR_BREAK)) // postój po ostatnim zjeździe to już nie przerwa
      .map(b => ({ ...b, a: t0 + Math.round(b.a), b: t0 + Math.round(b.b) })),
    recs: m.id ? [{ i: m.id, t: m.t0 }] : []
  };
}
/* drugie nagranie tego samego dnia dokłada zjazdy; te same zjazdy z nowszego zapisu podmienia */
function skdSave(row) {
  const L = skdRaw(),
    own = skdOwn(),
    i = L.findIndex(r => r.place === row.place && r.day === row.day && (!r.own || r.own === own)),
    old = i >= 0 && !L[i].del ? L[i] : null,
    out = { ...row, own, up: 1 };
  if (old) {
    const hit = (x, y) => Math.min(skdEnd(x), skdEnd(y)) - Math.max(x.s, y.s) > 0.5 * Math.min(x.d, y.d),
      rest = old.runs.filter(x => !row.runs.some(y => hit(x, y)));
    if (rest.length) {
      out.runs = [...rest, ...row.runs].sort((a, b) => a.s - b.s);
      out.breaks = [...old.breaks.filter(b => b.b <= row.t0 || b.a >= row.t1), ...row.breaks].sort((a, b) => a.a - b.a);
      out.lifts = rest.length < old.runs.length ? Math.max(old.lifts, row.lifts) : old.lifts + row.lifts;
      out.t0 = Math.min(old.t0, row.t0);
      out.t1 = Math.max(old.t1, row.t1);
      out.recs = [...skdRecs(old).filter(q => !row.recs.some(z => z.i === q.i)), ...row.recs];
      if (old.src === "nr") out.src = "nr";
    }
  }
  delete out.rec;
  if (i >= 0) L[i] = out;
  else L.push(out);
  skdPut(L);
  skdSync();
  return old;
}
/* ślad z importu zostaje w telefonie obok nagrań (bez wpisu w „Moje nagrania”), żeby dzień miał mapę */
const skdTrace = (t0, P) =>
  nrTx((m, p) => (p.delete(nrRange(t0)), p.put(P, [t0, 0]), m.put({ id: t0, mode: "i", t0, seen: P[P.length - 1][2], st: "ok" }), null), true).then(
    () => ({ i: t0, t: t0 }),
    () => null
  );
/* po usunięciu importu znikają też jego zjazdy */
function skdPrune() {
  skdMine()
    .filter(r => r.src === "gpx" && !((wVisits[r.place] || {}).stays || []).some(s => (s.dl || []).some(x => x.t === r.day)))
    .forEach(r => skdRestore(r.place, r.day, null));
}
/* przywraca stan sprzed zapisu („Cofnij”) */
function skdRestore(place, day, old) {
  const L = skdRaw(),
    i = L.findIndex(r => r.place === place && r.day === day && (!r.own || r.own === skdOwn()));
  if (i < 0) return;
  L[i] = old ? { ...old, up: 1 } : { ...L[i], del: 1, up: 1 };
  skdPut(L);
  skdSync();
}
/* dzień przeniesiony w edycji importu albo ośrodek połączony z innym: zapis idzie za wizytą */
function skdHeal(uid) {
  const L = skdRaw(),
    busy = new Set(L.filter(x => !x.del).map(x => x.place + "|" + x.day));
  let n = 0;
  L.slice().forEach(x => {
    if (x.del || (x.own && x.own !== uid) || skdLive(x)) return;
    let to = x.place;
    for (let i = 0; i < 9 && MERGED[to]; i++) to = MERGED[to].to;
    if (to === x.place || !skdLive({ ...x, place: to })) {
      const W = Object.keys(wVisits).filter(id => (wVisits[id].stays || []).some(s => (s.dl || []).some(d => d.t === x.day)));
      to = W.length === 1 ? W[0] : x.place;
    }
    if (to === x.place || busy.has(to + "|" + x.day)) return;
    const { hid, ...y } = x;
    L.push({ ...y, place: to, up: 1 });
    busy.add(to + "|" + x.day);
    x.del = x.up = 1;
    n++;
  });
  if (n) skdPut(L);
}
/* wysyła niewysłane i raz na sesję pobiera z konta; bez tabeli albo sieci wszystko zostaje w telefonie */
async function skdSync() {
  const uid = skdOwn();
  /* dopiero gdy wizyty z konta są wczytane: bez nich każdy dzień wyglądałby na usunięty */
  if (!store || !store.sb || !uid || !SY.att) return false;
  if (skdSync.busy) return ((skdSync.more = true), false);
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
    skdHeal(uid);
    /* dzień bez wizyty od 60 dni: usuwamy go też z konta */
    if (Object.keys(wVisits).length) {
      const L = skdRaw(),
        now = Date.now();
      L.forEach(x => {
        if (x.del || (x.own && x.own !== uid)) return;
        if (skdLive(x)) delete x.hid;
        else if (!x.hid) x.hid = now;
        else if (now - x.hid > 60 * 864e5) ((x.del = 1), (x.up = 1));
      });
      skdPut(L);
    }
    for (const x of skdRaw().filter(x => x.up && (!x.own || x.own === uid))) {
      const r = x.del
        ? await T().delete().eq("user_id", uid).eq("place_id", x.place).eq("day", x.day)
        : await T().upsert(
            { user_id: uid, place_id: x.place, day: x.day, src: x.src, t0: x.t0, t1: x.t1, lifts: x.lifts, runs: x.runs, breaks: x.breaks },
            { onConflict: "user_id,place_id,day" }
          );
      if (r.error) {
        console.warn("ski_days:", r.error);
        if (r.error.code) continue; // jeden odrzucony dzień nie blokuje reszty
        break;
      }
      const L = skdRaw(),
        i = L.findIndex(y => y.place === x.place && y.day === x.day && y.own === x.own);
      /* zmieniony w trakcie wysyłania: poleci następnym razem */
      if (i < 0 || JSON.stringify(L[i]) !== JSON.stringify(x)) continue;
      if (x.del) L.splice(i, 1);
      else L[i] = { ...x, own: uid, up: 0 };
      skdPut(L);
    }
  } catch (e) {
    console.warn("ski_days:", e);
  } finally {
    skdSync.busy = false;
    if (skdSync.more) ((skdSync.more = false), skdSync());
  }
  return got;
}
/* niewysłane dni lecą same: po powrocie internetu i po powrocie do aplikacji (po zalogowaniu woła attachUser1) */
const skdPush = () => skdRaw().some(r => r.up) && skdSync();
addEventListener("online", () => setTimeout(skdPush, 1500));
addEventListener("visibilitychange", () => !document.hidden && skdPush());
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
  /* rok tylko przy dniach sprzed tego roku */
  skdDate = d => `${d.slice(8)}.${d.slice(5, 7)}${d.slice(0, 4) === String(new Date().getFullYear()) ? "" : "." + d.slice(2, 4)}`,
  skdRow = x =>
    `<${x.full ? `button type="button" data-skd="${esc(x.place)}|${x.day}"` : "div"} class="skdn"><b>${skdDate(x.day)}</b><span>${x.t0 ? `${skdHm(x.t0)}–${skdHm(x.t1)}` : ""}</span><b>${skdNum(+x.km || 0)} km</b><b>${x.vm ? Math.round(x.vm) + " km/h" : ""}</b><i>${x.full ? "›" : ""}</i></${x.full ? "button" : "div"}>`;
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
      )} km · max ${Math.round(l.reduce((s, x) => Math.max(s, +x.vm || 0), 0))}</span></button>${open ? l.map(skdRow).join("") : ""}`;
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
const SKD_V = [0, 20, 35, 50, 65],
  SKD_C = ["#7dbdf2", "#3f8fe6", "#1f57b8", "#6a2fb0", "#b0124f"],
  skdSpeedCol = v => SKD_C[SKD_V.filter(a => v >= a).length - 1] || SKD_C[0],
  skdLeg = () =>
    `<div class="skspd"><div>${SKD_C.map(c => `<i style="background:${c}"></i>`).join("")}</div><p>${SKD_V.map((v, i) => `<span>${v}${i === 4 ? "+ km/h" : ""}</span>`).join("")}</p></div>`;
/* wykres dnia: wyciąg w górę (przerywana), zjazd w dół, przerwa jako jasny pas */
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
      b = [X(skdEnd(x)), Y(x.e1)];
    up += `M${f(prev[0])} ${f(prev[1])}L${f(a[0])} ${f(a[1])}`;
    out += `<g data-run="${i}" class="${i === sel ? "on" : ""}"><path class="hit" d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"/><path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"/></g>`;
    prev = b;
  });
  const brk = r.breaks.map(b => `<rect x="${f(X(b.a))}" y="14" width="${f(Math.max(2, X(b.b) - X(b.a)))}" height="106" rx="3"/>`).join("");
  return `<svg class="skch" viewBox="0 0 360 136" role="img" aria-label="${tr("Wykres dnia")}">${brk}<path class="up" d="${up}"/>${out}<text x="6" y="133">${skdHm(r.t0)}</text><text x="354" y="133" text-anchor="end">${skdHm(r.t1)}</text><text x="6" y="11">${hi} m</text></svg>`;
}
/* punkty jednego zjazdu z prędkością z ostatnich ≥4 s: [{q, v, m}], v w km/h, m od początku */
function skdRunPts(TR, x) {
  for (const { t0, P } of TR) {
    const a = P.findIndex(q => t0 + q[2] >= x.s - 1);
    let b = a;
    while (b >= 0 && b < P.length - 1 && t0 + P[b + 1][2] <= skdEnd(x) + 1) b++;
    if (a < 0 || b - a < 2) continue;
    const out = [{ q: P[a], v: 0, m: 0 }];
    let j = a;
    for (let i = a + 1; i <= b; i++) {
      const gap = nrIs(P[i]);
      if (gap) j = i;
      while (j < i - 1 && P[i][2] - P[j + 1][2] >= 4) j++;
      out.push({ q: P[i], gap, v: gap ? 0 : Math.min(x.v, nrV(P[j], P[i]) * 3.6), m: out[out.length - 1].m + (gap ? 0 : rnM(P[i - 1], P[i])) });
    }
    return out;
  }
  return null;
}
/* mapa dnia bez podkładu z internetu: trasy i wyciągi z danych aplikacji, pod nimi ślad. Wybrany zjazd kolorami prędkości, a bez śladu cała jego trasa; zoom = tylko ten zjazd */
function skdMap(r, TR, F, sel, zoom) {
  const x = r.runs[sel],
    key = f => (f.properties.t === "l" ? "" : nrKey(f.properties, f.geometry.coordinates)),
    rode = new Set(r.runs.flatMap(z => z.k)),
    mine = new Set(x ? x.k : []),
    V = x && skdRunPts(TR, x),
    /* ten sam numer trasy bywa w sąsiednim ośrodku: bez śladu bierzemy tylko trasy leżące razem */
    pick = K => {
      const L = F.filter(f => K.has(key(f))),
        c = f => f.geometry.coordinates[f.geometry.coordinates.length >> 1],
        mid = i => L.map(f => c(f)[i]).sort((a, b) => a - b)[L.length >> 1];
      if (L.length < 3) return L;
      const m = [mid(0), mid(1)],
        D = L.map(f => rnM(m, c(f))),
        lim = 800 + 2.5 * D.slice().sort((a, b) => a - b)[D.length >> 1];
      return L.filter((f, i) => D[i] <= lim);
    },
    own = new Set(TR.length ? [] : pick(rode)),
    box =
      zoom && V
        ? V.map(p => p.q)
        : TR.length && !(zoom && mine.size)
          ? TR.flatMap(t => t.P)
          : (TR.length ? pick(mine) : [...own].filter(f => !zoom || mine.has(key(f)))).flatMap(f => f.geometry.coordinates);
  if (!box.length) return `<p class="small">${tr("Ślad tego dnia jest tylko w telefonie, na którym go nagrano.")}</p>`;
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  box.forEach(q => ((x0 = Math.min(x0, q[0])), (x1 = Math.max(x1, q[0])), (y0 = Math.min(y0, q[1])), (y1 = Math.max(y1, q[1]))));
  const H = 230,
    kx = Math.cos((y0 * Math.PI) / 180),
    k = Math.min(312 / Math.max((x1 - x0) * kx, 0.003), (H - 48) / Math.max(y1 - y0, 0.003)),
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    X = q => 180 + (q[0] - cx) * kx * k,
    Y = q => H / 2 - (q[1] - cy) * k,
    at = q => `${X(q).toFixed(1)} ${Y(q).toFixed(1)}`,
    seen = q => X(q) > -20 && X(q) < 380 && Y(q) > -20 && Y(q) < H + 20,
    line = L => "M" + L.map(at).join("L"),
    near = F.filter(f => f.geometry.coordinates.some(seen));
  let base = "",
    top = "",
    tag = "";
  near.forEach(f => {
    const p = f.properties,
      d = line(f.geometry.coordinates);
    base += p.t === "l" ? `<path class="l" d="${d}"/>` : `<path class="r${p.c === 3 ? " k" : ""}" d="${d}" stroke="${nrRunCol(p.c)}"/>`;
    if (own.has(f)) base += `<path class="g" d="${d}"/>`;
    if (!V && (TR.length || own.has(f)) && mine.has(key(f))) top += `<path class="w" d="${d}"/><path class="s" d="${d}" stroke="var(--accent)"/>`;
  });
  TR.forEach(({ P }) => {
    let d = "";
    P.forEach((q, i) => (d += (i && !nrIs(q) ? "L" : "M") + at(q)));
    base += `<path class="g" d="${d}"/>`;
  });
  if (V) {
    let c = "",
      d = "",
      w = "";
    const out = [];
    V.forEach((p, i) => {
      if (!i || p.gap) return (w += "M" + at(p.q));
      w += "L" + at(p.q);
      const n = skdSpeedCol(p.v);
      if (n !== c) {
        if (d) out.push(`<path class="s" d="${d}" stroke="${c}"/>`);
        c = n;
        d = "M" + at(V[i - 1].q);
      }
      d += "L" + at(p.q);
    });
    if (d) out.push(`<path class="s" d="${d}" stroke="${c}"/>`);
    top = `<path class="w" d="${w}"/>${out.join("")}`;
    const m = V.reduce((a, b) => (b.v > a.v ? b : a)),
      mx = X(m.q),
      my = Y(m.q),
      tx = Math.max(34, Math.min(326, mx)),
      ty = my > 34 ? my - 19 : my + 19;
    tag = `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="4.5"/><rect x="${(tx - 31).toFixed(1)}" y="${(ty - 10).toFixed(1)}" width="62" height="20" rx="10"/><text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" text-anchor="middle">${Math.round(x.v)} km/h</text>`;
  }
  return `<svg class="skmap" viewBox="0 0 360 ${H}" role="img" aria-label="${tr("Mapa dnia")}"><g class="b">${base}</g>${top}<g class="t">${tag}</g></svg>${V ? skdLeg() : ""}${TR.length ? "" : `<p class="small">${tr("Dokładny ślad jest w telefonie, na którym powstał. Tu widać trasy, którymi jechałeś.")}</p>`}`;
}
/* prędkość wzdłuż jednego zjazdu */
function skdSpeed(V, x) {
  const L = V[V.length - 1].m || 1,
    hi = Math.max(20, x.v),
    X = m => ((360 * m) / L).toFixed(1),
    Y = v => (84 - (66 * v) / hi).toFixed(1);
  let out = "";
  for (let i = 1; i < V.length; i++)
    if (!V[i].gap && V[i].m > V[i - 1].m)
      out += `<path d="M${X(V[i - 1].m)} 84V${Y(V[i - 1].v || V[i].v)}L${X(V[i].m)} ${Y(V[i].v)}V84z" fill="${skdSpeedCol(V[i].v)}"/>`;
  return `<svg class="skv" viewBox="0 0 360 100" role="img" aria-label="${tr("Prędkość na zjeździe")}">${out}<path class="m" d="M0 ${Y(x.v)}H360"/><text x="0" y="12">max ${Math.round(x.v)} km/h</text><text x="0" y="98">0</text><text x="360" y="98" text-anchor="end">${skdNum(x.m / 1000)} km</text></svg>`;
}
/* na co poszedł dzień */
function skdSplit(r) {
  const ride = r.runs.reduce((s, x) => s + x.d, 0),
    brk = r.breaks.reduce((s, b) => s + b.b - b.a, 0),
    rest = Math.max(0, r.t1 - r.t0 - ride - brk),
    all = ride + brk + rest || 1;
  const P = [
    ["Jazda", ride, "var(--accent)"],
    ["Wyciągi i postoje", rest, "color-mix(in srgb,var(--mute) 40%,var(--bg2))"],
    ["Przerwa", brk, "#e8a93a"]
  ].filter(p => p[1] > 0);
  return `<div class="skbar">${P.map(p => `<i style="flex:${p[1] / all};background:${p[2]}"></i>`).join("")}</div><div class="skleg">${P.map(p => `<span><i style="background:${p[2]}"></i>${tr(p[0])} ${nrMin(Math.round(p[1] / 60))}</span>`).join("")}</div>`;
}
/* numer trasy w jej kolorze; trasa bez numeru dostaje samą kropkę */
const skdNo = p =>
    p ? `<i class="skno${p.n && psIsNum(p.n) ? "" : " d"}" style="background:${nrRunCol(p.c)}">${p.n && psIsNum(p.n) ? esc(p.n) : ""}</i>` : "",
  skdMs = s => `${Math.floor(s / 60)}:${nrPad(Math.round(s % 60))}`;
async function skdOpen(id, day) {
  const r = skdDay(id, day),
    p = byIdW[id];
  if (!r) return;
  const all = await trkAll().catch(() => []),
    ids = new Map([...skdRecs(r).map(q => [q.i, q.t]), ...trkOfDay(r, all).map(m => [m.id, m.t0])]),
    TR = [];
  for (const [i, t] of ids) {
    const P = await nrPts(i).catch(() => []);
    if (P.length > 1) TR.push({ t0: Math.round(t / 1000), P });
  }
  /* nagranie tego dnia: film i GPX */
  const rec = all.find(m => m.mode === "w" && ids.has(m.id));
  const F = p ? await psNear(p).catch(() => []) : [],
    by = new Map();
  F.forEach(f => {
    if (f.properties.t === "l") return;
    const k = nrKey(f.properties, f.geometry.coordinates);
    if (!by.has(k) || (!psName(by.get(k)) && psName(f.properties))) by.set(k, f.properties);
  });
  let tab = "chart",
    zoom = false,
    sel = 0;
  r.runs.forEach((x, i) => x.v > r.runs[sel].v && (sel = i));
  const S = skdSum(r),
    of = x => (x.k[0] ? by.get(x.k[0]) : null),
    name = x => {
      const q = of(x);
      return q ? psName(q) || psTitle(q) : x.k[0] ? nrRunTitle(x.k[0]).t : tr("Zjazd poza trasami");
    },
    items = [...r.runs.map((x, i) => ({ t: x.s, x, i })), ...r.breaks.map(b => ({ t: b.a, b }))].sort((a, b) => a.t - b.t);
  rtFrame(
    p ? p.n : tr("Dzień na nartach"),
    `${day.slice(8)}.${day.slice(5, 7)}.${day.slice(0, 4)} · ${skdHm(r.t0)}–${skdHm(r.t1)}`,
    `<div class="rtnum skn4"><span><b>${S.n}</b><small>${tr(plur(S.n, "zjazd", "zjazdy", "zjazdów"))}</small></span><span><b>${skdNum(S.km)}</b><small>${tr("km w dół")}</small></span><span><b>${Math.round(S.vm)}</b><small>km/h max</small></span><span><b>${S.dr}</b><small>${tr("m w dół")}</small></span></div>
<div class="skf"><button type="button" data-skt="chart">${tr("Wykres")}</button><button type="button" data-skt="map">${tr("Mapa")}</button></div><div id="skview"></div><div id="skone"></div>${skdSplit(r)}<div class="skruns"><div class="skrh"><span>km</span><span>km/h</span><span>${tr("czas")}</span></div>${items
      .map(q =>
        q.b
          ? `<div class="skbrk"><span>${tr("Przerwa")}</span>${skdHm(q.b.a)}–${skdHm(q.b.b)}</div>`
          : `<button type="button" class="skrun" data-run="${q.i}"><em>${q.i + 1}</em><span>${skdNo(of(q.x))}<b>${esc(name(q.x))}</b></span><u>${skdNum(q.x.m / 1000)}</u><u>${Math.round(q.x.v)}</u><u>${skdMs(q.x.d)}</u></button>`
      )
      .join(
        ""
      )}</div><div class="nrb">${rec ? `<button type="button" id="skfilm">${wkIc(WK_IC.play)}${tr("Film i GPX")}</button>` : ""}<button type="button" id="skdel">${tr("Usuń zapis dnia")}</button></div>`
  );
  $("rtcx").onclick = closeAccount;
  const view = $("skview"),
    card = view.closest(".card"),
    draw = () => {
      const x = r.runs[sel],
        V = zoom && x && skdRunPts(TR, x);
      view.innerHTML = tab === "map" ? skdMap(r, TR, F, sel, zoom) + (V ? skdSpeed(V, x) : "") : skdChart(r, sel);
      $("skone").innerHTML = x
        ? `<div class="skone"><div class="skoh"><b>${sel + 1}. ${esc(name(x))}</b><button type="button" class="btn sm" data-skz aria-pressed="${zoom}">${tr(zoom ? "Cały dzień" : "Powiększ")}</button></div><div class="rtnum skn4"><span><b>${Math.round(x.v)}</b><small>km/h max</small></span><span><b>${Math.round((x.m / x.d) * 3.6)}</b><small>${tr("średnio")}</small></span><span><b>${skdMs(x.d)}</b><small>${tr("czas")}</small></span><span><b>${x.dr == null ? "–" : x.dr}</b><small>${tr("m w dół")}</small></span></div></div>`
        : "";
      card.querySelectorAll("[data-skt]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.skt === tab)));
      card.querySelectorAll(".skrun").forEach(b => b.classList.toggle("on", +b.dataset.run === sel));
    };
  card.addEventListener("click", e => {
    const t = e.target.closest("[data-skt]"),
      n = e.target.closest("[data-run]");
    if (t) ((tab = t.dataset.skt), (zoom = false));
    else if (e.target.closest("[data-skz]")) ((zoom = !zoom), (tab = "map"));
    else if (n) sel = +n.dataset.run;
    else return;
    draw();
  });
  if (rec) $("skfilm").onclick = () => nrSum(rec.id);
  $("skdel").onclick = () => {
    const old = skdRaw().find(x => x.place === id && x.day === day && !x.del && (!x.own || x.own === skdOwn())),
      again = () => curId === id && renderSheet();
    skdRestore(id, day, null);
    closeAccount();
    again();
    undoBar("Zapis dnia usunięty", () => {
      skdPut(skdRaw().filter(x => !(x.place === id && x.day === day && x.del && x.own === old.own)));
      skdPut([...skdRaw(), { ...old, up: 1 }]);
      skdSync();
      again();
    });
  };
  draw();
}
/* ---------- rekordy zjazdów: dodatek dla chętnych, jedna linijka na dole Statów ---------- */
const skdStatRow = () => {
  if (MODE !== "w" || RO) return "";
  /* na nowym telefonie dni przychodzą z konta dopiero teraz */
  skdSync().then(got => got && show._t === "statystyki" && renderStats());
  return skdAll().length ? `<button type="button" class="btn skstat" id="skstat">${IC.skis}<span>${tr("Analiza jazdy")}</span></button>` : "";
};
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
