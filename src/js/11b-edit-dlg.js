/* === mini okno edycji: wizyty zimą i notatki (ośrodek, hub, szlak) są tylko do odczytu; zębatka/ołówek otwiera okno ze „Zatwierdź” === */
// editDlg({title, html, mount(box), close(), del()}): zmiany zapisują się NA BIEŻĄCO (obsługuje to `mount`: każdy input/change od razu zapisuje do `visits`); przycisk „Zapisz” jest tylko formalnością i zamknięciem okna.
// Każde zamknięcie (przycisk, Esc, kliknięcie w tło) woła `close()` (odświeżenie widoku + wymuszony zapis), więc nic nie ginie. Anuluj nie istnieje.
function editDlg(o) {
  const old = $("appdlg");
  if (old) old.remove();
  const bg = document.createElement("div");
  bg.id = "appdlg";
  bg.className = "okbot";
  bg.innerHTML = `<div class="dlgc edc ok-form" role="dialog"><button type="button" class="ovx edx" aria-label="${tr("Zamknij")}">✕</button><div class="edt"></div><div class="edb">${o.html}</div><div class="edh">${tr("Zmiany zapisują się automatycznie")} ✓</div><div class="dlgb edf">${o.del ? `<button type="button" class="btn edel">${tr("Usuń")}</button>` : ""}<button type="button" class="btn pri" data-a="ok">${tr("Zapisz")}</button></div></div>`;
  bg.querySelector(".edt").textContent = o.title;
  bg.querySelector(".edx").onclick = () => close();
  const box = bg.querySelector(".edb");
  let done = false;
  const close = () => {
    if (done) return;
    done = true;
    bg.remove();
    document.removeEventListener("keydown", kd, true);
    try {
      scheduleSave();
      clearTimeout(saveTimer);
      flush();
    } catch (e) {}
    if (o.close) o.close();
  };
  const kd = e => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    }
  };
  bg.querySelector('[data-a="ok"]').onclick = close;
  bg.addEventListener("mousedown", e => {
    if (e.target === bg) close();
  });
  const dl = bg.querySelector(".edel");
  if (dl)
    dl.onclick = () => {
      if (!dl.classList.contains("arm")) {
        dl.classList.add("arm");
        dl.textContent = tr("Usunąć?");
        setTimeout(() => {
          if (dl.isConnected) {
            dl.classList.remove("arm");
            dl.textContent = tr("Usuń");
          }
        }, 3000);
      } else {
        o.del();
        close();
      }
    };
  document.addEventListener("keydown", kd, true);
  bg._x = close;
  document.body.append(bg);
  if (o.mount) o.mount(box);
  return box;
}
const edNum = (el, max) => {
  const n = parseFloat(String(el.value).replace(",", "."));
  return isFinite(n) && n > 0 ? Math.min(max, Math.round(n * 10) / 10) : 0;
};
function stSummary(st) {
  const o = st.dl && st.dl.length ? hiOwn(st) : { d: +st.d || 0, km: +st.km || 0, vm: +st.vm || 0 };
  return [o.d > 0 ? `${o.d} ${plur(o.d, "dzień", "dni", "dni")}` : "", o.km > 0 ? `${hiF(o.km)} km` : "", o.vm > 0 ? `max ${hiF(o.vm)} km/h` : ""]
    .filter(Boolean)
    .join(" · ");
}
// Wiersz wizyty (zima) tylko do odczytu + zębatka.
function stayRoHtml(st, i) {
  const t = (+st.m ? MONTHS[+st.m - 1] + " " : "") + (st.y || "—"),
    s = st.dl && st.dl.length ? "" : stSummary(st);
  return `<div class="stay ro" data-i="${i}"><div class="sti"><b>${esc(t)}</b>${s ? `<span class="sts">${esc(s)}</span>` : ""}</div><button type="button" class="btn sm sgear" data-i="${i}" title="Edytuj wizytę" aria-label="Edytuj wizytę">${IC.edit}</button></div>`;
}
// i = -1: nowa wizyta; powstaje dopiero przy pierwszej zmianie w oknie (puste okno nic nie dodaje), potem każda zmiana zapisuje od razu.
function stayEdit(i) {
  const v = visits[curId];
  if (!v) return;
  let st = i >= 0 ? v.stays[i] : null,
    pushed = !!st,
    gone = false;
  const cy = new Date().getFullYear(),
    s0 = st || { y: "", m: "", d: 0 },
    own = s0.dl && s0.dl.length ? hiOwn(s0) : { d: +s0.d || 0, km: +s0.km || 0, vm: +s0.vm || 0 };
  const val = x => (x > 0 ? x : "");
  const apply = b => {
    if (gone) return;
    const q = k => b.querySelector(k),
      y = q("#edy").value,
      m = q("#edm").value,
      d = Math.min(99, Math.max(0, parseInt(q("#edd").value, 10) || 0)),
      km = edNum(q("#edk"), 99999),
      vm = edNum(q("#edv"), 250);
    if (!st) {
      if (!y && !m && !d && !km && !vm) return;
      st = { y: "", m: "", d: 0 };
    }
    st.y = y || st.y || String(cy);
    st.m = m;
    st.d = d;
    if (km > 0 || st.dl) st.km = km;
    else delete st.km;
    if (vm > 0) st.vm = vm;
    else if (st.dl) st.vm = null;
    else delete st.vm;
    if (!pushed) {
      v.stays.push(st);
      pushed = true;
    }
    v.stays = sortStays(v.stays);
    scheduleSave();
  };
  editDlg({
    title: tr(i < 0 ? "Nowa wizyta" : "Edytuj wizytę"),
    html: `<div class="edr"><div class="edf1"><label>${tr("Rok")}</label><select class="sel" id="edy">${yearOpts(s0.y, cy, Math.min(1980, +s0.y || 1980), true)}</select></div><div class="edf1 w2"><label>${tr("Miesiąc")}</label><select class="sel" id="edm">${monthOpts(s0.m)}</select></div></div>
      <div class="edr"><div class="edf1"><label>${tr("Dni")}</label><input class="lin" id="edd" inputmode="numeric" maxlength="2" value="${val(own.d)}"></div><div class="edf1"><label>${tr("Kilometry")}</label><input class="lin" id="edk" inputmode="decimal" maxlength="6" value="${val(own.km)}"></div><div class="edf1"><label>${tr("Maks. km/h")}</label><input class="lin" id="edv" inputmode="decimal" maxlength="5" value="${val(own.vm)}"></div></div>`,
    mount: b =>
      b.querySelectorAll("select,input").forEach(e => {
        e.oninput = e.onchange = () => apply(b);
      }),
    del: () => {
      gone = true;
      if (pushed) {
        const k = v.stays.indexOf(st);
        if (k >= 0) v.stays.splice(k, 1);
        scheduleSave();
      }
    },
    close: () => {
      renderAll();
      renderSheet();
    }
  });
}
// Notatki: widok tylko do odczytu + zębatka (ośrodek/hub) lub ołówek (szlak, bo karta szlaku ma już zębatkę opcji).
function noteView(text, key, icon) {
  const t = (text || "").trim();
  return `<div class="nview"><div class="ntx${t ? "" : " empty"}">${t ? esc(text) : tr("Brak notatki")}</div><button type="button" class="btn sm nedit" data-nk="${key}" title="${tr("Edytuj notatkę")}" aria-label="${tr("Edytuj notatkę")}">${icon || IC.edit}</button></div>`;
}
function noteEdit(key) {
  const v = visits[curId];
  if (!v) return;
  const hk = key !== "res",
    hi = hk ? +key.slice(1) : -1,
    cur = hk ? (v.hn && v.hn[hi]) || "" : v.n || "";
  editDlg({
    title: tr("Notatka"),
    html: `<textarea id="edn" rows="6" placeholder="${tr("np. śnieg, kolejki, z kim, gdzie jedliśmy…")}">${esc(cur)}</textarea>`,
    mount: b => {
      const t = b.querySelector("#edn");
      t.focus();
      t.setSelectionRange(t.value.length, t.value.length);
      t.oninput = () => {
        if (hk) {
          v.hn = v.hn || {};
          if (t.value.trim()) v.hn[hi] = t.value;
          else delete v.hn[hi];
        } else v.n = t.value;
        scheduleSave();
      };
    },
    close: () => {
      renderSheet();
      toast(tr("Zapisano ✓"));
    }
  });
}
const fmtDay = t =>
  String(t || "")
    .split("-")
    .reverse()
    .join(".");
const hikeDates = t =>
  String(t || "")
    .split(",")
    .filter(Boolean);
const fmtDays = t => hikeDates(t).sort().map(fmtDay).join(", ");
function hikeDateEdit(i) {
  /* lato: daty przejść szlaku visits[id].hd[i], pobyty po przecinku, każdy "RRRR", "RRRR-MM" lub "RRRR-MM-DD"; zapis przy każdej zmianie */
  const v = visits[curId];
  if (!v) return;
  const cur = hikeDates(v.hd && v.hd[i]),
    now = new Date().getFullYear(),
    opt = (val, txt, sel) => `<option value="${val}"${val === sel ? " selected" : ""}>${esc(txt)}</option>`,
    two = n => String(n).padStart(2, "0");
  editDlg({
    title: tr("Kiedy byłem"),
    html: `<div id="edhrows" style="max-height:50vh;overflow:auto"></div><button type="button" class="btn sm" id="edhadd" style="margin-top:8px">${esc(tr("＋ Kolejny pobyt"))}</button>`,
    del: cur.length
      ? () => {
          delete v.hd[i];
        }
      : null,
    mount: b => {
      const box = b.querySelector("#edhrows");
      const save = () => {
        const all = [...box.children]
          .map(row => {
            const [y, m, day] = [".edhy", ".edhm", ".edhday"].map(q => row.querySelector(q));
            /* miesiąc bez roku: przyjmujemy bieżący rok */
            if (!y.value && m.value) {
              y.value = String(now);
              if (y._lab) y._lab();
            }
            return y.value ? [y.value, m.value, m.value && day.value].filter(Boolean).join("-") : "";
          })
          .filter(Boolean);
        v.hd = v.hd || {};
        if (all.length) v.hd[i] = all.join(",");
        else delete v.hd[i];
        scheduleSave();
      };
      const marks = () => box.querySelectorAll(".edhx").forEach(x => (x.style.display = box.children.length > 1 ? "" : "none"));
      const add = val => {
        const [y0 = "", m0 = "", d0 = ""] = val.split("-");
        let ys = opt("", "—", y0);
        for (let y = now; y >= 1950; y--) ys += opt(String(y), String(y), y0);
        let ms = opt("", "—", m0);
        for (let m = 1; m <= 12; m++) ms += opt(two(m), new Date(2000, m - 1, 15).toLocaleDateString(LOC(), { month: "long" }), m0);
        const fld = (label, cls, flex, opts) =>
          `<div class="fld" style="flex:${flex};min-width:0"><label>${esc(tr(label))}</label><select class="sel ${cls}" style="flex:1">${opts}</select></div>`;
        const row = document.createElement("div");
        row.style.cssText = "display:flex;gap:6px;align-items:flex-end";
        row.innerHTML = `${fld("Rok", "edhy", 1, ys)}${fld("Miesiąc", "edhm", 1.4, ms)}${fld("Dzień", "edhday", 0.8, opt("", "—", d0))}<button type="button" class="btn sm edhx" aria-label="${esc(tr("Usuń"))}" style="flex:none;height:36px;margin-bottom:10px;padding:0 9px">✕</button>`;
        box.append(row);
        const [y, m, day] = [".edhy", ".edhm", ".edhday"].map(q => row.querySelector(q));
        const days = sel => {
          const n = y.value && m.value ? new Date(+y.value, +m.value, 0).getDate() : 0;
          let h = opt("", "—", sel);
          for (let k = 1; k <= n; k++) h += opt(two(k), String(k), sel);
          day.innerHTML = h;
          if (day._lab) day._lab();
        };
        days(d0);
        [y, m, day].forEach(ddEnh);
        y.onchange = m.onchange = () => {
          days(day.value);
          save();
        };
        day.onchange = save;
        row.querySelector(".edhx").onclick = e => {
          e.stopPropagation();
          row.remove();
          marks();
          save();
        };
        marks();
        return row;
      };
      (cur.length ? cur : [""]).forEach(add);
      b.querySelector("#edhadd").onclick = () => add("").scrollIntoView({ block: "nearest" });
    },
    close: () => {
      hikeRedraw(i);
    }
  });
}
