/* ---------- arkusz szczegółów ---------- */
let curId = null,
  confirmDel = false,
  armedStay = -1;
const stayKey = st => st.y + "-" + (st.m || "00");
function openSheet(id) {
  if (OUTF && OUTF.out && $("v-mapa").classList.contains("on") && outAt(id)) return;
  return openSheet1.apply(null, arguments);
}
function openSheet1(id) {
  if (curId !== id) {
    hkOpen.clear();
    hkMine.clear();
    TRV = null;
  }
  LWFROM = (LOW || LWFROM) && curId === id;
  if (LOW) lowHide();
  if (!LWFROM) LOWH = null;
  curId = id;
  recentAdd(id);
  tip("karta");
  confirmDel = false;
  armedStay = -1;
  document.body.classList.add("shopen");
  lwSync();
  if (visits[id] && visits[id].s === "v") visits[id].stays.sort((a, b) => stayKey(b).localeCompare(stayKey(a)));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches,
    old = $("sheet"),
    fresh = !(old.style.display === "block" && !old.classList.contains("out"));
  if (fresh && !still) SHUNTIL = Date.now() + 320;
  renderSheet();
  clearTimeout(closeSheet._t);
  const bg = $("sheetbg");
  bg.classList.remove("out");
  bg.style.display = "block";
  const sh = $("sheet");
  const was = sh.style.display === "block" && !sh.classList.contains("out");
  sh.classList.remove("out", "tolow");
  bg.classList.remove("tolow");
  sheetClean();
  sh.style.display = "block";
  if (was) {
    sh.scrollTop = 0;
    mapRefresh();
    return;
  }
  /* z listy, rankingu i wyjazdu karta wjeżdża z boku, z mapy i niskiej karty od dołu */
  const side = !still && !LWFROM && !document.body.classList.contains("wide") && !$("v-mapa").classList.contains("on");
  sh.classList.remove("open");
  sh.classList.toggle("side", side);
  void sh.offsetWidth;
  sh.classList.add("open");
  sh.scrollTop = 0;
  if (side) sheetUnder(true);
  if (!still) sheetStage(sh);
  mapRefresh();
}
let SHUNTIL = 0; // do kiedy trwa ruch otwierania karty (mapa 3D rusza dopiero potem)
/* widok pod kartą cofa się w lewo przy wejściu z boku i wraca przy zamknięciu */
function sheetUnder(on) {
  const v = document.querySelector(".view.on"),
    a = ["none", "translateX(-25%)"];
  if (v && v.animate) v.animate({ transform: on ? a : a.reverse() }, { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
}
/* dwa etapy pierwszego otwarcia: w pierwszej klatce nagłówek, przyciski i liczby, reszta treści tuż po niej */
function sheetStage(sh) {
  const b = sh.querySelector(".phb"),
    cut = b && b.querySelector("#sstat,.two,.phst");
  if (!cut) return;
  const L = [];
  for (let e = cut.nextElementSibling; e; e = e.nextElementSibling) L.push(e);
  L.forEach(e => e.classList.add("st2"));
  requestAnimationFrame(() =>
    setTimeout(() => {
      L.forEach(e => e.classList.replace("st2", "stin"));
      setTimeout(() => L.forEach(e => e.classList.remove("stin")), 300);
    })
  );
}
function closeSheet() {
  M3BACK = null;
  const was = !!curId;
  if (LOW) lowHide(true);
  LWFROM = false;
  LOWH = null;
  curId = null;
  aiReturn();
  document.body.classList.remove("shopen");
  mapRefresh();
  if (_vPulse && Date.now() - _vPulse.t < 8000 && !document.body.classList.contains("wide")) {
    const pid = _vPulse.id;
    _vPulse = null;
    setTimeout(() => mapPulse(pid), 180);
  }
  sheetOut();
  if (was) lwSync();
}
/* sama karta zjeżdża z ekranu (zamknięcie albo powrót do niskiej karty) */
function sheetOut() {
  const sh = $("sheet"),
    bg = $("sheetbg"),
    vis = sh.style.display === "block" && !sh.classList.contains("out"),
    done = () => {
      sh.style.display = "none";
      bg.style.display = "none";
      sh.classList.remove("out", "side");
      bg.classList.remove("out");
      if (!curId) miniDrop();
    };
  clearTimeout(closeSheet._t);
  if (!vis || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
  sh.classList.remove("open");
  sh.classList.add("out");
  bg.classList.add("out");
  const side = sh.classList.contains("side");
  if (side) sheetUnder(false);
  closeSheet._t = setTimeout(done, side ? 300 : 200);
}
$("sheetbg").addEventListener("click", closeSheet);
function emptyMapTap() {
  if (curId && (LOW || document.body.classList.contains("wide"))) closeSheet();
} // klik w puste miejsce mapy zamyka niską kartę, a w trybie szerokim też pełną
/* zapamiętuje to, co zaraz zniknie przy zdejmowaniu „Byłem”, i daje „Cofnij” (przywraca bez „Planuję”) */
function hikeUndo(id, idx, v, keys) {
  const old = [].concat(idx).flatMap(i => keys.filter(k => v[k] && v[k][i] !== undefined).map(k => [k, i, v[k][i]]));
  undoBar("Odznaczono", () => {
    const e = sVisits[id] || (sVisits[id] = newEntry("v"));
    e.s = "v";
    old.forEach(([k, i, x]) => {
      (e[k] = e[k] || {})[i] = x;
      if (k === "done" && e.hp) delete e.hp[i];
    });
    [].concat(idx).forEach(i => arDrop(id, i));
    scheduleSave();
    renderAll();
    if (curId === id) [].concat(idx).forEach(hikeRedraw);
    if (MEP) mePanel();
  });
}
function toggleHike(i) {
  if (!visits[curId]) visits[curId] = newEntry("v");
  const v = visits[curId];
  v.s = "v";
  v.hr = v.hr || {};
  v.hp = v.hp || {};
  let back = null;
  if (v.done[i]) {
    hikeUndo(curId, i, v, ARK);
    arHikes(curId, v, [i]);
    ARK.forEach(k => v[k] && delete v[k][i]);
  } else {
    v.done[i] = 1;
    delete v.hp[i];
    back = arBackHike(curId, v, i);
  }
  scheduleSave();
  renderAll();
  hikeRedraw(i);
  if (back) arSay(back);
}
function togglePlanHike(i) {
  if (!visits[curId]) visits[curId] = newEntry("p");
  const id = curId,
    v = visits[id];
  v.hp = v.hp || {};
  if (v.hp[i]) delete v.hp[i];
  else {
    v.hp[i] = 1;
    if (v.done[i]) {
      hikeUndo(id, i, v, ARK);
      arHikes(id, v, [i]);
      ARK.forEach(k => v[k] && delete v[k][i]);
    }
  }
  scheduleSave();
  renderAll();
  hikeRedraw(i);
}
function setHikeRating(i, n) {
  if (!visits[curId]) visits[curId] = newEntry("v");
  const v = visits[curId];
  v.s = "v";
  v.hr = v.hr || {};
  v.done[i] = 1;
  if (v.hr[i] === n) delete v.hr[i];
  else v.hr[i] = n;
  scheduleSave();
  renderAll();
  hikeRedraw(i);
}
/* zakres etapów trasy wielodniowej (Camino): „od etapu – do etapu” zaznacza wiele szlaków naraz */
const STG = {};
function stageList(r, sec) {
  const L = [];
  (r.hikes || []).forEach((h, i) => {
    if (h.del || h.s !== sec) return;
    const m = /^Etap (\d+):\s*(.+?)\s*→\s*(.+)$/.exec(h.n);
    if (m) L.push({ i, n: +m[1], a: m[2], b: m[3] });
  });
  return L.length >= 3 ? L : null;
}
function stageRangeHtml(r, sec) {
  const L = stageList(r, sec);
  if (!L) return "";
  const st = (STG[curId + "|" + sec] = STG[curId + "|" + sec] || { a: 0, b: L.length - 1 }),
    v = visits[curId];
  const done = L.filter(x => v && v.done[x.i]).length,
    plan = L.filter(x => v && v.hp && v.hp[x.i] && !(v.done && v.done[x.i])).length;
  const opts = (key, sel) => L.map((x, k) => `<option value="${k}"${k === sel ? " selected" : ""}>${x.n} · ${esc(key === "a" ? x.a : x.b)}</option>`).join("");
  return `<div class="stgr" data-sec="${esc(sec)}"><div class="stgt"><b>Zakres etapów</b><span class="small">${done ? done + " z " + L.length + " zrobione" : "Zaznacz naraz wiele etapów"}${plan ? " · " + plan + " planowane" : ""}</span></div>
    <div class="stgs"><label><span class="small">Od etapu</span><select class="sel stga" onchange="stageSet(this,'a')">${opts("a", st.a)}</select></label><label><span class="small">Do etapu</span><select class="sel stgb" onchange="stageSet(this,'b')">${opts("b", st.b)}</select></label></div>
    <div class="stgbt"><button type="button" class="btn sm" onclick="stageApply(this,'v')">✓ Byłem</button><button type="button" class="btn sm" onclick="stageApply(this,'p')">${IC.plan} Planuję</button><button type="button" class="btn sm" onclick="stageApply(this,'x')">Odznacz</button></div></div>`;
}
function stageSet(el, k) {
  const box = el.closest(".stgr"),
    key = curId + "|" + box.dataset.sec,
    st = (STG[key] = STG[key] || { a: 0, b: 0 });
  st[k] = +el.value;
}
function stageApply(el, mode) {
  const box = el.closest(".stgr"),
    sec = box.dataset.sec,
    r = byId[curId];
  if (!r) return;
  const L = stageList(r, sec);
  if (!L) return;
  let a = +box.querySelector(".stga").value,
    b = +box.querySelector(".stgb").value;
  if (a > b) {
    const t = a;
    a = b;
    b = t;
  }
  if (!visits[curId]) visits[curId] = newEntry(mode === "p" ? "p" : "v");
  const v = visits[curId];
  v.hr = v.hr || {};
  v.hp = v.hp || {};
  if (mode !== "v" && mode !== "p") {
    const gone = L.slice(a, b + 1)
      .map(x => x.i)
      .filter(i => v.done[i]);
    if (gone.length) hikeUndo(curId, gone, v, ARK);
    arHikes(curId, v, gone);
  }
  let back = null;
  L.slice(a, b + 1).forEach(x => {
    if (mode === "v") {
      v.done[x.i] = 1;
      delete v.hp[x.i];
      back = arBackHike(curId, v, x.i) || back;
    } else if (mode === "p") {
      if (!v.done[x.i]) v.hp[x.i] = 1;
    } else {
      ARK.forEach(k => v[k] && delete v[k][x.i]);
      delete v.hp[x.i];
    }
  });
  if (mode === "v") v.s = "v";
  scheduleSave();
  renderAll();
  renderSheet();
  if (back) arSay(back);
}
const hkOpen = new Set(),
  hkN = {},
  hkMine = new Set(),
  HOP = {};
const GEAR =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
async function loadHikeOps(pid) {
  if (!(SBC && store.sb)) return;
  const o = HOP[pid];
  if (o && Date.now() - o.t < 120000) return;
  HOP[pid] = { t: Date.now(), list: o ? o.list : [] };
  try {
    const r = await store.sb.rpc("get_hike_opinions", { pid });
    if (r.error) throw r.error;
    HOP[pid] = { t: Date.now(), list: (r.data || []).map(x => Object.assign({}, x, { ord: +x.likes || 0 })) };
    if (curId === pid) phLeadFill(byId[pid]);
    if (curId === pid) hikeRefresh([...new Set(HOP[pid].list.map(x => +x.hike))]);
  } catch (e) {}
}
/* świeże oceny: w wierszu celu podmienia nagłówek i opinie; przyciski i przewinięcie zostają */
function hikeRefresh(list) {
  const r = byId[curId],
    C = renderSheet0.c;
  if (LOW || !r || !C || !C.card) return;
  list.forEach(i => {
    const el = document.querySelector(`#sheet .hike[data-hk="${i}"]:not(.trvb)`);
    if (!el || !C.vis(i)) return;
    const t = document.createElement("div");
    t.innerHTML = C.card(i);
    const head = el.querySelector(".hkhead"),
      nh = t.querySelector(".hkhead");
    if (head && nh) head.innerHTML = nh.innerHTML;
    const ops = el.querySelector(".hops"),
      no = t.querySelector(".hops"),
      x = el.querySelector(".hkx");
    if (no && (ops || x)) {
      if (ops) ops.replaceWith(no);
      else x.prepend(no);
      hikeBind(no, r);
    }
  });
}
/* świeże średnie z serwera: na otwartej karcie zmieniają się tylko liczby, kolejność celów zostaje */
function sheetRatings() {
  const r = byId[curId],
    sh = $("sheet");
  if (LOW || !r) return renderSheet();
  hikeCounts(r);
  phLeadFill(r);
  if (MODE === "s") hikeRefresh(Object.keys(RATEH[r.id] || {}).map(Number));
}
function hikeOps(r, i) {
  const me = String((store.prof && store.prof.username) || "").toLowerCase(),
    fl = new Set(frLow()),
    seen = new Set(),
    fr = [],
    ot = [],
    lst = ((HOP[r.id] || {}).list || []).filter(x => +x.hike === i),
    by = {};
  lst.forEach(x => {
    by[String(x.username || "").toLowerCase()] = x;
  });
  const lk = u => {
    const x = by[String(u).toLowerCase()];
    return x ? { a: x.author, lk: +x.likes || 0, ld: !!x.liked, ord: opOrd(x) } : { a: "", lk: 0, ld: false, ord: 0 };
  };
  Object.keys(FRD).forEach(f => {
    const e = frEntry(f, r.id);
    if (!e || !(e.done && e.done[i])) return;
    const st = (e.hr && e.hr[i]) || 0,
      hn = ((e.hn && e.hn[i]) || "").trim();
    if (hn) {
      fr.push(Object.assign({ u: f, st, hn }, lk(f)));
      seen.add(f.toLowerCase());
    }
  });
  lst.forEach(x => {
    const u = String(x.username || "").toLowerCase(),
      key = u || "a:" + x.author;
    if (
      (u && u === me) ||
      (u && fl.has(u)) ||
      seen.has(key) ||
      (store.uid && x.author === store.uid) ||
      (u && RO && RO.username && u === String(RO.username).toLowerCase())
    )
      return;
    const hn = String(x.note || "").trim(),
      st = +x.rating || 0;
    if (!hn) return;
    seen.add(key);
    ot.push({ u: x.username || "", st, hn, a: x.author, lk: +x.likes || 0, ld: !!x.liked, ord: opOrd(x) });
  });
  fr.sort((a, b) => b.ord - a.ord);
  ot.sort((a, b) => b.ord - a.ord);
  return { fr, ot };
}
function hikeOpsHtml(r, i, k, page) {
  const o = hikeOps(r, i),
    all = [...o.fr.map(x => [x, 1]), ...o.ot.map(x => [x, 0])].sort((a, b) => b[0].ord - a[0].ord); /* najpolubieńsza pierwsza */
  if (!all.length) return "";
  const n = hkN[k] || (page ? 3 : 4),
    mine = a => a[0].a && store.uid && a[0].a === store.uid;
  const who = a =>
      `${a[0].u ? `<b class="nick" data-u="${esc(a[0].u)}">@${esc(a[0].u)}</b>` : `<b class="hopan">${tr("Anonim")}</b>`}${a[1] ? ` <span class="hopf">znajomy</span>` : ""}`,
    like = a =>
      a[0].a && !mine(a)
        ? `<button type="button" class="btn sm hopl${a[0].ld ? " pri" : ""}" data-k="${esc(k)}" data-a="${esc(a[0].a)}" aria-label="Lubię tę opinię">${IC.heart} ${a[0].lk}</button>`
        : a[0].lk
          ? `<span class="small hopl0">${IC.heart} ${a[0].lk}</span>`
          : "",
    note = a => (a[0].hn ? `${esc(a[0].hn)}${tlBtn(a[0].hn)}` : "");
  const row = a =>
    `<div class="hop"><div class="hopt">${who(a)}${a[0].st ? ` <span class="hkmy">${"★".repeat(a[0].st)}</span>` : ""}${like(a)}</div>${a[0].hn ? `<div class="small" data-nt style="white-space:pre-wrap">${note(a)}</div>` : ""}</div>`;
  const left = all.length - n;
  if (page)
    return `<div class="hops">${all
      .slice(0, n)
      .map(a => opRow({ u: a[0].u, st: a[0].st, t: a[0].hn, f: a[1], a: mine(a) ? "" : a[0].a, lk: a[0].lk, ld: a[0].ld, k }))
      .join(
        ""
      )}${left > 0 ? `<button type="button" class="pgall hopmore" data-k="${esc(k)}" data-all="1">${tr("Pokaż wszystkie")} (${all.length})</button>` : ""}</div>`;
  return `<div class="hops"><div class="small frh">Opinie · ${all.length}</div>${all.slice(0, n).map(row).join("")}${left > 0 ? `<button type="button" class="btn sm hopmore" data-k="${esc(k)}">Pokaż następne (${Math.min(4, left)})</button>` : ""}</div>`;
}
async function likeHikeOp(k, author) {
  if (!store.authed) {
    openLogin();
    return;
  }
  const [pid, hs] = [k.slice(0, k.lastIndexOf(":")), +k.slice(k.lastIndexOf(":") + 1)],
    o = HOP[pid],
    x = o && o.list.find(y => y.author === author && +y.hike === hs);
  if (!x) return;
  const was = !!x.liked;
  x.liked = !was;
  x.likes = (+x.likes || 0) + (x.liked ? 1 : -1);
  hikeRedraw(hs);
  try {
    const r = x.liked
      ? await store.sb.from("hike_opinion_likes").insert({ author, place_id: pid, hike: hs, liker: store.uid })
      : await store.sb.from("hike_opinion_likes").delete().eq("author", author).eq("place_id", pid).eq("hike", hs).eq("liker", store.uid);
    if (r && r.error) throw r.error;
  } catch (e) {
    x.liked = was;
    x.likes = (+x.likes || 0) + (was ? 1 : -1);
    hikeRedraw(hs);
  }
}
function toggleSz(sk) {
  if (!visits[curId]) visits[curId] = newEntry("v");
  const v = visits[curId];
  v.s = "v";
  v.sz = v.sz || {};
  if (v.sz[sk]) delete v.sz[sk];
  else v.sz[sk] = { r: 0 };
  scheduleSave();
  renderAll();
  renderSheet();
}
function openSzPop(sk) {
  const v = visits[curId],
    z = v && v.sz && v.sz[sk];
  ovBox().innerHTML = `<div class="card szpop"><div class="szpe">${IC.pie}</div><h3>Szarlotka</h3><div class="sub">${esc(sk)}</div>
    <button type="button" class="szb big ${z ? "on" : ""}" id="szt">${z ? "Jadłem ✓" : "Jadłem?"}</button>
    ${z ? `<div class="szr"><span class="small">Twoja ocena</span><span class="szs">${[1, 2, 3, 4, 5].map(k => `<button type="button" data-i="${k}" aria-label="${k} z 5" class="${(z.r || 0) >= k ? "on" : ""}">★</button>`).join("")}</span></div>` : ""}
    <button class="btn" id="szx" style="width:100%;margin-top:12px">Gotowe</button></div>`;
  $("szx").onclick = closeAccount;
  $("szt").onclick = () => {
    toggleSz(sk);
    openSzPop(sk);
  };
  document.querySelectorAll(".szpop .szs button").forEach(
    b =>
      (b.onclick = () => {
        setSzRating(sk, +b.dataset.i);
        openSzPop(sk);
      })
  );
}
function setSzRating(sk, n) {
  const v = visits[curId];
  if (!v || !v.sz || !v.sz[sk]) return;
  v.sz[sk].r = v.sz[sk].r === n ? 0 : n;
  scheduleSave();
  renderAll();
  renderSheet();
}
function sheetNav() {
  const L = LISTIDS,
    i = L.indexOf(curId);
  if (i < 0 || L.length < 2) return "";
  const cc = (byId[curId].c || "").split(",")[0],
    C = L.filter(id => byId[id] && (byId[id].c || "").split(",")[0] === cc),
    k = C.indexOf(curId);
  return `<div class="snav"><button type="button" id="sprev" ${i ? "" : "disabled"} aria-label="Poprzednie">‹</button><span>${C.length > 1 ? `${esc(cname(cc))} · ${k + 1} / ${C.length}` : `${i + 1} / ${L.length}`}</span><button type="button" id="snext" ${i < L.length - 1 ? "" : "disabled"} aria-label="Następne">›</button></div>`;
}
let hkTab = "p",
  hkTabId = ""; /* zakładka Punkty / Trasy w karcie hubu z podziałem */
let SHK = ""; /* klucz ostatnio narysowanej karty: ta sama karta = zachowaj przewinięcie (kliknięcie nic nie przerzuca) */
// Opisy w innych językach (src/desc, klucz = skrót polskiego tekstu, patrz tools/import_descriptions.py)
let DESC = null;
function descKey(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}
function descTr(s) {
  if (!s || LANG === "pl") return s || "";
  return (DESC && DESC[descKey(s)]) || "";
}
function loadDesc() {
  const u = window.DESC_URL && window.DESC_URL[LANG];
  if (!u) return;
  fetch(u)
    .then(r => (r.ok ? r.json() : null))
    .then(j => {
      if (!j) return;
      DESC = j;
      if (curId) renderSheet();
    })
    .catch(() => {});
}
/* Podział tras wg trudności (r.d = km [zielone, niebieskie, czerwone, czarne], z OpenSkiMap): pasek i procenty */
function pisteTile(r) {
  const d = r.d;
  if (!Array.isArray(d)) return "";
  const T = d.reduce((a, b) => a + (+b || 0), 0);
  if (T <= 0) return "";
  const raw = d.map(v => ((+v || 0) / T) * 100),
    p = raw.map(Math.floor);
  let left = 100 - p.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => [v - Math.floor(v), i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (left-- > 0) p[i]++;
    });
  let cum = 0;
  const pt = (c, rr) => {
      const an = (c / 100) * 2 * Math.PI - Math.PI / 2;
      return [(22 + rr * Math.cos(an)).toFixed(2), (22 + rr * Math.sin(an)).toFixed(2)];
    },
    seg = p
      .map((n, k) => {
        if (!n) return "";
        const [x0, y0] = pt(cum, 21),
          [x1, y1] = pt(cum + n, 21),
          [lx, ly] = pt(cum + n / 2, n < 15 ? 15 : 12.5);
        cum += n;
        return `${
          n >= 100 ? `<circle class="s${k}" cx="22" cy="22" r="21"/>` : `<path class="s${k}" d="M22 22L${x0} ${y0}A21 21 0 ${n > 50 ? 1 : 0} 1 ${x1} ${y1}Z"/>`
        }${n >= 6 ? `<text x="${lx}" y="${ly}" dy=".35em">${n}%</text>` : ""}`;
      })
      .join("");
  return `<div class="pst"><svg class="pdn" viewBox="0 0 44 44" aria-hidden="true">${seg}</svg></div>`;
}
const HK_IC = {
  t: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 19 9.5 6l4 6.5L16 9l6 10z"/></svg>',
  j: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11 10 5l3 3.5L15 7l4 4z"/><path d="M3 14.5q2.250-1.800 4.5 0t4.5 0 4.5 0 4.5 0M5 18.5q1.750-1.400 3.5 0t3.5 0 3.5 0 3.5 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  o: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v2h5l3 2.5L18 10h-5v1.5h-2V10H5V5h6zM11 13h2v8h-2z"/></svg>'
};
/* liczby celów w bieżącej zakładce huba: ile oznaczonych, ile wszystkich, czy działa „Tylko moje” */
function hkStat(r, v) {
  if (MODE === "w" || !r) return { marked: 0, total: 0, filt: false };
  const split = r.hikes.some(isLink) || rtOn(r),
    inTab = h => !h.del && (!split || isLink(h) === (hkTab === "r"));
  const marked = r.hikes.filter((h, i) => inTab(h) && v && ((v.done && v.done[i]) || (v.hp && v.hp[i]))).length,
    total = r.hikes.filter(inTab).length;
  return { marked, total, filt: !RO && store.authed && marked > 0 && marked < total && hkMine.has(r.id) };
}
function hkHeadBtns(r, v) {
  if (hkSeg) return "";
  const s = hkStat(r, v);
  return `${!RO && store.authed && s.marked > 0 && s.marked < s.total ? `<button type="button" class="btn sm hkall">${s.filt ? "Pokaż wszystkie" : "Tylko moje"}</button>` : ""}${r.id === "h-camino" || r.hikes.length < 4 ? "" : `<button class="btn sm" id="hkdir" type="button" onclick="toggleHkDir()">${hkDir > 0 ? "Od łatwych ↓" : "Od trudnych ↑"}</button>`}`;
}
/* układ karty: gdy się nie zmienia, po stuknięciu w cel wystarczy podmienić sam cel i liczniki */
/* numery celów na stronie miejsca: te same na liście i na mapie u góry; liczone przy rysowaniu strony */
let HKNO = { id: "", m: {} };
const hkNos = r => {
  HKNO = { id: r.id, m: {} };
  hikeOrder(r)
    .filter(k => !r.hikes[k].del && !isLink(r.hikes[k]))
    .forEach((k, n) => (HKNO.m[k] = n + 1));
};
let hkDf = null; /* część listy celów na stronie miejsca: null (wszystkie), "m" (moje) albo 0–2 (trudność) */
let hkSeg = false; /* lista ma przełącznik Moje / Łatwe / Średnie / Trudne */
const hkMore = new Set(); /* „miejsce|część” z rozwiniętą całą listą (domyślnie 5 celów) */
const hikeShape = (r, v) => [curId, MODE, hkTab, hkDf, !!v, v && v.s, hkStat(r, v).filt, !!TRV].join("|");
function hikeRedraw(i) {
  const sh = $("sheet"),
    r = byId[curId],
    C = renderSheet0.c,
    el = sh && sh.querySelector(`.hike[data-hk="${i}"]:not(.trvb)`);
  if (LOW || !el || !C || !C.card || r.id === "h-camino" || C.shape !== hikeShape(r, visits[curId]) || !C.vis(i)) return renderSheet();
  el.insertAdjacentHTML("beforebegin", C.card(i));
  const nw = el.previousElementSibling;
  el.remove();
  hikeBind(nw, r);
  hikeCounts(r);
}
function hikeCounts(r) {
  const v = visits[curId],
    f = document.querySelector("#sheet .phf"),
    h = document.querySelector("#sheet .hks .hkh"),
    n = document.querySelector("#sheet .phsub");
  if (n && !TRV) n.innerHTML = placeSub(r);
  phLeadFill(r);
  if (f)
    f.innerHTML = placeFacts(r)
      .map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`)
      .join("");
  const mb = document.querySelector('#sheet .hkf [data-df="m"] b');
  if (mb) mb.textContent = hkStat(r, v).marked;
  if (h) {
    h.innerHTML = hkHeadBtns(r, v);
    hkAllBind(h, r);
  }
}
function hkAllBind(root, r) {
  root.querySelectorAll(".hkall").forEach(
    b =>
      (b.onclick = () => {
        if (hkMine.has(r.id)) hkMine.delete(r.id);
        else hkMine.add(r.id);
        renderSheet();
      })
  );
}
/* przyciski jednego celu (root = cała karta albo sam podmieniony cel) */
function hikeBind(root, r) {
  const hikeDel = async h => {
    if (!askTosia("Usunięcie szlaku „" + h.n + "” (" + r.n + ")")) return;
    try {
      const ins = await store.sb.from("suggestions").insert({
        user_id: store.uid,
        username: (store.prof && store.prof.username) || store.name || "",
        mode: "s",
        name: ("Usunięcie szlaku: " + r.n).slice(0, 120),
        country: "",
        note: ("#id:" + r.id + " · usuń szlak: " + h.n).slice(0, 500)
      });
      if (ins && ins.error) throw ins.error;
      alert("Dodano do propozycji zmian. Usunięcie zatwierdzisz w panelu admina.");
    } catch (e) {
      alert("Nie udało się: " + String((e && e.message) || e).slice(0, 90));
    }
  };
  root.querySelectorAll(".fgo3").forEach(b => (b.onclick = () => openPerson(b.dataset.u)));
  const grow = t => {
    t.style.height = "auto";
    t.style.height = Math.min(t.scrollHeight + 2, Math.round(innerHeight * 0.4)) + "px";
  };
  root.querySelectorAll("textarea").forEach(t => {
    grow(t);
    t.addEventListener("input", () => grow(t));
  });
  root.querySelectorAll(".nedit").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        noteEdit(b.dataset.nk);
      })
  );
  root.querySelectorAll(".hkmap1").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        flyPlace(r.id, +b.dataset.h);
      })
  );
  root.querySelectorAll(".hktrk").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        const h = r.hikes[+b.dataset.h];
        if (h && h.rid) openTrack(h.rid, h.n);
      })
  );
  root.querySelectorAll(".hkwho").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        openHikeWho(r, +b.dataset.h);
      })
  );
  root.querySelectorAll(".hkdate").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        hikeDateEdit(+b.dataset.h);
      })
  );
  root.querySelectorAll(".hkgear").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        const h = r.hikes[+b.dataset.h];
        if (!h) return;
        let p = $("nickpop");
        if (!p) {
          p = document.createElement("div");
          p.id = "nickpop";
          document.body.append(p);
        }
        const canRep = SBC && store.sb,
          i = +b.dataset.h,
          v = visits[r.id],
          kept = arHas(r.id, i) || (!!v && ARK.some(k => v[k] && v[k][i]));
        const PA = TRV && TRV.id === r.id && TRV.i === i ? pgActs(r, i) : [];
        p.innerHTML = `${PA.map((a, n) => `<button class="aci" data-pa="${n}">${a.ic}<span>${tr(a.l)}</span></button>`).join("")}<button class="aci" data-a="t">${IC.plus}<span>Dodaj do wyjazdu</span></button><button class="aci" data-a="s">${IC.sos}<span>${tr("Pomoc w górach")}</span></button>${canRep ? `<button class="aci" data-a="e">${IC.warn}<span>Zgłoś błąd lub poprawkę</span></button>` : ""}${canRep && store.admin ? `<button class="aci" data-a="f">${IC.edit}<span>Edytuj szlak (admin)</span></button><button class="aci bad" data-a="d">${IC.trash}<span>Usuń szlak (admin)</span></button>` : ""}${kept ? `<button class="aci bad" data-a="x">${IC.trash}<span>Usuń na stałe</span></button>` : ""}`;
        p.style.display = "flex";
        const bb = b.getBoundingClientRect();
        p.style.right = Math.max(8, window.innerWidth - bb.right) + "px"; // od prawej: dłuższe tłumaczenie rozszerza menu w lewo
        p.style.top = bb.bottom + 6 + "px";
        p.onclick = ev => {
          const bt = ev.target.closest("button");
          if (!bt) return;
          hideNickPop();
          if (bt.dataset.pa) PA[+bt.dataset.pa].fn();
          else if (bt.dataset.a === "s") sosOpen(r.c);
          else if (bt.dataset.a === "t") pickTripFor(r.id, h.n);
          else if (bt.dataset.a === "x") arForget(r.id, i);
          else if (bt.dataset.a === "e") openHikeReport(r, h);
          else if (bt.dataset.a === "d") hikeDel(h);
          else if (bt.dataset.a === "f") openHikeEdit(r, h);
        };
      })
  );
  root.querySelectorAll(".hopmore").forEach(
    b =>
      (b.onclick = () => {
        hkN[b.dataset.k] = b.dataset.all ? 999 : (hkN[b.dataset.k] || 4) + 4;
        hikeRedraw(+b.dataset.k.slice(b.dataset.k.lastIndexOf(":") + 1));
      })
  );
  root.querySelectorAll(".hopl,.hops .opk").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        likeHikeOp(b.dataset.k, b.dataset.a);
      })
  );
  root.querySelectorAll(".tick[data-h]").forEach(
    b =>
      (b.onclick = () => {
        const i = +b.dataset.h,
          k = curId + ":" + i;
        if (!(visits[curId] && visits[curId].done[i])) hkOpen.add(k);
        toggleHike(i);
      })
  );
  root.querySelectorAll(".hkhead").forEach(
    b =>
      (b.onclick = e => {
        const k = curId + ":" + b.dataset.o;
        if (TRV && TRV.id === curId) return;
        if (hkOpen.has(k) && e.target.closest(".hkn")) {
          trvOpen(curId, +b.dataset.o);
          return;
        }
        if (hkOpen.has(k)) hkOpen.delete(k);
        else hkOpen.add(k);
        hikeRedraw(+b.dataset.o);
      })
  );
  root.querySelectorAll(".tick[data-p]").forEach(
    b =>
      (b.onclick = () => {
        togglePlanHike(+b.dataset.p);
      })
  );
  root.querySelectorAll(".hkpie:not([disabled])").forEach(b => (b.onclick = () => openSzPop(b.dataset.sk)));
  root.querySelectorAll(".hs button").forEach(b => (b.onclick = () => setHikeRating(+b.dataset.h, +b.dataset.i)));
}
function renderSheet() {
  if (LOW) return lowDraw();
  setTimeout(() => $("trvmap") && trvMap(), 0);
  const sh = $("sheet"),
    k = curId + "|" + MODE,
    st = sh ? sh.scrollTop : 0,
    same = SHK === k;
  renderSheet0();
  SHK = k;
  if (same && sh && st) sh.scrollTop = st;
}
function renderSheet0() {
  const r = byId[curId];
  if (!r) return;
  if (MODE === "w" && PS_CC.some(c => String(r.c).split(",").includes(c))) queueMicrotask(() => psCard(r));
  const v = visits[curId],
    W = MODE === "w";
  const tags = W ? r.g.map(g => `<span>${esc(g)}</span>`).join("") : "";
  const href = W && r.w ? esc(r.w) : "https://www.google.com/search?q=" + encodeURIComponent(W ? r.n + " skipass cennik" : r.n + " szlaki piesze");
  const mapHref = W ? `https://openskimap.org/#13/${r.y}/${r.x}` : `https://hiking.waymarkedtrails.org/#?map=13!${r.y}!${r.x}`;
  const link = `<a class="lnk" target="_blank" rel="noopener" href="${href}">${W ? (r.w ? "Strona ośrodka" : "Więcej informacji") : "Więcej informacji"} ${IC.ne}</a>`;
  const showOp = !RO && SBC && store.sb && !(v && v.s === "v");
  const fa = [];
  const hubOp = MODE === "w" || rateOn(),
    opblock =
      (v && v.s === "v" ? "" : catHtml(r.id)) +
      (!showOp
        ? ""
        : !hubOp
          ? friendsHtml(r.id)
            ? `<div class="sect"><div id="opfr">${friendsHtml(r.id)}</div></div>`
            : ""
          : `<div class="sect"><div class="sh" style="justify-content:flex-start;gap:10px"><b>Opinie</b>${rateOn() ? ratingLine(r.id) : ""}</div><div id="opsec">${opinionsHtml(r.id)}</div></div>`);
  const secOn = r.id === "h-camino",
    walks = !W && !RO,
    split = !W && (r.hikes.some(isLink) || rtOn(r));
  if (walks) wdLoad();
  if (hkTabId !== curId) {
    hkTabId = curId;
    hkTab = "p";
    hkDf = null;
  }
  if (hkTab === "r" && !split) hkTab = "p";
  const inTab = h => !split || isLink(h) === (hkTab === "r");
  if (!W) hkNos(r);
  const dfOf = h => (DIFF.indexOf(h.d) < 0 ? 1 : DIFF.indexOf(h.d)),
    dfs = W || r.id === "h-camino" ? [] : [0, 1, 2].filter(k => r.hikes.some(h => !h.del && inTab(h) && dfOf(h) === k)),
    dfOn = dfs.length > 1 && r.hikes.filter(h => !h.del && inTab(h)).length > 3;
  const isMine = i => !!v && !!((v.done && v.done[i]) || (v.hp && v.hp[i])),
    mineN = W ? 0 : r.hikes.filter((h, i) => !h.del && inTab(h) && isMine(i)).length;
  hkSeg = dfOn && !RO;
  if (!hkSeg) hkDf = null;
  else if (hkDf === null || (hkDf !== "m" && !dfs.includes(hkDf))) hkDf = mineN ? "m" : dfs[0];
  const moreK = r.id + "|" + hkTab + hkDf;
  let left = 0;
  let lastSec = null,
    lastDf = -2;
  const { marked: hkMarked, total: hkTotal, filt: hkFilt } = hkStat(r, v);
  const trvOn = !W && !!TRV && TRV.id === curId && !!r.hikes[TRV.i] && !r.hikes[TRV.i].del;
  const hikeVis = i => {
    const h = r.hikes[i];
    if (h.del || (trvOn && TRV.i !== i) || (!trvOn && !inTab(h))) return false;
    if (!trvOn && hkDf === "m" && !isMine(i)) return false;
    if (!trvOn && hkDf !== null && hkDf !== "m" && dfOf(h) !== hkDf) return false;
    const d = !!(v && v.done[i]),
      pl = !!(v && v.hp && v.hp[i]);
    return !(RO && !d) && !(hkFilt && !d && !pl && !trvOn);
  };
  let shown = 0;
  const hikeCards = W
    ? ""
    : hikeOrder(r)
        .map(i => {
          if (!hikeVis(i)) return "";
          if (hkSeg && !trvOn && hkDf !== "m" && !hkMore.has(moreK) && shown++ >= 5) {
            left++;
            return "";
          }
          const h = r.hikes[i];
          const dfi = DIFF.indexOf(h.d),
            dfh =
              !trvOn && !secOn && !dfOn && dfi !== lastDf && r.hikes.length > 3
                ? `<div class="small dfh" style="margin:12px 0 4px;font-weight:700;letter-spacing:.04em;text-transform:uppercase">${["Łatwe", "Średnie", "Trudne"][dfi < 0 ? 1 : dfi]}</div>`
                : "";
          if (!secOn) lastDf = dfi;
          const sh =
            dfh +
            (secOn && h.s && h.s !== lastSec
              ? `<div class="small" style="margin:12px 0 6px;font-weight:700;letter-spacing:.03em;text-transform:uppercase">${esc(h.s)}</div>${RO ? "" : stageRangeHtml(r, h.s)}`
              : "");
          if (secOn && h.s) lastSec = h.s;
          return sh + hikeCard(i);
        })
        .join("");
  /* karta jednego celu; po stuknięciu hikeRedraw podmienia tylko ją */
  function hikeCard(i) {
    const h = r.hikes[i],
      d = !!(v && v.done[i]),
      pl = !!(v && v.hp && v.hp[i]),
      dfi = DIFF.indexOf(h.d);
    const note = (v && v.hn && v.hn[i]) || "";
    const noteUi = RO
      ? note
        ? `<div class="hnro" data-nt>${IC.note} ${esc(note)}</div>`
        : ""
      : d || v
        ? trvOn && !note.trim()
          ? `<button type="button" class="nview h nedit nvempty" data-nk="h${i}">${IC.edit}<span>${esc(tr("Notatka"))}</span></button>`
          : noteView(note, "h" + i, IC.edit)
        : "";
    const hk = curId + ":" + i,
      op = hkOpen.has(hk) || trvOn;
    const q = RATEH[r.id] && RATEH[r.id][i],
      avg = q && q.n ? `<span class="hkavg">★ ${fmtAvg(q.a)} <i>(${nRat(q.n)})</i></span>` : "";
    const myR = d && v.hr && v.hr[i] ? `<span class="hkmy" title="Twoja ocena">★ ${v.hr[i]}</span>` : "";
    const ate = !!(h.sk && v && v.sz && v.sz[h.sk]);
    const frH = hikeFriends(r, i, v),
      ho = hikeOps(r, i),
      nN = [...ho.fr, ...ho.ot].filter(x => x.hn).length + (!RO && note ? 1 : 0);
    const pieBtn =
      h.sk && (RO ? ate : d)
        ? `<button type="button" class="hkpie${ate ? " on" : ""}" data-sk="${esc(h.sk)}" aria-label="Szarlotka: ${esc(h.sk)}" title="${esc(h.sk)}"${RO ? " disabled" : ""}>${IC.pie}</button>`
        : "";
    const stars =
      d && !RO
        ? `<div class="hkrl"><span class="small">Twoja ocena</span><div class="szs hs">${[1, 2, 3, 4, 5].map(k => `<button data-h="${i}" data-i="${k}" aria-label="${k} z 5" class="${v.hr && v.hr[i] >= k ? "on" : ""}">★</button>`).join("")}</div></div>`
        : "";
    const dtLbl = d && v.hd && v.hd[i] ? `${tr("Kiedy byłem")}: ${fmtDays(v.hd[i])}` : tr("Kiedy byłem");
    const dateBtn =
      d && !RO ? `<button type="button" class="btn sm hkdate" data-h="${i}" title="${esc(dtLbl)}" aria-label="${esc(dtLbl)}">${IC.cal}</button>` : "";
    const dateTxt = d && !RO && v.hd && v.hd[i] ? `<div class="small hkwhen">${esc(tr("Kiedy byłem"))}: ${fmtDays(v.hd[i])}</div>` : "";
    const who = hikeWho(r, i).length;
    const whoBtn = who
      ? `<button type="button" class="btn sm hkwho" data-h="${i}" title="${esc(tr("Znajomi"))}" aria-label="${esc(tr("Znajomi"))}: ${who}">${IC.users} ${who}</button>`
      : "";
    const hasMenu = !RO && (true || SBC);
    const acts = `<div class="hka">${onMap(h) ? `<button type="button" class="btn sm hkmap1" data-h="${i}">${IC.pin} Mapa</button>` : ""}${h.rid && TRK_ON ? `<button type="button" class="btn sm hktrk" data-h="${i}">Pokaż trasę</button>` : ""}${whoBtn}${dateBtn}${hasMenu ? `<button type="button" class="btn sm hkgear" data-h="${i}" title="Więcej opcji" aria-label="Więcej opcji">${IC.more}</button>` : ""}</div>`;
    const tkBtns = RO
      ? ""
      : `<button class="tick ${d ? "on" : ""}" data-h="${i}" aria-label="Byłem" aria-pressed="${d}">✓<span class="tl">${tr("Byłem")}</span></button><button class="tick plan ${pl ? "pon" : ""}" data-p="${i}" aria-label="Planuję" aria-pressed="${pl}">${IC.plan}<span class="tl">${tr("Planuję")}</span></button>${pieBtn}`;
    const metaO = `<span class="hkt"><span class="hkn">${esc(h.n)}</span><span class="hkm"><span class="d${dfi < 0 ? 1 : dfi} hdf">${esc(h.d)}</span>${h.t || h.km ? `<span class="hkti">${IC.clock}${esc([h.t, h.km ? h.km + " km" : ""].filter(Boolean).join(" · "))}</span>` : ""}${op ? sunTag(h.ll ? h.ll[1] : r.y, h.ll ? h.ll[0] : r.x, "hkti sunt") : ""}${myR}${avg}${nN ? `<span class="hkno" title="Notatki i opinie">${IC.note}${nN}</span>` : ""}${frH || who ? `<span class="hkfr">${IC.users}</span>` : ""}</span></span><span class="hkch">${IC.chev}</span>`;
    /* zwinięty wiersz: znak miejsca w kolorze trudności, nazwa z wysokością, fakty w jednej linii */
    const hg = hikeNameHgt(h),
      metaR = `${HKNO.m[i] ? `<span class="hknr d${dfi < 0 ? 1 : dfi}${d ? " on" : ""}">${HKNO.m[i]}</span>` : `<span class="hkic d${dfi < 0 ? 1 : dfi}">${HK_IC[pkKind(h)]}</span>`}<span class="hkt"><span class="hkn"><span>${esc(hg ? h.n.replace(/\s*\(\d{3,4}\s?m\)/, "") : h.n)}${hg ? ` <small>${hg} m</small>` : ""}</span>${frH || who || nN ? `<span class="hkns">${frH || who ? IC.users : ""}${nN ? IC.note + nN : ""}</span>` : ""}</span><span class="hkm"><span class="d${dfi < 0 ? 1 : dfi} hdf">${esc(h.d)}</span>${h.t || h.km ? `<span class="hkti">${IC.clock}${esc([h.t, h.km ? h.km + " km" : ""].filter(Boolean).join(" · "))}</span>` : ""}${q && q.n ? `<span class="hkavg" title="${esc(nRat(q.n))}">★ ${fmtAvg(q.a)} <i>(${q.n})</i></span>` : ""}${myR ? `<span class="hkmy" title="Twoja ocena">${tr("Ty")} ${v.hr[i]}</span>` : ""}</span></span>`,
      metaH = op || RO ? metaO : metaR;
    const hd = descTr(h.o),
      descH =
        (h.rt
          ? `<div class="small" style="margin:6px 0 0">${h.rt
              .map(n => {
                const j = r.hikes.findIndex(x => !x.rt && (x.on || x.n) === n);
                return (v && v.done && v.done[j] ? "✓ " : "") + esc(n);
              })
              .join(" · ")}</div>`
          : "") +
        (hd ? `<p class="hkd">${esc(hd)}</p>` : "") +
        /* wyszukiwanie w Google od razu pod opisem, w otwartej karcie */
        (op || RO
          ? `<a class="hkg hkinfo" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(h.n + " " + r.n + " szlak")}">${IC.srch} Więcej informacji ${IC.ne}</a>`
          : ""),
      exH = op
        ? `<div class="hkx">${frH}${hikeOpsHtml(r, i, hk, trvOn) || (trvOn ? `<div class="hops trvnone"><div class="small">Brak opinii o tym szlaku.</div></div>` : "")}${stars}${dateTxt}${noteUi}${acts}</div>`
        : "";
    if (trvOn && !RO) {
      const trvA = `<div class="trvpills">${onMap(h) && h.ll ? `<a target="_blank" rel="noopener" href="${mapyTo(h.ll)}">${IC.map} Mapy.com</a>` : ""}<a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${h.ll ? h.ll[1] + "," + h.ll[0] : r.y + "," + r.x}">${IC.compass} Dojazd</a>${trvUrl(r, i) ? `<button type="button" onclick="trvShare(${i})">${IC.share || "⤴"} Udostępnij</button>` : ""}${!RO && SBC ? `<button type="button" onclick="outQuick(curId,${i})">${IC.users} ${tr("Kto ze mną?")}</button>` : ""}${h.rid && TRK_ON ? `<button type="button" class="hktrk" data-h="${i}">Pokaż trasę</button>` : ""}${whoBtn}${d && !RO ? `<button type="button" class="hkdate" data-h="${i}">${IC.cal} ${v.hd && v.hd[i] ? fmtDays(v.hd[i]) : esc(tr("Kiedy byłeś?"))}</button>` : ""}${hasMenu ? `<button type="button" class="hkgear" data-h="${i}" title="Więcej opcji" aria-label="Więcej opcji">${IC.more}</button>` : ""}</div>`;
      const ops = hikeOpsHtml(r, i, hk, trvOn) || `<div class="hops trvnone"><div class="small">Brak opinii o tym szlaku.</div></div>`;
      return `<div data-hk="${i}" class="hike hk2 ng op trvb ${d ? "done" : ""} ${pl ? "planned" : ""}"><div class="hb">${descH}<div class="trvsec"><div class="tk2">${tkBtns}</div>${stars}${noteUi}${trvA}</div><div class="trvsec">${frH}${ops}</div>${trvPhotoBox(h, i, r.c, r)}</div></div>`;
    }
    return RO
      ? `<div data-hk="${i}" class="hike hk2 ${d ? "done" : ""} ${pl ? "planned" : ""} ${op ? "op" : ""}">
      <button class="tick ${d ? "on" : ""}" data-h="${i}" aria-label="Zrobiłem">✓</button>
      <div class="hb"><button type="button" class="hkhead" data-o="${i}" aria-expanded="${op}">${metaH}</button>${descH}${pieBtn ? `<div class="tk2">${pieBtn}</div>` : ""}${exH}</div></div>`
      : `<div data-hk="${i}" class="hike hk2 ng ${d ? "done" : ""} ${pl ? "planned" : ""} ${op ? "op" : ""}">
      <div class="hb"><button type="button" class="hkhead" data-o="${i}" aria-expanded="${op}">${metaH}</button>${descH}<div class="tk2">${tkBtns}</div>${exH}</div></div>`;
  }
  const rtTab = rtOn(r) && hkTab === "r" && !trvOn,
    wdN = walks ? wdCnt(r) : 0,
    wdTab = walks && hkTab === "w" && !trvOn;
  const frsec = !showOp && !RO && friendsHtml(r.id) ? `<div id="opfr">${friendsHtml(r.id)}</div>` : "";
  const hikes = W
    ? ""
    : RO && !hikeCards
      ? ""
      : `<div class="sect hks${trvOn ? " trvk" : ""}"><div class="sh">${
          (split || wdN) && !trvOn
            ? `<div class="pgt" role="group" aria-label="${RO ? "Gdzie był" : "Cele"}">${[
                ["p", RO ? "Gdzie był" : "Cele"],
                split && ["r", rtOn(r) ? "Trasy" : "Połączenia"],
                walks && ["w", `Wędrówki${wdN ? ` <em>${wdN}</em>` : ""}`]
              ]
                .filter(Boolean)
                .map(([k, l]) => `<button type="button" class="hktab${hkTab === k ? " on" : ""}" aria-pressed="${hkTab === k}" data-tab="${k}">${l}</button>`)
                .join("")}</div>`
            : `<b>${RO ? "Gdzie był" : "Cele"}</b>`
        }<span class="hkh">${wdTab ? "" : hkHeadBtns(r, v)}</span></div>${
          hkSeg && !trvOn && !wdTab && !rtTab
            ? `<div class="hkf" role="group" aria-label="Trudność">${[["m", "Moje"], ...dfs.map(k => [k, ["Łatwe", "Średnie", "Trudne"][k]])]
                .map(
                  ([k, l]) =>
                    `<button type="button" data-df="${k}" aria-pressed="${hkDf === k}"><b>${k === "m" ? mineN : r.hikes.filter(h => !h.del && inTab(h) && dfOf(h) === k).length}</b>${l}</button>`
                )
                .join("")}</div>`
            : ""
        }${wdTab ? `<div data-wdh>${wdPanel(r)}</div>` : rtTab ? rtPanel(r) : hikeCards || (hkSeg ? `<div class="small pge">${tr("Zaznacz „Byłem” albo „Planuję” przy celu, a pojawi się tutaj.")}</div>` : "")}${left && !wdTab && !rtTab ? `<button type="button" class="pgall" data-more="${moreK}">${tr("Pokaż wszystkie")} (${left + 5})</button>` : ""}${!RO && SBC && store.sb && !rtTab && !wdTab ? `<button type="button" class="pgl hkmiss">＋ Dodaj brakujący punkt lub szlak</button>` : ""}</div>`;
  const sks0 = W ? [] : [...new Set(r.hikes.map(h => h.sk).filter(Boolean))];
  const sks = RO ? sks0.filter(sk => v && v.sz && v.sz[sk]) : sks0;
  const szList = () =>
    sks
      .map(sk => {
        const z = v.sz && v.sz[sk];
        return `<div class="szrow"><span style="flex:1;min-width:140px">${esc(sk)}</span><button class="szb ${z ? "on" : ""}" data-sk="${esc(sk)}">${z ? "Jadłem ✓" : "Jadłem?"}</button>${z ? `<span class="szs">${[1, 2, 3, 4, 5].map(i => `<button data-sk="${esc(sk)}" data-i="${i}" class="${(z.r || 0) >= i ? "on" : ""}">★</button>`).join("")}</span>` : ""}</div>`;
      })
      .join("");
  const szsec = RO && sks.length && v && v.s === "v" ? `<div class="sect"><div class="sh"><b>Szarlotki w schroniskach</b></div>${szList()}</div>` : "";
  let body = "",
    top = "";
  if (!v) {
    top = `<div class="two" style="margin:16px 0 12px"><button class="btn ok" id="sadd">✓ Byłem</button><button class="btn warn" id="splan">${IC.plan} Planuję</button></div>`;
  } else {
    const seg = `<div class="seg" id="sstat" style="margin:4px 0 2px"><button data-s="v" class="${v.s === "v" ? "on" : ""}">✓ Byłem</button><button data-s="p" class="${v.s === "p" ? "on" : ""}">${IC.plan} Planuję</button></div>`;
    let mid = "";
    if (v.s === "v") {
      mid = `<div class="sect"><div class="sh"><b>${W ? "Wizyty" : "Kiedy byłem"}</b><button class="btn sm pri" id="saddstay">${W ? "+ Dodaj wizytę" : "+ Dodaj rok"}</button></div>
        ${
          v.stays.length
            ? v.stays
                .map((st, i) =>
                  W
                    ? stayRoHtml(st, i) + hiStayDet(st, false, i)
                    : `<div class="stay" data-i="${i}">
            <div class="dt"><select class="sel" data-k="y">${yearOpts(st.y, cy, Math.min(1980, +st.y || 1980), true)}</select></div>
            <div class="dt"><select class="sel" data-k="m">${monthOpts(st.m)}</select></div>
            <button class="x ${armedStay === i ? "arm" : ""}" data-del="${i}">${armedStay === i ? "Usunąć?" : "✕"}</button></div>`
                )
                .reverse()
                .join("")
            : ""
        }
      ${W ? skdDaysHtml(curId) + nrRunsHtml(curId) : ""}</div>
      ${rateOn() ? `<div class="fld"><label>OCENA (GWIAZDKI)</label><div class="rrow"><div class="stars" id="sstars">${[1, 2, 3, 4, 5].map(i => `<button data-i="${i}" class="${(v.r || 0) >= i ? "on" : ""}">★</button>`).join("")}</div></div></div>` : ""}
      ${catHtml(curId)}
      `;
    } else {
      mid = "";
    }
    top = seg;
    body = mid + (v.s === "v" ? `<div class="fld"><label>NOTATKA / OPINIA</label>${noteView(v.n, "res")}</div>` : "") + ``;
  }
  const t1 = W
    ? `<div class="tile"><b>${Math.round(r.k * 10) / 10}<i class="tu"> km</i></b><span>tras zjazdowych</span></div>`
    : `<div class="tile"><b>${liveN(r)}</b><span>szlaków poniżej</span></div>`;
  const gpill = W && r.g.length ? `<span class="gpill">${esc(r.g[r.g.length - 1])}</span>` : "",
    t2 = W ? "" : `<div class="tile"><b>${doneIx(r, v).length}/${liveN(r)}</b><span>zrobionych</span></div>`;
  $("sheet").classList.toggle("trv", trvOn);
  $("sheet").innerHTML = `<div class="grab"></div>${trvOn ? trvHead(r, v, TRV.i) : ""}
    ${sheetNav()}<div class="hero hsil"><svg class="hsv" viewBox="0 0 200 80" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><path d="M0 80 L50 24 L74 52 L104 8 L150 62 L170 40 L200 80 Z"/></svg><div class="flg">${flag(r.c.split(",")[0])}</div><div><h2 class="${r.n.length > 26 ? "hl2" : r.n.length > 16 ? "hl1" : ""}" style="--tl:${r.n.length}">${esc(r.n)}${gpill}</h2><div class="meta">${r.c
      .split(",")
      .map(c => esc(cname(c)))
      .join(
        ", "
      )}${W ? " " + pbadge(r) : ""}${SBC && rateOn() && ratingLine(r.id) ? " · " + ratingLine(r.id) : ""}</div></div><div class="hbtns">${true ? '<button class="hgear" id="hgear" title="Opcje" aria-label="Opcje"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="12" cy="19" r="2.1"/></svg></button>' : ""}<button class="hclose" id="hclose" title="Zamknij" aria-label="Zamknij"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div></div>
    ${(() => {
      const t = (LANG === "en" && DESC && DESC["#" + r.id]) || descTr(r.ds);
      return t ? `<div style="margin:10px 2px 2px;font-size:var(--t13);line-height:1.5;color:var(--mute)">${esc(t)}</div>` : "";
    })()}
    <div class="tiles${W && pisteTile(r) ? " hasd" : ""}">${t1}${t2}${
      W && r.e
        ? `<div class="tile"><b>${r.e}<i class="tu"> m</i></b><span>najwyższy punkt</span></div>`
        : W
          ? ""
          : (() => {
              const L = r.hikes.filter(x => !x.del && !isLink(x)),
                c = [0, 1, 2].map(i => L.filter(x => x.d === DIFF[i]).length);
              const T = c[0] + c[1] + c[2] || 1;
              return `<div class="tile dbt"><div class="dbar">${c.map((n, k) => (n ? `<i class="db${k}" style="flex:${n}"></i>` : "")).join("")}</div><span>${[
                "łatwe",
                "średnie",
                "trudne"
              ]
                .map((w, k) => (c[k] ? `${c[k]}&nbsp;<em class="dbl">${w}</em>` : ""))
                .filter(Boolean)
                .join(" · ")}</span></div>`;
            })()
    }${W ? pisteTile(r) : ""}</div><div class="small wxn" style="margin:8px 2px 0;min-height:16px"><span id="wxn"></span>${sunTag(r.y, r.x, "sunt")}</div>
    ${!W && r.hikes.some(onMap) ? `<div style="display:flex;gap:8px;margin-top:12px"><a class="offl" target="_blank" rel="noopener" href="${href}" style="cursor:pointer;font-family:inherit;text-align:left;flex:1;min-width:0;margin:0;padding:0 12px">Więcej informacji <span>${IC.ne}</span></a><button type="button" class="offl hkmap" style="flex:1;min-width:0;margin:0;padding:0 12px;cursor:pointer;font-family:inherit;justify-content:center;gap:6px">Mapa</button></div>` : W ? "" : `<a class="offl" target="_blank" rel="noopener" href="${href}" style="cursor:pointer;font-family:inherit;text-align:left;width:100%">Więcej informacji <span>${IC.ne}</span></a>`}
    ${W && r.auto && !RO && SBC ? `<div class="small" style="margin:8px 2px;color:var(--warn)">${IC.warn} Kilometry tras i wysokość dodane automatycznie, możliwe błędy. <button class="btn sm" id="sgfix" style="margin-left:4px">Zaproponuj poprawę</button></div>` : W && r.auto ? `<div class="small" style="margin:8px 2px;color:var(--warn)">${IC.warn} Kilometry tras i wysokość dodane automatycznie, możliwe błędy.</div>` : ""}${top}${W ? `<a class="offl offs" target="_blank" rel="noopener" href="${href}">${r.w ? "Oficjalna strona ośrodka" : "Więcej informacji"} <span>${IC.ne}</span></a>` : ""}${friendWant(r.id)}${W && !RO && SBC ? `<button type="button" class="plnk outq" onclick="outQuick(curId)">${IC.users}${tr("Kto ze mną?")}</button>` : ""}${W ? `<div id="favruns">${PSR[r.id] || ""}</div>` : ""}${opblock}${frsec}${hikes}${szsec}${body}
    ${trvOn ? trvFoot(r, TRV.i) : ""}${trvOn ? trvOthers(r, v, TRV.i, trvList(r, TRV.i)) : ""}
    <div style="margin-top:12px"><button class="btn" id="sclose" style="width:100%">Zamknij</button></div>`;
  if (trvOn) RO ? trvFix() : trvCard(r, TRV.i);
  skiPass(r, v);
  $("sclose").onclick = closeSheet;
  {
    const hc = $("hclose");
    if (hc) hc.onclick = sheetBack;
  }
  {
    const fx = $("sgfix");
    if (fx)
      fx.onclick = () => {
        closeSheet();
        openSuggest(r.n, r);
      };
    {
      const go = d => {
        const L = LISTIDS,
          i = L.indexOf(curId) + d;
        if (i >= 0 && i < L.length) {
          hkOpen.clear();
          hkMine.clear();
          LOWH = null;
          curId = L[i];
          confirmDel = false;
          armedStay = -1;
          renderSheet();
          $("sheet").scrollTop = 0;
          mapRefresh();
        }
      };
      const a = $("sprev"),
        b = $("snext");
      if (a) a.onclick = () => go(-1);
      if (b) b.onclick = () => go(1);
    }
    const hg = $("hgear");
    if (hg)
      hg.onclick = e => {
        e.stopPropagation();
        let p = $("nickpop");
        if (!p) {
          p = document.createElement("div");
          p.id = "nickpop";
          document.body.append(p);
        }
        const canRep = !RO && SBC && store.sb;
        p.innerHTML = `<button class="aci" data-a="m">${IC.map}<span>Pokaż na mapie</span></button><button class="aci" data-a="n">${IC.compass}<span>Nawiguj (Mapy Google)</span></button>${W && !RO && SBC ? `<button class="aci" data-a="o">${IC.users}<span>${tr("Kto ze mną?")}</span></button>` : ""}${RO ? "" : `<button class="aci" data-a="c">${IC.compare}<span>Porównaj z…</span></button>`}${canRep ? `<button class="aci" data-a="e">${IC.warn}<span>Zgłoś błąd w danych</span></button>` : ""}${canRep && store.admin ? `<button class="aci" data-a="a">${IC.edit}<span>Edytuj dane (admin)</span></button>${byIdW[r.id] && !String(r.id).startsWith("x-w-imp-") ? `<button class="aci" data-a="g">${IC.link}<span>Połącz z… (admin)</span></button>` : ""}<button class="aci bad" data-a="d">${IC.trash}<span>Usuń ośrodek (admin)</span></button>` : ""}${!RO && (visits[r.id] || ARCH[arKey(r.id)]) ? `<button class="aci bad" data-a="x">${IC.trash}<span>Usuń na stałe</span></button>` : ""}`;
        p.style.display = "flex";
        const b = hg.getBoundingClientRect();
        p.style.right = Math.max(8, window.innerWidth - b.right) + "px"; // od prawej: dłuższe tłumaczenie rozszerza menu w lewo
        p.style.top = b.bottom + 6 + "px";
        p.onclick = ev => {
          const bt = ev.target.closest("button");
          if (!bt) return;
          hideNickPop();
          if (bt.dataset.a === "x") arForget(r.id);
          else if (bt.dataset.a === "c") openCompare(r.id);
          else if (bt.dataset.a === "o") outQuick(r.id);
          else if (bt.dataset.a === "n") window.open("https://www.google.com/maps/search/?api=1&query=" + r.y + "," + r.x, "_blank", "noopener");
          else if (bt.dataset.a === "m") {
            flyPlace(r.id);
          } else if (bt.dataset.a === "a") {
            closeSheet();
            openEditPlace(r, null);
          } else if (bt.dataset.a === "g") {
            closeSheet();
            openMergePlace(r);
          } else if (bt.dataset.a === "d") {
            adminHidePlace(r);
          } else if (bt.dataset.a === "h") {
            closeSheet();
            openAddSummer("", r);
          } else {
            closeSheet();
            openSuggest(r.n, r);
          }
        };
      };
  }
  if (!RO && SBC && store.sb && (W || rateOn())) loadOpinions(r.id);
  if (!W) loadHikeOps(r.id);
  document.querySelectorAll("#sheet .hkmap").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        openHubMap(r);
      })
  );
  rtBind(r);
  document.querySelectorAll("#sheet .hktab").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        hkTab = b.dataset.tab;
        renderSheet();
      })
  );
  document.querySelectorAll("#sheet [data-more]").forEach(
    b =>
      (b.onclick = () => {
        hkMore.add(b.dataset.more);
        renderSheet();
      })
  );
  document.querySelectorAll("#sheet .hkmiss").forEach(
    b =>
      (b.onclick = () => {
        closeSheet();
        openAddSummer("", r);
      })
  );
  hkAllBind($("sheet"), r);
  {
    const f = $("sheet").querySelector(".hkf");
    if (f)
      f.onclick = e => {
        const b = e.target.closest("[data-df]");
        if (!b) return;
        hkDf = b.dataset.df === "m" ? "m" : +b.dataset.df;
        const min = $("sheet").querySelector(".phb").offsetHeight;
        renderSheet();
        $("sheet").querySelector(".phb").style.minHeight = min + "px"; // krótsza lista nie przesuwa strony pod palcem
      };
  }
  trvPhotos();
  {
    const wb = $("wxn");
    if (wb)
      wxNow(r).then(w => {
        if (w && wb.isConnected)
          wb.innerHTML = `<span style="opacity:.7">Teraz:</span> ${wxNowHtml(r, w)} · <a class="wxsrc" href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>`;
      });
  }
  renderSheet0.c = { shape: hikeShape(r, v), card: W ? null : hikeCard, vis: hikeVis };
  hikeBind($("sheet"), r);
  document.querySelectorAll("#sheet .szb").forEach(b => (b.onclick = () => toggleSz(b.dataset.sk)));
  document.querySelectorAll("#sheet .szs:not(.hs) button").forEach(b => (b.onclick = () => setSzRating(b.dataset.sk, +b.dataset.i)));
  if (!v) {
    $("sadd").onclick = () => statusTap("v");
    $("splan").onclick = () => statusTap("p");
    return;
  }
  $("sstat").onclick = e => {
    const b = e.target.closest("button");
    if (b) statusTap(b.dataset.s);
  };
  if (v.s === "p") {
    return;
  }
  $("saddstay").onclick = () => {
    if (W) {
      stayEdit(-1);
      return;
    }
    visits[curId].stays.push({ y: "", m: "", d: 0 });
    armedStay = -1;
    scheduleSave();
    renderAll();
    renderSheet();
  };
  document.querySelectorAll("#sheet .stay.ro .sgear").forEach(b => (b.onclick = () => stayEdit(+b.dataset.i)));
  document.querySelectorAll("#sheet .stay:not(.ro)").forEach(row => {
    const i = +row.dataset.i;
    row.querySelectorAll("select").forEach(
      inp =>
        (inp.onchange = e => {
          visits[curId].stays[i][inp.dataset.k] = e.target.value;
          visits[curId].stays = sortStays(visits[curId].stays);
          armedStay = -1;
          scheduleSave();
          renderAll();
          renderSheet();
        })
    );
    const kb = row.nextElementSibling,
      det = kb && kb.nextElementSibling,
      num = (el, max) => {
        const n = parseFloat(String(el.value).replace(",", "."));
        return isFinite(n) && n > 0 ? Math.min(max, Math.round(n * 10) / 10) : 0;
      };
    const upd = () => {
      if (det && det.classList.contains("hidet")) {
        const q = det.querySelector(".hist");
        if (q) q.textContent = hiSumTxt(hiOwn(visits[curId].stays[i]));
      }
    }; // edycja sum wizyty (także z importu): podsumowanie odświeża się bez przebudowy karty
    const dy = row.querySelector(".sdy");
    if (dy)
      dy.oninput = () => {
        const n = Math.min(99, Math.max(0, parseInt(dy.value, 10) || 0));
        visits[curId].stays[i].d = n;
        scheduleSave();
        renderAll();
        upd();
      };
    if (kb && kb.classList.contains("stkm")) {
      const km = kb.querySelector(".skm"),
        vm = kb.querySelector(".svm");
      km.oninput = () => {
        const st = visits[curId].stays[i],
          n = num(km, 99999);
        if (n > 0 || st.dl) st.km = n;
        else delete st.km;
        scheduleSave();
        renderAll();
        upd();
      };
      vm.oninput = () => {
        const st = visits[curId].stays[i],
          n = num(vm, 250);
        if (n > 0) st.vm = n;
        else if (st.dl) st.vm = null;
        else delete st.vm;
        scheduleSave();
        renderAll();
        upd();
      };
    }
    row.querySelector(".x").onclick = () => {
      if (armedStay !== i) {
        armedStay = i;
        renderSheet();
        setTimeout(() => {
          if (armedStay === i) {
            armedStay = -1;
            if (curId) renderSheet();
          }
        }, 3000);
      } else {
        visits[curId].stays.splice(i, 1);
        armedStay = -1;
        scheduleSave();
        renderAll();
        renderSheet();
      }
    };
  });
  {
    const ss = $("sstars");
    if (ss)
      ss.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        const i = +b.dataset.i;
        visits[curId].r = visits[curId].r === i ? 0 : i;
        scheduleSave();
        renderAll();
        renderSheet();
      };
  }
}

/* oceny szczegółowe ośrodka (zima): visits[id].rc = {a,n,f,v,c} 1–5; średnie z RPC get_place_cat_ratings (social13.sql) */
const RCATS = [
    ["a", "Dojazd"],
    ["n", "Ilość tras"],
    ["f", "Fajność tras"],
    ["v", "Widoki"],
    ["c", "Ceny"]
  ],
  RATEC = {};
let RCOPEN = false;
/* tymczasowo ukryte (właściciel przemyśliwa, jak mają działać); dane rc w wizytach nietknięte */
const RCAT_ON = false;
function loadCatRatings(id) {
  if (!RCAT_ON || MODE !== "w" || !(SBC && store && store.sb) || RATEC[id] !== undefined) return;
  RATEC[id] = null;
  store.sb.rpc("get_place_cat_ratings", { pid: id }).then(
    r => {
      if (r.error) return;
      const o = {};
      (r.data || []).forEach(x => {
        o[x.cat] = { a: +x.avg_rating, n: +x.n };
      });
      RATEC[id] = o;
      if (curId === id && Object.keys(o).length) renderSheet();
    },
    () => {}
  );
}
function catHtml(id) {
  if (!RCAT_ON) return "";
  if (MODE !== "w" || !rateOn()) return "";
  loadCatRatings(id);
  const v = visits[id],
    mine = v && v.s === "v" && !RO,
    rc = (v && v.rc) || {},
    av = RATEC[id] || {};
  if (!mine && !Object.keys(av).length) return "";
  const n = RCATS.filter(c => rc[c[0]]).length;
  return `<details class="rcat"${RCOPEN ? " open" : ""}><summary>${tr("Oceny szczegółowe")}${mine && n ? " · " + n + "/" + RCATS.length : ""}</summary>${RCATS.map(([k, l]) => `<div class="rcr"><span class="rcl">${tr(l)}${av[k] ? `<i>★ ${fmtAvg(av[k].a)} (${av[k].n})</i>` : ""}</span>${mine ? `<span class="rcs" data-c="${k}">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-i="${i}" class="${(rc[k] || 0) >= i ? "on" : ""}" aria-label="${i} z 5">★</button>`).join("")}</span>` : ""}</div>`).join("")}</details>`;
}
document.addEventListener(
  "toggle",
  e => {
    if (e.target.classList && e.target.classList.contains("rcat")) RCOPEN = e.target.open;
  },
  true
);
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("#sheet .rcs button");
  if (!b) return;
  const v = visits[curId];
  if (!v) return;
  const k = b.parentElement.dataset.c,
    i = +b.dataset.i;
  v.rc = v.rc || {};
  if (v.rc[k] === i) delete v.rc[k];
  else v.rc[k] = i;
  RCOPEN = true;
  scheduleSave();
  renderSheet();
});

/* trasy szlaków (src/trasy.json → TRASY_URL): linia, długość, podejście, profil, parkingi, woda; ładowane dopiero przy pierwszej stronie szlaku */
let TRASY = null;
function trasyLoad() {
  if (TRASY || !window.TRASY_URL) return;
  TRASY = {};
  fetch(window.TRASY_URL)
    .then(r => r.json())
    .then(M => {
      TRASY = M;
      if (TRV && $("sheet")) renderSheet();
      if (typeof hkData === "function") hkData();
    })
    .catch(() => {});
}
const trasa = (r, h) => (TRASY && TRASY[r.id + "|" + h.n]) || null;
/* rysuje trasę szlaku (linia w kolorze trudności, parkingi P, źródła) na mapie MapLibre; zwraca punkty do dopasowania widoku */
const trvLine = c => ({ type: "Feature", geometry: { type: "LineString", coordinates: c } });
/* po otwarciu szlaku linia „biegnie” od startu do mety; raz na szlak, żeby nie powtarzała się przy każdym kliknięciu na karcie */
function trvGrow(map, line, key) {
  if (trvGrow.last === key || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  trvGrow.last = key;
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  let t0 = 0;
  const step = now => {
    const src = map.getSource && map.style && map.getSource("rt");
    if (!src) return;
    t0 ||= now;
    const u = Math.min(1, (now - t0) / 1300),
      len = at[at.length - 1] * u * u * (3 - 2 * u);
    let i = 1;
    while (i < line.length - 1 && at[i] < len) i++;
    const a = line[i - 1],
      b = line[i],
      f = Math.min(1, Math.max(0, (len - at[i - 1]) / (at[i] - at[i - 1] || 1)));
    src.setData(trvLine(line.slice(0, i).concat([[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]])));
    if (u < 1) requestAnimationFrame(step);
  };
  map.getSource("rt").setData(trvLine([line[0], line[0]]));
  requestAnimationFrame(step);
}
function trvRoute(map, r, h, marks) {
  const t = trasa(r, h);
  if (!t || !t.line || t.line.length < 2) return null;
  const col = ["#2fbf87", "#e8a93a", "#e0566a"][Math.max(0, DIFF.indexOf(h.d))],
    draw = () => {
      ["rt1", "rt0"].forEach(i => map.getLayer(i) && map.removeLayer(i));
      if (map.getSource("rt")) map.removeSource("rt");
      map.addSource("rt", { type: "geojson", data: trvLine(t.line) });
      const under = map.getLayer("hm-lab") ? "hm-lab" : undefined; // linia szlaku pod nazwami z mapy huba
      map.addLayer(
        {
          id: "rt0",
          type: "line",
          source: "rt",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": "#fff", "line-width": 7, "line-opacity": 0.9 }
        },
        under
      );
      map.addLayer(
        {
          id: "rt1",
          type: "line",
          source: "rt",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": col, "line-width": 4 }
        },
        under
      );
      trvGrow(map, t.line, r.id + "|" + h.n);
    };
  map.loaded() || map.isStyleLoaded() ? draw() : map.once("load", draw);
  (map._rtm || []).forEach(m => m.remove());
  map._rtm = [];
  if (marks)
    (t.pk || [])
      .map(c => ["P", c, "Parking"])
      .concat((t.wt || []).map(c => [IC.drop, c, "Woda"]))
      .forEach(([x, c, tt]) => {
        const e = document.createElement("div");
        e.className = "rtm" + (x === "P" ? " p" : " w");
        e.title = tt;
        e.innerHTML = x;
        map._rtm.push(new maplibregl.Marker({ element: e }).setLngLat(c).addTo(map));
      });
  return t.line;
}
/* profil wysokości (SVG) */
function trvProf(t) {
  const a = t.prof;
  if (!a || a.length < 3) return "";
  const lo = Math.min(...a),
    hi = Math.max(...a),
    sp = Math.max(1, hi - lo),
    W = 300,
    H = 70,
    pt = a.map((v, k) => [((k / (a.length - 1)) * W).toFixed(1), (H - 6 - ((v - lo) / sp) * (H - 16)).toFixed(1)]),
    d = pt.map((q, k) => (k ? "L" : "M") + q[0] + " " + q[1]).join(" ");
  return `<div class="trvk trvprof"><div class="sh"><b>Profil wysokości</b><span class="small">${hi} m ${IC.ne} · ${lo} m</span></div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Profil wysokości szlaku"><path d="${d} L${W} ${H} L0 ${H} Z" class="pf"/><path d="${d}" class="pl"/></svg><div class="small"><span>start</span><span>${t.km.toString().replace(".", ",")} km</span></div><div class="small trvsrc">Trasa © OpenStreetMap · wysokości Open-Meteo · dane przybliżone</div></div>`;
}
/* opisy szlaków (pole o) są w osobnym pliku (build.mjs → HDESC_URL), pobierane w tle od razu przy starcie; otwarta karta odświeża się po wczytaniu */
const HDESC = window.HDESC_URL
  ? fetch(window.HDESC_URL)
      .then(r => r.json())
      .then(M => {
        (DATA.hubs || []).forEach(h => {
          const a = M[h.id];
          if (a)
            h.hikes.forEach((k, i) => {
              if (a[i] != null && k.o === undefined) k.o = a[i];
            });
        });
        try {
          if (curId && MODE === "s") renderSheet();
        } catch (e) {}
      })
      .catch(() => {})
  : Promise.resolve();

/* ===== Strona szlaku w aplikacji: rozwinięty szlak → klik w nazwę. Widok w tym samym arkuszu (#sheet.trv): reszta karty huba ukryta CSS-em,
   widoczny nagłówek trvHead i jedna, rozwinięta karta szlaku (te same przyciski i zapis co na liście). Wyjście: „←” wraca do huba na to samo miejsce. ===== */
let TRV = null;
function trvOpen(id, i) {
  const sh = $("sheet");
  TRV = { id, i, back: TRV ? TRV.back : sh ? sh.scrollTop : 0, low: !!(TRV && TRV.low), from: TRV && TRV.from };
  renderSheet();
  if (sh) sh.scrollTop = 0;
}
function trvClose() {
  if (M3BACK) return M3BACK(); // strona otwarta z karty w oknie 3D: z powrotem do tej samej karty
  if (TRV && TRV.from) return simBack(TRV.from);
  const b = TRV ? TRV.back : 0;
  TRV = null;
  renderSheet();
  const sh = $("sheet");
  if (sh) sh.scrollTop = b;
}
const trvSlug = s =>
  String(s)
    .toLowerCase()
    .replace(/ł/g, "l")
    .replace(/ø/g, "o")
    .replace(/æ/g, "ae")
    .replace(/ß/g, "ss")
    .replace(/ð/g, "d")
    .replace(/þ/g, "th")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70) || "miejsce";
/* adres publicznej strony szlaku – ta sama reguła co tools/seo.mjs (kolejność: trudność, potem indeks; powtórki z -2, -3) */
function trvUrl(r, i) {
  if (!(DATA.hubs || []).some(h => h.id === r.id) || r.fo) return "";
  const T = r.hikes
    .map((h, k) => ({ h, k }))
    .filter(x => !x.h.del)
    .sort((a, b) => ((DIFF.indexOf(a.h.d) + 9) % 9) - ((DIFF.indexOf(b.h.d) + 9) % 9) || a.k - b.k);
  const u = new Set();
  let out = "";
  T.forEach(x => {
    let t = trvSlug(x.h.n.replace(/\(\d+\s*m\)/g, "")),
      q = 2;
    const b0 = t;
    while (u.has(t)) t = b0 + "-" + q++;
    u.add(t);
    if (x.k === i) out = t;
  });
  return out ? location.origin + "/miejsca/szlaki/" + trvSlug(r.id.replace(/^h-/, "")) + "/" + out + "/" : "";
}
function trvHead(r, v, i) {
  const h = r.hikes[i],
    L = trvList(r, i),
    pos = L.indexOf(i),
    dfi = Math.max(0, DIFF.indexOf(h.d)),
    hgt = (h.n.match(/\((\d{3,4})\s*m\)/) || [])[1],
    CT = { j: "Jezioro", w: "Wodospad", k: "Kanion / skały", p: "Park narodowy" },
    q = RATEH[r.id] && RATEH[r.id][i],
    pill = (t, c = "", ti = "") => `<span class="trvp ${c}"${ti ? ` title="${ti}"` : ""}>${t}</span>`;
  trasyLoad();
  const T = trasa(r, h),
    pills = [
      pill(`<u></u><span class="cap">${esc(h.d || "–")}</span>`, "p" + dfi, "trudność"),
      h.t ? pill(IC.clock + esc(h.t), "", "czas") : "",
      pill(q && q.n ? `<b class="st">★</b>${fmtAvg(q.a)} <s>(${q.n})</s>` : `<b class="st mu">★</b><s>brak ocen</s>`, "", "ocena"),
      ...(T
        ? [
            pill(String(T.km).replace(".", ",") + " km", "", "długość"),
            pill("↑ " + T.up + " m", "", "podejście"),
            pill("▲ " + T.mx + " m", "", "najwyższy punkt")
          ]
        : hgt
          ? [pill("▲ " + hgt + " m", "", "wysokość")]
          : [])
    ].join("");
  const sunPill = sunTag(h.ll ? h.ll[1] : r.y, h.ll ? h.ll[0] : r.x, "trvp", true);
  const extra = [h.sk ? esc(h.sk) : "", CT[h.ct] ? esc(CT[h.ct]) : ""].filter(Boolean).join(" · "),
    nm = r.n.replace(/\s*\([^)]*\)/g, "").trim();
  return `<div class="trvk trvh"><div class="trvbar"><button type="button" class="trvback" onclick="trvClose()">${IC.back || "←"} <span>${esc(r.n)}</span></button><span class="sp"></span><span class="small">${pos + 1} / ${L.length}</span></div>
<h2 class="trvt2">${esc(h.n)}</h2>
<div class="trvsub"><span class="fl">${flag(r.c.split(",")[0])}</span>Szlak · ${esc(nm)}${v && v.done && v.done[i] ? ` · <b class="trvst ok">✓ byłem</b>` : v && v.hp && v.hp[i] ? ` · <b class="trvst pl">planuję</b>` : ""}</div>
<div class="trvpl">${pills}${sunPill}</div>${extra ? `<div class="trvx">${extra}</div>` : ""}</div>`;
}
/* zachód jako mały znacznik: ikona w stylu pozostałych + godzina */
function sunTag(lat, lon, cls, bare, h) {
  const t = sunset(lat, lon),
    go = h && MODE === "s" ? startBy(h, lat, lon) : null;
  if (go && !go.at) return `<span class="${cls} go short">${IC.warn}<span>${esc(tr("Dziś dzień jest za krótki na tę trasę"))}</span></span>`;
  const label = go ? `<span>${esc(tr("Wyjdź najpóźniej o"))} ${go.at}, ${esc(tr("zachód o"))} ${t}</span>` : (bare ? "" : esc(tr("Zachód")) + " ") + t;
  return t
    ? `<span class="${cls}${go ? " go" : ""}" title="${esc(tr("zachód słońca dzisiaj"))}"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19h18M7 19a5 5 0 0 1 10 0M12 4v6M9.5 7.5 12 10l2.5-2.5M4.5 14.5 6 15.5M19.5 14.5 18 15.5"/></svg>${label}</span>`
    : "";
}
/* godzina zachodu słońca (równanie NOAA, liczone w telefonie). Godzina zawsze według zegara telefonu (decyzja właściciela) */
function sunTimes(lat, lon, now = new Date()) {
  const R = Math.PI / 180,
    n = Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12) / 864e5 - 10957.5),
    J = n - lon / 360,
    M = (357.5291 + 0.98560028 * J) % 360,
    C = 1.9148 * Math.sin(M * R) + 0.02 * Math.sin(2 * M * R) + 0.0003 * Math.sin(3 * M * R),
    L = (M + C + 282.9372) % 360,
    transit = J + 0.0053 * Math.sin(M * R) - 0.0069 * Math.sin(2 * L * R),
    d = Math.asin(Math.sin(L * R) * Math.sin(23.4397 * R)),
    w = (Math.sin(-0.833 * R) - Math.sin(lat * R) * Math.sin(d)) / (Math.cos(lat * R) * Math.cos(d));
  if (Math.abs(w) > 1) return null;
  const at = k => new Date((transit + (k * Math.acos(w)) / R / 360 + 10957.5) * 864e5);
  return { rise: at(-1), set: at(1) };
}
const hm = d => d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0");
function sunset(lat, lon, now = new Date()) {
  const s = sunTimes(lat, lon, now);
  return s ? hm(s.set) : "";
}
/* o której najpóźniej wyjść: zachód − górna granica czasu szlaku − 30 min, w dół do kwadransa; `at` null = przed wschodem.
   Bez czasu, przy czasie w dniach i przy trasie w jedną stronę / z wjazdem zwraca null */
function startBy(h, lat, lon, now = new Date()) {
  const t = String(h.t || "").replace(/(\d+):(\d+)/g, (_, a, b) => (+a + b / 60).toFixed(2)),
    s = sunTimes(lat, lon, now);
  if (!s || /dni|dzień|tyg|tydz|etap|wjazd|w górę|w jedną stronę/i.test(t)) return null;
  const hrs = t.split("+").reduce((q, x) => q + hkHours(x), 0);
  if (!hrs) return null;
  const at = new Date(s.set - (hrs + 0.5) * 36e5);
  at.setMinutes(Math.floor(at.getMinutes() / 15) * 15, 0, 0);
  return { at: at < s.rise ? null : hm(at), set: hm(s.set) };
}
/* po wyrenderowaniu strony szlaku: zębatka opcji przechodzi do górnego paska (obok licznika) */
function trvFix() {
  const sh = $("sheet"),
    g = sh.querySelector(".trvpills .hkgear"),
    bar = sh.querySelector(".trvbar");
  if (g && bar) bar.insertBefore(g, bar.querySelector(".small"));
  /* „Byłem” i „Planuję” jako kółka w górnym pasku */
  if (bar)
    sh.querySelectorAll(".trvsec .tick").forEach(b => {
      const plan = b.classList.contains("plan");
      b.innerHTML = plan
        ? '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg>';
      b.title = tr(plan ? "Planuję" : "Byłem");
      bar.insertBefore(b, g || bar.querySelector(".small"));
    });
}
/* pod treścią strony szlaku: mapka, profil, poprzedni / następny (pojedynczy przycisk zajmuje cały rząd) */
function trvFoot(r, i) {
  const h = r.hikes[i],
    L = trvList(r, i),
    pos = L.indexOf(i),
    prev = L[pos - 1],
    next = L[pos + 1],
    T = trasa(r, h);
  return `${onMap(h) ? `<div class="trvk trvmapw"><div id="trvmap" data-i="${i}"></div><button type="button" class="trvmapgo" onclick="openHubMap(byId[curId], ${i})">Pełna mapa ›</button></div>` : ""}${T ? trvProf(T) : ""}<div class="trvk trvnav">${prev != null ? `<button type="button" class="btn" onclick="trvOpen(curId, ${prev})"><small>← poprzedni</small><span>${esc(r.hikes[prev].n)}</span></button>` : ""}${next != null ? `<button type="button" class="btn nx" onclick="trvOpen(curId, ${next})"><small>następny →</small><span>${esc(r.hikes[next].n)}</span></button>` : ""}</div>`;
}
/* szlaki, po których chodzi licznik i „następny”: tak jak na karcie bez połączeń „A – B” (na stronie połączenia: same połączenia) */
const trvList = (r, i) => hikeOrder(r).filter(k => !r.hikes[k].del && isLink(r.hikes[k]) === isLink(r.hikes[i]));
/* „Inne szlaki tutaj”: najpierw ta sama trudność, potem reszta; klik = ich strona (karta szlaku jest wyżej, ta lista na samym dole arkusza) */
function trvOthers(r, v, i, L) {
  const h = r.hikes[i],
    O = L.filter(k => k !== i).sort((a, b) => (r.hikes[a].d === h.d ? 0 : 1) - (r.hikes[b].d === h.d ? 0 : 1) || L.indexOf(a) - L.indexOf(b)),
    show = O.slice(0, 6);
  if (!show.length) return "";
  return `<div class="trvk trvoth trvlast"><div class="sh"><b>Inne szlaki tutaj</b><span class="small">${O.length}</span></div>${show
    .map(k => {
      const x = r.hikes[k],
        dd = Math.max(0, DIFF.indexOf(x.d)),
        st = v && v.done && v.done[k] ? `<span class="hms ok">✓</span>` : v && v.hp && v.hp[k] ? `<span class="hms pl">${IC.plan}</span>` : "";
      return `<button type="button" class="hmr" onclick="trvOpen(curId, ${k})"><span class="hmn"><b>${esc(x.n)}</b><span class="trvom"><span class="trvdot p${dd}"><u></u><span class="cap">${esc(x.d || "")}</span></span>${x.t ? `<span class="hkti">${IC.clock}${esc(x.t)}</span>` : ""}</span></span>${st}<span class="trvchev">›</span></button>`;
    })
    .join(
      ""
    )}${O.length > show.length ? `<button type="button" class="btn" style="width:100%;margin-top:6px" onclick="trvClose()">Wszystkie szlaki (${L.length}) ›</button>` : ""}</div>`;
}
/* mała mapa na stronie szlaku (tylko gdy szlak ma ll); bez przesuwania, klik = pełna mapa huba */
/* zdjęcia z okolicy pinezki: przeglądarka bierze je prosto z Wikimedia Commons, nic nie zapisujemy w bazie */
/* słowa „dookoła / pętla / loop…” przy nazwie miejsca psują szukanie: „Lago di Braies dookoła” to po prostu Lago di Braies */
const TRV_LOOPW =
  /(^|\s)(pętla|petla|loop|rundweg|rundtour|rundwanderung|runde|kreis|dookoła|dookola|wokół|wokol|wokoło|okrążenie|okrazenie|around|rund um|circuit|circular|autour de|autour du|intorno a|intorno al|anello|trail|szlak)(?=\s|$)/gi;
/* „Seceda: granią” → „Seceda” (krótki opis po dwukropku to nie nazwa; etapy „Etap 1: A → B” zostają) */
const TRV_COLON = /^((?!Etap\b).+?):\s*[^–—→:]{1,25}$/;
const trvCore = n => {
  const c = String(n || "")
    .replace(TRV_COLON, "$1")
    .replace(/\([^)]*\)/g, " ")
    .replace(TRV_LOOPW, " ")
    .replace(/\s+/g, " ")
    .trim();
  return c.length > 2
    ? c
    : String(n || "")
        .replace(/\([^)]*\)/g, " ")
        .replace(/\s+/g, " ")
        .trim();
};
const TRVPH = new Map(),
  TRVPH_OK = new Map(),
  TRVPH_X = new Map();
const trvPhotoBox = (h, i, c, r) => {
  /* bez współrzędnych: w małym hubie (do 4 szlaków) szukamy przy środku huba, np. Pamukkale */
  if (!(h.ll && h.ll.length === 2)) {
    if (!(r && r.hikes.length <= 4 && r.x != null && r.y != null)) return "";
    h = { ...h, ll: [r.x, r.y] };
  }
  /* nazwy do szukania: bez wysokości w nawiasie i słów typu „pętla”; „A – B” to dwie nazwy */
  const names = [
    ...new Set(
      /* stara nazwa bywa drugim językiem w nawiasie („Zelené pleso”, „5-Seenweg”) – też do szukania */
      [h.n, h.on, h.on && h.on !== h.n && (h.on.match(/\(([^)–,]{5,})\)/) || [])[1]]
        .filter(Boolean)
        .flatMap(n =>
          n
            .replace(TRV_COLON, "$1")
            .replace(/\([^)]*\)/g, " ")
            .replace(TRV_LOOPW, " ")
            .split(/\s[–—-]\s|:|,|\//)
        )
        .map(n => n.replace(/["\\]/g, " ").replace(/\s+/g, " ").trim())
        .filter(n => n.length > 2)
    )
  ].slice(0, 3);
  return `<div class="trvph" data-ll="${h.ll[0]},${h.ll[1]}" data-n="${esc(names.join("|"))}" data-i="${i}" data-c="${esc(String(c || "").split(",")[0])}" hidden></div>`;
};
/* czego nie pokazywać: przyroda z bliska, tablice i mapy, pojazdy, wnętrza, portrety, stare zdjęcia (po tytule i kategoriach Commons) */
const TRVPH_JUNK =
    /\b(flora|flowers?|plants?|fungi|mushrooms?|insects?|lepidoptera|butterfl\w+|beetles?|birds?|\w+aceae|maps?|mapa|karte|plans?|diagrams?|signs?|signposts?|tablica|schild|tafel|information boards?|plaques?|logos?|coats? of arms|stamps?|postcards?|documents?|portraits?|people|automobiles?|cars|buses|locomotives?|trains|interiors?|graves?|cemeter\w+|black and white|1[89]\d\d (in|photographs))\b/i,
  trvNorm = t =>
    String(t || "")
      .toLowerCase()
      .replace(/ł/g, "l")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
function trvWiki(host, q) {
  return fetch(`https://${host}/w/api.php?action=query&format=json&origin=*&${q}`)
    .then(res => {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then(j => {
      if (j.error) throw new Error(j.error.code);
      return Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
    });
}
const trvFiles = q =>
  trvWiki(
    "commons.wikimedia.org",
    `${q}&prop=imageinfo&iiprop=url%7Cmime%7Csize%7Cextmetadata&iiurlwidth=640&iiextmetadatafilter=Artist%7CLicenseShortName%7CCategories`
  );
/* artykuły Wikipedii o tym miejscu (po nazwie, w promieniu 3 km) */
function trvHits(lang, lat, lon, names) {
  return trvWiki(
    lang + ".wikipedia.org",
    `generator=geosearch&ggscoord=${lat}%7C${lon}&ggsradius=3000&ggslimit=30&prop=pageimages%7Cpageprops&piprop=name&pilimit=30&ppprop=wikibase_item`
  ).then(pages => {
    const want = names.map(trvNorm);
    return pages.filter(x => {
      const t = trvNorm(x.title).replace(/\s*\([^)]*\)/g, "");
      return want.some(n => t === n || (t.length > 5 && n.includes(t)) || (n.length > 5 && t.includes(n)));
    });
  });
}
/* zdjęcia główne tych artykułów (często najlepsze ujęcie, nawet bez geotagu) */
const trvLead = hits =>
  hits.then(H => {
    const f = H.filter(x => x.pageimage).map(x => "File:" + x.pageimage);
    return f.length ? trvFiles("titles=" + encodeURIComponent(f.join("|"))) : [];
  });
/* kategoria tego miejsca na Commons (Wikidata P373): pliki przypisane do niego przez ludzi */
const trvCat = (a, b) =>
  Promise.all([a, b]).then(([x, y]) => {
    const ids = [...new Set([...x, ...y].map(p => p.pageprops && p.pageprops.wikibase_item).filter(Boolean))].slice(0, 3);
    if (!ids.length) return [];
    return fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims&ids=${ids.join("%7C")}`)
      .then(res => {
        if (!res.ok) throw new Error(res.status);
        return res.json();
      })
      .then(j => {
        const c = Object.values(j.entities || {})
          .map(e => ((((e.claims || {}).P373 || [])[0] || {}).mainsnak || {}).datavalue)
          .find(Boolean);
        return c ? trvFiles("generator=categorymembers&gcmtype=file&gcmlimit=40&gcmtitle=" + encodeURIComponent("Category:" + c.value)) : [];
      });
  });
/* kraje, gdzie zdjęć jest mało i bywają oznaczone daleko od szlaku; w reszcie świata dalekie zdjęcie to prawie na pewno inne miejsce */
const TRVPH_SPARSE = new Set(["KG", "NZ", "KZ", "MN", "PK", "GL", "IS"]);
function trvPhotoList(key, ll, names, top, cc) {
  if (TRVPH.has(key)) return TRVPH.get(key);
  const [lon, lat] = ll.split(",");
  const plain = html => (new DOMParser().parseFromString(html || "", "text/html").body.textContent || "").trim();
  const pl = trvHits("pl", lat, lon, names),
    en = trvHits("en", lat, lon, names);
  /* [zapytanie, waga]: przypięte przez admina > artykuł > kategoria miejsca > nazwa w opisie > cokolwiek spod pinezki */
  const asks = [
    [trvLead(pl), 100],
    [trvLead(en), 90],
    [trvCat(pl, en), 70],
    ...names.map(n => [trvFiles("generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=" + encodeURIComponent(`nearcoord:3km,${lat},${lon} "${n}"`)), 50]),
    [trvFiles(`generator=geosearch&ggsnamespace=6&ggsradius=600&ggslimit=50&ggscoord=${lat}%7C${lon}`), 0]
  ];
  if (top.length) asks.push([trvFiles("titles=" + encodeURIComponent(top.join("|"))), 1000]);
  const seen = new Map();
  const put = (value, w) =>
    value.forEach((pg, k) => {
      const x = (pg.imageinfo || [])[0];
      if (!x || x.mime !== "image/jpeg" || !x.thumburl) return;
      const m = x.extmetadata || {},
        cats = (m.Categories && m.Categories.value) || "";
      if (w < 1000 && TRVPH_JUNK.test(`${pg.title} ${cats}`.replace(/[_|]/g, " "))) return;
      const score =
        w +
        (x.width > x.height ? 20 : 0) +
        (/\b(views?|panoramas?|landscapes?|mountains?|lakes?|waterfalls?|valleys?|peaks?|summits?)\b/i.test(cats) ? 10 : 0) -
        k / 10;
      const old = seen.get(pg.title);
      if (old && old.score >= score) return;
      const author = plain(m.Artist && m.Artist.value);
      seen.set(pg.title, {
        t: pg.title,
        score,
        author,
        src: x.thumburl,
        page: x.descriptionurl,
        by: [author, plain(m.LicenseShortName && m.LicenseShortName.value)].filter(Boolean).join(" · ")
      });
    });
  const p = Promise.allSettled(asks.map(a => a[0])).then(async res => {
    res.forEach((r, q) => r.status === "fulfilled" && put(r.value, asks[q][1]));
    /* odludne miejsca (Kirgistan, NZ): zdjęcia bywają oznaczone kilka km od szlaku; szersze szukanie (4 km) tylko gdy bliskich zdjęć jest mało, wyniki na koniec paska */
    if (seen.size < 4 && TRVPH_SPARSE.has(cc)) {
      try {
        put(await trvFiles(`generator=geosearch&ggsnamespace=6&ggsradius=4000&ggslimit=40&ggscoord=${lat}%7C${lon}`), -40);
      } catch (e) {
        res.push({ status: "rejected" });
      }
    }
    const full = res.every(r => r.status === "fulfilled");
    if (!full) TRVPH.delete(key);
    return { list: [...seen.values()].sort((a, b) => b.score - a.score), full };
  });
  TRVPH.set(key, p);
  return p;
}
/* wybór admina + najwyżej 3 od jednego autora, żeby pasek nie był serią niemal takich samych ujęć */
function trvPick(list, ph) {
  const hide = new Set(ph.hide || []),
    top = ph.top || [],
    by = new Map(list.map(x => [x.t, x])),
    per = {};
  return top
    .map(t => by.get(t))
    .filter(Boolean)
    .concat(list.filter(x => !top.includes(x.t) && !hide.has(x.t) && (!x.author || (per[x.author] = (per[x.author] || 0) + 1) <= 3)))
    .slice(0, 8);
}
function trvPhotos() {
  const el = document.querySelector("#sheet .trvph");
  if (!el) return;
  const r = byId[curId],
    h = r && r.hikes[+el.dataset.i];
  if (!h) return;
  const ll = el.dataset.ll,
    ph = () => h.ph || {},
    top = ph().top || [],
    key = ll + "|" + el.dataset.n + "|" + top.join("|"),
    draw = list => {
      if (!el.isConnected) return;
      const L = trvPick(list, ph()),
        adm = !!store.admin,
        nHide = (ph().hide || []).length;
      if (!L.length) el.closest(".pgh")?.classList.add("nof"); // bez zdjęć: rysunek gór
      if (!L.length && !(adm && nHide)) return void (el.hidden = true);
      el.innerHTML = `<div class="small">${esc(tr("Zdjęcia z okolicy"))} · Wikimedia Commons${adm && nHide ? ` · <button type="button" class="trvphu">Przywróć ukryte (${nHide})</button>` : ""}</div><div class="trvphr">${L.map(
        (x, k) =>
          `<div class="trvphc"><button type="button" class="trvphi" data-k="${k}" title="${esc(x.by)}"><img loading="lazy" alt="" draggable="false" src="${esc(x.src)}"></button><a target="_blank" rel="noopener" href="${esc(x.page)}">${esc(x.by || "Commons")}</a>${
            adm
              ? `<div class="trvpha"><button type="button" data-a="top" data-k="${k}" class="${(ph().top || []).includes(x.t) ? "on" : ""}">★ Na początek</button><button type="button" data-a="hide" data-k="${k}">✕ Ukryj</button></div>`
              : ""
          }</div>`
      ).join("")}</div>`;
      el.hidden = false;
      /* strzałki paska (mysz i telefon); znikają na końcach */
      const strip = el.lastElementChild,
        wrap = document.createElement("div");
      wrap.className = "trvphw";
      strip.before(wrap);
      wrap.innerHTML = `<button type="button" class="trvpn l" aria-label="‹">‹</button><button type="button" class="trvpn r" aria-label="›">›</button>`;
      wrap.prepend(strip);
      const [bl, br] = wrap.querySelectorAll(".trvpn"),
        ends = () => {
          bl.hidden = strip.scrollLeft < 8;
          br.hidden = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 8;
        };
      bl.onclick = () => strip.scrollBy({ left: -strip.clientWidth * 0.8, behavior: "smooth" });
      br.onclick = () => strip.scrollBy({ left: strip.clientWidth * 0.8, behavior: "smooth" });
      el.querySelectorAll(".trvphi").forEach(b => (b.onclick = () => trvZoom(L, +b.dataset.k)));
      const save = async change => {
        const k = h.on || h.n,
          old = ph(),
          next = change({ hide: [...(old.hide || [])], top: [...(old.top || [])] });
        try {
          await ovrApply(r, "s", d => {
            d.ph = Object.assign({}, d.ph, { [k]: next });
            return d;
          });
          h.ph = next;
          draw(list);
        } catch (e) {
          toast("Nie udało się zapisać: " + String((e && e.message) || e).slice(0, 60));
        }
      };
      el.querySelectorAll(".trvpha button").forEach(
        b =>
          (b.onclick = () => {
            const t = L[+b.dataset.k].t;
            save(n => {
              const was = n.top.includes(t);
              n.top = n.top.filter(x => x !== t);
              if (b.dataset.a === "hide") n.hide.push(t);
              else if (!was) n.top.push(t);
              return n;
            });
          })
      );
      const undo = el.querySelector(".trvphu");
      if (undo) undo.onclick = () => save(n => ((n.hide = []), n));
      /* przebudowa karty (np. „Byłem”) nie cofa przewiniętego paska */
      strip.scrollLeft = TRVPH_X.get(key) || 0;
      strip.onscroll = () => {
        TRVPH_X.set(key, strip.scrollLeft);
        ends();
      };
      ends();
      const big = el.closest(".pgh");
      trvDrag(strip, !!big);
      if (big) {
        big.classList.add("has");
        bl.onclick = () => strip.scrollBy({ left: -strip.clientWidth, behavior: "smooth" });
        br.onclick = () => strip.scrollBy({ left: strip.clientWidth, behavior: "smooth" });
        const c = document.createElement("span"),
          n = () => (c.textContent = Math.round(strip.scrollLeft / (strip.clientWidth || 1)) + 1 + " / " + L.length);
        c.className = "pgk";
        el.append(c);
        strip.addEventListener("scroll", n, { passive: true });
        n();
      }
    };
  if (TRVPH_OK.has(key)) draw(TRVPH_OK.get(key));
  else
    trvPhotoList(key, ll, el.dataset.n.split("|").filter(Boolean), top, el.dataset.c).then(
      ({ list, full }) => {
        if (full && list.length) TRVPH_OK.set(key, list);
        draw(list);
      },
      () => draw([])
    );
}
/* pasek przesuwany palcem i myszą w kodzie. Palec: zdarzenia touch z preventDefault od pierwszego ruchu w bok,
   żeby przeglądarka nie przejęła gestu po kilku pikselach (tak robiło pointercancel); ruch w pionie zostaje dla niej */
function trvDrag(row, snap) {
  let g = null,
    raf = 0,
    moved = false;
  const start = (x, y, t) => {
      cancelAnimationFrame(raf);
      moved = false;
      g = { x, y, from: row.scrollLeft, last: x, t, v: 0, axis: "" };
    },
    move = (x, y, t, e) => {
      if (!g) return;
      const dx = x - g.x,
        dy = y - g.y;
      if (!g.axis) {
        if (!dx && !dy) return;
        g.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      }
      if (g.axis !== "x") return;
      if (e.cancelable) e.preventDefault();
      if (Math.abs(dx) > 6) moved = true;
      if (t > g.t) g.v = (g.last - x) / (t - g.t);
      g.last = x;
      g.t = t;
      row.scrollLeft = g.from - dx;
    },
    end = t => {
      if (!g) return;
      /* rozpęd po szybkim machnięciu */
      let v = moved && t - g.t < 80 ? Math.max(-60, Math.min(60, g.v * 16)) : 0;
      if (snap) {
        /* jedno zdjęcie na ekran: zatrzymuje się na najbliższym, po machnięciu na następnym */
        const w = row.clientWidth || 1,
          a = Math.round(g.from / w),
          b = Math.abs(v) > 4 ? a + Math.sign(v) : Math.round(row.scrollLeft / w);
        g = null;
        if (moved) row.scrollTo({ left: Math.max(a - 1, Math.min(a + 1, b)) * w, behavior: "smooth" });
        return;
      }
      g = null;
      const glide = () => {
        if (Math.abs(v) < 0.6 || !row.isConnected) return;
        row.scrollLeft += v;
        v *= 0.94;
        raf = requestAnimationFrame(glide);
      };
      glide();
    };
  row.addEventListener("touchstart", e => e.touches.length === 1 && start(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp), { passive: true });
  row.addEventListener("touchmove", e => e.touches.length === 1 && move(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp, e), { passive: false });
  row.addEventListener("touchend", e => end(e.timeStamp));
  row.addEventListener("touchcancel", () => (g = null));
  row.onmousedown = e => {
    if (e.button) return;
    e.preventDefault();
    start(e.clientX, e.clientY, e.timeStamp);
    const mm = ev => move(ev.clientX, ev.clientY, ev.timeStamp, ev),
      mu = ev => {
        removeEventListener("mousemove", mm);
        removeEventListener("mouseup", mu);
        end(ev.timeStamp);
      };
    addEventListener("mousemove", mm);
    addEventListener("mouseup", mu);
  };
  /* po przeciągnięciu nie otwieramy zdjęcia */
  row.addEventListener(
    "click",
    e => {
      if (!moved) return;
      moved = false;
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
}
/* podgląd na cały ekran: zdjęcie idzie za palcem (natywne przewijanie z zatrzaskiem), strzałki, Esc */
function trvZoom(L, start) {
  const box = document.createElement("div");
  box.className = "trvz";
  const big = x => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(x.t.replace(/^File:/, ""))}?width=1600`;
  /* najpierw miniatura (jest już w pamięci), duże zdjęcie podmienia ją po wczytaniu */
  box.innerHTML = `<div class="trvzt">${L.map(x => `<div class="trvzs"><img alt="" src="${esc(x.src)}"></div>`).join("")}</div><button type="button" class="trvzx" aria-label="Zamknij">✕</button><button type="button" class="trvzl" aria-label="‹">‹</button><button type="button" class="trvzr" aria-label="›">›</button><a target="_blank" rel="noopener"></a>`;
  box._x = () => shut();
  document.body.appendChild(box);
  const track = box.firstElementChild,
    imgs = track.querySelectorAll("img"),
    link = box.querySelector("a"),
    [bl, br] = [box.querySelector(".trvzl"), box.querySelector(".trvzr")];
  let k = -1;
  const load = i => {
      const img = imgs[i];
      if (!img || img.dataset.big) return;
      img.dataset.big = 1;
      const full = new Image();
      full.onload = () => (img.src = full.src);
      full.src = big(L[i]);
    },
    at = i => {
      if (i === k || !L[i]) return;
      k = i;
      link.href = L[i].page;
      link.textContent = `${i + 1} / ${L.length} · ${L[i].by || "Commons"}`;
      bl.hidden = i === 0;
      br.hidden = i === L.length - 1;
      [i, i + 1, i - 1].forEach(load);
    },
    go = d => track.scrollTo({ left: (k + d) * track.clientWidth, behavior: "smooth" }),
    shut = () => {
      box.remove();
      removeEventListener("keydown", key, true);
    },
    key = e => {
      if (!["Escape", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.stopPropagation();
      e.preventDefault();
      if (e.key === "Escape") shut();
      else go(e.key === "ArrowLeft" ? -1 : 1);
    };
  track.scrollLeft = start * track.clientWidth;
  track.onscroll = () => at(Math.round(track.scrollLeft / track.clientWidth));
  at(start);
  box.querySelector(".trvzx").onclick = shut;
  bl.onclick = () => go(-1);
  br.onclick = () => go(1);
  track.onclick = e => e.target.tagName !== "IMG" && shut();
  addEventListener("keydown", key, true);
}
async function trvMap() {
  const box = $("trvmap");
  if (!box || box._m) return;
  box._m = 1;
  const r = byId[curId],
    i = +box.dataset.i,
    h = r && r.hikes[i];
  if (!h || !h.ll) return;
  try {
    await mlLoad();
    if (!box.isConnected) return;
    const m = new maplibregl.Map({
      container: box,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: h.ll,
      zoom: 12.3,
      interactive: false,
      attributionControl: false
    });
    box.insertAdjacentHTML("beforeend", '<span class="mmat">© OpenStreetMap · OpenMapTiles</span>');
    const ln = trvRoute(m, r, h, true);
    if (ln) {
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      ln.forEach(c => ((x0 = Math.min(x0, c[0])), (x1 = Math.max(x1, c[0])), (y0 = Math.min(y0, c[1])), (y1 = Math.max(y1, c[1]))));
      m.fitBounds(
        [
          [x0, y0],
          [x1, y1]
        ],
        { padding: 28, maxZoom: 14, duration: 0 }
      );
    } else {
      const el = document.createElement("div");
      el.className = "hmk on";
      el.innerHTML = `<i class="hmp d${Math.max(0, DIFF.indexOf(h.d))}"></i><span>${esc(h.n)}</span>`;
      new maplibregl.Marker({ element: el, anchor: "left", offset: [-13, 0] }).setLngLat(h.ll).addTo(m);
    }
    box.onclick = () => openHubMap(r, i);
  } catch (e) {
    box.parentNode && box.parentNode.remove();
  }
}
async function trvShare(i) {
  const r = byId[curId],
    url = r && trvUrl(r, i);
  if (!url) return;
  try {
    if (navigator.share) {
      await navigator.share({ title: r.hikes[i].n, url });
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(url);
    toast("Skopiowano link do szlaku");
  } catch (e) {
    prompt("Link do szlaku:", url);
  }
}

/* ---------- karta palcem (telefon): w dół zamyka, na stronie szlaku w bok = poprzedni / następny ---------- */
function sheetSwipe() {
  const sh = $("sheet");
  let g = null;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    move = (css, ms) => {
      sh.style.transition = ms ? `transform ${ms}ms cubic-bezier(.2,.8,.3,1), opacity ${ms}ms` : "none";
      sh.style.transform = css;
    },
    reset = () => {
      sh.style.transition = sh.style.transform = sh.style.opacity = sh.style.animation = "";
    },
    toLow = () => LWFROM && $("lowc") && $("v-mapa").classList.contains("on") && growOk(),
    neighbour = dir => {
      const r = TRV && byId[TRV.id];
      if (!r) return null;
      const L = trvList(r, TRV.i),
        k = L[L.indexOf(TRV.i) + dir];
      return k == null ? null : k;
    },
    sideways = el => {
      for (; el && el !== sh; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
      return false;
    };
  sh.addEventListener(
    "touchstart",
    e => {
      g = null;
      if (document.body.classList.contains("wide") || e.touches.length !== 1) return;
      if (e.target.closest(".maplibregl-map:not(.mmbox),#trvmap,input,textarea,select,.szs,.trvphr")) return;
      const t = e.touches[0];
      g = {
        x: t.clientX,
        y: t.clientY,
        t: e.timeStamp,
        top: sh.scrollTop <= 0,
        side: !sideways(e.target),
        axis: "",
        d: 0,
        v: 0,
        lt: e.timeStamp,
        ly: t.clientY
      };
    },
    { passive: true }
  );
  sh.addEventListener(
    "touchmove",
    e => {
      if (!g) return;
      if (e.touches.length !== 1) {
        g = null;
        return reset();
      }
      const dx = e.touches[0].clientX - g.x,
        dy = e.touches[0].clientY - g.y;
      if (!g.axis) {
        if (Math.hypot(dx, dy) < 10) return;
        /* przy krawędzi ekranu zostaje systemowy gest „wstecz” */
        if (g.top && dy > Math.abs(dx)) g.axis = "y";
        else if (TRV && g.side && g.x > 24 && g.x < innerWidth - 24 && Math.abs(dx) > Math.abs(dy) * 1.6) g.axis = "x";
        else return void (g = null);
        sh.style.animation = "none";
      }
      e.preventDefault();
      if (g.axis === "y") {
        g.d = Math.max(0, dy);
        const dt = e.timeStamp - g.lt;
        if (dt > 8) {
          g.v = (dy + g.y - g.ly) / dt;
          g.lt = e.timeStamp;
          g.ly = dy + g.y;
        }
        move(`translateY(${g.d}px)`);
        if (toLow()) {
          const c = $("lowc");
          if (c.style.display === "none") {
            LOWH = TRV && LOWH !== null ? TRV.i : LOWH;
            lowDraw();
            c.style.display = "block";
            c.classList.remove("in");
            c.style.transform = "";
          }
          const q = Math.min(1, g.d / Math.max(1, c.getBoundingClientRect().top));
          sh.style.opacity = 1 - Math.max(0, q - 0.55) * 1.4;
          $("sheetbg").style.animation = "none";
          $("sheetbg").style.opacity = 1 - q;
        }
      } else {
        g.d = dx;
        move(`translateX(${neighbour(dx < 0 ? 1 : -1) == null ? dx * 0.15 : dx * 0.6}px)`);
      }
    },
    { passive: false }
  );
  const end = e => {
    if (!g || !g.axis) return void (g = null);
    const { axis, d, v } = g,
      fast = Math.abs(d) / Math.max(1, e.timeStamp - g.t) > 0.5 && Math.abs(d) > 30,
      go = e.type === "touchend" && (fast || Math.abs(d) > (axis === "y" ? 110 : 80));
    g = null;
    if (axis === "y" && toLow()) {
      if (go) return sheetBack(v); // zjeżdża z tego miejsca w niską kartę
      move("", 200);
      $("sheetbg").style.transition = "opacity .2s";
      sh.style.opacity = $("sheetbg").style.opacity = "1";
      return void setTimeout(() => {
        if (!LOW) $("lowc").style.display = "none";
        reset();
        sheetClean();
      }, 210);
    }
    if (go && axis === "y") {
      move("translateY(100%)", still() ? 0 : 180);
      setTimeout(
        () => {
          sheetBack();
          setTimeout(reset, 220);
        },
        still() ? 0 : 180
      );
      return;
    }
    const dir = d < 0 ? 1 : -1,
      k = go && axis === "x" ? neighbour(dir) : null;
    if (k == null) {
      move("", 200);
      return void setTimeout(reset, 210);
    }
    move(`translateX(${-dir * 45}%)`, still() ? 0 : 130);
    sh.style.opacity = "0";
    setTimeout(
      () => {
        trvOpen(curId, k);
        move(`translateX(${dir * 30}%)`);
        void sh.offsetWidth;
        move("", still() ? 0 : 200);
        sh.style.opacity = "";
        setTimeout(reset, 210);
      },
      still() ? 0 : 130
    );
  };
  sh.addEventListener("touchend", end);
  sh.addEventListener("touchcancel", end);
}
sheetSwipe();

/* długa nazwa: zmniejsza czcionkę, aż nie wchodzi pod przyciski i nie wystaje */
function fitTitle() {
  const h = document.querySelector("#sheet .hero h2");
  if (!h) return;
  h.style.fontSize = "";
  const b = document.querySelector("#sheet .hbtns"),
    g = document.createRange();
  g.selectNodeContents(h);
  let size = parseFloat(getComputedStyle(h).fontSize);
  const bad = () => {
    const br = b && b.getBoundingClientRect(),
      max = h.getBoundingClientRect().right + 1;
    return [...g.getClientRects()].some(x => x.right > max || (br && x.right > br.left - 6 && x.left < br.right && x.bottom > br.top && x.top < br.bottom));
  };
  for (const t of [30, 22, 17]) if (t < size && bad()) h.style.fontSize = (size = t) + "px"; // tylko rozmiary ze skali
}
new MutationObserver(() => requestAnimationFrame(fitTitle)).observe(document.getElementById("sheet"), { childList: true });
