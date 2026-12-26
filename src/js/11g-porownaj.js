/* ---------- porównanie dwóch miejsc: karta miejsca → ⋮ → „Porównaj z…” ---------- */
function recentIds() {
  try {
    return JSON.parse(localStorage.getItem("skibeen.recent." + MODE) || "[]") || [];
  } catch (e) {
    return [];
  }
}
/* ostatnio oglądane karty (tylko w tym urządzeniu) */
function recentAdd(id) {
  try {
    localStorage.setItem("skibeen.recent." + MODE, JSON.stringify([id, ...recentIds().filter(x => x !== id)].slice(0, 12)));
  } catch (e) {}
}
const cmpCountry = r => cname(String(r.c || "").split(",")[0]);
/* wybór drugiego miejsca: planowane, ostatnio oglądane albo wyszukane po nazwie */
function openCompare(a) {
  const here = id => id !== a && R.some(r => r.id === id),
    plan = R.filter(r => r.id !== a && isPlan(r.id))
      .map(r => r.id)
      .slice(0, 8),
    rec = recentIds()
      .filter(id => here(id) && !plan.includes(id))
      .slice(0, 8);
  const row = id => {
    const r = byId[id];
    return `<button type="button" class="aci cmpo" data-id="${esc(id)}">${odcHtml(r)}<span>${esc(r.n)}<small>${esc(cmpCountry(r))}</small></span></button>`;
  };
  const sec = (title, ids) => (ids.length ? `<div class="small cmps">${title}</div>${ids.map(row).join("")}` : "");
  ovBox().innerHTML = `<div class="card cmp" style="width:min(460px,94vw)"><h3>Porównaj z…</h3><input class="lin" id="cmq" type="search" placeholder="Szukaj miejsca" autocomplete="off"><div id="cml"></div><button class="btn" id="lclose" style="width:100%;margin-top:10px">Anuluj</button></div>`;
  const draw = () => {
    const q = norm($("cmq").value.trim()),
      box = $("cml");
    box.innerHTML = q
      ? R.filter(r => r.id !== a && matchT(r.s, q))
          .slice(0, 12)
          .map(r => row(r.id))
          .join("") || `<div class="small cmps">Brak wyników.</div>`
      : sec("Planowane", plan) + sec("Ostatnio oglądane", rec) || `<div class="small cmps">Wpisz nazwę miejsca.</div>`;
    odcFill(box);
    box.querySelectorAll(".cmpo").forEach(b => (b.onclick = () => showCompare(a, b.dataset.id)));
  };
  $("cmq").oninput = draw;
  $("lclose").onclick = closeAccount;
  draw();
}
/* najbliższy wyjazd z datą w tym trybie (najpierw taki, który ma któreś z miejsc): na ten dzień pokazujemy pogodę */
function cmpDay(a, b) {
  const today = isoDay(new Date()),
    L = allTrips()
      .filter(t => (t.mode || "w") === MODE && t.from && (t.to || t.from) >= today)
      .sort((x, y) => x.from.localeCompare(y.from)),
    t = L.find(t => (t.items || []).some(i => i.p === a || i.p === b) || t.res === a || t.res === b) || L[0];
  return t ? (t.from > today ? t.from : today) : "";
}
/* cechy jednego miejsca: n = liczba do porównania (null = nie porównujemy), h = co pokazać */
function cmpData(r) {
  const W = MODE === "w",
    hk = (r.hikes || []).filter(h => !h.del && !(h.rt && !h.own)),
    top = W ? r.e || 0 : Math.max(0, ...hk.map(h => hikeNameHgt(h) || 0)) || r.e || 0,
    parts = W ? (Array.isArray(r.d) ? r.d.map(x => +x || 0) : []) : DIFF.map(d => hk.filter(h => h.d === d).length),
    sum = parts.reduce((x, y) => x + y, 0),
    q = rateOf(r.id),
    fr = friendsAt(r.id);
  return {
    size: W ? { n: r.k || null, h: r.k ? Math.round(r.k * 10) / 10 + " km" : "–" } : { n: hk.length || null, h: String(hk.length || "–") },
    top: { n: top || null, h: top ? top + " m" : "–" },
    diff: sum
      ? `<span class="dbar">${parts.map((n, k) => (n ? `<i class="${W ? "sb" : "db"}${k}" style="flex:${n}"></i>` : "")).join("")}</span><small>${parts.map(n => (W ? Math.round((n / sum) * 100) + "%" : n)).join(" · ")}</small>`
      : "–",
    rate: q && q.n ? { n: q.a, h: `★ ${fmtAvg(q.a)} <small>(${q.n})</small>` } : { n: null, h: "<small>brak ocen</small>" },
    fr: {
      n: fr.length,
      h: fr.length
        ? fr
            .slice(0, 2)
            .map(x => "@" + esc(x.u))
            .join("<br>") + (fr.length > 2 ? "<br>+" + (fr.length - 2) : "")
        : "<small>nikt</small>"
    }
  };
}
/* dwie kolumny; lepsza wartość w wierszu jest wyróżniona, śnieg i pogoda dochodzą po pobraniu */
function showCompare(a, b) {
  const L = [byId[a], byId[b]];
  if (!L[0] || !L[1]) return;
  const W = MODE === "w",
    D = L.map(cmpData),
    day = cmpDay(a, b);
  const line = (label, x, y, key = "") => {
    const best = x.n != null && y.n != null && x.n !== y.n ? (x.n > y.n ? 0 : 1) : -1;
    return `<div class="cmpr"${key ? ` data-k="${key}"` : ""}>${[x, y].map((v, i) => `<div class="cmpv${best === i ? " best" : best >= 0 ? " less" : ""}">${v.h}</div>`).join(`<div class="cmpl">${label}</div>`)}</div>`;
  };
  const wait = { n: null, h: "<small>…</small>" };
  ovBox().innerHTML = `<div class="card cmp" style="width:min(460px,94vw)"><h3>Porównanie</h3><div class="cmph">${L.map(r => `<button type="button" data-id="${esc(r.id)}">${odcHtml(r)}<b>${esc(r.n)}</b><small>${esc(cmpCountry(r))}</small></button>`).join("")}</div>
    ${line(W ? "km tras" : "szczyty i szlaki", D[0].size, D[1].size)}${D[0].top.n || D[1].top.n ? line("najwyżej", D[0].top, D[1].top) : ""}${line("trudność", { h: D[0].diff }, { h: D[1].diff })}${line("ocena", D[0].rate, D[1].rate)}${Object.keys(FRD).length ? line("znajomi", D[0].fr, D[1].fr) : ""}${W ? line("śnieg teraz", wait, wait, "snow") : ""}${line(day ? `<span>pogoda</span><br>${fmtDays(day)}` : "pogoda teraz", wait, wait, "wx")}
    <button class="btn" id="cmpx" style="width:100%;margin-top:12px">Wybierz inne</button><button class="btn" id="lclose">Zamknij</button><div class="small" style="margin-top:6px">${WXSRC}</div></div>`;
  const card = $("acctov").querySelector(".cmp");
  odcFill(card);
  $("lclose").onclick = closeAccount;
  $("cmpx").onclick = () => openCompare(a);
  card.querySelectorAll(".cmph button").forEach(
    x =>
      (x.onclick = () => {
        closeAccount();
        openSheet(x.dataset.id);
      })
  );
  const fill = (key, vals) => {
    const row = card.querySelector(`.cmpr[data-k="${key}"]`);
    if (!row || !card.isConnected) return;
    const [x, y] = vals,
      best = x.n != null && y.n != null && x.n !== y.n ? (x.n > y.n ? 0 : 1) : -1;
    row.querySelectorAll(".cmpv").forEach((el, i) => {
      el.className = "cmpv" + (best === i ? " best" : best >= 0 ? " less" : "");
      el.innerHTML = vals[i].h;
    });
  };
  const now = L.map(r => wxNow(r));
  if (W)
    Promise.all(now).then(w =>
      fill(
        "snow",
        w.map(o => (o && o.d != null ? { n: o.d, h: o.d + " cm" } : { n: null, h: "–" }))
      )
    );
  Promise.all(
    day
      ? L.map(r =>
          wxFor(r.y, r.x, day, W && r.e > 0 ? Math.round(r.e) : 0).then(o =>
            o ? `${WXI(o.c)} ${Math.round(o.hi)}° / ${Math.round(o.lo)}°${o.est ? "<br><small>jak rok temu</small>" : ""}` : "–"
          )
        )
      : now.map(p => p.then(o => (o ? `${WXI(o.c)} ${Math.round(o.t)}°C` : "–")))
  ).then(h =>
    fill(
      "wx",
      h.map(x => ({ n: null, h: x }))
    )
  );
}
