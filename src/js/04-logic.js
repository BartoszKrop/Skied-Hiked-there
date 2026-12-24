/* ---------- logika ---------- */
const isVis = id => !!visits[id] && visits[id].s === "v";
const isPlan = id => !!visits[id] && visits[id].s === "p";
/* hub letni „byłem” z planowanymi szlakami: przy filtrze samych planów (legenda bez „byłem” albo status „Planuję”) liczy się i wygląda jak „planuję” */
const hasPlanTrail = id =>
  MODE === "s" &&
  !!visits[id] &&
  visits[id].s === "v" &&
  !!visits[id].hp &&
  Object.keys(visits[id].hp).some(i => visits[id].hp[i] && !(visits[id].done && visits[id].done[i]));
const planView = () => fStat === "plan" || (lgOff.has("v") && !lgOff.has("p"));
const asPlan = id => planView() && hasPlanTrail(id);
const newEntry = st => ({ s: st, stays: [], pd: "", pr: 0, r: 0, t: "", n: "", done: {}, sz: {}, hr: {}, hn: {} });
function setStatus(id, st) {
  const was = visits[id] && visits[id].s;
  if (!visits[id]) visits[id] = newEntry(st);
  else visits[id].s = st;
  scheduleSave();
  renderAll();
  if (st !== was) {
    if (st === "v") {
      burst(id);
      try {
        if (!R.some(r => r.id !== id && isVis(r.id))) track("pierwsze-bylem");
        else track("bylem");
      } catch (e) {}
      if (!LOW) toast("Zapisano na mapie ✓ · " + R.filter(r => isVis(r.id)).length + " z " + R.length);
    } else if (st === "p" && !LOW) toast("Dodano do planów");
  }
}
/* huby z podziałem: wpisy z `rt` to trasy (lista nazw punktów), reszta to punkty do odhaczania i liczenia */
const hkIs = (h, n) => h.n === n || h.on === n; /* nazwa obecna albo stara (zapisane listy, wyjazdy) */
const isLink = h => !!(h.rt && !h.own); /* połączenie „A – B”; szlak z własną nazwą (`own`) liczy się jak punkt */
/* Mapy szlaków pokazują tylko punkty (i szlaki z własną nazwą). Połączenia „A – B” nie mają jeszcze przebiegu,
   więc kropka nic by nie mówiła. Gdy będą trasy (linie w src/trasy.json): MAP_LINKS = true i rysować linię zamiast pinezki. */
const MAP_LINKS = false;
const onMap = h => !!(h && !h.del && h.ll && h.ll.length === 2 && (MAP_LINKS || !isLink(h)));
const isRoute = (r, i) => !!(r.hikes && r.hikes[i] && isLink(r.hikes[i]));
/* odhaczone punkty wpisu e w hubie r: bez usuniętych i bez połączeń „A – B”; ta sama liczba wszędzie */
const doneIx = (r, e) => Object.keys((e && e.done) || {}).filter(i => e.done[i] && r.hikes && r.hikes[i] && !r.hikes[i].del && !isLink(r.hikes[i]));
function splitSync() {
  if (MODE !== "s") return;
  let changed = false;
  Object.keys(visits).forEach(id => {
    const r = byId[id],
      v = visits[id];
    if (!r || !v.done || !(r.hikes || []).some(h => h.rt)) return;
    const at = n => r.hikes.findIndex(h => !h.rt && !h.del && (h.on || h.n) === n);
    r.hikes.forEach((h, i) => {
      if (!h.rt) return;
      v.pm = v.pm || {};
      if (v.done[i] && !v.pm[i]) {
        // trasa „Byłem” → raz odhacza swoje punkty
        v.pm[i] = h.rt.map(at).filter(j => j >= 0 && !v.done[j]);
        v.pm[i].forEach(j => {
          v.done[j] = 1;
          if (v.hp) delete v.hp[j];
          if (v.hd && v.hd[i]) v.hd[j] = v.hd[i];
        });
        changed = true;
      } else if (!v.done[i] && v.pm[i]) {
        // cofnięta trasa → cofa to, co sama odhaczyła (bez ocen, notatek i punktów innych tras)
        v.pm[i].forEach(j => {
          const n = r.hikes[j] && (r.hikes[j].on || r.hikes[j].n);
          if ((v.hr && v.hr[j]) || (v.hn && v.hn[j]) || r.hikes.some((o, k) => o.rt && v.done[k] && o.rt.includes(n))) return;
          delete v.done[j];
          if (v.hd) delete v.hd[j];
        });
        delete v.pm[i];
        changed = true;
      }
    });
  });
  if (changed && !RO) scheduleSave();
}
function stats() {
  const v = R.filter(r => isVis(r.id));
  const countries = new Set();
  v.forEach(r => r.c.split(",").forEach(c => countries.add(c)));
  let skied = 0;
  let stays = 0,
    hikes = 0,
    days = 0;
  v.forEach(r => {
    stays += visits[r.id].stays.length;
    visits[r.id].stays.forEach(x => {
      days += +x.d || 0;
      skied += +x.km || 0;
    });
    hikes += doneIx(r, visits[r.id]).length;
  });
  const gdone = G.filter(g => g.m.length >= 2 && g.m.every(isVis)).length;
  const kmSki = skied > 0,
    km = kmSki ? skied : v.reduce((s, r) => s + r.k, 0); /* km przejechane (z wizyt), a bez nich km tras ośrodków */
  return { n: v.length, countries, km, kmSki, stays, days, hikes, gdone };
}
const lastYear = id => {
  const y = visits[id].stays
    .map(x => x.y)
    .filter(Boolean)
    .sort();
  return y.length ? y[y.length - 1] : "";
};
