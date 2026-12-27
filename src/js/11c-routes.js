/* === „Moja trasa” (dla wszystkich, kraje z RT_C, lato): układanie trasy z punktów, link do Mapy.com, zapis, „Przeszedłem” === */
const RT_C = /^(PL|CH|IT|AT|IS|KG|NO|GB|CA|NZ)/;
const rtOn = r => !!(r && MODE === "s" && !RO && r.hikes && RT_C.test(r.c));
const RT_MAX = 17; /* start + meta + 15 punktów pośrednich (limit linku Mapy.com) */
/* starty (parkingi, stacje): nie liczą się do zaliczonych; współrzędne przybliżone */
const RT_STARTS = {
  "h-zakopane": [
    ["Palenica Białczańska (parking)", 20.1034, 49.2554],
    ["Kuźnice", 19.9813, 49.2698],
    ["Kiry (Dolina Kościeliska)", 19.8688, 49.2755],
    ["Siwa Polana (Chochołowska)", 19.8456, 49.2767]
  ],
  "h-zermatt": [["Zermatt (dworzec)", 7.7481, 46.0244]],
  "h-interlaken": [["Interlaken Ost (dworzec)", 7.869, 46.6908]],
  "h-engelberg": [["Engelberg (dworzec)", 8.4054, 46.8196]],
  "h-kandersteg": [["Kandersteg (dworzec)", 7.6747, 46.4955]],
  "h-alpstein": [
    ["Wasserauen (stacja kolejki)", 9.4094, 47.2831],
    ["Schwägalp (parking)", 9.2976, 47.2381]
  ],
  "h-grindelwald": [["Grindelwald (dworzec)", 8.0342, 46.6242]],
  "h-lauterbrunnen": [["Lauterbrunnen (dworzec)", 7.9085, 46.5985]]
};
let RTD = null; /* otwarty kreator: {r, id, name, p: [nazwy; start z „@”]} */
const rtList = id => (ROUTES[id] = ROUTES[id] || []);
/* wszystko, co można dodać do trasy: starty i punkty (bez tras) */
function rtPool(r) {
  const S = (RT_STARTS[r.id] || []).map(([n, x, y]) => ({ k: "@" + n, n, ll: [x, y], start: true }));
  const P = r.hikes
    .map((h, i) => ({ h, i }))
    .filter(x => !x.h.del && !x.h.rt)
    .map(({ h, i }) => ({ k: h.on || h.n, n: h.n, ll: h.ll && h.ll.length === 2 ? h.ll : null, i }));
  return S.concat(P);
}
/* własna pinezka (np. parking): klucz „!lon,lat”, nie jest punktem huba i nie liczy się do zaliczonych */
const rtOwn = k => {
  const ll = k.slice(1).split(",").map(Number);
  return { k, n: "Moja pinezka", ll, start: true, own: true };
};
const rtFind = (r, k) => (k && k[0] === "!" ? rtOwn(k) : rtPool(r).find(x => x.k === k));
const rtName = (r, p) => {
  const N = p.map(k => ((rtFind(r, k) || {}).n || k.replace(/^@/, "")).replace(/\s*\([^)]*\)/g, ""));
  if (N.length > 2 && p[0] === p[p.length - 1]) return [N[0], N[N.length >> 1], N[0]].join(" → "); // powrót do startu
  return N.length > 1 ? N[0] + " → " + N[N.length - 1] : N[0] || "Nowa trasa";
};
/* planer Mapy.com z gotową metą, start wybiera się tam */
const mapyTo = ll => `https://mapy.com/fnc/v1/route?mapset=outdoor&end=${ll[0]},${ll[1]}&routeType=foot_hiking`;
function rtUrl(r, p) {
  const L = p.map(k => (rtFind(r, k) || {}).ll).filter(Boolean);
  if (L.length < 2) return "";
  const c = x => x[0] + "," + x[1],
    mid = L.slice(1, -1);
  return `https://mapy.com/fnc/v1/route?mapset=outdoor&start=${c(L[0])}&end=${c(L[L.length - 1])}${mid.length ? "&waypoints=" + mid.map(c).join(";") : ""}&routeType=foot_hiking`;
}
/* zakładka „Trasy” w karcie huba */
function rtPanel(r) {
  const row = (name, n, attr) =>
    `<button type="button" class="rtrow" ${attr}><span><b>${esc(name)}</b><small>${n} ${plur(n, "punkt", "punkty", "punktów")}</small></span><i>›</i></button>`;
  const mine = ROUTES[r.id] || [],
    sug = r.hikes.map((h, i) => ({ h, i })).filter(x => !x.h.del && isLink(x.h));
  return `<button type="button" class="btn pri rtnew" style="width:100%">＋ Ułóż trasę</button>
${mine.length ? `<div class="small cap rtcap">Moje trasy</div>${mine.map(t => `<div class="rtsw"><button type="button" class="rtdel" data-rd="${esc(t.id)}" aria-label="Usuń">✕</button>${row(t.name, t.p.length, `data-rt="${esc(t.id)}"`)}</div>`).join("")}` : ""}
${sug.length ? `<div class="small cap rtcap">Sugerowane</div>${sug.map(x => row(x.h.n, x.h.rt.length, `data-sug="${x.i}"`)).join("")}<div class="small">Sugerowana trasa otwiera się jako kopia.</div>` : ""}`;
}
function rtBind(r) {
  const n = document.querySelector("#sheet .rtnew");
  /* jedno miejsce do układania: góry w 3D; bez 3D zwykły kreator (zostaje też do edycji zapisanych) */
  const make = p => (window.WebGL2RenderingContext && m3Cfg(r) ? open3d(r, null, undefined, p, true) : rtBuild(r, p));
  if (n) n.onclick = () => make([]);
  document
    .querySelectorAll("#sheet [data-rt]")
    .forEach(
      b =>
        (b.onclick = () =>
          b.style.transform
            ? w.querySelector(".rtdel").style.setProperty("transform", "translateX(72px)") || (b.style.transform = "")
            : rtView(r, b.dataset.rt))
    );
  /* przesunięcie wiersza w lewo odsłania ✕ (usuń trasę) */
  document.querySelectorAll("#sheet .rtsw").forEach(w => {
    const b = w.querySelector(".rtrow"),
      del = w.querySelector(".rtdel"),
      put = (d, anim) => {
        b.style.transition = del.style.transition = anim ? "" : "none";
        b.style.transform = d ? "translateX(" + d + "px)" : "";
        del.style.transform = "translateX(" + (72 + d) + "px)";
      };
    let x0 = null,
      y0 = 0,
      dx = 0,
      moved = false;
    b.addEventListener("pointerdown", e => ((x0 = e.clientX), (y0 = e.clientY), (dx = 0), (moved = false)));
    b.addEventListener("pointermove", e => {
      if (x0 === null) return;
      const mx = e.clientX - x0;
      if (!moved && Math.abs(mx) < 8) return;
      if (!moved && Math.abs(e.clientY - y0) > Math.abs(mx)) return (x0 = null);
      moved = true;
      dx = Math.max(-72, Math.min(0, mx + (b.style.transform ? -72 : 0)));
      put(dx, false);
    });
    const end = () => {
      if (x0 === null) return;
      x0 = null;
      put(moved && dx < -36 ? -72 : 0, true);
      if (moved) b.addEventListener("click", e => e.stopImmediatePropagation(), { capture: true, once: true });
    };
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", end);
    w.querySelector(".rtdel").onclick = () => {
      const id = w.querySelector(".rtdel").dataset.rd;
      ROUTES[r.id] = rtList(r.id).filter(x => x.id !== id);
      scheduleSave();
      renderSheet();
      toast(tr("Trasa usunięta"));
    };
  });
  document.querySelectorAll("#sheet [data-sug]").forEach(
    b =>
      (b.onclick = () => {
        const h = r.hikes[+b.dataset.sug];
        make(h.rt.filter(k => rtFind(r, k)));
      })
  );
}
const rtDone = () => {
  closeAccount();
  if (curId) renderSheet();
};
const rtFrame = (title, sub, body) => {
  const ov = ovBox();
  ov.innerHTML = `<div class="card hmc rtc"><button type="button" class="ovx" id="rtcx" aria-label="Zamknij">✕</button><h3>${esc(title)}</h3><div class="sub">${esc(sub)}</div>${body}</div>`;
  $("rtcx").onclick = rtDone;
};
/* ten sam punkt może być w trasie kilka razy: wszystkie jego numery („1, 5”) */
const rtNos = (p, k, r) => p.flatMap((q, i) => (q === k ? [r ? rtNum(k, i, r) : i + 1] : [])).join(", ");
/* stuknięcie: ostatni punkt trasy się cofa, każdy inny dochodzi na końcu, też drugi raz (powrót); null = limit */
const rtTog = (p, k) =>
  p[p.length - 1] === k ? p.slice(0, -1) : p.length < RT_MAX ? p.concat(k) : (toast(tr("Limit punktów w trasie:") + " " + RT_MAX), null);
/* przytrzymanie: usuwa ostatnie wystąpienie punktu; dwa takie same obok siebie zlewają się w jeden */
const rtDrop = (p, k) => p.filter((_, i) => i !== p.lastIndexOf(k)).filter((q, i, a) => q !== a[i - 1]);
const rtNum = (k, i, r) => ((rtFind(r, k) || {}).start && i === 0 ? "S" : i + 1);
/* nazwy przy pinezkach: każda próbuje po prawej, po lewej, nad i pod; bez miejsca chowa się (wróci po przybliżeniu). Wybrane mają pierwszeństwo */
function rtLabels(map, M, sel) {
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1],
    rank = m => (sel.includes(m.x.k) ? 0 : m.x.start ? 1 : 2),
    P = M.map(m => ({ m, p: map.project(m.x.ll), s: m.el.querySelector("span") })),
    box = ({ p }) => [p.x - 10, p.y - 10, p.x + 10, p.y + 10],
    used = P.filter(q => sel.includes(q.m.x.k)).map(box), // nazwy punktów trasy mają pierwszeństwo przed kropkami pozostałych
    rest = P.filter(q => !sel.includes(q.m.x.k)).map(box);
  P.sort((a, b) => rank(a.m) - rank(b.m)).forEach(({ m, p, s }) => {
    if (!s) return;
    const w = s.offsetWidth,
      h = s.offsetHeight,
      mine = sel.includes(m.x.k),
      spots = [
        [14, -h / 2],
        [-14 - w, -h / 2],
        [-w / 2, -14 - h],
        [-w / 2, 13],
        [11, -h - 6],
        [11, 6],
        [-11 - w, -h - 6],
        [-11 - w, 6]
      ],
      inside = ([dx]) => p.x + dx >= 4 && p.x + dx + w <= map.getContainer().clientWidth - 4, // napis nie wychodzi za ekran
      free = ([dx, dy]) => !used.concat(mine ? [] : rest).some(u => hit([p.x + dx, p.y + dy, p.x + dx + w, p.y + dy + h], u)),
      at = spots.find(x => inside(x) && free(x)); // bez wolnego miejsca nazwa się chowa (jest na liście pod mapą), po przybliżeniu wraca
    s.style.visibility = at ? "" : "hidden";
    if (!at) return;
    const el = s.parentNode;
    s.style.left = el.offsetWidth / 2 + at[0] + "px";
    s.style.top = el.offsetHeight / 2 + at[1] + "px";
    used.push([p.x + at[0], p.y + at[1], p.x + at[0] + w, p.y + at[1] + h]);
  });
}
/* podkład jak na dużej mapie (kolory aplikacji, cieniowanie, bez lodowców), bez nazw szczytów i POI, które dublowałyby punkty */
async function rtStyle() {
  try {
    const st = await mlDetailStyle();
    st.layers = st.layers.filter(l => !/^(mountain_peak|poi)$/.test(l["source-layer"] || ""));
    return st;
  } catch (e) {
    return "https://tiles.openfreemap.org/styles/liberty";
  }
}
/* mapa z pinezkami; wybrane mają numery. Zoom ustawiany tylko raz, przy otwarciu. */
async function rtMap(r, getSel, onPick, edit) {
  const box = $("rtmap"),
    pool = rtPool(r).filter(x => x.ll);
  if (!box) return () => {};
  let draw = () => {};
  try {
    await mlLoad();
    if (!box.isConnected) return draw;
    const first = getSel()
        .map(k => (rtFind(r, k) || {}).ll)
        .filter(Boolean),
      B = new maplibregl.LngLatBounds();
    (first.length > 1 ? first : pool.map(x => x.ll)).forEach(c => B.extend(c));
    if (B.isEmpty()) B.extend([r.x, r.y]);
    const map = new maplibregl.Map({
      container: box,
      style: await rtStyle(),
      bounds: B,
      fitBoundsOptions: {
        padding: box.classList.contains("rtvmap")
          ? { top: 90, bottom: ($("rtsh") ? $("rtsh").offsetHeight + (document.querySelector("#rtsh .rtprof:empty") ? 86 : 0) : 230) + 24, left: 40, right: 56 }
          : 36,
        maxZoom: 13
      },
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false
    });
    box.rtMl = map; // dla profilu wysokości
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), box.classList.contains("rtvmap") ? "top-left" : "bottom-right");
    const mk = (x, drag) => {
      const el = document.createElement("button");
      el.type = "button";
      el.title = x.n;
      el.setAttribute("aria-label", x.n);
      el.onclick = e => {
        e.stopPropagation();
        onPick(x.k);
      };
      const marker = new maplibregl.Marker({ element: el, draggable: drag }).setLngLat(x.ll).addTo(map);
      if (drag) marker.on("dragend", () => edit.move(x.k, marker.getLngLat()));
      return { x, el, marker };
    };
    const M = pool.map(x => mk(x, false));
    if (edit) map.on("click", e => edit.place(e.lngLat));
    draw = () => {
      /* własne pinezki dochodzą i znikają razem z listą trasy */
      for (let i = M.length - 1; i >= 0; i--)
        if (M[i].x.own && !getSel().includes(M[i].x.k)) {
          M[i].marker.remove();
          M.splice(i, 1);
        }
      getSel()
        .filter(k => k[0] === "!" && !M.some(m => m.x.k === k))
        .forEach(k => M.push(mk(rtOwn(k), !!edit)));
      M.forEach(({ x, el }) => {
        const i = getSel().indexOf(x.k);
        /* classList, nie className: MapLibre trzyma pinezkę w miejscu własnymi klasami */
        el.classList.add("rtpin");
        el.classList.toggle("on", i >= 0);
        el.classList.toggle("st", !!x.start);
        /* podgląd trasy: pozostałe punkty to tylko małe kropki, a numery i kolory jak na liście pod mapą */
        const view = box.classList.contains("rtvmap"),
          v = sVisits[r.id];
        el.classList.toggle("dim", view && i < 0);
        el.classList.toggle("ok", view && i >= 0 && !x.start && !!(v && v.done && v.done[x.i]));
        el.innerHTML = `<i>${i < 0 ? "" : rtNos(getSel(), x.k, view && r)}</i>${view && i < 0 ? "" : `<span>${esc(x.n.replace(/\s*\([^)]*\)/g, ""))}</span>`}`;
      });
      rtLabels(map, M, getSel());
    };
    draw();
    map.on("load", () =>
      rtLine(r, getSel())
        .then(l => l && box.isConnected && !edit && rtLineOn(map, l))
        .catch(() => {})
    );
    map.on("move", () => rtLabels(map, M, getSel()));
  } catch (e) {
    box.innerHTML = `<div class="small" style="padding:12px">Nie udało się wczytać mapy. Punkty można dodać z listy.</div>`;
  }
  return () => draw();
}
function rtBuild(r, p, id) {
  RTD = { r, id: id || "", p: p.slice(0, RT_MAX) };
  rtFrame(
    id ? "Edytuj trasę" : "Nowa trasa",
    "Klikaj punkty w kolejności (mapa albo wyszukiwarka)",
    `<div id="rtmap" class="rtmap"></div>
<input type="search" id="rtq" class="rtq" placeholder="Dodaj punkt…" autocomplete="off"><button type="button" class="btn sm" id="rtpin">${IC.pin} Postaw własną pinezkę</button><div id="rtres"></div><div id="rtsel"></div>
<div class="rtbtns"><button type="button" class="btn" id="rtsave">Zapisz</button><a class="btn pri" id="rtgo" target="_blank" rel="noopener">Otwórz w Mapy.com ${IC.ne}</a></div>`
  );
  /* telefon: cały ekran; komputer: mapa obok listy */
  document.querySelector("#acctov .rtc").classList.add("rtfull");
  let redraw = () => {};
  const add = k => {
    if (RTD.p[RTD.p.length - 1] === k) return;
    if (RTD.p.length >= RT_MAX) return toast(tr("Limit punktów w trasie:") + " " + RT_MAX);
    RTD.p.push(k);
    list();
  };
  /* pinezka: po włączeniu następne stuknięcie w mapę dodaje punkt; bez startu trafia na początek */
  let placing = false;
  const ownKey = ll => "!" + ll.lng.toFixed(5) + "," + ll.lat.toFixed(5);
  const pinMode = on => {
    placing = on;
    $("rtpin").classList.toggle("pri", on);
    $("rtpin").innerHTML = on ? "Stuknij w mapę (lub tu, by anulować)" : IC.pin + " Postaw własną pinezkę";
  };
  $("rtpin").onclick = () => pinMode(!placing);
  const edit = {
    place: ll => {
      if (!placing) return;
      pinMode(false);
      if (RTD.p.length >= RT_MAX) return toast(tr("Limit punktów w trasie:") + " " + RT_MAX);
      const first = RTD.p.length && rtFind(r, RTD.p[0]);
      if (first && !first.start) {
        RTD.p.unshift(ownKey(ll));
        list();
      } else add(ownKey(ll));
    },
    move: (k, ll) => {
      const n = ownKey(ll);
      RTD.p = RTD.p.map(x => (x === k ? n : x));
      list();
    }
  };
  const found = () => {
    const q = norm($("rtq").value.trim()),
      L = rtPool(r)
        .filter(x => (q ? norm(x.n).includes(q) : x.start && !RTD.p.length))
        .slice(0, 6);
    $("rtres").innerHTML = L.map(
      x => `<button type="button" class="rtsg" data-k="${esc(x.k)}">＋ ${esc(x.n)}${x.ll ? "" : " <small>bez pinezki</small>"}</button>`
    ).join("");
    $("rtres")
      .querySelectorAll("button")
      .forEach(
        b =>
          (b.onclick = () => {
            $("rtq").value = "";
            add(b.dataset.k);
          })
      );
  };
  const list = () => {
    const P = RTD.p,
      url = rtUrl(r, P),
      noll = P.filter(k => !(rtFind(r, k) || {}).ll).length;
    $("rtsel").innerHTML =
      P.map((k, i) => {
        const x = rtFind(r, k);
        return `<div class="rtit"><b class="rtn">${rtNum(k, i, r)}</b><span><b>${esc(x.n)}</b><small>${x.own ? "przeciągnij na mapie, żeby poprawić" : x.start ? "start · nie liczy się do zaliczonych" : x.ll ? "punkt" : "punkt bez pinezki"}</small></span><button type="button" data-up="${i}" aria-label="Przesuń wyżej"${i ? "" : " disabled"}>↑</button><button type="button" data-del="${i}" aria-label="Usuń">✕</button></div>`;
      }).join("") +
      `<div class="rtfoot"><span class="small">${P.length} / ${RT_MAX}${noll ? " · " + tr("bez pinezki, Mapy.com pominie:") + " " + noll : ""}</span>${P.length > 1 && P[0] !== P[P.length - 1] ? `<button type="button" id="rtloop">Wróć do startu</button>` : ""}</div>`;
    $("rtsel")
      .querySelectorAll("[data-up]")
      .forEach(
        b =>
          (b.onclick = () => {
            const i = +b.dataset.up;
            [P[i - 1], P[i]] = [P[i], P[i - 1]];
            list();
          })
      );
    $("rtsel")
      .querySelectorAll("[data-del]")
      .forEach(
        b =>
          (b.onclick = () => {
            P.splice(+b.dataset.del, 1);
            list();
          })
      );
    if ($("rtloop")) $("rtloop").onclick = () => add(P[0]);
    const go = $("rtgo");
    if (url) go.href = url;
    else go.removeAttribute("href");
    go.classList.toggle("off", !url);
    $("rtsave").disabled = P.length < 2;
    found();
    redraw();
  };
  $("rtq").oninput = found;
  $("rtsave").onclick = () => {
    const L = rtList(r.id),
      old = L.find(t => t.id === RTD.id),
      t = old || { id: "t" + Date.now().toString(36) };
    if (!old) L.push(t);
    t.p = RTD.p.slice();
    if (!t.own) t.name = rtName(r, t.p);
    scheduleSave();
    renderSheet();
    rtView(r, t.id);
  };
  list();
  rtMap(r, () => RTD.p, add, edit).then(f => {
    redraw = f;
    redraw();
  });
}
/* zmiana nazwy: stuknięcie otwiera systemowe okno (na iPhonie pole w nakładce nie przyjmowało tekstu) */
function rtRen(t, done) {
  const nm = $("rtren");
  nm.readOnly = true;
  nm.onclick = () => {
    const n = (prompt(tr("Nazwa trasy"), t.name) || "").trim().slice(0, 60);
    if (!n || n === t.name) return;
    t.name = nm.value = n;
    done();
  };
}
/* o.map: otwarte z mapy (✕ wraca na mapę, nie do karty miejsca); o.draft: {p, name, ok(id)}: trasa jeszcze niezapisana (z mapy albo z czatu, wtedy tryb może być zimowy, stąd `sVisits`) */
function rtView(r, id, o) {
  o = o || {};
  const t = o.draft ? { id: "", p: o.draft.p.slice(), name: o.draft.name || rtName(r, o.draft.p) } : rtList(r.id).find(x => x.id === id);
  if (!t) return;
  const url = rtUrl(r, t.p);
  const ov = ovBox(),
    pl = t.p.map(k => ({ k, x: rtFind(r, k) })).filter(q => q.x),
    v = sVisits[r.id],
    save = o.draft && RT_C.test(r.c), // poza tymi krajami karta miejsca nie ma „Tras”
    was = x => v && v.done && v.done[x.i],
    nDone = pl.filter(q => !q.x.start && was(q.x)).length,
    npt = rtDoneable(r, t.p),
    chip = (q, i) =>
      `<div class="rtvc"><b class="rtn${q.x.start ? " st" : was(q.x) ? " ok" : ""}">${rtNum(q.k, i, r)}</b><span>${esc(q.x.n.replace(/\s*\([^)]*\)/g, ""))}</span></div>`;
  ov.innerHTML = `<div class="card hmc rtv"><div id="rtmap" class="rtmap rtvmap"></div>
<div class="rtvtop"><label class="rtvname"><input id="rtren" maxlength="60" value="${esc(t.name)}" aria-label="${tr("Nazwa trasy")}" enterkeyhint="done"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></label><button type="button" class="ovx" id="rtcx" aria-label="Zamknij">✕</button></div>
<div class="rtvsh" id="rtsh"><button type="button" class="rtvh" id="rtvh" aria-label="${tr("Rozwiń listę")}"><i></i></button>
<div class="rtvinfo">${esc(r.n)} · ${pl.length} ${plur(pl.length, "punkt", "punkty", "punktów")}${nDone ? " · " + nDone + " " + tr("byłem") : ""}</div>
<div class="rtvl">${pl.map(chip).join("")}</div>
${rtActs(npt, r, t, o.draft)}
<div class="rtvbtns rtvb2">${o.draft ? (save ? `<button type="button" class="btn" id="rtsave2">${tr("Zapisz trasę")}</button>` : "") : ""}${url ? `<a class="btn" target="_blank" rel="noopener" href="${url}">Mapy.com ${IC.ne}</a>` : ""}${window.WebGL2RenderingContext ? `<button type="button" class="btn" id="rt3d" aria-label="${tr("Zobacz trasę w 3D")}">3D</button>` : ""}${o.draft ? "" : `${url && navigator.share ? `<button type="button" class="btn" id="rtsend">${tr("Wyślij")}</button>` : ""}<button type="button" class="btn rtvmore" id="rtmore" aria-label="Więcej">⋯</button>`}</div>
<div class="rtlinks rtvlinks" hidden><button type="button" id="rted">Edytuj</button><button type="button" id="rtrm">Usuń</button></div></div></div>`;
  $("rtcx").onclick = o.back || (o.map ? closeAccount : rtDone); // o.back: trasa układana w oknie 3D wraca do niego
  const keep = o.map || o.back ? { map: o.map, back: o.back } : null;
  if ($("rt3d")) $("rt3d").onclick = () => route3d(r, t, () => rtView(r, id, o));
  const sh = $("rtsh"),
    flip = () => sh.classList.toggle("open");
  $("rtvh").onclick = flip;
  let y0 = null;
  sh.addEventListener("pointerdown", e => (y0 = e.target.closest("button,a") && !e.target.closest(".rtvh") ? null : e.clientY));
  sh.addEventListener("pointerup", e => {
    if (y0 === null) return;
    const d = e.clientY - y0;
    y0 = null;
    if (d < -30) sh.classList.add("open");
    else if (d > 30) sh.classList.remove("open");
  });
  if ($("rtmore"))
    $("rtmore").onclick = () => {
      const L = sh.querySelector(".rtvlinks");
      L.hidden = !L.hidden;
    };
  rtMap(
    r,
    () => t.p,
    () => {}
  );
  const go = $("rtwas"),
    pb = $("rtplan"),
    sv = save ? () => rtSave(r, t, o) : null;
  if (go) go.onclick = () => rtWent(r, t, npt, { draft: o.draft, map: o.map, save: sv, ret: o.back && (() => rtView(r, t.id, t.id ? keep : o)) });
  if (pb)
    pb.onclick = () => {
      if (sv) sv();
      rtPlan(r, npt);
      rtView(r, t.id, t.id ? keep : o);
    };
  if (o.draft) {
    const nm0 = $("rtren");
    rtRen(t, () => {});
    if (save)
      $("rtsave2").onclick = () => {
        sv();
        toast(tr("Trasa zapisana ✓"));
        rtView(r, t.id, keep);
      };
    return;
  }
  if ($("rtsend")) $("rtsend").onclick = () => navigator.share({ title: t.name, url }).catch(() => {});
  $("rted").onclick = () => rtBuild(r, t.p, t.id);
  rtRen(t, () => {
    t.own = 1;
    scheduleSave();
    if (curId) renderSheet();
  });
  $("rtrm").onclick = async () => {
    if (!(await appConfirm(tr("Usunąć trasę?") + " „" + t.name + "”. " + tr("Zaliczone punkty zostaną."), { ok: "Usuń trasę", bad: true }))) return;
    ROUTES[r.id] = rtList(r.id).filter(x => x !== t);
    scheduleSave();
    rtDone();
  };
}
/* punkty trasy do odhaczenia (bez startów i własnych pinezek) */
const rtDoneable = (r, p) => [...new Set(p)].map(k => rtFind(r, k)).filter(x => x && !x.start);
const rtCnt = n => n + " " + tr(plur(n, "punkt", "punkty", "punktów"));
/* „Byłem” i „Planuję” dla całej trasy: przy układaniu, w podglądzie i w zapisanej; trasa z samych startów nie ma czego odhaczyć */
function rtActs(P, r, t, draft) {
  const est = rtEst(r, t.p);
  if (!P.length) return est;
  const v = sVisits[r.id] || {},
    all = k => P.every(x => v[k] && v[k][x.i]),
    done = all("done"),
    plan = !done && P.every(x => (v.done && v.done[x.i]) || (v.hp && v.hp[x.i]));
  return `${est}<div class="rtvbtns stb"><button type="button" class="btn${done ? " on" : draft ? " go" : ""}" data-s="v" id="rtwas" aria-pressed="${done}">${CHK}${draft ? tr("Byłem, odhacz") + " " + rtCnt(P.length) : tr("Byłem")}</button><button type="button" class="btn${plan ? " on" : ""}" data-s="p" id="rtplan" aria-pressed="${plan}">${IC.plan}${tr("Planuję")}</button></div>`;
}
function rtSave(r, t, o) {
  t.id = "t" + Date.now().toString(36);
  if (t.name !== rtName(r, t.p)) t.own = 1;
  rtList(r.id).push(t);
  scheduleSave();
  if (o.draft && o.draft.ok) o.draft.ok(t.id);
  if (o.map) trEnd();
}
/* „Planuję”: niezaliczone punkty do planów, drugie stuknięcie je zdejmuje */
function rtPlan(r, P) {
  if (!sVisits[r.id]) sVisits[r.id] = newEntry("p");
  const v = sVisits[r.id],
    L = P.filter(x => !(v.done && v.done[x.i]));
  v.hp = v.hp || {};
  const off = L.length && L.every(x => v.hp[x.i]);
  L.forEach(x => (off ? delete v.hp[x.i] : (v.hp[x.i] = 1)));
  scheduleSave();
  renderAll();
  if (curId) renderSheet();
  toast(off ? "Usunięto z planów" : "Dodano do planów ✓");
}
/* jedno okno po trasie: kiedy i dokąd (wszystko zaznaczone); z niezapisanej trasy najpierw ją zapisuje */
function rtWent(r, t, P, o) {
  o = o || {};
  const now = new Date(),
    v0 = sVisits[r.id],
    iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"),
    y = now.getFullYear();
  let when = "0";
  rtFrame(
    tr("Dokąd doszedłeś?"),
    t.name,
    `<div class="rtwh" role="group">${[
      ["0", "Dziś"],
      ["1", "Wczoraj"],
      ["x", "Inny dzień"]
    ]
      .map(([k, l]) => `<button type="button" data-w="${k}" aria-pressed="${k === "0"}">${tr(l)}</button>`)
      .join(
        ""
      )}</div><div class="rtdate" hidden><label>Rok<select class="sel" id="rty">${Array.from({ length: 30 }, (_, i) => `<option>${y - i}</option>`).join("")}</select></label><label>Miesiąc (opcjonalnie)<select class="sel" id="rtm">${monthOpts("")}</select></label></div>
<div class="rtchl">${P.map(x => `<label class="rtchk"><input type="checkbox" checked data-i="${x.i}"><b>${esc(x.n)}</b><small>${tr(v0 && v0.done && v0.done[x.i] ? "już zaliczone" : "nowy punkt")}</small></label>`).join("")}</div>
<button type="button" class="btn pri" id="rtok" style="width:100%"></button>`
  );
  const box = document.querySelector("#acctov .rtc"),
    ok = $("rtok"),
    on = () => [...box.querySelectorAll(".rtchk input:checked")].map(c => +c.dataset.i),
    lab = () => {
      const n = on().length;
      ok.disabled = !n;
      ok.textContent = tr("Odhacz") + " " + rtCnt(n);
    },
    back = () =>
      o.ret
        ? o.ret()
        : o.draft && !t.id
          ? o.map
            ? closeAccount()
            : rtView(r, "", { draft: Object.assign({}, o.draft, { p: t.p, name: t.name }) })
          : rtView(r, t.id, o.map ? { map: true } : null);
  lab();
  box.classList.add("rtwn");
  box.onchange = lab;
  box.querySelectorAll(".rtwh button").forEach(
    b =>
      (b.onclick = () => {
        when = b.dataset.w;
        box.querySelectorAll(".rtwh button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        box.querySelector(".rtdate").hidden = when !== "x";
      })
  );
  $("rtcx").onclick = back;
  ok.onclick = () => {
    const I = on();
    if (!I.length) return;
    if (o.save && !t.id) o.save();
    if (!sVisits[r.id]) sVisits[r.id] = newEntry("v");
    const v = sVisits[r.id],
      date = when === "x" ? $("rty").value + ($("rtm").value ? "-" + $("rtm").value : "") : iso(new Date(now.getTime() - 864e5 * +when));
    v.s = "v";
    v.done = v.done || {};
    v.hd = v.hd || {};
    I.forEach(i => {
      v.done[i] = 1;
      if (v.hp) delete v.hp[i];
      v.hd[i] = [...new Set([...hikeDates(v.hd[i]), date])].join(",");
    });
    scheduleSave();
    renderAll();
    if (curId) renderSheet();
    back();
    toast("Zaliczone ✓ · " + I.length + " " + plur(I.length, "punkt", "punkty", "punktów"));
  };
}
/* czat: propozycja z jednego huba → przycisk „Otwórz w kreatorze” */
function rtFromPlan(P) {
  if (!P || P.mode !== "s") return null;
  const hubs = [...new Set(P.items.map(i => i.p))],
    r = hubs.length === 1 ? SUMMER.R.find(x => x.id === hubs[0]) : null;
  if (!r || RO || !RT_C.test(r.c)) return null;
  const p = [];
  P.items
    .slice()
    .sort((a, b) => a.day - b.day)
    .forEach(i => {
      const h = r.hikes.find(k => hkIs(k, i.n));
      (h && h.rt ? h.rt : h ? [h.on || h.n] : []).forEach(k => {
        if (rtFind(r, k) && p[p.length - 1] !== k) p.push(k);
      });
    });
  return p.length > 1 ? { r, p } : null;
}
