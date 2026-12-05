/* === mini okno edycji: wizyty zimą i notatki (ośrodek, hub, szlak) są tylko do odczytu; zębatka/ołówek otwiera okno ze „Zatwierdź” === */
// editDlg({title, html, mount(box), close(), del()}): zmiany zapisują się NA BIEŻĄCO (obsługuje to `mount`: każdy input/change od razu zapisuje do `visits`); przycisk „Zapisz” jest tylko formalnością i zamknięciem okna.
// Każde zamknięcie (przycisk, Esc, kliknięcie w tło) woła `close()` (odświeżenie widoku + wymuszony zapis), więc nic nie ginie. Anuluj nie istnieje.
function editDlg(o) {
  const old = $("appdlg");
  if (old) old.remove();
  const bg = document.createElement("div");
  bg.id = "appdlg";
  bg.innerHTML = `<div class="dlgc edc" role="dialog"><div class="edt"></div><div class="edb">${o.html}</div><div class="edh">${tr("Zmiany zapisują się automatycznie")} ✓</div><div class="dlgb edf">${o.del ? `<button type="button" class="btn edel">${tr("Usuń")}</button>` : ""}<button type="button" class="btn pri" data-a="ok">${tr("Zapisz")}</button></div></div>`;
  bg.querySelector(".edt").textContent = o.title;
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
  return `<div class="stay ro" data-i="${i}"><div class="sti"><b>${esc(t)}</b>${s ? `<span class="sts">${esc(s)}</span>` : ""}</div><button type="button" class="btn sm sgear" data-i="${i}" title="Edytuj wizytę" aria-label="Edytuj wizytę">${GEAR}</button></div>`;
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
  return `<div class="nview"><div class="ntx${t ? "" : " empty"}">${t ? esc(text) : tr("Brak notatki")}</div><button type="button" class="btn sm nedit" data-nk="${key}" title="${tr("Edytuj notatkę")}" aria-label="${tr("Edytuj notatkę")}">${icon || GEAR}</button></div>`;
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
function hikeDateEdit(i) {
  /* lato: data przejścia szlaku (visits[id].hd[i] = "RRRR-MM-DD" albo sam miesiąc "RRRR-MM"), zapis przy każdej zmianie */
  const v = visits[curId];
  if (!v) return;
  editDlg({
    title: tr("Kiedy byłem"),
    html: `<input type="text" id="edhd" class="lin" data-mon="1" value="${esc((v.hd && v.hd[i]) || "")}">`,
    mount: b => {
      const t = b.querySelector("#edhd");
      dpEnh(t); /* pole tekstowe, bo type=date nie przyjmie samego miesiąca */
      t.oninput = t.onchange = () => {
        v.hd = v.hd || {};
        if (t.value) v.hd[i] = t.value;
        else delete v.hd[i];
        scheduleSave();
      };
    },
    close: () => {
      renderSheet();
    }
  });
}
