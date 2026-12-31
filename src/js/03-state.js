/* ---------- stan i zapis ---------- */
// wpis: {s:"v"|"p", stays:[{y,m}], pd:"RRRR[-MM]", pr:0..5, r:0..5, t:"S".."D"|"", n:"", done:{idxSzlaku:1}}
let wVisits = {},
  sVisits = {},
  visits = wVisits;
const LS = "skibeen.v1",
  LSH = "skibeen.h1",
  LSM = "skibeen.mode",
  LST = "skibeen.trips";
let TOURME = "",
  TOURDEMO = null,
  TOURSA = null;
let TRIPS = [],
  tripOpen = null,
  PACKS = [],
  packOpen = null;
try {
  PACKS = JSON.parse(localStorage.getItem("skibeen.packs") || "[]") || [];
} catch (e) {
  PACKS = [];
}
try {
  TRIPS = JSON.parse(localStorage.getItem(LST) || "[]") || [];
} catch (e) {
  TRIPS = [];
}
let TCOV = {};
let RUNS = {}; /* pokolorowane trasy zjazdowe: { ośrodek|numer|kolor: 1 } (14e-pistes.js) */
try {
  RUNS = JSON.parse(localStorage.getItem("skibeen.runs") || "{}") || {};
} catch (e) {}
let GOALS = {}; /* cele na sezon (09d-cele.js) */
let FAVR = {}; /* ulubione trasy zjazdowe: { ośrodek|numer|kolor: 1 } (14e-pistes.js) */
try {
  GOALS = JSON.parse(localStorage.getItem("skibeen.goals") || "{}") || {};
  FAVR = JSON.parse(localStorage.getItem("skibeen.favr") || "{}") || {};
} catch (e) {}
let ARCH = {}; /* odznaczone „Byłem”: ocena, data i notatka czekają na ponowne zaznaczenie (04-logic.js) */
try {
  ARCH = JSON.parse(localStorage.getItem("skibeen.arch") || "{}") || {};
} catch (e) {}
let ROUTES = {}; /* własne trasy: {idHuba: [{id,name,p}]} (11c-routes.js) */
try {
  ROUTES = JSON.parse(localStorage.getItem("skibeen.routes") || "{}") || {};
} catch (e) {}
try {
  TCOV = JSON.parse(localStorage.getItem("skibeen.tcov") || "{}") || {};
} catch (e) {
  TCOV = {};
} // okładki wyjazdów per konto: id → {c, e}
let store = { mode: "local", ref: null };
/* źródło pierwszego wejścia (utm_source / ?src= / domena odsyłająca), do statystyk admina; ten sam kod w start/ i miejsca/ */
try {
  if (!localStorage.getItem("skibeen.src")) {
    var q = new URLSearchParams(location.search),
      s = q.get("utm_source") || q.get("src") || "";
    if (!s && document.referrer) {
      var h = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (h !== location.hostname) s = h;
    }
    localStorage.setItem("skibeen.src", (s || "bezposrednio").toLowerCase().slice(0, 40));
  }
} catch (e) {}
const ROU = (location.hash.match(/^#u\/([A-Za-z0-9_-]{3,24})(?:\/[ws])?$/) || [])[1] || "";
const ROM = (location.hash.match(/^#u\/[A-Za-z0-9_-]{3,24}\/([ws])$/) || [])[1] || "";
let RO = ROU ? { username: ROU.toLowerCase() } : null;
if (RO) document.body.classList.add("ro");
const goStart = () => {
  try {
    sessionStorage.removeItem("skibeen.rofresh");
  } catch (e) {}
  location.href = location.pathname.replace(/[^/]*$/, "") + "start/";
};
try {
  if (RO && sessionStorage.getItem("skibeen.rofresh") === "1") {
    history.pushState({ ro: 1 }, "");
    window.addEventListener("popstate", () => {
      if (!store.authed && !history.state) goStart(); // wpis z „ro” albo „lw” = zamknięte tylko okno
    });
  }
} catch (e) {} // nowa osoba z linku: systemowe „wstecz" prowadzi na stronę startową
let writing = false,
  dirty = false,
  saveTimer = null;

// import z Apple Health (10h-health-import.js): wizyta może nieść km, vm (max km/h) i dl (dni: t, km, vm)
function stayKeep(x, o) {
  if (Array.isArray(x.dl) && x.dl.length) {
    o.dl = x.dl
      .filter(q => q && /^\d{4}-\d\d-\d\d$/.test(q.t))
      .map(q =>
        Object.assign(
          { t: q.t, km: +q.km || 0, vm: q.vm == null ? null : +q.vm },
          +q.b ? { b: +q.b } : null,
          q.w ? { w: q.w } : null,
          +q.n ? { n: +q.n } : null,
          +q.dr ? { dr: +q.dr } : null
        )
      );
    o.km = +x.km || 0;
    o.vm = x.vm == null ? null : +x.vm;
    if (x.pre) o.pre = x.pre; // wpis ręczny sprzed importu (do cofnięcia)
    if (x.tj) o.tj = 1; // wyjazd: wymuszone połączenie z poprzednim (też z innego ośrodka)
    if (x.tn) o.tn = 1; // wyjazd: wymuszony osobny wyjazd mimo dni z rzędu
  } else {
    if (+x.km > 0) o.km = Math.round(Math.min(99999, +x.km) * 10) / 10;
    if (+x.vm > 0) o.vm = Math.round(Math.min(250, +x.vm) * 10) / 10;
  }
  return o;
} /* km/vm wpisane ręcznie (bez dl) też są zachowywane */
function sortStays(a) {
  return a
    .map((x, i) => [x, i])
    .sort((p, q) => {
      const ky = z => +z[0].y || 9999,
        km = z => +z[0].m || 0;
      return ky(p) - ky(q) || km(p) - km(q) || p[1] - q[1];
    })
    .map(z => z[0]);
}
function migrate(o) {
  const out = {};
  Object.keys(o || {}).forEach(id => {
    if (!o[id]) return;
    const v = Object.assign({}, o[id]);
    v.s = v.s === "p" ? "p" : "v";
    let st = (Array.isArray(v.stays) ? v.stays : [])
      .map(x =>
        x.y !== undefined
          ? stayKeep(x, { y: String(x.y || ""), m: String(x.m || ""), d: Math.min(99, Math.max(0, Math.round(+x.d) || 0)) })
          : { y: (x.f || x.e || "").slice(0, 4), m: (x.f || "").slice(5, 7), d: 0 }
      )
      .filter(x => x);
    if (v.d !== undefined) {
      if (v.s === "p") v.pd = v.pd || v.d || "";
      else if (v.d && !st.length) st = [{ y: v.d.slice(0, 4), m: v.d.slice(5, 7) }];
      delete v.d;
    }
    v.stays = sortStays(st);
    v.pd = String(v.pd || "").slice(0, 7);
    v.pr = +v.pr || 0;
    v.r = v.r || 0;
    v.t = v.t || "";
    v.n = v.n || "";
    v.done = v.done && typeof v.done === "object" ? Object.assign({}, v.done) : {};
    v.hp = v.hp && typeof v.hp === "object" ? Object.assign({}, v.hp) : {};
    if (v.ht) v.ht = Object.assign({}, v.ht);
    if (v.nh) v.nh = Object.assign({}, v.nh);
    v.sz = v.sz && typeof v.sz === "object" ? Object.assign({}, v.sz) : {};
    out[id] = v;
  });
  return out;
}
function syncVisits() {
  visits = MODE === "w" ? wVisits : sVisits;
}
function loadLocal() {
  try {
    const t = localStorage.getItem(LS);
    if (t) wVisits = migrate(JSON.parse(t));
    const h = localStorage.getItem(LSH);
    if (h) sVisits = migrate(JSON.parse(h));
  } catch (e) {}
  syncVisits();
  showAll = autoAll(); // latem setMode() działa przed wczytaniem danych i widział puste konto
}
function saveLocal() {
  if (RO) return;
  if (typeof store !== "undefined" && store && store.mode === "sb") return;
  try {
    localStorage.setItem(LS, JSON.stringify(wVisits));
    localStorage.setItem(LSH, JSON.stringify(sVisits));
    localStorage.setItem(LST, JSON.stringify(TRIPS));
    localStorage.setItem("skibeen.packs", JSON.stringify(PACKS));
    localStorage.setItem("skibeen.tcov", JSON.stringify(TCOV));
    localStorage.setItem("skibeen.runs", JSON.stringify(RUNS));
    localStorage.setItem("skibeen.favr", JSON.stringify(FAVR));
    localStorage.setItem("skibeen.goals", JSON.stringify(GOALS));
    localStorage.setItem("skibeen.arch", JSON.stringify(ARCH));
    localStorage.setItem("skibeen.routes", JSON.stringify(ROUTES));
  } catch (e) {}
}
function wipeLocal(frd) {
  try {
    localStorage.removeItem(LS);
    localStorage.removeItem(LSH);
    localStorage.removeItem(LST);
    localStorage.removeItem("skibeen.packs");
    localStorage.removeItem("skibeen.tcov");
    localStorage.removeItem("skibeen.runs");
    localStorage.removeItem("skibeen.routes");
    localStorage.removeItem("skibeen.favr");
    localStorage.removeItem("skibeen.goals");
    localStorage.removeItem("skibeen.arch");
    localStorage.removeItem("skibeen.recent.w");
    localStorage.removeItem("skibeen.recent.s");
    if (!frd) localStorage.removeItem("sht-frd"); // frd = zostaw kopię danych obserwowanych (to samo konto)
  } catch (e) {}
}
let saveFails = 0;
const netErr = e => !navigator.onLine || /fetch|network|load failed|abort|timeout/i.test(String((e && e.message) || e));
function setSaveState(t) {
  /* pokazujemy tylko problemy i tryb podglądu; zwykłe "zapisano" nie jest potrzebne */
  if (/^odświeżono/.test(t)) {
    try {
      toast("Odświeżono ✓");
    } catch (e) {}
    t = "";
  } else if (/^(zapis: ta przeglądarka|zapisuję|zapisano|odświeżam)/.test(t)) t = "";
  $("saveState").textContent = t;
  const r = $("saveState").parentElement;
  if (r) r.style.display = t ? "" : "none";
  pendSoon();
}
function scheduleSave() {
  if (RO) return;
  try {
    mineDone[MODE] = true;
  } catch (e) {} /* własna akcja: domyślne „moje" (mineDefault) nie może się potem włączyć samo i ukryć reszty */
  saveLocal();
  dirty = true;
  acctKeep();
  if (store.mode !== "db" && store.mode !== "sb") {
    setSaveState("zapis: ta przeglądarka");
    return;
  }
  setSaveState("zapisuję…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 700);
}
async function flush() {
  if (RO) return;
  if (writing) {
    saveTimer = setTimeout(flush, 400);
    return;
  }
  if (!dirty || !(store.ref || store.mode === "sb")) return;
  if (store.mode === "sb" && !SY.att) return acctLater(); // jeszcze bez połączenia z kontem: zmiany czekają w kopii
  writing = true;
  dirty = false;
  if (store.mode === "sb") {
    try {
      await acctPush();
      saveFails = 0;
      SY.fail = false;
      setSaveState("zapisano ✓ · konto");
    } catch (e) {
      dirty = true;
      SY.fail = true;
      /* zerwane połączenie (słaby zasięg, apka w tle) to nie błąd: zmiany czekają w kopii; komunikat dopiero, gdy serwer odrzuca 3 razy z rzędu */
      setSaveState(!netErr(e) && ++saveFails >= 3 ? "błąd zapisu, spróbuję ponownie" : "");
      writing = false;
      acctKeep();
      clearTimeout(saveTimer);
      saveTimer = setTimeout(flush, 8000);
      return;
    }
  } else {
    try {
      await store.ref.set({ visits: wVisits, hvisits: sVisits });
      setSaveState("zapisano ✓");
    } catch (e) {
      setSaveState("zapis: ta przeglądarka");
    }
  }
  writing = false;
  acctKeep();
  if (dirty && store.mode !== "sb") flush();
  else if (dirty) saveTimer = setTimeout(flush, 700); /* zmiany z czasu wysyłki; po błędzie i tak czeka ponowienie */
}
const SBC = window.__SB__ || null;
const cloneJ = o => JSON.parse(JSON.stringify(o || {}));
async function attachUser(user) {
  if (SY.busy) return;
  SY.busy = true;
  try {
    await attachUser1(user);
  } finally {
    SY.busy = false;
    acctLater();
  }
}
async function attachUser1(user) {
  const sb = store.sb,
    copy = SY.uid === user.id ? null : acctRead();
  if (!RO && copy && copy.uid === user.id) {
    /* kopia z niewysłanymi zmianami sprzed wylogowania (sesja wygasła) */
    if (copy.base) {
      acctSet(acctNorm(copy.d));
      SY.base = copy.base;
      dirty = true;
      SY.uid = user.id;
    }
  } else if (SY.uid && SY.uid !== user.id) {
    acctSet(acctNorm(null));
    SHT = [];
    dirty = false;
    SY.uid = null;
  }
  const known = SY.uid === user.id;
  store.uid = user.id;
  store.authed = true;
  store.email = user.email || "";
  const um = user.user_metadata || {};
  store.name = um.nick || um.full_name || um.name || "";
  if (!known) setSaveState("synchronizuję…");
  try {
    const r = await sb.from("profiles").select("data,updated_at,username,is_public,show_notes").eq("user_id", user.id).maybeSingle();
    if (r.error) throw r.error;
    const rd = (r.data && r.data.data) || {},
      rv = migrate(cloneJ(rd.visits)),
      rh = migrate(cloneJ(rd.hvisits));
    if (!known) store.friends = Array.isArray(rd.friends) ? rd.friends : [];
    store.prof = {
      username: (r.data && r.data.username) || "",
      is_public: !(r.data && r.data.is_public === false),
      show_notes: !(r.data && r.data.show_notes === false)
    };
    try {
      const src = localStorage.getItem("skibeen.src");
      if (src && localStorage.getItem("skibeen.srcok") !== user.id && Date.now() - Date.parse(user.created_at || 0) < 3 * 864e5)
        /* tylko nowe konta: stare zostają „nieznane” */
        sb.from("signup_src")
          .insert({ user_id: user.id, src })
          .then(x => {
            if (!x.error || x.error.code === "23505") localStorage.setItem("skibeen.srcok", user.id);
          });
    } catch (e) {}
    store.admin = false;
    try {
      sb.from("admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle()
        .then(x => {
          store.admin = !!(x && x.data);
          updateFab();
        })
        .catch(() => {});
    } catch (e) {}
    if (RO) {
      store.mode = "local";
      setSaveState("");
      updateAcct();
      renderRoBar();
      roRel();
      renderStats();
      return;
    }
    const empty = !Object.keys(rv).length && !Object.keys(rh).length; // pierwsze logowanie: dane gościa przechodzą na konto; potem konto jest jedynym źródłem
    if (known) {
      /* dane z kopii: bez zmian na urządzeniu bierzemy stan z bazy, ze zmianami scalamy */
      const t = acctNorm(rd);
      acctSet(dirty && r.data ? acctNorm(merge3(SY.base || acctNorm(null), JSON.parse(JSON.stringify(acctData())), t)) : r.data ? t : acctNorm(acctData()));
    } else if (!empty) {
      wVisits = rv;
      sVisits = rh;
    }
    if (!known) {
      if (Array.isArray(rd.trips) && (rd.trips.length || !TRIPS.length)) TRIPS = rd.trips;
      if (Array.isArray(rd.packs) && (rd.packs.length || !PACKS.length)) PACKS = rd.packs;
      if (rd.tcov && typeof rd.tcov === "object") TCOV = Object.assign({}, TCOV, rd.tcov);
      if (rd.routes) ROUTES = Object.assign({}, ROUTES, rd.routes);
      if (rd.runs) RUNS = Object.assign({}, RUNS, rd.runs);
      if (rd.favr) FAVR = Object.assign({}, FAVR, rd.favr);
      if (rd.goals) GOALS = Object.assign({}, GOALS, rd.goals);
      if (rd.arch) ARCH = Object.assign({}, ARCH, rd.arch);
    }
    syncVisits();
    store.mode = "sb";
    SY.uid = user.id;
    SY.att = true;
    SY.base = acctNorm(rd);
    authPending = false;
    if (!known) showAll = autoAll();
    wipeLocal(true);
    store.rev = r.data ? r.data.updated_at : "";
    /* zapis tylko, gdy po scaleniu dane różnią się od tych na koncie (inaczej każdy start przepisywał profil) */
    dirty = !r.data || canon(acctData()) !== canon(rd);
    if (dirty) await flush();
    else {
      acctKeep();
      setSaveState("zapisano ✓ · konto");
    }
    {
      const nk = String(um.nick || "").toLowerCase();
      if (nk && !store.prof.username) {
        try {
          const sr = await sb.from("profiles").update({ username: nk }).eq("user_id", user.id);
          if (!sr.error) store.prof.username = nk;
          else toast(sr.error.code === "23505" ? "Nick @" + nk + " jest już zajęty, ustaw inny w koncie" : "Nie udało się ustawić nicku");
        } catch (e) {}
      }
    }
    renderAll();
    updateAcct();
    attachDone();
    markApply();
    loadFriendsData();
    loadShared(true).then(() => tryJoin());
    skdSync().then(() => trkSoon(2000));
    loadExtra()
      .then(() => loadMine())
      .then(hiRedirects);
    if (["wyjazdy", "wyjscia"].includes(show._t)) loadOutings(); // start na Planach: lista wyjść dopiero po zalogowaniu
    socStart();
    socRealtime();
    oauthNick(user);
  } catch (e) {
    if (known && !RO) return setSaveState(""); /* brak sieci: działamy na kopii, acctLater spróbuje znowu */
    authReady();
    store.mode = "local";
    setSaveState("zalogowano, ale sync nie działa: " + String((e && (e.message || e.code)) || e).slice(0, 90));
    renderAll();
    updateAcct();
    attachDone();
  }
}
/* logowanie w tle po starcie nie może wyrzucać z otwartych ustawień: zostają, a formularz logowania zamienia się w konto; inne okna i dolne menu bez zmian */
function attachDone() {
  if (SOC.ov === "login") return closeAccount();
  if (SETBK) return;
  if (SOC.ov !== "account") return closeAccount();
  if (document.querySelector("#acctov #lgopen")) openAccount();
}
async function refreshSb() {
  if (store.mode !== "sb") return;
  if (!SY.att) await acctRetry();
  if (!SY.att) return setSaveState("nie udało się odświeżyć: brak połączenia");
  const b = $("rfsh");
  if (b) b.disabled = true;
  setSaveState("odświeżam…");
  try {
    if (dirty || writing) {
      clearTimeout(saveTimer);
      dirty = true;
      let n = 0;
      while (writing && n++ < 20) await new Promise(r => setTimeout(r, 200));
      await flush();
      if (dirty) throw new Error("zmiany czekają na wysłanie");
    }
    const r = await store.sb.from("profiles").select("data,updated_at").eq("user_id", store.uid).maybeSingle();
    if (r.error) throw r.error;
    if (r.data) {
      const rd = r.data.data || {};
      store.friends = Array.isArray(rd.friends) ? rd.friends : store.friends || [];
      wVisits = migrate(cloneJ(rd.visits));
      sVisits = migrate(cloneJ(rd.hvisits));
      if (Array.isArray(rd.trips)) TRIPS = rd.trips;
      if (Array.isArray(rd.packs)) PACKS = rd.packs;
      if (rd.tcov && typeof rd.tcov === "object") TCOV = rd.tcov;
      if (rd.routes) ROUTES = rd.routes;
      if (rd.runs) RUNS = rd.runs;
      if (rd.favr) FAVR = rd.favr;
      if (rd.goals) GOALS = rd.goals;
      if (rd.arch) ARCH = rd.arch;
      syncVisits();
      store.rev = r.data.updated_at;
      SY.base = acctNorm(rd);
      acctKeep();
      closeSheet();
      renderAll();
    }
    setSaveState("odświeżono ✓ · konto");
    loadFriendsData();
    loadShared(true);
  } catch (e) {
    setSaveState("nie udało się odświeżyć: " + String((e && (e.message || e.code)) || e).slice(0, 70));
  }
  if (b) b.disabled = false;
}
/* porównanie danych bez względu na kolejność kluczy (baza je przestawia) */
function canon(v) {
  return JSON.stringify(v, (k, x) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(
          Object.keys(x)
            .sort()
            .map(q => [q, x[q]])
        )
      : x
  );
}
async function pullSb() {
  if (RO || store.mode !== "sb" || !SY.att || dirty || writing || curId) return;
  try {
    let q = store.sb.from("profiles").select("data,updated_at").eq("user_id", store.uid);
    if (store.rev) q = q.neq("updated_at", store.rev); // bez zmian nie pobieramy całego profilu
    const r = await q.maybeSingle();
    if (r.error || !r.data || r.data.updated_at === store.rev) return;
    const rd = r.data.data || {};
    wVisits = migrate(cloneJ(rd.visits));
    sVisits = migrate(cloneJ(rd.hvisits));
    if (Array.isArray(rd.trips)) TRIPS = rd.trips;
    if (Array.isArray(rd.packs)) PACKS = rd.packs;
    if (rd.tcov && typeof rd.tcov === "object") TCOV = rd.tcov;
    if (rd.routes) ROUTES = rd.routes;
    if (rd.runs) RUNS = rd.runs;
    if (rd.favr) FAVR = rd.favr;
    if (rd.goals) GOALS = rd.goals;
    if (rd.arch) ARCH = rd.arch;
    syncVisits();
    store.rev = r.data.updated_at;
    SY.base = acctNorm(rd);
    acctKeep();
    renderAll();
    setSaveState("zapisano ✓ · konto");
  } catch (e) {}
}
async function loadRO() {
  const sb = store.sb;
  wVisits = {};
  sVisits = {};
  syncVisits();
  renderAll();
  renderRoBar();
  setSaveState("wczytuję profil @" + RO.username + "…");
  try {
    const r = await sb.rpc("get_friend_profile", { uname: RO.username });
    if (r.error) throw r.error;
    if (!r.data) {
      setSaveState("nie znaleziono profilu @" + RO.username + " (albo jest prywatny)");
      renderRoBar();
      return;
    }
    wVisits = migrate(cloneJ(r.data.visits));
    sVisits = migrate(cloneJ(r.data.hvisits));
    RO.username = r.data.username || RO.username;
    RO.ok = true;
    try {
      if (fStat === "all") setFStat("mine");
    } catch (e) {}
    syncVisits();
    renderAll();
    renderRoBar();
    setSaveState(""); // mówi o tym pasek #robar
    try {
      fit();
    } catch (e) {}
  } catch (e) {
    setSaveState("nie udało się wczytać profilu: " + String((e && (e.message || e.code)) || e).slice(0, 70));
  }
}
async function roRel() {
  if (!RO || !store.authed || !store.sb) return;
  try {
    const me = String((store.prof && store.prof.username) || "").toLowerCase(),
      r = await store.sb.from("friend_requests").select("*"),
      low = x => String(x || "").toLowerCase();
    if (r.error) throw r.error;
    const fr = r.data || [];
    SOC.friends = fr.filter(x => x.status === "accepted" && low(x.from_name) === me).map(x => low(x.to_name));
    SOC.followers = fr.filter(x => x.status === "accepted" && low(x.to_name) === me).map(x => low(x.from_name));
    SOC.outReq = fr.filter(x => x.status === "pending" && low(x.from_name) === me);
  } catch (e) {}
  SOC.roReady = true;
  renderRoBar();
}
function renderRoBar() {
  const b = $("robar");
  if (!b) return;
  if (!RO) {
    b.style.display = "none";
    return;
  }
  const low = RO.username.toLowerCase();
  b.style.display = "flex";
  const st = RO.ok ? stats() : null;
  b.innerHTML = `<span>${IC.eye} Mapa: <b>@${esc(RO.username)}</b>${(SOC.followers || []).includes(low) ? ` <span class="small">· obserwuje Cię</span>` : ""}${RO.ok ? ` · ${st.n} ${plur(st.n, "miejsce", "miejsca", "miejsc")} · ${st.countries.size} ${plur(st.countries.size, "kraj", "kraje", "krajów")}` : " (nie wczytano)"}</span><span class="robtn">${store.authed && low !== String((store.prof && store.prof.username) || "").toLowerCase() ? (!SOC.roReady ? `<button class="btn sm" disabled>…</button>` : SOC.friends.includes(low) ? `<button class="btn sm" id="rofr" data-a="un">Obserwujesz ✓</button>` : SOC.outReq.some(r => String(r.to_name).toLowerCase() === low) ? `<button class="btn sm" id="rofr" data-a="un">Wysłano · anuluj</button>` : `<button class="btn sm pri" id="rofr" data-a="fo">${(SOC.followers || []).includes(low) ? "+ Obserwuj też" : "+ Obserwuj"}</button>`) : ""}<button class="btn sm pri" id="roback">Wróć</button></span>`;
  $("roback").onclick = () => {
    let nw = false;
    try {
      nw = sessionStorage.getItem("skibeen.rofresh") === "1";
      sessionStorage.removeItem("skibeen.rofresh");
    } catch (e) {}
    if (nw && !store.authed) {
      goStart();
      return;
    } // nowa osoba z linku do mapy: najpierw strona startowa
    if (!store.authed) {
      try {
        sessionStorage.setItem("skibeen.openlogin", "1");
      } catch (e) {}
    }
    history.replaceState(null, "", location.pathname);
    noSplash();
    location.reload();
  };
  const f = $("rofr");
  if (f)
    f.onclick = async () => {
      if (
        f.dataset.a === "un" &&
        SOC.friends.includes(low) &&
        !(await appConfirm("Przestać obserwować @" + RO.username + "?", { ok: "Przestań obserwować", bad: true }))
      )
        return;
      f.disabled = true;
      if (f.dataset.a === "un") await socAct("remove_friend", { uname: low });
      else await sendFriendReq(low);
      await roRel();
    };
}
let FRD = {};
/* po zamknięciu aplikacji filtry, widok mapy i przełączniki legendy wracają do domyślnych */
try {
  ["skibeen.vb", "sht-lgoff", "sht-showfr"].forEach(k => localStorage.removeItem(k));
} catch (e) {}
/* Przy starcie z zapisaną sesją konta dane przychodzą z opóźnieniem: do tego czasu (authPending) nie wolno uznać, że „nic nie jest odznaczone”, bo mapa pokazałaby wszystkie miejsca. showAll włącza się samo tylko gdy dane są wczytane i naprawdę nic nie odznaczono (autoAll). */
let authPending = false;
try {
  authPending = !RO && Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k));
} catch (e) {}
const autoAll = () => !RO && !authPending && !R.some(r => marked(r.id));
const authReady = () => {
  if (!authPending) return;
  authPending = false;
  try {
    showAll = autoAll();
    mapRefresh();
  } catch (e) {}
};
if (authPending) setTimeout(authReady, 10000);
let lgOff = new Set();
try {
  lgOff = new Set((localStorage.getItem("sht-lgoff") || "").split(",").filter(Boolean));
} catch (e) {}
let frMode = false;
/* zimowy widok mapy „Śnieg”: zamiast kropek pigułki z cm; snowKind "d" = leży, "s" = spadnie w 7 dni */
let snowMode = false,
  snowKind = "d",
  snowDay = -1; // „spadnie”: -1 = cały tydzień, 0–6 = jeden dzień
const snowCm = id => {
  const w = WXA["w:" + id];
  if (!w) return null;
  if (snowKind === "d") return w.d ?? null;
  if (!w.s || !w.s.length) return null;
  return Math.round(snowDay < 0 ? w.s.reduce((q, x) => q + x, 0) : (w.s[snowDay] ?? 0));
};
/* skala śniegu: od lodowego błękitu po fiolet; progi osobne dla „leży” i „spadnie”, stopień 0 = brak */
const SNOW_BG = ["#b4c0d2", "#c6e6f8", "#86c5f0", "#4f9be0", "#2a5fc2", "#51309f"],
  SNOW_FG = ["#14223f", "#10254a", "#10254a", "#0b1c3b", "#ffffff", "#ffffff"],
  SNOW_AT = { d: [1, 30, 60, 100, 150], s: [1, 10, 25, 50, 80] },
  SNOW_NO = "#94a3bb"; // jeszcze bez danych
const snowTier = n => SNOW_AT[snowKind].filter(a => n >= a).length;
const snowTxt = n => (snowKind === "s" ? "+" : "") + n;
/* pasek dni: słupek = najwięcej, ile gdzieś spadnie tego dnia */
function snowDays() {
  const M = [0, 0, 0, 0, 0, 0, 0];
  R.forEach(r => ((wxa(r.id) || {}).s || []).forEach((v, i) => i < 7 && (M[i] = Math.max(M[i], v))));
  const top = Math.max(1, ...M),
    b = (i, lab, h) => `<button type="button" data-sd="${i}" aria-pressed="${snowDay === i}"><i style="height:${h}px"></i><span>${lab}</span></button>`;
  return `<div class="snd">${b(-1, tr("Razem"), 0)}${M.map((v, i) => b(i, new Date(Date.now() + i * 864e5).toLocaleDateString(LANG, { weekday: "short" }), Math.round((24 * v) / top))).join("")}</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-sd]");
  if (!b) return;
  snowDay = +b.dataset.sd;
  mapRefresh();
  legSync();
});
/* stan legendy: "" dane są, "w" wczytuje, "x" nie udało się */
let snowSt = "";
function snowLeg() {
  const e = $("snleg");
  if (!e || !snowMode) return;
  const none = snowSt === "w" && !R.some(r => wxa(r.id)), // jeszcze ani jednej liczby
    sig = snowKind + snowDay + snowSt + none + LANG;
  if (e.dataset.s === sig) return;
  e.dataset.s = sig;
  const A = SNOW_AT[snowKind];
  e.innerHTML =
    snowSt === "x"
      ? `<div class="snm">${tr("Nie udało się pobrać śniegu.")} <button type="button" onclick="snowLoad()">${tr("Spróbuj ponownie")}</button></div>`
      : `${snowKind === "s" && !none ? snowDays() : ""}<div class="snb${snowSt ? " ld" : ""}">${A.map((_, i) => `<i style="background:${SNOW_BG[i + 1]}"></i>`).join("")}</div><div class="snx">${
          none ? `<em>${tr("Pobieram dane o śniegu…")}</em>` : A.map((a, i) => `<span>${i ? a : 0}${i === A.length - 1 ? "+ cm" : ""}</span>`).join("")
        }</div>`;
}
const frOff = new Set(),
  FRC = { A: "#b56bff", E: "#ff4fa3", B: "#e6f46a", C: "#22d3ee", D: "#ff6b4a" };
/* wspólne dla miejsc i punktów: ja byłem / planuję, znajomi planują / byli.
   Kategorie się nakładają: pasuje do każdej, do której należy; pokazuje się w kolorze najbardziej szczegółowej WŁĄCZONEJ
   (D, B, E, C, A), a jeśli żadna nie jest włączona, zwraca pierwszą pasującą (wyłączoną). */
function frPick(mv, pl, fp, fv) {
  const m = [];
  if (pl && fp) m.push("D");
  if (pl && fv) m.push("B");
  if (mv && fv) m.push("E");
  if (fp) m.push("C");
  if (fv) m.push("A");
  return m.find(c => !frOff.has(c)) || m[0] || null;
}
function frCat(id) {
  /* tryb znajomych jest niezależny od zwykłego: to, czy Ty tu byłeś, nie ukrywa miejsca */
  return frPick(!!(visits[id] && visits[id].s === "v"), isPlan(id), friendsPlan(id).length > 0, friendsAt(id).length > 0);
}
/* kategoria punktu (szlaku `k` w hubie `rid`) */
function frPt(rid, k) {
  const v = visits[rid] || {},
    mv = !!(v.done && v.done[k]);
  let fv = false,
    fp = false;
  Object.keys(FRD).forEach(f => {
    const e = frEntry(f, rid);
    if (!e) return;
    if (e.done && e.done[k]) fv = true;
    else if (e.hp && e.hp[k]) fp = true;
  });
  return frPick(mv, !mv && !!(v.hp && v.hp[k]), fp, fv);
}
let frPrevAll = null;
function setFrMode(v) {
  v = !!v;
  if (v && !frMode) {
    frOff.clear();
    frOff.add("C");
    frOff.add("D");
    frPrevAll = showAll;
  }
  if (!v && frMode && frPrevAll !== null) {
    showAll = frPrevAll;
    frPrevAll = null;
  }
  frMode = v;
  if (frMode) {
    snowMode = false;
    showAll = false;
  }
  legSync();
  mapRefresh();
  if (frMode) setTimeout(frHint, 500);
}
function legSync() {
  document.querySelectorAll(".legend span.lgf[data-f]").forEach(e => {
    const off = frOff.has(e.dataset.f);
    e.style.opacity = off ? ".4" : "";
    e.style.textDecoration = off ? "line-through" : "";
    e.style.cursor = "pointer";
  });
  {
    const fm = frMode;
    {
      const lg = document.querySelector(".legend");
      if (lg) lg.classList.toggle("sn", snowMode);
      snowLeg();
      document.querySelectorAll(".legend [data-sk]").forEach(e => {
        e.classList.toggle("on", e.dataset.sk === snowKind);
        e.setAttribute("aria-pressed", String(e.dataset.sk === snowKind));
      });
    }
    {
      const lg = document.querySelector(".legend");
      if (lg) lg.classList.toggle("fm", !!fm);
    }
    document.querySelectorAll(".legend .lgn").forEach(e => {
      e.style.display = fm ? "none" : "";
    });
    document.querySelectorAll(".legend .lgf").forEach(e => {
      e.style.display = fm ? "" : "none";
    });
  }
  document.querySelectorAll(".legend [data-c]").forEach(sp => {
    const c = sp.dataset.c,
      off = c === "u" ? !showAll : lgOff.has(c);
    sp.style.opacity = off ? ".4" : "";
    sp.style.textDecoration = off ? "line-through" : "";
    sp.style.cursor = "pointer";
  });
}
function legToggle(c) {
  if (c === "u") {
    showAll = !showAll;
    mapRefresh();
    stFromLegend();
    return;
  }
  if (lgOff.has(c)) lgOff.delete(c);
  else lgOff.add(c);
  try {
    localStorage.setItem("sht-lgoff", [...lgOff].join(","));
  } catch (e) {}
  legSync();
  applyVB();
  stFromLegend();
}
function friendsAt(id) {
  const out = [];
  Object.keys(FRD).forEach(f => {
    const m = MODE === "w" ? FRD[f].visits : FRD[f].hvisits,
      e = m && m[id];
    if (e && e.s === "v") out.push({ u: f, e });
  });
  return out;
}
const frLow = () => [
  ...new Set([...(store.friends || []), ...SOC.friends].map(x => String(x).toLowerCase()))
]; /* wszyscy obserwowani (stary store.friends + SOC.friends) */
function friendWant(id) {
  /* skromna linia „Chcą tu pojechać” pod przyciskami Byłem/Planuję w karcie miejsca */
  if (RO) return "";
  const fp = friendsPlan(id);
  if (!fp.length) return "";
  const v = visits[id],
    me = !!(v && v.s === "p");
  return `<div class="small frwant">${me ? "Planujecie razem" : "Chcą tu pojechać"}: ${fp
    .slice(0, 4)
    .map(x => `<b class="nick" data-u="${esc(x.u)}">@${esc(x.u)}</b>`)
    .join(", ")}${fp.length > 4 ? " +" + (fp.length - 4) : ""}</div>`;
}
function frEntry(f, id) {
  const m = MODE === "w" ? FRD[f].visits : FRD[f].hvisits;
  return m && m[id];
}
function friendsPlan(id) {
  const out = [];
  Object.keys(FRD).forEach(f => {
    const e = frEntry(f, id);
    if (e && e.s === "p") out.push({ u: f, e });
  });
  return out;
}
function nickList(a, n) {
  n = n || 3;
  return (
    a
      .slice(0, n)
      .map(x => "@" + esc(x.u || x))
      .join(", ") + (a.length > n ? " +" + (a.length - n) : "")
  );
}
function friendChips(id) {
  if (RO || !Object.keys(FRD).length) return "";
  const v = visits[id];
  if (v && v.s === "v") return "";
  const me = !!(v && v.s === "p"),
    fv = friendsAt(id),
    fp = friendsPlan(id);
  let h = "";
  if (fv.length && true) h += `<span class="fc ${me ? "pv" : "fr"}" title="Byli tutaj">byli: ${nickList(fv)}</span>`;
  if (fp.length && !me) h += `<span class="fc pl" title="Chcą tu pojechać">${"chcą: "}${nickList(fp)}</span>`;
  return h ? `<div class="frl">${h}</div>` : "";
}
/* znajomi, którzy przeszli szlak (przycisk z ludzikiem w karcie szlaku) */
function hikeWho(r, i) {
  if (RO) return [];
  return Object.keys(FRD)
    .map(u => ({ u, e: frEntry(u, r.id) }))
    .filter(x => x.e && x.e.done && x.e.done[i])
    .map(({ u, e }) => ({ u, st: (e.hr && e.hr[i]) || 0, hn: ((e.hn && e.hn[i]) || "").trim(), hd: (e.hd && e.hd[i]) || "" }));
}
function openHikeWho(r, i) {
  const h = r.hikes[i],
    list = hikeWho(r, i);
  if (!h || !list.length) return;
  const old = $("appdlg");
  if (old) old.remove();
  const bg = document.createElement("div");
  bg.id = "appdlg";
  bg.innerHTML = `<div class="dlgc" role="dialog"><div class="edt">${esc(h.n)}</div><div style="max-height:55vh;overflow:auto">${list
    .map(
      x =>
        `<div class="hop"><div class="hopt"><b class="nick" data-u="${esc(x.u)}">@${esc(x.u)}</b>${x.st ? ` <span class="hkmy">${"★".repeat(x.st)}</span>` : ""}</div>${x.hd ? `<div class="small">${fmtDays(x.hd)}</div>` : ""}${x.hn ? `<div class="small" data-nt style="white-space:pre-wrap">${esc(x.hn)}</div>` : ""}</div>`
    )
    .join("")}</div><div class="dlgb"><button type="button" class="btn pri">${esc(tr("Zamknij"))}</button></div></div>`;
  bg.onclick = e => {
    const n = e.target.closest(".nick");
    if (n) {
      e.stopPropagation();
      bg.remove();
      openPerson(n.dataset.u);
    } else if (e.target === bg || e.target.closest(".btn")) bg.remove();
  };
  bg._x = () => bg.remove();
  document.body.append(bg);
}
function hikeFriends(r, i, v) {
  if (RO || !Object.keys(FRD).length) return "";
  const me = !!(v && v.hp && v.hp[i]),
    plan = [];
  Object.keys(FRD).forEach(f => {
    const e = frEntry(f, r.id);
    if (e && !(e.done && e.done[i]) && e.hp && e.hp[i]) plan.push({ u: f });
  });
  if (!plan.length) return "";
  return `<div class="frl" style="margin:4px 0 2px"><span class="fc pl${me ? " both" : ""}">${me ? IC.users + " razem: " : "chcą: "}${nickList(plan)}</span></div>`;
}
/* Kopia profili obserwowanych w telefonie: z serwera przychodzą tylko zmienione (social18.sql). */
const FRD_LS = "sht-frd";
function frdCached() {
  try {
    const c = JSON.parse(localStorage.getItem(FRD_LS));
    return c && c.uid === store.uid ? c.p : {};
  } catch (e) {
    return {};
  }
}
function frdKeep(p) {
  try {
    localStorage.setItem(FRD_LS, JSON.stringify({ uid: store.uid, p }));
  } catch (e) {
    try {
      localStorage.removeItem(FRD_LS); // brak miejsca: działamy bez kopii
    } catch (e2) {}
  }
}
// zwraca pary [nick, profil]
async function fetchFriends(names) {
  const old = frdCached(),
    have = {};
  names.forEach(n => (have[n] = old[n] && old[n].d && old[n].d.favr ? old[n].h : "")); /* kopia sprzed favr: pobierz jeszcze raz */
  const r = await Promise.resolve(store.sb.rpc("get_friend_profiles", { have })).catch(error => ({ error }));
  if (!r.error && r.data) {
    const keep = {};
    names.forEach(n => {
      const x = r.data[n],
        d = x && (x.d || (old[n] && old[n].d));
      if (d) keep[n] = { h: x.h, d: { visits: d.visits, hvisits: d.hvisits, favr: d.favr } };
    });
    frdKeep(keep);
    return names.map(n => [n, keep[n] && keep[n].d]);
  }
  // brak funkcji w bazie (social18.sql nieuruchomiony): po staremu, osobno każdy profil
  if (r.error && r.error.code === "PGRST202")
    return Promise.all(
      names.map(f =>
        store.sb
          .rpc("get_friend_profile", { uname: f })
          .then(x => [f, x.data])
          .catch(() => [f, null])
      )
    );
  return names.map(n => [n, old[n] && old[n].d]); // brak sieci: ostatnia kopia
}
async function loadFriendsData() {
  const names = [...new Set([...(store.friends || []), ...SOC.friends].map(x => String(x).toLowerCase()))];
  if (RO || !store.sb || !names.length) {
    FRD = {};
    return;
  }
  const res = await fetchFriends(names);
  const nf = {};
  res.forEach(([f, d]) => {
    if (d) nf[f] = { visits: migrate(cloneJ(d.visits)), hvisits: migrate(cloneJ(d.hvisits)), favr: d.favr || {} };
  });
  FRD = nf;
  renderRank();
  try {
    mapRefresh();
  } catch (e) {}
  renderList();
  const ae = document.activeElement;
  if (curId && !(ae && ae.tagName === "TEXTAREA")) renderSheet();
  if (show._t === "znajomi")
    try {
      redrawSoc();
    } catch (e) {}
}
async function setFriends(list) {
  store.friends = list;
  renderRoBar();
  renderStats();
  if (!RO) loadFriendsData();
  if (!RO) {
    dirty = true;
    scheduleSave();
    return;
  }
  try {
    const r = await store.sb.from("profiles").select("data").eq("user_id", store.uid).maybeSingle();
    const d = Object.assign({}, (r.data && r.data.data) || {}, { friends: list });
    const u = await store.sb.from("profiles").update({ data: d, updated_at: new Date().toISOString() }).eq("user_id", store.uid);
    if (u.error) throw u.error;
  } catch (e) {
    setSaveState("nie udało się zapisać obserwowanych: " + String((e && e.message) || e).slice(0, 60));
  }
}
async function saveProf(patch, msgEl) {
  const r = await store.sb.from("profiles").update(patch).eq("user_id", store.uid);
  if (r.error) {
    if (msgEl) msgEl.textContent = r.error.code === "23505" ? "Ta nazwa jest już zajęta." : "Nie udało się zapisać: " + r.error.message;
    return false;
  }
  Object.assign(store.prof, patch);
  if (patch.username) setTimeout(tryJoin, 400); // czekające zaproszenie do wyjazdu
  if (msgEl) msgEl.textContent = "Zapisano ✓";
  return true;
}
const noSplash = () => {
  try {
    sessionStorage.setItem("skibeen.nosplash", "1");
  } catch (e) {}
}; // jednorazowo: następne przeładowanie bez ekranu startowego (splash tylko przy wejściu do aplikacji)
const openProfile = u => {
  noSplash();
  location.hash = "#u/" + u;
  location.reload();
};
async function initSb() {
  if (!RO) loadLocal();
  const sb = window.supabase.createClient(SBC.url, SBC.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  store = { mode: "local", sb, uid: null, email: "", name: "", rev: "" };
  acctBoot();
  renderAll();
  setSaveState("zapis: ta przeglądarka");
  updateAcct();
  $("acct").onclick = openAccount;
  renderStats();
  loadExtra().then(async () => {
    if (!(await sb.auth.getSession()).data.session) hiRedirects();
  });
  loadMine();
  loadRatings();
  try {
    if (!RO && sessionStorage.getItem("skibeen.openlogin") === "1") {
      sessionStorage.removeItem("skibeen.openlogin");
      sessionStorage.setItem("skibeen.haveacct", "1");
      setTimeout(() => {
        if (!store.authed) openLogin();
      }, 700);
    }
  } catch (e) {}
  if (RO) loadRO();
  try {
    const hp = new URLSearchParams((location.hash || "").replace(/^#/, "") + "&" + (location.search || "").replace(/^\?/, ""));
    const er = hp.get("error_description") || hp.get("error");
    if (er) {
      setSaveState("logowanie nie wyszło: " + decodeURIComponent(er.replace(/\+/g, " ")).slice(0, 90));
      history.replaceState(null, "", location.pathname);
    }
  } catch (e) {}
  sb.auth.onAuthStateChange((ev, ses) => {
    if (ev === "PASSWORD_RECOVERY") {
      setTimeout(openRecovery, 300);
    }
    if (ses && ses.user && (store.uid !== ses.user.id || (SY.uid && !SY.att))) setTimeout(() => attachUser(ses.user), 0);
    else if (!ses) authReady();
    /* bez sieci sesja potrafi przyjść pusta, choć nikt się nie wylogował: zostają dane z kopii */
    if (!ses && ev !== "SIGNED_OUT" && SY.uid && !SY.att && Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k))) return acctLater();
    if (!ses && !RO && (store.mode === "sb" || store.authed)) {
      if (!dirty) acctDrop(); // niewysłane zmiany czekają na ponowne zalogowanie tego samego konta
      SY.uid = SY.base = null;
      SY.att = dirty = false;
      clearTimeout(SY.tm);
      SHT = [];
      acctSet(acctNorm(null));
      store.mode = "local";
      store.authed = false;
      store.uid = null;
      store.name = "";
      SOC.friends = [];
      SOC.inReq = [];
      SOC.outReq = [];
      SOC.inInv = [];
      SOC.outInv = [];
      SOC.notes = [];
      SOC.seen = false;
      SOC.sig = "";
      SOC.fsig = "";
      try {
        if (SOC.rt) {
          store.sb.removeChannel(SOC.rt);
          SOC.rt = null;
        }
      } catch (e) {}
      wipeLocal();
      wVisits = {};
      sVisits = {};
      ARCH = {};
      syncVisits();
      closeSheet();
      setSaveState("wylogowano · bez konta dane zapisują się tylko w tej przeglądarce");
      renderAll();
      updateAcct();
    }
    if (!ses) markApply();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") pullSb();
  });
}
async function initStore() {
  if (SBC && window.supabase) return initSb();
  loadLocal();
  authReady();
  renderAll();
  try {
    const user = await useCap("user"),
      db = await useCap("db");
    if (!user || !db) {
      setSaveState("zapis: ta przeglądarka");
      return;
    }
    const uid = await user.id();
    if (!uid) {
      setSaveState("zapis: ta przeglądarka");
      return;
    }
    const ref = db.doc("data/users/" + uid + "/profile");
    const snap = await ref.get();
    const dd = snap.exists ? snap.data() : null;
    if (dd && (dd.visits || dd.hvisits)) {
      wVisits = migrate(JSON.parse(JSON.stringify(dd.visits || {})));
      sVisits = migrate(JSON.parse(JSON.stringify(dd.hvisits || {})));
      syncVisits();
      saveLocal();
    } else if (Object.keys(wVisits).length || Object.keys(sVisits).length) {
      await ref.set({ visits: wVisits, hvisits: sVisits });
    }
    store = { mode: "db", ref };
    setSaveState("zapisano ✓");
    renderAll();
  } catch (e) {
    setSaveState("zapis: ta przeglądarka");
  }
}
