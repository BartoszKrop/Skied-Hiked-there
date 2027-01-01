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
  /* przerwa jest tylko między zjazdami: przed pierwszym dzień się jeszcze nie zaczął, po ostatnim już się skończył */
  skdTrim = r => {
    if (!r.runs.length) return r;
    const a = Math.min(...r.runs.map(x => x.s)),
      z = Math.max(...r.runs.map(skdEnd)),
      early = r.breaks.filter(b => b.a < a),
      t0 = Math.min(a, Math.max(r.t0, ...early.map(b => b.b)));
    return { ...r, t0, t1: z, breaks: r.breaks.filter(b => b.a >= a && b.b <= z + 1 && (b.hand || b.b - b.a >= NR_BRKW)) };
  },
  skdAll = () => skdMine().filter(skdLive).map(skdTrim),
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
      .filter(b => b.b - b.a >= (b.hand ? 1 : NR_BRKW)) // postój po ostatnim zjeździe to już nie przerwa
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
    `<button type="button" data-skd="${esc(x.place)}|${x.day}" class="skdn"><b>${skdDate(x.day)}</b><span>${x.t0 ? `${skdHm(x.t0)}–${skdHm(x.t1)}` : ""}</span><b>${skdNum(+x.km || 0)} km</b><b>${x.vm ? Math.round(x.vm) + " km/h" : ""}</b><i>›</i></button>`;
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
  skdSpeedCol = v => SKD_C[SKD_V.filter(a => v >= a).length - 1] || SKD_C[0];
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
/* geometria dnia: dla każdego zjazdu linia (ze śladu, a bez niego cała trasa), prędkości, kolor i wyciąg przed nim; { runs: [{L, v, c, up}], trace } */
function skdGeo(r, TR, F) {
  const key = f => nrKey(f.properties, f.geometry.coordinates),
    T = F.filter(f => f.properties.t !== "l"),
    lifts = F.filter(f => f.properties.t === "l"),
    mid = f => f.geometry.coordinates[f.geometry.coordinates.length >> 1],
    med = L => L.slice().sort((a, b) => a - b)[L.length >> 1],
    K = new Set(r.runs.flatMap(x => x.k)),
    by = new Map(),
    thin = (L, n) => (L.length <= n ? L : L.filter((_, i) => !(i % Math.ceil(L.length / n)) || i === L.length - 1));
  /* ten sam numer trasy bywa w sąsiednim ośrodku: bez śladu bierzemy tylko trasy leżące razem */
  let own = T.filter(f => K.has(key(f)));
  if (own.length > 2) {
    const m = [med(own.map(f => mid(f)[0])), med(own.map(f => mid(f)[1]))],
      lim = 800 + 2.5 * med(own.map(f => rnM(m, mid(f))));
    own = own.filter(f => rnM(m, mid(f)) <= lim);
  }
  own.forEach(f => {
    const o = by.get(key(f));
    if (!o || o.geometry.coordinates.length < f.geometry.coordinates.length) by.set(key(f), f);
  });
  /* średnia z sąsiednich odczytów: drgania GPS nie robią z trasy piły */
  const soft = (V, P) =>
    P.map(p => {
      const i = V.indexOf(p),
        N = V.slice(Math.max(0, i - 4), i + 5);
      return i < 4 || i > V.length - 5 ? [p.q[0], p.q[1]] : [0, 1].map(k => N.reduce((s, n) => s + n.q[k], 0) / N.length);
    });
  let last = null,
    trace = false;
  const runs = r.runs.map(x => {
    const V = skdRunPts(TR, x),
      f = by.get(x.k[0]),
      P = V ? thin(V, 70) : null,
      L = P ? soft(V, P) : f ? thin(f.geometry.coordinates, 70) : [];
    trace = trace || !!V;
    let up = null;
    if (L.length) {
      let best = 500;
      lifts.forEach(l => {
        const c = l.geometry.coordinates;
        [c, c.slice().reverse()].forEach(c => {
          const a = rnM(c[c.length - 1], L[0]),
            b = last ? rnM(c[0], last) : 100;
          if (a < 220 && b < 350 && a + b < best) ((best = a + b), (up = { L: c, n: l.properties.n || "", k: psInfo(l.properties).t }));
        });
      });
      last = L[L.length - 1];
    }
    return { L, V, v: P ? P.map(p => p.v) : null, c: f ? f.properties.c : 4, up };
  });
  return { runs, trace };
}
const SKW = 540,
  SKH = 960,
  skdPad = { top: 345, bottom: 295, left: 50, right: 50 };
/* płaskie zdjęcie dnia (od razu, bez internetu): trasy i wyciągi z danych aplikacji na jasnym tle, w tym samym polu co 3D */
function skdFlat(G, F) {
  const A = G.runs.flatMap(g => g.L);
  if (!A.length) return null;
  const X = A.map(q => q[0]),
    Y = A.map(q => q[1]),
    [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
    kx = Math.cos((y0 * Math.PI) / 180),
    w = SKW - skdPad.left - skdPad.right,
    h = SKH - skdPad.top - skdPad.bottom,
    k = Math.min(w / Math.max((x1 - x0) * kx, 0.004), h / Math.max(y1 - y0, 0.004)),
    pt = q => [SKW / 2 + (q[0] - (x0 + x1) / 2) * kx * k, skdPad.top + h / 2 - (q[1] - (y0 + y1) / 2) * k],
    cv = document.createElement("canvas"),
    c = cv.getContext("2d");
  cv.width = SKW * 2;
  cv.height = SKH * 2;
  c.scale(2, 2);
  const g = c.createLinearGradient(0, 0, 0, SKH);
  g.addColorStop(0, G.pins ? "#d5e0c6" : "#d3e3f6");
  g.addColorStop(1, G.pins ? "#eaf0df" : "#edf4fc");
  c.fillStyle = g;
  c.fillRect(0, 0, SKW, SKH);
  c.lineCap = c.lineJoin = "round";
  F.forEach(f => {
    const L = f.geometry.coordinates.map(pt);
    if (!L.some(p => p[0] > -40 && p[0] < SKW + 40 && p[1] > -40 && p[1] < SKH + 40)) return;
    c.beginPath();
    L.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0], p[1]));
    const l = f.properties.t === "l";
    c.setLineDash(l ? [3, 4] : []);
    c.strokeStyle = l ? "#8fa3bf" : "#fff";
    c.lineWidth = l ? 1 : 5;
    c.stroke();
    /* trasa ośrodka blado w swoim kolorze, przejechane leżą na niej pełnym */
    if (l || G.pins) return;
    c.globalAlpha = 0.45;
    c.strokeStyle = nrRunCol(f.properties.c);
    c.lineWidth = 2;
    c.stroke();
    c.globalAlpha = 1;
  });
  return { cv, flat: true, at: skdLines(G).map(L => L.map(pt)) };
}
/* ośrodek, w którym naprawdę leżą zjazdy dnia (trasy mają w kluczu jego skrót), gdy to inny niż zapisany: sąsiad z tego samego regionu */
function skdAt(r) {
  const N = {};
  r.runs.forEach(x => x.k[0] && (N[x.k[0].split("|")[0]] = (N[x.k[0].split("|")[0]] || 0) + 1));
  const top = Object.entries(N).sort((a, b) => b[1] - a[1])[0];
  return (top && top[1] > r.runs.length / 2 && WINTER.R.find(q => q.id.slice(0, 8) === top[0])) || byIdW[r.place];
}
/* wszystkie linie dnia po kolei: zjazd, wyciąg, zjazd, wyciąg…; na końcu punkty wędrówki */
const skdLines = G => [...G.runs.flatMap(g => [g.L, g.up ? g.up.L : []]), ...(G.pins ? [G.pins.map(q => q.ll)] : [])];
/* to samo w 3D: mapa rysuje się raz poza ekranem i znika z pamięci (o3Shot) */
async function skdShot3(p, G, F, W = true, ulice = false) {
  const A = G.runs.flatMap(g => g.L),
    by = [q => q[0], q => q[1], q => q[0] + q[1], q => q[0] - q[1]].flatMap(f => {
      const S = A.slice().sort((a, b) => f(a) - f(b));
      return [S[0], S[S.length - 1]];
    }),
    down = G.runs.filter(g => g.L.length > 1).map(g => ({ properties: {}, geometry: { coordinates: [g.L[0], g.L[g.L.length - 1]] } }));
  const shot = pitch =>
      o3Shot(p, W, null, [...by, ...A.filter((_, i) => !(i % Math.ceil(A.length / 40)))], {
        ulice,
        up: ulice ? 0 : m3Up(G.hill ? [{ properties: {}, geometry: { coordinates: G.hill } }] : down, p),
        pad: skdPad,
        runs: F,
        all: skdLines(G),
        k: navigator.deviceMemory < 4 ? 2 : 2.5,
        pitch
      }),
    /* stroma dolina potrafi wypchnąć kamerę: gdy zjazdy wypadły z kadru, drugie podejście z góry, a potem zostaje płaska mapa */
    seen = s => {
      const P = s.at.flat();
      return P.filter(q => q[0] > -20 && q[0] < SKW + 20 && q[1] > 0 && q[1] < SKH).length > 0.9 * P.length;
    };
  let s = await shot();
  if (!seen(s)) s = await shot(45);
  if (!seen(s)) throw new Error("zjazdy poza kadrem");
  return s;
}
/* kolejne zjazdy tą samą trasą to jeden wiersz „×4”; przerwa osobno */
function skdGroups(r) {
  const G = [];
  [...r.runs.map((x, i) => ({ t: x.s, x, i })), ...r.breaks.map(b => ({ t: b.a, b }))]
    .sort((a, b) => a.t - b.t)
    .forEach(q => {
      const z = G[G.length - 1];
      if (q.b) G.push({ t: q.t, b: q.b });
      else if (z && z.I && q.x.k[0] && r.runs[z.I[0]].k[0] === q.x.k[0]) z.I.push(q.i);
      else G.push({ t: q.t, I: [q.i] });
    });
  return G;
}
/* kształt zjazdu do szczegółów, w tym samym ujęciu co mapa */
function skdShape(L, c) {
  if (!L.length) return "";
  const X = L.map(p => p[0]),
    Y = L.map(p => p[1]),
    [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
    k = 52 / Math.max(x1 - x0, y1 - y0, 1),
    P = L.map(p => [32 + (p[0] - (x0 + x1) / 2) * k, 32 + (p[1] - (y0 + y1) / 2) * k].map(v => v.toFixed(1)));
  return `<svg class="skshp" viewBox="0 0 64 64" aria-hidden="true"><path d="M${P.map(p => p.join(" ")).join("L")}" stroke="${c}"/><circle cx="${P[0][0]}" cy="${P[0][1]}" r="4" stroke="${c}"/></svg>`;
}
/* mapa dnia: zdjęcie gór i na nim trasy; show(zjazd | -1, blisko) podświetla zjazd z jego wyciągiem i przesuwa kadr */
function skdView(box, G, { num, col, key }) {
  let S = null,
    vb = null,
    raf = 0,
    url = "",
    cur = [-1, false];
  const f1 = v => v.toFixed(1),
    path = L => (L.length ? "M" + L.map(p => f1(p[0]) + " " + f1(p[1])).join("L") : ""),
    fit = (L, min, pad) => {
      const AS = Math.max(1, box.clientWidth / (box.clientHeight || 1)) || 360 / 280;
      const X = L.map(p => p[0]),
        Y = L.map(p => p[1]),
        [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
        w = Math.min(SKW, Math.max(min, (x1 - x0) * pad, (y1 - y0) * (pad + 0.16) * AS)),
        h = w / AS;
      return [Math.max(0, Math.min(SKW - w, (x0 + x1 - w) / 2)), Math.max(0, Math.min(SKH - h, (y0 + y1 - h) / 2 + h * 0.05)), w, h];
    },
    put = v => {
      vb = v;
      const s = box.querySelector("svg");
      s.setAttribute("viewBox", v.map(f1).join(" "));
      s.querySelectorAll("[data-at]").forEach(g =>
        g.setAttribute("transform", `translate(${g.dataset.at}) scale(${(v[2] / (box.clientWidth || 360)).toFixed(3)})`)
      );
    },
    draw = () => {
      const [i, near] = cur,
        L = i < 0 ? [] : S.at[2 * i],
        up = i < 0 ? [] : S.at[2 * i + 1],
        c = i < 0 ? "" : col(i),
        v = i >= 0 && near && G.runs[i].v;
      let line = L.length ? `<path class="s" d="${path(L)}" stroke="${c}"/>` : "";
      if (v && L.length) {
        line = "";
        for (let a = 0; a < L.length - 1;) {
          let b = a + 1;
          while (b < L.length - 1 && skdSpeedCol(v[b + 1]) === skdSpeedCol(v[a + 1])) b++;
          line += `<path class="s" d="${path(L.slice(a, b + 1))}" stroke="${skdSpeedCol(v[a + 1])}"/>`;
          a = b;
        }
      }
      const m = L[L.length >> 1];
      box.querySelector(".on").innerHTML = L.length
        ? `<path class="lw" d="${path(up)}"/><path class="l" d="${path(up)}"/><path class="w" d="${path(L)}"/>${line}<g data-at="${f1(m[0])} ${f1(m[1])}"><circle r="12" fill="${c}"/><text y="4.5" text-anchor="middle">${esc(num(i))}</text></g>`
        : "";
      put(vb);
    },
    aim = () => {
      const [i, near] = cur,
        L = near && i >= 0 && S.at[2 * i].length ? fit(S.at[2 * i], 150, 1.5) : fit(S.at.filter((_, k) => !(k % 2)).flat(), 250, 1.12),
        a = vb,
        t0 = performance.now();
      cancelAnimationFrame(raf);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return put(L);
      const step = n => {
        if (!box.isConnected) return;
        const k = Math.min(1, Math.max(0, (n - t0) / 420)),
          e = 1 - Math.pow(1 - k, 3);
        put(a.map((x, j) => x + (L[j] - x) * e));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
  return {
    get shot() {
      return S;
    },
    async set(s) {
      const b = await new Promise(ok => s.cv.toBlob(ok, "image/jpeg", 0.86));
      if (!box.isConnected || !b) return;
      /* obraz gotowy, zanim zastąpi poprzedni: mapa nie mruga pustym tłem */
      const next = URL.createObjectURL(b),
        im = new Image();
      im.src = next;
      await im.decode().catch(() => {});
      if (!box.isConnected) return URL.revokeObjectURL(next);
      const old = url,
        swap = !!S;
      url = next;
      if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
      S = s;
      const seen = new Set(),
        base = G.runs.map((x, i) => {
          const k = key(i);
          if (seen.has(k) || !s.at[2 * i].length) return "";
          seen.add(k);
          const d = path(s.at[2 * i]);
          return `<path class="bw" d="${d}"/><path class="b" d="${d}" stroke="${col(i)}"/>`;
        });
      /* punkty wędrówki zawsze z numerem, na trasie */
      const pins = (G.pins || []).map((q, i) => {
        const [x, y] = s.at[s.at.length - 1][i];
        return `<g class="pn" data-at="${f1(x)} ${f1(y)}"><circle r="${q.no ? 8.5 : 5}"${q.no ? "" : ' class="e"'}/><text y="3.6" text-anchor="middle">${q.no || ""}</text></g>`;
      });
      box.innerHTML = `<svg class="skmap${swap ? " sw" : ""}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${tr("Mapa dnia")}"><image href="${url}" width="${SKW}" height="${SKH}"/>${base.join("")}${pins.join("")}<g class="on"></g></svg><small class="sksrc">${s.flat ? "© OpenStreetMap" + (G.pins ? "" : ", OpenSkiMap") : m3Src(!G.pins)}</small>`;
      vb = fit(s.at.filter((_, k) => !(k % 2)).flat(), 250, 1.12);
      draw();
      if (cur[1]) aim();
    },
    show(i, near) {
      if (cur[0] === i && cur[1] === near) return;
      const go = near !== cur[1] || (near && i !== cur[0]);
      cur = [i, near];
      if (S) (draw(), go && aim());
    }
  };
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
/* zapis dnia: u góry mapa z trasami i pasek godzin, pod nimi zjazdy i cienkie wyciągi. Na telefonie szczegóły zjazdu po stuknięciu, na komputerze od razu */
async function skdOpen(id, day) {
  const r = RO ? null : skdDay(id, day),
    p = byIdW[id];
  if (!r) return skdLite(id, day); // dzień z samymi sumami
  const all = await trkAll().catch(() => []),
    ids = new Map([...skdRecs(r).map(q => [q.i, q.t]), ...trkOfDay(r, all).map(m => [m.id, m.t0])]),
    TR = [];
  for (const [i, t] of ids) {
    const P = await nrPts(i).catch(() => []);
    if (P.length > 1) TR.push({ t0: Math.round(t / 1000), P });
  }
  /* nagranie tego dnia: GPX i poprawki */
  const rec = all.find(m => m.mode === "w" && ids.has(m.id));
  const at = skdAt(r) || p, // mapa, góry i film z ośrodka, w którym się jeździło
    F = [...new Set((await Promise.all([...new Set([p, at])].filter(Boolean).map(q => psNear(q).catch(() => [])))).flat())],
    by = new Map();
  F.forEach(f => {
    if (f.properties.t === "l") return;
    const k = nrKey(f.properties, f.geometry.coordinates);
    if (!by.has(k) || (!psName(by.get(k)) && psName(f.properties))) by.set(k, f.properties);
  });
  const S = skdSum(r),
    G = skdGeo(r, TR, F),
    Q = skdGroups(r),
    of = x => (x.k[0] ? by.get(x.k[0]) : null),
    name = x => {
      const q = of(x);
      return q ? psName(q) || psTitle(q) : x.k[0] ? nrRunTitle(x.k[0]).t : tr("Zjazd poza trasami");
    },
    num = i => {
      const q = of(r.runs[i]);
      return q && q.n && psIsNum(q.n) ? String(q.n).slice(0, 4) : String(i + 1);
    },
    col = i => {
      const q = of(r.runs[i]);
      if (q && G.runs[i].c === 4) G.runs[i].c = q.c;
      return nrRunCol(G.runs[i].c);
    },
    X = t => (350 * (t - r.t0)) / Math.max(1, r.t1 - r.t0),
    wide = matchMedia("(min-width: 900px)").matches,
    prevEnd = i => {
      const s = r.runs[i].s;
      return Math.max(r.t0, ...r.runs.filter(x => skdEnd(x) <= s).map(skdEnd), ...r.breaks.filter(b => b.b <= s).map(b => b.b));
    },
    lift = i => {
      const m = Math.round((r.runs[i].s - prevEnd(i)) / 60),
        u = G.runs[i].up;
      return m < 1 && !u
        ? ""
        : `<p class="skup"><i></i><span>${IC.lift}${[u && u.n ? esc(u.n) : "", m > 0 ? nrMin(m) : ""].filter(Boolean).join(", ")}</span></p>`;
    },
    ticks = Q.map(q =>
      q.b
        ? `<rect class="p" x="${X(q.b.a).toFixed(1)}" y="11" width="${Math.max(3, X(q.b.b) - X(q.b.a)).toFixed(1)}" height="6" rx="3"/>`
        : q.I.map(i => `<rect x="${Math.min(346, X(r.runs[i].s)).toFixed(1)}" y="5" width="4" height="18" rx="2" fill="${col(i)}"/>`).join("")
    ).join(""),
    rows = Q.map((q, j) => {
      if (q.b)
        return `<div data-g="${j}"><p class="skpz">${skdHm(q.b.a)}<i></i><span>${IC.clock}<b>${tr("Przerwa")}</b>${nrMin(Math.round((q.b.b - q.b.a) / 60))}</span></p></div>`;
      const i = q.I[0],
        x = r.runs[i],
        n = q.I.length;
      return `<div data-g="${j}">${lift(i)}<button type="button" class="skrun" data-run="${j}" aria-expanded="${wide}"><em>${skdHm(x.s)}</em><i style="background:${col(i)}"></i><span>${skdNo(of(x))}<b>${esc(name(x))}</b>${n > 1 ? `<u class="n">×${n}</u>` : ""}</span><u><b>${Math.round(Math.max(...q.I.map(k => r.runs[k].v)))}</b> km/h</u></button><div class="skdet"${wide ? "" : " hidden"}></div></div>`;
    }).join("");
  rtFrame(
    p ? p.n : tr("Dzień na nartach"),
    `${day.slice(8)}.${day.slice(5, 7)}.${day.slice(0, 4)} · ${skdHm(r.t0)}–${skdHm(r.t1)}${at && at !== p ? ` · ${tr("trasy")}: ${at.n}` : ""}`,
    `<div class="skday"><div id="skview"><div class="skmp"><div id="skmp"></div><div class="skmb"><button type="button" class="btn" id="skzoom" aria-pressed="false">${tr("Przybliż")}</button><button type="button" class="btn pri" id="skmov">${wkIc(WK_IC.play)}${tr("Film z dnia")}</button></div></div>
<div class="skbr"><svg viewBox="0 0 350 28" preserveAspectRatio="none" aria-hidden="true"><rect class="o" x="0" y="13" width="350" height="2" rx="1"/>${ticks}<rect class="now" y="1" height="26" rx="5"/></svg><input type="range" id="sktime" min="0" max="${Q.length - 1}" value="0" aria-label="${tr("Godzina dnia")}"></div></div>
<div class="skls"><div class="rtnum skn4"><span><b>${S.n}</b><small>${tr(plur(S.n, "zjazd", "zjazdy", "zjazdów"))}</small></span><span><b>${skdNum(S.km)}</b><small>${tr("km w dół")}</small></span><span><b>${S.dr}</b><small>${tr("m w dół")}</small></span><span><b>${Math.round(S.vm)}</b><small>km/h max</small></span></div>${RO ? "" : dnTopOf(x => x.id === id && x.day === day)}
<div class="skruns">${rows}</div>${skdSplit(r)}${skdStrip(id, day)}<div class="nrb">${rec ? `<button type="button" id="skrec">${tr("Nagranie i GPX")}</button>` : ""}<button type="button" id="skdel">${tr("Usuń zapis dnia")}</button></div></div></div>`
  );
  $("rtcx").onclick = closeAccount;
  const view = $("skview"),
    card = view.closest(".card"),
    M = skdView($("skmp"), G, { num, col, key: i => r.runs[i].k[0] || i }),
    cells = [...card.querySelectorAll("[data-g]")];
  card.classList.add("skcard");
  skdStripBind(card);
  const det = j => {
    const q = Q[j],
      el = cells[j].querySelector(".skdet");
    if (!q.I || el.firstChild) return;
    const one = k => {
      const x = r.runs[k];
      return `<p class="sknr">${[skdNum(x.m / 1000) + " km", skdMs(x.d) + " min", x.dr == null ? "" : x.dr + " " + tr("m w dół"), tr("średnio") + " " + Math.round((x.m / x.d) * 3.6) + " km/h"].filter(Boolean).join(", ")}</p>`;
    };
    const top = q.I.reduce((a, k) => (r.runs[k].v > r.runs[a].v ? k : a)),
      V = G.runs[top].V;
    el.innerHTML = `<div class="skd1">${M.shot ? skdShape(M.shot.at[2 * top], col(top)) : ""}<div>${q.I.length > 1 ? q.I.map(k => `<p class="sksub"><span>${skdHm(r.runs[k].s)}</span><span>${skdMs(r.runs[k].d)} min</span><b>${Math.round(r.runs[k].v)} km/h</b></p>`).join("") : one(top)}</div></div>${V && V.length > 3 ? skdSpeed(V, r.runs[top]) : ""}`;
  };
  skdPane({
    view,
    M,
    n: Q.length,
    det,
    run: j => (Q[j].b ? -1 : Q[j].I[0]),
    span: j => {
      const q = Q[j];
      return (q.b ? [q.b.a, q.b.b] : [r.runs[q.I[0]].s, r.runs[q.I[q.I.length - 1]].s]).map(X);
    },
    at: j => skdHm(Q[j].t)
  });
  if (rec) $("skrec").onclick = () => nrSum(rec.id);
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
  skdPics({
    view,
    M,
    key: id + "|" + day + "|" + r.runs.length,
    flat: () => skdFlat(G, F),
    solid: at && (() => skdShot3(at, G, F)),
    all: () => wide && Q.forEach((_, j) => det(j)),
    film: (shot, wait) => skdFilm({ r, G, Q, S, shot, wait, title: at ? sname(at) : tr("Dzień na nartach"), day, name, num, col })
  });
}
/* ekran dnia (narty i wędrówka): wiersz listy ↔ mapa ↔ pasek godzin. run(j) = linia na mapie albo −1, span(j) = [od, do] na pasku 350, det(j) dopisuje szczegóły */
function skdPane({ view, M, n, det, run, span, at, start = 0 }) {
  const card = view.closest(".card"),
    wide = matchMedia("(min-width: 900px)").matches,
    now = view.querySelector(".now"),
    time = $("sktime"),
    cells = [...card.querySelectorAll("[data-g]")];
  let sel = 0,
    zoom = false,
    hold = null; // po stuknięciu wybór zostaje, dopóki lista się nie przesunie
  const pick = j => {
      sel = j;
      const [a, b] = span(j);
      cells.forEach((c, k) => c.classList.toggle("on", k === j));
      now.setAttribute("x", Math.max(0, Math.min(344, a)) - 3);
      now.setAttribute("width", Math.max(0, Math.min(344, b) - Math.min(344, a)) + 10);
      time.value = j;
      time.setAttribute("aria-valuetext", at(j));
      M.show(run(j), zoom);
    },
    /* wiersz „na bieżąco”: linia odniesienia jedzie z góry na dół listy, więc pierwszy i ostatni też da się wybrać */
    scan = () => {
      if (hold !== null && Math.abs(card.scrollTop - hold) < 24) return;
      hold = null;
      const c = card.getBoundingClientRect(),
        top = wide ? c.top : view.getBoundingClientRect().bottom,
        room = card.scrollHeight - card.clientHeight,
        y = top + (c.bottom - top) * (room > 0 ? card.scrollTop / room : 0);
      let j = 0;
      cells.forEach((x, k) => x.getBoundingClientRect().top <= y && (j = k));
      if (j !== sel) pick(j);
    };
  let tick = 0;
  card.addEventListener("scroll", () => (tick ||= requestAnimationFrame(() => ((tick = 0), scan()))), { passive: true });
  card.addEventListener("click", e => {
    const n = e.target.closest("[data-run]");
    if (!n) return;
    const j = +n.dataset.run,
      d = cells[j].querySelector(".skdet");
    det(j);
    d.hidden = !d.hidden;
    n.setAttribute("aria-expanded", String(!d.hidden));
    hold = card.scrollTop;
    pick(j);
  });
  const go = j => {
    const top = wide ? card.getBoundingClientRect().top + 60 : view.getBoundingClientRect().bottom;
    card.scrollTop += cells[j].getBoundingClientRect().top - top - 6;
    hold = card.scrollTop;
    pick(j);
  };
  time.oninput = () => go(+time.value);
  $("skzoom").onclick = () => {
    zoom = !zoom;
    $("skzoom").textContent = tr(zoom ? "Cały dzień" : "Przybliż");
    $("skzoom").setAttribute("aria-pressed", String(zoom));
    M.show(run(sel), zoom);
  };
  start ? go(start) : pick(0);
}
/* zdjęcie do mapy dnia: od razu płaskie, potem w 3D; film dopiero, gdy jest na czym go rysować */
async function skdPics({ view, M, key, flat, solid, all, film }) {
  const one = SKD.shot && SKD.shot.key === key ? SKD.shot.s : flat();
  if (!one) {
    view.querySelector(".skmp").remove();
    return all();
  }
  let wait = null; // film ruszony przed czasem czeka na lepsze tło, zamiast lecieć na pustym
  const net = navigator.connection || {};
  $("skmov").onclick = () => film(M.shot || one, wait);
  if (one.flat && solid && o3ok() && !net.saveData && !/2g/.test(net.effectiveType || "") && navigator.onLine !== false)
    wait = solid()
      .then(s => {
        SKD.shot = { key, s };
        return s;
      })
      .catch(e => (console.warn("mapa dnia:", e), null));
  await M.set(one);
  if (!view.isConnected) return;
  all();
  const s = await wait;
  wait = null;
  if (s && view.isConnected) M.set(s);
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
