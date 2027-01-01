/* === róg ekranu: „Aktywny wyjazd” albo plus w wyjeździe, szybkie dodawanie, wybór szlaku, udostępnianie === */
const actGet = () => {
  try {
    return localStorage.getItem("sht_act") || "";
  } catch (e) {
    return "";
  }
};
const actSet = id => {
  try {
    if (id) localStorage.setItem("sht_act", id);
    else localStorage.removeItem("sht_act");
  } catch (e) {}
};
const tripToday = () => new Date().toISOString().slice(0, 10);
function tripAuto() {
  const td = tripToday();
  return allTrips().find(x => !tripClosed(x) && x.from && x.from <= td && (x.to || x.from) >= td) || null;
}
function curTrip() {
  const td = tripToday(),
    L = allTrips(),
    a = L.find(x => x.id === actGet());
  if (a && !(a.to && a.to < td)) return a;
  return tripAuto();
}
function goTrip(t) {
  fabClose();
  if (MODE !== (t.mode || "s")) setMode(t.mode || "s");
  show("wyjazdy");
  openTrip(t.id);
}
function openQuickShop(t) {
  t.shop = t.shop || [];
  const qppl = tripPeople(t),
    qshared = t.shared && qppl.length > 1;
  ovBox().innerHTML = `<div class="card ok-form" style="width:min(420px,94vw)"><h3>Do kupienia</h3>
    <div class="fld"><label>CO KUPIĆ</label><input id="qsn" class="lin" maxlength="60" placeholder="np. makaron"></div>${qshared ? forChips(qppl) : ""}
    <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="qsx" style="flex:1">Anuluj</button><button class="btn pri" id="qsa" style="flex:2">Dodaj</button></div></div>`;
  const go = () => {
    const n = $("qsn").value.trim().slice(0, 60);
    if (!n) {
      $("qsn").focus();
      return;
    }
    if (t.shop.some(x => x.n.toLowerCase() === n.toLowerCase())) {
      toast("Już jest na liście");
      return;
    }
    t.shop.push({ id: newTripId(), n, by: meName() || "ja", ok: false, fo: qshared ? forRead(ovBox(), qppl) : undefined });
    tripSave();
    closeAccount();
    toast("Dodano do listy zakupów: " + n);
    renderTrips();
  };
  forWire(ovBox());
  ovCover(t);
  $("qsx").onclick = closeAccount;
  $("qsa").onclick = go;
  $("qsn").onkeydown = e => {
    if (e.key === "Enter") go();
  };
  setTimeout(() => $("qsn").focus(), 60);
}
const fabRound = () => {
  const v = $("v-wyjazdy");
  return !!(v && v.classList.contains("on") && tripOpen && allTrips().some(x => x.id === tripOpen));
};
function fabClose() {
  const w = $("fabw");
  if (!w) return;
  w.classList.remove("open");
  $("fabx").setAttribute("aria-expanded", "false");
}
/* co jest w rogu (w otwartym wyjeździe nic, przyciski są w Kosztach): "act" = „Aktywny wyjazd” na Mapie, Liście, w Planach i Znajomych, "" = nic (kartę miejsca i pełny ekran chowa CSS) */
function fabKind() {
  if (RO) return "";
  if (show._t === "wyjazdy" && fabRound()) return "";
  return ["mapa", "lista", "wyjazdy", "wyjscia", "znajomi"].includes(show._t) && curTrip() ? "act" : "";
}
function fabActs() {
  const t = curTrip();
  if (!t) return [];
  return [
    [IC.map, "Otwórz wyjazd", () => goTrip(t)],
    ...(NR_ON ? [[IC.rec, NR.on ? "Nagranie trwa" : "Zacznij nagrywanie", () => nrGo(t.mode || "s")]] : []),
    [IC.pin, "Gdzie jestem", () => meLocate()],
    [IC.wallet, "Nowy wydatek", () => openQuickCost({ id: 1, tid: t.id })],
    [IC.cart, "Rzecz do kupienia", () => openQuickShop(t)],
    ...(store.admin ? [[IC.chat, "Zapytaj AI", () => openAi()]] : [])
  ];
}
const tripClosed = t => !!(t.closed || (!t.shared && t.fin));
const tripEnded = t => !!t.from && (t.to && t.to > t.from ? t.to : t.from) < isoDay(new Date());
const tripMine = t => !!((t.finBy && t.finBy[meName() || "ja"]) || (!t.shared && t.fin));
/* zamknięcie wyjazdu jest wspólne (t.closed): po terminie może to zrobić każdy, przed końcem potrzebna zgoda wszystkich (t.fv[nick]); odwiedziny każdy zapisuje u siebie (t.finBy) */
async function finishTrip(t) {
  const me = meName() || "ja";
  if (!tripClosed(t)) {
    if (!tripEnded(t) && t.shared) {
      const ppl = tripPeople(t).map(x => String(x).toLowerCase());
      t.fv = t.fv || {};
      if (t.fv[me]) {
        delete t.fv[me];
        tripSave();
        renderTrips();
        toast("Cofnięto zgodę");
        return;
      }
      if (
        !(await appConfirm("Wyjazd jeszcze się nie skończył. Zamknie się u wszystkich dopiero, gdy zgodzą się wszyscy uczestnicy. Zgadzasz się?", {
          ok: "Zgadzam się"
        }))
      )
        return;
      t.fv = t.fv || {};
      t.fv[me] = 1;
      if (!ppl.every(p => t.fv[p])) {
        tripSave();
        renderTrips();
        toast("Zgoda zapisana, czekamy na resztę");
        return;
      }
    } else if (
      !(await appConfirm(t.shared ? "Zamknąć wyjazd u wszystkich uczestników? Trafi do minionych." : "Zakończyć wyjazd? Trafi do minionych.", {
        ok: t.shared ? "Zamknij wyjazd" : "Zakończ wyjazd"
      }))
    )
      return;
    t.closed = Date.now();
    tripSave();
    renderTrips();
  }
  const W = t.mode === "w",
    store_ = W ? wVisits : sVisits,
    y = (t.from || "").slice(0, 4) || String(new Date().getFullYear()),
    m = (t.from || "").slice(5, 7) || "";
  const its = (t.items || []).filter(i => i.p && byId[i.p]),
    bs = W ? tripBase(t) : null, // ośrodek wyjazdu też się zapisuje, w dni bez innego ośrodka
    places = [...new Set([...(bs ? [bs.id] : []), ...its.map(i => i.p)])];
  if (!places.length) return;
  const G = tripGoals(t),
    sel = await askGoals(t, G);
  if (!sel) return;
  const pOk = pid => G.some(g => g.id === pid && sel.has(g.key)),
    hOk = (pid, k) => !G.some(g => g.id === pid && g.k === k && !sel.has(g.key));
  let add = 0;
  places
    .filter(pid => !G.length || pOk(pid))
    .forEach(pid => {
      const r = byId[pid],
        e = store_[pid] || (store_[pid] = newEntry("v"));
      e.s = "v";
      e.done = e.done || {};
      e.hp = e.hp || {};
      e.stays = e.stays || [];
      if (W) {
        const on = f => new Set(its.filter(i => i.day && f(i)).map(i => i.day)),
          own = on(i => i.p === pid),
          oth = on(i => i.p !== pid),
          days =
            bs && bs.id === pid && t.from && t.to
              ? Array.from({ length: tripDays(t) }, (_, k) => k + 1).filter(d => own.has(d) || !oth.has(d)).length
              : own.size;
        if (!e.stays.some(k => String(k.y) === y && (!k.m || k.m === m))) {
          e.stays.push({ y, m, d: days });
          e.stays = sortStays(e.stays);
          add++;
        }
      } else {
        its
          .filter(i => i.p === pid)
          .forEach(i => {
            const k = (r.hikes || []).findIndex(h => hkIs(h, i.n));
            if (k >= 0 && !e.done[k] && hOk(pid, k)) {
              e.done[k] = 1;
              delete e.hp[k];
              add++;
            }
          });
        if (!e.stays.some(k => String(k.y) === y)) e.stays.push({ y, m: "" });
      }
    });
  t.finBy = t.finBy || {};
  t.finBy[me] = Date.now();
  tripSave();
  scheduleSave();
  renderAll();
  renderTrips();
  toast(add ? "Dodano do odwiedzonych: " + add : "Wszystko już było zapisane");
}
function finBtnText(t) {
  if (tripClosed(t)) return tripMine(t) ? "Wyjazd zakończony · dodaj ponownie" : "Dodaj do moich odwiedzonych";
  if (tripEnded(t) || !t.shared) return "Zakończ wyjazd";
  const ppl = tripPeople(t).map(x => String(x).toLowerCase()),
    n = ppl.filter(p => t.fv && t.fv[p]).length;
  return (t.fv && t.fv[meName()] ? "Cofnij zgodę na zakończenie" : "Zakończ wcześniej") + " (" + n + "/" + ppl.length + ")";
}
function updateFab() {
  let w = $("fabw");
  if (!w) {
    w = document.createElement("div");
    w.id = "fabw";
    w.innerHTML = `<div id="fabbg"></div><div id="fabm"></div><button id="fabx" aria-label="Dodaj" aria-expanded="false">${IC.plus}</button>`;
    document.body.append(w);
    $("fabbg").onclick = fabClose;
    $("fabx").onclick = () => {
      if (w.classList.contains("open")) return fabClose();
      const A = fabActs();
      const t = w.dataset.k === "act" && curTrip();
      $("fabm").innerHTML =
        (t ? `<div class="fabt">${esc(t.name || tr("Wyjazd"))}</div>` : "") +
        A.map((a, i) => `<button type="button" class="fabi" data-i="${i}"><i>${a[0]}</i><span>${a[1]}</span></button>`).join("");
      $("fabm")
        .querySelectorAll(".fabi")
        .forEach(
          b =>
            (b.onclick = () => {
              fabClose();
              A[+b.dataset.i][2]();
            })
        );
      w.classList.add("open");
      $("fabx").setAttribute("aria-expanded", "true");
    };
    addEventListener("keydown", e => {
      if (e.key === "Escape") fabClose();
    });
  }
  document.body.classList.toggle("intrip", show._t === "wyjazdy" && fabRound()); // na telefonie okładka zastępuje nagłówek aplikacji
  $("v-wyjazdy").classList.toggle("intrip", fabRound()); // w otwartym wyjeździe bez zakładek Wyjazdy/Wyjścia
  focusUI();
  $("aibtn").hidden = RO || !store.admin; // czat przed udostępnieniem wszystkim: docs/supabase.md
  const k = fabKind();
  if (w.dataset.k !== k) {
    const b = $("fabx");
    b.classList.toggle("fabact", k === "act");
    b.innerHTML = k === "act" ? "<span>Aktywny wyjazd</span>" : IC.plus;
    if (k === "act") b.removeAttribute("aria-label");
    else b.setAttribute("aria-label", tr("Dodaj"));
  }
  w.style.display = k ? "block" : "none";
  if (w.dataset.k !== k) fabClose();
  w.dataset.k = k;
}
function openQuickVisit(pre, st0) {
  if (RO) return;
  const W = MODE === "w",
    cy = new Date().getFullYear(),
    cm = String(new Date().getMonth() + 1).padStart(2, "0");
  let sel = pre ? R.find(x => x.id === pre) : null,
    st = st0 || "v";
  const box = ovBox();
  box.innerHTML = `<div class="card ok-form" style="width:min(440px,94vw);max-height:90vh;overflow:auto"><h3>Dodaj miejsce</h3>
    <div class="fld"><label>MIEJSCE</label><div id="qvch"></div><input id="qvq" class="lin" placeholder="Szukaj ośrodka lub miejscowości…" autocomplete="off"><div id="qvr" style="margin-top:6px;display:grid;gap:4px"></div></div>
    <div class="seg" id="qvs" style="margin:4px 0 10px;flex:none"><button type="button" data-s="v" class="on">✓ Byłem</button><button type="button" data-s="p">${IC.plan} Planuję</button></div>
    <div class="fld"><label>KIEDY (OPCJONALNIE)</label><div style="display:flex;gap:6px;align-items:center"><div class="dt" id="qvyv" style="flex:1;min-width:0"><select id="qvy" class="sel">${yearOpts(cy, cy, 1980, true)}</select></div><div class="dt" id="qvyp" style="flex:1;min-width:0;display:none"><select id="qvyq" class="sel">${yearOpts("", cy, cy + 3, true)}</select></div><div class="dt" style="flex:1;min-width:0"><select id="qvm" class="sel">${monthOpts(cm)}</select></div>${W ? `<input id="qvd" class="lin sdy" inputmode="numeric" maxlength="2" placeholder="dni" aria-label="Dni na nartach" style="width:58px;flex:none;text-align:center">` : ""}</div></div>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="qvx" style="flex:1">Anuluj</button><button class="btn pri" id="qvok" style="flex:2">Dodaj</button></div></div>`;
  const chip = () => {
    $("qvch").innerHTML = sel
      ? `<div class="frow" style="margin-bottom:6px"><span>${flag(sel.c.split(",")[0])} <b>${esc(sel.n)}</b></span><button class="btn sm" id="qvchg">Zmień</button></div>`
      : "";
    $("qvq").style.display = sel ? "none" : "";
    $("qvr").innerHTML = "";
    if (sel)
      $("qvchg").onclick = () => {
        sel = null;
        chip();
        $("qvq").focus();
      };
  };
  const find = () => {
    const q = norm($("qvq").value.trim());
    if (q.length < 2) {
      $("qvr").innerHTML = "";
      return;
    }
    const m = R.filter(r => matchR(r, q))
      .sort((a, b) => (norm(a.n).startsWith(q) ? 0 : 1) - (norm(b.n).startsWith(q) ? 0 : 1) || b.k - a.k)
      .slice(0, 6);
    $("qvr").innerHTML =
      m
        .map(
          r =>
            `<button type="button" class="btn sm qvit" data-id="${esc(r.id)}" style="text-align:left;justify-content:flex-start">${flag(r.c.split(",")[0])} ${esc(r.n)} <span class="small" style="margin-left:6px">${esc(r.c.split(",").map(cname).join(", "))}</span></button>`
        )
        .join("") || `<div class="small">Nic nie znaleziono.</div>`;
    $("qvr")
      .querySelectorAll(".qvit")
      .forEach(
        b =>
          (b.onclick = () => {
            sel = R.find(x => x.id === b.dataset.id);
            chip();
          })
      );
  };
  $("qvq").oninput = find;
  chip();
  if (!sel) setTimeout(() => $("qvq").focus(), 60);
  $("qvs").onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    st = b.dataset.s;
    $("qvs")
      .querySelectorAll("button")
      .forEach(x => x.classList.toggle("on", x === b));
    $("qvyv").style.display = st === "v" ? "" : "none";
    $("qvyp").style.display = st === "p" ? "" : "none";
    if ($("qvd")) $("qvd").style.display = st === "v" ? "" : "none";
  };
  if (st === "p") $("qvs").querySelector('[data-s="p"]').click();
  $("qvx").onclick = closeAccount;
  $("qvok").onclick = () => {
    if (!sel) {
      alert("Wybierz miejsce.");
      return;
    }
    const id = sel.id,
      y = $(st === "v" ? "qvy" : "qvyq").value,
      m = $("qvm").value,
      d = $("qvd") ? Math.min(99, Math.max(0, parseInt($("qvd").value, 10) || 0)) : 0;
    if (st === "p" && isVis(id)) {
      alert("Już byłeś w tym miejscu.");
      return;
    }
    if (!visits[id]) visits[id] = newEntry(st);
    else if (st === "v") visits[id].s = "v";
    const e = visits[id];
    if (st === "v") {
      if (y) {
        e.stays.push({ y, m: y ? m : "", d });
        e.stays = sortStays(e.stays);
      }
    } else e.pd = y ? (m ? y + "-" + m : y) : "";
    scheduleSave();
    renderAll();
    closeAccount();
    toast("Dodano: " + sel.n);
  };
}
/* szybki wydatek: kategoria wypełnia „Co”, stuknięcie w walutę przełącza, a wiersz „Płacisz Ty, na N osób” mówi, co jest w rozwinięciu */
function qcWire(root, t, shared, me) {
  const inp = $("qccu"),
    btn = $("qccub"),
    all = inp.dataset.all.split(",").filter(Boolean),
    cur = () => (btn.textContent = CSYM[inp.value] || inp.value);
  cur();
  inp.addEventListener("change", cur);
  btn.onclick = () => {
    inp.value = all[(all.indexOf(inp.value) + 1) % all.length];
    inp.dispatchEvent(new Event("change"));
    $("qca").focus();
  };
  const w = $("qcw"),
    mark = () => root.querySelectorAll(".qccat").forEach(b => b.setAttribute("aria-pressed", tr(b.dataset.c) === w.value));
  root.querySelectorAll(".qccat").forEach(
    b =>
      (b.onclick = () => {
        w.value = tr(b.dataset.c);
        mark();
        if (!$("qca").value) $("qca").focus();
      })
  );
  w.addEventListener("input", mark);
  mark();
  if (!shared) return;
  const d = root.querySelector(".qcsp"),
    sum = () => {
      const by = $("qcby").value,
        blk = d.querySelector(".spblk"),
        am = blk.querySelector(".spm .on").dataset.m === "am",
        n = am ? 0 : blk.querySelectorAll(".spc:checked").length,
        who = by === me ? "Płacisz Ty" : "Płaci @" + by;
      $("qcsum").textContent = tr(am ? who + ", po kwotach" : who + ", na " + n + " " + plur(n, "osobę", "osoby", "osób"));
    };
  d.addEventListener("change", sum);
  d.addEventListener("click", () => setTimeout(sum));
  setTimeout(sum);
}
function openQuickCost(st) {
  const L = allTrips();
  if (!L.length) return;
  const me = meName();
  st = st && st.id ? st : {};
  let last = "";
  try {
    last = localStorage.getItem("sht_qt") || "";
  } catch (e) {}
  const today = new Date().toISOString().slice(0, 10);
  const t =
    L.find(x => x.id === st.tid) ||
    L.find(x => x.id === tripOpen) ||
    L.find(x => x.id === last) ||
    L.find(x => x.from && x.from <= today && (x.to || x.from) >= today) ||
    L[0];
  t.cc = t.cc || [];
  t.rt = t.rt || {};
  t.rs = t.rs || {};
  t.costs = t.costs || [];
  t.rsvp = t.rsvp || {};
  const ppl = tripPeople(t),
    shared = t.shared && ppl.length > 1,
    cur = baseC(t);
  let lc = "";
  try {
    lc = localStorage.getItem("sht_lc_" + t.id) || "";
  } catch (e) {}
  const cu0 = st.cu && allC(t).includes(st.cu) ? st.cu : lc && allC(t).includes(lc) ? lc : cur;
  const opts = (arr, f) => arr.map(f).join("");
  const multi = L.length > 1 && !st.shop /* rzecz z „Do kupienia” należy do tego wyjazdu */,
    ski = t.mode === "w",
    chips = [
      ["Jedzenie", IC.soup],
      ["Paliwo", IC.fuel],
      ["Nocleg", IC.bed],
      ["Parking", IC.park],
      [ski ? "Karnet" : "Bilety", IC.tag],
      ["Zakupy", IC.cart]
    ],
    all = allC(t);
  /* najpierw kwota; kategorie pod nią; płacący i podział w jednym zdaniu, rozwijanym */
  ovBox().innerHTML = `<div class="card qcd ok-form" style="width:min(440px,94vw);max-height:90vh;overflow:auto"><h3>${st.shop ? "Ile kosztowało?" : "Dodaj wydatek"}</h3>
    <div class="qcamt"><input id="qca" class="qcbig" inputmode="decimal" placeholder="0" aria-label="Kwota" value="${esc(st.a || "")}"><button type="button" id="qccub" class="qccub" aria-label="${esc(tr("Waluta"))}" ${all.length > 1 ? "" : "disabled"}></button><input type="hidden" id="qccu" data-all="${esc(all.join(","))}" value="${esc(cu0)}"></div>
    <div class="small qcconv" id="qcconv"></div>
    <div class="qccats"${st.shop ? " hidden" : ""}>${chips.map(([c, ic]) => `<button type="button" class="qccat" data-c="${c}" aria-pressed="false">${ic}<span>${c}</span></button>`).join("")}</div>
    <input id="qcw" class="lin qcw" placeholder="Co (np. obiad)" aria-label="Co" maxlength="80" value="${esc(st.w || "")}">
    ${multi ? `<div class="fld"><label>Wyjazd</label><select id="qct" class="sel">${opts(L, x => `<option value="${esc(x.id)}" ${x.id === t.id ? "selected" : ""}>${esc((x.name || "Wyjazd") + (tripRange(x) ? " · " + tripRange(x) : ""))}</option>`)}</select></div>` : ""}
    ${
      shared
        ? `<details class="qcsp"><summary><span id="qcsum"></span>${IC.chev}</summary><div class="fld"><label>KTO ZAPŁACIŁ</label><select id="qcby" class="sel">${opts(ppl, p => `<option value="${esc(p)}" ${p === (st.by || me) ? "selected" : ""}>@${esc(p)}${p === me ? " (ja)" : ""}</option>`)}</select></div>
    ${splitBlock("qc", ppl, p => (st.sp ? st.sp.includes(p) : t.rsvp[p] !== "n"), "Dzielimy na:")}</details>`
        : ""
    }
    <div id="rclist"></div>
    ${rcptOn() ? `<button type="button" class="btn qcscan" id="rcbtn">${IC.cam} Skanuj paragon</button><input type="file" id="rcfile" accept="image/*" hidden>` : ""}
    <div style="display:flex;gap:8px;margin-top:14px"><button class="btn${st.shop ? "" : " okc"}" id="qcx" style="flex:1">${st.shop ? "Pomiń" : "Anuluj"}</button><button class="btn pri" id="qcadd" style="flex:2">Dodaj wydatek</button></div></div>`;
  qcWire(ovBox(), t, shared, me);
  const cur_ = () => ({
    w: $("qcw").value,
    a: $("qca").value,
    cu: $("qccu").value,
    by: $("qcby") && $("qcby").value,
    sr: shared ? splitRead(document.querySelector('.spblk[data-k="qc"]'), parseFloat(String($("qca").value).replace(",", "."))) : null
  });
  splitWire(ovBox(), () => parseFloat(String($("qca").value).replace(",", ".")));
  rcptWire(ovBox(), shared ? ppl : []);
  $("qcx").onclick = closeAccount;
  {
    const conv = () => {
      const el = $("qcconv");
      if (!el) return;
      const a = parseFloat(String($("qca").value).replace(",", ".")),
        k = cNorm($("qccu").value),
        r = cRate(t, k);
      el.textContent = a > 0 && k !== cur && r ? "≈ " + money(a * r, cur) : "";
    };
    $("qca").addEventListener("input", conv);
    $("qccu").addEventListener("change", conv);
    conv();
    $("qcw").addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (!parseFloat(String($("qca").value).replace(",", "."))) $("qca").focus();
        else $("qcadd").click();
      }
    });
    $("qca").addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (!$("qcw").value.trim()) $("qcw").focus();
        else $("qcadd").click();
      }
    });
  }
  if ($("qct"))
    $("qct").onchange = () => {
      const v = cur_();
      openQuickCost({ id: 1, tid: $("qct").value, w: v.w, a: v.a });
    };
  $("qcadd").onclick = async () => {
    const v = cur_(),
      w = v.w.trim().slice(0, 80),
      a = parseFloat(String(v.a).replace(",", "."));
    if (!w || !(a > 0)) {
      alert("Wpisz, co to było, i kwotę.");
      return;
    }
    const cu = cNorm(v.cu);
    if (cu !== cur && cRate(t, cu) == null) {
      await fxRefresh(t, true);
      if (cRate(t, cu) == null) {
        alert("Brak kursu dla " + cu + ". Ustaw go w wyjeździe, w „Waluty i kursy”.");
        return;
      }
    }
    if (shared && v.sr.err) {
      alert(v.sr.err);
      return;
    }
    if (shared && !v.sr.sp.length) {
      alert("Zaznacz, na kogo dzielimy.");
      return;
    }
    v.sp = shared ? v.sr.sp : null;
    v.sh = shared ? v.sr.sh : null;
    const dt = dtNow(),
      fx = await fxAt(t, cu, dt);
    if (fx.fail) toast("Nie udało się pobrać kursu z tego dnia, użyto bieżącego");
    const nid = newTripId();
    t.costs.push({
      id: nid,
      w,
      a,
      cu,
      fr: cu !== cur ? fx.fr : undefined,
      fd: fx.fd,
      dt,
      by: (shared && v.by) || me || "ja",
      ad: me || "ja",
      sp: shared && (v.sh || v.sp.length < ppl.length) ? v.sp : null,
      sh: v.sh || undefined,
      at: Date.now()
    });
    t.shop = (t.shop || []).filter(
      z => z.id !== st.shop && String(z.n).trim().toLowerCase() !== String(w).trim().toLowerCase()
    ); /* kupione = znika z listy zakupów */
    try {
      localStorage.setItem("sht_qt", t.id);
      localStorage.setItem("sht_lc_" + t.id, cu);
    } catch (e) {}
    tripSave();
    closeAccount();
    toast("Dodano: " + w + " · " + money(a, cu));
    /* w otwartym wyjeździe nic się nie przewija: przy rzeczy z „Do kupienia” ta sekcja zostaje na swoim miejscu, choć wyżej przybył wiersz */
    if (show._t === "wyjazdy" && tripOpen === t.id) {
      const sc = $("v-wyjazdy"),
        y = () => document.querySelector("#trips .kzb").getBoundingClientRect().top,
        y0 = y();
      renderTrips();
      if (st.shop) sc.scrollTop += y() - y0;
      tripTabSet("k");
    } else {
      renderTrips(); // dodane z rogu ekranu: zostajemy tam, gdzie się było
      return;
    }
    const row = document.querySelector('#trips .kzx[data-id="' + nid + '"]');
    if (row) row.classList.add("nw");
  };
  const foc = () => {
    const i = $("qca"),
      w = $("qcw");
    if (i && !i.value) i.focus();
    else if (w && !w.value) w.focus();
  };
  foc(); // od razu, w tym samym stuknięciu: inaczej iPhone nie pokaże klawiatury
  setTimeout(foc, 60);
}
function openTripAdd(t, day0) {
  const W = t.mode === "w",
    iso = day0 ? dayISO(t.from, day0) : "",
    r = tripHike((t.items || []).find(i => i.day === day0 && tripHike(i).r) || { custom: 1 }).r || tripBase(t),
    o = day0 && outDayBtn(t, day0),
    r3 = !W && window.WebGL2RenderingContext && [r, ...(t.items || []).map(i => i.p && !i.custom && byIdS[i.p])].find(x => x && m3Cfg(x)), // dzień jeszcze pusty: miejsce z reszty planu
    note = day0 && !W && !(t.dn || {})[day0];
  ovBox().innerHTML = `<div class="card" style="width:min(420px,94vw)"><h3>${day0 ? tr("Dzień") + " " + day0 + (iso ? ", " + dayDate(t.from, day0) : "") : tr("Dodaj cel")}</h3>${iso && r && r.y != null ? `<div class="twx" data-d="${day0}" data-y="${r.y}" data-x="${r.x}" style="margin:-4px 0 10px"></div>` : ""}
    <div class="acl"><button type="button" class="aci" id="tapk">${W ? IC.mtn : IC.foot}<span>${W ? (day0 ? "Inny ośrodek tego dnia" : "Dodaj ośrodki") : "Dodaj szlaki"}</span></button>${r3 ? `<button type="button" class="aci" id="ta3d">${IC.mtn}<span>${tr("Wybierz na mapie 3D")}</span></button>` : ""}<button type="button" class="aci" id="taot">${IC.plus}<span>Dodaj inne</span></button>${note ? `<button type="button" class="aci" id="tanote">${IC.note}<span>Dodaj notatkę</span></button>` : ""}${o ? `<button type="button" class="aci" id="taout">${IC.users}<span>Wyjście publiczne</span></button>` : ""}</div>
    <button class="btn" id="lclose" style="width:100%;margin-top:14px">Zamknij</button></div>`;
  document.querySelectorAll("#acctov .twx").forEach(e => tripWx(e, t, 1));
  ovCover(t);
  $("lclose").onclick = closeAccount;
  $("tapk").onclick = () => openTripPicker(t, "", day0);
  $("taot").onclick = () => openTripOther(t, day0);
  if ($("ta3d")) $("ta3d").onclick = () => trip3dPick(t, r3, day0, () => (closeAccount(), renderTrips()));
  if (note)
    $("tanote").onclick = () => {
      closeAccount();
      tnOpen = t.id + "|" + day0;
      renderTrips();
      const a = document.querySelector('#trips .tdn[data-d="' + day0 + '"]');
      if (a) a.focus({ preventScroll: true });
    };
  if (o)
    $("taout").onclick = () => {
      closeAccount();
      const x = outForDay(t, day0);
      if (x) outOpen(x);
      else outFromTrip(t, day0);
    };
}
function openTripOther(t, day0) {
  let day = day0 || 0;
  ovBox().innerHTML = `<div class="card" style="width:min(460px,94vw)"><h3>Dodaj inne</h3><div class="sub">${esc(t.name || "Wyjazd")}</div>
    <div class="fld"><label>NAZWA</label><input id="toi" class="lin" placeholder="np. Zwiedzanie starego miasta" maxlength="80"></div>
    <div class="fld"><label>DODAJ DO</label><select id="tod" class="sel"><option value="0">Do ustalenia (bez dnia)</option>${Array.from({ length: tripDays(t) }, (_, k) => `<option value="${k + 1}" ${day === k + 1 ? "selected" : ""}>Dzień ${k + 1}${dayDate(t.from, k + 1) ? " · " + dayDate(t.from, k + 1) : ""}</option>`).join("")}</select></div>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="tob" style="flex:1">← Wróć</button><button class="btn pri" id="toa" style="flex:1">Dodaj</button></div></div>`;
  const inp = $("toi");
  inp.focus();
  $("tod").onchange = e => {
    day = +e.target.value;
  };
  $("tob").onclick = () => openTripAdd(t, day);
  const go = () => {
    const n = inp.value.trim().slice(0, 80);
    if (!n) {
      inp.focus();
      return;
    }
    t.items = t.items || [];
    t.items.push(Object.assign({ p: "", n, day, custom: 1, other: 1, at: Date.now() }, t.shared ? { by: meName() } : {}));
    tripSave();
    closeAccount();
    renderTrips();
    toast("Dodano: " + n);
  };
  $("toa").onclick = go;
  inp.onkeydown = e => {
    if (e.key === "Enter") go();
  };
}
function openTripPicker(t, pid0, day0) {
  let pid = pid0 || "",
    q = "",
    day = day0 || 0,
    sm = "p",
    cf = "",
    mv = false,
    ms = "",
    po = false;
  const inC = r => (!cf || (r.c || "").split(",").includes(cf)) && (!po || isPlan(r.id));
  const cSel = list => {
    const cs = {};
    list.forEach(r =>
      (r.c || "").split(",").forEach(c => {
        if (c) cs[c] = (cs[c] || 0) + ctryCnt(r);
      })
    );
    const co = ctryOrder(cs);
    return (
      `<div class="fld" style="display:flex;gap:8px"><select id="tpc" class="sel" aria-label="Kraj" style="flex:1"><option value="">Wszystkie kraje</option>` +
      co.main
        .concat(co.rest)
        .map(c => `<option value="${c}" ${cf === c ? "selected" : ""}>${flag(c)} ${esc(cname(c))}</option>`)
        .join("") +
      `</select><button class="btn sm" id="tpmap" type="button" style="white-space:nowrap">${mv ? IC.list + " Lista" : IC.map + " Mapa"}</button></div><label class="small" style="display:flex;align-items:center;gap:8px;margin:-2px 0 8px;cursor:pointer"><input type="checkbox" id="tppl" ${po ? "checked" : ""}> Tylko planowane (chcę tam pojechać) · ${list.filter(r => isPlan(r.id)).length}</label>`
    );
  };
  const mapPts = W => {
    const nq = norm(q);
    return (W ? WINTER.R : SUMMER.R).filter(
      r => inC(r) && (!nq || norm(r.n + " " + (r.c || "")).includes(nq) || (!W && sm === "h" && (r.hikes || []).some(h => !h.del && norm(h.n).includes(nq))))
    );
  };
  let mvb = null,
    mkey = "",
    MC = null;
  const RW = 520,
    RH = 300;
  const mapInner = () => {
    const { P, W, sel, full } = MC,
      vb = mvb,
      u = vb.w / RW,
      z = full.w / vb.w,
      inV = r => px(r.x) > vb.x - 8 * u && px(r.x) < vb.x + vb.w + 8 * u && py(r.y) > vb.y - 8 * u && py(r.y) < vb.y + vb.h + 8 * u;
    const V = P.filter(inV);
    let h = "";
    V.forEach(r => {
      const on = W && sel.has(r.id + "|" + r.n),
        s2 = r.id === ms;
      h += `<circle class="tpdot" data-id="${esc(r.id)}" cx="${px(r.x)}" cy="${py(r.y)}" r="${(s2 ? 9 : 5.5) * u}" fill="${on ? "#38e0a0" : "#7aa8ff"}" stroke="#fff" stroke-width="${(s2 ? 2.5 : 1) * u}" opacity="${s2 ? 1 : 0.9}"/><circle class="tpdot" data-id="${esc(r.id)}" cx="${px(r.x)}" cy="${py(r.y)}" r="${14 * u}" fill="transparent"/>`;
    });
    const placed = [],
      lab = [],
      imp = r => (W ? r.k || 0 : (r.hikes || []).length);
    const order = V.slice().sort((x, y) => (y.id === ms) - (x.id === ms) || imp(y) - imp(x));
    for (const r of order) {
      if (lab.length >= 70) break;
      const nm = r.n.length > 24 ? r.n.slice(0, 23) + "…" : r.n,
        w = nm.length * 6.4 * u,
        cx = px(r.x),
        cy = py(r.y) - 11 * u,
        bx = [cx - w / 2, cx + w / 2, cy - 10 * u, cy + 2 * u];
      if (r.id !== ms && placed.some(q => bx[0] < q[1] && bx[1] > q[0] && bx[2] < q[3] && bx[3] > q[2])) continue;
      placed.push(bx);
      lab.push(
        `<text x="${cx}" y="${cy}" text-anchor="middle" font-size="${10.5 * u}" font-weight="${r.id === ms ? 800 : 600}" style="fill:var(--text);stroke:var(--bg2);stroke-width:${3 * u}px;paint-order:stroke;pointer-events:none">${esc(nm)}</text>`
      );
    }
    return h + lab.join("");
  };
  const landIn = f => {
    if (!gLand) return "";
    return [...gLand.children]
      .filter(p => {
        try {
          const b = p.getBBox();
          return !b.width || (b.x < f.x + f.w * 1.3 && b.x + b.width > f.x - f.w * 0.3 && b.y < f.y + f.h * 1.3 && b.y + b.height > f.y - f.h * 0.3);
        } catch (e) {
          return true;
        }
      })
      .map(p => p.outerHTML)
      .join("");
  };
  const mapPaint = () => {
    const sv = $("tpsvg");
    if (!sv) return;
    sv.setAttribute("viewBox", `${mvb.x} ${mvb.y} ${mvb.w} ${mvb.h}`);
    let ld = sv.querySelector(".tpld"),
      pt = sv.querySelector(".tppt");
    if (!ld) {
      sv.innerHTML = `<g class="tpld">${landIn(MC.full)}</g><g class="tppt"></g>`;
      ld = sv.querySelector(".tpld");
      pt = sv.querySelector(".tppt");
    }
    pt.innerHTML = mapInner();
  };
  const mapZoom = (f, cx, cy) => {
    const full = MC.full,
      nw = Math.max(full.w / 80, Math.min(full.w * 1.6, mvb.w / f)),
      k = nw / mvb.w,
      fx = cx == null ? 0.5 : cx,
      fy = cy == null ? 0.5 : cy;
    mvb = { x: mvb.x + (mvb.w - nw) * fx, y: mvb.y + (mvb.h - (nw * RH) / RW) * fy, w: nw, h: (nw * RH) / RW };
    mapPaint();
  };
  const mapHtml = (W, sel) => {
    if (!cf) {
      MC = null;
      return `<div class="tpsel tpnoc">Wybierz kraj, aby zobaczyć mapę.</div>`;
    }
    const P = mapPts(W).filter(r => isFinite(r.x) && isFinite(r.y));
    if (!P.length) {
      MC = null;
      return `<div class="small tpsel frow" style="padding:10px 0">Brak miejsc do pokazania.</div>`;
    }
    const xs = P.map(r => px(r.x)),
      ys = P.map(r => py(r.y)),
      pad = 1.2,
      x0 = Math.min(...xs) - pad,
      x1 = Math.max(...xs) + pad,
      y0 = Math.min(...ys) - pad * 0.55,
      y1 = Math.max(...ys) + pad * 0.55;
    const bw = x1 - x0,
      bh = y1 - y0,
      k = Math.min(RW / bw, RH / bh),
      vw = RW / k,
      vh = RH / k,
      full = { x: x0 - (vw - bw) / 2, y: y0 - (vh - bh) / 2, w: vw, h: vh };
    MC = { P, W, sel, full };
    const key = cf + "|" + q + "|" + sm + "|" + W;
    if (!mvb || key !== mkey) {
      mvb = Object.assign({}, full);
      mkey = key;
    }
    const r0 = P.find(r => r.id === ms);
    let info = `<div class="small tpsel frow" style="padding:8px 0">Dotknij punktu, żeby zobaczyć szczegóły i dodać. Punkty: ${P.length}. Przybliżaj palcami, kółkiem lub przyciskami.</div>`;
    if (r0) {
      const on = W && sel.has(r0.id + "|" + r0.n);
      info = W
        ? `<div class="frow tpsel"><span style="min-width:0">${flag((r0.c || "").split(",")[0])} <b>${esc(r0.n)}</b> <span class="small">${r0.k} km</span></span><button class="btn sm tpa${on ? " on" : ""}" data-p="${esc(r0.id)}" data-n="${esc(r0.n)}">${on ? "✓ dodany" : "＋ Dodaj"}</button></div>`
        : `<div class="frow tpp tpsel" data-id="${esc(r0.id)}" style="cursor:pointer"><span>${flag((r0.c || "").split(",")[0])} <b>${esc(r0.n)}</b> <span class="small">${liveN(r0)} szlaków</span></span><span>Szlaki ›</span></div>`;
    }
    const bs =
      "position:absolute;right:8px;width:34px;height:34px;border-radius:var(--r2);border:1px solid var(--line);background:var(--bg2);color:var(--text);font-size:var(--t22);line-height:1;cursor:pointer;padding:0";
    return (
      `<div style="position:relative;margin:4px 0 6px"><svg id="tpsvg" viewBox="${mvb.x} ${mvb.y} ${mvb.w} ${mvb.h}" style="width:100%;height:auto;max-height:46vh;background:rgba(var(--pn),.55);border-radius:var(--r2);border:1px solid var(--line);display:block;touch-action:none;user-select:none">${mapInner()}</svg><button type="button" id="tpzi" aria-label="Przybliż" style="${bs};top:8px">+</button><button type="button" id="tpzo" aria-label="Oddal" style="${bs};top:48px">−</button><button type="button" id="tpzr" aria-label="Pokaż wszystko" style="${bs};top:88px;font-size:var(--t15)">⤢</button></div>` +
      info
    );
  };
  const mapBind = () => {
    const sv = $("tpsvg");
    if (!sv || !MC) return;
    if (!gLand.childElementCount)
      landNeed().then(() => {
        const ld = $("tpsvg") && $("tpsvg").querySelector(".tpld");
        if (ld && MC) ld.innerHTML = landIn(MC.full);
      });
    $("tpzi").onclick = () => mapZoom(1.6);
    $("tpzo").onclick = () => mapZoom(1 / 1.6);
    $("tpzr").onclick = () => {
      mvb = Object.assign({}, MC.full);
      mapPaint();
    };
    const ptr = new Map();
    let moved = 0,
      tapId = "",
      pd = 0;
    const rel = e => {
      const rc = sv.getBoundingClientRect();
      return [(e.clientX - rc.left) / rc.width, (e.clientY - rc.top) / rc.height];
    };
    sv.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        const [fx, fy] = rel(e);
        mapZoom(e.deltaY < 0 ? 1.3 : 1 / 1.3, fx, fy);
      },
      { passive: false }
    );
    sv.addEventListener("pointerdown", e => {
      sv.setPointerCapture(e.pointerId);
      ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size === 1) {
        moved = 0;
        const d = e.target.closest && e.target.closest(".tpdot");
        tapId = d ? d.dataset.id : "";
      } else {
        moved = 99;
        tapId = "";
        const v = [...ptr.values()];
        pd = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]);
      }
    });
    sv.addEventListener("pointermove", e => {
      if (!ptr.has(e.pointerId)) return;
      const o = ptr.get(e.pointerId),
        rc = sv.getBoundingClientRect();
      if (ptr.size === 1) {
        const dx = e.clientX - o[0],
          dy = e.clientY - o[1];
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 6) {
          const k = mvb.w / rc.width;
          mvb = { x: mvb.x - dx * k, y: mvb.y - dy * k, w: mvb.w, h: mvb.h };
          ptr.set(e.pointerId, [e.clientX, e.clientY]);
          mapPaint();
        }
      } else {
        ptr.set(e.pointerId, [e.clientX, e.clientY]);
        const v = [...ptr.values()],
          nd = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]);
        if (pd > 0 && nd > 0) {
          const mx = (v[0][0] + v[1][0]) / 2,
            my = (v[0][1] + v[1][1]) / 2;
          mapZoom(nd / pd, (mx - rc.left) / rc.width, (my - rc.top) / rc.height);
        }
        pd = nd;
      }
    });
    const up = e => {
      if (!ptr.has(e.pointerId)) return;
      ptr.delete(e.pointerId);
      if (!ptr.size && moved <= 6 && tapId) {
        ms = tapId;
        draw();
      }
    };
    sv.addEventListener("pointerup", up);
    sv.addEventListener("pointercancel", e => {
      ptr.delete(e.pointerId);
    });
  };
  const draw = () => {
    const sel = new Set((t.items || []).map(i => i.p + "|" + i.n));
    let inner;
    const W = t.mode === "w",
      segP = `<div class="seg" id="tpmode" style="margin-bottom:8px"><button data-v="p" class="${sm === "p" ? "on" : ""}">Miejsca</button><button data-v="h" class="${sm === "h" ? "on" : ""}">Szlaki</button></div>`;
    if (W) {
      const L = WINTER.R.filter(r => inC(r) && (!q || norm(r.n + " " + (r.c || "")).includes(norm(q))))
        .sort((a, b) => b.k - a.k)
        .slice(0, 40);
      inner =
        cSel(WINTER.R) +
        `<div class="fld"><input id="tpq" class="lin" type="search" placeholder="Szukaj ośrodka (np. Les 3 Vallées)…" value="${esc(q)}"></div>` +
        L.map(r => {
          const on = sel.has(r.id + "|" + r.n);
          return `<div class="frow"><span style="min-width:0">${flag((r.c || "").split(",")[0])} <b>${esc(r.n)}</b> <span class="small">${r.k} km</span></span><button class="btn sm tpa${on ? " on" : ""}" data-p="${esc(r.id)}" data-n="${esc(r.n)}">${on ? "✓ dodany" : "＋ Dodaj"}</button></div>`;
        }).join("");
    } else if (!pid && sm === "h") {
      const qq = norm(q),
        HL =
          qq.length < 2 && !cf && !po
            ? []
            : SUMMER.R.flatMap(r => (r.hikes || []).filter(h => !h.del).map(h => ({ r, h })))
                .filter(z => inC(z.r) && norm(z.h.n + " " + z.r.n).includes(qq))
                .slice(0, 60);
      inner =
        segP +
        cSel(SUMMER.R) +
        `<div class="fld"><input id="tpq" class="lin" type="search" placeholder="Szukaj szlaku (np. Morskie Oko)…" value="${esc(q)}"></div>` +
        (HL.length
          ? HL.map(({ r, h }) => {
              const on = sel.has(r.id + "|" + h.n);
              return `<div class="frow"><span style="min-width:0"><b>${esc(h.n)}</b><div class="small">${flag((r.c || "").split(",")[0])} ${esc(r.n)} · <span class="d${DIFF.indexOf(h.d)}">${esc(h.d)}</span></div></span><button class="btn sm tpa${on ? " on" : ""}" data-p="${esc(r.id)}" data-n="${esc(h.n)}">${on ? "✓ dodany" : "＋ Dodaj"}</button></div>`;
            }).join("")
          : `<div class="small" style="padding:6px 0">${qq.length < 2 ? "Wpisz nazwę szlaku." : "Brak takiego szlaku w bazie."}</div>`);
    } else if (!pid) {
      const L = SUMMER.R.filter(r => inC(r) && (!q || norm(r.n + " " + (r.c || "")).includes(norm(q)))).slice(0, 60);
      inner =
        segP +
        cSel(SUMMER.R) +
        `<div class="fld"><input id="tpq" class="lin" type="search" placeholder="Szukaj miejsca (np. Interlaken)…" value="${esc(q)}"></div>` +
        (window.WebGL2RenderingContext && !q
          ? [...new Set(t.items.map(i => i.p))]
              .filter(i => byIdS[i] && byIdS[i].hikes.some(onMap))
              .slice(0, 3)
              .map(i => `<button type="button" class="btn tp3d" data-id="${esc(i)}">${IC.mtn}${tr("Wybierz na mapie 3D")}: ${esc(byIdS[i].n)}</button>`)
              .join("")
          : "") +
        L.map(
          r =>
            `<div class="frow tpp" data-id="${esc(r.id)}" style="cursor:pointer"><span>${flag((r.c || "").split(",")[0])} ${esc(r.n)} <span class="small">${liveN(r)} celów</span></span><span>›</span></div>`
        ).join("");
    } else {
      const r = byIdS[pid];
      inner =
        `<button class="btn sm" id="tpback" style="margin-bottom:8px">← Inne miejsce</button>${window.WebGL2RenderingContext && r.hikes.some(onMap) ? `<button type="button" class="btn tp3d" data-id="${esc(r.id)}">${IC.mtn}${tr("Wybierz na mapie 3D")}</button>` : ""}<div class="small" style="font-weight:700;margin:0 0 6px">${esc(r.n)}</div>` +
        (r.hikes || [])
          .filter(h => !h.del)
          .map(h => {
            const on = sel.has(pid + "|" + h.n);
            return `<div class="frow"><span style="min-width:0"><b>${esc(h.n)}</b><div class="small"><span class="d${DIFF.indexOf(h.d)}">${esc(h.d)}</span></div></span><button class="btn sm tpa${on ? " on" : ""}" data-n="${esc(h.n)}">${on ? "✓ dodany" : "＋ Dodaj"}</button></div>`;
          })
          .join("");
    }
    const qn = q.trim().slice(0, 80),
      none = W
        ? !WINTER.R.some(r => norm(r.n + " " + (r.c || "")).includes(norm(q)))
        : !pid &&
          (sm === "h"
            ? !SUMMER.R.some(r => (r.hikes || []).some(h => !h.del && norm(h.n + " " + r.n).includes(norm(q))))
            : !SUMMER.R.some(r => norm(r.n + " " + (r.c || "")).includes(norm(q))));
    const miss =
      qn.length >= 2 && (none || (!W && !pid))
        ? `<div class="card" style="margin:10px 0;padding:10px 12px"><div style="font-size:var(--t15);margin-bottom:6px">${none ? "Nie ma „" + esc(qn) + "” w bazie." : "Nie znalazłeś tego, czego szukasz?"}</div><button class="btn pri" id="tcxadd" style="width:100%">＋ Dodaj „${esc(qn)}” jako własne</button><div class="small" style="margin-top:4px;opacity:.7">Trafi do planu jako tekst, bez mapy i pogody. Wyślę je też adminowi jako propozycję nowego miejsca.</div></div>`
        : "";
    ovBox().innerHTML = `<div class="card" style="max-height:85vh;overflow:auto;width:min(560px,94vw)"><h3>Dodaj ${W ? "ośrodki" : "szlaki"} do: ${esc(t.name || "wyjazdu")}</h3><div class="fld"><label>DODAWAJ DO</label><select id="tpday" class="sel"><option value="0">Do ustalenia (bez dnia)</option>${Array.from({ length: tripDays(t) }, (_, k) => `<option value="${k + 1}" ${day === k + 1 ? "selected" : ""}>Dzień ${k + 1}${dayDate(t.from, k + 1) ? " · " + dayDate(t.from, k + 1) : ""}</option>`).join("")}</select></div>${inner}${miss}<button class="btn" id="lclose" style="width:100%;margin-top:10px">Gotowe</button></div>`;
    $("lclose").onclick = () => {
      closeAccount();
      renderTrips();
    };
    if (mv && !pid) {
      const card = $("tpday").closest(".card");
      card.querySelectorAll(".frow").forEach(e => (e.style.display = "none"));
      const qf = $("tpq");
      (qf ? qf.closest(".fld") : $("tpc").closest(".fld")).insertAdjacentHTML("afterend", mapHtml(W, sel));
      mapBind();
    }
    {
      const pc = $("tppl");
      if (pc)
        pc.onchange = e => {
          po = e.target.checked;
          draw();
        };
    }
    {
      const mb = $("tpmap");
      if (mb)
        mb.onclick = () => {
          mv = !mv;
          ms = "";
          mvb = null;
          draw();
        };
    }
    $("tpday").onchange = e => {
      day = +e.target.value;
    };
    const addCustom = () => {
      const n = q.trim().slice(0, 80);
      if (!n) return;
      q = "";
      t.items = t.items || [];
      t.items.push(Object.assign({ p: "", n, day, custom: 1, at: Date.now() }, t.shared ? { by: meName() } : {}));
      if (store.mode === "sb" && store.sb && store.uid && !store.admin) {
        store.sb
          .from("suggestions")
          .insert({
            user_id: store.uid,
            username: (store.prof && store.prof.username) || store.name || "",
            mode: t.mode === "w" ? "w" : "s",
            name: n.slice(0, 120),
            country: "",
            note: ("z planu wyjazdu: " + (t.name || "")).slice(0, 200)
          })
          .then(
            () => {},
            () => {}
          );
      }
      tripSave();
      {
        const sc = $("v-wyjazdy"),
          st = sc.scrollTop;
        renderTrips();
        sc.scrollTop = st;
      }
      draw();
    };
    {
      const cx = $("tcxadd");
      if (cx) cx.onclick = addCustom;
    }
    {
      const cc = $("tpc");
      if (cc)
        cc.onchange = e => {
          cf = e.target.value;
          draw();
        };
    }
    const qi = $("tpq");
    if (qi) {
      qi.oninput = () => {
        q = qi.value;
        const pos = qi.selectionStart;
        draw();
        const n = $("tpq");
        n.focus();
        n.setSelectionRange(pos, pos);
      };
    }
    document.querySelectorAll(".tp3d").forEach(
      b =>
        (b.onclick = () =>
          trip3dPick(t, byIdS[b.dataset.id], day, () => {
            closeAccount();
            renderTrips();
          }))
    );
    document.querySelectorAll(".tpp").forEach(
      el =>
        (el.onclick = () => {
          pid = el.dataset.id;
          draw();
        })
    );
    {
      const sg = $("tpmode");
      if (sg)
        sg.onclick = e => {
          const b = e.target.closest("button");
          if (!b) return;
          sm = b.dataset.v;
          draw();
        };
    }
    const bk = $("tpback");
    if (bk)
      bk.onclick = () => {
        pid = "";
        draw();
      };
    document.querySelectorAll(".tpa").forEach(
      b =>
        (b.onclick = () => {
          const pp = b.dataset.p || pid,
            k = pp + "|" + b.dataset.n;
          t.items = t.items || [];
          if (t.items.some(i => i.p + "|" + i.n === k)) {
            t.items = t.items.filter(i => i.p + "|" + i.n !== k);
          } else t.items.push(Object.assign({ p: pp, n: b.dataset.n, day, at: Date.now() }, W ? { m: "w" } : {}, t.shared ? { by: meName() } : {}));
          tripSave();
          {
            const sc = $("v-wyjazdy"),
              st = sc.scrollTop;
            renderTrips();
            sc.scrollTop = st;
          }
          draw();
        })
    );
  };
  draw();
}
function openTripShare(t) {
  const owner = !t.shared || t.owner === store.uid;
  const draw = msg => {
    const members = t.shared ? t.members || [] : [],
      pend = t.shared ? SOC.outInv.filter(i => i.trip_id === t.id) : [],
      low = x => String(x).toLowerCase(),
      fr = SOC.friends.filter(f => !members.some(m => low(m) === f) && !pend.some(i => low(i.to_name) === f));
    const av = u =>
        `<span class="odav" style="--pc:${pc(u)}">${esc(
          String(u || "?")
            .charAt(0)
            .toUpperCase()
        )}</span>`,
      row = (u, extra, act) => `<div class="tmr">${av(u)}<span class="tmn">@${esc(u)}${extra ? `<small>${extra}</small>` : ""}</span>${act || ""}</div>`,
      link = t.shared && t.invite;
    ovBox().innerHTML = `<div class="card tmw ok-form" style="width:min(480px,94vw);max-height:88vh;overflow:auto"><h3>Uczestnicy</h3>
      <div class="tml">${row(t.shared ? t.owner_name : meName() || "ty", "", `<span class="small">właściciel</span>`)}${members.map(m => row(m, "", owner ? `<button type="button" class="tmq2 tmrm" data-u="${esc(m)}">Usuń</button>` : "")).join("")}${pend.map(i => row(i.to_name, "zaproszono, czeka na akceptację", owner ? `<button type="button" class="tmq2 tmcx" data-id="${esc(i.id)}">Anuluj</button>` : "")).join("")}</div>
      ${link ? `<button class="btn pri" id="tmlink">${IC.link} ${navigator.share ? "Wyślij link zaproszenia" : "Skopiuj link zaproszenia"}</button>` : ""}
      ${owner ? `<div class="odh">Zaproś po nazwie użytkownika</div><div class="tmadd"><input id="tmu" class="lin" placeholder="np. kropek" autocapitalize="off"><button class="btn${link ? "" : " pri"}" id="tmadd">Zaproś</button></div>${fr.length ? `<div class="odh">Obserwowani</div><div class="tmfr">${fr.map(f => `<button type="button" class="tmq" data-u="${esc(f)}">${av(f)}<span>@${esc(f)}</span><i>+</i></button>`).join("")}</div>` : ""}` : ""}
      <div class="small" id="tmm">${esc(msg || "")}</div><button class="btn" id="lclose">Zamknij</button></div>`;
    ovEkipa(
      t,
      [(t.shared ? t.owner_name : meName()) || "ty", ...members],
      pend.map(x => String(x.to_name))
    );
    $("lclose").onclick = () => {
      closeAccount();
      renderTrips();
    };
    const lk = $("tmlink");
    if (lk)
      lk.onclick = () =>
        shareLink(
          "Wyjazd „" + (t.name || "") + "”",
          "Dołącz do wyjazdu „" + (t.name || "") + "”:",
          location.origin + location.pathname + "#trip/" + t.id + "." + t.invite
        );
    const add = async u => {
      u = String(u || "")
        .trim()
        .toLowerCase()
        .replace(/^@/, "");
      const m = $("tmm");
      if (!meName()) {
        m.textContent = "Najpierw ustaw nazwę użytkownika w koncie.";
        return;
      }
      if (u.length < 2) {
        m.textContent = "Wpisz nazwę użytkownika.";
        return;
      }
      if (u === meName().toLowerCase()) {
        m.textContent = "To Ty.";
        return;
      }
      if ((t.members || []).some(x => String(x).toLowerCase() === u)) {
        m.textContent = "Już jest na liście.";
        return;
      }
      if (pend.some(i => String(i.to_name).toLowerCase() === u)) {
        m.textContent = "Już zaproszono tę osobę.";
        return;
      }
      m.textContent = "Wysyłam zaproszenie…";
      try {
        t = await tripInvite(t, u);
        await socLoad();
        draw("Wysłano zaproszenie do @" + u + " ✓");
      } catch (e) {
        const em = String((e && e.message) || e);
        m.textContent = SOCERR[em] || "Nie udało się (czy uruchomiłeś social.sql?): " + em.slice(0, 80);
      }
    };
    const ab = $("tmadd");
    if (ab) ab.onclick = () => add($("tmu").value);
    document.querySelectorAll(".tmq").forEach(b => (b.onclick = () => add(b.dataset.u)));
    document.querySelectorAll(".tmcx").forEach(
      b =>
        (b.onclick = async () => {
          b.disabled = true;
          await socAct("cancel_trip_invite", { iid: b.dataset.id });
          await socLoad();
          draw();
        })
    );
    document.querySelectorAll(".tmrm").forEach(
      b =>
        (b.onclick = async () => {
          const mem = (t.members || []).filter(x => x !== b.dataset.u);
          try {
            const up = await store.sb.from("shared_trips").update({ members: mem }).eq("id", t.id);
            if (up && up.error) throw up.error;
            t.members = mem;
            draw();
          } catch (e) {
            $("tmm").textContent = "Nie udało się.";
          }
        })
    );
  };
  SOC.ov = "share";
  SOC.shareRedraw = () => {
    if (document.activeElement && document.activeElement.id === "tmu") return;
    draw();
  };
  draw();
}
function pickTripFor(pid, hn) {
  const add = t => {
    t.items = t.items || [];
    if (!t.items.some(i => i.p === pid && i.n === hn)) t.items.push(Object.assign({ p: pid, n: hn, day: 0, at: Date.now() }, t.shared ? { by: meName() } : {}));
    tripSave();
    renderTrips();
  };
  ovBox().innerHTML = `<div class="card" style="width:min(460px,94vw)"><h3>Dodaj do wyjazdu</h3><div class="sub">${esc(hn)}</div>${allTrips()
    .map(
      x =>
        `<div class="frow tpk" data-id="${esc(x.id)}" style="cursor:pointer"><span>${esc(x.name || "Wyjazd")} <span class="small">${esc(tripRange(x))}</span></span><span>＋</span></div>`
    )
    .join(
      ""
    )}<button class="btn pri" id="tpnew" style="width:100%;margin-top:10px">＋ Nowy wyjazd z tym szlakiem</button><button class="btn" id="lclose" style="width:100%;margin-top:8px">Anuluj</button></div>`;
  $("lclose").onclick = closeAccount;
  document.querySelectorAll(".tpk").forEach(
    el =>
      (el.onclick = () => {
        add(allTrips().find(x => x.id === el.dataset.id));
        closeAccount();
        alert("Dodano do wyjazdu ✓");
      })
  );
  $("tpnew").onclick = () => {
    const x = { id: newTripId(), name: "Nowy wyjazd", from: "", to: "", note: "", items: [], dn: {}, costs: [], pack: [], cur: "zł", mode: MODE };
    TRIPS.unshift(x);
    add(x);
    closeAccount();
    tripOpen = x.id;
    show("wyjazdy");
  };
}
