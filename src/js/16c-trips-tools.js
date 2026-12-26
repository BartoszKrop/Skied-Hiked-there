/* === wyjazdy: przeciąganie, ICS, mapa, nawigacja, okładka, podział kosztów === */
function openTrip(id) {
  const t = allTrips().find(x => x.id === id);
  tripOpen = id;
  DAYOPEN = "";
  cmOpen.clear();
  tnOpen = "";
  tripTab = "p";
  tripTabY.p = tripTabY.k = 0;
  tripPrev = seenGet()[id] || 0;
  if (t) seenSet(id, Date.now());
  renderTrips();
  $("v-wyjazdy").scrollTop = 0;
  tip("wyjazd");
}
/* ośrodek zimowego wyjazdu: wybrany, a bez wyboru jedyny ośrodek rozłożony na dni */
function tripBase(t) {
  if (t.mode !== "w") return null;
  if (t.base && byIdW[t.base]) return byIdW[t.base];
  const L = [...new Set((t.items || []).filter(i => i.day && !i.custom).map(i => i.p))];
  return (L.length === 1 && byIdW[L[0]]) || null;
}
/* „13–15 lutego” */
function tripSpan(t) {
  const a = new Date(t.from + "T12:00:00"),
    b = new Date((t.to && t.to > t.from ? t.to : t.from) + "T12:00:00");
  try {
    return new Intl.DateTimeFormat(LOC(), { day: "numeric", month: "long" }).formatRange(a, b);
  } catch (e) {
    return tripRange(t);
  }
}
/* rysunek okładki (ten sam na liście wyjazdów): scena i pora z okWybor, a latem bez wybranej sceny grań z dni */
function tripArt(t, el) {
  const a = el.querySelector(".tpca"),
    { k, p, m } = okWybor(t),
    h = a.clientHeight || 220,
    z = 220 / h, // mała okładka to ten sam rysunek w pomniejszeniu
    o = { m, p, W: Math.max(300, Math.round((a.clientWidth || innerWidth) * z)), H: 220, seed: okHash(t.id) + 11 };
  const ws = wschodDni(t);
  if (ws !== null) {
    a.innerHTML = wschodSvg(ws, m, o.W);
    el.style.setProperty("--ov", WSCH[m].top[ws]);
    el.classList.toggle("dk", ws < 4);
    el.classList.add("sc");
    return;
  }
  a.innerHTML = k ? okSvg(k, o) : granDni(okDni(t), { W: o.W, H: 220, top: 104, seed: o.seed, pora: p });
  const P = NIEBO[m][p];
  el.style.setProperty("--ov", P.sky[0]);
  el.classList.toggle("dk", !!P.dk);
  el.classList.add("sc");
}
/* punkty kolejnych dni do grani */
const okDni = t =>
  Array.from({ length: tripDays(t) }, (_, k) =>
    (t.items || [])
      .filter(i => i.day === k + 1 && i.m !== "w")
      .map(tripHike)
      .filter(x => x.r && x.h)
  );
addEventListener("resize", () => {
  const e = $("tpc"),
    t = e && allTrips().find(x => x.id === tripOpen);
  if (t && e.offsetWidth) tripArt(t, e);
  if (!e && $("trips").offsetWidth) plArt();
});
/* pogoda dnia: w planie tylko prawdziwa prognoza, w oknie dnia (est) także dane sprzed roku */
async function tripWx(el, t, est) {
  const iso = dayISO(t.from, +el.dataset.d);
  if (!iso) return;
  const w = await wxFor(+el.dataset.y, +el.dataset.x, iso);
  if (!w || !el.isConnected || (w.est && !est)) return;
  wxSrc(el.closest("#acctov .card") || $("trips"));
  const bad = !w.est && (w.c >= 95 || w.p >= 60 || w.w >= 50);
  el.innerHTML = `${WXI(w.c)} ${Math.round(w.lo)}–${Math.round(w.hi)}°C${w.est ? (w.mm != null ? " · opady " + w.mm + " mm" : "") : " · opady " + (w.p == null ? "?" : w.p) + "%"} · wiatr ${Math.round(w.w)} km/h${w.est ? " <span>(rok temu)</span>" : ""}${bad ? ` <span style="color:var(--warn)">${IC.warn} ${w.c >= 95 ? "ryzyko burzy" : w.p >= 60 ? "duże ryzyko opadów" : "silny wiatr"}</span>` : ""}`;
}
/* „Zamień dni”: trudniejszy szlak wypada w dzień ze złą prognozą, a łatwiejszy (do 40 km) w lepszy.
   Tylko prawdziwa prognoza od dziś do 7 dni naprzód (próg jak w tripWx), bez dni z publicznym wyjściem */
async function tripSwapTip(t) {
  if (!t.from || t.mode === "w" || navigator.onLine === false) return null;
  const rank = { łatwa: 1, średnia: 2, trudna: 3 },
    today = dtNow().slice(0, 10),
    last = dayISO(today, 8),
    days = [];
  for (let d = 1; d <= tripDays(t); d++) {
    const iso = dayISO(t.from, d);
    if (iso < today || iso > last || outForDay(t, d)) continue;
    const L = (t.items || [])
      .filter(i => i.day === d)
      .map(tripHike)
      .filter(x => x.r && x.r.y != null);
    const top = L.filter(x => x.h && rank[x.h.d]).sort((a, b) => rank[b.h.d] - rank[a.h.d])[0];
    if (!top) continue;
    const w = await wxFor(+top.r.y, +top.r.x, iso);
    if (!w || w.est) continue;
    const why = w.c >= 95 ? "ryzyko burzy" : w.p >= 60 ? "duże ryzyko opadów" : w.w >= 50 ? "silny wiatr" : "";
    days.push({ d, why, rank: rank[top.h.d], places: L.map(x => x.r) });
  }
  let best = null;
  days
    .filter(a => a.why)
    .forEach(a =>
      days
        .filter(b => !b.why && a.rank > b.rank && a.places.every(p => b.places.every(q => km2(p, q) <= 40)))
        .forEach(b => {
          if (!best || a.rank - b.rank > best.gap) best = { a: a.d, b: b.d, why: a.why, gap: a.rank - b.rank };
        })
    );
  return best;
}
/* wymienia dni celów i notatki (z autorami); drugie wywołanie cofa */
function tripSwapDays(t, a, b) {
  (t.items || []).forEach(i => {
    if (i.day === a) i.day = b;
    else if (i.day === b) i.day = a;
  });
  ["dn", "dnb"].forEach(k => {
    const o = (t[k] = t[k] || {}),
      x = o[a],
      y = o[b];
    delete o[a];
    delete o[b];
    if (y !== undefined) o[a] = y;
    if (x !== undefined) o[b] = x;
  });
}
/* okładka wyjazdu do wiersza w edycji i strony wyboru: wybrana ("" = dobrana sama), pora dnia, lista scen i ich rysunki */
function okOpcje(t) {
  const m = t.mode === "w" ? "w" : "s",
    w = okWybor(t),
    o = { m, p: w.p, W: 210, H: 220, seed: okHash(t.id) + 11 },
    auto = () => (m === "w" ? okSvg(okWybor({ ...t, id: t.id, _auto: 1 }).k, o) : granDni(okDni(t), { W: 210, H: 220, top: 104, seed: o.seed, pora: w.p })),
    all = [["", m === "w" ? "Z miejsca" : "Szczyty z planu"], ...Object.entries(okZbior(m)).map(([k, x]) => [k, x[0]])];
  return { sel: okKlucz((TCOV[t.id] || {}).o, m), p: w.p, all, svg: k => (k ? okSvg(k, o) : auto()) };
}
/* wybór okładki na całej stronie: duży podgląd, pora dnia, sceny w 2 kolumnach; „Wróć” i „Gotowe” wracają (back) do edycji */
function openCoverPick(t, back) {
  ovBox().innerHTML = `<div class="card okpick ok-str" style="width:min(520px,100%)"><h3>Okładka wyjazdu</h3><div class="tpc okbig" id="okbig"></div><div class="seg" id="okpora">${Object.entries(
    PORY
  )
    .map(([k, n]) => `<button type="button" data-p="${k}">${n}</button>`)
    .join("")}</div><div class="oklg" id="okg"></div><button type="button" class="btn pri" id="okdone" style="width:100%">Gotowe</button></div>`;
  const draw = () => {
      const c = okOpcje(t);
      $("okpora")
        .querySelectorAll("button")
        .forEach(b => {
          b.classList.toggle("on", b.dataset.p === c.p);
          b.setAttribute("aria-pressed", b.dataset.p === c.p);
        });
      $("okbig").innerHTML = c.svg(c.sel);
      $("okg").innerHTML = c.all
        .map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${c.sel === k}"><span class="tpc">${c.svg(k)}</span><b>${n}</b></button>`)
        .join("");
    },
    zmien = f => e => {
      const b = e.target.closest("button");
      if (!b) return;
      f(myCover(t), b.dataset);
      scheduleSave();
      draw();
      renderTrips();
    };
  $("okg").onclick = zmien((c, d) => (c.o = d.k));
  $("okpora").onclick = zmien((c, d) => (c.p = d.p));
  document.querySelector("#acctov>.okpick")._back = back; /* pod-strona: closeAccount i „wstecz” wracają do edycji */
  $("okdone").onclick = back;
  draw();
}
/* ołówek na okładce: nazwa, daty, notatki, okładka */
function openTripEdit(t) {
  const c = okOpcje(t);
  ovBox().innerHTML = `<div class="card tedit ok-str" style="width:min(520px,100%)"><h3>Wyjazd</h3>
    <div class="fld"><label>NAZWA WYJAZDU</label><input id="tname" class="lin" maxlength="80" value="${esc(t.name || "")}"></div>
    <div style="display:flex;gap:8px"><div class="fld" style="flex:1;min-width:0"><label>OD</label><input id="tfrom" type="date" class="lin" value="${esc(t.from || "")}"></div><div class="fld" style="flex:1;min-width:0"><label>DO</label><input id="tto" type="date" class="lin" value="${esc(t.to || "")}"></div></div>
    <div class="fld"><label>NOTATKI</label><textarea id="tnote" class="lin" rows="2" maxlength="1000" placeholder="Nocleg, dojazd, kto co bierze…">${esc(t.note || "")}</textarea></div>
    <div class="tflab">Okładka</div><button type="button" class="okrow" id="okrow"><span class="tpc">${c.svg(c.sel)}</span><span class="okrn"><b>${c.all.find(x => x[0] === c.sel)[1]}</b><i>${PORY[c.p]}</i></span><span class="okzm">Zmień</span></button>
    <button class="btn" id="tcovl" style="width:100%;margin:12px 0 8px">Kolor i ikona na liście</button><button class="btn pri" id="teok" style="width:100%">Gotowe</button></div>`;
  const upd = () => {
    tripSave();
    renderTrips();
  };
  $("tname").onchange = e => {
    t.name = e.target.value.trim().slice(0, 80);
    upd();
  };
  $("tnote").onchange = e => {
    t.note = e.target.value.slice(0, 1000);
    upd();
  };
  $("tfrom").onchange = e => {
    t.from = e.target.value;
    if (t.to && t.to < t.from) $("tto").value = t.to = t.from;
    upd();
  };
  $("tto").onchange = e => {
    t.to = e.target.value;
    if (t.from && t.to && t.to < t.from) $("tfrom").value = t.from = t.to;
    upd();
  };
  $("okrow").onclick = () => {
    const y = document.querySelector("#acctov>.tedit").scrollTop;
    openCoverPick(t, () => {
      openTripEdit(t);
      document.querySelector("#acctov>.tedit").scrollTop = y; /* z powrotem w to samo miejsce */
    });
  };
  $("tcovl").onclick = () => openTripCover(t);
  ovCover(t);
  $("teok").onclick = closeAccount;
}
/* przenoszenie celu na inny dzień: przytrzymanie wiersza (telefon i mysz) albo uchwyt ⠿; zwykłe dotknięcie dalej rozwija, a ruch przed upływem DRG_MS to przewijanie */
const DRG_MS = 320;
function bindTripDrag(box, t, rr) {
  const sc = $("v-wyjazdy");
  let d = null,
    raf = 0;
  const dayAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    return el && el.closest ? el.closest(".pday") : null;
  };
  const place = () => {
    d.g.style.left = d.cx - d.ox + "px";
    d.g.style.top = d.cy - d.oy + "px";
    const dd = dayAt(d.cx, d.cy);
    if (d.over === dd) return;
    if (d.over) d.over.classList.remove("over");
    if (dd) dd.classList.add("over");
    d.over = dd;
  };
  const loop = () => {
    raf = 0;
    if (!d) return;
    const H = window.innerHeight;
    let dy = 0;
    /* przewija dopiero, gdy palec ruszy w stronę krawędzi, nie od samego chwycenia przy niej */
    if (d.cy < 150 && d.cy < d.sy - 12) dy = -Math.ceil((150 - d.cy) / 6);
    else if (d.cy > H - 170 && d.cy > d.sy + 12) dy = Math.ceil((d.cy - (H - 170)) / 6);
    if (dy) {
      sc.scrollTop += Math.max(-24, Math.min(24, dy));
      place();
    }
    raf = requestAnimationFrame(loop);
  };
  const move = e => {
    if (!d || e.pointerId !== d.pid) return;
    d.cx = e.clientX;
    d.cy = e.clientY;
    place();
  };
  /* po puszczeniu kafelek dojeżdża na swoje miejsce */
  const settle = (g, it) => {
    const el = box.querySelector('.pit[data-ti="' + t.items.indexOf(it) + '"]'),
      r = el && el.getBoundingClientRect();
    if (!r || matchMedia("(prefers-reduced-motion:reduce)").matches) return g.remove();
    el.style.visibility = "hidden";
    g.classList.add("land");
    g.style.left = r.left + "px";
    g.style.top = r.top + "px";
    setTimeout(() => {
      g.remove();
      el.style.visibility = "";
    }, 190);
  };
  const end = e => {
    if (!d || e.pointerId !== d.pid) return;
    const cur = d,
      it = cur.it;
    d = null;
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", end);
    removeEventListener("pointercancel", end);
    if (cur.over) cur.over.classList.remove("over");
    cur.row.classList.remove("lift");
    const day = e.type === "pointercancel" ? null : dayAt(e.clientX, e.clientY);
    if (!day || !t.items.includes(it)) return settle(cur.g, it);
    const nd = +day.dataset.d,
      od = it.day || 0,
      trow = document.elementFromPoint(e.clientX, e.clientY).closest(".pit"),
      tgt = trow && trow !== cur.row ? t.items[+trow.dataset.ti] : null;
    if (nd === od && !tgt) return settle(cur.g, it);
    let before = null;
    if (tgt) {
      const rc = trow.getBoundingClientRect(),
        same = t.items.filter(z => z !== it && (z.day || 0) === nd);
      before = e.clientY < rc.top + rc.height / 2 ? tgt : same[same.indexOf(tgt) + 1] || null;
    }
    cmOpen.clear();
    t.items.splice(t.items.indexOf(it), 1);
    it.day = nd;
    if (before) t.items.splice(t.items.indexOf(before), 0, it);
    else t.items.push(it);
    tripSave();
    rr();
    settle(cur.g, it);
  };
  const start = (row, e) => {
    if (d) return;
    const rc = row.getBoundingClientRect(),
      g = row.cloneNode(true);
    g.classList.add("ghost");
    g.classList.remove("on");
    g.style.width = rc.width + "px";
    document.body.append(g);
    d = {
      it: t.items[+row.dataset.ti],
      row,
      g,
      pid: e.pointerId,
      cx: e.clientX,
      cy: e.clientY,
      sy: e.clientY,
      ox: e.clientX - rc.left,
      oy: Math.min(e.clientY - rc.top, 40),
      over: null
    };
    row.classList.add("lift");
    if (navigator.vibrate) navigator.vibrate(12);
    addEventListener("pointermove", move);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
    place();
    if (!raf) raf = requestAnimationFrame(loop);
  };
  box.querySelectorAll(".thandle").forEach(h =>
    h.addEventListener("pointerdown", e => {
      e.preventDefault();
      start(h.closest(".pit"), e);
    })
  );
  box.querySelectorAll(".pitb").forEach(b => {
    let tm = 0,
      p = null,
      held = false;
    const off = () => {
      clearTimeout(tm);
      tm = 0;
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", off);
      removeEventListener("pointercancel", off);
    };
    const mv = e => {
      if (Math.hypot(e.clientX - p.clientX, e.clientY - p.clientY) > 8) off();
    };
    b.addEventListener("pointerdown", e => {
      if (e.button || !e.isPrimary) return;
      off();
      p = e;
      held = false;
      tm = setTimeout(() => {
        off();
        if (!b.isConnected) return;
        held = true;
        start(b.closest(".pit"), p);
      }, DRG_MS);
      addEventListener("pointermove", mv);
      addEventListener("pointerup", off);
      addEventListener("pointercancel", off);
    });
    /* w trakcie przenoszenia strona nie może się przewijać palcem (iOS: tylko touchmove bez passive) */
    b.addEventListener("touchmove", e => d && e.cancelable && e.preventDefault(), { passive: false });
    b.addEventListener("contextmenu", e => (tm || d) && e.preventDefault());
    b.addEventListener(
      "click",
      e => {
        if (!held) return;
        held = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      true
    );
  });
}
/* eksport do kalendarza (.ics) */
function tripICS(t) {
  if (!t.from) {
    alert("Ustaw daty wyjazdu (Od), żeby wyeksportować do kalendarza.");
    return;
  }
  const esc2 = s =>
    String(s || "")
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\;")
      .replace(/,/g, "\\,")
      .replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""),
    L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mountained//PL", "CALSCALE:GREGORIAN"],
    D = tripDays(t);
  for (let d = 1; d <= D; d++) {
    const its = (t.items || []).filter(i => (i.day || 0) === d);
    if (!its.length && !(t.dn || {})[d]) continue;
    const iso = dayISO(t.from, d),
      nx = dayISO(t.from, d + 1);
    if (!iso) continue;
    const places = [...new Set(its.map(i => tripHike(i).r && tripHike(i).r.n).filter(Boolean))];
    const desc =
      its
        .map(i => {
          const x = tripHike(i);
          return "• " + i.n + (x.r && i.m !== "w" ? " (" + x.r.n + (x.h ? ", " + x.h.d : "") + ")" : "");
        })
        .join("\n") +
      ((t.dn || {})[d] ? "\n\n" + t.dn[d] : "") +
      (t.note ? "\n\n" + t.note : "");
    L.push(
      "BEGIN:VEVENT",
      "UID:" + t.id + "-" + d + "@hiked-there",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + iso.replace(/-/g, ""),
      "DTEND;VALUE=DATE:" + nx.replace(/-/g, ""),
      "SUMMARY:" +
        esc2(
          (t.name || "Wyjazd") +
            " · dzień " +
            d +
            (places.length ? " · " + places.join(", ") : t.mode === "w" && t.base && byIdW[t.base] ? " · " + byIdW[t.base].n : "")
        ),
      "DESCRIPTION:" + esc2(desc),
      "END:VEVENT"
    );
  }
  L.push("END:VCALENDAR");
  if (L.length < 6) {
    alert("Nie ma jeszcze żadnych dni z szlakami do wyeksportowania.");
    return;
  }
  const blob = new Blob([L.join("\r\n")], { type: "text/calendar;charset=utf-8" }),
    a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (String(t.name || "wyjazd").replace(/[^\w\-]+/g, "_") || "wyjazd") + ".ics";
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}
/* mapa wyjazdu */
/* zrobione szlaki do mojego profilu */
function pickTripBase(t) {
  let q = "";
  const draw = () => {
    const L = WINTER.R.filter(r => !q || norm(r.n + " " + (r.c || "")).includes(norm(q)))
      .sort((a, b) => b.k - a.k)
      .slice(0, 40);
    ovBox().innerHTML = `<div class="card" style="max-height:85vh;overflow:auto;width:min(560px,94vw)"><h3>Ośrodek wyjazdu</h3><div class="fld"><input id="bq" class="lin" type="search" placeholder="Szukaj ośrodka…" value="${esc(q)}"></div>${L.map(r => `<div class="frow bpk" data-id="${esc(r.id)}" style="cursor:pointer"><span>${flag((r.c || "").split(",")[0])} <b>${esc(r.n)}</b> <span class="small">${r.k} km</span></span><span>${t.base === r.id ? "✓" : "›"}</span></div>`).join("")}<div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="bclr" style="flex:1">${t.base ? "Usuń wybór" : "Pomiń"}</button><button class="btn" id="bcl" style="flex:1">Zamknij</button></div></div>`;
    const qi = $("bq");
    qi.oninput = () => {
      q = qi.value;
      const p = qi.selectionStart;
      draw();
      const n = $("bq");
      n.focus();
      n.setSelectionRange(p, p);
    };
    document.querySelectorAll(".bpk").forEach(
      el =>
        (el.onclick = () => {
          t.base = el.dataset.id;
          const r = byIdW[t.base];
          if (r && (!t.name || t.name === "Nowy wyjazd")) t.name = r.n;
          tripSave();
          closeAccount();
          renderTrips();
        })
    );
    $("bclr").onclick = () => {
      t.base = "";
      tripSave();
      closeAccount();
      renderTrips();
    };
    $("bcl").onclick = closeAccount;
  };
  draw();
}
const CGRW = ["#d6efff", "#bde3ff", "#a2d5fd", "#88c6f8", "#74b4f2", "#86aaea", "#9fb6dd", "#a6d4dc"],
  CGRS = ["#f1e3d0", "#e8d2b6", "#dec19e", "#d2ae8a", "#c99d7d", "#c7ac80", "#b5b58c", "#9fb398"]; // 8 odcieni domyślnego koloru: zima (niebieski) i lato (ziemia); własny kolor zostaje osobno
const cgrFor = t => (t && (t.mode || MODE) === "s" ? CGRS : CGRW).map(c => [c, covDark(c, 0.88)]),
  cgrDef = t => (t && (t.mode || MODE) === "s" ? 4 : 3);
/* ikony wyjazdu: na koncie nadal zapisany emoji (`TCOV[id].e`), rysujemy odpowiednik z IC; emoji spoza listy pokazuje się tak, jak jest */
const CEM = {
  "🏔️": ["mtns", "Ośnieżone góry"],
  "⛷️": ["ski", "Narciarz"],
  "🏂": ["board", "Snowboard"],
  "🥾": ["boot", "But"],
  "🎿": ["skis", "Narty"],
  "🌲": ["tree", "Drzewo"],
  "⛰️": ["mtn", "Góry"],
  "🗻": ["peak", "Szczyt"],
  "🚠": ["lift", "Kolejka"],
  "❄️": ["snow", "Śnieg"],
  "☀️": ["sun", "Słońce"],
  "🏕️": ["tent", "Namiot"],
  "🌄": ["dawn", "Wschód słońca"],
  "🧗": ["climb", "Wspinaczka"],
  "🍲": ["soup", "Jedzenie"],
  "🛷": ["sled", "Sanki"]
};
const noVS = e => String(e || "").replace(/\uFE0F/g, ""),
  CEMK = Object.fromEntries(Object.entries(CEM).map(([e, [k]]) => [noVS(e), k])),
  tripIc = e => IC[CEMK[noVS(e)]] || esc(e);
const myCover = t => TCOV[t.id] || (TCOV[t.id] = Object.assign({}, t.cover || {})); // każdy ustawia okładkę dla siebie (zapis w koncie), stara wspólna t.cover to tylko punkt wyjścia
const covDark = (hex, f) =>
  "#" +
  [1, 3, 5]
    .map(i =>
      Math.round(parseInt(hex.substr(i, 2), 16) * f)
        .toString(16)
        .padStart(2, "0")
    )
    .join(""); // własny kolor okładki: ten sam odcień + ciemniejszy koniec gradientu
/* jasne tło: ciemna ikona */
const covLight = g => 1.05 / (Math.max(lumHex(g[0]), lumHex(g[1])) + 0.05) < 2.3;
const tripCover = t => {
  const c = TCOV[t.id] || t.cover || {},
    h = [...String(t.id || "")].reduce((a, ch) => a + ch.charCodeAt(0), 0),
    g = /^#[0-9a-f]{6}$/i.test(c.k || "") ? [c.k, covDark(c.k, 0.62)] : cgrFor(t)[(c.c != null ? c.c : cgrDef(t)) % 8];
  return { d: covLight(g) ? " d" : "", bg: "linear-gradient(135deg," + g[0] + "," + g[1] + ")", e: c.e ? tripIc(c.e) : t.mode === "w" ? IC.ski : IC.boot };
};
const covHex = (h, sat, l) => {
  sat /= 100;
  l /= 100;
  const a = sat * Math.min(l, 1 - l),
    f = n => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
        .toString(16)
        .padStart(2, "0");
    };
  return "#" + f(0) + f(8) + f(4);
};
const covHsl = hex => {
  const r = parseInt(hex.substr(1, 2), 16) / 255,
    g = parseInt(hex.substr(3, 2), 16) / 255,
    b = parseInt(hex.substr(5, 2), 16) / 255,
    mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    l = (mx + mn) / 2,
    d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), d ? Math.round((d / (1 - Math.abs(2 * l - 1))) * 100) : 0, Math.round(l * 100)];
};
function openTripCover(t, openK) {
  const c = myCover(t),
    cv = tripCover(t),
    hasK = /^#[0-9a-f]{6}$/i.test(c.k || ""),
    hsl = hasK ? covHsl(c.k) : [210, 80, 55];
  const kg = k => "linear-gradient(135deg," + k + "," + covDark(k, 0.62) + ")";
  ovBox().innerHTML = `<div class="card" style="width:min(440px,94vw)"><h3>Okładka wyjazdu</h3><div class="tcover${cv.d}" id="cvprev" style="background:${cv.bg};cursor:default"><span class="tce">${cv.e}</span></div>
    <div class="tflab">Kolor</div><div class="cvg">${cgrFor(t)
      .map(
        (g, i) =>
          `<button data-c="${i}" class="${!hasK && (c.c != null ? c.c : -1) === i ? "on" : ""}" style="background:linear-gradient(135deg,${g[0]},${g[1]})" aria-label="Kolor ${i + 1}"></button>`
      )
      .join(
        ""
      )}<button id="cvkb" class="cvk ${hasK ? "on" : ""}" style="${hasK ? "background:" + kg(c.k) : ""}" aria-label="Własny kolor">${hasK ? "" : IC.pal}</button></div>
    <div class="cvkp" id="cvkp" style="display:${hasK || openK ? "block" : "none"}"><label>Odcień</label><input type="range" id="cvh" min="0" max="359" value="${hsl[0]}" class="cvr cvh"><label>Nasycenie</label><input type="range" id="cvs" min="20" max="100" value="${Math.max(20, hsl[1])}" class="cvr"><label>Jasność</label><input type="range" id="cvl" min="25" max="75" value="${Math.min(75, Math.max(25, hsl[2]))}" class="cvr"></div>
    <div class="tflab">Ikona</div><div class="cve">${Object.entries(CEM)
      .map(
        ([e, [k, n]]) =>
          `<button type="button" data-e="${e}" class="${noVS(c.e) === noVS(e) ? "on" : ""}" aria-pressed="${noVS(c.e) === noVS(e)}" aria-label="${n}">${IC[k]}</button>`
      )
      .join("")}</div>
    <button class="btn pri" id="cvok" style="width:100%">Gotowe</button></div>`;
  const redo = () => {
    scheduleSave();
    openTripCover(t);
    renderTrips(); // okno można też zamknąć obok albo systemowym „wstecz”
  };
  document.querySelectorAll("#acctov .cvg button[data-c]").forEach(
    b =>
      (b.onclick = () => {
        c.c = +b.dataset.c;
        delete c.k;
        redo();
      })
  );
  document.querySelectorAll("#acctov .cve button").forEach(
    b =>
      (b.onclick = () => {
        c.e = b.dataset.e;
        redo();
      })
  );
  const live = () => {
    c.k = covHex(+$("cvh").value, +$("cvs").value, +$("cvl").value);
    const g = kg(c.k);
    $("cvprev").style.background = g;
    $("cvprev").classList.toggle("d", covLight([c.k, covDark(c.k, 0.62)]));
    const kb = $("cvkb");
    kb.style.background = g;
    kb.textContent = "";
    kb.classList.add("on");
    document.querySelectorAll("#acctov .cvg button[data-c].on").forEach(b => b.classList.remove("on"));
    scheduleSave();
  };
  ["cvh", "cvs", "cvl"].forEach(id => (($(id).oninput = live), ($(id).onchange = () => renderTrips())));
  $("cvkb").onclick = () => {
    if (!hasK && !c.k) {
      live();
      $("cvkp").style.display = "block";
    } else $("cvkp").style.display = $("cvkp").style.display === "none" ? "block" : "none";
  };
  $("cvok").onclick = () => {
    closeAccount();
    renderTrips();
  };
}
function fmtN(n) {
  return (Math.round(n * 100) / 100).toString().replace(".", ",");
}
function splitBlock(k, ppl, chk, label, sh) {
  const am = sh && Object.keys(sh).length > 0;
  return `<div class="spblk" data-k="${k}"><div class="tflab">${label}</div><div class="seg spm" style="margin-bottom:6px"><button type="button" data-m="eq" class="${am ? "" : "on"}">Po równo</button><button type="button" data-m="am" class="${am ? "on" : ""}">Po kwotach</button></div>
  <div class="tspl speq" style="${am ? "display:none" : ""}">${ppl.map(p => `<label style="--pc:${pc(p)}"><input type="checkbox" class="spc" value="${esc(p)}" ${chk(p) ? "checked" : ""}> ${pn(p)}</label>`).join("")}</div>
  <div class="spam" style="${am ? "" : "display:none"}">${ppl.map(p => `<div class="frow" style="gap:8px"><span style="flex:1;min-width:0">${pn(p)}</span><input class="lin spa" data-p="${esc(p)}" inputmode="decimal" placeholder="0" value="${am && sh[p] > 0 ? esc(fmtN(sh[p])) : ""}" style="width:96px;flex:none;text-align:right"></div>`).join("")}<div class="small spsum" style="margin-top:4px;font-weight:600"></div></div></div>`;
}
function splitWire(root, totalOf) {
  root.querySelectorAll(".spblk").forEach(b => {
    if (b.dataset.w) return;
    b.dataset.w = "1";
    const num = i => {
      const v = parseFloat(String(i.value).replace(",", "."));
      return v > 0 ? v : 0;
    };
    const sum = (b._sum = () => {
      const tot = totalOf(b) || 0,
        el = b.querySelector(".spsum");
      let sm = 0;
      b.querySelectorAll(".spa").forEach(i => {
        sm += num(i);
      });
      sm = Math.round(sm * 100) / 100;
      const d = Math.round((tot - sm) * 100) / 100;
      el.style.color = tot > 0 && d !== 0 ? "#e5484d" : "";
      el.textContent =
        tot > 0 ? "Suma: " + fmtN(sm) + " z " + fmtN(tot) + (d === 0 ? " ✓" : d > 0 ? " · brakuje " + fmtN(d) : " · za dużo " + fmtN(-d)) : "Suma: " + fmtN(sm);
    });
    b.querySelectorAll(".spm button").forEach(
      x =>
        (x.onclick = () => {
          b.querySelectorAll(".spm button").forEach(y => y.classList.toggle("on", y === x));
          const am = x.dataset.m === "am";
          b.querySelector(".speq").style.display = am ? "none" : "";
          b.querySelector(".spam").style.display = am ? "" : "none";
          sum();
        })
    );
    b._auto = () => {
      const am = b.querySelector(".spm .on").dataset.m === "am";
      if (am) {
        const tot = totalOf(b) || 0,
          all = [...b.querySelectorAll(".spa")],
          typed = all.filter(i => i.dataset.auto !== "1" && num(i) > 0),
          emp = all.filter(i => i.dataset.auto === "1" || !(num(i) > 0));
        if (tot > 0 && emp.length === 1 && typed.length) {
          const rest = Math.round((tot - typed.reduce((q, i) => q + num(i), 0)) * 100) / 100;
          emp[0].value = rest > 0 ? fmtN(rest) : "";
          emp[0].dataset.auto = rest > 0 ? "1" : "";
        } else
          emp.forEach(i => {
            if (i.dataset.auto === "1") {
              i.value = "";
              i.dataset.auto = "";
            }
          });
      }
      sum();
    };
    b.querySelectorAll(".spa").forEach(i =>
      i.addEventListener("input", () => {
        i.dataset.auto = "";
        b._auto();
      })
    );
    b.querySelectorAll(".spm button").forEach(x => x.addEventListener("click", () => b._auto()));
    sum();
  });
  if (!root._spl) {
    root._spl = 1;
    root.addEventListener("input", e => {
      if (!e.target.classList.contains("spa")) root.querySelectorAll(".spblk").forEach(b => (b._auto ? b._auto() : b._sum && b._sum()));
    });
  }
}
function splitRead(b, a) {
  const am = b.querySelector(".spm .on").dataset.m === "am";
  if (!am) return { sp: [...b.querySelectorAll(".spc")].filter(x => x.checked).map(x => x.value), sh: null };
  const sh = {};
  let sm = 0;
  b.querySelectorAll(".spa").forEach(i => {
    const v = Math.round(parseFloat(String(i.value).replace(",", ".")) * 100) / 100;
    if (v > 0) {
      sh[i.dataset.p] = v;
      sm += v;
    }
  });
  const ks = Object.keys(sh);
  if (!ks.length) return { sp: [], sh: null };
  if (Math.abs(a - sm) > 1.005) return { err: "Kwoty osób muszą się sumować do kwoty wydatku (różnica maks. 1)." };
  return { sp: ks, sh };
}
