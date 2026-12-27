/* === Staty → Moje: „Na ten sezon”, do 3 celów; gotowe liczą się z wizyt z datą, własne odhacza się ręcznie. GOALS = { "w2026"|"s2026": { id: {t, n, txt, done} } } na koncie, tylko dla właściciela === */
const goalSeason = () => {
  const d = new Date();
  return MODE === "w" ? d.getFullYear() - (d.getMonth() >= 6 ? 0 : 1) : d.getFullYear();
};
const goalKey = () => MODE + goalSeason();
/* gotowe cele: [typ, nazwa albo trzy formy do liczby, domyślna liczba] */
const GOALT = {
  w: [
    ["ctry", "Nowy kraj", 0],
    ["new", ["nowy ośrodek", "nowe ośrodki", "nowych ośrodków"], 3],
    ["hi", "Ośrodek powyżej 3000 m", 0],
    ["days", ["dzień na nartach", "dni na nartach", "dni na nartach"], 10]
  ],
  s: [
    ["range", "Nowe pasmo", 0],
    ["cnt", ["cel", "cele", "celów"], 10],
    ["hard", "Trudny szlak", 0],
    ["kgp", "Cel z Korony Gór Polski", 0]
  ]
};
const goalLab = (l, n) => (Array.isArray(l) ? n + " " + tr(plur(n, ...l)) : tr(l));
/* ile z celu jest już zrobione w tym sezonie */
function goalCount(t) {
  const y = goalSeason();
  if (MODE === "w") {
    const sea = s => (+s.y ? (+s.m && +s.m >= 7 ? +s.y : +s.y - 1) : null),
      now = [],
      fresh = [],
      old = [];
    let days = 0;
    Object.keys(visits).forEach(id => {
      const r = byId[id],
        v = visits[id];
      if (!r || v.s !== "v") return;
      const st = v.stays || [],
        here = st.filter(s => sea(s) === y);
      days += here.reduce((q, s) => q + (+s.d || 0), 0);
      if (here.length) now.push(r);
      if (here.length && here.length === st.length) fresh.push(r);
      else old.push(r);
    });
    const cc = new Set(old.flatMap(r => r.c.split(",")));
    if (t === "days") return days;
    if (t === "new") return fresh.length;
    if (t === "hi") return now.some(r => r.e >= 3000) ? 1 : 0;
    return fresh.some(r => !cc.has(r.c.split(",")[0])) ? 1 : 0;
  }
  const inY = d =>
    []
      .concat(d || [])
      .join(" ")
      .includes(String(y));
  let cnt = 0,
    range = 0,
    hard = 0,
    kgp = 0;
  Object.keys(visits).forEach(id => {
    const r = byId[id],
      v = visits[id];
    if (!r || !v.done) return;
    const done = Object.keys(v.done).filter(i => v.done[i] && r.hikes && r.hikes[i]),
      here = done.filter(i => inY(v.hd && v.hd[i]));
    cnt += here.length;
    if (here.length && here.length === done.length) range = 1;
    if (here.some(i => r.hikes[i].d === "trudna")) hard = 1;
    if (here.some(i => KGP.some(k => k[3].some(([h, n]) => h === id && (r.hikes[i].on || r.hikes[i].n) === n)))) kgp = 1;
  });
  return { cnt, range, hard, kgp }[t] || 0;
}
const goalName = g => (g.t === "own" ? g.txt : goalLab((GOALT[MODE].find(x => x[0] === g.t) || [])[1] || "", g.n));
function goalsHtml() {
  if (RO) return "";
  const G = GOALS[goalKey()] || {},
    ids = Object.keys(G).sort();
  return `<h2 class="st-t">${tr("Na ten sezon")}</h2><div class="cele">${ids
    .map(id => {
      const g = G[id],
        own = g.t === "own",
        need = g.n || 1,
        has = own ? 0 : goalCount(g.t),
        ok = own ? !!g.done : has >= need;
      return `<div class="celr${ok ? " ok" : ""}"><button type="button" class="celc" data-goal="${esc(id)}"${own ? ` aria-pressed="${ok}"` : " disabled"} aria-label="${esc(goalName(g))}">${ok ? CHK : ""}</button><span>${esc(goalName(g))}${!own && need > 1 ? `<small>${Math.min(has, need)} / ${need}</small>` : ""}</span><button type="button" class="celx" data-goaldel="${esc(id)}" aria-label="${tr("Usuń")}">✕</button></div>`;
    })
    .join("")}${ids.length < 3 ? `<button type="button" class="plnk" data-goaladd>${IC.plus}${tr("Dodaj cel")}</button>` : ""}</div>`;
}
/* okno wyboru: gotowe cele (z liczbą do poprawienia) albo własny tekst */
function goalPick() {
  const k = goalKey(),
    have = new Set(Object.values(GOALS[k] || {}).map(g => g.t));
  const add = g => {
    GOALS[k] = GOALS[k] || {};
    GOALS[k]["g" + Date.now().toString(36)] = g;
    scheduleSave();
    closeAccount();
    renderStats();
  };
  ovBox().innerHTML = `<div class="card celp"><h3>${tr("Na ten sezon")}</h3><div class="acl">${GOALT[MODE].filter(x => !have.has(x[0]))
    .map(
      ([t, l, n]) =>
        `<div class="aci"><button type="button" data-t="${t}">${Array.isArray(l) ? tr(l[2]) : tr(l)}</button>${n ? `<input type="number" inputmode="numeric" min="1" max="999" value="${n}" data-n="${t}" aria-label="${tr("Ile")}">` : ""}</div>`
    )
    .join(
      ""
    )}</div><form><input id="celown" maxlength="60" placeholder="${tr("Własny cel")}" aria-label="${tr("Własny cel")}"><button class="btn pri">${tr("Dodaj")}</button></form></div>`;
  const card = document.querySelector("#acctov>.celp");
  card.querySelectorAll("[data-t]").forEach(
    b =>
      (b.onclick = () => {
        const i = card.querySelector(`[data-n="${b.dataset.t}"]`);
        add(i ? { t: b.dataset.t, n: Math.max(1, Math.round(+i.value) || 1) } : { t: b.dataset.t });
      })
  );
  card.querySelector("form").onsubmit = e => {
    e.preventDefault();
    const txt = $("celown").value.trim();
    if (txt) add({ t: "own", txt });
  };
}
$("v-statystyki").addEventListener("click", e => {
  const b = e.target.closest("[data-goal],[data-goaldel],[data-goaladd]");
  if (!b || RO) return;
  if (b.hasAttribute("data-goaladd")) return goalPick();
  const G = GOALS[goalKey()],
    id = b.dataset.goal || b.dataset.goaldel,
    g = G && G[id];
  if (!g) return;
  if (b.dataset.goal) {
    g.done = !g.done;
  } else {
    delete G[id];
    toastUndo(tr("Usunięto cel"), () => {
      GOALS[goalKey()] = Object.assign(GOALS[goalKey()] || {}, { [id]: g });
      scheduleSave();
      renderStats();
    });
  }
  scheduleSave();
  renderStats();
});
