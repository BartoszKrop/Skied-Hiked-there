/* === karta osoby (@nick): profil, mapa, staty, liczniki Obserwujący/Obserwowani i obserwowanie, bez przeładowania strony; wspólne wejście ze wszystkich kliknięć w nick (`openPerson`). Pełna interaktywna mapa to nadal `openProfile` (przeładowanie z #u/nick) === */
const PC = { open: false, pop: 0, u: "", d: undefined, cnt: undefined, mode: "w", lst: null, stack: [], exp: {}, opn: 0 };
const pLow = x => String(x || "").toLowerCase(),
  pMe = () => pLow(store && store.prof && store.prof.username);
const pT = s => esc(tr(s));
const pStars = n => "★".repeat(n) + "☆".repeat(5 - n);
const pHas = (d, m) => !!d && Object.values((m === "w" ? d.visits : d.hvisits) || {}).some(e => e && e.s === "v");

/* statystyki cudzych wizyt (bez globalnych `visits`/`R`, żeby nie ruszać stanu własnej mapy) */
function pcCalc(d, W) {
  const V = (W ? d.visits : d.hvisits) || {},
    byId = W ? byIdW : byIdS,
    places = [],
    cs = {},
    T = [],
    O = [];
  let plans = 0,
    stays = 0,
    days = 0,
    km = 0,
    vm = 0,
    hikes = 0;
  for (const id in V) {
    const e = V[id],
      r = byId[id];
    if (!e || !r) continue;
    if (e.s === "p") {
      plans++;
      continue;
    }
    if (e.s !== "v") continue;
    const st = e.stays || [],
      dn = W ? 0 : doneIx(r, e).length;
    let last = 0,
      dd = 0;
    st.forEach(x => {
      stays++;
      days += +x.d || 0;
      dd += +x.d || 0;
      km += +x.km || 0;
      vm = Math.max(vm, +x.vm || 0);
      last = Math.max(last, (+x.y || 0) * 100 + (+x.m || 0));
    });
    hikes += dn;
    r.c.split(",").forEach(c => {
      cs[c] = (cs[c] || 0) + 1;
    });
    const tl = []; // latem: konkretne odhaczone szlaki huba (z oceną i notatką), huby same nie mają ocen
    if (!W)
      doneIx(r, e).forEach(i => {
        const h = r.hikes[+i];
        const t = { id: r.id, i: +i, nm: h.n, hub: r.n, r: +(e.hr || {})[i] || 0, n: String((e.hn || {})[i] || "").trim() };
        tl.push(t);
        T.push(t);
        if (t.n) O.push({ t: t.nm, sub: r.n, r: t.r, n: t.n });
      });
    tl.sort((a, b) => b.r - a.r || a.nm.localeCompare(b.nm, "pl"));
    if (W && e.n && String(e.n).trim()) O.push({ t: r.n, sub: "", r: +e.r || 0, n: String(e.n).trim() });
    places.push({ r, e, last, cnt: W ? dd || st.length : dn, dd, stn: st.length, tl });
  }
  const ks = Object.keys(cs).sort((a, b) => cs[b] - cs[a] || a.localeCompare(b));
  return {
    places,
    plans,
    stays,
    days,
    km,
    vm,
    hikes,
    cs,
    ks,
    tlN: T.length,
    recent: places
      .slice()
      .sort((a, b) => b.last - a.last)
      .filter(x => x.last)
      .slice(0, 6),
    topT: T.filter(t => t.r > 0)
      .sort((a, b) => b.r - a.r || b.n.length - a.n.length)
      .slice(0, 8),
    ops: O.sort((a, b) => b.r - a.r || b.n.length - a.n.length),
    top: places
      .filter(x => x.e.r > 0)
      .sort((a, b) => b.e.r - a.e.r || b.cnt - a.cnt)
      .slice(0, 5),
    most: places
      .filter(x => x.cnt > 0)
      .sort((a, b) => b.cnt - a.cnt)
      .slice(0, 5)
  };
}
const pcWhen = x => {
  const y = Math.floor(x.last / 100),
    m = x.last % 100;
  return y ? (m ? String(m).padStart(2, "0") + "." : "") + y : "";
};
const pcNm = r =>
  esc(
    String(r.n)
      .split(/\s[-–]\s|\s?\(/)[0]
      .trim()
  );

function pcBox() {
  let o = $("pcbg");
  if (o) return o;
  o = document.createElement("div");
  o.id = "pcbg";
  o.innerHTML = '<div id="pc" role="dialog" aria-modal="true"></div>';
  document.body.append(o);
  o.addEventListener("click", e => {
    if (e.target === o) closePerson();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && PC.open) closePerson();
  });
  return o;
}
function closePerson() {
  if (!PC.open) return;
  PC.open = false;
  const o = $("pcbg");
  if (o) o.classList.remove("on");
  lwSync();
}
function openPerson(u, push) {
  u = pLow(u).replace(/^@/, "");
  if (!u) return;
  if (!(store && store.sb)) {
    openProfile(u);
    return;
  }
  if (PC.open && push) PC.stack.push({ u: PC.u, mode: PC.mode });
  else if (!PC.open) PC.stack = [];
  PC.u = u;
  PC.mode = MODE;
  PC.lst = null;
  PC.d = undefined;
  PC.cnt = undefined;
  PC.exp = {};
  PC.opn = 0;
  const o = pcBox();
  if (!PC.open) {
    PC.open = true;
    lwSync();
  }
  o.classList.add("on");
  try {
    hideNickPop();
  } catch (e) {}
  pcRender();
  pcLoad(u);
}
async function pcLoad(u) {
  const had = PC.d !== undefined,
    mine = u === pMe() && !RO;
  const jd = mine
    ? Promise.resolve({ visits: wVisits, hvisits: sVisits })
    : store.sb
        .rpc("get_friend_profile", { uname: u })
        .then(r => (r.error || !r.data ? null : { visits: migrate(cloneJ(r.data.visits)), hvisits: migrate(cloneJ(r.data.hvisits)) }))
        .catch(() => null);
  const jc = mine
    ? Promise.resolve({ followers: SOC.followers.length, following: SOC.friends.length, is_public: !store.prof || store.prof.is_public !== false })
    : store.sb
        .rpc("get_follow_counts", { uname: u })
        .then(r => (r.error ? false : r.data))
        .catch(() => false);
  const [d, c] = await Promise.all([jd, jc]);
  if (PC.u !== u) return;
  PC.d = d;
  PC.cnt = c;
  if (d && !pHas(d, PC.mode) && pHas(d, PC.mode === "w" ? "s" : "w")) PC.mode = PC.mode === "w" ? "s" : "w"; // brak miejsc w bieżącym trybie, a w drugim są: pokaż drugi
  pcRender(had);
}
async function pcFollow() {
  const u = PC.u;
  if (!(store.authed && store.sb)) {
    closePerson();
    openLogin();
    return;
  }
  const isF = (SOC.friends || []).map(pLow).includes(u),
    pend = (SOC.outReq || []).some(r => pLow(r.to_name) === u);
  if (
    isF &&
    !(await dlgBox(tr("Przestać obserwować") + " @" + u + "?", [
      { t: tr("Anuluj"), v: false },
      { t: tr("Przestań obserwować"), v: true, pri: true }
    ]))
  )
    return;
  const b = $("pcfol");
  if (b) b.disabled = true;
  if (isF || pend) await socAct("remove_friend", { uname: u });
  else await sendFriendReq(u);
  await socLoad();
  try {
    loadFriendsData();
  } catch (e) {}
  try {
    if (curId) renderSheet();
    renderList();
  } catch (e) {}
  if (PC.u === u) pcLoad(u);
}
async function pcOpenList(kind) {
  const u = PC.u;
  PC.lst = { kind, rows: undefined };
  pcRender();
  let rows = null;
  if (u === pMe() && !RO) rows = (kind === "followers" ? SOC.followers : SOC.friends).map(pLow);
  else {
    try {
      const r = await store.sb.rpc("get_follow_list", { uname: u, kind });
      if (r.error) throw r.error;
      rows = r.data;
    } catch (e) {
      rows = false;
    }
  }
  if (PC.u !== u || !PC.lst || PC.lst.kind !== kind) return;
  PC.lst.rows = rows;
  pcRender();
  if (rows) pcMiniLoad(rows, () => PC.u === u && PC.lst && PC.lst.kind === kind && pcRender(true));
}

function pcTiles(S, W) {
  const t = (n, l) => `<div><b>${n}</b><span>${pT(l)}</span></div>`;
  return `<div class="pcst">${t(S.places.length, W ? plur(S.places.length, "ośrodek", "ośrodki", "ośrodków") : plur(S.places.length, "miejsce", "miejsca", "miejsc"))}${t(S.ks.length, plur(S.ks.length, "kraj", "kraje", "krajów"))}${W ? (S.days > 0 ? t(S.days, plur(S.days, "dzień na nartach", "dni na nartach", "dni na nartach")) : t(S.stays, plur(S.stays, "wizyta", "wizyty", "wizyt"))) + (S.km > 0 ? t(Math.round(S.km), "km przejechane") : "") + (S.vm > 0 ? t(Math.round(S.vm), "km/h max") : "") : t(S.hikes, plur(S.hikes, "cel", "cele", "celów"))}${S.plans ? t(S.plans, "w planach") : ""}</div>`;
}
const pcRow = (r, sub, e) =>
  `<div class="pcl"><span class="pcf">${flag(r.c.split(",")[0])}</span><div class="nbd"><div class="fnm">${pcNm(r)}</div>${sub ? `<div class="tm">${sub}</div>` : ""}</div>${e && e.r ? `<span class="pcs">${pStars(e.r)}</span>` : ""}</div>`;
const pcPl = n => (LANG === "pl" ? plur(n, "cel", "cele", "celów") : tr("celów"));
const pcTrail = t =>
  `<div class="pct2"><span class="nbd">${esc(t.nm)}${t.n ? ` <span class="tm">· ${esc(tr("z opinią"))}</span>` : ""}</span>${t.r ? `<span class="pcs">${pStars(t.r)}</span>` : `<span class="tm">${esc(tr("bez oceny"))}</span>`}</div>`;
/* wiersz huba (lato): „w N szlakach”, klik rozwija listę szlaków z ocenami; oceny samego huba celowo nie ma */
const pcHub = x => {
  const op = !!PC.exp[x.r.id],
    n = x.tl.length;
  return `<div class="pcxh"><div class="pcl${n ? " pcxt" : ""}" data-x="${esc(x.r.id)}"><span class="pcf">${flag(x.r.c.split(",")[0])}</span><div class="nbd"><div class="fnm">${pcNm(x.r)}</div><div class="tm">${n ? n + " " + pcPl(n) : esc(tr("bez odhaczonych szlaków"))}${pcWhen(x) ? " · " + pcWhen(x) : ""}</div></div>${n ? `<span class="pcg">${op ? "▾" : "▸"}</span>` : ""}</div>${op ? x.tl.map(pcTrail).join("") : ""}</div>`;
};
const pcOpns = S => {
  if (!S.ops.length) return "";
  const o = PC.opn,
    L = o === 2 ? S.ops : S.ops.slice(0, 5);
  return (
    `<div class="sech pcoh" id="pcoh">${pT("Opinie")} · ${S.ops.length} <span class="pcg">${o ? "▾" : "▸"}</span></div>` +
    (o
      ? L.map(
          x =>
            `<div class="pco"><div class="pcot"><b>${esc(
              String(x.t)
                .split(/\s[-–]\s|\s?\(/)[0]
                .trim()
            )}</b>${x.r ? `<span class="pcs">${pStars(x.r)}</span>` : ""}</div>${x.sub ? `<div class="tm">${esc(x.sub)}</div>` : ""}<div class="pcon">${esc(x.n)}${tlBtn(x.n)}</div></div>`
        ).join("") +
        (S.ops.length > 5
          ? `<button class="btn" id="pcopall" style="width:100%;margin-bottom:6px">${pT(o === 2 ? "Pokaż mniej" : "Pokaż wszystkie")}${o === 2 ? "" : " (" + S.ops.length + ")"}</button>`
          : "")
      : "")
  );
};
/* „Najwyżej ocenia”: co ta osoba poleca, z jej słowami; obok „Planuję” do dodania jednym dotknięciem albo „też byłeś” */
function pcTop(S, W) {
  const me = PC.u === pMe(),
    A = W
      ? S.top.map(x => ({ id: x.r.id, i: "", nm: x.r.n, sub: "", r: x.e.r, n: String(x.e.n || "").trim() }))
      : S.topT.map(t => ({ id: t.id, i: t.i, nm: t.nm, sub: t.hub, r: t.r, n: t.n })),
    all = PC.exp.top;
  if (!A.length) return "";
  return `<div class="sech">${pT("Najwyżej ocenia")}</div>${A.slice(0, all ? 8 : 3)
    .map(x => {
      const v = (W ? wVisits : sVisits)[x.id],
        st = !v ? "" : x.i === "" ? v.s : v.done && v.done[x.i] ? "v" : v.hp && v.hp[x.i] ? "p" : "";
      return `<div class="pcq"><div class="nbd"><div class="fnm">${esc(x.nm)}</div><div class="tm">${x.n ? "„" + esc(x.n) + "”" : [`<span class="pcs">${pStars(x.r)}</span>`, esc(x.sub)].filter(Boolean).join(" ")}</div></div>${
        me || RO
          ? ""
          : st === "v"
            ? `<span class="pcok">${pT("też byłeś")}</span>`
            : `<button type="button" class="btn sm pcpl${st === "p" ? " on" : ""}" data-id="${esc(x.id)}" data-i="${x.i}" aria-pressed="${st === "p"}">${IC.plan}${pT("Planuję")}</button>`
      }</div>`;
    })
    .join("")}${A.length > 3 ? `<button type="button" class="pclb pcxt" data-x="top">${pT(all ? "Pokaż mniej" : "Pokaż więcej")}</button>` : ""}`;
}
function pcPlan(id, i) {
  const W = PC.mode === "w",
    V = W ? wVisits : sVisits;
  if (i === "") {
    if (V[id] && V[id].s === "p") delete V[id];
    else V[id] = newEntry("p");
  } else {
    const v = (V[id] = V[id] || newEntry("p"));
    v.hp = v.hp || {};
    if (v.hp[i]) {
      delete v.hp[i];
      if (v.s === "p" && !Object.keys(v.hp).length) delete V[id];
    } else v.hp[i] = 1;
  }
  scheduleSave();
  renderAll();
  pcRender(1);
}
function pcBody() {
  const d = PC.d,
    W = PC.mode === "w",
    S = pcCalc(d, W);
  if (!S.places.length && !S.plans)
    return `<div class="fempty">${IC.eye || ""}<div>${pT(W ? "Brak zaznaczonych ośrodków." : "Brak zaznaczonych miejsc.")}</div></div>`;
  const MP = W ? S.places : S.places.filter(x => x.tl.length), // latem na mapie tylko huby, w których odhaczono szlaki
    sec = (t, h) => (h ? `<div class="sech">${pT(t)}</div>${h}` : "");
  const map = MP.length
    ? `<div class="pcmapw"><canvas id="pcmap" width="720" height="520"></canvas><button class="pcfull" id="pcfull">${pT("Cała mapa")} ${IC.ne}</button></div>`
    : "";
  const lst = W
    ? sec(
        "Ośrodki",
        S.places
          .slice()
          .sort((a, b) => (+b.e.r || 0) - (+a.e.r || 0) || b.last - a.last)
          .map(x => pcRow(x.r, pcWhen(x), x.e))
          .join("")
      )
    : sec(
        "Miejsca",
        S.places
          .slice()
          .sort((a, b) => b.tl.length - a.tl.length || b.last - a.last)
          .map(pcHub)
          .join("")
      );
  return map + pcTop(S, W) + pcTiles(S, W) + lst + pcOpns(S);
}
function pcList() {
  const L = PC.lst,
    ttl = L.kind === "followers" ? "Obserwujący" : "Obserwowani",
    me = pMe(),
    fol = (SOC.friends || []).map(pLow);
  let h = `<button class="pclb" id="pclb">‹ ${pT("Wróć do karty")}</button><div class="sech" style="margin-top:6px">${pT(ttl)}</div>`;
  if (L.rows === undefined) h += `<div class="small">${pT("Wczytuję…")}</div>`;
  else if (L.rows === false) h += `<div class="small">${pT("Lista niedostępna (wymaga social9.sql w Supabase).")}</div>`;
  else if (L.rows === null) h += `<div class="fempty">${IC.lock || ""}<div>${pT("Lista jest ukryta: konto prywatne.")}</div></div>`;
  else if (!L.rows.length)
    h += `<div class="fempty">${IC.users || ""}<div>${pT(L.kind === "followers" ? "Nikt jeszcze nie obserwuje tej osoby." : "Ta osoba nikogo jeszcze nie obserwuje.")}</div></div>`;
  else
    h += L.rows
      .map(
        n =>
          `<div class="pcr" data-u="${esc(n)}">${fAv(n)}<div class="nbd"><div class="fnm">@${esc(n)}</div>${pcCounts(n) ? `<div class="tm">${esc(pcCounts(n))}</div>` : ""}</div>${n === me ? `<span class="tm">${pT("To Ty")}</span>` : fol.includes(n) ? `<span class="tm">${pT("obserwujesz")} ✓</span>` : ""}<span class="pcg">›</span></div>`
      )
      .join("");
  return h;
}
function pcRender(keep) {
  /* keep: zachowaj przewinięcie listy (rozwijanie, „pokaż wszystkie”, odświeżenie po obserwowaniu) */
  const o = pcBox(),
    el = $("pc"),
    oldB = keep ? el.querySelector(".pcb") : null,
    st0 = oldB ? oldB.scrollTop : 0,
    u = PC.u,
    me = pMe(),
    mine = u === me && !RO && !!me,
    d = PC.d,
    c = PC.cnt,
    L = PC.lst;
  const isF = (SOC.friends || []).map(pLow).includes(u),
    pend = (SOC.outReq || []).some(r => pLow(r.to_name) === u),
    fm = (SOC.followers || []).map(pLow).includes(u) || !!(c && c.follows_me);
  const priv = c && c.is_public === false,
    nf = c ? c.followers : null,
    ng = c ? c.following : null;
  const act = mine
    ? `<button class="btn sm" id="pcshare" title="${esc(tr("Wyślij link do mojej mapy"))}" aria-label="${esc(tr("Wyślij link do mojej mapy"))}">${IC.share || ""} ${pT("Link")}</button>`
    : !store.authed
      ? `<button class="btn sm pri" id="pcfol">${pT("Obserwuj")}</button>`
      : isF
        ? `<button class="btn sm" id="pcfol">${pT("Obserwujesz")} ✓</button>`
        : pend
          ? `<button class="btn sm" id="pcfol">${pT("Wysłano prośbę · anuluj")}</button>`
          : `<button class="btn sm pri" id="pcfol">${pT(priv ? "Poproś o obserwowanie" : "Obserwuj")}</button>`;
  let body;
  if (L) body = pcList();
  else if (d === undefined) body = `<div class="small" style="padding:18px 2px">${pT("Wczytuję…")}</div>`;
  else if (d === null)
    body =
      c === null
        ? `<div class="fempty">${IC.user || ""}<div>${pT("Nie znaleziono użytkownika.")}</div></div>`
        : `<div class="fempty">${IC.lock || ""}<div>${pT(pend ? "Prośba wysłana. Mapę i statystyki zobaczysz po akceptacji." : "Konto prywatne. Mapę i statystyki zobaczysz po zaakceptowaniu Twojej prośby o obserwowanie.")}</div></div>`;
  else body = pcBody();
  const Wm = PC.mode === "w",
    seg =
      d && !L
        ? `<div class="pcmw"><div class="seg pcm"><button data-m="w" class="${Wm ? "on" : ""}">${pT("Zima")}</button><button data-m="s" class="${Wm ? "" : "on"}">${pT("Lato")}</button></div></div>`
        : ""; // Zima/Lato zawsze widoczne, poza przewijaną treścią
  const cn = (k, n, l) => `<button class="pcn" data-l="${k}"><b>${n == null ? "–" : n}</b><span>${pT(l)}</span></button>`;
  el.innerHTML = `<div class="pch"><button class="pcx" id="pcx" aria-label="${esc(tr(PC.stack.length ? "Wróć" : "Zamknij"))}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>${fAv(u).replace('class="nic na fav"', 'class="nic na fav pcav"')}<div class="nbd"><div class="fnm" style="font-size:var(--t17)">@${esc(u)}${priv ? " " + (IC.lock || "") : ""}</div><div class="tm">${mine ? pT("To Ty") : fm ? pT("obserwuje Cię") : priv ? pT("konto prywatne") : ""}</div></div>${act}</div>
    ${c || mine ? `<div class="pcnt">${cn("followers", nf, "Obserwujący")}${cn("following", ng, "Obserwowani")}</div>` : ""}
    ${seg}<div class="pcb">${body}</div>`;
  if (st0) {
    const nb = el.querySelector(".pcb");
    if (nb) nb.scrollTop = st0;
  }
  const q = s => el.querySelector(s),
    qa = s => el.querySelectorAll(s);
  q("#pcx").onclick = () => {
    if (PC.stack.length) {
      const s = PC.stack.pop();
      PC.u = s.u;
      PC.mode = s.mode;
      PC.lst = null;
      PC.d = undefined;
      PC.cnt = undefined;
      PC.exp = {};
      PC.opn = 0;
      pcRender();
      pcLoad(s.u);
    } else closePerson();
  };
  const f = q("#pcfol");
  if (f) f.onclick = pcFollow;
  const sh = q("#pcshare");
  if (sh) sh.onclick = () => shareLink("Moja mapa", "Zobacz moją mapę:", location.origin + location.pathname + "#u/" + store.prof.username + "/" + MODE);
  qa(".pcn").forEach(b => (b.onclick = () => pcOpenList(b.dataset.l)));
  const lb = q("#pclb");
  if (lb)
    lb.onclick = () => {
      PC.lst = null;
      pcRender();
    };
  qa(".pcr").forEach(b => (b.onclick = () => openPerson(b.dataset.u, true)));
  qa(".pcm button").forEach(
    b =>
      (b.onclick = () => {
        PC.mode = b.dataset.m;
        pcRender();
      })
  );
  qa(".pcxt").forEach(
    b =>
      (b.onclick = () => {
        PC.exp[b.dataset.x] = !PC.exp[b.dataset.x];
        pcRender(1);
      })
  );
  qa(".pcpl").forEach(b => (b.onclick = () => pcPlan(b.dataset.id, b.dataset.i === "" ? "" : +b.dataset.i)));
  const oh = q("#pcoh");
  if (oh)
    oh.onclick = () => {
      PC.opn = PC.opn ? 0 : 1;
      pcRender(1);
    };
  const oa = q("#pcopall");
  if (oa)
    oa.onclick = () => {
      PC.opn = PC.opn === 2 ? 1 : 2;
      pcRender(1);
    };
  const fl = q("#pcfull");
  if (fl) fl.onclick = () => openProfile(PC.u);
  const cv = q("#pcmap");
  if (cv && d) {
    const W2 = PC.mode === "w",
      S2 = pcCalc(d, W2),
      pts = (W2 ? S2.places : S2.places.filter(x => x.tl.length)).map(x => x.r),
      draw = () => {
        const cx = $("pcmap");
        if (!cx) return;
        const g = cx.getContext("2d");
        /* podkład jak na głównej mapie: kolory z motywu */
        const lt = document.body.classList.contains("light");
        g.clearRect(0, 0, 720, 520);
        g.fillStyle = W2 ? (lt ? "#e7eff9" : "#0d2236") : lt ? "#f3e8d3" : "#231b12";
        g.fillRect(0, 0, 720, 520);
        drawMapPanel(g, pts, 0, 0, 720, 520, 7, {
          land: PCL,
          pad: 3.5,
          pal: lt
            ? W2
              ? { land: "#d3deec", line: "#fff", hit: "#c2d2e6", hitl: "#fff", glow: "rgba(35,185,140,.28)", dot: "#23b98c" }
              : { land: "#e6d9bd", line: "#fffaf0", hit: "#d9c9a4", hitl: "#fffaf0", glow: "rgba(35,185,140,.28)", dot: "#23b98c" }
            : null
        });
      };
    cv.onclick = () => openProfile(PC.u);
    draw();
    pcLandLoad().then(draw);
    loadGeo()
      .then(draw)
      .catch(() => {});
  }
}

/* kontury krajów z własnego pliku (src/countries.json, ta sama domena): mapa w karcie ma ląd nawet bez CDN i offline */
let PCL = null,
  PCLP = null;
function pcLandLoad() {
  if (PCL || !window.CTRY_URL) return Promise.resolve(PCL);
  if (!PCLP)
    PCLP = fetch(window.CTRY_URL)
      .then(r => r.json())
      .then(j => {
        const L = [];
        Object.keys(j).forEach((c, f) =>
          j[c].forEach(pg => {
            const rg = pg[0];
            if (rg && rg.length > 2) {
              rg.f = f;
              L.push(rg);
            }
          })
        );
        PCL = L;
        return L;
      })
      .catch(() => {
        PCLP = null;
        return null;
      });
  return PCLP;
}

/* podsumowanie osoby w listach Obserwowani/Obserwujący: zawsze „X szlaków · Y ośrodków” (oba tryby).
   Dane z `FRD` (obserwowani), a dla reszty z `FOL` (pcMiniLoad); konta, których nie widać, bez liczb. */
const FOL = {};
const pcNo = (n, a, b, c) => n + " " + (LANG === "pl" ? plur(n, a, b, c) : tr(c));
function pcCounts(u) {
  const l = pLow(u),
    f = FRD[l] || FOL[l];
  if (!f) return "";
  return pcNo(pcCalc(f, false).hikes, "cel", "cele", "celów") + " · " + pcNo(pcCalc(f, true).places.length, "ośrodek", "ośrodki", "ośrodków");
}
async function pcMiniLoad(names, done) {
  const need = [...new Set((names || []).map(pLow))].filter(n => !FRD[n] && FOL[n] === undefined);
  if (!need.length || RO || !store.sb) return;
  need.forEach(n => (FOL[n] = null));
  const have = {};
  need.forEach(n => (have[n] = ""));
  const r = await Promise.resolve(store.sb.rpc("get_friend_profiles", { have })).catch(error => ({ error }));
  if (r.error || !r.data) {
    need.forEach(n => delete FOL[n]);
    return;
  }
  let got = false;
  need.forEach(n => {
    const d = r.data[n] && r.data[n].d;
    if (!d) return;
    FOL[n] = { visits: migrate(cloneJ(d.visits || {})), hvisits: migrate(cloneJ(d.hvisits || {})) };
    got = true;
  });
  if (got) done();
}
function pcMini(u, back) {
  const p = [];
  if (back && (SOC.followers || []).map(pLow).includes(pLow(u))) p.push(tr("obserwuje Cię"));
  const c = pcCounts(u);
  if (c) p.push(c);
  return esc(p.join(" · "));
}
