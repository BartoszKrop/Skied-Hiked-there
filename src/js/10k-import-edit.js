/* === edycja zaimportowanych dni („Twoje importy” → Edytuj): data, ośrodek, km, max km/h, podział na wyjazdy, usunięcie dnia === */
const hiDayNo = t => Date.parse(t) / 864e5;
/* przelicza wizytę z jej dni (kolejność, sumy, rok i miesiąc z pierwszego dnia) */
function hiFix(st) {
  st.dl.sort((a, b) => a.t.localeCompare(b.t));
  hiSum(st);
  st.y = st.dl[0].t.slice(0, 4);
  st.m = st.dl[0].t.slice(5, 7);
  return st;
}
/* zdejmuje dzień z miejsca; znacznik `w` (stan sprzed importu) przechodzi na inny dzień, puste miejsce wraca do stanu sprzed importu */
function hiTake(id, x) {
  const e = wVisits[id],
    st = e.stays.find(s => s.dl && s.dl.includes(x)),
    was = x.w || "";
  st.dl.splice(st.dl.indexOf(x), 1);
  delete x.w;
  if (st.dl.length) hiFix(st);
  else {
    e.stays.splice(e.stays.indexOf(st), 1);
    if (st.pre) e.stays.push(st.pre);
  }
  e.stays = sortStays(e.stays);
  const left = e.stays.find(s => s.dl);
  if (left) {
    if (was) left.dl[0].w = was;
  } else if (!e.stays.length && was) {
    if (was === "p") e.s = "p";
    else if (!e.n && !e.r && !e.t && !e.pr && !Object.keys(e.done || {}).length) delete wVisits[id];
  }
}
/* wkłada dzień do miejsca: do wyjazdu z dniem w pobliżu (do HI.gap), inaczej jako nowy */
function hiPut(id, x) {
  const old = wVisits[id],
    was = old ? (old.s === "p" ? "p" : "") : "n",
    e = old || (wVisits[id] = newEntry("v"));
  e.s = "v";
  if (!Array.isArray(e.stays)) e.stays = [];
  if (was && !e.stays.some(s => s.dl)) x.w = was;
  let st = e.stays.find(s => s.dl && s.dl.some(y => Math.abs(hiDayNo(y.t) - hiDayNo(x.t)) <= HI.gap));
  if (st) st.dl.push(x);
  else e.stays.push((st = { dl: [x] }));
  hiFix(st);
  e.stays = sortStays(e.stays);
}
const hiHas = (id, t, not) => !!wVisits[id] && (wVisits[id].stays || []).some(s => (s.dl || []).some(y => y !== not && y.t === t));
/* poprzedni (wcześniejszy) wyjazd z importu w tym samym miejscu */
const hiPrev = (id, st) => wVisits[id].stays.filter(s => s !== st && s.dl && s.dl[0].t < st.dl[0].t).sort((a, b) => b.dl[0].t.localeCompare(a.dl[0].t))[0];
/* rozwinięte dni w edycji importu (domyślnie lista zwinięta) */
const HIOPEN = new WeakSet();
function hiEdit(b) {
  const box = $("hilog");
  if (!box) return;
  const L = [];
  Object.entries(wVisits).forEach(([id, e]) =>
    (e.stays || []).forEach(st => {
      if (st.dl && st.dl.some(x => (x.b || 0) === b)) L.push({ id, st });
    })
  );
  if (!L.length) return hiLog();
  L.sort((a, c) => a.st.dl[0].t.localeCompare(c.st.dl[0].t));
  const rows = [],
    opts = WINTER.R.slice()
      .sort((a, c) => a.n.localeCompare(c.n))
      .map(r => `<option value="${esc(r.id)}">${esc(r.n)} (${esc(r.c)})</option>`)
      .join("");
  box.innerHTML = `<div class="sect"><div class="sh"><b>Edycja dni</b><button type="button" class="btn sm" id="hiback">Gotowe</button></div>${L.map(
    ({ id, st }) => {
      const days = st.dl
        .map((x, k) => {
          if ((x.b || 0) !== b) return "";
          const i = rows.push({ id, st, x }) - 1,
            link = k
              ? `<button type="button" class="hiopt" data-split="${i}">Od tego dnia osobny wyjazd</button>`
              : hiPrev(id, st)
                ? `<button type="button" class="hiopt" data-join="${i}">Połącz z poprzednim wyjazdem</button>`
                : "";
          const open = HIOPEN.has(x),
            sum = [`${hiDm(x.t)}.${x.t.slice(0, 4)}`, `${hiF(x.km)} km`, x.vm ? `${hiF(x.vm)} km/h` : ""].filter(Boolean);
          return `<div class="hied${open ? " op" : ""}" data-i="${i}"><button type="button" class="hidh" aria-expanded="${open}"><b>${sum[0]}</b><span class="small">${sum.slice(1).join(" · ")}</span></button><div class="hidb"><div><input type="date" class="lin" data-f="t" value="${x.t}" aria-label="Data"><button type="button" class="btn sm bad" data-del="${i}" aria-label="Usuń dzień">✕</button></div><select class="sel" data-f="id">${opts}</select><div><label>km <input class="lin" data-f="km" inputmode="decimal" value="${hiF(x.km)}"></label><label>max km/h <input class="lin" data-f="vm" inputmode="decimal" value="${x.vm ? hiF(x.vm) : ""}"></label></div>${link}</div></div>`;
        })
        .join("");
      return `<div class="hiun"><div><b>${esc((byIdW[id] || {}).n || id)}</b> <span class="small">${hiRange(st)}</span></div>${days}</div>`;
    }
  ).join("")}</div>`;
  const done = () => {
    scheduleSave();
    renderAll();
    hiEdit(b);
  };
  $("hiback").onclick = hiLog;
  box.querySelectorAll(".hied").forEach(el => {
    const { id, st, x } = rows[+el.dataset.i];
    el.querySelector("select").value = id;
    const head = el.querySelector(".hidh");
    head.onclick = () => {
      const on = el.classList.toggle("op");
      head.setAttribute("aria-expanded", on);
      if (on) HIOPEN.add(x);
      else HIOPEN.delete(x);
    };
    el.querySelectorAll("[data-f]").forEach(
      f =>
        (f.onchange = () => {
          const k = f.dataset.f,
            v = f.value;
          if (k === "t") {
            if (!v || hiHas(id, v, x)) {
              if (v) toast(tr("Ten dzień już jest w tym ośrodku."));
              f.value = x.t;
              return;
            }
            x.t = v;
            hiFix(st);
          } else if (k === "id") {
            if (hiHas(v, x.t)) {
              toast(tr("Ten dzień już jest w tym ośrodku."));
              f.value = id;
              return;
            }
            hiTake(id, x);
            hiPut(v, x);
          } else {
            const n = Math.min(k === "km" ? 99999 : 250, Math.max(0, parseFloat(v.replace(",", ".")) || 0));
            x[k] = k === "km" ? Math.round(n * 10) / 10 : n || null;
            hiFix(st);
          }
          done();
        })
    );
  });
  box.querySelectorAll("[data-del]").forEach(
    btn =>
      (btn.onclick = async () => {
        const ok = await dlgBox(tr("Usunąć ten dzień?"), [
          { t: tr("Anuluj"), v: false },
          { t: tr("Usuń"), v: true, pri: true }
        ]);
        if (!ok) return;
        const { id, x } = rows[+btn.dataset.del];
        hiTake(id, x);
        done();
      })
  );
  box.querySelectorAll("[data-split]").forEach(
    btn =>
      (btn.onclick = () => {
        const { id, st, x } = rows[+btn.dataset.split],
          tail = st.dl.splice(st.dl.indexOf(x));
        hiFix(st);
        wVisits[id].stays.push(hiFix({ dl: tail }));
        wVisits[id].stays = sortStays(wVisits[id].stays);
        done();
      })
  );
  box.querySelectorAll("[data-join]").forEach(
    btn =>
      (btn.onclick = () => {
        const { id, st } = rows[+btn.dataset.join],
          prev = hiPrev(id, st),
          e = wVisits[id];
        prev.dl.push(...st.dl);
        hiFix(prev);
        e.stays.splice(e.stays.indexOf(st), 1);
        if (st.pre) e.stays.push(st.pre);
        e.stays = sortStays(e.stays);
        done();
      })
  );
}
