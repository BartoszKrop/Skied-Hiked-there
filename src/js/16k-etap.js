/* === wyjazd: co jest potrzebne teraz (karta nad planem), zamknięcie po powrocie, obraz z wyjazdu, szybkie wyjście ze strony miejsca === */
/* "p" przed wyjazdem, "d" w trakcie, "k" po powrocie, "" bez dat */
function tripStage(t) {
  if (!t.from) return "";
  const n = isoDay(new Date());
  return tripEnded(t) ? "k" : t.from <= n ? "d" : "p";
}
/* cele do potwierdzenia: zimą ośrodki, latem szlaki i szczyty; bez wpisów własnych */
function tripGoals(t) {
  const W = t.mode === "w",
    bs = tripBase(t),
    seen = {},
    L = [];
  const add = (id, k, n) => {
    const key = id + "|" + k;
    if (seen[key]) return;
    seen[key] = 1;
    L.push({ id, k, n, key });
  };
  if (W && bs) add(bs.id, "", bs.n);
  (t.items || []).forEach(i => {
    const r = i.p && !i.custom && byId[i.p];
    if (!r || !i.day) return;
    if (W) return add(r.id, "", r.n);
    const k = (r.hikes || []).findIndex(h => hkIs(h, i.n));
    if (k >= 0) add(r.id, k, i.n);
  });
  return L;
}
const goalDone = (t, g) => {
  const v = (t.mode === "w" ? wVisits : sVisits)[g.id];
  return !!v && v.s === "v" && (g.k === "" || !!(v.done && v.done[g.k]));
};
/* wiersz zadania: ikona, co, szczegół i jeden przycisk; zrobione = ptaszek zamiast przycisku */
const stRow = (ic, a, b, act, lab, ok) =>
  `<div class="tgw${ok ? " ok" : ""}"><span class="tgi">${ok ? IC.check : IC[ic]}</span><span class="tgx"><b>${a}</b>${b ? `<small>${b}</small>` : ""}</span>${act ? `<button type="button" class="btn sm" data-st="${act}">${tr(lab)}</button>` : ""}</div>`;
/* czy lista „do ustalenia” tego wyjazdu jest rozwinięta (pamięć tej przeglądarki) */
const tgOpen = id => {
  try {
    return localStorage.getItem("skibeen.tgp." + id) === "1";
  } catch (e) {
    return false;
  }
};
/* s = { my: moje saldo, n: liczba osób w moich przelewach, dm: kwota, me, shared } z renderTrips */
function stageHtml(t, s) {
  const g = tripStage(t);
  if (!g || RO || (t.demo && g !== "p")) return "";
  const W = t.mode === "w",
    left = (t.shop || []).filter(x => !x.ok).length,
    box = (ttl, x) => (x ? `<section class="tgb"><h2>${tr(ttl)}</h2>${x}</section>` : "");
  if (g === "p") {
    const pr = t.items.filter(i => !i.day),
      mine = pr.filter(i => !(i.v || {})[s.me]).length,
      pk = PACKS.find(x => !x.tpl && (x.mode || "s") === t.mode && (x.items || []).some(i => !i.ok)),
      done = pk ? pk.items.filter(i => i.ok).length : 0,
      D = tripDays(t),
      free = W ? 0 : Array.from({ length: D }, (_, k) => k + 1).filter(d => !t.items.some(i => i.day === d) && !(t.dn[d] || "").trim()).length;
    const rows = [
        W && !tripBase(t) ? stRow("mtn", tr("Ośrodek"), tr("jeszcze nie wybrany"), "base", "Wybierz") : "",
        pr.length
          ? stRow(
              "chat",
              tr("Propozycje"),
              pr.length + (s.shared && mine ? ", " + tr("bez Twojego głosu") + ": " + mine : ""),
              "props",
              s.shared && mine ? "Zagłosuj" : "Zobacz"
            )
          : "",
        free ? stRow(W ? "mtn" : "foot", tr("Dni bez planu"), free + " " + tr("z") + " " + D, "", "") : "",
        pk ? stRow("pack", tr("Pakowanie"), done + " " + tr("z") + " " + pk.items.length, "pack:" + pk.id, "Lista") : "",
        left ? stRow("cart", tr("Do kupienia"), packN(left), "shop", "Lista") : ""
      ].filter(Boolean),
      off = offRow(t),
      n = rows.length;
    if (!n) return off ? `<section class="tgb">${off}</section>` : "";
    /* wszystko w jednym wierszu z liczbą; rozwinięcie pamiętane na wyjazd */
    const open = tgOpen(t.id);
    return `<section class="tgb tgp"><button type="button" class="aci tgpb" data-st="tgp" aria-expanded="${open}">${IC.flag}<span><b>${tr(n + " " + plur(n, "rzecz", "rzeczy", "rzeczy") + " do ustalenia")}</b></span>${IC.chev}</button><div class="tgpl"${open ? "" : " hidden"}>${rows.join("")}${off}</div></section>`;
  }
  if (g === "d") {
    const d = Math.round((new Date(isoDay(new Date())) - new Date(t.from)) / 864e5) + 1,
      its = t.items.filter(i => i.day === d),
      r = its.map(i => tripHike(i).r).find(Boolean) || tripBase(t),
      note = (t.dn[d] || "").trim(),
      tr2 = tripRtStage(t, its),
      nm = its.length ? its.map(i => (i.m === "w" && !i.custom && byIdW[i.p] ? sname(byIdW[i.p]) : i.n)).join(", ") : r ? sname(r) : "";
    return (
      `<section class="tgb tgn"><small>${tr("Dziś")}, ${new Date().toLocaleDateString(LOC(), { weekday: "long" })}</small>${nm ? `<h2 class="tgnm">${esc(nm)}</h2>` : ""}${r ? `<div class="tgf">${placeSum(r)}</div>` : ""}${note ? `<div class="tgnt">${esc(note)}</div>` : ""}${
        r
          ? `<div class="tg2"><button type="button" class="btn" data-st="open:${esc(r.id)}">${tr(W ? "Trasy" : "Miejsce")}</button><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${r.y},${r.x}">${tr("Dojazd")}</a>${tr2.one}</div>`
          : ""
      }${tr2.row}${NR_ON ? `<button type="button" class="btn" data-st="rec">${IC.rec}${nrLabel()}</button>` : ""}<button type="button" class="btn pri" data-st="cost">${IC.plus}${tr("Dodaj wydatek")}</button></section>` +
      (offAll()[t.id] || !navigator.onLine ? "" : `<section class="tgb">${offRow(t)}</section>`)
    );
  }
  /* po powrocie: znika, gdy wszystko zrobione */
  const G = tripGoals(t),
    went = tripMine(t),
    rated = G.filter(x => goalDone(t, x) && (W ? rateOn() : true)),
    even = !s.shared || Math.abs(s.my) < 0.005,
    rows =
      (G.length ? stRow("flag", tr("Byliście wszędzie?"), esc(G.map(x => x.n).join(", ")), went ? "" : "went", "Potwierdź", went) : "") +
      (s.shared && t.costs.length
        ? stRow(
            "wallet",
            tr("Rozliczenie"),
            even
              ? tr("nic nie zostało do oddania")
              : tr(s.my > 0 ? "dostajesz" : "oddajesz") + " " + s.dm(Math.abs(s.my)) + (s.n > 1 ? ", " + s.n + " " + tr("osób") : ""),
            even ? "" : "costs",
            "Koszty",
            even
          )
        : "") +
      (G.length ? stRow("img", tr("Obrazek z wyjazdu"), "", "img", "Pokaż") : ""),
    stars = rated
      .map(x => {
        const v = (W ? wVisits : sVisits)[x.id],
          n = x.k === "" ? v.r || 0 : (v.hr || {})[x.k] || 0;
        return `<div class="tgq"><b>${esc(x.n)}</b><span class="lwqs">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-rt="${esc(x.key)}" data-r="${i}" class="${n >= i ? "on" : ""}" aria-label="${i}/5">${starSvg}</button>`).join("")}</span></div>`;
      })
      .join("");
  return box(tripClosed(t) ? "Po wyjeździe" : "Zamknij wyjazd", rows) + (stars ? box("Jak było?", stars) : "");
}
function stageBind(t, box, rr) {
  box.querySelectorAll("[data-st]").forEach(
    b =>
      (b.onclick = () => {
        const [k, x] = b.dataset.st.split(":");
        if (k === "tgp") {
          const l = box.querySelector(".tgpl"),
            on = l.hidden;
          l.hidden = !on;
          b.setAttribute("aria-expanded", on);
          try {
            localStorage.setItem("skibeen.tgp." + t.id, on ? "1" : "");
          } catch (e) {}
        } else if (k === "rtgo") tripRtOpen(t, t.items[+x], true);
        else if (k === "rtpick") {
          const it = t.items[+x],
            q = tripRtOk(it);
          (q && tripRt(it, q.r) ? tripRtOpen : tripRtPick)(t, it);
        } else if (k === "base") $("tbase") && $("tbase").click();
        else if (k === "props") box.querySelector(".pday.t0").scrollIntoView({ behavior: "smooth", block: "center" });
        else if (k === "pack") {
          packOpen = x;
          show("pakowanie");
          renderPacks(true);
        } else if (k === "shop" || k === "costs") tripTabSet("k");
        else if (k === "open") openSheet(x);
        else if (k === "rec") nrGo(t.mode);
        else if (k === "cost") openQuickCost({ id: 1, tid: t.id });
        else if (k === "went") finishTrip(t);
        else if (k === "img") tripImage(t);
        else if (k === "off") offSave(t);
      })
  );
  box.querySelectorAll("[data-rt]").forEach(
    b =>
      (b.onclick = () => {
        const [id, k] = b.dataset.rt.split("|"),
          v = (t.mode === "w" ? wVisits : sVisits)[id],
          n = +b.dataset.r;
        if (!v) return;
        if (k === "") v.r = v.r === n ? 0 : n;
        else {
          v.hr = v.hr || {};
          if (v.hr[k] === n) delete v.hr[k];
          else v.hr[k] = n;
        }
        scheduleSave();
        renderAll();
        rr();
      })
  );
}
/* które cele zapisać u siebie: wszystko zaznaczone, odznacza się to, co nie wyszło; null = zamknięte bez zapisu */
function askGoals(t, G) {
  return new Promise(res => {
    const ov = ovBox();
    let done = false;
    const end = x => {
      if (done) return;
      done = true;
      closeAccount();
      res(x);
    };
    ov.innerHTML = `<div class="card rtwn"><h3>${tr("Gdzie byliście?")}</h3><div class="rtchl">${G.map(g => `<label class="rtchk"><input type="checkbox" checked data-k="${esc(g.key)}"><b>${esc(g.n)}</b><small>${goalDone(t, g) ? tr("już zaliczone") : ""}</small></label>`).join("")}</div><button type="button" class="btn pri" id="goalok" style="width:100%">${tr("Zapisz u mnie")}</button><button type="button" id="lclose" hidden></button></div>`;
    $("lclose").onclick = () => end(null);
    $("goalok").onclick = () => end(new Set([...ov.querySelectorAll("input:checked")].map(i => i.dataset.k)));
  });
}
/* obraz 9:16 z wyjazdu: jego okładka, nazwa, daty i cele */
async function tripImage(t) {
  await openShare(trip3dOne(t) ? "trip3" : "trip", t);
}
async function obrTrip(t) {
  const { cv, c, rnd } = obrNew(okHash(t.id) + 11),
    { k, p, m } = okWybor(t),
    P = NIEBO[m][p],
    svg = (
      k ? okSvg(k, { m, p, W: 330, H: 220, seed: okHash(t.id) + 11 }) : granDni(okDni(t), { W: 330, H: 220, top: 104, seed: okHash(t.id) + 11, pora: p })
    ).replace(/<text[\s\S]*?<\/text>/g, ""),
    sized = svg.replace(/<svg [^>]*>/, s => {
      const vb = (s.match(/viewBox="([^"]+)"/) || [0, "0 0 330 220"])[1];
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1620" height="1080" viewBox="${vb}" preserveAspectRatio="xMidYMax slice">`;
    }),
    G = tripGoals(t).filter(g => !tripMine(t) || goalDone(t, g)),
    dk = P.dk,
    ink = dk ? "#14203a" : "#fff",
    front = m === "w" ? GR_C.w.front : GR_C.s.front;
  c.fillStyle = P.sky[0]; // góra rysunku ma ten sam kolor, więc nie widać łączenia
  c.fillRect(0, 0, OBR.W, OBR.H);
  c.drawImage(await obrImg(sized), -270, 470, 1620, 1080);
  c.fillStyle = front;
  c.fillRect(0, 1546, OBR.W, OBR.H);
  const { s, L } = obrName(c, t.name || tr("Wyjazd"), 876);
  let y = 170 + s * 0.8;
  L.forEach(x => (obrTxt(c, x, OBR.L, y, s, 876, { c: ink }), (y += s * 0.98)));
  if (t.from) obrTxt(c, tripSpan(t), OBR.L, y - s * 0.98 + 66, 44, 876, { w: 600, f: OBR.F, c: ink });
  /* cele: najwyżej 5 wierszy na ciemnym pasie */
  const show5 = G.slice(0, 5),
    bh = 84 * show5.length + 250;
  c.fillStyle = "rgba(10,20,38,.62)";
  c.beginPath();
  c.roundRect(OBR.L - 24, 1530 - bh, OBR.R - OBR.L + 48, bh, 40);
  c.fill();
  show5.forEach((g, i) => obrTxt(c, g.n + (i === 4 && G.length > 5 ? " +" + (G.length - 5) : ""), OBR.L + 16, 1530 - bh + 92 + i * 84, 64, 820));
  const cells = [[String(G.length), tr(m === "w" ? plur(G.length, "ośrodek", "ośrodki", "ośrodków") : plur(G.length, "cel", "cele", "celów"))]];
  if (tripDays(t)) cells.push([String(tripDays(t)), tr(plur(tripDays(t), "dzień", "dni", "dni"))]);
  cells.forEach(([v, l], i) => {
    const w = obrTxt(c, v, OBR.L + 16 + i * 250, 1490, 84, 200);
    obrTxt(c, l, OBR.L + 28 + w + i * 250, 1490, 34, 190 - w, { w: 600, f: OBR.F, c: "#dbe7fb" });
  });
  obrTxt(c, "mountained.pl", OBR.R - 16, 1490, 46, 330, { a: "right" });
  return cv;
}
/* „Kto ze mną?” ze strony miejsca lub szczytu: miejsce już znane, zostaje dzień; resztę można dopisać w pełnym formularzu */
function outQuick(pid, hike) {
  const r = byId[pid];
  if (!r) return;
  if (!outOn()) return openLogin();
  const now = new Date(),
    iso = d => isoDay(d),
    next = wd => {
      const d = new Date(now);
      d.setDate(d.getDate() + ((wd - d.getDay() + 7) % 7 || 7));
      return d;
    },
    sa = next(6),
    su = new Date(sa),
    s2 = new Date(sa);
  su.setDate(su.getDate() + 1);
  s2.setDate(s2.getDate() + 7);
  const D = [sa, su, s2];
  let day = iso(sa),
    free = 3,
    join = "open";
  const h = hike === "" || hike === undefined ? null : r.hikes[hike],
    ov = ovBox();
  SOC.ov = "outform";
  ov.innerHTML = `<div class="card oqk ok-form"><h3>${tr("Kto ze mną?")}</h3><div class="sub">${esc(h ? h.n + ", " + r.n : r.n)}</div>
    <div class="oqd">${D.map(d => `<button type="button" data-d="${iso(d)}"><i>${d.toLocaleDateString(LOC(), { weekday: "short" })}</i><b>${d.getDate()}</b><i>${d.toLocaleDateString(LOC(), { month: "short" })}</i></button>`).join("")}<label class="oqx"><i>${tr("inny")}</i><b>…</b><i></i><input type="date" data-dd="0" min="${iso(now)}" aria-label="${tr("Inny dzień")}"></label></div>
    <div class="oqr"><span>${tr("Wolne miejsca")}</span><span class="oqs"><button type="button" data-n="-1" aria-label="${tr("Mniej")}">−</button><b id="oqn">3</b><button type="button" data-n="1" aria-label="${tr("Więcej")}">+</button></span></div>
    <div class="oqr"><span>${tr("Dołączanie")}</span><span class="fchips"><button type="button" class="fc2" data-j="open">${tr("od razu")}</button><button type="button" class="fc2" data-j="approval">${tr("po mojej zgodzie")}</button></span></div>
    <button type="button" class="btn pri" id="oqok" style="width:100%">${tr("Dodaj wyjście")}</button><button type="button" class="oqm" id="oqm">${tr("Godzina, zbiórka i opis")}</button></div>`;
  const box = ov.querySelector(".oqk"),
    dt = box.querySelector(".oqx input"),
    paint = () => {
      let hit = false;
      box.querySelectorAll(".oqd button").forEach(b => {
        const on = b.dataset.d === day;
        if (on) hit = true;
        b.setAttribute("aria-pressed", String(on));
      });
      const x = box.querySelector(".oqx"),
        d = new Date(day + "T12:00:00");
      x.classList.toggle("on", !hit);
      x.querySelector("i").textContent = hit ? tr("inny") : d.toLocaleDateString(LOC(), { weekday: "short" });
      x.querySelector("b").textContent = hit ? "…" : d.getDate();
      x.querySelectorAll("i")[1].textContent = hit ? "" : d.toLocaleDateString(LOC(), { month: "short" });
      $("oqn").textContent = free;
      box.querySelectorAll("[data-j]").forEach(b => b.classList.toggle("on", b.dataset.j === join));
    };
  box.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.d) day = b.dataset.d;
    else if (b.dataset.n) free = Math.max(1, Math.min(49, free + +b.dataset.n));
    else if (b.dataset.j) join = b.dataset.j;
    else return;
    paint();
  });
  dt.onchange = () => {
    if (dt.value && dt.value >= iso(now)) day = dt.value;
    paint();
  };
  $("oqm").onclick = () => outForm({ pid, hike: h ? h.n : "", day, lim: free + 1, join });
  $("oqok").onclick = async () => {
    $("oqok").disabled = true;
    const ok = await socAct("create_outing", {
      pid,
      pmode: MODE,
      pday: day,
      pdescr: "",
      plim: free + 1,
      pjoin: join,
      pmeet: "",
      ptrip: null,
      ptday: null,
      phike: h ? h.n : null
    });
    if (!ok) return ($("oqok").disabled = false);
    closeAccount();
    toast("Wyjście utworzone ✓");
    await loadOutings();
  };
  paint();
}
