/* ===== po nagraniu: podsumowanie, zapis na mapę, „Moje nagrania”, GPX i film z przejścia (docs/nagrywanie.md) ===== */
const nrGrey = "#8a93a3",
  nrRunCol = c => PS_COL[c] || nrGrey,
  nrDate = t => new Date(t).toLocaleDateString(LOC(), { weekday: "short", day: "numeric", month: "long", year: "numeric" }),
  nrDay0 = m => isoDay(new Date(m.t0));
/* klucz trasy z zapisu → nazwa i kolor */
function nrRunTitle(k) {
  const [, n = "", c] = k.split("|"),
    bare = /^-?\d+\.\d{4},/.test(n);
  return { t: psTitle({ n: bare ? "" : n, m: PS_NAMES[k] || "" }), c: bare ? null : +c };
}
/* policzone nagranie: { ...nrWalk albo nrDay, all } */
async function nrCalc(m) {
  const all = await nrPts(m.id);
  if (all.length < 2) return null;
  const o = m.mode === "w" ? await nrDay(all) : await nrWalk(all, !m.nocut);
  if (m.mode === "w") {
    o.near = nrResorts(all, o);
    /* poprawki człowieka: ile razy naprawdę */
    o.count = {};
    o.runs.forEach(z => (o.count[z.k] = z.n));
    Object.assign(o.count, m.fix || {});
  } else {
    /* to, co odhaczyło się w drodze, zostaje, nawet gdy podsumowanie nie ma danych; cofnięte w drodze jest odznaczone */
    (m.hits || []).forEach(h => {
      if (o.hits.some(x => x.k === h.k || norm(nrName(x.k)) === norm(nrName(h.k))) || !nrName(h.k)) return;
      const [id, i] = h.k.split("|");
      o.hits.push({ k: h.k, t: h.t, d: 0, x: { r: byIdS[id], h: byIdS[id].hikes[+i], i: +i } });
    });
    o.hits.sort((a, b) => a.t - b.t);
  }
  return o;
}
/* nazwa na liście: zimą ośrodek, latem najwyższy minięty punkt */
function nrTitle(m, o) {
  if (m.mode === "w") {
    const r = byIdW[m.rid] || (o.near[0] && o.near[0].r);
    return r ? r.n : tr("Dzień na nartach");
  }
  /* nie każdy szczyt ma wysokość w nazwie („Rysy”), wtedy liczy się wysokość ze śladu */
  const hgt = q => {
    const i = o.E ? o.P.findIndex(p => p[2] >= q.t) : -1;
    return q.x.hgt || hikeNameHgt(q.x.h) || (i < 0 ? 0 : o.E[i]);
  };
  const h = o.hits.slice().sort((a, b) => hgt(b) - hgt(a))[0];
  return h ? hkShort(h.x.h) : tr((o.up || 0) < 150 && o.m < 10000 ? "Spacer" : "Wędrówka");
}
/* linie śladu na mapie podsumowania; { type, features } z kolorem i rodzajem: a = ślad, g = przerwa, l = wyciąg */
function nrGeo(m, o) {
  const F = [],
    add = (P, c, k) =>
      P.length > 1 && F.push({ type: "Feature", properties: { c, k }, geometry: { type: "LineString", coordinates: P.map(q => [q[0], q[1]]) } }),
    seg = (a, b, c, k) =>
      nrParts(nrThin(o.P.slice(a, b + 1), 4)).forEach(L => F.push({ type: "Feature", properties: { c, k }, geometry: { type: "LineString", coordinates: L } }));
  if (m.mode === "w") {
    let from = 0;
    const L = [
      ...o.U.map(u => ({ a: u.a, b: u.b, k: "l" })),
      ...o.D.map(d => ({ a: d.a, b: d.b, k: "a", c: nrRunCol((d.runs.slice().sort((p, q) => q.m - p.m)[0] || { o: { p: {} } }).o.p.c) }))
    ].sort((p, q) => p.a - q.a);
    L.forEach(x => {
      if (x.a > from) seg(from, x.a, nrGrey, "l");
      seg(x.a, x.b, x.k === "l" ? nrGrey : x.c, x.k);
      from = Math.max(from, x.b);
    });
    if (from < o.P.length - 1) seg(from, o.P.length - 1, nrGrey, "l");
  } else seg(0, o.P.length - 1, "#1a73cf", "a");
  o.P.forEach((q, i) => {
    if (!i || !nrIs(q)) return;
    const f = (o.fills || []).find(f => f.i === i);
    add(f ? f.L : [o.P[i - 1], q], f ? "#1a73cf" : nrGrey, "g");
  });
  return { type: "FeatureCollection", features: F };
}
async function nrSum(id, st) {
  const m = (await nrList()).find(x => x.id === id);
  if (!m) return;
  const W = m.mode === "w";
  if (MODE !== m.mode) setMode(m.mode); // podkład i nazwy z tej samej pory roku
  const ov = ovBox();
  ov.innerHTML = `<div class="card hmc rtv nrv"><div id="rtmap" class="rtmap rtvmap"></div>
<div class="rtvtop"><div class="rtvname nrtop"><b id="nrtt">${tr("Liczę…")}</b></div><button type="button" class="ovx" id="rtcx" aria-label="${tr("Zamknij")}">✕</button></div>
<div class="rtvsh" id="rtsh"><div class="nrbody" id="nrbody"><div class="rtnum wait"><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span></div></div></div></div>`;
  const card = ov.querySelector(".nrv"),
    here = () => card.isConnected && ov.style.display !== "none";
  $("rtcx").onclick = closeAccount;
  let o = null;
  try {
    o = await nrCalc(m);
  } catch (e) {
    console.warn("nagranie:", e);
  }
  if (!here()) return;
  if (!o) {
    $("nrtt").textContent = nrDate(m.t0);
    $("nrbody").innerHTML =
      `<p class="small">${tr("Nie udało się odczytać tego nagrania.")}</p><button type="button" class="btn" id="nrdel">${IC.trash}${tr("Usuń")}</button>`;
    $("nrdel").onclick = async () => (await nrDel(id), closeAccount());
    return;
  }
  m.name = nrTitle(m, o);
  m.sum = W ? { m: o.m, n: o.D.length, sec: o.sec } : wdSum(m, o);
  if (!nrLs() || nrLs().m.id !== id) nrMeta(m).catch(() => {});
  const map = await nrMap(m, o, here);
  if (!here()) return;
  nrBody(m, o, map);
  if (map && !st) {
    /* cały ślad nad panelem, którego wysokość znamy dopiero teraz */
    const B = new maplibregl.LngLatBounds();
    o.P.forEach(q => B.extend([q[0], q[1]]));
    map.fitBounds(B, { padding: { top: 90, bottom: $("rtsh").offsetHeight + 20, left: 36, right: 36 }, maxZoom: 15, duration: 0 });
  }
  if (st && map) {
    /* powrót z filmu 3D na płasko */
    for (let i = 0; i < 60 && here() && !map.isStyleLoaded(); i++) await new Promise(k => setTimeout(k, 100));
    if (here()) nrFilm(m, o, map, st);
  }
}
/* mapa podsumowania; zwalnia się z oknem jak rtMap */
async function nrMap(m, o, here) {
  const box = $("rtmap");
  try {
    await mlLoad();
    const style = await rtStyle();
    if (!here()) return null;
    const B = new maplibregl.LngLatBounds();
    o.P.forEach(q => B.extend([q[0], q[1]]));
    const map = new maplibregl.Map({
      container: box,
      style,
      bounds: B,
      fitBoundsOptions: { padding: { top: 84, bottom: Math.round(box.clientHeight * 0.52), left: 36, right: 36 }, maxZoom: 15 },
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false
    });
    box.rtMl = map;
    const ov = $("acctov"),
      drop = new MutationObserver(() => {
        if (box.isConnected && ov.style.display !== "none") return;
        drop.disconnect();
        map.remove();
      });
    drop.observe(ov, { childList: true, attributes: true, attributeFilter: ["style"] });
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "top-left");
    map.on("load", () => {
      const w = k => ["interpolate", ["linear"], ["zoom"], 9, 2 * k, 13, 3.6 * k, 16, 6 * k],
        kind = k => ["==", ["get", "k"], k],
        round = { "line-cap": "round", "line-join": "round" };
      map.addSource("nrs", { type: "geojson", data: nrGeo(m, o) });
      [
        ["nrs-l", kind("l"), w(0.6), ["get", "c"], null],
        ["nrs-g", kind("g"), w(0.8), ["get", "c"], [0.3, 2]],
        ["nrs-c", kind("a"), w(1.8), "#ffffff", null],
        ["nrs-a", kind("a"), w(1), ["get", "c"], null]
      ].forEach(([id, filter, width, color, dash]) =>
        map.addLayer({
          id,
          type: "line",
          source: "nrs",
          filter,
          layout: round,
          paint: { "line-width": width, "line-color": color, ...(dash ? { "line-dasharray": dash } : {}) }
        })
      );
      map.rtHide = ["nrs-l", "nrs-g", "nrs-c", "nrs-a"];
    });
    const mk = (ll, h) => {
      const e = document.createElement("div");
      e.className = "rtmk nrm";
      e.innerHTML = h;
      return new maplibregl.Marker({ element: e }).setLngLat(ll).addTo(map);
    };
    const a = o.P[0],
      z = o.P[o.P.length - 1];
    if (rnM(a, z) > 60) mk([a[0], a[1]], `<b class="rtno st">${wkIc(WK_IC.play)}</b>`);
    mk([z[0], z[1]], `<b class="rtno st">${IC.flag}</b>`);
    if (m.mode === "s") o.pins = o.hits.map((h, i) => ({ k: h.k, el: mk(h.x.h.ll, `<b class="rtno on">${i + 1}</b>`).getElement() }));
    return map;
  } catch (e) {
    box.innerHTML = `<div class="small" style="padding:90px 16px">${tr("Nie udało się wczytać mapy.")}</div>`;
    return null;
  }
}
/* profil z prawdziwych wysokości: ten sam rysunek co przy trasie */
function nrProf(m, o) {
  if (!o.E) return "";
  const key = "nr|" + m.id;
  if (!RTE.prof.has(key)) {
    const f = nrLineOf(m, o);
    RTE.prof.set(key, { r: null, prof: f.prof, pts: f.pts, marks: [] });
  }
  return `<div class="rtprof" data-k="${key}" onclick="rtProfTap(event, this)">${rtProfSvg(key)}</div>`;
}
function nrBody(m, o, map) {
  const W = m.mode === "w",
    saved = m.st === "ok",
    num = (v, u, s) => `<span><b>${v}${u ? ` <i>${u}</i>` : ""}</b><small>${tr(s)}</small></span>`,
    note = (ic, t, act, l) =>
      `<div class="nrn">${ic}<span>${t}${act ? ` <button type="button" class="plnk" data-n="${act}">${tr(l)}</button>` : ""}</span></div>`,
    notes = [];
  $("nrtt").innerHTML = `${esc(m.name)}<small>${esc(nrDate(m.t0))}</small>`;
  if (o.miss) notes.push(note(IC.cloud, tr("Brakuje danych z tej okolicy, bo nie ma zasięgu. Ślad jest zapisany."), "re", "Policz jeszcze raz"));
  if (o.gaps) notes.push(note(IC.warn, `${tr("Przerwy w nagraniu:")} ${o.gaps}${o.gapM ? `, ${tr("uzupełnione po szlaku:")} ${nrKm(o.gapM)} km` : ""}`));
  if (o.cut) notes.push(note(IC.plane, tr("Dojazd samochodem jest odcięty."), "cut", "Przywróć"));
  if (isIOS() && !isStandalone() && !trkLive())
    notes.push(note(IC.phone, tr("Safari może skasować ślad po 7 dniach bez otwierania strony. Dodaj aplikację do ekranu początkowego albo zapisz GPX.")));
  let h = "";
  if (W) {
    const r = byIdW[m.rid] || (o.near[0] && o.near[0].r),
      K = Object.keys(o.count).sort((a, b) => o.count[b] - o.count[a] || a.localeCompare(b)),
      gap = o.D.filter(d => d.gap && !d.runs.length).length;
    h = `<div class="rtnum">${num(o.D.length, "", plur(o.D.length, "zjazd", "zjazdy", "zjazdów"))}${num(nrKm(o.m), "km", "w dół")}${num(Math.round(o.vm), "km/h", "najszybciej")}</div>
<p class="nrsub">${[o.E && `↓ ${Math.round(o.drop / 10) * 10} m`, o.U.filter(u => !u.down).length && `${tr("Wyciągi:")} ${o.U.filter(u => !u.down).length}`, `${tr("Czas:")} ${nrMin(Math.round((skdSpan(o)[1] - skdSpan(o)[0]) / 60))}`, gap && `${tr("w przerwach:")} ${gap}`].filter(Boolean).join(" · ")}</p>
${notes.join("")}
${
  o.near.length
    ? `<div class="nrres" role="group" aria-label="${tr("Ośrodek")}">${(saved ? [{ r }] : o.near)
        .map(q => `<button type="button" data-r="${esc(q.r.id)}" aria-pressed="${q.r === r}"${saved ? " disabled" : ""}>${esc(q.r.n)}</button>`)
        .join("")}</div>`
    : note(IC.pin, tr("W pobliżu nie ma ośrodka z bazy, więc dzień zostaje tylko w nagraniach."))
}
${
  K.length
    ? `<h4 class="nrh4">${tr("Twoje trasy")}</h4><div class="nrruns">${K.map(k => {
        const p = (o.runs.get(k) || {}).p,
          q = p ? { t: psTitle(p), c: p.c } : nrRunTitle(k);
        return `<div class="nrrow"><i class="wkd" style="background:${nrRunCol(q.c)}"></i><b>${esc(q.t)}</b>${
          saved
            ? `<em>×${o.count[k]}</em>`
            : `<button type="button" data-f="-1" data-k="${esc(k)}" aria-label="${tr("Mniej")}">−</button><em>${o.count[k]}</em><button type="button" data-f="1" data-k="${esc(k)}" aria-label="${tr("Więcej")}">＋</button>`
        }</div>`;
      }).join("")}</div>`
    : o.D.length
      ? `<p class="small">${tr("Nie rozpoznałem tras z bazy, zjazdy i tak się liczą.")}</p>`
      : ""
}`;
  } else {
    h = `<div class="rtnum">${num(nrKm(o.m + o.gapM), "km", "długość")}${num(o.E ? "↑ " + Math.round(o.up / 10) * 10 : "–", o.E ? "m" : "", "w górę")}${num(nrMin(Math.round(o.sec / 60)).replace(/(h|min)/g, "<i>$1</i>"), "", "cały czas")}</div>
<p class="nrsub">${tr("W ruchu:")} ${nrMin(Math.round(o.move / 60))}${o.brk.length ? ` · ${tr("Przerwy:")} ${nrMin(Math.round(o.brk.reduce((s, b) => s + b.b - b.a, 0) / 60))}` : ""}</p>
${nrProf(m, o)}${notes.join("")}
${
  o.hits.length
    ? `<h4 class="nrh4">${tr("Minięte punkty")}</h4><div class="rtchl">${o.hits
        .map((q, i) => {
          const was = hkDone(q.k);
          return `<label class="rtchk"><b class="rtno on">${i + 1}</b><b>${esc(nrName(q.k))}</b><small>${naHour(m.t0 + q.t * 1000)}${q.gap ? ", " + tr("w przerwie") : ""}${was && !saved ? ", " + tr("już zaliczone") : ""}</small>${
            saved ? "" : `<input type="checkbox" data-k="${esc(q.k)}"${(m.off || []).includes(q.k) ? "" : " checked"}>`
          }</label>`;
        })
        .join("")}</div>`
    : `<p class="small">${tr("Nie było po drodze punktów z bazy.")}</p>`
}`;
  }
  /* zapisany dzień na nartach, do którego należy to nagranie */
  const dayOf = () => skdAll().find(x => x.day === nrDay0(m) && trkOfDay(x, [m]).length);
  const canBack = !saved && !NR.on && Date.now() - (m.t0 + (m.seen || 0) * 1000) < NR_BACK;
  $("nrbody").innerHTML =
    `${h}<div class="rtvbtns nract">${saved ? (!W || dayOf() ? `<button type="button" class="btn pri" data-n="day">${tr("Zobacz dzień")}</button>` : `<span class="meok">${IC.check}${tr("Zapisane")}</span>`) : `<button type="button" class="btn pri" data-n="save">${tr("Zapisz")}</button>`}<button type="button" class="btn${saved && W && !dayOf() ? " pri" : ""}" data-n="film">${wkIc(WK_IC.play)}${tr("Film")}</button><button type="button" class="btn" data-n="gpx">${IC.dl}GPX</button></div>
<div class="rtlinks nrlinks">${canBack ? `<button type="button" data-n="back">${tr("Wróć do nagrywania")}</button>` : ""}${saved ? "" : `<button type="button" data-n="mode">${tr(W ? "To była wędrówka" : "To był dzień na nartach")}</button>`}<button type="button" data-n="del">${tr("Usuń nagranie")}</button></div>`;
  $("nrbody").onclick = async e => {
    const f = e.target.closest("[data-f]"),
      r = e.target.closest("[data-r]"),
      b = e.target.closest("[data-n]"),
      again = () => {
        const y = $("nrbody").scrollTop;
        nrBody(m, o, map);
        $("nrbody").scrollTop = y;
      };
    if (f) {
      const k = f.dataset.k;
      m.fix = m.fix || {};
      m.fix[k] = o.count[k] = Math.max(0, Math.min(99, o.count[k] + +f.dataset.f));
      f.parentNode.querySelector("em").textContent = o.count[k];
      return void nrMeta(m).catch(() => {});
    }
    if (r) {
      m.rid = r.dataset.r;
      m.name = byIdW[m.rid].n;
      nrMeta(m).catch(() => {});
      return again();
    }
    const n = b && b.dataset.n;
    if (n === "re") nrSum(m.id);
    else if (n === "cut") {
      m.nocut = true;
      RTE.prof.delete("nr|" + m.id);
      await nrMeta(m).catch(() => {});
      nrSum(m.id);
    } else if (n === "mode") {
      /* włączone nie to, co trzeba: ten sam ślad liczony drugim sposobem */
      m.mode = W ? "s" : "w";
      m.fix = m.rid = undefined;
      RTE.prof.delete("nr|" + m.id);
      await nrMeta(m).catch(() => {});
      nrSum(m.id);
    } else if (n === "back") nrBack(m.id);
    else if (n === "day") W ? skdOpen(dayOf().place, nrDay0(m)) : wdOpen(m, o);
    else if (n === "gpx") nrGpxGo(m);
    else if (n === "film") nrFilm(m, o, map, {});
    else if (n === "save") nrSave(m, o, again);
    else if (n === "del") {
      if (
        !(await appConfirm(tr(saved ? "Usunąć ślad? Zapisane punkty i dni zostaną." : "Usunąć to nagranie? Nie da się go odzyskać."), {
          ok: "Usuń",
          bad: true
        }))
      )
        return;
      await nrDel(m.id);
      wdLoad(true);
      closeAccount();
    }
  };
  $("nrbody").onchange = e => {
    const c = e.target.closest("input[data-k]");
    if (!c) return;
    m.off = (m.off || []).filter(k => k !== c.dataset.k);
    if (!c.checked) m.off.push(c.dataset.k);
    nrMeta(m).catch(() => {});
  };
}
const hkDone = k => {
  const [id, i] = k.split("|"),
    v = sVisits[id];
  return !!(v && v.done && v.done[i]);
};
/* zapis na mapę: latem punkty z datą, zimą dzień z km i liczbą zjazdów; „Cofnij” przywraca stan sprzed zapisu */
async function nrSave(m, o, again) {
  const day = nrDay0(m),
    bk = {},
    V = m.mode === "w" ? wVisits : sVisits,
    keep = id => id in bk || (bk[id] = V[id] ? JSON.stringify(V[id]) : null);
  let n = 0,
    sk = null;
  if (m.mode === "s")
    o.hits
      .filter(q => !(m.off || []).includes(q.k))
      .forEach(({ k }) => {
        const [id, i] = k.split("|");
        keep(id);
        const v = (V[id] = V[id] || newEntry("v")),
          was = v.done && v.done[i],
          d = (v.hd && v.hd[i]) || "";
        meTick(v, id, i);
        /* kolejne przejście: następna data obok starej; dziś dopisane na mapie nie dubluje się */
        v.hd[i] = was && d ? (hikeDates(d).includes(day) ? d : d + "," + day) : day;
        n++;
      });
  else {
    const r = byIdW[m.rid] || (o.near[0] && o.near[0].r);
    if (r && o.D.length) {
      keep(r.id);
      nrSaveW(r.id, day, o);
      sk = { id: r.id, old: skdSave(skdFromDay(m, o, r.id, day)) };
      n = 1;
    }
  }
  m.st = "ok";
  if (m.mode === "s") m.sum = wdSum(m, o);
  await nrMeta(m).catch(() => {});
  wdLoad(true);
  if (n) {
    scheduleSave();
    renderAll();
  }
  track("nagranie-zapis");
  again();
  undoBar(tr(n ? "Zapisane na mapie" : "Nagranie zapisane"), async () => {
    Object.keys(bk).forEach(id => {
      if (bk[id]) V[id] = JSON.parse(bk[id]);
      else delete V[id];
    });
    if (sk) skdRestore(sk.id, day, sk.old);
    m.st = "end";
    await nrMeta(m).catch(() => {});
    wdLoad(true);
    scheduleSave();
    renderAll();
    if ($("nrbody")) again();
  });
}
/* dzień na nartach do wizyty: dzień z importu dostaje km, wizyta ręczna dzień i km, a gdy nie ma żadnej z tego miesiąca, powstaje nowa */
function nrSaveW(id, day, o) {
  const v = (wVisits[id] = wVisits[id] || newEntry("v")),
    y = day.slice(0, 4),
    mo = day.slice(5, 7),
    r1 = x => Math.round(x * 10) / 10,
    km = r1(o.m / 1000),
    vm = Math.round(o.vm) || null,
    today = day === isoDay(new Date()),
    top = (a, b) => Math.max(a || 0, b || 0) || null;
  v.s = "v";
  v.stays = v.stays || [];
  const S = v.stays,
    near = s => (s.dl || []).some(x => Math.abs(hiDn(x.t) - hiDn(day)) <= HI.gap),
    ex = { n: o.D.length, dr: Math.round(o.drop) || null },
    had = S.find(s => (s.dl || []).some(x => x.t === day)),
    imp = had || S.find(near),
    man = !imp && S.find(s => !s.dl && String(s.y) === y && String(s.m).padStart(2, "0") === mo);
  if (imp) {
    const x = imp.dl.find(x => x.t === day);
    if (x) ((x.km = r1(x.km + km)), (x.vm = top(x.vm, vm)), (x.n = (x.n || 0) + ex.n), (x.dr = (x.dr || 0) + (ex.dr || 0) || null));
    else {
      imp.dl.push({ t: day, km, vm, ...ex });
      imp.dl.sort((a, b) => a.t.localeCompare(b.t));
      imp.d = (+imp.d || 0) + 1;
    }
    imp.km = r1((+imp.km || 0) + km);
    imp.vm = top(imp.vm, vm);
  } else if (man) {
    /* ten dzień mógł być już dopisany: przyciskiem „Dopisz dzisiejszy dzień” albo wcześniejszym nagraniem */
    if (!(today && meDone(id)) && !(v.rz && v.rz[day])) man.d = (+man.d || 0) + 1;
    man.km = r1((+man.km || 0) + km);
    man.vm = top(man.vm, vm);
  } else v.stays = sortStays([...S, { y, m: mo, d: 1, km, vm }]);
  /* ile razy którą trasą: { dzień: { klucz trasy: ile } } */
  const z = ((v.rz = v.rz || {})[day] = v.rz[day] || {});
  Object.entries(o.count).forEach(([k, n]) => n > 0 && (z[k] = (z[k] || 0) + n));
  if (today)
    try {
      localStorage.setItem(meDayKey(id), day);
    } catch (e) {}
}
/* karta ośrodka: ile razy którą trasą, ze wszystkich nagrań */
function nrRunsHtml(id) {
  const v = visits[id],
    N = {};
  if (MODE !== "w" || !v || !v.rz) return "";
  Object.values(v.rz).forEach(z => Object.entries(z).forEach(([k, n]) => (N[k] = (N[k] || 0) + n)));
  const K = Object.keys(N).sort((a, b) => N[b] - N[a]);
  if (!K.length) return "";
  /* klucz ma tylko numer i kolor: nazwy dochodzą z danych tras */
  setTimeout(async () => {
    const M = new Map((await psRuns(byIdW[id]).catch(() => [])).map(p => [p.k, p]));
    document.querySelectorAll(".nrcard [data-k]").forEach(e => M.has(e.dataset.k) && (e.textContent = psTitle(M.get(e.dataset.k))));
  });
  return `<div class="nrcard"><h4 class="nrh4">${tr("Twoje zjazdy")} <small>${K.reduce((s, k) => s + N[k], 0)}</small></h4><div class="nrr">${K.slice(0, 20)
    .map(k => {
      const q = nrRunTitle(k);
      return `<span><i class="wkd" style="background:${nrRunCol(q.c)}"></i><u data-k="${esc(k)}">${esc(q.t)}</u> <b>×${N[k]}</b></span>`;
    })
    .join("")}</div></div>`;
}
/* ---------- lista ---------- */
async function nrMine() {
  const L = await nrList(),
    sent = trkLive() ? trkReg().sent : {};
  rtFrame(
    tr("Moje nagrania"),
    tr(trkLive() ? "Ślady są na Twoim koncie, widzisz je tylko Ty" : "Ślady są tylko w tym telefonie"),
    L.length
      ? `<div class="nrlist">${L.map(m => {
          const s = m.sum,
            W = m.mode === "w";
          return `<button type="button" class="nrit" data-id="${m.id}">${W ? IC.skis : IC.boot}<span><b>${esc(m.name || tr(W ? "Dzień na nartach" : "Wędrówka"))}</b><small>${esc(nrDate(m.t0))}${s ? ` · ${nrKm(s.m)} km${W ? ` · ${s.n} ${tr(plur(s.n, "zjazd", "zjazdy", "zjazdów"))}` : ` · ${nrMin(Math.round(s.sec / 60))}`}` : ""}</small></span>${m.st === "ok" ? "" : `<em>${tr("do zapisania")}</em>`}${sent[m.id] ? `<i class="nrcl" title="${tr("Na koncie")}">${IC.cloud}</i>` : ""}</button>`;
        }).join("")}</div>`
      : `<p class="small">${tr("Nie masz jeszcze nagrań. Zacznij na mapie: „Gdzie jestem”, a potem „Idę” albo „Jeżdżę”.")}</p>`
  );
  $("rtcx").onclick = closeAccount;
  document.querySelectorAll(".nrit").forEach(
    b =>
      (b.onclick = () => {
        const m = L.find(x => x.id === +b.dataset.id);
        return m.mode === "s" && m.st === "ok" ? wdOpen(m) : nrSum(m.id);
      })
  );
}
/* ---------- GPX ---------- */
function nrGpx(m, P) {
  const x = s => String(s).replace(/[<>&"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]),
    seg = [[]];
  P.forEach(q => {
    if (nrIs(q) && seg[seg.length - 1].length) seg.push([]);
    seg[seg.length - 1].push(
      `<trkpt lat="${q[1]}" lon="${q[0]}">${q[3] != null ? `<ele>${q[3]}</ele>` : ""}<time>${new Date(m.t0 + q[2] * 1000).toISOString()}</time></trkpt>`
    );
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Mountained" xmlns="http://www.topografix.com/GPX/1/1"><metadata><time>${new Date(m.t0).toISOString()}</time></metadata><trk><name>${x(m.name || "Mountained")}</name><type>${m.mode === "w" ? "alpine_skiing" : "hiking"}</type>${seg.map(s => `<trkseg>${s.join("\n")}</trkseg>`).join("")}</trk></gpx>`;
}
async function nrGpxGo(m) {
  const name = `${nrDay0(m)} ${norm(m.name || "slad").replace(/[^a-z0-9]+/g, "-")}.gpx`,
    text = nrGpx(m, await nrPts(m.id)),
    f = new File([text], name, { type: "application/gpx+xml" });
  if (navigator.canShare && navigator.canShare({ files: [f] }) && (isIOS() || hiAndroid()))
    try {
      return await navigator.share({ files: [f] });
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(f);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
/* ---------- film z przejścia ---------- */
/* linia do filmu i profilu: V = [{ll, c, t, e}], w lukach droga po szlaku; prof = [[m, wysokość]] */
function nrLineOf(m, o) {
  const W = m.mode === "w",
    ix = new Map(o.P.map((q, i) => [q, i])),
    col = [];
  if (W) {
    o.U.forEach(u => col.push([u.a, u.b, "l"]));
    o.D.forEach(d => col.push([d.a, d.b, (d.runs.slice().sort((p, q) => q.m - p.m)[0] || { o: { p: { c: 4 } } }).o.p.c]));
  }
  const V = [],
    put = (ll, c, t, e) => {
      const z = V[V.length - 1];
      if (z && rnM(z.ll, ll) < 0.5) return void (z.t = t);
      V.push({ ll, c, t, e });
    };
  nrThin(o.P, 5).forEach(q => {
    const i = ix.get(q),
      e = o.E ? o.E[i] : 0;
    let c = 5;
    if (W) c = (col.find(([a, b]) => i >= a && i < b) || [0, 0, 5])[2];
    else if (o.g && o.g.G) c = (rnSnap(o.g, q, 30) || { k: 5 }).k;
    const f = nrIs(q) && (o.fills || []).find(f => f.i === i);
    if (f) {
      const all = f.m || 1,
        z = V[V.length - 1];
      let d = 0;
      f.L.forEach((ll, j) => {
        if (!j) return;
        d += rnM(f.L[j - 1], ll);
        const u = Math.min(1, d / all);
        put([ll[0], ll[1]], c, f.t0 + (f.t1 - f.t0) * u, (z ? z.e : e) + (e - (z ? z.e : e)) * u);
      });
    }
    put([q[0], q[1]], c, q[2], e);
  });
  const { len, at } = wkLine(V);
  return { V, len, at, prof: V.map(v => [v.d, v.e]), pts: V.map(v => v.ll) };
}
function nrFilmPlan(m, o) {
  const W = m.mode === "w",
    { V, len, at, prof } = nrLineOf(m, o),
    t0 = V[0].t,
    key = "nrf|" + m.id,
    val = d => {
      const { i } = at(d),
        a = V[i],
        b = V[Math.min(V.length - 1, i + 1)],
        f = b.d > a.d ? Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d))) : 0;
      return { t: a.t + (b.t - a.t) * f, e: a.e + (b.e - a.e) * f };
    },
    when = t => (V.find(v => v.t >= t) || V[V.length - 1]).d,
    tot = Math.max(1, Math.round((V[V.length - 1].t - t0) / 60)),
    marks = [{ d: 0, k: "a" }, ...(W ? [] : o.hits.map(h => ({ d: when(h.t), k: h.k }))), { d: len, k: "z" }].sort((a, b) => a.d - b.d),
    clock = d => naHour(m.t0 + val(d).t * 1000);
  RTE.prof.set(key, { prof, marks: [], pts: V.map(v => v.ll) });
  const w = { r: null, p: [], key, net: mlEmpty(), hard: [], V, len, at, marks, T: [], tot };
  Object.assign(w, wkFilm(len, [], marks, W ? 48 : 32));
  w.at2 = d => ({ e: val(d).e, up: 0, min: (val(d).t - t0) / 60 });
  /* kto i jak jedzie w filmie: rodzaj wyciągu z mapy, zjazd z prędkością w km/h, postój */
  if (W)
    w.jak = d => {
      const s = val(d).t,
        u = o.U.find(u => s >= o.P[u.a][2] && s < o.P[u.b][2]),
        a = V[at(d).i],
        b = V[Math.min(V.length - 1, at(d).i + 1)],
        v = b.t > a.t ? ((b.d - a.d) / (b.t - a.t)) * 3.6 : 0;
      if (u) return { k: u.free && v < 4 ? "stoi" : WKZ.lift(psInfo(u.o.p).t) };
      return { k: v > 5 ? "zjazd" : "stoi", v };
    };
  w.col = W ? { 0: PS_COL[0], 1: PS_COL[1], 2: PS_COL[2], 3: PS_COL[3], 4: nrGrey, l: "#4a5568", 5: nrGrey } : null;
  w.name = k => (k === "a" ? tr("start") : k === "z" ? tr("koniec") : nrName(k));
  w.foot = esc(`${m.name}, ${nrDate(m.t0)}`);
  w.say = (d, q, end) => {
    const dot = c => `<i class="wkd" style="background:${c}"></i>`;
    if (end)
      return { ic: IC.flag, t: esc(m.name), s: W ? `${o.D.length} ${tr(plur(o.D.length, "zjazd", "zjazdy", "zjazdów"))}, ${nrKm(o.m)} km` : `${nrKm(len)} km` };
    if (W) {
      const s = val(d).t,
        u = o.U.find(u => s >= o.P[u.a][2] && s < o.P[u.b][2]),
        j = o.D.findIndex(x => s >= x.t0 && s <= x.t1),
        top = j >= 0 && o.D[j].runs.slice().sort((p, q) => q.m - p.m)[0];
      if (u) return { ic: IC.lift, t: esc(u.o.p.n || tr("Wyciąg")), s: clock(d) };
      if (j >= 0) return { ic: IC.skis, t: `${tr("Zjazd")} ${j + 1}`, s: top ? dot(nrRunCol(top.o.p.c)) + esc(psTitle(top.o.p)) : clock(d) };
      return { ic: IC.skis, t: clock(d), s: esc(m.name) };
    }
    const h = marks.find(x => x.k.length > 1 && Math.abs(x.d - d) < Math.max(60, len / 60)),
      c = V[q.i].c;
    if (h) return { ic: IC.check, t: esc(nrName(h.k)), s: clock(h.d) };
    return { ic: IC.foot, t: clock(d), s: c < 5 ? dot(TN_COL[c]) + tr(TN_NAME[c] + " szlak") : tr("Poza znakowanym szlakiem") };
  };
  return w;
}
/* 3D, gdy telefon i sieć dają radę; st.flat = wróciliśmy z 3D na płasko */
function nrFilm(m, o, map, st) {
  const w = nrFilmPlan(m, o),
    can3 = window.WebGL2RenderingContext && (s => nrFilm3(m, o, w, s));
  if (!("t" in st) && can3 && wk3ok()) return can3({});
  if (!map) return can3 && can3({});
  const box = $("rtmap");
  (map.rtHide || []).forEach(l => map.getLayer(l) && map.setLayoutProperty(l, "visibility", "none"));
  wkOpen(w, { map, card: document.querySelector("#acctov .nrv"), box, pins: o.pins || [], st, solid: can3 || null, back: () => nrSum(m.id) });
}
function nrFilm3(m, o, w, st) {
  const near = m.mode === "w" ? byIdW[m.rid] || (o.near[0] && o.near[0].r) : o.hits[0] && o.hits[0].x.r,
    c = { x: o.P[0][0], y: o.P[0][1] },
    r = near || R.reduce((a, b) => (km2(c, b) < km2(c, a) ? b : a)),
    back = () => nrSum(m.id),
    P = [
      { k: "a", n: tr("start"), ll: w.V[0].ll },
      ...(m.mode === "w" ? [] : o.hits.map(h => ({ k: h.k, n: nrName(h.k), ll: h.x.h.ll }))),
      { k: "z", n: tr("koniec"), ll: w.V[w.V.length - 1].ll }
    ];
  m3Open({
    t: m.name,
    r,
    own: true,
    back,
    ready: (map, ok, api) => {
      api.still();
      map.setMaxBounds(null);
      wkOpen(w, {
        map,
        card: api.kb.closest(".m3c"),
        m3: true,
        ok,
        pins: m.mode === "w" ? [] : api.pins.map((p, i) => ({ k: P[i].k, el: p.getElement() })),
        st,
        flat: s => nrSum(m.id, s),
        back
      });
    },
    cards: () =>
      P.map((q, i) => ({
        k: i,
        ll: q.ll,
        n: q.n,
        no: i && i < P.length - 1 ? i : null,
        html: () => `<div class="m3kn"><b>${esc(q.n)}</b></div>`,
        act: () => {}
      }))
  });
}
