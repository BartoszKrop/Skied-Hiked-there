/* === wyjazdy: renderTrips, renderPacks === */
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
      `<button class="btn pri" id="tnew" style="width:100%;margin-top:6px">＋ Nowy wyjazd</button>`;
    $("tnew").onclick = () => {
      const x = { id: newTripId(), name: "Nowy wyjazd", from: "", to: "", note: "", items: [], dn: {}, costs: [], pack: [], cur: "zł", mode: MODE };
      TRIPS.unshift(x);
      tripOpen = x.id;
      tripSave();
      renderTrips();
      if (MODE === "w") pickTripBase(x);
    };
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
  const base = t.mode === "w" && t.base ? byIdW[t.base] : null;
  const D = tripDays(t),
    total = t.items.reduce((s, i) => s + hrs(tripHike(i).h && tripHike(i).h.t), 0),
    ppl = tripPeople(t),
    shared = t.shared && ppl.length > 1;
  pcAssign(ppl);
  const row = (it, idx, pos) => {
    const { r, h } = tripHike(it),
      v = votes(it),
      cm = it.cm || [],
      isNew = t.shared && it.by && it.by !== me && it.at && it.at > tripPrev;
    const solo = it.day && !shared && !cm.length;
    return `<div class="hike tit${solo ? " tsolo" : ""}" data-ti="${idx}" style="margin-bottom:8px${isNew ? ";border-color:var(--accent)" : ""}"><div class="hb" style="padding-right:26px"><a class="hlnk" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(it.custom ? it.n : it.m === "w" ? it.n + " ośrodek narciarski" : it.n + " " + (r ? r.n : "") + " szlak")}" style="color:inherit;text-decoration:underline dotted;text-underline-offset:3px"><b>${esc(it.n)}</b> <span class="small">↗</span></a> <span class="small">${it.custom ? (it.other ? "inne" : "własne miejsce") : it.m === "w" ? (r ? esc((r.c || "").split(",")[0]) : "(miejsce usunięte)") : r ? esc(r.n) : "(miejsce usunięte)"}${!it.custom && it.m !== "w" && h ? ` · <span class="d${DIFF.indexOf(h.d)}">${esc(h.d)}</span>` : ""}${it.by && !pos ? " · dodał " + pn(it.by) : ""}</span>${isNew ? ` <span class="small" style="color:var(--accent)">● nowe</span>` : ""}${it.custom ? "" : it.m === "w" ? (r ? `<div class="bd"><span>⛷ ${r.k} km tras</span>${r.e ? `<span>▲ ${r.e} m</span>` : ""}</div>` : "") : h ? "" : `<div class="small">szlak nie jest już dostępny</div>`}${it.day && t.from && r && r.y != null ? `<div class="hwx small" data-ti="${idx}" style="margin-top:4px;opacity:.9"></div>` : ""}
      <div class="tctl">${it.day ? "" : `<select class="sel tdaysel" data-ti="${idx}"><option value="0">Wybierz dzień</option>${Array.from({ length: D }, (_, k) => `<option value="${k + 1}" ${it.day === k + 1 ? "selected" : ""}>Dzień ${k + 1}${dayDate(t.from, k + 1) ? " · " + dayDate(t.from, k + 1) : ""}</option>`).join("")}</select>`}
      ${shared ? `<span class="tvg"><button class="tvote ${(it.v || {})[me] > 0 ? "on" : ""}" data-ti="${idx}" data-v="1" aria-label="Za">${IC.up}${v.up ? `<i>${v.up}</i>` : ""}</button><button class="tvote ${(it.v || {})[me] < 0 ? "on" : ""}" data-ti="${idx}" data-v="-1" aria-label="Przeciw">${IC.down}${v.dn ? `<i>${v.dn}</i>` : ""}</button></span>` : ""}${shared || cm.length ? `<button class="tcmb ${cm.length ? "has" : ""}" data-ti="${idx}" aria-label="Komentarze">${IC.chat}${cm.length ? `<i>${cm.length}</i>` : ""}</button>` : ""}<button class="tdel tdx" data-ti="${idx}" title="Usuń z wyjazdu" aria-label="Usuń z wyjazdu">✕</button></div>
      ${cmOpen.has(idx) ? `<div style="margin-top:8px">${cm.map((c, ci) => `<div class="small" style="margin:3px 0"><b>${pn(c.u)}</b> ${esc(c.t)}${c.u === (me || "ja") ? ` <button class="tcdel" data-ti="${idx}" data-c="${ci}" style="background:none;border:0;color:#ff8a8a;cursor:pointer">✕</button>` : ""}</div>`).join("")}<div style="display:flex;gap:6px"><input class="lin tcin" data-ti="${idx}" placeholder="Napisz komentarz…" style="flex:1"><button class="btn sm pri tcsend" data-ti="${idx}">Wyślij</button></div></div>` : ""}</div><button class="thandle" title="Przeciągnij na inny dzień" aria-label="Przeciągnij">⠿</button></div>`;
  };
  const groups = [
    [0, "Do rozplanowania"],
    ...Array.from({ length: D }, (_, k) => [k + 1, "Dzień " + (k + 1) + (dayDate(t.from, k + 1) ? " · " + dayDate(t.from, k + 1) : "")])
  ];
  const body = groups
    .map(([d, lab]) => {
      let its = t.items.map((it, idx) => ({ it, idx })).filter(z => (z.it.day || 0) === d);
      if (d === 0 && shared) its = its.slice().sort((a, b) => votes(b.it).sc - votes(a.it).sc);
      const hh = its.reduce((s, z) => s + hrs(tripHike(z.it).h && tripHike(z.it).h.t), 0);
      if (!its.length && d === 0) return "";
      const pl = [];
      its.forEach(z => {
        const r = tripHike(z.it).r;
        if (r && !pl.includes(r)) pl.push(r);
      });
      let far = 0;
      for (let i = 1; i < pl.length; i++) far = Math.max(far, km2(pl[i - 1], pl[i]));
      const warn =
        (hh > 8 ? `<div class="small" style="color:var(--warn);margin:0 0 6px">⚠ Długi dzień (${fmtH(hh)} marszu)</div>` : "") +
        (far > 40 ? `<div class="small" style="color:var(--warn);margin:0 0 6px">⚠ Miejsca oddalone o ok. ${Math.round(far)} km</div>` : "");
      const c0 = pl[0] && pl[0].y != null ? pl[0] : null;
      const dd = d ? dayDate(t.from, d) : "";
      return `<div class="sect tday t${d ? 1 : 0}${dayCol.has(t.id + "|" + d) ? " col" : ""}" data-d="${d}"><div class="sh">${d ? `<span class="dttl"><span class="dnum"><small>DZIEŃ</small><b>${d}</b></span><span class="dd"><b>${esc(dd || "Dzień " + d)}</b><small class="dcnt">${its.length ? its.length + " " + unitT(t, its.length) + (hh ? " · " + fmtH(hh) : "") : "pusty dzień"}</small>${its.length === 1 ? `<small class="dnm">${esc(its[0].it.n || "")}</small>` : ""}</span></span>` : `<b>${esc(lab)}</b>`}<span class="dact">${d ? outDayBtn(t, d) : ""}${d ? `<button class="dadd tdaddb" data-d="${d}" title="Dodaj do dnia" aria-label="Dodaj do dnia">＋</button>` : `<small class="small">${its.length ? its.length + " " + unitT(t, its.length) : ""}</small>`}<i class="dchev"></i></span></div>${warn}${d && (c0 || base) ? (!c0 && base ? `<div class="small" style="margin:0 0 4px">⛷ ${esc(base.n)}</div>` : "") + `<div class="twx small" data-d="${d}" data-y="${(c0 || base).y}" data-x="${(c0 || base).x}" style="margin:0 0 6px"></div>` : ""}${d ? `<textarea class="lin tdn" data-d="${d}" rows="1" placeholder="Notatka">${esc(t.dn[d] || "")}</textarea>` : ""}${its.length ? (d ? `<div class="dsep">${t.mode === "w" ? "OŚRODKI" : "SZLAKI"}</div>` : "") + its.map((z, k) => row(z.it, z.idx, d ? k + 1 : 0)).join("") : d && t.mode !== "w" ? `<div class="small tempty" style="margin:0 0 8px;opacity:.6">Przeciągnij tu ${t.mode === "w" ? "ośrodek" : "szlak"}</div>` : ""}</div>`;
    })
    .join("");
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
  const lcu = (() => {
    const v = lsg("sht_lc_");
    return v && allC(t).includes(v) ? v : cur;
  })();
  const curOpts = (sel, nw) =>
    allC(t)
      .map(k => `<option value="${esc(k)}" ${k === sel ? "selected" : ""}>${esc(CSYM[k] && CSYM[k] !== k ? k + " · " + CSYM[k] : k)}</option>`)
      .join("") + (nw ? `<option value="__new">Inna waluta…</option>` : "");
  const newRow = c =>
    `<div class="${c}" style="display:none;gap:6px;align-items:center;margin-top:6px"><input class="lin ncc" maxlength="5" placeholder="Kod (np. GBP)" style="flex:1;min-width:0;padding:6px 10px;min-height:0;font-size:13px"><span class="small" style="white-space:nowrap">1 =</span><input class="lin ncr" inputmode="decimal" placeholder="przelicznik" style="flex:1;min-width:0;padding:6px 10px;min-height:0;font-size:13px"><span class="small">${esc(CSYM[cur] || cur)}</span></div>`;
  const cAmt = c => money(c.a, c.cu || cur);
  if (t.costs.some(c => cNorm(c.cu || cur) !== cur))
    fxRefresh(t).then(ch => {
      if (ch) {
        tripSave();
        rr();
      }
    });
  const fxDate = t.rd ? new Date(t.rd).toLocaleDateString(LOC(), { day: "numeric", month: "short" }) : "";
  const fxHtml = `<details class="tfx" style="margin:6px 0 8px"><summary class="small" style="cursor:pointer;font-weight:700">Waluty i kursy <span style="opacity:.7;font-weight:400">· rozliczamy w ${esc(CSYM[cur] || cur)}</span> <span style="opacity:.7;font-weight:400">(kurs z dnia zakupu)</span></summary>
    <div class="card" style="margin:6px 0;padding:9px 11px"><div class="fld"><label>WALUTA ROZLICZENIA</label><select id="fxbase" class="sel">${curOpts(cur)}</select></div>
    ${allC(t)
      .filter(k => k !== cur)
      .map(k => {
        const r = t.rt[k],
          man = t.rs[k] === "m",
          cust = !CBUILT.includes(k);
        return `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 0;border-top:1px solid rgba(128,128,128,.25)"><span style="min-width:66px;font-size:13px">1 ${esc(CSYM[k] || k)} =</span><input class="lin fxin" data-k="${esc(k)}" inputmode="decimal" value="${r ? esc(String(r).replace(".", ",")) : ""}" placeholder="kurs" style="width:84px;padding:5px 8px;min-height:0;font-size:13px"><span style="font-size:13px">${esc(CSYM[cur] || cur)}</span><span class="small" style="flex:1;${r ? "" : "color:var(--warn)"}">${!r ? "brak kursu" : man ? "ręcznie" : "auto" + (fxDate ? " · " + fxDate : "")}</span>${man && !cust ? `<button class="btn sm fxauto" data-k="${esc(k)}">↻ auto</button>` : ""}${cust ? `<button class="tdel fxdel" data-k="${esc(k)}" title="Usuń walutę">${IC.trash}</button>` : ""}</div>`;
      })
      .join("")}
    <div style="display:flex;gap:6px;align-items:center;margin-top:8px"><button class="btn sm" id="fxref">↻ Pobierz aktualne kursy</button></div>
    <div class="tflab" style="margin-top:10px">Własna waluta</div><div style="display:flex;gap:6px"><input id="fxck" class="lin" placeholder="Kod (np. GBP)" maxlength="5" style="flex:1;padding:6px 10px;min-height:0;font-size:13px"><input id="fxcr" class="lin" inputmode="decimal" placeholder="Kurs → ${esc(CSYM[cur] || cur)}" style="flex:1;padding:6px 10px;min-height:0;font-size:13px"><button class="btn sm pri" id="fxca">Dodaj</button></div>
    <div class="small" style="opacity:.75;margin-top:6px">EUR, USD i CHF aktualizują się same (kursy dzienne EBC), ale możesz je wpisać ręcznie. Własne waluty mają kurs ręczny.</div></div></details>`;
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
    return `<div class="card cedit"><div class="cedh"><span>✎ Edytuj wydatek</span><button type="button" class="cedx" aria-label="Zamknij" title="Zamknij">✕</button></div>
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
  const costsToToday = bx => {
    // „Dodaj wydatek”: ekran zaczyna się od wydatków z dziś (a bez nich od listy wydatków / sekcji Koszty)
    const n = new Date(),
      k = n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0");
    const el = bx.querySelector('.cday[data-k="' + k + '"]') || bx.querySelector(".cexp") || bx.querySelector(".tcd");
    if (el) {
      el.style.scrollMarginTop = "72px";
      el.scrollIntoView({ block: "start" });
    }
  };
  const costRow = c => {
    const mine = (c.ad || c.by) === (me || "ja");
    if (costEditId === c.id && mine) return cfEdit(c);
    const fc = cNorm(c.cu || cur) !== cur,
      cvv = fc ? convC(t, c) : null,
      tm = cdt(c) ? new Date(cdt(c).slice(0, 10) + "T12:00:00").toLocaleDateString(LOC(), { day: "numeric", month: "short" }) : "";
    const chip = x => `<span class="cxc">${pn(x)}</span>`,
      hasSh = !!c.sh,
      sub = !hasSh && c.sp && c.sp.length && c.sp.length < ppl.length,
      forTxt = hasSh
        ? Object.keys(c.sh)
            .map(x => `<span class="cxc">${pn(x)}<em>${money(c.sh[x], c.cu || cur)}</em></span>`)
            .join("")
        : sub
          ? c.sp.map(chip).join("")
          : "";
    const nSp = hasSh ? Object.keys(c.sh).length : sub ? c.sp.length : 0,
      ex = (shared && (hasSh || sub)) || mine || (fc && cvv != null);
    const rate =
      c.fr > 0
        ? " · kurs " +
          String(Math.round(c.fr * 1e4) / 1e4).replace(".", ",") +
          (c.fd ? " z " + new Date(c.fd + "T12:00:00").toLocaleDateString(LOC(), { day: "numeric", month: "numeric" }) : "")
        : "";
    return `${mine ? `<div class="swr"><div class="swa"><button class="swb tced" data-c="${esc(c.id)}">Edytuj</button><button class="swb bad tcdl" data-c="${esc(c.id)}">Usuń</button></div>` : ""}<div class="card cx${mine ? " swc" : ""}"${ex ? " data-ex=1" : ""}>${shared ? av(c.by) : ""}<div class="cxm"><div class="cxw">${esc(c.w)}</div>${shared ? `<div class="cxf"><span class="cxl">zapłacił(a)</span>${pn(c.by)}<span class="cxl">${nSp ? IC.users + " " + nSp : "po równo"}</span>${ex ? '<i class="cxch"></i>' : ""}</div>` : ""}${ex ? `<div class="cxd">${forTxt ? `<div class="cxp"><span class="cxl">zapłacono za</span>${forTxt}</div>` : ""}${mine ? `<div class="cxb"><button class="btn sm tced" data-c="${esc(c.id)}">Edytuj</button><button class="btn sm bad tcdl" data-c="${esc(c.id)}">Usuń</button></div>` : ""}</div>` : ""}</div><div class="cxa"><div class="cxv">${cAmt(c)}</div>${fc && cvv != null ? `<div class="cxs">≈ ${dm(cvv)}${rate}</div>` : ""}${mine ? `<div class="cxi"><button class="tdel tced" data-c="${esc(c.id)}" title="Edytuj wydatek" style="background:none">${IC.edit}</button><button class="tdel tcdl" data-c="${esc(c.id)}" title="Usuń wydatek">${IC.trash}</button></div>` : ""}</div></div>${mine ? "</div>" : ""}`;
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
        h = `<div class="cday" data-k="${k}"><span>${esc(dayLab(k))}</span></div>`;
      }
      return h + costRow(c);
    })
    .join("");
  const fxSel = `<select id="fxtot" class="sel tcsel" title="Pokaż sumy w walucie">${curOpts(dk)}</select>`;
  const addBtn = `<button type="button" class="btn pri cadd" id="tcplus2"><span>＋</span> <span>Dodaj wydatek</span></button>`;
  const costsHtml = `<details class="tcd tfold" ${t.costs.length ? "open" : ""}><summary>Koszty${totalC ? `<span class="sbadge">${dm(totalC)}</span>` : ""}${t.costs.length && allC(t).length > 1 && !(shared && totalC) ? fxSel : ""}</summary>
    ${cvm.length ? `<div class="small" style="color:var(--warn);margin:0 0 6px">⚠ Brak kursu: ${esc(cvm.join(", "))}. Te wydatki nie są wliczone do sum.</div>` : ""}
    ${t.costs.length ? "" : `<div class="cempty"><div class="cemt">Brak wydatków</div><div class="small">${shared ? "Dodaj pierwszy wydatek, a aplikacja sama policzy, kto komu ile oddaje." : "Dodaj pierwszy wydatek, a zobaczysz tu sumę kosztów wyjazdu."}</div>${addBtn}</div>`}
    ${
      shared && totalC
        ? `<div class="card csett"><div class="cseth"><span>Rozliczenie</span>${allC(t).length > 1 ? fxSel : ""}</div>
      ${xfer.length ? xfer.map(x => `<div class="csr"><span class="csav">${av(x[0])}${av(x[1])}</span><div class="cstx"><div class="csw">${pn(x[0])} <span>→</span> ${pn(x[1])}</div><div class="csl2">${tr("oddaje")} ${dm(x[2])}</div></div><button class="btn sm tset" data-f="${esc(x[0])}" data-t="${esc(x[1])}" data-a="${Math.round(x[2] * 100) / 100}">✓ Rozliczone</button></div>`).join("") : `<div class="csok">✓ Wszyscy są rozliczeni</div>`}
      <details class="cbd"><summary>Bilans każdej osoby</summary><div class="cbal">${bal.map(b => `<div class="cbr"><span class="cbn">${av(b[0])}<span>${pn(b[0])}<i>${tr("zapłacił(a)")} ${dm(paid[b[0]] || 0)} · ${tr("udział")} ${dm(owe[b[0]] || 0)}</i></span></span><span class="cbv ${b[1] > 0.005 ? "pos" : b[1] < -0.005 ? "neg" : ""}"><b>${Math.abs(b[1]) < 0.005 ? "po równo" : sgn(b[1])}</b><i>${b[1] > 0.005 ? "ma dostać" : b[1] < -0.005 ? "ma oddać" : ""}</i></span></div>`).join("")}</div></details>${
        t.settle.length
          ? `<details class="cbd"><summary class="small" style="cursor:pointer;font-weight:700">Rozliczone (${t.settle.length})</summary>${t.settle
              .slice()
              .reverse()
              .map(
                z =>
                  `<div class="frow" style="font-size:13px"><span>${pn(z.from)} oddał(a) ${pn(z.to)} <b>${dm(z.a)}</b> <span class="small">· ${esc(new Date(z.at).toLocaleDateString(LOC(), { day: "numeric", month: "short" }))}</span></span><button class="btn sm tsundo" data-id="${esc(z.id)}">Cofnij</button></div>`
              )
              .join("")}</details>`
          : ""
      }</div>`
        : ""
    }
    ${t.costs.length ? `<div class="cexp"><div class="cwh"><span>Wydatki</span><i>${t.costs.length}</i><button type="button" class="tcplus" id="tcplus3" aria-label="Dodaj wydatek" title="Dodaj wydatek"><span>＋</span> Dodaj</button></div><div class="clist">${listHtml}</div></div>` : ""}
    ${fxHtml}</details>`;
  /* pakowanie */
  const shopHtml = `<details class="tsd tfold" ${t.shop.length ? "open" : ""}><summary>Lista zakupów${t.shop.length ? `<span class="sbadge">${t.shop.filter(x => x.ok).length}/${t.shop.length}</span>` : ""}</summary>
    ${
      t.shop
        .map(x => {
          const c = x.cid && t.costs.find(z => z.id === x.cid);
          return `<div class="frow" style="flex-wrap:wrap"><label style="display:flex;gap:8px;align-items:center;min-width:0;flex:1"><input type="checkbox" class="tsk" data-id="${esc(x.id)}" ${x.ok ? "checked" : ""}> <span style="${x.ok ? "text-decoration:line-through;opacity:.6" : ""}">${esc(x.n)}</span>${shared && x.fo && x.fo.length ? ` <span class="small">· dla: ${x.fo.map(q => pn(q)).join(", ")}</span>` : ""}${x.ok && (c ? c.by : x.okby) && shared ? ` <span class="small">· kupił(a) ${pn(c ? c.by : x.okby)}</span>` : ""}${c ? ` <span class="sbadge">${cAmt(c)}</span>` : ""}</label>${x.ok && !c && shopEd !== x.id ? `<button class="btn sm tshc" data-id="${esc(x.id)}">+ do kosztów</button>` : ""}<button class="tdel tskdl" data-id="${esc(x.id)}" title="Usuń">${IC.trash}</button>
      ${shopEd === x.id ? `<div style="width:100%;margin:2px 0 6px;display:grid;gap:6px"><div style="display:flex;gap:6px"><input class="lin tshin" inputmode="decimal" placeholder="Ile zapłaciłeś?" style="flex:1;padding:6px 10px;min-height:0;font-size:13px"><select class="sel tshcu" style="width:auto;flex:none">${curOpts(lcu, 1)}</select></div>${newRow("tshnew")}${shared ? `<div class="fld"><label>KTO ZAPŁACIŁ</label><select class="sel tshby">${ppl.map(p => `<option value="${esc(p)}" ${p === (x.okby && ppl.includes(x.okby) ? x.okby : me) ? "selected" : ""}>@${esc(p)}${p === me ? " (ja)" : ""}</option>`).join("")}</select></div>${splitBlock("sh", ppl, p => (x.fo && x.fo.length ? x.fo.includes(p) : (t.rsvp || {})[p] !== "n"), "Kupione dla:")}` : ""}<div style="display:flex;gap:6px"><button class="btn sm pri tskc" data-id="${esc(x.id)}">Dodaj do kosztów</button><button class="btn sm tsks">Pomiń</button></div></div>` : ""}</div>`;
        })
        .join("") || `<div class="small">Nic tu jeszcze nie ma. Dodaj, co trzeba kupić.</div>`
    }
    <div style="display:flex;gap:6px;margin:8px 0;align-items:center"><input id="tsn" class="lin" placeholder="+ do kupienia (np. makaron)" style="flex:1;padding:6px 10px;font-size:13px;min-height:0"><button class="btn sm" id="tsadd" style="padding:4px 10px;font-size:12px">Dodaj</button></div>${shared ? `<div class="tfor"><div class="tfl">Dla kogo? <span>(puste = dla wszystkich)</span></div><div class="tfc">${ppl.map(q => `<button type="button" class="btn sm tsfb ${shopFor.has(q) ? "pri" : ""}" data-p="${esc(q)}" style="--pc:${pc(q)}">@${esc(q)}</button>`).join("")}</div></div>` : ""}
    <div class="small" style="opacity:.75">Po odhaczeniu możesz dopisać, ile to kosztowało. Wydatek trafi do kosztów i do rozliczenia.</div></details>`;
  box.innerHTML = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><button class="btn sm" id="tback">← Wszystkie wyjazdy</button><span style="flex:1"></span></div><div class="tcols"><div class="tcol1">
    <div class="card thead"><div class="tcover" id="tcover" style="background:${tripCover(t).bg}"><span class="tce">${tripCover(t).e}</span><span class="tcb">Zmień okładkę</span></div><div class="tfields"><div class="fld"><label>NAZWA WYJAZDU</label><input id="tname" class="lin" value="${esc(t.name || "")}"></div>
    <div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label>OD</label><input id="tfrom" type="date" class="lin" value="${esc(t.from || "")}"></div><div class="fld" style="flex:1"><label>DO</label><input id="tto" type="date" class="lin" value="${esc(t.to || "")}"></div></div>
    ${t.mode === "w" ? `<div class="fld"><label>OŚRODEK (DOMYŚLNY DLA WYJAZDU)</label><button class="btn" id="tbase" style="width:100%;text-align:left">${base ? "⛷ " + esc(base.n) + " ›" : "＋ Wybierz ośrodek"}</button></div>` : ""}
    <div class="fld"><label>NOTATKI</label><textarea id="tnote" class="lin" rows="2" placeholder="Nocleg, dojazd, kto co bierze…">${esc(t.note || "")}</textarea></div>
    ${t.from ? "" : `<div class="small" style="margin:-4px 0 8px;opacity:.7">Ustaw datę „OD", żeby zobaczyć pogodę przy ${t.mode === "w" ? "ośrodkach" : "szlakach"}.</div>`}
    </div><div class="tmeta"><div class="tsum"><span>${t.items.length} ${unitT(t, t.items.length)}${total ? " · " + fmtH(total) : ""}</span>${t.shared ? `<span class="tppl">${ppl.map(p => pn(p)).join(" ")}</span>` : ""}</div>
    <div class="tact"><button class="btn sm" id="tics">${IC.cal} Kalendarz</button>${SBC && store.authed ? `<button class="btn sm" id="tshare">${IC.users} Uczestnicy${t.shared ? " (" + ppl.length + ")" : ""}</button>` : ""}</div></div></div>
    ${(() => {
      const tb =
        (t.mode === "w" && D >= 1 ? "" : `<button class="btn pri" id="tadd">＋ Dodaj cel</button>`) +
        (D >= (t.mode === "w" ? 2 : 3) && body ? `<button type="button" class="btn" id="dcall"></button>` : "");
      return tb ? `<div class="tbar">${tb}</div>` : "";
    })()}
    ${body || `<div class="empty">Dodaj pierwsze szlaki do wyjazdu.</div>`}
    </div><div class="tcol2"><div class="tc2a">${costsHtml}</div><div class="tc2b">${shopHtml}
    ${(() => {
      const auto = tripAuto(),
        man = actGet() === t.id,
        on = man || (auto && auto.id === t.id);
      return `<div class="tcur">${man ? '<button class="btn tcurb on" id="tact">✓ Obecny wyjazd · Wyłącz</button>' : on ? '<button class="btn tcurb on" disabled>✓ Obecny wyjazd</button>' : '<button class="btn pri tcurb" id="tact">Ustaw obecny wyjazd</button>'}</div>`;
    })()}
    ${!RO ? `<button class="btn pri" id="tfin" style="width:100%;margin:10px 0 6px">${IC.flag} ${esc(tr(finBtnText(t)))}</button><div class="small" style="margin:0 0 8px">${t.shared ? "Zamknięcie dotyczy wszystkich. Przed końcem terminu potrzebna jest zgoda każdego; odwiedziny każdy zapisuje u siebie." : t.mode === "w" ? "Ośrodki z wyjazdu zapiszą się jako odwiedzone." : "Szlaki z wyjazdu zapiszą się jako zaliczone."}</div>` : ""}
    <button class="tdelall" id="tdelall" style="margin-top:4px"></button></div></div></div>`;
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
  $("tname").onchange = e => {
    t.name = e.target.value.trim().slice(0, 80);
    tripSave();
  };
  $("tcover").onclick = () => openTripCover(t);
  $("tnote").onchange = e => {
    t.note = e.target.value.slice(0, 1000);
    tripSave();
  };
  $("tfrom").onchange = e => {
    t.from = e.target.value;
    if (t.to && t.to < t.from) t.to = t.from;
    tripSave();
    rr();
  };
  $("tto").onchange = e => {
    t.to = e.target.value;
    if (t.from && t.to < t.from) t.from = t.to;
    tripSave();
    rr();
  };
  {
    const dk2 = el => t.id + "|" + el.dataset.d,
      days = [...box.querySelectorAll(".tday[data-d]")].filter(el => +el.dataset.d > 0),
      ab = $("dcall");
    const lab2 = () => {
      if (ab) ab.textContent = days.every(el => el.classList.contains("col")) ? "Rozwiń dni" : "Zwiń dni";
    };
    lab2();
    box.querySelectorAll(".tday > .sh").forEach(
      h =>
        (h.onclick = e => {
          if (e.target.closest("button,textarea,select,a,input")) return;
          const el = h.parentElement;
          el.classList.toggle("col");
          if (el.classList.contains("col")) dayCol.add(dk2(el));
          else dayCol.delete(dk2(el));
          lab2();
        })
    );
    if (ab)
      ab.onclick = () => {
        const all = days.every(el => el.classList.contains("col"));
        days.forEach(el => {
          el.classList.toggle("col", !all);
          if (all) dayCol.delete(dk2(el));
          else dayCol.add(dk2(el));
        });
        lab2();
      };
  }
  box.querySelectorAll(".tdaysel").forEach(
    s2 =>
      (s2.onchange = () => {
        t.items[+s2.dataset.ti].day = +s2.value;
        tripSave();
        rr();
      })
  );
  box.querySelectorAll("button.tdel[data-ti]").forEach(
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
        rr();
      })
  );
  box.querySelectorAll(".tcmb").forEach(
    b =>
      (b.onclick = () => {
        const i = +b.dataset.ti;
        if (cmOpen.has(i)) cmOpen.delete(i);
        else cmOpen.add(i);
        rr();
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
  const cuPick = (sel, row) => {
    if (sel.value !== "__new") return cNorm(sel.value);
    const k = cNorm(row.querySelector(".ncc").value).replace(/[^A-Z0-9]/g, ""),
      v = parseFloat(String(row.querySelector(".ncr").value).replace(",", "."));
    if (!k || !(v > 0)) {
      alert("Podaj kod waluty i przelicznik na " + (CSYM[cur] || cur) + ".");
      return null;
    }
    if (!allC(t).includes(k)) {
      t.cc.push(k);
      t.rt[k] = v;
      t.rs[k] = "m";
    }
    return k;
  };
  splitWire(box, b => {
    const k = b.dataset.k,
      el = k === "tc" ? $("tca") : k === "ce" ? $("cea") : box.querySelector(".tshin");
    return parseFloat(String(el ? el.value : "").replace(",", "."));
  });
  [
    ["#tccu", ".tcnew"],
    [".tshcu", ".tshnew"]
  ].forEach(z => {
    const sl = box.querySelector(z[0]),
      rw = box.querySelector(z[1]);
    if (sl && rw)
      sl.onchange = () => {
        rw.style.display = sl.value === "__new" ? "flex" : "none";
      };
  });
  ["tcplus", "tcplus2", "tcplus3"].forEach(i => {
    const pb = $(i);
    if (pb)
      pb.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        costsToToday(box);
        openQuickCost({ id: 1, tid: t.id });
      };
  });
  {
    const addShop = () => {
      const n = ($("tsn").value || "").trim().slice(0, 60);
      if (!n || t.shop.some(x => x.n.toLowerCase() === n.toLowerCase())) return;
      const fo = shared ? ppl.filter(q => shopFor.has(q)) : [];
      t.shop.push({ id: newTripId(), n, by: me || "ja", ok: false, fo: fo.length && fo.length < ppl.length ? fo : undefined });
      shopFor = new Set();
      tripSave();
      rr();
      box.querySelector(".tsd").open = true;
    };
    box.querySelectorAll(".tsfb").forEach(
      b =>
        (b.onclick = () => {
          const q = b.dataset.p;
          if (shopFor.has(q)) shopFor.delete(q);
          else shopFor.add(q);
          b.classList.toggle("pri", shopFor.has(q));
        })
    );
    $("tsadd").onclick = addShop;
    $("tsn").onkeydown = e => {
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
        shopEd = b.checked && !x.cid ? x.id : null;
        tripSave();
        rr();
        box.querySelector(".tsd").open = true;
      })
  );
  box.querySelectorAll(".tshc").forEach(
    b =>
      (b.onclick = () => {
        shopEd = b.dataset.id;
        rr();
        box.querySelector(".tsd").open = true;
      })
  );
  box.querySelectorAll(".tsks").forEach(
    b =>
      (b.onclick = () => {
        shopEd = null;
        rr();
        box.querySelector(".tsd").open = true;
      })
  );
  box.querySelectorAll(".tskdl").forEach(
    b =>
      (b.onclick = () => {
        t.shop = t.shop.filter(z => z.id !== b.dataset.id);
        if (shopEd === b.dataset.id) shopEd = null;
        tripSave();
        rr();
        box.querySelector(".tsd").open = true;
      })
  );
  box.querySelectorAll(".tskc").forEach(
    b =>
      (b.onclick = () => {
        const x = t.shop.find(z => z.id === b.dataset.id),
          inp = box.querySelector(".tshin"),
          a = parseFloat(String(inp.value).replace(",", "."));
        if (!x || !(a > 0)) {
          inp.focus();
          return;
        }
        const cid = newTripId();
        t.costs.push({ id: cid, w: x.n, a, by: me || "ja", ad: me || "ja", sp: null, at: Date.now(), shop: x.id });
        t.shop = t.shop.filter(z => z.id !== x.id);
        shopEd = null;
        tripSave();
        rr();
        box.querySelector(".tcd").open = true;
      })
  );
  box.querySelectorAll(".tskc").forEach(
    b =>
      (b.onclick = async () => {
        const x = t.shop.find(z => z.id === b.dataset.id),
          inp = box.querySelector(".tshin"),
          a = parseFloat(String(inp.value).replace(",", "."));
        if (!x || !(a > 0)) {
          inp.focus();
          return;
        }
        const cu = cuPick(box.querySelector(".tshcu"), box.querySelector(".tshnew"));
        if (cu) {
          try {
            localStorage.setItem("sht_lc_" + t.id, cu);
          } catch (x) {}
        }
        const sb = box.querySelector('.spblk[data-k="sh"]'),
          sr = shared && sb ? splitRead(sb, a) : { sp: [], sh: null };
        if (!cu) return;
        if (sr.err) {
          alert(sr.err);
          return;
        }
        const sp = sr.sp;
        if (shared && !sp.length) {
          alert("Zaznacz, dla kogo to było.");
          return;
        }
        if (cRate(t, cu) == null) {
          await fxRefresh(t, true);
          if (cRate(t, cu) == null) {
            alert("Brak kursu dla " + cu + ". Ustaw go w „Waluty i kursy”.");
            return;
          }
        }
        const by = (box.querySelector(".tshby") && box.querySelector(".tshby").value) || me || "ja",
          cid = newTripId();
        t.costs.push({
          id: cid,
          w: x.n,
          a,
          cu,
          fr: cu !== cur ? cRate(t, cu) : undefined,
          by,
          ad: me || "ja",
          sp: shared && (sr.sh || sp.length < ppl.length) ? sp : null,
          sh: sr.sh || undefined,
          at: Date.now(),
          shop: x.id
        });
        t.shop = t.shop.filter(z => z.id !== x.id);
        shopEd = null;
        tripSave();
        rr();
        box.querySelector(".tcd").open = true;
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
      if (d) {
        const sm = d.closest("summary");
        if (sm)
          sm.addEventListener("click", ev => {
            if (ev.target.closest(".dd, select")) ev.preventDefault();
          });
      }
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
        box.querySelector(".tcd").open = true;
      })
  );
  box.querySelectorAll(".tsundo").forEach(
    b =>
      (b.onclick = () => {
        t.settle = t.settle.filter(z => z.id !== b.dataset.id);
        tripSave();
        rr();
        box.querySelector(".tcd").open = true;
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
  box.querySelectorAll(".cx[data-ex]").forEach(el =>
    el.addEventListener("click", e => {
      if (e.target.closest("button,a,.nick,select,input")) return;
      el.classList.toggle("open");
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
        box.querySelector(".tcd").open = true;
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
  if ($("tadd")) $("tadd").onclick = () => openTripAdd(t);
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
  box.querySelectorAll(".twx").forEach(async el => {
    const d = +el.dataset.d,
      iso = dayISO(t.from, d);
    if (!el.dataset.y || el.dataset.y === "undefined" || el.dataset.y === "null" || !iso) return;
    const w = await wxFor(+el.dataset.y, +el.dataset.x, iso);
    if (!w || !el.isConnected) return;
    const bad = !w.est && (w.c >= 95 || w.p >= 60 || w.w >= 50);
    el.innerHTML = `${WXI(w.c)} ${Math.round(w.lo)}–${Math.round(w.hi)}°C${w.est ? (w.mm != null ? " · opady " + w.mm + " mm" : "") : " · opady " + (w.p == null ? "?" : w.p) + "%"} · wiatr ${Math.round(w.w)} km/h${w.est ? ` <span style="opacity:.65">(rok temu)</span>` : ""}${bad ? ` <span style="color:var(--warn)">⚠ ${w.c >= 95 ? "ryzyko burzy" : w.p >= 60 ? "duże ryzyko opadów" : "silny wiatr"}</span>` : ""}`;
  });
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
      return `${WXI(w.c)} ${Math.round(w.lo)}–${Math.round(w.hi)}°C${pr ? " · " + pr : ""} · wiatr ${Math.round(w.w)} km/h${bad ? ` <span style="color:var(--warn)">⚠ ${w.c >= 95 ? "ryzyko burzy" : w.p >= 60 ? "duże ryzyko deszczu" : "silny wiatr"}</span>` : ""}`;
    };
    const w = await wxFor(+r.y, +r.x, iso);
    if (!el.isConnected) return;
    if (!w) {
      const df = (new Date(iso + "T12:00:00") - new Date()) / 864e5;
      el.innerHTML = df < -1 ? "" : `<span style="opacity:.6">Pogoda: brak danych</span>`;
      return;
    }
    const tm = hk.h && ((hk.h.n || "") + " " + (hk.h.o || "")).match(/(\d[\d ]{2,4})\s*m\b/),
      tel = tm ? parseInt(tm[1].replace(/\s/g, ""), 10) : 0;
    const note = w.est ? ` <span style="opacity:.65">(rok temu, prognoza dopiero ~2 tyg. przed)</span>` : "";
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
