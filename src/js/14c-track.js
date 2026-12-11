/* Okno z trasą szlaku na małej mapie: geometria z API Waymarked Trails (relacja OSM, pole hike.rid), pobierana dopiero po kliknięciu „Pokaż trasę”. */
const TRK_ON = false; /* wyłączone: przycisk „Pokaż trasę” jest ukryty, kod i pola rid w danych zostają; ustaw true, żeby włączyć */
function trkLL(x, y) {
  if (Math.abs(x) <= 180 && Math.abs(y) <= 90) return [x, y];
  const R = 6378137;
  return [((x / R) * 180) / Math.PI, ((2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) * 180) / Math.PI];
}
function trkLines(o, out) {
  if (!o || typeof o !== "object") return out;
  if (Array.isArray(o)) {
    o.forEach(x => trkLines(x, out));
    return out;
  }
  if (o.geometry && Array.isArray(o.geometry.coordinates)) {
    out.push(o.geometry.coordinates.map(c => trkLL(c[0], c[1])));
    return out;
  }
  ["main", "ways", "route"].forEach(k => {
    if (o[k]) trkLines(o[k], out);
  });
  return out;
}
/* rid: numer relacji OSM albo lista wariantów [{l: "Bez kolejki", id: 123}, {l: "Z kolejką", id: 456}] (przełącznik pod mapą). */
async function openTrack(rid, title) {
  const vs = (Array.isArray(rid) ? rid : [{ l: "", id: rid }]).filter(v => v && v.id),
    ov = ovBox();
  if (!vs.length) return;
  const wmt = id => "https://hiking.waymarkedtrails.org/#route?id=" + encodeURIComponent(id);
  ov.innerHTML = `<div class="card" style="max-width:640px"><h3>${esc(title)}</h3>${vs.length > 1 ? `<div class="fchips" id="trkv" style="margin-bottom:8px">${vs.map((v, i) => `<button type="button" class="fc2" data-i="${i}">${esc(v.l || "Wariant " + (i + 1))}</button>`).join("")}</div>` : ""}<div id="trkmap" style="height:min(62vh,520px);border-radius:12px;overflow:hidden;background:var(--bg2)"></div><button type="button" class="btn sm" id="trkst" style="margin-top:6px;display:none"></button><div class="small" id="trkm" style="min-height:16px;margin:6px 0">Wczytuję trasę…</div><div style="display:flex;gap:8px"><a class="btn sm" id="trkw" target="_blank" rel="noopener" href="${wmt(vs[0].id)}" style="flex:1;text-align:center">Waymarked Trails ↗</a><button class="btn" id="lclose" style="flex:1">Zamknij</button></div></div>`;
  $("lclose").onclick = () => {
    try {
      closeAccount();
    } catch (e) {}
    const o = $("acctov");
    if (o) {
      o.style.display = "none";
      o.classList.remove("in", "out");
    }
  };
  const m = $("trkm"),
    cache = {};
  const get = async id => {
    if (cache[id]) return cache[id];
    const ac = new AbortController(),
      tm = setTimeout(() => ac.abort(), 15000);
    try {
      const r = await fetch("https://hiking.waymarkedtrails.org/api/v1/details/relation/" + encodeURIComponent(id), { signal: ac.signal });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      const lines = trkLines(j.route, []).filter(l => l.length > 1);
      if (!lines.length) throw new Error("brak geometrii");
      return (cache[id] = lines);
    } finally {
      clearTimeout(tm);
    }
  };
  const bnd = lines => {
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    lines.forEach(l =>
      l.forEach(c => {
        x0 = Math.min(x0, c[0]);
        x1 = Math.max(x1, c[0]);
        y0 = Math.min(y0, c[1]);
        y1 = Math.max(y1, c[1]);
      })
    );
    return [
      [x0, y0],
      [x1, y1]
    ];
  };
  try {
    await mlLoad();
    let cv = 0,
      lines = await get(vs[0].id);
    if (!$("trkmap")) return;
    let b = bnd(lines);
    const cx = (b[0][0] + b[1][0]) / 2,
      cy = (b[0][1] + b[1][1]) / 2,
      inCH = cx > 5.9 && cx < 10.6 && cy > 45.8 && cy < 47.9;
    /* Podkład: domyślnie standardowy styl ze szczegółami (OpenFreeMap liberty); w Szwajcarii można przełączyć na mapę topograficzną swisstopo. */
    const STY = {
      topo: {
        version: 8,
        sources: {
          t: {
            type: "raster",
            tiles: ["https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg"],
            tileSize: 256,
            maxzoom: 18,
            attribution: "© swisstopo"
          }
        },
        layers: [{ id: "t", type: "raster", source: "t" }]
      },
      osm: "https://tiles.openfreemap.org/styles/liberty"
    };
    let cur = "osm";
    const map = new maplibregl.Map({
      container: "trkmap",
      style: STY[cur],
      bounds: b,
      fitBoundsOptions: { padding: 36 },
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      maxZoom: 17
    });
    map.touchZoomRotate.disableRotation();
    const feat = () => ({ type: "Feature", geometry: { type: "MultiLineString", coordinates: lines } });
    const addTrk = () => {
      if (map.getSource("trk")) return;
      map.addSource("trk", { type: "geojson", data: feat() });
      map.addLayer({
        id: "trk-c",
        type: "line",
        source: "trk",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#ffffff", "line-width": 7, "line-opacity": 0.85 }
      });
      map.addLayer({
        id: "trk-l",
        type: "line",
        source: "trk",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#e8432e", "line-width": 4 }
      });
    };
    map.on("style.load", addTrk);
    const tb = $("trkst"),
      lab = () => {
        tb.textContent = cur === "topo" ? "Mapa: topograficzna → standardowa" : "Mapa: standardowa → topograficzna (swisstopo)";
      };
    if (inCH) {
      tb.style.display = "";
      lab();
      tb.onclick = () => {
        cur = cur === "topo" ? "osm" : "topo";
        map.setStyle(STY[cur]);
        lab();
      };
    }
    const chips = () => document.querySelectorAll("#trkv .fc2").forEach(x => x.classList.toggle("on", +x.dataset.i === cv));
    document.querySelectorAll("#trkv .fc2").forEach(
      x =>
        (x.onclick = async () => {
          const i = +x.dataset.i;
          if (i === cv) return;
          m.textContent = "Wczytuję trasę…";
          try {
            lines = await get(vs[i].id);
            cv = i;
            chips();
            $("trkw").href = wmt(vs[i].id);
            if (map.getSource("trk")) map.getSource("trk").setData(feat());
            map.fitBounds(bnd(lines), { padding: 36, duration: 0 });
            m.textContent = "Trasa: © OpenStreetMap, Waymarked Trails (OSM może różnić się od opisu szlaku).";
          } catch (e) {
            m.textContent = "Nie udało się wczytać wariantu (" + String((e && e.message) || e).slice(0, 60) + ").";
          }
        })
    );
    chips();
    m.textContent = "Trasa: © OpenStreetMap, Waymarked Trails (OSM może różnić się od opisu szlaku).";
  } catch (e) {
    m.textContent = "Nie udało się wczytać trasy (" + String((e && e.message) || e).slice(0, 60) + "). Otwórz ją w Waymarked Trails.";
  }
}

/* Mapka huba: cele szlaków z polem `ll` ([lon, lat]) jako numerowane punkty z nazwami; podkład do wyboru, zoom kółkiem/gładzikiem/przyciskami, klik w punkt lub wiersz listy otwiera opis. */
/* Mapa szlaków huba (lato): punkty celów (pole ll) w kolorach trudności jak na karcie, ✓ = byłem, przerywana obwódka = planuję.
   Filtr trudności, lista pod mapą (klik = pokaż na mapie), okienko z opisem i „Otwórz na karcie” / „Dojazd”. focus = indeks szlaku do pokazania od razu. */
async function openHubMap(r, focus) {
  const ix = [],
    hs = (r.hikes || []).filter((h, k) => (h && !h.del && h.ll && h.ll.length === 2 ? ix.push(k) : 0)),
    ov = ovBox(),
    v = visits[r.id] || {},
    total = (r.hikes || []).filter(h => h && !h.del).length;
  if (!hs.length) return;
  const dk = h => Math.max(0, DIFF.indexOf(h.d)),
    st = i => (v.done && v.done[ix[i]] ? "v" : v.hp && v.hp[ix[i]] ? "p" : ""),
    HM = { f: -1, sel: -1 };
  const inCH = r.x > 5.9 && r.x < 10.6 && r.y > 45.8 && r.y < 47.9,
    SW = l => ({
      version: 8,
      sources: {
        t: {
          type: "raster",
          tiles: ["https://wmts.geo.admin.ch/1.0.0/" + l[0] + "/default/current/3857/{z}/{x}/{y}.jpeg"],
          tileSize: 256,
          maxzoom: 18,
          attribution: "© swisstopo"
        }
      },
      layers: [{ id: "t", type: "raster", source: "t" }]
    }),
    STY = { osm: "https://tiles.openfreemap.org/styles/liberty", topo: SW(["ch.swisstopo.pixelkarte-farbe"]), air: SW(["ch.swisstopo.swissimage"]) },
    OPT = [["osm", "Standardowa"]].concat(
      inCH
        ? [
            ["topo", "Topograficzna"],
            ["air", "Zdjęcia"]
          ]
        : []
    );
  const cnt = [0, 1, 2].map(k => hs.filter(h => dk(h) === k).length);
  const pinHtml = (h, i) => `<i class="hmp d${dk(h)}${st(i) === "v" ? " ok" : st(i) === "p" ? " pl" : ""}">${i + 1}</i>`;
  ov.innerHTML = `<div class="card hmc"><button type="button" class="ovx" id="hmx" aria-label="Zamknij">✕</button><h3>${esc(r.n)}</h3><div class="sub">Mapa szlaków · ${hs.length === total ? total + " " + plur(total, "szlak", "szlaki", "szlaków") : hs.length + " z " + total + " szlaków ma punkt na mapie"}</div>
<div class="hmbar" id="hmf"><button type="button" class="hmf on" data-f="-1" aria-label="Wszystkie"><i class="hmdot d9"></i></button>${[0, 1, 2]
    .filter(k => cnt[k])
    .map(
      k =>
        `<button type="button" class="hmf" data-f="${k}" aria-label="${["Łatwe", "Średnie", "Trudne"][k]}"><i class="hmdot d${k}"></i><b>${cnt[k]}</b></button>`
    )
    .join("")}</div>
<div id="trkmap" style="height:min(62vh,520px);border-radius:12px;overflow:hidden;background:var(--bg2)"></div><button type="button" class="btn sm" id="trkst" style="margin-top:6px;display:none"></button><div class="small" id="trkm" style="min-height:16px;margin:6px 0">Wczytuję trasę…</div><div style="display:flex;gap:8px"><a class="btn sm" id="trkw" target="_blank" rel="noopener" href="${wmt(vs[0].id)}" style="flex:1;text-align:center">Waymarked Trails ↗</a><button class="btn" id="lclose" style="flex:1">Zamknij</button></div></div>`;
  $("lclose").onclick = () => {
    try {
      closeAccount();
    } catch (e) {}
    const o = $("acctov");
    if (o) {
      o.style.display = "none";
      o.classList.remove("in", "out");
    }
  };
  const m = $("trkm"),
    cache = {};
  const get = async id => {
    if (cache[id]) return cache[id];
    const ac = new AbortController(),
      tm = setTimeout(() => ac.abort(), 15000);
    try {
      const r = await fetch("https://hiking.waymarkedtrails.org/api/v1/details/relation/" + encodeURIComponent(id), { signal: ac.signal });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      const lines = trkLines(j.route, []).filter(l => l.length > 1);
      if (!lines.length) throw new Error("brak geometrii");
      return (cache[id] = lines);
    } finally {
      clearTimeout(tm);
    }
  };
  const bnd = lines => {
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    lines.forEach(l =>
      l.forEach(c => {
        x0 = Math.min(x0, c[0]);
        x1 = Math.max(x1, c[0]);
        y0 = Math.min(y0, c[1]);
        y1 = Math.max(y1, c[1]);
      })
    );
    return [
      [x0, y0],
      [x1, y1]
    ];
  };
  try {
    await mlLoad();
    let cv = 0,
      lines = await get(vs[0].id);
    if (!$("trkmap")) return;
    let b = bnd(lines);
    const cx = (b[0][0] + b[1][0]) / 2,
      cy = (b[0][1] + b[1][1]) / 2,
      inCH = cx > 5.9 && cx < 10.6 && cy > 45.8 && cy < 47.9;
    /* Podkład: domyślnie standardowy styl ze szczegółami (OpenFreeMap liberty); w Szwajcarii można przełączyć na mapę topograficzną swisstopo. */
    const STY = {
      topo: {
        version: 8,
        sources: {
          t: {
            type: "raster",
            tiles: ["https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg"],
            tileSize: 256,
            maxzoom: 18,
            attribution: "© swisstopo"
          }
        },
        layers: [{ id: "t", type: "raster", source: "t" }]
      },
      osm: "https://tiles.openfreemap.org/styles/liberty"
    };
    let cur = "osm";
    const map = new maplibregl.Map({
      container: "trkmap",
      style: STY[cur],
      bounds: b,
      fitBoundsOptions: { padding: 36 },
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      maxZoom: 17
    });
    map.touchZoomRotate.disableRotation();
    const feat = () => ({ type: "Feature", geometry: { type: "MultiLineString", coordinates: lines } });
    const addTrk = () => {
      if (map.getSource("trk")) return;
      map.addSource("trk", { type: "geojson", data: feat() });
      map.addLayer({
        id: "trk-c",
        type: "line",
        source: "trk",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#ffffff", "line-width": 7, "line-opacity": 0.85 }
      });
      map.addLayer({
        id: "trk-l",
        type: "line",
        source: "trk",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#e8432e", "line-width": 4 }
      });
    };
    map.on("style.load", addTrk);
    const tb = $("trkst"),
      lab = () => {
        tb.textContent = cur === "topo" ? "Mapa: topograficzna → standardowa" : "Mapa: standardowa → topograficzna (swisstopo)";
      };
    if (inCH) {
      tb.style.display = "";
      lab();
      tb.onclick = () => {
        cur = cur === "topo" ? "osm" : "topo";
        map.setStyle(STY[cur]);
        lab();
      };
    }
    const chips = () => document.querySelectorAll("#trkv .fc2").forEach(x => x.classList.toggle("on", +x.dataset.i === cv));
    document.querySelectorAll("#trkv .fc2").forEach(
      x =>
        (x.onclick = async () => {
          const i = +x.dataset.i;
          if (i === cv) return;
          m.textContent = "Wczytuję trasę…";
          try {
            lines = await get(vs[i].id);
            cv = i;
            chips();
            $("trkw").href = wmt(vs[i].id);
            if (map.getSource("trk")) map.getSource("trk").setData(feat());
            map.fitBounds(bnd(lines), { padding: 36, duration: 0 });
            m.textContent = "Trasa: © OpenStreetMap, Waymarked Trails (OSM może różnić się od opisu szlaku).";
          } catch (e) {
            m.textContent = "Nie udało się wczytać wariantu (" + String((e && e.message) || e).slice(0, 60) + ").";
          }
        })
    );
    chips();
    m.textContent = "Trasa: © OpenStreetMap, Waymarked Trails (OSM może różnić się od opisu szlaku).";
  } catch (e) {
    m.textContent = "Nie udało się wczytać trasy (" + String((e && e.message) || e).slice(0, 60) + "). Otwórz ją w Waymarked Trails.";
  }
}

/* Mapka huba: cele szlaków z polem `ll` ([lon, lat]) jako numerowane punkty z nazwami; podkład do wyboru, zoom kółkiem/gładzikiem/przyciskami, klik w punkt lub wiersz listy otwiera opis. */
/* Mapa szlaków huba (lato): punkty celów (pole ll) w kolorach trudności jak na karcie, ✓ = byłem, przerywana obwódka = planuję.
   Filtr trudności, lista pod mapą (klik = pokaż na mapie), okienko z opisem i „Otwórz na karcie” / „Dojazd”. focus = indeks szlaku do pokazania od razu. */
async function openHubMap(r, focus) {
  const ix = [],
    hs = (r.hikes || []).filter((h, k) => (h && !h.del && h.ll && h.ll.length === 2 ? ix.push(k) : 0)),
    ov = ovBox(),
    v = visits[r.id] || {},
    total = (r.hikes || []).filter(h => h && !h.del).length;
  if (!hs.length) return;
  const dk = h => Math.max(0, DIFF.indexOf(h.d)),
    st = i => (v.done && v.done[ix[i]] ? "v" : v.hp && v.hp[ix[i]] ? "p" : ""),
    HM = { f: -1, sel: -1 };
  const inCH = r.x > 5.9 && r.x < 10.6 && r.y > 45.8 && r.y < 47.9,
    SW = l => ({
      version: 8,
      sources: {
        t: {
          type: "raster",
          tiles: ["https://wmts.geo.admin.ch/1.0.0/" + l[0] + "/default/current/3857/{z}/{x}/{y}.jpeg"],
          tileSize: 256,
          maxzoom: 18,
          attribution: "© swisstopo"
        }
      },
      layers: [{ id: "t", type: "raster", source: "t" }]
    }),
    STY = { osm: "https://tiles.openfreemap.org/styles/liberty", topo: SW(["ch.swisstopo.pixelkarte-farbe"]), air: SW(["ch.swisstopo.swissimage"]) },
    OPT = [["osm", "Standardowa"]].concat(
      inCH
        ? [
            ["topo", "Topograficzna"],
            ["air", "Zdjęcia"]
          ]
        : []
    );
  const cnt = [0, 1, 2].map(k => hs.filter(h => dk(h) === k).length);
  const pinHtml = (h, i) => `<i class="hmp d${dk(h)}${st(i) === "v" ? " ok" : st(i) === "p" ? " pl" : ""}">${i + 1}</i>`;
  ov.innerHTML = `<div class="card hmc"><button type="button" class="ovx" id="hmx" aria-label="Zamknij">✕</button><h3>${esc(r.n)}</h3><div class="sub">Mapa szlaków · ${hs.length === total ? total + " " + plur(total, "szlak", "szlaki", "szlaków") : hs.length + " z " + total + " szlaków ma punkt na mapie"}</div>
<div class="hmbar"><div class="fchips" id="hmf">${[
    `<button type="button" class="fc2 on" data-f="-1">Wszystkie</button>`,
    ...[0, 1, 2]
      .filter(k => cnt[k])
      .map(k => `<button type="button" class="fc2" data-f="${k}"><i class="hmdot d${k}"></i>${["Łatwe", "Średnie", "Trudne"][k]} ${cnt[k]}</button>`)
  ].join(
    ""
  )}</div>${OPT.length > 1 ? `<div class="fchips" id="hmv">${OPT.map(o => `<button type="button" class="fc2${o[0] === "osm" ? " on" : ""}" data-s="${o[0]}">${o[1]}</button>`).join("")}</div>` : ""}</div>
<div id="trkmap" class="hmmap"></div><div class="small hmlg" id="trkm">Wczytuję mapę…</div>
<div id="hml" class="hml">${hs
    .map(
      (h, i) =>
        `<button type="button" class="hmr" data-i="${i}">${pinHtml(h, i)}<span class="hmn"><b>${esc(h.n)}</b><span class="hkm"><span class="d${dk(h)} hdf">${esc(h.d || "")}</span>${h.t ? `<span class="hkti">${IC.clock}${esc(h.t)}</span>` : ""}</span></span>${st(i) === "v" ? `<span class="hms ok">✓ Byłem</span>` : st(i) === "p" ? `<span class="hms pl">Planuję</span>` : ""}</button>`
    )
    .join("")}</div><button class="btn" id="lclose" style="width:100%;margin-top:10px">Zamknij</button></div>`;
  const shut = () => {
    try {
      closeAccount();
    } catch (e) {}
    const o = $("acctov");
    if (o) {
      o.style.display = "none";
      o.classList.remove("in", "out");
    }
  };
  $("lclose").onclick = shut;
  $("hmx").onclick = shut;
  const m = $("trkm");
  try {
    await mlLoad();
    const box = $("trkmap");
    if (!box) return;
    const bb = L => {
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      L.forEach(c => {
        x0 = Math.min(x0, c[0]);
        x1 = Math.max(x1, c[0]);
        y0 = Math.min(y0, c[1]);
        y1 = Math.max(y1, c[1]);
      });
      return x1 - x0 < 0.004 && y1 - y0 < 0.004
        ? [
            [x0 - 0.02, y0 - 0.015],
            [x1 + 0.02, y1 + 0.015]
          ]
        : [
            [x0, y0],
            [x1, y1]
          ];
    };
    const map = new maplibregl.Map({
      container: "trkmap",
      style: STY.osm,
      bounds: bb(hs.map(h => h.ll).concat(r.x != null && r.y != null ? [[r.x, r.y]] : [])),
      fitBoundsOptions: { padding: { top: 40, bottom: 30, left: 30, right: 90 }, maxZoom: 13 },
      attributionControl: { compact: true },
      scrollZoom: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      maxZoom: 17
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    /* Własny zoom kółkiem i gładzikiem (też szczypanie na gładziku = wheel z ctrlKey); okno pod mapą nie przewija się. */
    box.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        e.stopPropagation();
        const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 80 : 1,
          d = -e.deltaY * k * (e.ctrlKey ? 0.01 : 0.004),
          rc = box.getBoundingClientRect();
        map.easeTo({ zoom: Math.max(1, Math.min(17, map.getZoom() + d)), around: map.unproject([e.clientX - rc.left, e.clientY - rc.top]), duration: 0 });
      },
      { passive: false, capture: true }
    );
    if (r.x != null && r.y != null) {
      const c = document.createElement("div");
      c.className = "hmhub";
      c.title = r.n;
      new maplibregl.Marker({ element: c }).setLngLat([r.x, r.y]).addTo(map);
    }
    let pop = null;
    const openOnCard = i => {
      hkOpen.add(r.id + ":" + ix[i]);
      shut();
      renderSheet();
      const hd = document.querySelector('#sheet .hkhead[data-o="' + ix[i] + '"]');
      if (hd) hd.scrollIntoView({ block: "center" });
    };
    const mark = i => {
      HM.sel = i;
      labs.forEach((l, k) => l.el.classList.toggle("on", k === i));
      document.querySelectorAll("#hml .hmr").forEach(b => b.classList.toggle("on", +b.dataset.i === i));
    };
    const show = (i, fly) => {
      const h = hs[i];
      if (pop) pop.remove();
      mark(i);
      const nav = "https://www.google.com/maps/dir/?api=1&destination=" + h.ll[1] + "," + h.ll[0];
      pop = new maplibregl.Popup({ offset: 18, closeOnClick: false, maxWidth: "280px", className: "hmpop" })
        .setLngLat(h.ll)
        .setHTML(
          `<div class="hmpc"><b>${i + 1}. ${esc(h.n)}</b><span class="hkm"><span class="d${dk(h)} hdf">${esc(h.d || "")}</span>${h.t ? `<span class="hkti">${IC.clock}${esc(h.t)}</span>` : ""}${st(i) === "v" ? `<span class="hms ok">✓ Byłem</span>` : st(i) === "p" ? `<span class="hms pl">Planuję</span>` : ""}</span>${h.o ? `<p>${esc(descTr(h.o) || h.o)}</p>` : ""}${h.sk ? `<p class="hmsk">${esc(h.sk)}</p>` : ""}<div class="hmpa"><button type="button" class="btn sm pri hmgo">Szczegóły</button><a class="btn sm" href="${nav}" target="_blank" rel="noopener">Dojazd ↗</a></div></div>`
        )
        .addTo(map);
      pop.on("close", () => {
        if (HM.sel === i) mark(-1);
      });
      const go = pop.getElement().querySelector(".hmgo");
      if (go) go.onclick = () => openOnCard(i);
      if (fly) map.easeTo({ center: h.ll, zoom: Math.max(map.getZoom(), 12), offset: [0, -70], duration: 400 });
      else map.easeTo({ center: h.ll, offset: [0, -70], duration: 350 });
    };
    const labs = hs.map((h, i) => {
      const el = document.createElement("div");
      el.className = "hmk";
      el.innerHTML = pinHtml(h, i) + `<span>${esc(h.n)}</span>`;
      el.onclick = ev => {
        ev.stopPropagation();
        show(i);
      };
      const mk = new maplibregl.Marker({ element: el, anchor: "left", offset: [-13, 0] }).setLngLat(h.ll).addTo(map);
      return { el, sp: el.lastChild, ll: h.ll, mk, k: dk(h) };
    });
    /* Nazwy: pokazuj, dopóki nie nachodzą na siebie ani na inne punkty; po przybliżeniu pojawiają się kolejne. */
    const lay = () => {
      const vis = labs.map(l => HM.f < 0 || l.k === HM.f),
        used = labs.map((l, i) => {
          if (!vis[i]) return null;
          const p = map.project(l.ll);
          return { x: p.x - 13, y: p.y - 13, w: 26, h: 26 };
        }),
        hit = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      labs.forEach((l, i) => {
        l.el.style.display = vis[i] ? "" : "none";
        if (!vis[i]) return;
        l.sp.style.display = "";
        const p = map.project(l.ll),
          rc = { x: p.x + 15, y: p.y - 10, w: l.sp.offsetWidth + 4, h: 20 },
          bad = used.some((u, j) => (j !== i && hit(rc, u)) || (j < i && u && u.lab && hit(rc, u.lab)));
        if (bad && i !== HM.sel) l.sp.style.display = "none";
        else used[i].lab = rc;
      });
    };
    map.on("load", () => {
      lay();
      if (focus != null && ix.indexOf(focus) >= 0) show(ix.indexOf(focus), true);
    });
    map.on("zoomend", lay);
    map.on("moveend", lay);
    document.querySelectorAll("#hml .hmr").forEach(
      b =>
        (b.onclick = () => {
          const i = +b.dataset.i;
          if (HM.sel === i) openOnCard(i);
          else show(i, true);
        })
    );
    document.querySelectorAll("#hmf .hmf").forEach(
      b =>
        (b.onclick = () => {
          HM.f = +b.dataset.f;
          document.querySelectorAll("#hmf .hmf").forEach(x => x.classList.toggle("on", x === b));
          document.querySelectorAll("#hml .hmr").forEach(x => (x.style.display = HM.f < 0 || dk(hs[+x.dataset.i]) === HM.f ? "" : "none"));
          if (pop && HM.sel >= 0 && HM.f >= 0 && dk(hs[HM.sel]) !== HM.f) pop.remove();
          lay();
        })
    );
    m.innerHTML =
      `<span class="hmlk"><i class="hmp d0 ok">✓</i>byłem</span><span class="hmlk"><i class="hmp d0 pl"></i>planuję</span><span class="hmlk"><i class="hmhub"></i>${esc(r.n)}</span>` +
      `<span class="hmat">Punkty przybliżone · © OpenStreetMap, OpenFreeMap${inCH ? ", swisstopo" : ""}</span>`;
  } catch (e) {
    m.textContent = "Nie udało się wczytać mapy (" + String((e && e.message) || e).slice(0, 60) + ").";
  }
}
