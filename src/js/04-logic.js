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
      toast("Zapisano na mapie ✓ · " + R.filter(r => isVis(r.id)).length + " z " + R.length);
    } else if (st === "p") toast("Dodano do planów");
  }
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
    hikes += Object.keys(visits[r.id].done).length;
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
