/* === wyjazdy: przeciąganie, ICS, mapa, nawigacja, okładka, podział kosztów === */
function openTrip(id) {
  const t = allTrips().find(x => x.id === id);
  tripOpen = id;
  cmOpen.clear();
  tripPrev = seenGet()[id] || 0;
  if (t) seenSet(id, Date.now());
  renderTrips();
  $("v-wyjazdy").scrollTop = 0;
}
/* przeciąganie szlaków między dniami */
function bindTripDrag(box, t, rr) {
  const sc = $("v-wyjazdy");
  let d = null,
    raf = 0;
  const dayAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    return el && el.closest ? el.closest(".tday") : null;
  };
  const loop = () => {
    raf = 0;
    if (!d) return;
    const H = window.innerHeight;
    let dy = 0;
    if (d.cy < 150) dy = -Math.ceil((150 - d.cy) / 6);
    else if (d.cy > H - 170) dy = Math.ceil((d.cy - (H - 170)) / 6);
    if (dy) sc.scrollTop += Math.max(-24, Math.min(24, dy));
    raf = requestAnimationFrame(loop);
  };
  box.querySelectorAll(".thandle").forEach(h =>
    h.addEventListener("pointerdown", e => {
      e.preventDefault();
      const row = h.closest(".tit");
      d = { idx: +row.dataset.ti, row, cx: e.clientX, cy: e.clientY, over: null };
      const g = row.cloneNode(true);
      g.classList.add("ghost");
      g.style.width = Math.min(row.offsetWidth, 420) + "px";
      g.style.left = e.clientX + "px";
      g.style.top = e.clientY + "px";
      g.style.opacity = ".92";
      document.body.append(g);
      d.g = g;
      row.style.visibility = "hidden";
      try {
        h.setPointerCapture(e.pointerId);
      } catch (_) {}
      if (!raf) raf = requestAnimationFrame(loop);
      h.onpointermove = ev => {
        if (!d) return;
        d.cx = ev.clientX;
        d.cy = ev.clientY;
        g.style.left = d.cx + "px";
        g.style.top = d.cy + "px";
        const dd = dayAt(d.cx, d.cy);
        if (d.over && d.over !== dd) d.over.classList.remove("over");
        if (dd) dd.classList.add("over");
        d.over = dd;
      };
      const end = ev => {
        if (!d) return;
        const cur = d;
        d = null;
        h.onpointermove = null;
        h.onpointerup = null;
        h.onpointercancel = null;
        cur.g.remove();
        cur.row.style.visibility = "";
        if (cur.over) cur.over.classList.remove("over");
        if (ev.type === "pointercancel") return;
        const day = dayAt(ev.clientX, ev.clientY);
        if (!day) return;
        const nd = +day.dataset.d,
          it = t.items[cur.idx];
        const tg = document.elementFromPoint(ev.clientX, ev.clientY),
          trow = tg && tg.closest ? tg.closest(".tit") : null;
        let before = null;
        if (trow && +trow.dataset.ti !== cur.idx) {
          const rc = trow.getBoundingClientRect(),
            j = +trow.dataset.ti;
          before = ev.clientY < rc.top + rc.height / 2 ? t.items[j] : t.items[j + 1] || null;
          if (!(ev.clientY < rc.top + rc.height / 2)) {
            const nx = t.items.slice(j + 1).find(z => (z.day || 0) === nd);
            before = nx || null;
          }
        }
        if (before === it) {
          it.day = nd;
          tripSave();
          rr();
          return;
        }
        t.items.splice(cur.idx, 1);
        it.day = nd;
        if (before && t.items.includes(before)) t.items.splice(t.items.indexOf(before), 0, it);
        else t.items.push(it);
        tripSave();
        rr();
      };
      h.onpointerup = end;
      h.onpointercancel = end;
    })
  );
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
async function tripToProfile(t) {
  const done = (t.items || []).filter(i => i.ok);
  if (!done.length) {
    alert("Najpierw odhacz ✓ szlaki, które zrobiłeś.");
    return;
  }
  if (!(await appConfirm("Oznaczyć " + done.length + " " + plur(done.length, "szlak", "szlaki", "szlaków") + " jako zrobione w Twoim profilu (lato)?"))) return;
  const dt = t.from ? new Date(t.from + "T12:00:00") : new Date();
  let n = 0;
  done.forEach(i => {
    const r = byIdS[i.p];
    if (!r) return;
    const idx = (r.hikes || []).findIndex(h => hkIs(h, i.n));
    if (idx < 0) return;
    let v = sVisits[i.p];
    if (!v) {
      v = sVisits[i.p] = newEntry("v");
      v.stays = [{ y: String(dt.getFullYear()), m: String(dt.getMonth() + 1) }];
    }
    v.s = "v";
    v.done = v.done || {};
    v.hp = v.hp || {};
    if (!v.done[idx]) {
      v.done[idx] = 1;
      n++;
    }
    delete v.hp[idx];
  });
  syncVisits();
  scheduleSave();
  renderAll();
  alert("Gotowe: " + n + " " + plur(n, "nowy szlak", "nowe szlaki", "nowych szlaków") + " dodano do profilu ✓");
}
function pickTripBase(t) {
  let q = "";
  const draw = () => {
    const L = WINTER.R.filter(r => !q || norm(r.n + " " + (r.c || "")).includes(norm(q)))
      .sort((a, b) => b.k - a.k)
      .slice(0, 40);
    ovBox().innerHTML = `<div class="card" style="max-height:85vh;overflow:auto;width:min(560px,94vw)"><h3>Domyślny ośrodek</h3><div class="small" style="margin:-4px 0 8px">Zwykle jeździ się w jednym miejscu. Pozostałe dni i dodatkowe punkty dodasz osobno.</div><div class="fld"><input id="bq" class="lin" type="search" placeholder="Szukaj ośrodka…" value="${esc(q)}"></div>${L.map(r => `<div class="frow bpk" data-id="${esc(r.id)}" style="cursor:pointer"><span>${flag((r.c || "").split(",")[0])} <b>${esc(r.n)}</b> <span class="small">${r.k} km</span></span><span>${t.base === r.id ? "✓" : "›"}</span></div>`).join("")}<div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="bclr" style="flex:1">${t.base ? "Usuń wybór" : "Pomiń"}</button><button class="btn" id="bcl" style="flex:1">Zamknij</button></div></div>`;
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
const CEM = ["🏔️", "⛷️", "🏂", "🥾", "🎿", "🌲", "⛰️", "🗻", "🚠", "❄️", "☀️", "🏕️", "🌄", "🧗", "🍲", "🛷"];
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
const tripCover = t => {
  const c = TCOV[t.id] || t.cover || {},
    h = [...String(t.id || "")].reduce((a, ch) => a + ch.charCodeAt(0), 0),
    g = /^#[0-9a-f]{6}$/i.test(c.k || "") ? [c.k, covDark(c.k, 0.62)] : cgrFor(t)[(c.c != null ? c.c : cgrDef(t)) % 8];
  return { g0: g[0], g1: g[1], bg: "linear-gradient(135deg," + g[0] + "," + g[1] + ")", e: c.e || (t.mode === "w" ? IC.ski : IC.boot) };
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
  ovBox().innerHTML = `<div class="card" style="width:min(440px,94vw)"><h3>Okładka wyjazdu</h3><div class="sub">Kolor i ikona są tylko Twoje, każdy uczestnik ustawia własne.</div><div class="tcover" id="cvprev" style="background:${cv.bg};cursor:default"><span class="tce">${cv.e}</span></div>
    <div class="tflab">Kolor</div><div class="cvg">${cgrFor(t)
      .map(
        (g, i) =>
          `<button data-c="${i}" class="${!hasK && (c.c != null ? c.c : -1) === i ? "on" : ""}" style="background:linear-gradient(135deg,${g[0]},${g[1]})" aria-label="Kolor ${i + 1}"></button>`
      )
      .join(
        ""
      )}<button id="cvkb" class="cvk ${hasK ? "on" : ""}" style="${hasK ? "background:" + kg(c.k) : ""}" aria-label="Własny kolor">${hasK ? "" : IC.pal}</button></div>
    <div class="cvkp" id="cvkp" style="display:${hasK || openK ? "block" : "none"}"><label>Odcień</label><input type="range" id="cvh" min="0" max="359" value="${hsl[0]}" class="cvr cvh"><label>Nasycenie</label><input type="range" id="cvs" min="20" max="100" value="${Math.max(20, hsl[1])}" class="cvr"><label>Jasność</label><input type="range" id="cvl" min="25" max="75" value="${Math.min(75, Math.max(25, hsl[2]))}" class="cvr"></div>
    <div class="tflab">Ikona</div><div class="cve">${CEM.map(e => `<button data-e="${e}" class="${c.e === e ? "on" : ""}">${e}</button>`).join("")}</div>
    <button class="btn pri" id="cvok" style="width:100%">Gotowe</button></div>`;
  const redo = () => {
    scheduleSave();
    openTripCover(t);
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
    const kb = $("cvkb");
    kb.style.background = g;
    kb.textContent = "";
    kb.classList.add("on");
    document.querySelectorAll("#acctov .cvg button[data-c].on").forEach(b => b.classList.remove("on"));
    scheduleSave();
  };
  ["cvh", "cvs", "cvl"].forEach(id => ($(id).oninput = live));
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
  <div class="spam" style="${am ? "" : "display:none"}">${ppl.map(p => `<div class="frow" style="gap:8px"><span style="flex:1;min-width:0">${pn(p)}</span><input class="lin spa" data-p="${esc(p)}" inputmode="decimal" placeholder="0" value="${am && sh[p] > 0 ? esc(fmtN(sh[p])) : ""}" style="width:96px;flex:none;padding:6px 10px;min-height:0;font-size:var(--t13);text-align:right"></div>`).join("")}<div class="small spsum" style="margin-top:4px;font-weight:600"></div></div></div>`;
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
