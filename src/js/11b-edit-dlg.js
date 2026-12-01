/* === mini okno edycji: wizyty zimą i notatki (ośrodek, hub, szlak) są tylko do odczytu; zębatka/ołówek otwiera okno ze „Zatwierdź” === */
// editDlg({title, html, mount(box), ok(box) → false blokuje zamknięcie, del()}) – okno nie zamyka się kliknięciem w tło (żeby nie zgubić wpisanego tekstu), tylko Anuluj/Esc/Zatwierdź.
function editDlg(o) {
  const old = $("appdlg"); if (old) old.remove();
  const bg = document.createElement("div"); bg.id = "appdlg";
  bg.innerHTML = `<div class="dlgc edc" role="dialog"><div class="edt"></div><div class="edb">${o.html}</div><div class="dlgb edf">${o.del ? `<button type="button" class="btn edel">Usuń</button>` : ""}<button type="button" class="btn" data-a="c">Anuluj</button><button type="button" class="btn pri" data-a="ok">Zatwierdź</button></div></div>`;
  bg.querySelector(".edt").textContent = o.title;
  const box = bg.querySelector(".edb"), close = () => { bg.remove(); document.removeEventListener("keydown", kd, true); };
  const kd = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  bg.querySelector('[data-a="c"]').onclick = close;
  bg.querySelector('[data-a="ok"]').onclick = () => { if (o.ok(box) !== false) close(); };
  const dl = bg.querySelector(".edel"); if (dl) dl.onclick = () => { if (!dl.classList.contains("arm")) { dl.classList.add("arm"); dl.textContent = tr("Usunąć?"); setTimeout(() => { if (dl.isConnected) { dl.classList.remove("arm"); dl.textContent = tr("Usuń"); } }, 3000); } else { o.del(); close(); } };
  document.addEventListener("keydown", kd, true); document.body.append(bg);
  if (o.mount) o.mount(box);
  return box;
}
const edNum = (el, max) => { const n = parseFloat(String(el.value).replace(",", ".")); return isFinite(n) && n > 0 ? Math.min(max, Math.round(n * 10) / 10) : 0; };
function stSummary(st) { const o = st.dl && st.dl.length ? hiOwn(st) : {d: +st.d || 0, km: +st.km || 0, vm: +st.vm || 0}; return [o.d > 0 ? `${o.d} ${plur(o.d, "dzień", "dni", "dni")}` : "", o.km > 0 ? `${hiF(o.km)} km` : "", o.vm > 0 ? `max ${hiF(o.vm)} km/h` : ""].filter(Boolean).join(" · "); }
// Wiersz wizyty (zima) tylko do odczytu + zębatka.
function stayRoHtml(st, i) { const t = (+st.m ? MONTHS[+st.m - 1] + " " : "") + (st.y || "—"), s = st.dl && st.dl.length ? "" : stSummary(st);
  return `<div class="stay ro" data-i="${i}"><div class="sti"><b>${esc(t)}</b>${s ? `<span class="sts">${esc(s)}</span>` : ""}</div><button type="button" class="btn sm sgear" data-i="${i}" title="Edytuj wizytę" aria-label="Edytuj wizytę">${GEAR}</button></div>`; }
// i = -1: nowa wizyta (dodawana dopiero po zatwierdzeniu)
function stayEdit(i) {
  const v = visits[curId]; if (!v) return; const isNew = i < 0, st = isNew ? {y: "", m: "", d: 0} : v.stays[i], own = st.dl && st.dl.length ? hiOwn(st) : {d: +st.d || 0, km: +st.km || 0, vm: +st.vm || 0}, cy = new Date().getFullYear();
  const val = x => x > 0 ? x : "";
  editDlg({title: tr(isNew ? "Nowa wizyta" : "Edytuj wizytę"),
    html: `<div class="edr"><div class="edf1"><label>${tr("Rok")}</label><select class="sel" id="edy">${yearOpts(st.y, cy, Math.min(1980, +st.y || 1980), true)}</select></div><div class="edf1"><label>${tr("Miesiąc")}</label><select class="sel" id="edm">${monthOpts(st.m)}</select></div></div>
      <div class="edr"><div class="edf1"><label>${tr("Dni na nartach")}</label><input class="lin" id="edd" inputmode="numeric" maxlength="2" value="${val(own.d)}"></div><div class="edf1"><label>${tr("Przejechane kilometry")}</label><input class="lin" id="edk" inputmode="decimal" maxlength="6" value="${val(own.km)}"></div><div class="edf1"><label>${tr("Maksymalna prędkość")} (km/h)</label><input class="lin" id="edv" inputmode="decimal" maxlength="5" value="${val(own.vm)}"></div></div>`,
    del: isNew ? null : () => { v.stays.splice(i, 1); scheduleSave(); renderAll(); renderSheet(); },
    ok: b => { const y = b.querySelector("#edy").value; if (!y) { const s = b.querySelector("#edy"); (s.nextElementSibling || s).classList.add("bad"); return false; }
      const s = isNew ? st : v.stays[i], km = edNum(b.querySelector("#edk"), 99999), vm = edNum(b.querySelector("#edv"), 250);
      s.y = y; s.m = b.querySelector("#edm").value; s.d = Math.min(99, Math.max(0, parseInt(b.querySelector("#edd").value, 10) || 0));
      if (km > 0 || s.dl) s.km = km; else delete s.km; if (vm > 0) s.vm = vm; else if (s.dl) s.vm = null; else delete s.vm;
      if (isNew) v.stays.push(s); v.stays = sortStays(v.stays); scheduleSave(); renderAll(); renderSheet(); } });
}
// Notatki: widok tylko do odczytu + zębatka (ośrodek/hub) lub ołówek (szlak, bo karta szlaku ma już zębatkę opcji).
function noteView(text, key, icon) { const t = (text || "").trim();
  return `<div class="nview"><div class="ntx${t ? "" : " empty"}">${t ? esc(text) : tr("Brak notatki")}</div><button type="button" class="btn sm nedit" data-nk="${key}" title="${tr("Edytuj notatkę")}" aria-label="${tr("Edytuj notatkę")}">${icon || GEAR}</button></div>`; }
function noteEdit(key) {
  const v = visits[curId]; if (!v) return; const hk = key !== "res", hi = hk ? +key.slice(1) : -1;
  const cur = hk ? ((v.hn && v.hn[hi]) || "") : (v.n || "");
  editDlg({title: tr("Notatka"), html: `<textarea id="edn" rows="6" placeholder="${tr("np. śnieg, kolejki, z kim, gdzie jedliśmy…")}">${esc(cur)}</textarea>`,
    mount: b => { const t = b.querySelector("#edn"); t.focus(); t.setSelectionRange(t.value.length, t.value.length); },
    ok: b => { const t = b.querySelector("#edn").value; if (hk) { v.hn = v.hn || {}; if (t.trim()) v.hn[hi] = t; else delete v.hn[hi]; } else v.n = t;
      scheduleSave(); clearTimeout(saveTimer); flush(); renderSheet(); toast(tr("Zapisano ✓")); } });
}
