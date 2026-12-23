/* === wyjazdy: renderTrips, renderPacks === */
function newTrip() {
  const x = { id: newTripId(), name: "Nowy wyjazd", from: "", to: "", note: "", items: [], dn: {}, costs: [], pack: [], cur: "zł", mode: MODE };
  TRIPS.unshift(x);
  tripOpen = x.id;
  tripSave();
  renderTrips();
  if (MODE === "w") pickTripBase(x);
  else openTripEdit(x);
}
/* zakładka otwartego wyjazdu: "p" Plan, "k" Koszty (na komputerze obie widać obok siebie). Zmiana nie rusza paska zakładek:
   póki pasek stoi pod okładką, przewinięcie zostaje; gdy jest przyklejony u góry, wraca miejsce, w którym zakładka była ostatnio */
let tripTab = "p";
const tripTabY = { p: 0, k: 0 };
function tripTabSet(v) {
  const c = document.querySelector("#trips .tcols"),
    sc = $("v-wyjazdy");
  if (tripTab !== v && c) {
    const top = $("tpc").offsetHeight,
      y = sc.scrollTop;
    tripTabY[tripTab] = y;
    tripTab = v;
    c.classList.toggle("kz", v === "k");
    c.querySelectorAll(".tkt button").forEach(b => {
      b.classList.toggle("on", b.dataset.k === v);
      b.setAttribute("aria-selected", b.dataset.k === v);
    });
    sc.scrollTop = y < top ? y : Math.max(top, tripTabY[v]);
  }
  tripTab = v;
}
/* „Dla kogo?” przy rzeczy do kupienia: „Wszyscy” albo wybrane osoby */
const forChips = ppl =>
  `<div class="fld fchs"><label>Dla kogo?</label><div><button type="button" class="btn sm fch pri" data-p="">Wszyscy</button>${ppl.map(q => `<button type="button" class="btn sm fch" data-p="${esc(q)}" style="--pc:${pc(q)}">@${esc(q)}</button>`).join("")}</div></div>`;
const forWire = root => {
  const L = [...root.querySelectorAll(".fch")];
  L.forEach(
    b =>
      (b.onclick = () => {
        if (b.dataset.p) b.classList.toggle("pri");
        else L.forEach(x => x.classList.remove("pri"));
        L[0].classList.toggle("pri", !L.some(x => x.dataset.p && x.classList.contains("pri")));
      })
  );
};
const forRead = (root, ppl) => {
  const L = [...root.querySelectorAll(".fch.pri")].map(b => b.dataset.p).filter(Boolean);
  return L.length && L.length < ppl.length ? L : undefined;
};
let tnOpen = ""; /* dzień („id|nr”), w którym latem pokazujemy puste pole notatki */
function renderTrips() {
  const box = $("trips");
  if (!box) return;
  updateFab();
  if (RO) {
    box.innerHTML = "";
    return;
  }
  const t = allTrips().find(x => x.id === tripOpen);
  const me = meName();
  const segH = `<div class="seg" id="tseg" style="margin-bottom:12px"><button data-s="trips" class="${tripsTab === "trips" ? "on" : ""}">Wyjazdy</button><button data-s="packs" class="${tripsTab === "packs" ? "on" : ""}">Pakowanie</button></div>`;
  const bindSeg = () => {
    const sg = $("tseg");
    if (sg)
      sg.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        tripsTab = b.dataset.s;
        packOpen = null;
        renderTrips();
      };
  };
  if (!t && tripsTab === "packs") {
    renderPacks(box, segH);
    bindSeg();
    return;
  }
  if (!t) {
    box.innerHTML =
      segH +
      `<div class="hint">${MODE === "w" ? "Planer wyjazdów narciarskich: rozłóż ośrodki na dni, dodaj notatki, koszty i pakowanie, a znajomi planują razem z Tobą." : "Planer górskich wyjazdów: zbierz szlaki, rozłóż je na dni, a znajomi mogą planować razem z Tobą."}</div>` +
      tripListHtml() +
      `<button class="btn" id="tnew" style="width:100%;margin-top:6px">＋ Nowy wyjazd</button>`;
    $("tnew").onclick = newTrip;
    box.querySelectorAll(".tripc").forEach(c => {
      c.onclick = () => openTrip(c.dataset.id);
      c.onkeydown = e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openTrip(c.dataset.id);
        }
      };
    });
    bindSeg();
    return;
  }
  t.items = t.items || [];
  t.costs = t.costs || [];
  t.pack = t.pack || [];
  t.settle = t.settle || [];
  t.shop = t.shop || [];
  t.dn = t.dn || {};
  t.dnb = t.dnb || {};
  t.cc = t.cc || [];
  t.rt = t.rt || {};
  t.rs = t.rs || {};
  t.rsvp = t.rsvp || {};
  const W = t.mode === "w",
    D = tripDays(t),
    base = tripBase(t),
    sc0 = box.dataset.tid === t.id ? $("v-wyjazdy").scrollTop : 0,
    open = [...cmOpen][0],
    pick = t.items[open] && !t.items[open].day ? open : -1, // wybrana propozycja: przy dniach „Wstaw tutaj”
    ppl = tripPeople(t),
    shared = t.shared && ppl.length > 1;
  pcAssign(ppl);
  const dayName = d => `${tr("Dzień")} ${d}${dayDate(t.from, d) ? ", " + dayDate(t.from, d) : ""}`;
  const facts = (it, r, h) => {
    if (it.custom) return "";
    if (!r) return tr("(miejsce usunięte)");
    if (it.m === "w")
      return [it.day && base && r !== base ? tr("inny ośrodek") : "", tr(r.k + " km tras"), r.e && !it.day ? tr("do " + r.e + " m") : ""]
        .filter(Boolean)
        .join(", ");
    if (!h) return tr("szlak nie jest już dostępny");
    const v = hikeHgt(r, h);
    return [v && !String(it.n).includes(v) ? v + " m" : "", h.d ? tr(h.d) : "", r.n].filter(Boolean).join(", ");
  };
  /* cel w dniu albo propozycja: dotknięcie rozwija resztę (pogoda, komentarze, zmiana dnia, usunięcie) */
  const row = (it, idx) => {
    const { r, h } = tripHike(it),
      v = votes(it),
      cm = it.cm || [],
      on = open === idx,
      my = (it.v || {})[me] || 0,
      isNew = t.shared && it.by && it.by !== me && it.at && it.at > tripPrev,
      last = !it.day && cm.length ? cm[cm.length - 1] : null,
      sub = last ? `${pn(last.u)}: „${esc(last.t)}”` : esc(facts(it, r, h)),
      vote = (d, n) =>
        `<button class="tvote${my === d ? " on" : ""}" data-ti="${idx}" data-v="${d}" aria-pressed="${my === d}" aria-label="${tr(d > 0 ? "Za" : "Przeciw")}: ${n}">${d > 0 ? IC.up : IC.down}${n || ""}</button>`,
      q = it.custom ? it.n : it.m === "w" ? it.n + " ośrodek narciarski" : it.n + " " + (r ? r.n : "") + " szlak";
    return `<div class="pit${on ? " on" : ""}" data-ti="${idx}"><div class="pith"><button class="pitb" data-ti="${idx}" aria-expanded="${on}"><b>${esc(it.n)}${isNew ? `<i class="pnew" title="${tr("nowe")}"></i>` : ""}</b>${sub ? `<small>${sub}</small>` : ""}</button>${it.day && cm.length ? `<span class="pcmn">${IC.chat}${cm.length}</span>` : ""}${shared && !it.day ? vote(1, v.up) : ""}<button class="thandle" title="Przeciągnij na inny dzień" aria-label="Przeciągnij">⠿</button></div>${
      on
        ? `<div class="pitx">${it.day && t.from && r && r.y != null ? `<div class="hwx" data-ti="${idx}"></div>` : ""}${last ? `<div class="pfx">${esc(facts(it, r, h))}</div>` : ""}${it.by ? `<div class="pfx"><span>${tr("dodał(a)")}</span> ${pn(it.by)}</div>` : ""}${cm.map((c, ci) => `<div class="pcom"><span><b>${pn(c.u)}</b> ${esc(c.t)}</span>${c.u === (me || "ja") ? `<button class="tcdel" data-ti="${idx}" data-c="${ci}" aria-label="Usuń komentarz">✕</button>` : ""}</div>`).join("")}${shared || cm.length ? `<div class="pcin"><input class="lin tcin" data-ti="${idx}" maxlength="300" placeholder="Napisz komentarz…"><button class="btn tcsend" data-ti="${idx}">Wyślij</button></div>` : ""}<div class="pact"><select class="sel tdaysel" data-ti="${idx}" aria-label="Wybierz dzień"><option value="0">${it.day ? "Do ustalenia" : "Wybierz dzień"}</option>${Array.from({ length: D }, (_, k) => `<option value="${k + 1}" ${it.day === k + 1 ? "selected" : ""}>${dayName(k + 1)}</option>`).join("")}</select>${shared ? (it.day ? vote(1, v.up) : "") + vote(-1, v.dn) : ""}<a class="pic" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(q)}" title="Szukaj w Google" aria-label="Szukaj w Google">${IC.srch}</a><button class="pic bad tdx" data-ti="${idx}" title="Usuń z wyjazdu" aria-label="Usuń z wyjazdu">${IC.trash}</button></div></div>`
        : ""
    }</div>`;
  };
  const body = Array.from({ length: D }, (_, k) => {
    const d = k + 1,
      all = t.items.map((it, idx) => ({ it, idx, r: tripHike(it).r })).filter(z => z.it.day === d),
      its = all.filter(z => !(base && z.r === base && !(z.it.cm || []).length && !Object.keys(z.it.v || {}).length)), // ośrodek wyjazdu jest na górze, nie powtarzamy go w dniach
      pl = [...new Set(all.map(z => z.r).filter(Boolean))],
      iso = dayISO(t.from, d),
      wx = pl.find(r => r.y != null) || base,
      note = t.dn[d] || "",
      add = tr(W ? "Inny ośrodek tego dnia" : "Dodaj do dnia");
    let far = 0;
    for (let i = 1; i < pl.length; i++) far = Math.max(far, km2(pl[i - 1], pl[i]));
    return `<div class="pday" data-d="${d}"><div class="pdnr" data-nt><b>${iso ? +iso.slice(8) : d}</b><small>${iso ? new Date(iso + "T12:00:00").toLocaleDateString(LOC(), { weekday: "short" }) : tr("dzień")}</small></div><div class="pdc">${its.map(z => row(z.it, z.idx)).join("")}${W || note || tnOpen === t.id + "|" + d ? `<textarea class="tdn" data-d="${d}" rows="1" maxlength="600" placeholder="Dodaj notatkę" aria-label="Notatka">${esc(note)}</textarea>` : ""}${!W && !its.length && pick < 0 ? `<button class="plnk tdaddb" data-d="${d}">Dodaj szlak</button>` : ""}${far > 40 ? `<div class="pwarn">${IC.warn} ${tr("Miejsca oddalone o ok. " + Math.round(far) + " km")}</div>` : ""}${wx && wx.y != null && iso ? `<div class="twx" data-d="${d}" data-y="${wx.y}" data-x="${wx.x}"></div>` : ""}</div>${pick >= 0 ? `<button class="btn pput" data-d="${d}">Wstaw tutaj</button>` : `${outForDay(t, d) ? outDayBtn(t, d) : ""}${W || its.length ? `<button class="pic tdaddb" data-d="${d}" title="${add}" aria-label="${add}">${IC.plus}</button>` : ""}`}</div>`;
  }).join("");
  const props = t.items
      .map((it, idx) => ({ it, idx }))
      .filter(z => !z.it.day)
      .sort((a, b) => (shared ? votes(b.it).sc - votes(a.it).sc : 0)),
    propHtml = `<section class="pday t0" data-d="0"><div class="ptdh"><h2>Do ustalenia</h2><button class="plnk" id="tprop">${IC.plus}<span>Zaproponuj</span></button></div>${props.map(z => row(z.it, z.idx)).join("")}</section>`;
  /* koszty */
  const cur = baseC(t),
    paid = {},
    owe = {},
    cvm = [];
  t.costs.forEach(c => {
    if (!c.cu) c.cu = cur;
    if (!(c.fr > 0) && cNorm(c.cu) !== cur) {
      const r = cRate(t, cNorm(c.cu));
      if (r) c.fr = r;
    }
  });
  const cv = c => {
    const v = convC(t, c);
    if (v == null) {
      if (!cvm.includes(cNorm(c.cu))) cvm.push(cNorm(c.cu));
      return 0;
    }
    return v;
  };
  ppl.forEach(p => {
    paid[p] = 0;
    owe[p] = 0;
  });
  t.costs.forEach(c => {
    const a = cv(c);
    paid[c.by] = (paid[c.by] || 0) + a;
    if (c.sh) {
      const ks = Object.keys(c.sh).filter(p => p in owe),
        sm = ks.reduce((q, p) => q + c.sh[p], 0) || 1;
      ks.forEach(p => {
        owe[p] = (owe[p] || 0) + (a * c.sh[p]) / sm;
      });
    } else {
      const sp = (c.sp && c.sp.length ? c.sp : ppl).filter(p => p in owe);
      sp.forEach(p => {
        owe[p] = (owe[p] || 0) + a / sp.length;
      });
    }
  });
  t.settle.forEach(z => {
    paid[z.from] = (paid[z.from] || 0) + z.a;
    paid[z.to] = (paid[z.to] || 0) - z.a;
    if (!(z.from in owe)) owe[z.from] = 0;
    if (!(z.to in owe)) owe[z.to] = 0;
  });
  const bal = ppl.map(p => [p, (paid[p] || 0) - (owe[p] || 0)]),
    cr = bal
      .filter(b => b[1] > 0.005)
      .map(b => [...b])
      .sort((a, b) => b[1] - a[1]),
    db = bal
      .filter(b => b[1] < -0.005)
      .map(b => [b[0], -b[1]])
      .sort((a, b) => b[1] - a[1]),
    xfer = [];
  {
    let i = 0,
      j = 0;
    while (i < db.length && j < cr.length) {
      const x = Math.min(db[i][1], cr[j][1]);
      xfer.push([db[i][0], cr[j][0], x]);
      db[i][1] -= x;
      cr[j][1] -= x;
      if (db[i][1] < 0.005) i++;
      if (cr[j][1] < 0.005) j++;
    }
  }
  const totalC = t.costs.reduce((s, c) => s + cv(c), 0);
  const lsg = k => {
    try {
      return localStorage.getItem(k + t.id) || "";
    } catch (e) {
      return "";
    }
  };
  const dk = (() => {
      const v = lsg("sht_dc_");
      return v && allC(t).includes(v) && cRate(t, v) ? v : cur;
    })(),
    dr = cRate(t, dk) || 1,
    dm = n => money(n / dr, dk);
  const curOpts = sel =>
    allC(t)
      .map(k => `<option value="${esc(k)}" ${k === sel ? "selected" : ""}>${esc(CSYM[k] && CSYM[k] !== k ? k + " · " + CSYM[k] : k)}</option>`)
      .join("");
  const cAmt = c => money(c.a, c.cu || cur);
  if (t.costs.some(c => cNorm(c.cu || cur) !== cur))
    fxRefresh(t).then(ch => {
      if (ch) {
        tripSave();
        rr();
      }
    });
  const fxDate = t.rd ? new Date(t.rd).toLocaleDateString(LOC(), { day: "numeric", month: "short" }) : "";
  const fxHtml = `<details class="kzd tfx"><summary>Waluty i kursy</summary>
    <div class="cegrid"><div class="fld"><label>WALUTA ROZLICZENIA</label><select id="fxbase" class="sel">${curOpts(cur)}</select></div><div class="fld"><label>Pokaż sumy w walucie</label><select id="fxtot" class="sel">${curOpts(dk)}</select></div></div>
    ${allC(t)
      .filter(k => k !== cur)
      .map(k => {
        const r = t.rt[k],
          man = t.rs[k] === "m",
          cust = !CBUILT.includes(k);
        return `<div class="kzi fxr"><span>1 ${esc(CSYM[k] || k)} =</span><input class="lin fxin" data-k="${esc(k)}" aria-label="Kurs" inputmode="decimal" value="${r ? esc(String(r).replace(".", ",")) : ""}" placeholder="kurs"><span>${esc(CSYM[cur] || cur)}</span><small${r ? "" : ' class="no"'}>${!r ? "brak kursu" : man ? "ręcznie" : "auto" + (fxDate ? " · " + fxDate : "")}</small>${man && !cust ? `<button class="plnk fxauto" data-k="${esc(k)}">↻ auto</button>` : ""}${cust ? `<button class="pic fxdel" data-k="${esc(k)}" aria-label="Usuń walutę" title="Usuń walutę">${IC.trash}</button>` : ""}</div>`;
      })
      .join("")}
    <button class="plnk" id="fxref">↻ Pobierz aktualne kursy</button>
    <div class="fld"><label>Własna waluta</label><div class="kzn"><input id="fxck" class="lin" placeholder="Kod (np. GBP)" maxlength="5"><input id="fxcr" class="lin" inputmode="decimal" placeholder="Kurs → ${esc(CSYM[cur] || cur)}"><button class="btn sm" id="fxca">Dodaj</button></div></div></details>`;
  const sgn = x => (x > 0.005 ? "+" : x < -0.005 ? "−" : "") + dm(Math.abs(x));
  const cdt = c => c.dt || (c.at ? new Date(c.at - new Date(c.at).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "");
  const dayLab = k => {
    if (!k) return "Bez daty";
    const n = dtNow().slice(0, 10),
      yd = new Date(Date.now() - 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    if (k === n) return "Dziś";
    if (k === yd) return "Wczoraj";
    const d = new Date(k + "T12:00:00");
    return isNaN(d) ? k : d.toLocaleDateString(LOC(), { weekday: "short", day: "numeric", month: "short" });
  };
  const cfEdit = c => {
    const spx = c.sp && c.sp.length ? c.sp : ppl,
      cc = cNorm(c.cu || cur),
      bs = CSYM[cur] || cur;
    return `<div class="card cedit"><div class="cedh"><span>Edytuj wydatek</span><button type="button" class="cedx" aria-label="Zamknij" title="Zamknij">✕</button></div>
      <div class="fld"><label>Co</label><input class="lin" id="cew" value="${esc(c.w)}" placeholder="Co" maxlength="80"></div>
      <div class="cegrid"><div class="fld"><label>Kwota</label><input class="lin" id="cea" inputmode="decimal" value="${esc(String(c.a).replace(".", ","))}" placeholder="Kwota"></div><div class="fld"><label>Waluta</label><select id="cecu" class="sel">${curOpts(cc)}</select></div></div>
      <div class="cegrid"><div class="fld"><label>Data i godzina</label><input id="cedt" type="datetime-local" class="lin" value="${esc(cdt(c) || dtNow())}" max="${dtNow()}"></div><div class="fld cefrw" ${cc === cur ? 'style="display:none"' : ""}><label>Kurs</label><input id="cefr" class="lin" inputmode="decimal" data-o="${c.fr > 0 ? c.fr : ""}" value="${c.fr > 0 ? esc(String(c.fr).replace(".", ",")) : ""}" placeholder="1 ${esc(cc)} = ? ${esc(bs)}"></div></div>
      ${shared ? `<div class="fld"><label>KTO ZAPŁACIŁ</label><select id="ceby" class="sel">${ppl.map(p => `<option value="${esc(p)}" ${p === c.by ? "selected" : ""}>@${esc(p)}</option>`).join("")}</select></div>${splitBlock("ce", ppl, p => spx.includes(p), "Dzielimy na:", c.sh)}` : ""}
      <div class="cebt"><button class="btn" id="cecancel">Anuluj</button><button class="btn pri" id="cesave" data-c="${esc(c.id)}">Zapisz</button></div></div>`;
  };
  const av = n =>
    `<span class="av" style="background:${pc(n)}">${esc(
      String(n || "?")
        .slice(0, 1)
        .toUpperCase()
    )}</span>`;
  const costRow = c => {
    const mine = (c.ad || c.by) === (me || "ja");
    if (costEditId === c.id && mine) return cfEdit(c);
    const fc = cNorm(c.cu || cur) !== cur,
      cvv = fc ? convC(t, c) : null;
    const chip = (x, a) => `<span>${pn(x)}${a ? " " + a : ""}</span>`,
      cu = c.cu || cur,
      who = c.sh ? Object.keys(c.sh) : c.sp && c.sp.length && c.sp.length < ppl.length ? c.sp : null,
      ex = (shared && who) || mine || (fc && cvv != null);
    const rate =
      c.fr > 0
        ? " · kurs " +
          String(Math.round(c.fr * 1e4) / 1e4).replace(".", ",") +
          (c.fd ? " z " + new Date(c.fd + "T12:00:00").toLocaleDateString(LOC(), { day: "numeric", month: "numeric" }) : "")
        : "";
    const tx = `<b>${esc(c.w)}</b>${shared ? `<small>${c.by === me ? tr("Ty") : "@" + esc(c.by)}, ${!who ? tr("po równo") : tr("dla") + " " + (who.length > 1 ? who.length + " " + tr("osób") : "@" + esc(who[0]))}${ex ? '<i class="cxch"></i>' : ""}</small>` : ""}`;
    return `${mine ? `<div class="swr"><div class="swa"><button class="swb tced" data-c="${esc(c.id)}">Edytuj</button><button class="swb bad tcdl" data-c="${esc(c.id)}">Usuń</button></div>` : ""}<div class="kzi kzx${mine ? " swc" : ""}" data-id="${esc(c.id)}"${ex ? " data-ex=1" : ""}>${shared ? av(c.by) : ""}${ex ? `<button type="button" class="kzm" aria-expanded="false">${tx}</button>` : `<div class="kzm">${tx}</div>`}<span class="kzv">${cAmt(c)}</span>${ex ? `<div class="kzo">${fc && cvv != null ? `<div>≈ ${dm(cvv)}${rate}</div>` : ""}${shared && who ? `<div class="kzw">${who.map(x => chip(x, c.sh && money(c.sh[x], cu))).join("")}</div>` : ""}${mine ? `<div class="kzb2"><button class="plnk tced" data-c="${esc(c.id)}">Edytuj</button><button class="plnk bad tcdl" data-c="${esc(c.id)}">Usuń</button></div>` : ""}</div>` : ""}</div>${mine ? "</div>" : ""}`;
  };
  const csorted = t.costs
    .map((c, i) => [c, i])
    .sort((a, b) => {
      const x = cdt(a[0]),
        y = cdt(b[0]);
      return x === y ? b[1] - a[1] : x < y ? 1 : -1;
    })
    .map(z => z[0]);
  let lastK = null;
  const listHtml = csorted
    .map(c => {
      const k = cdt(c).slice(0, 10);
      let h = "";
      if (k !== lastK) {
        lastK = k;
        h = `<div class="kzday">${esc(dayLab(k))}</div>`;
      }
      return h + costRow(c);
    })
    .join("");
  /* rozliczenie: najpierw Ty (suma i Twoje przelewy), potem przelewy między innymi */
  const myB = (bal.find(b => b[0] === me) || [0, 0])[1],
    pm = x => (x > 0.005 ? " pos" : x < -0.005 ? " neg" : ""),
    xrow = x => {
      const m = x[0] === me ? -1 : x[1] === me ? 1 : 0;
      return `<div class="kzi">${av(m < 0 ? x[1] : x[0])}<span class="kzm">${m ? `<b>${pn(m < 0 ? x[1] : x[0])}</b>` : `<b>${pn(x[0])} → ${pn(x[1])}</b>`}</span><span class="kzv${pm(m)}">${dm(x[2])}</span><button class="plnk tset" data-f="${esc(x[0])}" data-t="${esc(x[1])}" data-a="${Math.round(x[2] * 100) / 100}">Oddane</button></div>`;
    },
    isMy = x => x[0] === me || x[1] === me;
  const settHtml =
    shared && totalC
      ? `<section class="kzs kzr"><div class="kzh"><h2>${myB > 0.005 ? "Dostajesz" : myB < -0.005 ? "Oddajesz" : xfer.length ? "Nic nie oddajesz" : "Wszyscy są rozliczeni"}</h2>${Math.abs(myB) > 0.005 ? `<span class="kzv${pm(myB)}">${dm(Math.abs(myB))}</span>` : ""}</div>
      ${[...xfer.filter(isMy), ...xfer.filter(x => !isMy(x))].map(xrow).join("")}
      <details class="kzd cbd"><summary>Bilans każdej osoby</summary>${bal.map(b => `<div class="kzi">${av(b[0])}<span class="kzm"><b>${pn(b[0])}</b><small>${tr("zapłacił(a)")} ${dm(paid[b[0]] || 0)} · ${tr("udział")} ${dm(owe[b[0]] || 0)}</small></span><span class="kzv${pm(b[1])}">${sgn(b[1])}</span></div>`).join("")}</details>${
        t.settle.length
          ? `<details class="kzd csd"><summary>Rozliczone (${t.settle.length})</summary>${t.settle
              .slice()
              .reverse()
              .map(
                z =>
                  `<div class="kzi"><span class="kzm"><b>${pn(z.from)} → ${pn(z.to)}</b><small>${esc(new Date(z.at).toLocaleDateString(LOC(), { day: "numeric", month: "short" }))}</small></span><span class="kzv">${dm(z.a)}</span><button class="plnk tsundo" data-id="${esc(z.id)}">Cofnij</button></div>`
              )
              .join("")}</details>`
          : ""
      }</section>`
      : "";
  const costsHtml = `${settHtml}<section class="kzs kze"><div class="kzh"><h2>Wydatki</h2>${totalC ? `<span>${tr("razem")} ${dm(totalC)}</span>` : ""}</div>
    ${cvm.length ? `<div class="kzwarn">${IC.warn} Brak kursu: ${esc(cvm.join(", "))}. Te wydatki nie są wliczone do sum.</div>` : ""}
    ${listHtml}<button type="button" class="plnk" id="kadd">＋ Dodaj wydatek</button>
    ${fxHtml}</section>`;
  const shopHtml = `<section class="kzs kzb"><div class="kzh"><h2>Do kupienia</h2></div>${t.shop
    .map(x => {
      const c = x.cid && t.costs.find(z => z.id === x.cid),
        by = x.ok && shared && (c ? c.by : x.okby),
        sub = [shared && x.fo && x.fo.length ? tr("dla") + " " + x.fo.map(q => "@" + esc(q)).join(", ") : "", by ? tr("kupił(a)") + " @" + esc(by) : ""]
          .filter(Boolean)
          .join(" · ");
      return `<div class="kzi"><label class="kzm"><input type="checkbox" class="tsk" data-id="${esc(x.id)}" ${x.ok ? "checked" : ""}><span><b>${esc(x.n)}</b>${sub ? `<small>${sub}</small>` : ""}</span></label>${c ? `<span class="kzv">${cAmt(c)}</span>` : x.ok ? `<button class="plnk tshc" data-id="${esc(x.id)}">Do wydatków</button>` : ""}<button class="pic tskdl" data-id="${esc(x.id)}" aria-label="Usuń" title="Usuń">${IC.trash}</button></div>`;
    })
    .join("")}
    <div class="kzn"><input id="tsn" class="lin" maxlength="60" placeholder="np. makaron" aria-label="Do kupienia"><button class="btn sm" id="tsadd">Dodaj</button></div>${shared ? forChips(ppl) : ""}</section>`;
  const wh = tripWhen(t),
    rb = base && RATE.w[base.id];
  box.dataset.tid = t.id;
  box.innerHTML = `<div class="tcols${tripTab === "k" ? " kz" : ""}"><div class="tcol1">
    <div class="tpc" id="tpc"><div class="tpca"></div><button class="tpci" id="tback" aria-label="Wszystkie wyjazdy" title="Wszystkie wyjazdy">${IC.chev}</button><div class="tpct"><h1${(t.name || "").length > 20 ? ' class="lg"' : ""}>${esc(t.name || tr("Wyjazd"))}</h1>${t.from ? `<div>${esc(tripSpan(t))}</div>` : '<button id="tdates">Ustaw daty</button>'}</div><button class="tpci" id="tedit" aria-label="Zmień nazwę, daty i okładkę" title="Zmień nazwę, daty i okładkę">${IC.edit}</button>${wh.t ? `<div class="tpcw">${esc(wh.t)}</div>` : ""}${
      SBC && (store.authed || t.demo)
        ? `<button class="tpcp" id="tshare" aria-label="Uczestnicy" title="Uczestnicy">${
            t.shared
              ? ppl
                  .slice(0, ppl.length > 5 ? 4 : 5)
                  .map(av)
                  .join("") + (ppl.length > 5 ? `<span class="av">+${ppl.length - 4}</span>` : "")
              : `<span class="av">${IC.users}</span>`
          }</button>`
        : ""
    }</div>
    <div class="mtabs tkt" role="tablist">${[
      ["p", "Plan"],
      ["k", "Koszty"]
    ]
      .map(
        x => `<button type="button" role="tab" data-k="${x[0]}" class="${tripTab === x[0] ? "on" : ""}" aria-selected="${tripTab === x[0]}">${x[1]}</button>`
      )
      .join("")}</div>
    <div class="tplan">${W ? (base ? `<div class="tpr"><button class="tpro" aria-label="${esc(base.n)}">${odcHtml(base)}</button><div class="tprb"><button class="tprn"><span>${esc(base.n)}</span></button><div>${tr(base.k + " km tras")}${base.e ? ", " + tr("do " + base.e + " m") : ""}</div>${rb && rb.n ? `<div class="tprs">★ <b>${fmtAvg(rb.a)}</b> (${rb.n})</div>` : ""}</div><button class="plnk" id="tbase">Zmień</button></div>` : `<button class="btn tprw" id="tbase">${IC.ski} <span>Wybierz ośrodek</span></button>`) : ""}
    <div class="pdays">${body}</div>
    ${t.note ? `<button class="ptn" id="tnoteb" aria-label="Notatki">${IC.note}<span>${esc(t.note)}</span></button>` : ""}
    ${propHtml}
    </div></div><div class="tcol2"><div class="tc2a">${costsHtml}</div><div class="tc2b">${shopHtml}</div></div><div class="tacts">
    ${(() => {
      const auto = tripAuto(),
        man = actGet() === t.id,
        on = man || (auto && auto.id === t.id);
      return `<button class="btn" id="tics" style="width:100%;margin-top:14px">${IC.cal} <span>Kalendarz</span></button><div class="tcur">${man ? '<button class="btn tcurb on" id="tact">✓ Obecny wyjazd · Wyłącz</button>' : on ? '<button class="btn tcurb on" disabled>✓ Obecny wyjazd</button>' : '<button class="btn tcurb" id="tact">Ustaw obecny wyjazd</button>'}</div>`;
    })()}
    ${!RO ? `<button class="btn" id="tfin" style="width:100%;margin:10px 0 6px">${IC.flag} ${esc(tr(finBtnText(t)))}</button>` : ""}
    <button class="tdelall" id="tdelall" style="margin-top:4px"></button></div></div>`;
  const rr = anc => {
    window.__rrT = Date.now();
    const sc = $("v-wyjazdy"),
      st = sc.scrollTop,
      ae = anc ? box.querySelector(anc) : null,
      off = ae ? ae.getBoundingClientRect().top : 0,
      dl = () => [...box.querySelectorAll("details")],
      key = (x, a) => x.classList[0] + "#" + a.filter(y => y.classList[0] === x.classList[0]).indexOf(x),
      a0 = dl(),
      open = new Map(a0.map(x => [key(x, a0), x.open]));
    renderTrips();
    const a1 = dl();
    a1.forEach(x => {
      const k = key(x, a1);
      if (open.has(k)) x.open = open.get(k);
    });
    sc.scrollTop = st;
    if (anc) {
      const ne = box.querySelector(anc);
      if (ne) sc.scrollTop += ne.getBoundingClientRect().top - off;
    }
    const keep = sc.scrollTop;
    requestAnimationFrame(() => {
      if (Math.abs(sc.scrollTop - keep) > 2) sc.scrollTop = keep;
    });
  };
  {
    const fb = $("tfin");
    if (fb) fb.onclick = () => finishTrip(t);
    const ta = $("tact");
    if (ta)
      ta.onclick = () => {
        actSet(actGet() === t.id ? "" : t.id);
        renderTrips();
        updateFab();
        toast(actGet() === t.id ? "Obecny wyjazd: " + (t.name || "wyjazd") : "Wyłączono");
      };
  }
  $("tback").onclick = () => {
    tripOpen = null;
    renderTrips();
  };
  box.querySelectorAll(".tkt button").forEach(b => (b.onclick = () => tripTabSet(b.dataset.k)));
  $("tedit").onclick = () => openTripEdit(t);
  ["tdates", "tnoteb"].forEach(i => $(i) && ($(i).onclick = () => openTripEdit(t)));
  $("tprop").onclick = () => openTripPicker(t, "", 0);
  tripArt(t, $("tpc"));
  odcFill(box);
  box.querySelectorAll(".tpro,.tprn").forEach(b => (b.onclick = () => openSheet(base.id)));
  box.querySelectorAll(".pitb").forEach(
    b =>
      (b.onclick = () => {
        const i = +b.dataset.ti,
          was = cmOpen.has(i);
        cmOpen.clear();
        if (!was) cmOpen.add(i);
        rr('.pitb[data-ti="' + i + '"]');
      })
  );
  box.querySelectorAll(".pput").forEach(
    b =>
      (b.onclick = () => {
        t.items[pick].day = +b.dataset.d;
        cmOpen.clear();
        tripSave();
        rr('.pday[data-d="' + b.dataset.d + '"]');
      })
  );
  {
    const fit = a => {
      a.style.height = "";
      a.style.height = Math.max(44, a.scrollHeight) + "px";
    };
    box.querySelectorAll(".tdn").forEach(a => {
      if (a.value) fit(a);
      a.oninput = () => fit(a);
    });
  }
  $("v-wyjazdy").scrollTop = sc0;
  box.querySelectorAll(".tdaysel").forEach(
    s2 =>
      (s2.onchange = () => {
        t.items[+s2.dataset.ti].day = +s2.value;
        cmOpen.clear();
        tripSave();
        rr();
      })
  );
  box.querySelectorAll(".tdx[data-ti]").forEach(
    b =>
      (b.onclick = () => {
        t.items.splice(+b.dataset.ti, 1);
        cmOpen.clear();
        tripSave();
        rr();
      })
  );
  box.querySelectorAll(".tvote").forEach(
    b =>
      (b.onclick = () => {
        if (!me) {
          alert("Ustaw nazwę użytkownika w koncie, żeby głosować.");
          return;
        }
        const it = t.items[+b.dataset.ti],
          val = +b.dataset.v;
        it.v = it.v || {};
        if (it.v[me] === val) delete it.v[me];
        else it.v[me] = val;
        tripSave();
        rr('.pitb[data-ti="' + b.dataset.ti + '"]');
      })
  );
  box.querySelectorAll(".tcsend").forEach(
    b =>
      (b.onclick = () => {
        const i = +b.dataset.ti,
          inp = box.querySelector('.tcin[data-ti="' + i + '"]'),
          tx = inp.value.trim().slice(0, 300);
        if (!tx) return;
        const it = t.items[i];
        it.cm = it.cm || [];
        it.cm.push({ u: me || "ja", t: tx, at: Date.now() });
        tripSave();
        rr();
      })
  );
  box.querySelectorAll(".tcdel").forEach(
    b =>
      (b.onclick = () => {
        const it = t.items[+b.dataset.ti];
        it.cm.splice(+b.dataset.c, 1);
        tripSave();
        rr();
      })
  );
  box.querySelectorAll(".tdn").forEach(a => {
    a.onchange = () => {
      const v = a.value.slice(0, 600);
      if (v.trim()) {
        t.dn[a.dataset.d] = v;
        if (t.shared) t.dnb[a.dataset.d] = me;
      } else {
        delete t.dn[a.dataset.d];
        delete t.dnb[a.dataset.d];
      }
      tripSave();
      if (t.shared) rr();
    };
  });
  /* koszty */
  splitWire(box, b => {
    const k = b.dataset.k,
      el = k === "ce" ? $("cea") : null;
    return parseFloat(String(el ? el.value : "").replace(",", "."));
  });
  $("kadd").onclick = () => openQuickCost({ id: 1, tid: t.id });
  {
    const sec = box.querySelector(".kzb"),
      inp = $("tsn"),
      addShop = () => {
        const n = inp.value.trim().slice(0, 60);
        if (!n || t.shop.some(x => x.n.toLowerCase() === n.toLowerCase())) return;
        t.shop.push({ id: newTripId(), n, by: me || "ja", ok: false, fo: shared ? forRead(sec, ppl) : undefined });
        tripSave();
        rr();
      };
    forWire(sec);
    inp.oninput = () => sec.classList.toggle("ty", !!inp.value.trim()); // „Dla kogo?” dopiero, gdy coś się wpisuje
    $("tsadd").onclick = addShop;
    inp.onkeydown = e => {
      if (e.key === "Enter") addShop();
    };
  }
  box.querySelectorAll(".tsk").forEach(
    b =>
      (b.onchange = () => {
        const x = t.shop.find(z => z.id === b.dataset.id);
        if (!x) return;
        x.ok = b.checked;
        x.okby = b.checked ? me || "ja" : undefined;
        tripSave();
        rr();
      })
  );
  box.querySelectorAll(".tshc").forEach(
    b =>
      (b.onclick = () => {
        const x = t.shop.find(z => z.id === b.dataset.id);
        if (x) openQuickCost({ id: 1, tid: t.id, w: x.n, by: ppl.includes(x.okby) ? x.okby : me, sp: x.fo && x.fo.length ? x.fo : null, shop: x.id });
      })
  );
  box.querySelectorAll(".tskdl").forEach(
    b =>
      (b.onclick = () => {
        t.shop = t.shop.filter(z => z.id !== b.dataset.id);
        tripSave();
        rr();
      })
  );
  {
    const fxd = () => {
      tripSave();
      rr(".tfx");
    };
    const setBase = v => {
      const nb = cNorm(v),
        ob = cur;
      if (nb === ob) return;
      const rn = cRate(t, nb);
      if (!(rn > 0)) {
        alert("Najpierw ustaw kurs tej waluty.");
        rr();
        return;
      }
      const nrt = {};
      allC(t).forEach(k => {
        const r = cRate(t, k);
        if (r > 0 && k !== nb) nrt[k] = Math.round((r / rn) * 1e6) / 1e6;
      });
      t.costs.forEach(c => {
        if (!c.cu) c.cu = ob;
        if (cNorm(c.cu) === nb) delete c.fr;
        else if (c.fr > 0) c.fr = Math.round((c.fr / rn) * 1e6) / 1e6;
        else if (cNorm(c.cu) === ob) c.fr = nrt[ob];
      });
      const ro = nrt[ob];
      t.settle.forEach(z => {
        z.a = Math.round(z.a * ro * 100) / 100;
      });
      t.rt = nrt;
      t.cur = nb;
      t.rd = 0;
      fxd();
    };
    {
      const e = $("fxbase");
      if (e) e.onchange = () => setBase(e.value);
      const d = $("fxtot");
      if (d)
        d.onchange = () => {
          try {
            localStorage.setItem("sht_dc_" + t.id, d.value);
          } catch (x) {}
          rr("#fxtot");
        };
    }
    box.querySelectorAll(".fxin").forEach(
      i =>
        (i.onchange = () => {
          const v = parseFloat(String(i.value).replace(",", "."));
          if (!(v > 0)) {
            rr();
            return;
          }
          t.rt[i.dataset.k] = v;
          t.rs[i.dataset.k] = "m";
          fxd();
        })
    );
    box.querySelectorAll(".fxauto").forEach(
      b =>
        (b.onclick = async () => {
          delete t.rs[b.dataset.k];
          const ok = await fxRefresh(t, true);
          if (!ok) {
            t.rs[b.dataset.k] = "m";
            alert("Nie udało się pobrać kursów. Zostaje kurs ręczny.");
          }
          fxd();
        })
    );
    box.querySelectorAll(".fxdel").forEach(
      b =>
        (b.onclick = () => {
          const k = b.dataset.k;
          if (t.costs.some(c => cNorm(c.cu || cur) === k)) {
            alert("Ta waluta jest użyta w wydatkach.");
            return;
          }
          t.cc = t.cc.filter(z => z !== k);
          delete t.rt[k];
          delete t.rs[k];
          fxd();
        })
    );
    const fr = $("fxref");
    if (fr)
      fr.onclick = async () => {
        fr.disabled = true;
        const was = { ...t.rs };
        CBUILT.forEach(k => delete t.rs[k]);
        const ok = await fxRefresh(t, true);
        if (!ok) {
          t.rs = was;
          fr.disabled = false;
        }
        if (!ok) alert("Nie udało się pobrać kursów. Możesz wpisać je ręcznie.");
        fxd();
      };
    const fa = $("fxca");
    if (fa)
      fa.onclick = () => {
        const k = cNorm($("fxck").value).replace(/[^A-Z0-9]/g, ""),
          v = parseFloat(String($("fxcr").value).replace(",", "."));
        if (!k || !(v > 0)) {
          alert("Podaj kod waluty i kurs.");
          return;
        }
        if (allC(t).includes(k)) {
          alert("Taka waluta już jest.");
          return;
        }
        t.cc.push(k);
        t.rt[k] = v;
        t.rs[k] = "m";
        fxd();
      };
  }
  box.querySelectorAll(".tset").forEach(
    b =>
      (b.onclick = () => {
        const a = parseFloat(b.dataset.a);
        if (!(a > 0)) return;
        t.settle.push({ id: newTripId(), from: b.dataset.f, to: b.dataset.t, a, by: me || "ja", at: Date.now() });
        tripSave();
        rr();
      })
  );
  box.querySelectorAll(".tsundo").forEach(
    b =>
      (b.onclick = () => {
        t.settle = t.settle.filter(z => z.id !== b.dataset.id);
        tripSave();
        rr();
      })
  );
  box.querySelectorAll(".swc").forEach(el => {
    const W = 150,
      ac = el.previousElementSibling;
    let x0 = 0,
      y0 = 0,
      dx = 0,
      on = false,
      drag = false,
      open = false,
      ld = 0;
    el.onpointerdown = e => {
      x0 = e.clientX;
      y0 = e.clientY;
      dx = 0;
      drag = false;
      on = true;
    };
    el.onpointermove = e => {
      if (!on) return;
      const ax = e.clientX - x0,
        ay = e.clientY - y0;
      if (!drag) {
        if (Math.abs(ax) > 10 && Math.abs(ax) > Math.abs(ay) * 1.5) {
          drag = true;
          try {
            el.setPointerCapture(e.pointerId);
          } catch (x) {}
          el.style.transition = "none";
        } else {
          if (Math.abs(ay) > 10) on = false;
          return;
        }
      }
      dx = Math.max(-W, Math.min(0, (open ? -W : 0) + ax));
      el.style.transform = "translateX(" + dx + "px)";
      if (ac) ac.style.opacity = Math.min(1, -dx / 50);
    };
    const end = () => {
      if (!on) return;
      on = false;
      if (!drag) return;
      drag = false;
      ld = Date.now();
      el.style.transition = "";
      open = dx < -W / 2;
      el.style.transform = open ? "translateX(" + -W + "px)" : "";
      if (ac) ac.style.opacity = open ? 1 : 0;
    };
    el.onpointerup = end;
    el.onpointercancel = end;
    el.addEventListener(
      "click",
      e => {
        if (Date.now() - ld < 400) {
          e.stopPropagation();
          e.preventDefault();
          return;
        }
        if (open) {
          open = false;
          el.style.transform = "";
          if (ac) ac.style.opacity = 0;
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true
    );
  });
  box.querySelectorAll(".kzx[data-ex]").forEach(el =>
    el.addEventListener("click", e => {
      if (e.target.closest("button:not(.kzm),a,select,input")) return;
      el.querySelector(".kzm").setAttribute("aria-expanded", el.classList.toggle("open"));
    })
  );
  box.querySelectorAll(".tced").forEach(
    b =>
      (b.onclick = () => {
        costEditId = b.dataset.c;
        rr();
      })
  );
  {
    const ec = $("cecu");
    if (ec)
      ec.onchange = () => {
        const nc = cNorm(ec.value),
          w = box.querySelector(".cefrw"),
          f = $("cefr");
        if (w) w.style.display = nc === cur ? "none" : "";
        if (f) {
          f.value = "";
          f.placeholder = "auto · 1 " + nc + " = ? " + (CSYM[cur] || cur);
        }
      };
  }
  {
    const cc = $("cecancel"),
      cx2 = box.querySelector(".cedx"),
      clo = () => {
        costEditId = null;
        rr();
      };
    if (cx2) cx2.onclick = clo;
    if (window.__cedEsc) {
      document.removeEventListener("keydown", window.__cedEsc);
      window.__cedEsc = null;
    }
    if (costEditId) {
      window.__cedEsc = e => {
        if (e.key !== "Escape") return;
        document.removeEventListener("keydown", window.__cedEsc);
        window.__cedEsc = null;
        if (costEditId) clo();
      };
      document.addEventListener("keydown", window.__cedEsc);
    }
    if (cc) cc.onclick = clo;
    const cs = $("cesave");
    if (cs)
      cs.onclick = async () => {
        const c = t.costs.find(x => x.id === cs.dataset.c);
        if (!c || (c.ad || c.by) !== (me || "ja")) return;
        const w = $("cew").value.trim().slice(0, 80),
          a = parseFloat(String($("cea").value).replace(",", "."));
        if (!w || !(a > 0)) {
          alert("Wpisz, co to było, i kwotę.");
          return;
        }
        c.w = w;
        c.a = a;
        if ($("cecu")) {
          const nc = cNorm($("cecu").value),
            fv = parseFloat(String($("cefr").value).replace(",", ".")),
            same = String($("cefr").dataset.o) === String(fv);
          if (nc === cur) delete c.fr;
          else {
            const ndt = ($("cedt") && $("cedt").value) || c.dt || "",
              chg = nc !== cNorm(c.cu || cur) || ndt.slice(0, 10) !== String(c.dt || "").slice(0, 10);
            if (fv > 0 && !(chg && same)) {
              c.fr = fv;
              if (!same) delete c.fd;
            } else {
              const fx = await fxAt(t, nc, ndt);
              if (fx.fr) {
                c.fr = fx.fr;
                if (fx.fd) c.fd = fx.fd;
                else delete c.fd;
              } else delete c.fr;
              if (fx.fail) toast("Nie udało się pobrać kursu z tego dnia, użyto bieżącego");
            }
          }
          c.cu = nc;
        }
        if ($("cedt") && $("cedt").value) c.dt = $("cedt").value;
        if (shared) {
          c.by = ($("ceby") && $("ceby").value) || c.by;
          const sr = splitRead(box.querySelector('.spblk[data-k="ce"]'), a);
          if (sr.err) {
            alert(sr.err);
            return;
          }
          const sp = sr.sp;
          if (!sp.length) {
            alert("Zaznacz, na kogo dzielimy.");
            return;
          }
          c.sp = sr.sh || sp.length < ppl.length ? sp : null;
          if (sr.sh) c.sh = sr.sh;
          else delete c.sh;
        }
        costEditId = null;
        tripSave();
        rr();
      };
  }
  box.querySelectorAll(".tcdl").forEach(
    b =>
      (b.onclick = () => {
        const c = t.costs.find(x => x.id === b.dataset.c);
        if (!c || (c.ad || c.by) !== (me || "ja")) return;
        const ix = t.costs.indexOf(c);
        t.costs.splice(ix, 1);
        tripSave();
        rr();
        toastUndo("Usunięto wydatek", () => {
          if (!t.costs.includes(c)) {
            t.costs.splice(Math.min(ix, t.costs.length), 0, c);
            tripSave();
            rr();
          }
        });
      })
  );
  /* pakowanie */
  /* akcje */
  box.querySelectorAll(".tdaddb").forEach(b => (b.onclick = () => openTripAdd(t, +b.dataset.d)));
  box.querySelectorAll(".tdout").forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        const o = outForDay(t, +b.dataset.d);
        if (o) outOpen(o);
        else outFromTrip(t, +b.dataset.d);
      })
  );
  if (outOn() && !OUT.loaded && !OUT.tripTried) {
    OUT.tripTried = true;
    loadOutings().then(() => {
      if ($("v-wyjazdy").classList.contains("on") && OUT.loaded) renderTrips();
    });
  }
  if (!W && !HGT)
    hgtLoad().then(j => {
      if (Object.keys(j).length && tripOpen === t.id && $("tpc") && !box.contains(document.activeElement)) rr();
    });
  $("tics").onclick = () => tripICS(t);
  {
    const sb = $("tshare");
    if (sb) sb.onclick = () => openTripShare(t);
  }
  $("tdelall").textContent = t.shared && t.owner !== store.uid ? "Opuść wyjazd" : "Usuń cały wyjazd";
  $("tdelall").onclick = async () => {
    if (
      !(await appCode(
        (t.shared && t.owner !== store.uid ? "Opuścić wyjazd „" : "Usunąć cały wyjazd „") +
          (t.name || "") +
          "”?" +
          (t.shared && t.owner === store.uid ? " Zniknie też u uczestników." : ""),
        "12345"
      ))
    )
      return;
    if (t.shared) {
      try {
        const r =
          t.owner === store.uid
            ? await store.sb.from("shared_trips").delete().eq("id", t.id)
            : await store.sb
                .from("shared_trips")
                .update({ members: (t.members || []).filter(m => m !== meName()) })
                .eq("id", t.id);
        if (r && r.error) throw r.error;
        SHT = SHT.filter(x => x !== t);
      } catch (e) {
        alert("Nie udało się: " + String((e && e.message) || e).slice(0, 90));
        return;
      }
    } else TRIPS = TRIPS.filter(x => x !== t);
    tripOpen = null;
    tripSave();
    renderTrips();
  };
  bindTripDrag(box, t, rr);
  /* pogoda */
  box.querySelectorAll(".twx").forEach(el => tripWx(el, t));
  if ($("tbase")) $("tbase").onclick = () => pickTripBase(t);
  box.querySelectorAll(".hwx").forEach(async el => {
    const it = t.items[+el.dataset.ti],
      hk = it && tripHike(it),
      r = hk && hk.r,
      iso = it && dayISO(t.from, it.day);
    if (!r || r.y == null || !iso) return;
    const fmt = w => {
      const bad = !w.est && (w.c >= 95 || w.p >= 60 || w.w >= 50),
        pr = w.est ? (w.mm != null ? "opady " + w.mm + " mm" : "") : "opady " + (w.p == null ? "?" : w.p) + "%";
      return `${WXI(w.c)} ${Math.round(w.lo)}–${Math.round(w.hi)}°C${pr ? " · " + pr : ""} · wiatr ${Math.round(w.w)} km/h${bad ? ` <span style="color:var(--warn)">${IC.warn} ${w.c >= 95 ? "ryzyko burzy" : w.p >= 60 ? "duże ryzyko deszczu" : "silny wiatr"}</span>` : ""}`;
    };
    const w = await wxFor(+r.y, +r.x, iso);
    if (!el.isConnected) return;
    if (!w) {
      const df = (new Date(iso + "T12:00:00") - new Date()) / 864e5;
      el.innerHTML = df < -1 ? "" : `<span>Pogoda: brak danych</span>`;
      return;
    }
    const tm = hk.h && ((hk.h.n || "") + " " + (hk.h.o || "")).match(/(\d[\d ]{2,4})\s*m\b/),
      tel = tm ? parseInt(tm[1].replace(/\s/g, ""), 10) : 0;
    const note = w.est ? ` <span>(rok temu, prognoza dopiero ~2 tyg. przed)</span>` : "";
    if (tel >= 1000 && w.el != null && tel - w.el > 400 && tel < 6000) {
      const wt = await wxFor(+r.y, +r.x, iso, tel);
      if (!el.isConnected) return;
      if (wt) {
        el.innerHTML = `<div><b>Dół</b> (${Math.round(w.el)} m): ${fmt(w)}</div><div><b>Góra</b> (${tel} m): ${fmt(wt)}</div>${note}`;
        return;
      }
    }
    el.innerHTML = fmt(w) + note;
  });
}
let PKNEW = false;
const PACK_ORDER = () => (MODE === "w" ? ["ski", "zima", "lato"] : ["lato", "zima", "ski"]);
function renderPacks(box, segH) {
  const save = () => scheduleSave(),
    p = PACKS.find(x => x.id === packOpen),
    rr = () => {
      const st = $("v-wyjazdy").scrollTop;
      renderTrips();
      $("v-wyjazdy").scrollTop = st;
    };
  const fresh = (name, items, kind) => {
    const x = { id: newTripId(), mode: MODE, name, items };
    if (kind) x.kind = kind;
    PACKS.unshift(x);
    packOpen = x.id;
    PKNEW = false;
    save();
    renderTrips();
    $("v-wyjazdy").scrollTop = 0;
  };
  const copyItems = src => (src || []).map(i => ({ id: newTripId(), n: i.n, ok: false }));
  const defName = () => tr(MODE === "w" ? "Pakowanie na narty" : "Pakowanie w góry");
  if (!p) {
    const mine = PACKS.filter(x => (x.mode || "s") === MODE),
      lists = mine.filter(x => !x.tpl),
      tpls = mine.filter(x => x.tpl);
    const card = x => {
      const n = (x.items || []).length,
        k = (x.items || []).filter(i => i.ok).length;
      return x.tpl
        ? `<div class="card pkc pktpl" data-id="${esc(x.id)}"><h3>${esc(x.name || "Szablon")}</h3><div class="small">${n} ${tr(plur(n, "rzecz", "rzeczy", "rzeczy"))}</div></div>`
        : `<div class="card pkc" data-id="${esc(x.id)}"><h3>${esc(x.name || "Lista")}</h3><div class="small">${k} / ${n} ${tr("spakowane")}${n && k === n ? " ✓" : ""}</div><div class="bar" style="margin-top:6px"><i class="${n && k === n ? "full" : ""}" style="width:${n ? (100 * k) / n : 0}%"></i></div></div>`;
    };
    box.innerHTML =
      segH +
      `<div class="hint">Listy rzeczy do zabrania ${MODE === "w" ? "na narty" : "w góry"}. Działają osobno od wyjazdów, więc możesz odhaczać to, co już spakowałeś, bez planowania trasy.</div>` +
      (lists.length ? lists.map(card).join("") : `<div class="empty">Nie masz jeszcze żadnej listy.</div>`) +
      (PKNEW
        ? `<div class="card pkpick"><div class="pkph"><b>Nowa lista</b><button type="button" class="pkpx" id="pkpx" aria-label="Zamknij">✕</button></div>
        ${tpls.map(x => `<button type="button" class="pkopt" data-tpl="${esc(x.id)}"><b>${esc(x.name || "Szablon")}</b><span>z szablonu · ${(x.items || []).length} ${tr(plur((x.items || []).length, "rzecz", "rzeczy", "rzeczy"))}</span></button>`).join("")}
        <button type="button" class="pkopt" id="pkone"><b>Jednorazowa, pusta</b><span>nie zapisuje się jako szablon</span></button>
        ${PACK_ORDER()
          .map(
            k =>
              `<button type="button" class="pkopt" data-pre="${k}"><b>${tr(PACK_PRESETS[k].name)}</b><span>gotowa lista · ${PACK_PRESETS[k].items.length} ${tr(plur(PACK_PRESETS[k].items.length, "rzecz", "rzeczy", "rzeczy"))}</span></button>`
          )
          .join("")}</div>`
        : `<button class="btn pri" id="pknew0" style="width:100%;margin-top:6px">＋ Nowa lista</button>`) +
      `<div class="pksec">Moje szablony</div>` +
      (tpls.length ? tpls.map(card).join("") : `<div class="small pkhint">Szablon to gotowy zestaw rzeczy, który wybierzesz przy każdej nowej liście.</div>`) +
      `<button class="btn" id="pktnew" style="width:100%;margin-top:6px">＋ Nowy szablon</button>`;
    if ($("pknew0"))
      $("pknew0").onclick = () => {
        PKNEW = true;
        rr();
      };
    if ($("pkpx"))
      $("pkpx").onclick = () => {
        PKNEW = false;
        rr();
      };
    if ($("pkone")) $("pkone").onclick = () => fresh(defName(), []);
    box.querySelectorAll(".pkopt[data-pre]").forEach(
      b =>
        (b.onclick = () => {
          const k = b.dataset.pre;
          fresh(
            tr(PACK_PRESETS[k].name),
            PACK_PRESETS[k].items.map(n => ({ id: newTripId(), n, ok: false })),
            k
          );
        })
    );
    box.querySelectorAll(".pkopt[data-tpl]").forEach(
      b =>
        (b.onclick = () => {
          const x = PACKS.find(z => z.id === b.dataset.tpl);
          if (x) fresh(x.name, copyItems(x.items));
        })
    );
    $("pktnew").onclick = () => {
      const x = { id: newTripId(), mode: MODE, name: tr("Mój szablon"), items: [], tpl: true };
      PACKS.unshift(x);
      packOpen = x.id;
      PKNEW = false;
      save();
      renderTrips();
      $("v-wyjazdy").scrollTop = 0;
    };
    box.querySelectorAll(".pkc").forEach(
      c =>
        (c.onclick = () => {
          packOpen = c.dataset.id;
          PKNEW = false;
          renderTrips();
          $("v-wyjazdy").scrollTop = 0;
        })
    );
    return;
  }
  p.items = p.items || [];
  const n = p.items.length,
    k = p.items.filter(i => i.ok).length;
  box.innerHTML = `<button class="btn sm" id="pkback" style="margin-bottom:10px">← Wszystkie listy</button>
    <div class="card"><div class="fld"><label>${p.tpl ? "NAZWA SZABLONU" : "NAZWA LISTY"}</label><input id="pkname" class="lin" value="${esc(p.name || "")}"></div>${p.tpl ? `<div class="small">Szablon: dodaj rzeczy, które zwykle zabierasz.</div>` : `<div class="small">${k} / ${n} ${tr("spakowane")}${n && k === n ? " ✓" : ""}</div><div class="bar" style="margin-top:6px"><i class="${n && k === n ? "full" : ""}" style="width:${n ? (100 * k) / n : 0}%"></i></div>`}</div>
    ${p.items.map(x => (p.tpl ? `<div class="frow"><span style="flex:1;min-width:0;padding:6px 0">${esc(x.n)}</span><button class="tdel pkdl" data-id="${esc(x.id)}" title="Usuń">${IC.trash}</button></div>` : `<div class="frow"><label style="display:flex;gap:10px;align-items:center;min-width:0;flex:1;padding:4px 0"><input type="checkbox" class="pki" data-id="${esc(x.id)}" ${x.ok ? "checked" : ""} style="width:20px;height:20px"> <span style="${x.ok ? "text-decoration:line-through;opacity:.55" : ""}">${esc(x.n)}</span></label><button class="tdel pkdl" data-id="${esc(x.id)}" title="Usuń">${IC.trash}</button></div>`)).join("") || `<div class="small" style="margin:8px 0">Lista jest pusta. Dodaj rzeczy poniżej.</div>`}
    <div style="display:flex;gap:6px;margin:12px 0"><input id="pkn" class="lin" placeholder="Dodaj własną rzecz…" style="flex:1"><button class="btn pri" id="pkadd">Dodaj</button></div>
    ${
      packDef(p.kind || p.mode).some(d => !p.items.some(x => x.n === d))
        ? `<div class="small" style="margin:4px 0">Podpowiedzi:</div><div style="display:flex;gap:6px;flex-wrap:wrap">${packDef(p.kind || p.mode)
            .filter(d => !p.items.some(x => x.n === d))
            .map(d => `<button class="btn sm pkq" data-n="${esc(d)}">+ ${esc(d)}</button>`)
            .join("")}</div>`
        : ""
    }
    ${p.tpl ? `<button class="btn pri" id="pkuse" style="width:100%;margin-top:16px">＋ Utwórz listę z tego szablonu</button>` : `<div style="display:flex;gap:8px;margin-top:16px"><button class="btn sm" id="pkreset" style="flex:1">↺ Odznacz wszystko</button><button class="btn sm" id="pktpls" style="flex:1" ${p.items.length ? "" : "disabled"}>☆ Zapisz jako szablon</button></div>`}
    <button class="btn sm" id="pkdel" style="width:100%;margin-top:10px;color:#ff8a8a">${p.tpl ? "Usuń szablon" : "Usuń listę"}</button>`;
  $("pkback").onclick = () => {
    packOpen = null;
    renderTrips();
  };
  $("pkname").onchange = e => {
    p.name = e.target.value.trim().slice(0, 60);
    save();
  };
  const add = nm => {
    nm = String(nm || "")
      .trim()
      .slice(0, 60);
    if (!nm || p.items.some(x => x.n === nm)) return;
    p.items.push({ id: newTripId(), n: nm, ok: false });
    save();
    rr();
  };
  $("pkadd").onclick = () => add($("pkn").value);
  $("pkn").onkeydown = e => {
    if (e.key === "Enter") add(e.target.value);
  };
  box.querySelectorAll(".pkq").forEach(b => (b.onclick = () => add(b.dataset.n)));
  box.querySelectorAll(".pki").forEach(
    b =>
      (b.onchange = () => {
        const x = p.items.find(z => z.id === b.dataset.id);
        if (x) {
          x.ok = b.checked;
          save();
          rr();
        }
      })
  );
  box.querySelectorAll(".pkdl").forEach(
    b =>
      (b.onclick = () => {
        p.items = p.items.filter(z => z.id !== b.dataset.id);
        save();
        rr();
      })
  );
  if ($("pkreset"))
    $("pkreset").onclick = () => {
      p.items.forEach(x => (x.ok = false));
      save();
      rr();
    };
  if ($("pktpls"))
    $("pktpls").onclick = () => {
      PACKS.unshift({ id: newTripId(), mode: p.mode || MODE, name: p.name || tr("Mój szablon"), items: copyItems(p.items), tpl: true });
      save();
      const b = $("pktpls");
      b.textContent = "✓ " + tr("Zapisano szablon");
      b.disabled = true;
    };
  if ($("pkuse")) $("pkuse").onclick = () => fresh(p.name, copyItems(p.items));
  $("pkdel").onclick = async () => {
    if (!(await appConfirm((p.tpl ? "Usunąć szablon „" : "Usunąć listę „") + (p.name || "") + "”?"))) return;
    PACKS = PACKS.filter(x => x !== p);
    packOpen = null;
    save();
    renderTrips();
  };
}

/* klasy układu listy wyjazdów zamiast :has() (Safari nie zawsze je odświeża) */
{
  const el = $("trips");
  if (el) {
    const f = () => {
      el.classList.toggle("tlist", !el.querySelector(".tcols") && !el.querySelector("#pkname"));
      el.classList.toggle("tpk", !!el.querySelector("#pkname"));
    };
    new MutationObserver(f).observe(el, { childList: true });
    f();
  }
}
