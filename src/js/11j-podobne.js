/* ---------- „Podobne miejsca” na stronie celu (lista z tools/podobne.py, na razie Tatry) ---------- */
let SIM = null;
const SIMT = ["Szczyt", "Przełęcz", "Jezioro", "Dolina", "Polana", "Schronisko", "Wodospad", "Jaskinia"];
/* cztery najbardziej podobne cele; lista dociąga się przy pierwszym otwarciu strony celu */
function simSec(r, i) {
  const e = phEl("trvsec simsec"),
    draw = () => {
      const L = (SIM[r.id + "|" + i] || []).filter(x => byId[x[0]] && byId[x[0]].hikes[x[1]] && !byId[x[0]].hikes[x[1]].del);
      e.hidden = !L.length;
      if (!L.length) return;
      e.innerHTML = `<div class="sh"><b class="phoh">${tr("Podobne miejsca")}</b></div>${L.map(([id, k, t, d]) => {
        const h = byId[id].hikes[k],
          on = hkState(id, k) === "v";
        return `<button type="button" class="simr" data-id="${esc(id)}" data-k="${k}"><i class="ddot d${Math.max(0, DIFF.indexOf(h.d))}"></i><span><b>${esc(hkShort(h))}</b><small>${[tr(SIMT[t]), d ? tr(d < 0 ? "krótsza wycieczka" : "dłuższa wycieczka") : "", id !== r.id ? esc(byId[id].n.replace(/\s*\([^)]*\)/g, "")) : ""].filter(Boolean).join(" · ")}</small></span>${on ? `<em title="${tr("Byłem")}">${CHK}</em>` : ""}${IC.chev}</button>`;
      }).join("")}`;
    };
  e.hidden = true;
  e.onclick = ev => {
    const b = ev.target.closest("[data-k]");
    if (b) simGo(b.dataset.id, +b.dataset.k);
  };
  simLoad(draw);
  return e;
}
/* lista podobnych (cele i ośrodki w jednym pliku) dociąga się przy pierwszej potrzebie */
function simLoad(draw) {
  if (SIM) draw();
  else if (window.PODOB_URL)
    fetch(window.PODOB_URL)
      .then(x => x.json())
      .then(d => ((SIM = d), draw()))
      .catch(() => {});
}
/* „Podobne ośrodki” na stronie ośrodka (tools/narty/podobne.py) */
function simResorts(r) {
  const e = phEl("sect simsec"),
    draw = () => {
      const L = (SIM[r.id] || [])
        .map(id => byId[id])
        .filter(Boolean)
        .slice(0, 4);
      e.hidden = !L.length;
      if (!L.length) return;
      e.innerHTML = `<div class="sh"><b>${tr("Podobne ośrodki")}</b></div>${L.map(h => {
        const on = wVisits[h.id] && wVisits[h.id].s === "v";
        return `<button type="button" class="simr" data-id="${esc(h.id)}">${flag(h.c.split(",")[0])}<span><b>${esc(sname(h))}</b><small>${[h.k ? Math.round(h.k) + " km " + tr("tras") : "", h.e ? tr("do") + " " + h.e + " m" : ""].filter(Boolean).join(" · ")}</small></span>${on ? `<em title="${tr("Byłem")}">${CHK}</em>` : ""}${IC.chev}</button>`;
      }).join("")}`;
    };
  e.hidden = true;
  e.onclick = ev => {
    const b = ev.target.closest("[data-id]");
    if (b) openSheet1(b.dataset.id);
  };
  simLoad(draw);
  return e;
}
/* otwiera podobne miejsce; „wstecz” wraca do strony, z której się przyszło, w to samo miejsce przewinięcia */
function simGo(id, k) {
  const from = { t: TRV, top: $("sheet").scrollTop, lw: LWFROM, lh: LOWH };
  if (id !== curId) openSheet1(id);
  trvOpen(id, k);
  TRV.low = false;
  TRV.from = from;
  lwSync();
}
function simBack(f) {
  if (curId !== f.t.id) openSheet1(f.t.id);
  TRV = f.t;
  LWFROM = f.lw;
  LOWH = f.lh;
  renderSheet();
  $("sheet").scrollTop = f.top;
  lwSync();
}
