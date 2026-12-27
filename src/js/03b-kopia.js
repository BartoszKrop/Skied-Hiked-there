/* ---------- kopia konta w telefonie: szybki start, działanie bez zasięgu, scalanie zmian z kilku urządzeń (docs/supabase.md) ---------- */
const ACK = "skibeen.acct";
/* uid = czyje dane są wczytane; att = konto połączone z bazą w tej sesji; base = ostatni wspólny stan z bazą (punkt odniesienia przy scalaniu) */
const SY = { uid: null, att: false, busy: false, fail: false, base: null, tm: 0 };
const acctData = () => ({
  visits: wVisits,
  hvisits: sVisits,
  friends: store.friends || [],
  trips: TRIPS,
  packs: PACKS,
  tcov: TCOV,
  routes: ROUTES,
  runs: RUNS,
  favr: FAVR,
  goals: GOALS,
  arch: ARCH
});
/* dane z bazy w tej samej postaci, w jakiej trzyma je aplikacja */
const acctNorm = d => {
  d = d || {};
  const o = x => (x && typeof x === "object" && !Array.isArray(x) ? cloneJ(x) : {}),
    a = x => (Array.isArray(x) ? JSON.parse(JSON.stringify(x)) : []);
  return {
    visits: migrate(o(d.visits)),
    hvisits: migrate(o(d.hvisits)),
    friends: a(d.friends),
    trips: a(d.trips),
    packs: a(d.packs),
    tcov: o(d.tcov),
    routes: o(d.routes),
    runs: o(d.runs),
    favr: o(d.favr),
    goals: o(d.goals),
    arch: o(d.arch)
  };
};
function acctSet(d) {
  wVisits = d.visits;
  sVisits = d.hvisits;
  store.friends = d.friends;
  TRIPS = d.trips;
  PACKS = d.packs;
  TCOV = d.tcov;
  ROUTES = d.routes;
  RUNS = d.runs;
  FAVR = d.favr;
  GOALS = d.goals;
  ARCH = d.arch;
  syncVisits();
}
/* równość bez względu na kolejność kluczy (baza je przestawia) */
function same3(a, b) {
  if (a === b) return true;
  if (a == null || b == null) return a == b;
  if (typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same3(x, b[i]));
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => same3(a[k], b[k]));
}
/* scalanie: b = wspólny początek, m = moje, t = z bazy. Zmiana po jednej stronie wygrywa, przy zmianie tego samego po obu stronach wygrywa ta z urządzenia */
function merge3(b, m, t) {
  if (same3(m, t) || same3(m, b)) return t;
  if (same3(t, b)) return m;
  const ids = x => Array.isArray(x) && x.every(e => e && typeof e === "object" && e.id != null),
    obj = x => x && typeof x === "object" && !Array.isArray(x);
  if (ids(m) && ids(t)) {
    const by = x => new Map((ids(x) ? x : []).map(e => [e.id, e])),
      B = by(b),
      M = by(m),
      T = by(t);
    return [...new Set([...m.map(e => e.id), ...t.map(e => e.id)])].map(id => merge3(B.get(id), M.get(id), T.get(id))).filter(Boolean);
  }
  if (obj(m) && obj(t)) {
    const o = {},
      B = obj(b) ? b : {};
    new Set([...Object.keys(m), ...Object.keys(t)]).forEach(k => {
      const v = merge3(B[k], m[k], t[k]);
      if (v !== undefined) o[k] = v;
    });
    return o;
  }
  return m;
}
/* zapis kopii; base tylko przy niewysłanych zmianach (poza nimi kopia = stan z bazy) */
function acctKeep() {
  if (RO || !SY.uid || store.mode !== "sb" || store.uid !== SY.uid) return;
  const c = { uid: SY.uid, email: store.email, name: store.name, prof: store.prof, rev: store.rev, d: acctData(), sh: SHT };
  if (dirty || writing) c.base = SY.base;
  try {
    localStorage.setItem(ACK, JSON.stringify(c));
  } catch (e) {
    try {
      /* brak miejsca: wspólne wyjazdy są dodatkiem, własne dane nie */
      delete c.sh;
      localStorage.setItem(ACK, JSON.stringify(c));
    } catch (e2) {}
  }
}
function acctRead() {
  try {
    const c = JSON.parse(localStorage.getItem(ACK) || "null");
    return c && c.uid && c.d ? c : null;
  } catch (e) {
    return null;
  }
}
const acctDrop = () => {
  try {
    localStorage.removeItem(ACK);
  } catch (e) {}
};
/* start z zapisaną sesją: dane z kopii od razu, bez czekania na sieć */
function acctBoot() {
  const c = !RO && authPending && acctRead();
  if (!c) return;
  try {
    const k = Object.keys(localStorage).find(x => /^sb-.+-auth-token$/.test(x)),
      u = JSON.parse(localStorage.getItem(k)).user;
    if (u && u.id !== c.uid) return;
  } catch (e) {} /* inny zapis sesji: konto sprawdzi attachUser */
  Object.assign(store, { mode: "sb", authed: true, uid: c.uid, email: c.email || "", name: c.name || "", prof: c.prof || {}, rev: c.rev || "" });
  acctSet(acctNorm(c.d));
  SHT = Array.isArray(c.sh) ? c.sh : [];
  SY.uid = c.uid;
  SY.base = c.base || acctNorm(c.d);
  dirty = !!c.base;
  authPending = false;
  showAll = autoAll();
  acctLater();
}
/* ponawia połączenie z kontem, dopóki się nie uda (powrót sieci, powrót do aplikacji, co 20 s) */
function acctLater() {
  clearTimeout(SY.tm);
  if (!SY.att) SY.tm = setTimeout(acctRetry, 20000);
}
async function acctRetry() {
  if (SY.att || SY.busy || RO || !store.sb) return;
  acctLater();
  if (!navigator.onLine) return;
  try {
    const s = (await store.sb.auth.getSession()).data.session;
    if (s && s.user) await attachUser(s.user);
  } catch (e) {}
}
addEventListener("online", () => setTimeout(acctRetry, 500));
document.addEventListener("visibilitychange", () => document.hidden || acctRetry());
/* wysyłka: tylko gdy w bazie jest wersja, którą znamy; inaczej najpierw scalenie z tym, co zapisało drugie urządzenie */
async function acctPush() {
  const T = () => store.sb.from("profiles");
  for (let i = 0; i < 4; i++) {
    const data = acctData(),
      sent = JSON.parse(JSON.stringify(data)),
      row = { data, updated_at: new Date().toISOString() };
    if (store.rev) {
      const r = await T().update(row).eq("user_id", store.uid).eq("updated_at", store.rev).select("updated_at");
      if (r.error) throw r.error;
      if (r.data && r.data.length) {
        store.rev = r.data[0].updated_at;
        SY.base = sent;
        return;
      }
    }
    const s = await T().select("data,updated_at").eq("user_id", store.uid).maybeSingle();
    if (s.error) throw s.error;
    if (s.data && s.data.updated_at !== store.rev) {
      const t = acctNorm(s.data.data),
        m = merge3(SY.base || acctNorm(null), JSON.parse(JSON.stringify(acctData())), t);
      acctSet(acctNorm(m));
      SY.base = t;
      store.rev = s.data.updated_at;
      renderAll();
      continue;
    }
    if (s.data) throw new Error("zapis odrzucony");
    const r = await T()
      .upsert({ user_id: store.uid, ...row })
      .select("updated_at")
      .single();
    if (r.error) throw r.error;
    store.rev = r.data.updated_at;
    SY.base = sent;
    return;
  }
  throw new Error("konflikt zapisu");
}
/* ----- niewysłane wpisy (bez zasięgu albo po nieudanym zapisie): mały zegar „czeka” przy wizycie, celu i wydatku ----- */
const pendOn = () => !RO && store.mode === "sb" && (!navigator.onLine || SY.fail || (!SY.att && dirty));
/* bez i: status i pobyty otwartego miejsca, z i: jeden cel; porównanie z ostatnim stanem z bazy */
function pendVisit(i) {
  const b = ((SY.base || {})[MODE === "w" ? "visits" : "hvisits"] || {})[curId],
    v = visits[curId],
    pick = e =>
      e
        ? i === undefined
          ? ["s", "stays", "r", "t", "n", "pd", "pr"].map(k => e[k] || "")
          : ["done", "hp", "hr", "hn", "hd"].map(k => (e[k] || {})[i] || "")
        : null,
    a = pick(b),
    c = pick(v);
  if (i !== undefined && !a) return !!c && c.some(x => x);
  return !same3(a, c);
}
function pendCost(id) {
  const t = allTrips().find(x => x.id === tripOpen);
  if (!t) return false;
  const base = t.shared ? (t._snap ? JSON.parse(t._snap) : null) : ((SY.base || {}).trips || []).find(x => x.id === t.id),
    b = base && (base.costs || []).find(x => x.id === id);
  return !same3(
    b,
    (t.costs || []).find(x => x.id === id)
  );
}
/* dopisuje i zdejmuje znaki bez przerysowywania widoku; wołane po każdej zmianie karty, wyjazdu i stanu zapisu */
function pendMarks() {
  const on = pendOn(),
    html = `<span class="pend">${IC.clock}<span>czeka</span></span>`,
    set = (el, yes) => {
      const p = el.querySelector(":scope > .pend");
      if (yes && !p) el.insertAdjacentHTML("beforeend", html);
      else if (!yes && p) p.remove();
    },
    st = document.querySelector("#sheet #sstat, #sheet .two");
  if (st) {
    const n = st.nextElementSibling,
      has = !!n && n.classList.contains("pend"),
      yes = on && !!curId && pendVisit();
    if (yes && !has) st.insertAdjacentHTML("afterend", html);
    else if (!yes && has) n.remove();
  }
  document.querySelectorAll("#sheet .hike[data-hk]").forEach(el => set(el.querySelector(".hkm") || el, on && !!curId && pendVisit(+el.dataset.hk)));
  document.querySelectorAll("#trips .kzx[data-id]").forEach(el => set(el.querySelector(".kzm") || el, on && pendCost(el.dataset.id)));
}
/* funkcja, nie const: setSaveState z 03-state może ją wołać, zanim ten plik się wykona */
function pendSoon() {
  if (!pendSoon.t)
    pendSoon.t = requestAnimationFrame(() => {
      pendSoon.t = 0;
      pendMarks();
    });
}
function pendInit() {
  const o = new MutationObserver(pendSoon);
  ["sheet", "trips"].forEach(id => $(id) && o.observe($(id), { childList: true, subtree: true }));
  addEventListener("online", pendSoon);
  addEventListener("offline", pendSoon);
}
