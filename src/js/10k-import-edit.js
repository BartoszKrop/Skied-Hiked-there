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
const HIOPEN = new WeakSet(),
  HIY = new Set(),
  HIT = new Set(),
  HIDAYS = new Set();
let HIYINIT = false;
/* WYJAZDY (kilka ośrodków naraz): wizyty z dniami (dl) ze wszystkich ośrodków wg pierwszego dnia; kolejna należy do tego samego wyjazdu,
   gdy zaczyna się najpóźniej TRIPGAP dni po końcu poprzedniej (1 = dzień po dniu, 2 = jeden dzień przerwy), chyba że `tn` (osobny) albo `tj` (połączony mimo przerwy).
   Wizyta bez dni (wpis ręczny) jest osobnym wyjazdem. Liczone z samych dat, nic więcej nie jest zapisywane poza flagami tj/tn. */
const TRIPGAP = 2;
function wTrips(src) {
  src = src || wVisits;
  const A = [],
    T = [];
  Object.entries(src).forEach(([id, e]) =>
    (e.stays || []).forEach(st => {
      if (st.dl && st.dl.length) A.push({ id, st, a: hiDayNo(st.dl[0].t), b: hiDayNo(st.dl[st.dl.length - 1].t) });
    })
  );
  A.sort((p, q) => p.a - q.a || p.b - q.b);
  let cur = null,
    end = 0;
  A.forEach(z => {
    if (cur && !z.st.tn && (z.st.tj || z.a - end <= TRIPGAP)) {
      cur.L.push(z);
      end = Math.max(end, z.b);
    } else {
      cur = { L: [z] };
      T.push(cur);
      end = z.b;
    }
  });
  T.forEach(t => {
    const f = t.L[0];
    t.from = f.st.dl[0].t;
    t.to = t.L.reduce((m, z) => (z.st.dl[z.st.dl.length - 1].t > m ? z.st.dl[z.st.dl.length - 1].t : m), t.from);
    t.y = t.from.slice(0, 4);
    t.key = f.id + "|" + t.from;
    t.d = t.L.reduce((q, z) => q + (+z.st.d || 0), 0);
    t.km = Math.round(t.L.reduce((q, z) => q + (+z.st.km || 0), 0) * 10) / 10;
  });
  return T;
}
/* wizyta → numer wyjazdu (do liczenia wyjazdów jako jednego) */
function tripMap(src) {
  const m = new Map();
  wTrips(src).forEach((t, i) => t.L.forEach(z => m.set(z.st, i)));
  return m;
}
function hiEdit(b) {
  const box = $("hilog");
  if (!box) return;
  const T = wTrips(wVisits),
    inB = st => st.dl.some(x => (x.b || 0) === b),
    TL = T.map((t, ti) => ({ t, ti, L: t.L.filter(z => inB(z.st)) })).filter(z => z.L.length);
  if (!TL.length) return hiLog();
  const rows = [],
    acts = [],
    opts = WINTER.R.slice()
      .sort((a, c) => a.n.localeCompare(c.n))
      .map(r => `<option value="${esc(r.id)}">${esc(r.n)} (${esc(r.c)})</option>`)
      .join("");
  const stayHtml = ({ id, st }) => {
    const days = st.dl
      .map((x, k) => {
        if ((x.b || 0) !== b) return "";
        const i = rows.push({ id, st, x }) - 1,
          link = k
            ? `<button type="button" class="hiopt" data-split="${i}">Od tego dnia osobny wyjazd</button>`
            : hiPrev(id, st)
              ? `<button type="button" class="hiopt" data-join="${i}">Scal z wcześniejszą wizytą w tym ośrodku</button>`
              : "";
        const open = HIOPEN.has(x),
          sum = [`${hiDm(x.t)}.${x.t.slice(0, 4)}`, `${hiF(x.km)} km`, x.vm ? `${hiF(x.vm)} km/h` : ""].filter(Boolean);
        return `<div class="hied${open ? " op" : ""}" data-i="${i}"><button type="button" class="hidh" aria-expanded="${open}"><b>${sum[0]}</b><span class="small">${sum.slice(1).join(" · ")}</span></button><div class="hidb"><div><input type="date" class="lin" data-f="t" value="${x.t}" aria-label="Data"><button type="button" class="btn sm bad" data-del="${i}" aria-label="Usuń dzień">✕</button></div><select class="sel" data-f="id">${opts}</select><div><label>km <input class="lin" data-f="km" inputmode="decimal" value="${hiF(x.km)}"></label><label>max km/h <input class="lin" data-f="vm" inputmode="decimal" value="${x.vm ? hiF(x.vm) : ""}"></label></div>${link}</div></div>`;
      })
      .join("");
    return `<div class="hiun"><div><b>${esc((byIdW[id] || {}).n || id)}</b> <span class="small">${hiRange(st)}</span></div>${days}</div>`;
  };
  const tripHtml = ({ t, ti, L }) => {
    const open = HIT.has(t.from),
      shown = HIDAYS.has(t.from),
      names = [...new Set(t.L.map(z => (byIdW[z.id] || {}).n || z.id))],
      ctl = [];
    if (ti > 0) ctl.push(`<button type="button" class="hiopt" data-act="${acts.push({ k: "j", st: t.L[0].st }) - 1}">Połącz z poprzednim wyjazdem</button>`);
    L.forEach(z => {
      if (z !== t.L[0])
        ctl.push(
          `<button type="button" class="hiopt" data-act="${acts.push({ k: "s", st: z.st }) - 1}">Od ośrodka ${esc((byIdW[z.id] || {}).n || z.id)} osobny wyjazd</button>`
        );
    });
    ctl.push(
      `<button type="button" class="hiopt${shown ? " on" : ""}" data-days="${t.from}" aria-expanded="${shown}">${shown ? "Ukryj dni" : "Edytuj poszczególne dni"}</button>`
    );
    const rng = t.from === t.to ? hiDm(t.from) : hiDm(t.from) + "–" + hiDm(t.to);
    return `<div class="hied hitr${open ? " op" : ""}" data-k="${t.from}"><button type="button" class="hidh" aria-expanded="${open}"><b>${rng}</b><span class="small">${esc(names.join(" + "))} · ${t.d} ${plur(t.d, "dzień", "dni", "dni")}${t.km ? " · " + hiF(t.km) + " km" : ""}</span></button><div class="hidb hitb"><div class="hictl">${ctl.join("")}</div>${shown ? L.map(stayHtml).join("") : ""}</div></div>`;
  };
  const yrs = [...new Set(TL.map(z => z.t.y))].sort().reverse();
  if (!HIYINIT) {
    HIYINIT = true;
    HIY.add(yrs[0]);
  }
  box.innerHTML = `<div class="sect"><div class="sh"><b>Edycja dni</b><button type="button" class="btn sm" id="hiback">Gotowe</button></div>${yrs
    .map(y => {
      const Z = TL.filter(z => z.t.y === y),
        open = HIY.has(y);
      return `<div class="hied hiyr${open ? " op" : ""}" data-y="${y}"><button type="button" class="hidh" aria-expanded="${open}"><b>${y}</b><span class="small">${Z.length} ${plur(Z.length, "wyjazd", "wyjazdy", "wyjazdów")}</span></button><div class="hidb hitb">${Z.map(tripHtml).join("")}</div></div>`;
    })
    .join("")}</div>`;
  const done = () => {
    scheduleSave();
    renderAll();
    hiEdit(b);
  };
  $("hiback").onclick = hiLog;
  box.querySelectorAll(".hiyr,.hitr").forEach(el => {
    const head = el.querySelector(":scope>.hidh");
    head.onclick = () => {
      const on = el.classList.toggle("op"),
        S = el.classList.contains("hiyr") ? HIY : HIT,
        k = el.dataset.y || el.dataset.k;
      head.setAttribute("aria-expanded", on);
      if (on) S.add(k);
      else S.delete(k);
    };
  });
  box.querySelectorAll("[data-days]").forEach(
    btn =>
      (btn.onclick = () => {
        const k = btn.dataset.days;
        if (!HIDAYS.delete(k)) HIDAYS.add(k);
        hiEdit(b);
      })
  );
  box.querySelectorAll("[data-act]").forEach(
    btn =>
      (btn.onclick = () => {
        const a = acts[+btn.dataset.act];
        if (a.k === "j") {
          a.st.tj = 1;
          delete a.st.tn;
        } else {
          a.st.tn = 1;
          delete a.st.tj;
        }
        done();
      })
  );
  box.querySelectorAll(".hied[data-i]").forEach(el => {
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
        wVisits[id].stays.push(Object.assign(hiFix({ dl: tail }), { tn: 1 }));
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
        if (st.tn) delete prev.tn;
        e.stays.splice(e.stays.indexOf(st), 1);
        if (st.pre) e.stays.push(st.pre);
        e.stays = sortStays(e.stays);
        done();
      })
  );
}
