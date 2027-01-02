/* === zgłoszenia: szlaki, edycja/dodawanie miejsc, sugestie, panel admina === */
function openHikeReport(r, h) {
  if (!store.authed) {
    alert("Zaloguj się, żeby zgłaszać błędy.");
    return;
  }
  const T = [
      ["time", "Zły czas lub dystans"],
      ["diff", "Zła trudność"],
      ["close", "Szlak zamknięty / wyłączony"],
      ["desc", "Błędny opis"],
      ["name", "Zła nazwa"],
      ["pin", "Zła pinezka na mapie"],
      ["other", "Inny problem"]
    ],
    DF = ["łatwa", "średnia", "trudna"],
    hb = h.ll ? { x: h.ll[0], y: h.ll[1] } : { x: r.x, y: r.y };
  ovBox().innerHTML = `<div class="card ok-form" style="width:min(440px,94vw)"><h3>Zgłoś błąd w szlaku</h3><div class="sub"><b>${esc(h.n)}</b> · ${esc(r.n)}</div>
    <div class="fld"><label>CO JEST NIE TAK</label><select id="hrt" class="sel">${T.map(x => `<option value="${x[0]}">${esc(x[1])}</option>`).join("")}</select></div>
    <div id="hrf"></div>
    <div class="fld"><label id="hrxl">DODATKOWA UWAGA (OPCJONALNIE)</label><textarea id="hrx" class="lin" rows="2" maxlength="80" placeholder="np. zimą szlak bywa zamknięty"></textarea></div><div class="small" id="hrm" style="min-height:16px"></div>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="hrc" style="flex:1">Anuluj</button><button class="btn pri" id="hrs" style="flex:2">Wyślij</button></div></div>`;
  const draw = () => {
    const k = $("hrt").value;
    $("hrm").textContent = "";
    $("hrf").innerHTML =
      k === "time"
        ? `<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label>PRAWIDŁOWY CZAS</label><input id="hf_t" class="lin" value="${esc(h.t || "")}" placeholder="np. 4–5 h" maxlength="20"></div><div class="fld" style="flex:1"><label>DYSTANS (KM)</label><input id="hf_km" class="lin" inputmode="decimal" value="${h.km || ""}" placeholder="np. 9" maxlength="5"></div></div>`
        : k === "diff"
          ? `<div class="fld"><label>PRAWIDŁOWA TRUDNOŚĆ</label><select id="hf_d" class="sel">${DF.map(x => `<option value="${x}" ${x === h.d ? "selected" : ""}>${x[0].toUpperCase() + x.slice(1)}</option>`).join("")}</select></div>`
          : k === "desc"
            ? `<div class="fld"><label>PRAWIDŁOWY OPIS</label><textarea id="hf_o" class="lin" rows="4" maxlength="200">${esc(h.o || "")}</textarea></div>`
            : k === "name"
              ? `<div class="fld"><label>PRAWIDŁOWA NAZWA</label><input id="hf_n" class="lin" value="${esc(h.n)}" maxlength="70"></div>`
              : k === "close"
                ? `<div class="small" style="margin:2px 0 6px">Szlak zostanie ukryty po zatwierdzeniu zgłoszenia.</div>`
                : k === "pin"
                  ? `<div class="fld"><label>GDZIE POWINNA BYĆ PINEZKA (KLIKNIJ ALBO PRZECIĄGNIJ)</label>${xyHTML(hb)}</div>`
                  : "";
    if (k === "pin") {
      if (h.ll) {
        $("xyy").value = (+h.ll[1]).toFixed(5);
        $("xyx").value = (+h.ll[0]).toFixed(5);
      }
      $("xyres").textContent = "";
      xyWire(() => h.n + " " + r.n, hb).show();
    }
    $("hrxl").textContent = k === "other" ? "OPISZ PROBLEM" : "DODATKOWA UWAGA (OPCJONALNIE)";
  };
  $("hrt").onchange = draw;
  draw();
  $("hrc").onclick = closeAccount;
  $("hrs").onclick = async () => {
    const k = $("hrt").value,
      m = $("hrm"),
      g = id => ($(id) ? $(id).value.trim() : ""),
      fix = { k: h.on || h.n };
    let lab = T.find(x => x[0] === k)[1];
    if (k === "time") {
      const t = g("hf_t"),
        km = parseFloat(g("hf_km").replace(",", "."));
      if (t && t !== (h.t || "")) fix.t = t.slice(0, 20);
      if (km > 0 && km <= 200 && km !== h.km) fix.km = Math.round(km * 10) / 10;
      if (!fix.t && !fix.km) {
        m.textContent = "Wpisz inny czas albo dystans.";
        return;
      }
    } else if (k === "diff") {
      const d = g("hf_d");
      if (!d || d === h.d) {
        m.textContent = "Wybierz inną trudność niż obecna.";
        return;
      }
      fix.d = d;
    } else if (k === "desc") {
      const o = g("hf_o");
      if (o.length < 5 || o === (h.o || "")) {
        m.textContent = "Wpisz poprawiony opis.";
        return;
      }
      fix.o = o.slice(0, 200);
    } else if (k === "name") {
      const n = g("hf_n");
      if (n.length < 2 || n === h.n) {
        m.textContent = "Wpisz inną nazwę niż obecna.";
        return;
      }
      fix.n = n.slice(0, 70);
    } else if (k === "pin") {
      const c = xyRead();
      if (!c || (h.ll && Math.abs(c.x - h.ll[0]) < 1e-5 && Math.abs(c.y - h.ll[1]) < 1e-5)) {
        m.textContent = c === false ? "Popraw współrzędne (np. 46.02 i 7.74)." : "Przesuń pinezkę na właściwe miejsce.";
        return;
      }
      fix.ll = [c.x, c.y];
    } else if (k === "close") fix.del = 1;
    else if (g("hrx").length < 3) {
      m.textContent = "Opisz, co jest nie tak.";
      return;
    }
    const hasFix = k !== "other",
      ex = g("hrx"),
      tail = hasFix ? "##fix" + JSON.stringify(fix) : "",
      head = "#id:" + r.id + " · szlak „" + h.n.slice(0, 50) + "”: " + lab,
      room = 500 - tail.length - head.length - 3;
    const note = head + (ex && room > 8 ? " — " + ex.slice(0, room) : "") + tail;
    $("hrs").disabled = true;
    m.textContent = "Wysyłam…";
    try {
      const ins = await store.sb.from("suggestions").insert({
        user_id: store.uid,
        username: (store.prof && store.prof.username) || store.name || "",
        mode: "s",
        name: ("Szlak do poprawy: " + r.n).slice(0, 120),
        country: "",
        note
      });
      if (ins && ins.error) throw ins.error;
      closeAccount();
      toast("Dzięki! Zgłoszenie wysłane ✓");
    } catch (e) {
      $("hrs").disabled = false;
      m.textContent = "Nie udało się: " + String((e && e.message) || e).slice(0, 90);
    }
  };
}
/* admin: poprawka szlaku od razu dla wszystkich (nakładka ovr:<hub>: editHikes i ll, klucz = pierwotna nazwa) */
function openHikeEdit(r, h) {
  const inp = (id, label, v, max) => `<div class="fld"><label>${label}</label><input id="${id}" class="lin" value="${esc(v)}" maxlength="${max}"></div>`,
    hb = h.ll ? { x: h.ll[0], y: h.ll[1] } : { x: r.x, y: r.y };
  ovBox().innerHTML = `<div class="card ok-form" style="width:min(440px,94vw)"><h3>Edytuj szlak</h3><div class="sub"><b>${esc(h.n)}</b> · ${esc(r.n)}</div>
    ${inp("he_n", "NAZWA", h.n, 70)}
    <div class="fld"><label>TRUDNOŚĆ</label><select id="he_d" class="sel">${["łatwa", "średnia", "trudna"].map(x => `<option value="${x}" ${x === h.d ? "selected" : ""}>${x}</option>`).join("")}</select></div>
    <div style="display:flex;gap:8px">${inp("he_t", "CZAS", h.t || "", 20)}${inp("he_km", "DYSTANS (KM)", h.km || "", 5)}</div>
    <div class="fld"><label>OPIS</label><textarea id="he_o" class="lin" rows="4" maxlength="300">${esc(h.o || "")}</textarea></div>
    <div class="fld"><label>SZUKAJ PINEZKI PO NAZWIE</label><div style="display:flex;gap:8px"><input id="he_q" class="lin" value="${esc(h.n.replace(/\s*\(.*?\)/g, ""))}" style="flex:1;min-width:0"><button type="button" class="btn sm" id="he_go">Szukaj</button></div></div>
    <div id="he_res" class="small"></div>
    <div class="fld"><label>PINEZKA NA MAPIE (KLIKNIJ ALBO PRZECIĄGNIJ)</label>${xyHTML(hb)}</div>
    <div class="small" id="he_m" style="min-height:16px"></div>
    <div style="display:flex;gap:8px"><button class="btn pri" id="he_s" style="flex:1">Zapisz</button><button class="btn" id="lclose" style="flex:1">Anuluj</button></div></div>`;
  $("lclose").onclick = closeAccount;
  const xp = xyWire(() => $("he_q").value.trim(), hb);
  if (h.ll) {
    $("xyy").value = (+h.ll[1]).toFixed(5);
    $("xyx").value = (+h.ll[0]).toFixed(5);
  }
  $("xyres").textContent = "";
  xp.show();
  const find = async () => {
    const box = $("he_res");
    box.textContent = "Szukam…";
    let C = [];
    try {
      C = await pinSearch($("he_q").value.trim(), r);
    } catch (e) {}
    if (!box.isConnected) return;
    box.innerHTML = C.length
      ? C.map((c, i) => `<button type="button" class="rtsg" data-i="${i}">${esc(c.name)} <small>${esc(c.type || "")}</small></button>`).join("")
      : "Brak wyników. Zmień nazwę albo wpisz współrzędne.";
    box.querySelectorAll("button").forEach(
      b =>
        (b.onclick = () => {
          const c = C[+b.dataset.i].ll;
          xp.goto(c[1], c[0]);
          box.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
        })
    );
  };
  $("he_go").onclick = find;
  $("he_q").onkeydown = e => {
    if (e.key === "Enter") find();
  };
  $("he_s").onclick = async () => {
    const m = $("he_m"),
      g = id => $(id).value.trim(),
      e = {};
    if (g("he_n").length < 2) return (m.textContent = "Wpisz nazwę szlaku.");
    if (g("he_n") !== h.n) e.n = g("he_n");
    if (g("he_d") !== h.d) e.d = g("he_d");
    if (g("he_t") !== (h.t || "")) e.t = g("he_t");
    const km = g("he_km") ? parseFloat(g("he_km").replace(",", ".")) : "";
    if (km !== (h.km || "")) {
      if (km !== "" && !(km > 0 && km <= 200)) return (m.textContent = "Dystans: liczba od 0 do 200.");
      e.km = km;
    }
    if (g("he_o") && g("he_o") !== (h.o || "")) e.o = g("he_o");
    let pt = null;
    const pc = xyRead();
    if (pc === false) return (m.textContent = "Pinezka: np. 49.2013, 20.0709");
    if (pc && !(h.ll && Math.abs(pc.x - h.ll[0]) < 1e-5 && Math.abs(pc.y - h.ll[1]) < 1e-5)) pt = [pc.x, pc.y];
    if (!Object.keys(e).length && !pt) return closeAccount();
    const k = h.on || h.n;
    $("he_s").disabled = true;
    m.textContent = "Zapisuję…";
    try {
      await ovrApply(r, "s", d => {
        d.editHikes = Object.assign({}, d.editHikes);
        d.editHikes[k] = Object.assign({}, d.editHikes[k], e);
        if (pt) d.ll = Object.assign({}, d.ll, { [k]: pt });
        return d;
      });
      closeAccount();
      renderAll();
      renderSheet();
      toast("Zapisano ✓");
    } catch (err) {
      $("he_s").disabled = false;
      m.textContent = "Nie udało się: " + String((err && err.message) || err).slice(0, 90);
    }
  };
}
function askTosia(what) {
  const t = prompt(what + "\n\nTo nieodwracalnie zmienia dane u wszystkich. Aby potwierdzić, wpisz imię psa małymi literami:");
  if (t === null) return false;
  if (t.trim() !== "tosia") {
    alert("Niepoprawne słowo. Nic nie zmieniono.");
    return false;
  }
  return true;
}
async function ovrApply(r, mode, mutate) {
  const oid = "ovr:" + r.id;
  let prev = null;
  try {
    const pv = await store.sb.from("extra_places").select("data").eq("id", oid).maybeSingle();
    prev = pv && pv.data && pv.data.data;
  } catch (e) {}
  const data = mutate(Object.assign({}, prev || {}));
  const dl = await store.sb.from("extra_places").delete().eq("id", oid);
  if (dl && dl.error) throw dl.error;
  const ins = await store.sb.from("extra_places").insert({ id: oid, mode, data });
  if (ins && ins.error) throw ins.error;
  applyExtra([{ id: oid, mode, data }]);
  try {
    localStorage.removeItem("skibeen.extra");
  } catch (e) {}
}
function openAddHike(r, pre) {
  const p = pre || {},
    adm = !!store.admin;
  ovBox().innerHTML = `<div class="card ok-str"><h3>Dodaj szlak: ${esc(r.n)}</h3><div class="sub">${adm ? "Jako admin dodajesz od razu, bez zatwierdzania." : "Zgłoszenie trafi do zatwierdzenia."}</div>
    <div class="fld"><label>NAZWA SZLAKU</label><input id="ahn" class="lin" value="${esc(p.n || "")}"></div>
    <div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label>TRUDNOŚĆ</label><select id="ahd" class="sel"><option>łatwa</option><option ${p.d === "średnia" || !p.d ? "selected" : ""}>średnia</option><option ${p.d === "trudna" ? "selected" : ""}>trudna</option></select></div><div class="fld" style="flex:1"><label>CZAS</label><input id="aht" class="lin" placeholder="np. 3–4 h" value="${esc(p.t || "")}"></div></div>
    <div class="fld"><label>KRÓTKI OPIS (OPCJONALNIE)</label><textarea id="aho" class="lin" rows="2">${esc(p.o || "")}</textarea></div>
    <div class="fld"><label>MIEJSCE NA MAPIE (OPCJONALNIE, KLIKNIJ ALBO PRZECIĄGNIJ)</label>${xyHTML(p.ll ? { x: p.ll[0], y: p.ll[1] } : { x: r.x, y: r.y })}</div>
    <div class="small" id="ahm" style="min-height:16px"></div>
    <div style="display:flex;gap:8px"><button class="btn pri" id="ahsave" style="flex:1">${adm ? "Dodaj" : "Wyślij"}</button><button class="btn" id="lclose" style="flex:1">Anuluj</button></div></div>`;
  $("lclose").onclick = closeAccount;
  {
    const xa = xyWire(() => $("ahn").value.trim() + " " + r.n, p.ll ? { x: p.ll[0], y: p.ll[1] } : { x: r.x, y: r.y });
    if (p.ll) {
      $("xyy").value = (+p.ll[1]).toFixed(5);
      $("xyx").value = (+p.ll[0]).toFixed(5);
    }
    $("xyres").textContent = "";
    xa.show();
  }
  $("ahsave").onclick = async () => {
    const m = $("ahm"),
      h = { n: $("ahn").value.trim().slice(0, 100), d: $("ahd").value, t: $("aht").value.trim().slice(0, 30), o: $("aho").value.trim().slice(0, 300), s: "" };
    const ac = xyRead();
    if (ac === false) {
      m.textContent = "Popraw współrzędne (np. 46.02 i 7.74).";
      return;
    }
    if (ac) h.ll = [ac.x, ac.y];
    else if (p.ll) h.ll = p.ll;
    if (p.rt) {
      h.rt = p.rt;
      if (!/ – | - |→/.test(h.n)) h.own = 1;
    }
    if (h.n.length < 2) {
      m.textContent = "Wpisz nazwę szlaku.";
      return;
    }
    const dup = r.hikes.find(z => !z.del && hkBare(z.n) === hkBare(h.n));
    if (dup) {
      m.textContent = tr("To już jest w tym miejscu.") + " " + dup.n;
      return;
    }
    $("ahsave").disabled = true;
    m.textContent = "Zapisuję…";
    try {
      if (adm) {
        const oid = "ovr:" + r.id;
        let prev = null;
        try {
          const pv = await store.sb.from("extra_places").select("data").eq("id", oid).maybeSingle();
          prev = pv && pv.data && pv.data.data;
        } catch (e) {}
        const data = Object.assign({}, prev || {}, { addHikes: [...((prev && prev.addHikes) || []), h] });
        const dl = await store.sb.from("extra_places").delete().eq("id", oid);
        if (dl && dl.error) throw dl.error;
        const ins = await store.sb.from("extra_places").insert({ id: oid, mode: "s", data });
        if (ins && ins.error) throw ins.error;
        applyExtra([{ id: oid, mode: "s", data: { addHikes: [h] } }]);
        if (p.sid) await store.sb.from("suggestions").delete().eq("id", p.sid);
        try {
          localStorage.removeItem("skibeen.extra");
        } catch (e) {}
        renderAll();
        m.textContent = "Dodano ✓";
      } else {
        const ins = await store.sb.from("suggestions").insert({
          user_id: store.uid,
          username: (store.prof && store.prof.username) || store.name || "",
          mode: "s",
          name: ("Szlak: " + r.n).slice(0, 120),
          country: "",
          note: ("#id:" + r.id + " · " + (h.ll ? "#xy:" + h.ll[1] + "," + h.ll[0] + " " : "") + "szlak: " + [h.n, h.d, h.t, h.o].join("; ")).slice(0, 500)
        });
        if (ins && ins.error) throw ins.error;
        m.textContent = "Dzięki! Zgłoszenie wysłane ✓";
        $("ahsave").style.display = "none";
        return;
      }
      setTimeout(closeAccount, 500);
    } catch (e) {
      $("ahsave").disabled = false;
      m.textContent = "Nie udało się: " + String((e && e.message) || e).slice(0, 90);
    }
  };
}
async function adminHidePlace(r) {
  if (!askTosia("Usunięcie miejsca: " + r.n)) return;
  try {
    const ins = await store.sb.from("suggestions").insert({
      user_id: store.uid,
      username: (store.prof && store.prof.username) || store.name || "",
      mode: MODE,
      name: ("Usunięcie miejsca: " + r.n).slice(0, 120),
      country: "",
      note: ("#id:" + r.id + " · usuń miejsce").slice(0, 500)
    });
    if (ins && ins.error) throw ins.error;
    closeSheet();
    alert("Dodano do propozycji zmian. Usunięcie zatwierdzisz w panelu admina.");
  } catch (e) {
    alert("Nie udało się: " + String((e && e.message) || e).slice(0, 90));
  }
}
/* wybór współrzędnych: wpisane ręcznie („47.1, 9.6” też można wkleić) albo znalezione po nazwie (Nominatim) */
/* mapa z pinezką do dwóch zwykłych pól (szerokość, długość): klik i przeciągnięcie wpisują współrzędne (zdarzenie input), wpisanie przesuwa pinezkę */
function pinMapWire(boxId, yId, xId, base) {
  let map = null,
    mk = null;
  const box = $(boxId),
    rd = () => {
      const y = parseFloat($(yId).value.replace(",", ".")),
        x = parseFloat($(xId).value.replace(",", "."));
      return isFinite(y) && isFinite(x) && Math.abs(y) <= 90 && Math.abs(x) <= 180 ? [x, y] : null;
    },
    put = (y, x, fly) => {
      if (!map) return;
      mk.setLngLat([x, y]);
      if (fly) map.jumpTo({ center: [x, y], zoom: Math.max(map.getZoom(), 12) });
    },
    set = (y, x) => {
      $(yId).value = y.toFixed(5);
      $(xId).value = x.toFixed(5);
      $(yId).dispatchEvent(new Event("input"));
      put(y, x);
    };
  mlLoad()
    .then(() => {
      if (!box.isConnected) return;
      const c = rd() || [base.x, base.y];
      map = new maplibregl.Map({
        container: box,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: c,
        zoom: rd() ? 12 : base.z || 4,
        attributionControl: { compact: true },
        dragRotate: false
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      mk = new maplibregl.Marker({ color: "#e5484d", draggable: true }).setLngLat(c).addTo(map);
      if (!rd()) mk.getElement().style.opacity = ".45";
      mk.on("dragend", () => set(mk.getLngLat().lat, mk.getLngLat().lng));
      map.on("click", e => set(e.lngLat.lat, e.lngLat.lng));
    })
    .catch(() => (box.style.display = "none"));
  return {
    put: (y, x) => {
      const q = mk && mk.getLngLat();
      put(y, x, !(q && Math.abs(q.lat - y) < 1e-5 && Math.abs(q.lng - x) < 1e-5)); /* po kliknięciu na mapie bez przeskoku widoku */
      if (mk) mk.getElement().style.opacity = "";
    }
  };
}
/* mapka i współrzędne zwinięte do „Pokaż na mapie (opcjonalnie)”; mapa rusza dopiero po rozwinięciu */
function xyFold(label, r, open) {
  return `<div class="fld">${open ? "" : `<button type="button" class="btn xyopen" id="xyopen">${IC.pin} Pokaż na mapie (opcjonalnie)</button>`}<div id="xybox"${open ? "" : " hidden"}><label>${label}</label>${xyHTML(r)}</div></div>`;
}
function xyUnfold(pick, done) {
  const b = $("xyopen");
  if (!b) return pick.show();
  b.onclick = () => {
    $("xybox").hidden = false;
    b.remove();
    pick.show();
    done && done();
  };
}
function xyHTML(r) {
  return `<div id="xymap" style="height:200px;border-radius:var(--r2);overflow:hidden;margin-bottom:6px;background:#8883"></div><div style="display:flex;gap:8px"><input id="xyy" class="lin" inputmode="decimal" placeholder="szerokość, np. 46.02" style="flex:1;min-width:0"><input id="xyx" class="lin" inputmode="decimal" placeholder="długość, np. 7.74" style="flex:1;min-width:0"></div><button type="button" class="btn sm" id="xyfind" style="margin-top:6px;width:100%">Sprawdź po nazwie</button><div class="small" id="xyres" style="min-height:16px;margin-top:6px">Teraz: <a href="https://www.google.com/maps/search/?api=1&query=${r.y},${r.x}" target="_blank" rel="noopener" style="color:var(--acctx)">${(+r.y).toFixed(4)}, ${(+r.x).toFixed(4)} ${IC.ne}</a></div>`;
}
function xyRead() {
  let a = $("xyy").value.trim(),
    b = $("xyx").value.trim();
  const m = /^(-?\d+[.,]\d+)[;,\s]+(-?\d+[.,]\d+)$/.exec(a);
  if (m && !b) [, a, b] = m;
  if (!a && !b) return null;
  const y = +a.replace(",", "."),
    x = +b.replace(",", ".");
  return a && b && Math.abs(y) <= 90 && Math.abs(x) <= 180 ? { y: +y.toFixed(5), x: +x.toFixed(5) } : false;
}
/* zima: na mapce wyboru inne ośrodki (niebieskie kropki z nazwą) oraz z bliska trasy i wyciągi z pistes/ */
async function xyWinter(map, me) {
  const fc = features => ({ type: "FeatureCollection", features }),
    dots = WINTER.R.filter(o => o.id !== me.id).map(o => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [o.x, o.y] },
      properties: { n: mname(o) }
    }));
  map.addSource("xps", { type: "geojson", data: fc([]), attribution: "Trasy: © OpenStreetMap, OpenSkiMap" });
  map.addLayer({
    id: "xps",
    type: "line",
    source: "xps",
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": ["case", ["==", ["get", "t"], "l"], "#4a5568", ["match", ["get", "c"], 0, "#2fae66", 1, "#2b72e0", 2, "#e0392f", 3, "#1c2430", "#8a93a3"]],
      "line-width": ["interpolate", ["linear"], ["zoom"], 10.4, 1.3, 13, 3, 16, 6]
    }
  });
  map.addSource("xrs", { type: "geojson", data: fc(dots) });
  map.addLayer({
    id: "xrs",
    type: "circle",
    source: "xrs",
    paint: { "circle-radius": 6, "circle-color": "#2b72e0", "circle-stroke-color": "#fff", "circle-stroke-width": 2 }
  });
  map.addLayer({
    id: "xrs-n",
    type: "symbol",
    source: "xrs",
    layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-offset": [0, 0.8], "text-anchor": "top" },
    paint: { "text-color": "#16325c", "text-halo-color": "#fff", "text-halo-width": 1.6 }
  });
  let idx,
    last = "";
  try {
    idx = new Set(await (await fetch("pistes/index.json")).json());
  } catch (e) {
    return;
  }
  const load = async () => {
    const b = map.getBounds(),
      cell = v => Math.floor(v / PS_CELL),
      keys = [];
    if (map.getZoom() >= PS_Z)
      for (let i = cell(b.getWest()) - 1; i <= cell(b.getEast()) + 1; i++)
        for (let j = cell(b.getSouth()) - 1; j <= cell(b.getNorth()) + 1; j++) if (idx.has(i + "_" + j)) keys.push(i + "_" + j);
    const sig = keys.join();
    if (sig === last) return;
    last = sig;
    const parts = await Promise.all(keys.map(psCell));
    if (sig === last && map.getSource("xps")) map.getSource("xps").setData(fc(parts.flat()));
  };
  map.on("moveend", load);
  load();
}
function xyWire(name, r) {
  let auto = "",
    map = null,
    mk = null,
    started = false;
  const box = $("xymap"),
    put = (c, fly) => {
      if (!map || !c) return;
      mk.setLngLat([c.x, c.y]);
      if (fly) map.jumpTo({ center: [c.x, c.y], zoom: Math.max(map.getZoom(), 12) });
    },
    set = (y, x) => {
      $("xyy").value = y.toFixed(5);
      $("xyx").value = x.toFixed(5);
      put({ x, y });
    },
    show = () => {
      if (started) return map && map.resize();
      started = true;
      mlLoad()
        .then(() => {
          if (!box.isConnected) return;
          map = new maplibregl.Map({
            container: box,
            style: "https://tiles.openfreemap.org/styles/liberty",
            center: [r.x, r.y],
            zoom: r.z || 11,
            attributionControl: { compact: true },
            dragRotate: false
          });
          map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
          mk = new maplibregl.Marker({ color: "#e5484d", draggable: true }).setLngLat([r.x, r.y]).addTo(map);
          mk.on("dragend", () => {
            const p = mk.getLngLat();
            set(p.lat, p.lng);
          });
          map.on("click", e => set(e.lngLat.lat, e.lngLat.lng));
          if (MODE === "w") map.on("load", () => xyWinter(map, r));
          put(xyRead() || null, true);
        })
        .catch(() => (box.style.display = "none"));
    };
  $("xyy").onchange = $("xyx").onchange = () => put(xyRead() || null, true);
  $("xyfind").onclick = async () => {
    const res = $("xyres"),
      q = name();
    if (q.length < 2) return;
    res.textContent = "Szukam…";
    try {
      const j = await (await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=pl&q=" + encodeURIComponent(q))).json();
      if (!j.length) {
        res.textContent = "Nic nie znaleziono. Wpisz współrzędne ręcznie.";
        return;
      }
      res.innerHTML = j
        .map(
          (p, k) =>
            `<div class="frow" style="align-items:flex-start"><span style="min-width:0">${esc(String(p.display_name).slice(0, 100))} <a href="https://www.google.com/maps/search/?api=1&query=${+p.lat},${+p.lon}" target="_blank" rel="noopener" style="color:var(--acctx)">${IC.ne}</a></span><button type="button" class="btn sm pri xyuse" data-k="${k}">To to</button></div>`
        )
        .join("");
      res.querySelectorAll(".xyuse").forEach(
        b =>
          (b.onclick = () => {
            const p = j[+b.dataset.k];
            $("xyy").value = (+p.lat).toFixed(5);
            $("xyx").value = (+p.lon).toFixed(5);
            auto = $("xyy").value + $("xyx").value;
            res.textContent = "Wybrano: " + String(p.display_name).slice(0, 90) + " ✓";
            put(xyRead() || null, true);
          })
      );
    } catch (e) {
      res.textContent = "Nie udało się połączyć. Wpisz współrzędne ręcznie.";
    }
  };
  return {
    show,
    auto: () => !!auto && $("xyy").value + $("xyx").value === auto,
    goto: (y, x) => {
      $("xyy").value = (+y).toFixed(5);
      $("xyx").value = (+x).toFixed(5);
      auto = $("xyy").value + $("xyx").value;
      put({ x: +x, y: +y }, true);
    }
  };
}
function openEditPlace(r, pre) {
  const W = MODE === "w",
    p = pre || {};
  ovBox().innerHTML = `<div class="card ok-str"><h3>Edytuj: ${esc(r.n)}</h3><div class="sub">Zmiana jest widoczna u wszystkich użytkowników.</div>
    <div class="fld"><label>NAZWA</label><input id="epn" class="lin" value="${esc(p.n || r.n)}"></div>
    ${W ? `<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label>KM TRAS</label><input id="epk" class="lin" inputmode="decimal" value="${p.k !== "" && p.k != null ? p.k : Math.round(r.k * 10) / 10}"></div><div class="fld" style="flex:1"><label>MAX WYSOKOŚĆ M</label><input id="epe" class="lin" inputmode="numeric" value="${p.e !== "" && p.e != null ? p.e : r.e || ""}"></div></div><div class="fld"><label>STRONA OŚRODKA (URL)</label><input id="epw" class="lin" value="${esc(r.w || "")}" placeholder="https://…"></div><div class="fld"><label>KATEGORIA CEN</label><select id="ept" class="sel"><option value="0">Automatyczna (szacunek)</option>${[1, 2, 3, 4].map(i => `<option value="${i}" ${r.pt === i ? "selected" : ""}>${"$".repeat(i)} ${PT_NAMES[i]}</option>`).join("")}</select></div>` : ""}
    ${xyFold("WSPÓŁRZĘDNE", r, p.x != null && p.x !== "")}
    <div class="small" id="epm" style="min-height:16px"></div>
    <div style="display:flex;gap:8px"><button class="btn pri" id="epsave" style="flex:1">Zapisz</button><button class="btn" id="lclose" style="flex:1">Anuluj</button></div>
    <button class="btn sm" id="eprev" style="margin-top:8px;width:100%">Przywróć oryginalne dane</button></div>`;
  $("lclose").onclick = () => {
    try {
      closeAccount();
    } catch (e) {}
    const ov = $("acctov");
    if (ov) {
      ov.style.display = "none";
      ov.classList.remove("in", "out");
    }
  };
  const tmo = (p, ms) => Promise.race([p, new Promise((_, rj) => setTimeout(() => rj(new Error("serwer nie odpowiada, spróbuj ponownie")), ms || 15000))]);
  const done = async () => {
    try {
      localStorage.removeItem("skibeen.extra");
    } catch (e) {}
    buildCountrySelect();
    buildDots();
    renderAll();
  };
  if (p.x != null && p.x !== "") {
    $("xyy").value = p.y;
    $("xyx").value = p.x;
  }
  xyUnfold(xyWire(() => $("epn").value.trim(), r));
  $("epsave").onclick = async () => {
    const m = $("epm"),
      n = $("epn").value.trim().slice(0, 120);
    if (n.length < 2) {
      m.textContent = "Wpisz nazwę.";
      return;
    }
    const data = { n };
    const c = xyRead();
    if (c === false) {
      m.textContent = "Popraw współrzędne (np. 46.02 i 7.74).";
      return;
    }
    if (c) Object.assign(data, c);
    if (W) {
      const k = parseFloat($("epk").value.replace(",", ".")),
        e = parseInt($("epe").value),
        w = $("epw").value.trim();
      if (k >= 0) data.k = k;
      if (e >= 0) data.e = e;
      if (/^https?:\/\//i.test(w)) data.w = w;
      data.pt = +($("ept") && $("ept").value) || 0;
    }
    $("epsave").disabled = true;
    m.textContent = "Zapisuję…";
    try {
      const oid = "ovr:" + r.id;
      let prevOv = null;
      try {
        const pv = await tmo(store.sb.from("extra_places").select("data").eq("id", oid).maybeSingle());
        prevOv = pv && pv.data && pv.data.data;
      } catch (e) {}
      const d = await tmo(store.sb.from("extra_places").delete().eq("id", oid));
      if (d && d.error) throw d.error;
      const ins = await tmo(store.sb.from("extra_places").insert({ id: oid, mode: W ? "w" : "s", data: Object.assign({}, prevOv || {}, data) }));
      if (ins && ins.error) throw ins.error;
      applyExtra([{ id: oid, mode: W ? "w" : "s", data }]);
      if (p.sid) await store.sb.from("suggestions").delete().eq("id", p.sid);
      m.textContent = "Zapisano ✓";
      try {
        await done();
      } catch (e) {}
      setTimeout($("lclose").onclick, 500);
    } catch (e) {
      $("epsave").disabled = false;
      m.textContent = "Nie udało się: " + String((e && e.message) || e).slice(0, 90);
    }
  };
  $("eprev").onclick = async () => {
    if (!(await appConfirm("Usunąć wszystkie Twoje zmiany tego miejsca? Po odświeżeniu wróci oryginał.", { ok: "Przywróć oryginał", bad: true }))) return;
    try {
      await store.sb
        .from("extra_places")
        .delete()
        .eq("id", "ovr:" + r.id);
      try {
        localStorage.removeItem("skibeen.extra");
      } catch (e) {}
      $("epm").textContent = "Przywrócono. Odśwież stronę (przycisk w koncie).";
    } catch (e) {
      $("epm").textContent = "Błąd.";
    }
  };
}
/* lato: jedno okno „dodaj brakujące”. Dwa pytania: CO (punkt / szlak) i GDZIE (istniejące miejsce albo nowe);
   „nowe miejsce” to nie osobny rodzaj, tylko odpowiedź na „gdzie”, dzięki czemu nie powstają duplikaty */
function openAddSummer(q, rr) {
  if (!store.authed) {
    ovBox().innerHTML = `<div class="card"><h3>Dodaj brakujące</h3><div class="sub">Zaloguj się, żeby dodać.</div><button class="btn" id="lclose" style="width:100%">Zamknij</button></div>`;
    $("lclose").onclick = closeAccount;
    return;
  }
  const adm = !!store.admin,
    DF = ["łatwa", "średnia", "trudna"];
  let kind = "p",
    place = rr || null,
    fresh = "",
    xyPick = null;
  const picked = new Set();
  let mapOpen = false; /* mapka zostaje rozwinięta po przerysowaniu */
  ovBox().innerHTML = `<div class="card ok-str" style="width:min(440px,94vw)"><h3>Dodaj brakujące</h3>
    <div class="fld"><label>CO DODAJESZ?</label><div class="seg" id="nwk"><button type="button" data-k="p" class="on">Punkt</button><button type="button" data-k="r">Szlak</button></div><div class="small" id="nwkh" style="margin-top:4px"></div></div>
    <div class="fld"><label>NAZWA</label><input id="nwn" class="lin" maxlength="70" value="${esc(q || "")}"></div>
    <div class="fld"><label>GDZIE?</label><div id="nww"></div></div>
    <div id="nwpts"></div>
    <div class="fld"><label>TRUDNOŚĆ</label><select id="nwd" class="sel">${DF.map(x => `<option value="${x}"${x === "średnia" ? " selected" : ""}>${x[0].toUpperCase() + x.slice(1)}</option>`).join("")}</select></div>
    <div class="fld"><label>KRÓTKI OPIS (OPCJONALNIE)</label><textarea id="nwo" class="lin" rows="2" maxlength="300"></textarea></div>
    <div class="nwbar"><div class="small" id="nwm"></div><button class="btn" id="lclose" style="flex:1">Anuluj</button><button class="btn pri" id="nws" style="flex:2">${adm ? "Dodaj" : "Wyślij"}</button></div></div>`;
  $("lclose").onclick = closeAccount;
  const points = () => (place ? place.hikes.filter(h => !h.del && !h.rt).map(h => h.on || h.n) : []);
  const drawPts = () => {
    $("nwkh").textContent = tr(kind === "p" ? "Szczyt, przełęcz, staw, schronisko, wodospad." : "Trasa przez kilka punktów.");
    const L = kind === "r" ? points() : [],
      keep0 = $("xyy") ? [$("xyy").value, $("xyx").value] : null;
    $("nwpts").innerHTML = L.length
      ? `<div class="fld"><label>PUNKTY NA TRASIE (OPCJONALNIE)</label><div class="members" style="max-height:130px;overflow:auto">${L.map((n, i) => `<button type="button" class="m${picked.has(n) ? " on" : ""}" data-i="${i}">${esc(n)}</button>`).join("")}</div></div>`
      : "";
    /* współrzędne i mapka zawsze: punkt, szlak, istniejące i nowe miejsce */
    const keep = keep0,
      base = place ? { x: place.x, y: place.y } : { x: 10, y: 47, z: 4 };
    $("nwpts").innerHTML += xyFold(kind === "p" ? "MIEJSCE NA MAPIE (OPCJONALNIE)" : "START SZLAKU NA MAPIE (OPCJONALNIE)", base, mapOpen);
    $("xyres").textContent = "";
    if (keep) {
      $("xyy").value = keep[0];
      $("xyx").value = keep[1];
    }
    xyPick = xyWire(() => [$("nwn").value.trim(), place ? place.n : fresh].filter(Boolean).join(" "), base);
    xyUnfold(xyPick, () => (mapOpen = true));
    $("nwpts")
      .querySelectorAll("[data-i]")
      .forEach(
        b =>
          (b.onclick = () => {
            const n = L[+b.dataset.i];
            picked.has(n) ? picked.delete(n) : picked.add(n);
            b.classList.toggle("on", picked.has(n));
          })
      );
  };
  const drawWhere = () => {
    const w = $("nww");
    if (place || fresh) {
      w.innerHTML = `<div class="frow"><span>${place ? flag(place.c.split(",")[0]) + " " + esc(place.n) : IC.plus + " " + esc(tr("Nowe miejsce")) + ": " + esc(fresh)}</span><button type="button" class="btn sm" id="nwx">Zmień</button></div>`;
      $("nwx").onclick = () => {
        place = null;
        fresh = "";
        picked.clear();
        drawWhere();
      };
    } else {
      w.innerHTML = `<input id="nwq" class="lin" placeholder="${esc(tr("Miejscowość lub pasmo, np. Zakopane"))}" maxlength="60"><div id="nwr"></div>`;
      $("nwq").oninput = () => {
        const t = $("nwq").value.trim(),
          L = t.length < 2 ? [] : R.filter(r => r.hikes && matchP(r, norm(t))).slice(0, 5);
        $("nwr").innerHTML =
          t.length < 2
            ? ""
            : L.map(
                r =>
                  `<button type="button" class="btn sm" data-id="${esc(r.id)}" style="width:100%;margin-top:6px">${flag(r.c.split(",")[0])} ${esc(r.n)}</button>`
              ).join("") +
              `<button type="button" class="btn sm" data-new="1" style="width:100%;margin-top:6px">${IC.plus} ${esc(tr("Nie ma go na liście, nowe miejsce"))}: ${esc(t)}</button>`;
        $("nwr")
          .querySelectorAll("button")
          .forEach(
            b =>
              (b.onclick = () => {
                if (b.dataset.new) fresh = t;
                else place = byId[b.dataset.id];
                drawWhere();
              })
          );
      };
    }
    drawPts();
  };
  $("nwk")
    .querySelectorAll("button")
    .forEach(
      b =>
        (b.onclick = () => {
          kind = b.dataset.k;
          $("nwk")
            .querySelectorAll("button")
            .forEach(x => x.classList.toggle("on", x === b));
          drawPts();
        })
    );
  drawWhere();
  $("nws").onclick = async () => {
    const m = $("nwm"),
      n = $("nwn").value.trim().replace(/[;·]/g, ",").slice(0, 70),
      d = $("nwd").value,
      what = kind === "p" ? "punkt" : "szlak";
    if (n.length < 2) {
      m.textContent = tr("Wpisz nazwę.");
      return;
    }
    if (!place && !fresh) {
      m.textContent = tr("Wybierz, gdzie to jest.");
      return;
    }
    /* już jest: pokaż je, zamiast zostawiać z komunikatem na dole okienka */
    const dup = place ? place.hikes.findIndex(h => !h.del && hkBare(h.n) === hkBare(n)) : -1;
    if (dup >= 0) {
      closeAccount();
      openSheet(place.id);
      goHike(place.id, dup, true);
      toast(tr("To już jest w tym miejscu."));
      return;
    }
    const o = $("nwo").value.trim().slice(0, 300),
      h = { n, d, t: "", o, s: "" };
    const c = $("xyy") ? xyRead() : null;
    if (c === false) {
      m.textContent = tr("Popraw współrzędne (np. 46.02 i 7.74).");
      return;
    }
    if (c) h.ll = [c.x, c.y];
    /* trasa w hubie z podziałem (albo z wybranymi punktami) trafia do zakładki Trasy */
    if (place && kind === "r" && (picked.size || place.hikes.some(x => x.rt))) h.rt = [...picked];
    if (h.rt && !/ – | - |→/.test(n)) h.own = 1; /* nazwa własna, nie „A – B” */
    if (adm && !place)
      return openAddPlace({
        name: fresh,
        mode: "s",
        note:
          (h.ll ? "#xy:" + h.ll[1] + "," + h.ll[0] + (xyPick && xyPick.auto() ? " #src:auto " : " #src:manual ") : "") + "nowy " + what + ": " + n + "; " + d
      });
    $("nws").disabled = true;
    m.textContent = tr("Wysyłam…");
    try {
      if (adm) {
        await ovrApply(place, "s", x => {
          x.addHikes = [...(x.addHikes || []).filter(z => z.n !== h.n), h];
          if (x.delHikes) x.delHikes = x.delHikes.filter(z => z !== h.n);
          return x;
        });
        closeAccount();
        renderAll();
        /* od razu na stronę dodanego, żeby było widać, że jest */
        openSheet(place.id);
        const k = place.hikes.findIndex(z => !z.del && hkIs(z, h.n));
        if (k >= 0) goHike(place.id, k, true);
        toast(tr(k >= 0 ? "Dodano ✓" : "Nie udało się:"));
        return;
      } else {
        const rt = h.rt && h.rt.length ? "#rt:" + encodeURIComponent(JSON.stringify(h.rt)) + " " : "";
        const at = h.ll ? "#xy:" + h.ll[1] + "," + h.ll[0] + " " : "";
        let note = place
          ? "#id:" + place.id + " · " + at + rt + "(" + what + ") szlak: " + [n, d, o].filter(Boolean).join("; ")
          : at + "nowy " + what + ": " + [n, d, o].filter(Boolean).join("; ");
        if (note.length > 500) note = note.replace(rt, "");
        const ins = await store.sb.from("suggestions").insert({
          user_id: store.uid,
          username: (store.prof && store.prof.username) || store.name || "",
          mode: "s",
          name: (place ? "Szlak: " + place.n : fresh).slice(0, 120),
          country: "",
          note: note.slice(0, 500)
        });
        if (ins && ins.error) throw ins.error;
        m.textContent = tr("Dzięki! Zgłoszenie wysłane ✓");
      }
      $("nws").style.display = "none";
      $("lclose").textContent = tr("Zamknij");
    } catch (e) {
      $("nws").disabled = false;
      m.textContent = tr("Nie udało się:") + " " + String((e && e.message) || e).slice(0, 90);
    }
  };
}
function openSuggest(q, fix) {
  const W = MODE === "w";
  if (!W && !fix) return openAddSummer(q);
  if (!store.authed) {
    ovBox().innerHTML = `<div class="card"><h3>Zgłoś brakujące miejsce</h3><div class="sub">Zaloguj się, żeby zgłosić miejsce.</div><button class="btn" id="lclose" style="width:100%">Zamknij</button></div>`;
    $("lclose").onclick = closeAccount;
    return;
  }
  ovBox().innerHTML = `<div class="card ok-str"><h3>${fix ? "Zaproponuj poprawę" : "Zgłoś brakujące miejsce"}</h3><div class="sub">${fix ? "Podaj poprawne wartości dla: <b>" + esc(fix.n) + "</b>. Obecnie: " + (W ? Math.round(fix.k || 0) + " km tras, " + (fix.e || "?") + " m." : "") : "Nie ma " + (W ? "ośrodka" : "miejsca") + ", którego szukasz? Napisz, co dodać. Zobaczę to i dopiszę."}</div><div class="fld"${fix ? ' style="display:none"' : ""}><label>NAZWA</label><div style="display:flex;gap:8px"><input id="sgn" class="lin" style="flex:1" value="${esc(q || "")}" placeholder="${W ? "np. nazwa ośrodka" : "np. nazwa miejscowości"}">${fix ? "" : `<button type="button" class="btn" id="sgfind">Znajdź</button>`}</div><div class="small" id="sgres" style="min-height:16px;margin-top:6px"></div></div>${fix ? "" : xyFold("MIEJSCE NA MAPIE (OPCJONALNIE)", { x: 10, y: 47, z: 4 })}<div class="fld"${fix ? ' style="display:none"' : ""}><label>KRAJ / REGION</label><input id="sgc" class="lin" placeholder="np. Włochy, Dolomity"></div>${W ? `<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label>KM TRAS (OPCJONALNIE)</label><input id="sgk" class="lin" inputmode="decimal" placeholder="np. 120"></div><div class="fld" style="flex:1"><label>MAX WYSOKOŚĆ M (OPC.)</label><input id="sge" class="lin" inputmode="numeric" placeholder="np. 2800"></div></div>` : ""}<div class="fld"><label>UWAGA (OPCJONALNIE)</label><textarea id="sgt" class="lin" rows="2" placeholder="np. link do strony, ile km tras"></textarea></div><div class="small" id="sgm" style="min-height:16px"></div><div style="display:flex;gap:8px"><button class="btn pri" id="sgsend" style="flex:1">Wyślij</button><button class="btn" id="lclose" style="flex:1">Zamknij</button></div></div>`;
  let xyPick = null;
  if (!fix) {
    $("xyres").textContent = "";
    xyPick = xyWire(() => $("sgn").value.trim(), { x: 10, y: 47, z: 4 });
    xyUnfold(xyPick);
  }
  if (fix) {
    const f = document.createElement("div");
    f.className = "fld";
    f.innerHTML = `<label>NOWA NAZWA (OPCJONALNIE)</label><input id="sgnn" class="lin" placeholder="np. poprawna nazwa ośrodka">`;
    $("sgt").parentElement.before(f);
    $("sgt").parentElement.insertAdjacentHTML("beforebegin", xyFold("PINEZKA NA MAPIE (KLIKNIJ ALBO PRZECIĄGNIJ, JEŚLI JEST OBOK)", fix));
    xyPick = xyWire(() => fix.n, fix);
    $("xyy").value = (+fix.y).toFixed(5);
    $("xyx").value = (+fix.x).toFixed(5);
    xyUnfold(xyPick);
  }
  $("lclose").onclick = closeAccount;
  let xy = null;
  const sgFind = async () => {
    const nq = $("sgn").value.trim(),
      res = $("sgres");
    if (nq.length < 2) return;
    res.textContent = "Szukam…";
    xy = null;
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=pl&q=" + encodeURIComponent(nq));
      const j = await r.json();
      if (!j.length) {
        res.textContent = "Nic nie znaleziono. Wpisz nazwę i kraj ręcznie.";
        return;
      }
      res.innerHTML = j
        .map(
          (p, k) =>
            `<div class="frow" style="align-items:flex-start"><span style="min-width:0">${esc(String(p.display_name).slice(0, 100))}</span><button type="button" class="btn sm pri sguse" data-k="${k}">To to</button></div>`
        )
        .join("");
      res.querySelectorAll(".sguse").forEach(
        b =>
          (b.onclick = () => {
            const p = j[+b.dataset.k],
              a = p.address || {};
            xy = { lat: (+p.lat).toFixed(4), lon: (+p.lon).toFixed(4), cc: String(a.country_code || "").toUpperCase() };
            if (p.name) $("sgn").value = p.name;
            xyPick.goto(+p.lat, +p.lon);
            $("sgc").value = [a.country, a.state || a.region || a.county].filter(Boolean).join(", ").slice(0, 120);
            res.textContent = "Wybrano: " + String(p.display_name).slice(0, 90) + " ✓";
          })
      );
    } catch (e) {
      res.textContent = "Nie udało się połączyć. Wpisz nazwę i kraj ręcznie.";
    }
  };
  const manXY = () => {
    const c = fix ? null : xyRead();
    if (!c) return c;
    const auto = xyPick.auto();
    return { lat: c.y.toFixed(4), lon: c.x.toFixed(4), cc: auto && xy ? xy.cc : "", man: auto ? 0 : 1 };
  };
  if ($("sgfind")) {
    $("sgfind").onclick = sgFind;
    $("sgn").addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        sgFind();
      }
    });
  }
  $("sgsend").onclick = async () => {
    const n = $("sgn").value.trim(),
      m = $("sgm");
    if (n.length < 2) {
      m.textContent = "Wpisz nazwę.";
      return;
    }
    let fc = fix ? xyRead() : null;
    if (fc && Math.abs(fc.y - fix.y) < 1e-5 && Math.abs(fc.x - fix.x) < 1e-5) fc = null; /* nieruszona pinezka = bez poprawki */
    if (fc === false || (!fix && manXY() === false)) {
      m.textContent = "Popraw współrzędne (np. 46.02 i 7.74).";
      return;
    }
    if (
      fix &&
      !fc &&
      !($("sgk") && $("sgk").value.trim()) &&
      !($("sge") && $("sge").value.trim()) &&
      !($("sgnn") && $("sgnn").value.trim()) &&
      !$("sgt").value.trim()
    ) {
      m.textContent = "Wpisz nową nazwę, poprawne km, wysokość, współrzędne albo uwagę.";
      return;
    }
    $("sgsend").disabled = true;
    m.textContent = "Wysyłam…";
    try {
      const r = await store.sb.from("suggestions").insert({
        user_id: store.uid,
        username: (store.prof && store.prof.username) || store.name || "",
        mode: MODE,
        name: (fix ? "Poprawka: " : "") + n.slice(0, 112),
        country: $("sgc").value.trim().slice(0, 120),
        note: [
          fix ? "#id:" + fix.id : "",
          fc ? "#xy:" + fc.y + "," + fc.x + (xyPick.auto() ? " #src:auto" : " #src:manual") : "",
          $("sgnn") && $("sgnn").value.trim() ? "nazwa: " + $("sgnn").value.trim().slice(0, 100) : "",
          W && $("sgk") && $("sgk").value.trim() ? "km: " + $("sgk").value.trim().replace(",", ".") : "",
          W && $("sge") && $("sge").value.trim() ? "wys.: " + $("sge").value.trim() + " m" : "",
          (() => {
            const c = fix ? null : manXY() || xy;
            return c ? "#xy:" + c.lat + "," + c.lon + (c.cc ? " #cc:" + c.cc : "") + (c.man ? " #src:manual" : " #src:auto") : "";
          })(),
          $("sgt").value.trim()
        ]
          .filter(Boolean)
          .join(" · ")
          .slice(0, 500)
      });
      if (r && r.error) throw r.error;
      m.textContent = "Dzięki! Zgłoszenie wysłane ✓";
      $("sgsend").style.display = "none";
    } catch (e) {
      $("sgsend").disabled = false;
      m.textContent = "Nie udało się wysłać: " + String((e && e.message) || e).slice(0, 80);
    }
  };
}
async function openAdmin() {
  ovBox().innerHTML = `<div class="card"><h3>Statystyki</h3><div id="astat" class="small">Wczytuję…</div><div id="aimp"></div><div id="aerr"></div><h3 style="margin-top:16px">Zgłoszone miejsca</h3><button class="btn pri" id="anew" style="width:100%;margin-bottom:10px">+ Dodaj nowe miejsce</button><div class="small" id="nwl">Wczytuję…</div><div id="aex"></div><button class="btn" id="lclose" style="width:100%;margin-top:10px">Zamknij</button></div>`;
  $("lclose").onclick = closeAccount;
  $("anew").onclick = () => openAddPlace(null);
  adminStats();
  adminErrors();
  adminImports();
  try {
    const ex = await store.sb.from("extra_places").select("id,mode,data,created_at").order("created_at", { ascending: false }).limit(20);
    if (!ex.error && (ex.data || []).length) {
      $("aex").innerHTML =
        `<details style="margin:10px 0"><summary class="small" style="font-weight:700;cursor:pointer;padding:6px 2px">Historia zmian (ostatnie ${ex.data.length}) ▾</summary>` +
        ex.data
          .map(x => {
            const ov = String(x.id).startsWith("ovr:");
            return `<div class="frow"><span>${ov ? (x.data.merge ? "⇄ połączony: " : x.data.hidden ? IC.ban + " ukryty: " : "✎ zmieniony: ") : ""}${esc(x.data.n)} <span class="small">${x.mode === "s" ? "lato" : "zima"}${ov ? "" : " · " + esc(x.data.c || "")}</span></span><button class="btn sm bad aexdel" data-ov="${ov ? 1 : ""}" data-id="${esc(x.id)}">${ov ? "Cofnij" : "Usuń"}</button></div>`;
          })
          .join("") +
        "</details>";
      document.querySelectorAll(".aexdel").forEach(
        b =>
          (b.onclick = async () => {
            if (
              !(await appConfirm(
                b.dataset.ov ? "Cofnąć tę zmianę? Oryginalne dane wrócą po odświeżeniu strony." : "Usunąć to miejsce z bazy? Zniknie u wszystkich.",
                { ok: b.dataset.ov ? "Cofnij zmianę" : "Usuń miejsce", bad: true }
              ))
            )
              return;
            b.disabled = true;
            const d = await store.sb.from("extra_places").delete().eq("id", b.dataset.id);
            if (!(d && d.error)) {
              try {
                localStorage.removeItem("skibeen.extra");
              } catch (e) {}
              b.closest(".frow").remove();
            }
          })
      );
    }
  } catch (e) {}
  try {
    const r = await store.sb.from("suggestions").select("*").order("created_at", { ascending: false }).limit(200);
    if (r.error) throw r.error;
    const a = r.data || [],
      box = $("nwl");
    const fixOf = x => {
      const n = x.note || "",
        i = n.indexOf("##fix");
      if (i < 0) return null;
      try {
        return JSON.parse(n.slice(i + 5));
      } catch (e) {
        return null;
      }
    };
    const pidOf = x => {
      const m = /#id:(\S+)/.exec(x.note || "");
      return m ? m[1] : "";
    };
    const pfOf = x => {
      const n = x.note || "",
        mk = /km:\s*([\d.,]+)/i.exec(n),
        me = /wys\.?:\s*(\d+)/i.exec(n),
        mn = /nazwa:\s*([^·]+)/i.exec(n),
        id = pidOf(x),
        rr = id && (byIdW[id] || byIdS[id]);
      if (!rr) return null;
      const o = { rr },
        mc = /#xy:(-?[\d.]+),(-?[\d.]+)/.exec(n);
      if (mc) {
        o.y = +mc[1];
        o.x = +mc[2];
      }
      if (mn && mn[1].trim()) o.n = mn[1].trim().slice(0, 100);
      if (mk) {
        const k = parseFloat(mk[1].replace(",", "."));
        if (k > 0 && k < 5000) o.k = k;
      }
      if (me) {
        const e = parseInt(me[1]);
        if (e > 0 && e < 9000) o.e = e;
      }
      return o.n || o.k != null || o.e != null || o.x != null ? o : null;
    };
    const DL = { t: "Czas", km: "Dystans", d: "Trudność", o: "Opis", n: "Nazwa" };
    const dif = (lab, a, b) =>
      `<div><span class="small">${lab}:</span> <s>${esc(String(a == null || a === "" ? "—" : a))}</s> → <b>${esc(String(b))}</b></div>`;
    const rowAcc = x => {
      let kind = "",
        lines = "",
        title = "";
      if (/^Szlak do poprawy:/.test(x.name)) {
        const f = fixOf(x),
          rr = byIdS[pidOf(x)];
        if (!f) return "";
        const h = rr && rr.hikes && rr.hikes.find(z => (z.on || z.n) === f.k && !z.del);
        title = "Szlak „" + (h ? h.n : f.k) + "” · " + (rr ? rr.n : "?");
        if (!h) {
          kind = "stale";
          lines = `<div class="small">Nie znaleziono tego szlaku (zmieniony lub usunięty).</div>`;
        } else {
          kind = "hf";
          lines = f.del
            ? `<div><b>Zamknąć i ukryć ten szlak</b></div>`
            : ["t", "km", "d", "o", "n"]
                .filter(k => f[k] != null)
                .map(k => dif(DL[k], h[k], f[k]))
                .join("") +
              (f.ll
                ? dif("Pinezka", h.ll ? h.ll[1].toFixed(4) + ", " + h.ll[0].toFixed(4) : "brak", (+f.ll[1]).toFixed(4) + ", " + (+f.ll[0]).toFixed(4)) +
                  `<a class="small" href="https://www.google.com/maps/search/?api=1&query=${f.ll[1]},${f.ll[0]}" target="_blank" rel="noopener" style="color:var(--acctx)">Sprawdź nową na mapie ${IC.ne}</a>`
                : "");
        }
      } else if (/^Poprawka:/.test(x.name)) {
        const q = pfOf(x);
        if (!q) return "";
        kind = "pf";
        title = q.rr.n;
        lines =
          (q.n ? dif("Nazwa", q.rr.n, q.n) : "") +
          (q.k != null && byIdW[q.rr.id] ? dif("Km tras", Math.round(q.rr.k * 10) / 10, q.k) : "") +
          (q.e != null && byIdW[q.rr.id] ? dif("Wysokość", q.rr.e ? q.rr.e + " m" : "", q.e + " m") : "") +
          (q.x != null
            ? dif("Współrzędne", (+q.rr.y).toFixed(4) + ", " + (+q.rr.x).toFixed(4), q.y + ", " + q.x) +
              `<a class="small" href="https://www.google.com/maps/search/?api=1&query=${q.y},${q.x}" target="_blank" rel="noopener" style="color:var(--acctx)">Sprawdź nowe na mapie ${IC.ne}</a>`
            : "");
        if (!lines) return "";
      } else return "";
      const n0 = String(x.note || ""),
        ex = (/ — ([^#]*?)(##fix|$)/.exec(n0) || [])[1];
      return `<div class="frow" style="align-items:flex-start" data-id="${esc(x.id)}"><div style="min-width:0"><b>${esc(title)}</b> <span class="small">${x.mode === "s" ? "lato" : "zima"}</span><div class="afd">${lines}</div>${ex && ex.trim() ? `<div class="small">Uwaga: ${esc(ex.trim())}</div>` : ""}<div class="small">od @${esc(x.username || "?")} · ${esc(String(x.created_at || "").slice(0, 10))}</div></div><span style="display:flex;gap:6px;flex-direction:column">${kind === "stale" ? "" : `<button class="btn sm pri aacc" data-i="${esc(x.id)}">Akceptuj</button>`}<button class="btn sm bad adel" data-id="${esc(x.id)}">Odrzuć</button></span></div>`;
    };
    const acceptSg = async x => {
      if (/^Szlak do poprawy:/.test(x.name)) {
        const f = fixOf(x),
          rr = byIdS[pidOf(x)];
        if (!f || !rr) throw new Error("brak szlaku");
        if (f.del) {
          if (!(await appConfirm("Zamknąć i ukryć ten szlak u wszystkich?", { ok: "Ukryj szlak", bad: true }))) return false;
          await ovrApply(rr, "s", d => {
            d.delHikes = [...(d.delHikes || []), f.k];
            return d;
          });
        } else {
          const e = {};
          if (f.t) e.t = String(f.t).slice(0, 20);
          if (f.km > 0 && f.km <= 200) e.km = +f.km;
          if (["łatwa", "średnia", "trudna"].includes(f.d)) e.d = f.d;
          if (f.o) e.o = String(f.o).slice(0, 200);
          if (f.n) e.n = String(f.n).slice(0, 70);
          const pt = Array.isArray(f.ll) && Math.abs(f.ll[0]) <= 180 && Math.abs(f.ll[1]) <= 90 ? [+f.ll[0], +f.ll[1]] : null;
          await ovrApply(rr, "s", d => {
            d.editHikes = Object.assign({}, d.editHikes);
            d.editHikes[f.k] = Object.assign({}, d.editHikes[f.k], e);
            if (pt) d.ll = Object.assign({}, d.ll, { [f.k]: pt });
            return d;
          });
        }
      } else {
        const q = pfOf(x);
        if (!q) throw new Error("brak miejsca");
        const mode = byIdW[q.rr.id] ? "w" : "s";
        await ovrApply(q.rr, mode, d => {
          if (q.n) d.n = q.n;
          if (q.x != null) {
            d.x = q.x;
            d.y = q.y;
          }
          if (mode === "w") {
            if (q.k != null) d.k = q.k;
            if (q.e != null) d.e = q.e;
          }
          return d;
        });
      }
      await store.sb.from("suggestions").delete().eq("id", x.id);
      return true;
    };
    box.innerHTML = a.length
      ? a
          .map(
            x =>
              rowAcc(x) ||
              `<div class="frow" style="align-items:flex-start" data-id="${esc(x.id)}"><div style="min-width:0"><b>${esc(x.name)}</b> <span class="small">${x.mode === "s" ? "lato" : "zima"}${x.country ? " · " + esc(x.country) : ""}</span>${
                x.note
                  ? `<div class="small" style="white-space:pre-wrap">${esc(
                      String(x.note)
                        .replace(/ ?#(xy|cc|src):\S+/g, "")
                        .trim()
                    )}</div>`
                  : ""
              }${/#xy:/.test(x.note || "") ? `<div class="small" style="color:${/#src:manual/.test(x.note) ? "var(--warn)" : "var(--accent)"}">${/#src:manual/.test(x.note) ? "✎ współrzędne wpisane ręcznie przez użytkownika: sprawdź na podglądzie" : IC.pin + " współrzędne znalezione automatycznie"}</div>` : ""}<div class="small"><a href="https://www.google.com/maps/search/${encodeURIComponent((x.name || "").replace(/^(Szlak|Poprawka|Usunięcie[^:]*): /, "") + " " + (x.country || ""))}" target="_blank" rel="noopener" style="color:var(--acctx)">Znajdź na mapie ${IC.ne}</a></div><div class="small">od @${esc(x.username || "?")} · ${esc(String(x.created_at || "").slice(0, 10))}</div></div><span style="display:flex;gap:6px;flex-direction:column"><button class="btn sm pri ${/^Poprawka:/.test(x.name) ? "afix" : /^Szlak:/.test(x.name) ? "ahk" : /^Usunięcie/.test(x.name) ? "adok" : "aadd"}" data-i="${esc(x.id)}">${/^Poprawka:/.test(x.name) ? "Zastosuj" : /^Szlak:/.test(x.name) ? "Zatwierdź" : /^Usunięcie przez/.test(x.name) ? "Połącz" : /^Usunięcie/.test(x.name) ? "Usuń" : "Dodaj"}</button><button class="btn sm bad adel" data-id="${esc(x.id)}">Usuń</button></span></div>`
          )
          .join("")
      : "Brak zgłoszeń.";
    box.querySelectorAll(".aacc").forEach(
      b =>
        (b.onclick = async () => {
          const x = a.find(y => String(y.id) === b.dataset.i);
          b.disabled = true;
          try {
            const ok = await acceptSg(x);
            if (ok === false) {
              b.disabled = false;
              return;
            }
            try {
              localStorage.removeItem("skibeen.extra");
            } catch (e) {}
            buildCountrySelect();
            buildDots();
            renderAll();
            b.closest(".frow").remove();
            toast("Zaakceptowano ✓");
          } catch (e) {
            b.disabled = false;
            alert("Nie udało się: " + String((e && e.message) || e).slice(0, 90));
          }
        })
    );
    box.querySelectorAll(".afix").forEach(
      b =>
        (b.onclick = () => {
          const x = a.find(y => String(y.id) === b.dataset.i),
            pid = /#id:(\S+)/.exec(x.note || ""),
            mk = /km:\s*([\d.,]+)/i.exec(x.note || ""),
            me = /wys\.?:\s*(\d+)/i.exec(x.note || ""),
            mn = /nazwa:\s*([^·]+)/i.exec(x.note || "");
          const rr = pid && (byIdW[pid[1]] || byIdS[pid[1]]);
          if (!rr) {
            alert("Nie znaleziono tego miejsca. Popraw ręcznie lub usuń zgłoszenie.");
            return;
          }
          openEditPlace(rr, { n: mn ? mn[1].trim() : "", k: mk ? parseFloat(mk[1].replace(",", ".")) : "", e: me ? parseInt(me[1]) : "", sid: x.id });
        })
    );
    box.querySelectorAll(".ahk").forEach(
      b =>
        (b.onclick = () => {
          const x = a.find(y => String(y.id) === b.dataset.i),
            pid = /#id:(\S+)/.exec(x.note || ""),
            t = /szlak:\s*(.*)$/i.exec(x.note || ""),
            rr = pid && byIdS[pid[1]];
          if (!rr || !t) {
            alert("Nie znaleziono miejsca lub szlaku.");
            return;
          }
          const q = t[1].split(";").map(z => z.trim());
          const prevM = MODE;
          let rt = null;
          try {
            const mr = /#rt:(\S+)/.exec(x.note || "");
            if (mr) rt = JSON.parse(decodeURIComponent(mr[1]));
          } catch (e) {}
          const mc = /#xy:(-?[\d.]+),(-?[\d.]+)/.exec(x.note || "");
          openAddHike(rr, { n: q[0], d: q[1], t: q[2], o: q.slice(3).join("; "), rt, ll: mc ? [+mc[2], +mc[1]] : null, sid: x.id });
        })
    );
    box.querySelectorAll(".adok").forEach(
      b =>
        (b.onclick = async () => {
          const x = a.find(y => String(y.id) === b.dataset.i),
            pid = /#id:(\S+)/.exec(x.note || ""),
            th = /usuń szlak:\s*(.*)$/i.exec(x.note || ""),
            isP = /usuń miejsce/i.test(x.note || "");
          const isS = /^Usunięcie szlaku/.test(x.name),
            rr = pid && (isS ? byIdS[pid[1]] : byIdW[pid[1]] || byIdS[pid[1]]);
          if (!rr || (isS && !th)) {
            alert("Nie znaleziono miejsca lub szlaku (może już usunięte). Usuń zgłoszenie.");
            return;
          }
          const into = (/#into:(\S+)/.exec(x.note || "") || [])[1];
          if (into && !byIdW[into]) {
            alert("Nie znaleziono ośrodka docelowego. Usuń zgłoszenie.");
            return;
          }
          if (
            !askTosia(
              (into
                ? "ZATWIERDZENIE połączenia z " + byIdW[into].n + ": "
                : isS
                  ? "ZATWIERDZENIE usunięcia szlaku „" + th[1].trim() + "” z: "
                  : "ZATWIERDZENIE usunięcia miejsca: ") + rr.n
            )
          )
            return;
          b.disabled = true;
          const mode = byIdW[rr.id] ? "w" : "s";
          try {
            await ovrApply(rr, mode, d => {
              if (isS) d.delHikes = [...(d.delHikes || []), th[1].trim()];
              else {
                d.hidden = true;
                d.n = d.n || rr.n;
                if (into) d.merge = into;
              }
              return d;
            });
            await store.sb.from("suggestions").delete().eq("id", x.id);
            if (into) hiRedirects();
            buildCountrySelect();
            buildDots();
            renderAll();
            b.closest(".frow").remove();
          } catch (e) {
            b.disabled = false;
            alert("Nie udało się: " + String((e && e.message) || e).slice(0, 90));
          }
        })
    );
    box.querySelectorAll(".aadd").forEach(
      b =>
        (b.onclick = () => {
          const x = a.find(y => String(y.id) === b.dataset.i);
          openAddPlace(x);
        })
    );
    box.querySelectorAll(".adel").forEach(
      b =>
        (b.onclick = async () => {
          b.disabled = true;
          const d = await store.sb.from("suggestions").delete().eq("id", b.dataset.id);
          if (!(d && d.error)) b.closest(".frow").remove();
        })
    );
  } catch (e) {
    $("nwl").textContent = "Nie udało się wczytać: " + String((e && e.message) || e).slice(0, 80);
  }
}
/* spis ośrodków z OpenSkiMap (skiareas.json, tools/skiareas.py): kolory, wysokość i www; km wpisywane ręcznie z oficjalnej strony (OSM bywa niedokładne) */
let skiAreasP = null;
function skiAreas() {
  return (skiAreasP ||= fetch("skiareas.json")
    .then(r => (r.ok ? r.json() : []))
    .catch(() => ((skiAreasP = null), [])));
}
/* ośrodki do 12 km od punktu; najpierw ten o pasującej nazwie, potem najbliższy */
function skiAreasNear(L, name, y, x) {
  const q = norm(name),
    k = Math.cos((y * Math.PI) / 180);
  return L.map(a => ({ a, km: Math.hypot((a[1] - x) * k, a[2] - y) * 111, m: q.length > 2 && (norm(a[0]).includes(q) || q.includes(norm(a[0]))) }))
    .filter(z => z.km <= 12)
    .sort((p, r) => r.m - p.m || p.km - r.km)
    .slice(0, 4);
}
function openAddPlace(sg) {
  const w0 = !(sg && sg.mode === "s");
  ovBox().innerHTML = `<div class="card ok-str"><h3>Dodaj miejsce</h3>
    <div class="fld"><label>TRYB</label><select class="sel" id="apm"><option value="w">Zima (ośrodek)</option><option value="s">Lato (miejsce do chodzenia)</option></select></div>
    <div class="fld"><label>NAZWA</label><div style="display:flex;gap:8px"><input id="apn" class="lin" value="${esc((sg && sg.name) || "")}" style="flex:1"><button class="btn pri" id="apg">Znajdź</button></div><div class="small" id="apmsg" style="min-height:16px">„Znajdź" wypełni kraj, region i współrzędne z OpenStreetMap. Możesz też wkleić „46.85, 9.53" w pole szerokości.</div><a class="small" id="apgm" target="_blank" rel="noopener" style="color:var(--acctx)" href="#">Szukaj w Google Maps ${IC.ne}</a></div>
    <div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label>KRAJ (KOD)</label><input id="apc" class="lin" maxlength="2" placeholder="IT" value=""></div><div class="fld" style="flex:2"><label>REGION</label><input id="apr" class="lin"></div></div>
    <div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label>SZEROKOŚĆ (LAT)</label><input id="apy" class="lin" inputmode="decimal"></div><div class="fld" style="flex:1"><label>DŁUGOŚĆ (LON)</label><input id="apx" class="lin" inputmode="decimal"></div></div>
    <div id="apprev" style="margin:0 0 10px"><div id="apmap" style="height:220px;border-radius:var(--r2);overflow:hidden;background:#8883"></div><div class="small" style="margin-top:4px">Kliknij na mapie albo przeciągnij pinezkę, żeby ją ustawić.</div><div class="small" id="apsrc" style="margin-top:4px"></div></div>
    <div id="apw"><div class="small" id="apauto"></div><div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label>KM TRAS</label><input id="apk" class="lin" inputmode="decimal"></div><div class="fld" style="flex:1"><label>MAX WYSOKOŚĆ (M)</label><input id="ape" class="lin" inputmode="numeric"></div></div><div class="fld"><label>STRONA WWW</label><input id="apu" class="lin" placeholder="https://"></div></div>
    <div id="aps" style="display:none"><div class="fld"><label>SZLAKI (JEDEN W LINII: nazwa; łatwa/średnia/trudna; czas; opis)</label><textarea id="aph" class="lin" rows="5" placeholder="Five Lakes Walk; średnia; 3–4 h; Pięć jezior z widokiem na Matterhorn"></textarea></div></div>
    <div class="small" id="apst" style="min-height:16px"></div>
    <div style="display:flex;gap:8px"><button class="btn pri" id="apsave" style="flex:1">Zapisz</button><button class="btn" id="apback" style="flex:1">Wstecz</button></div></div>`;
  const sync = () => {
    const s = $("apm").value === "s";
    $("apw").style.display = s ? "none" : "";
    $("aps").style.display = s ? "" : "none";
  };
  $("apm").value = w0 ? "w" : "s";
  $("apm").onchange = sync;
  sync();
  {
    const nh = /now[ya] (?:punkt|szlak):\s*([^·]+)/.exec((sg && sg.note) || "");
    if (nh) $("aph").value = nh[1].trim();
  }
  if (sg && sg.note) {
    const xm = /#xy:(-?[\d.]+),(-?[\d.]+)/.exec(sg.note),
      cm = /#cc:([A-Z]{2})/.exec(sg.note);
    if (xm) {
      $("apy").value = xm[1];
      $("apx").value = xm[2];
    }
    if (cm) $("apc").value = cm[1];
  }
  if (sg && sg.note) {
    const mk = /km:\s*([\d.,]+)/i.exec(sg.note),
      me = /wys\.?:\s*(\d+)/i.exec(sg.note);
    if (mk) $("apk").value = mk[1].replace(",", ".");
    if (me) $("ape").value = me[1];
  }
  $("apback").onclick = openAdmin;
  let split = null, // km wg kolorów wybranego ośrodka
    autoAt = "";
  const fill = (a, force) => {
    const set = (id, v) => {
      const e = $(id);
      if (v && (force || !e.value || e.dataset.auto)) {
        e.value = v;
        e.dataset.auto = "1";
      }
    };
    set("ape", a[7]);
    set("apu", a[8]);
    if (!$("apc").value) $("apc").value = a[3];
    if (!$("apr").value) $("apr").value = a[4];
    if (!$("apn").value.trim()) $("apn").value = a[0];
    split = a[6];
  };
  ["ape", "apu"].forEach(id => ($(id).oninput = () => delete $(id).dataset.auto));
  const suggest = async (y, x) => {
    const at = y + "," + x + "," + $("apn").value;
    if (at === autoAt || $("apm").value === "s") return;
    autoAt = at;
    const near = skiAreasNear(await skiAreas(), $("apn").value.trim(), y, x),
      box = $("apauto");
    if (!box) return;
    box.innerHTML = near
      .map(
        (z, i) =>
          `<div class="frow"><span style="min-width:0"><b>${esc(z.a[0])}</b> · ${z.a[7] || "?"} m</span><button type="button" class="btn sm${i ? "" : " pri"}" data-i="${i}">Użyj</button></div>`
      )
      .join("");
    split = null;
    ["ape", "apu"].forEach(id => $(id).dataset.auto && ($(id).value = ""));
    if (near.length && (near[0].m || near[0].km < 4)) fill(near[0].a);
    box.querySelectorAll("button").forEach(b => (b.onclick = () => fill(near[+b.dataset.i].a, true)));
  };
  {
    let tm = 0;
    const prev = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        const y = parseFloat($("apy").value.replace(",", ".")),
          x = parseFloat($("apx").value.replace(",", ".")),
          b = $("apprev");
        if (!isFinite(y) || !isFinite(x)) return;
        apMap.put(y, x);
        suggest(y, x);
      }, 350);
    };
    const apMap = pinMapWire("apmap", "apy", "apx", { x: 10, y: 47, z: 4 });
    $("apy").addEventListener("input", prev);
    $("apx").addEventListener("input", prev);
    window.__apPrev = prev;
    if ($("apy").value) prev();
    if (sg && sg.note && /#xy:/.test(sg.note)) {
      $("apsrc").style.color = /#src:manual/.test(sg.note) ? "var(--warn)" : "var(--accent)";
      $("apsrc").innerHTML = /#src:manual/.test(sg.note)
        ? "✎ Współrzędne wpisane ręcznie przez użytkownika: sprawdź, czy pin trafia w miejsce."
        : IC.pin + " Współrzędne znalezione automatycznie w OpenStreetMap.";
    }
  }
  {
    const upd = () => {
      const q = $("apn").value.trim();
      $("apgm").href = "https://www.google.com/maps/search/" + encodeURIComponent(q + " " + ($("apc").value || ""));
    };
    $("apn").addEventListener("input", upd);
    upd();
  }
  {
    const pc = v => {
      const m = /(-?\d{1,3}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)/.exec(v);
      if (m) {
        $("apy").value = m[1].replace(",", ".");
        $("apx").value = m[2].replace(",", ".");
      }
    };
    $("apy").addEventListener("paste", e => {
      const t = (e.clipboardData || window.clipboardData).getData("text");
      if (/[,;\s]/.test(t.trim()) && /\d/.test(t)) {
        e.preventDefault();
        pc(t);
      }
    });
    if (sg && sg.name && !$("apy").value && !(sg.note && /#xy:/.test(sg.note))) setTimeout(() => $("apg") && $("apg").click(), 150);
  }
  $("apg").onclick = async () => {
    const q = $("apn").value.trim(),
      m = $("apmsg");
    if (q.length < 2) return;
    m.textContent = "Szukam…";
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=en&q=" + encodeURIComponent(q));
      const j = await r.json();
      if (!j.length) {
        m.textContent = "Nic nie znaleziono. Wpisz współrzędne ręcznie.";
        return;
      }
      m.innerHTML = j
        .map(
          (p, k) =>
            `<div class="frow" style="align-items:flex-start"><span style="min-width:0">${esc(String(p.display_name).slice(0, 110))}</span><button class="btn sm pri apuse" data-k="${k}">Użyj</button></div>`
        )
        .join("");
      m.querySelectorAll(".apuse").forEach(
        b =>
          (b.onclick = () => {
            const p = j[+b.dataset.k],
              a = p.address || {};
            $("apy").value = (+p.lat).toFixed(4);
            $("apx").value = (+p.lon).toFixed(4);
            if (a.country_code) $("apc").value = a.country_code.toUpperCase();
            $("apr").value = a.state || a.region || a.county || "";
            if (p.name) $("apn").value = p.name;
            m.textContent = "Użyto: " + String(p.display_name).slice(0, 90);
            $("apsrc").textContent = "";
            window.__apPrev();
          })
      );
    } catch (e) {
      m.textContent = "Nie udało się połączyć. Wpisz dane ręcznie.";
    }
  };
  $("apsave").onclick = async () => {
    const st = $("apst"),
      n = $("apn").value.trim(),
      mode = $("apm").value,
      c = $("apc").value.trim().toUpperCase(),
      y = parseFloat($("apy").value),
      x = parseFloat($("apx").value);
    if (n.length < 2 || !/^[A-Z]{2}$/.test(c) || !isFinite(x) || !isFinite(y)) {
      st.textContent = "Uzupełnij nazwę, kod kraju (2 litery) i współrzędne.";
      return;
    }
    const d = { n, c, r: $("apr").value.trim(), x, y };
    if (mode === "w") {
      d.k = parseFloat($("apk").value) || 0;
      d.e = parseInt($("ape").value) || 0;
      d.w = $("apu").value.trim();
      if (split) d.d = split;
    } else {
      d.hikes = $("aph")
        .value.split("\n")
        .map(l => l.trim())
        .filter(Boolean)
        .map(l => {
          const p = l.split(";").map(z => z.trim());
          return { n: p[0], d: ["łatwa", "średnia", "trudna"].includes(p[1]) ? p[1] : "średnia", t: p[2] || "", o: p.slice(3).join("; ") || "", s: "" };
        });
    }
    const id =
      "x-" +
      (mode === "s" ? "s-" : "w-") +
      n
        .toLowerCase()
        .normalize("NFD")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") +
      "-" +
      Math.random().toString(36).slice(2, 6);
    $("apsave").disabled = true;
    st.textContent = "Zapisuję…";
    try {
      const r = await store.sb.from("extra_places").insert({ id, mode, data: d });
      if (r && r.error) throw r.error;
      if (sg && sg.id !== undefined) {
        try {
          await store.sb.from("suggestions").delete().eq("id", sg.id);
        } catch (e) {}
      }
      try {
        localStorage.removeItem("skibeen.extra");
      } catch (e) {}
      applyExtra([{ id, mode, data: d }]);
      buildCountrySelect();
      buildDots();
      renderAll();
      st.textContent = "Dodano ✓ Miejsce jest już widoczne dla wszystkich.";
      $("apsave").style.display = "none";
      $("apback").textContent = "Wróć do zgłoszeń";
    } catch (e) {
      $("apsave").disabled = false;
      st.textContent = "Nie udało się: " + String((e && e.message) || e).slice(0, 90);
    }
  };
}

/* panel admina: błędy z telefonów użytkowników (02b-bledy, tabela app_errors z social347.sql), najnowsze u góry */
async function adminErrors() {
  const el = $("aerr");
  if (!el) return;
  const r = await Promise.resolve(store.sb.from("app_errors").select("sig,ver,msg,stack,env,n,last_at").order("last_at", { ascending: false }).limit(40)).catch(
    error => ({ error })
  );
  if (!$("aerr")) return;
  const L = r.data || [];
  el.innerHTML = `<h3 style="margin-top:16px">Błędy u użytkowników${L.length ? " · " + L.length : ""}</h3>${
    r.error
      ? `<div class="small">Wymaga social347.sql w Supabase.</div>`
      : L.length
        ? L.map(
            x =>
              `<details class="frow" style="display:block"><summary style="overflow-wrap:anywhere">${esc(x.msg)}</summary><div class="small">${esc(x.ver)} · ${x.n}× · ${esc(new Date(x.last_at).toLocaleString("pl-PL"))} · ${esc(x.env)}</div><div class="small" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(x.stack)}</div></details>`
          ).join("") + `<button type="button" class="btn sm" id="aerrx" style="margin-top:8px">Wyczyść listę</button>`
        : `<div class="small">Brak błędów.</div>`
  }`;
  const b = $("aerrx");
  if (b)
    b.onclick = async () => {
      const q = await store.sb
        .from("app_errors")
        .delete()
        .in(
          "sig",
          L.map(x => x.sig)
        );
      if (q.error) return toast("Nie udało się: " + q.error.message.slice(0, 80));
      adminErrors();
    };
}
/* panel admina: liczby kont, aktywność, źródła wejść (RPC admin_stats z social14.sql) */
async function adminStats() {
  const el = $("astat");
  if (!el) return;
  let r;
  try {
    r = await store.sb.rpc("admin_stats");
  } catch (e) {
    r = { error: e };
  }
  if (!$("astat")) return;
  if (r.error || !r.data) {
    el.textContent = "Statystyki wymagają uruchomienia social14.sql w Supabase.";
    return;
  }
  const j = r.data,
    tile = (n, l) => `<div class="ast"><b>${n}</b><span>${l}</span></div>`;
  const days = [];
  for (let k = 13; k >= 0; k--) {
    const d = new Date(Date.now() - k * 864e5),
      key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"),
      x = (j.days || []).find(q => q.d === key);
    days.push({ l: d.getDate(), n: x ? x.n : 0 });
  }
  const mx = Math.max(1, ...days.map(d => d.n));
  el.innerHTML =
    `<div class="astg">${tile(j.users, "kont")}${tile(j.new7, "nowe, 7 dni")}${tile(j.new30, "nowe, 30 dni")}${tile(j.act1, "aktywni dziś")}${tile(j.act7, "aktywni, 7 dni")}${tile(j.act30, "aktywni, 30 dni")}</div>` +
    `<div class="small" style="margin:8px 0 4px">Nowe konta, ostatnie 14 dni</div><div class="asbar">${days.map(d => `<i title="${d.n}" style="height:${Math.max(2, Math.round((d.n / mx) * 100))}%"><b>${d.n || ""}</b></i>`).join("")}</div><div class="asbx">${days.map(d => `<span>${d.l}</span>`).join("")}</div>` +
    `<div class="small" style="margin:10px 0 4px">Skąd przyszli (pierwsze wejście)</div><table>${(j.src || []).map(x => `<tr><td>${esc(x.s === "bezposrednio" ? "bezpośrednio (wpisany adres, aplikacja bez odsyłacza)" : x.s)}</td><td class="r">${x.n}</td></tr>`).join("")}<tr><td class="small">nieznane (konta sprzed zbierania)</td><td class="r">${j.srcnone}</td></tr></table>` +
    `<div class="small" style="margin-top:6px">Publiczne ${j.pub} · prywatne ${j.priv}. „Aktywni” = zapis danych w tym okresie.</div>`;
}
/* miejsca z importu czekające na decyzję (social15.sql): zatwierdzone trafia do ogólnej bazy, odrzucone zostaje tylko u autora */
async function adminImports() {
  const box = $("aimp");
  if (!box) return;
  const r = await store.sb.from("import_places").select("*").eq("rejected", false).order("created_at");
  const L = r.error ? [] : r.data.filter(x => !x.merge_into);
  if (!L.length) return;
  box.innerHTML =
    `<div class="small" style="font-weight:700">Z importu, do zatwierdzenia (${L.length})</div>` +
    L.map(
      x =>
        `<div class="frow" style="flex-wrap:wrap" data-id="${esc(x.id)}"><input class="lin" value="${esc(x.data.n)}" style="flex:1;min-width:0"><a class="small" href="https://www.google.com/maps?q=${+x.data.y},${+x.data.x}" target="_blank" rel="noopener">${esc(x.data.c)} mapa</a><button class="btn sm pri" data-ok="1">✓</button><button class="btn sm bad" data-ok="">✕</button><select class="sel aimm" style="flex-basis:100%">${hiMergeOpts(x.data)}</select></div>`
    ).join("");
  box.querySelectorAll(".aimm").forEach(
    sel =>
      (sel.onchange = async () => {
        const row = sel.parentNode,
          to = sel.value;
        if (!to) return;
        const ok = await dlgBox(`Scalić z: ${sel.options[sel.selectedIndex].text}?`, [
          { t: tr("Anuluj"), v: false },
          { t: "Scal", v: true, pri: true }
        ]);
        if (!ok) return (sel.value = "");
        const res = await store.sb.rpc("merge_import_place", { pid: row.dataset.id, target: to });
        if (res.error) return toast("Nie udało się: " + res.error.message.slice(0, 80));
        row.remove();
        toast("Scalone ✓ Dni przeniosą się u autora przy następnym otwarciu.");
        loadMine(true);
      })
  );
  box.querySelectorAll("button[data-ok]").forEach(
    b =>
      (b.onclick = async () => {
        const row = b.parentNode;
        b.disabled = true;
        const res = await store.sb.rpc("review_import_place", { pid: row.dataset.id, ok: !!b.dataset.ok, pname: row.querySelector("input").value });
        if (res.error) {
          b.disabled = false;
          return toast("Nie udało się: " + res.error.message.slice(0, 80));
        }
        row.remove();
        if (b.dataset.ok) loadExtra(true);
      })
  );
}
