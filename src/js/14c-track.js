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
async function openHubMap(r) {
  const ix = [],
    hs = (r.hikes || []).filter((h, k) => (h && !h.del && h.ll && h.ll.length === 2 ? ix.push(k) : 0)),
    ov = ovBox();
  if (!hs.length) return;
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
  ov.innerHTML = `<div class="card" style="max-width:640px"><h3>${esc(h ? h.n : r.n)}</h3>${OPT.length > 1 ? `<div class="fchips" id="hmv" style="margin-bottom:8px">${OPT.map(o => `<button type="button" class="fc2${o[0] === "osm" ? " on" : ""}" data-s="${o[0]}">${o[1]}</button>`).join("")}</div>` : ""}<div id="trkmap" style="height:min(60vh,500px);border-radius:12px;overflow:hidden;background:var(--bg2);touch-action:none;overscroll-behavior:contain"></div><div class="small" id="trkm" style="min-height:16px;margin:6px 0">Wczytuję mapę…</div><div id="hml" style="display:flex;flex-direction:column;gap:4px;margin:0 0 10px">${hs.map((h, i) => `<button type="button" class="btn sm" data-i="${i}" style="text-align:left;display:flex;gap:8px;align-items:center;padding:6px 10px"><b style="flex:none;width:20px;height:20px;border-radius:50%;background:#e8432e;color:#fff;font-size:12px;line-height:20px;text-align:center">${i + 1}</b><span style="flex:1">${esc(h.n)}</span></button>`).join("")}</div><button class="btn" id="lclose" style="width:100%">Zamknij</button></div>`;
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
  const m = $("trkm");
  try {
    await mlLoad();
    const box = $("trkmap");
    if (!box) return;
    const pts = hs.map(h => h.ll).concat(r.x != null && r.y != null ? [[r.x, r.y]] : []);
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    pts.forEach(c => {
      x0 = Math.min(x0, c[0]);
      x1 = Math.max(x1, c[0]);
      y0 = Math.min(y0, c[1]);
      y1 = Math.max(y1, c[1]);
    });
    const map = new maplibregl.Map({
      container: "trkmap",
      style: STY.osm,
      bounds: [
        [x0, y0],
        [x1, y1]
      ],
      fitBoundsOptions: { padding: 60, maxZoom: 13 },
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
      c.style.cssText = "width:12px;height:12px;border-radius:50%;background:#5f6b7a;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.3)";
      c.title = r.n;
      new maplibregl.Marker({ element: c }).setLngLat([r.x, r.y]).addTo(map);
    }
    let pop = null;
    const show = i => {
      const h = hs[i];
      if (pop) pop.remove();
      pop = new maplibregl.Popup({ offset: 18, closeOnClick: false, maxWidth: "270px" })
        .setLngLat(h.ll)
        .setHTML(
          `<div style="color:#1b2430;font-size:13px;line-height:1.4"><a href="#" class="hmgo" style="color:#1b64c8;font-weight:700;text-decoration:underline">${i + 1}. ${esc(h.n)}</a><div style="opacity:.75;margin:2px 0">${esc([h.d, h.t].filter(Boolean).join(" · "))}</div>${h.o ? `<div>${esc(h.o)}</div>` : ""}</div>`
        )
        .addTo(map);
      const go = pop.getElement().querySelector(".hmgo");
      if (go)
        go.onclick = ev => {
          ev.preventDefault();
          hkOpen.add(r.id + ":" + ix[i]);
          try {
            closeAccount();
          } catch (e) {}
          const o = $("acctov");
          if (o) {
            o.style.display = "none";
            o.classList.remove("in", "out");
          }
          renderSheet();
          const hd = document.querySelector('#sheet .hkhead[data-o="' + ix[i] + '"]');
          if (hd) hd.scrollIntoView({ block: "center" });
        };
      map.easeTo({ center: h.ll, duration: 350 });
    };
    const labs = hs.map((h, i) => {
      const el = document.createElement("div");
      el.style.cssText = "display:flex;align-items:center;gap:4px;cursor:pointer";
      el.innerHTML = `<div style="flex:none;width:26px;height:26px;border-radius:50%;background:#e8432e;color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);font:700 13px/22px system-ui,sans-serif;text-align:center">${i + 1}</div><span style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:rgba(255,255,255,.9);color:#1b2430;border-radius:8px;padding:1px 6px;font:600 12px/18px system-ui,sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.25)">${esc(h.n)}</span>`;
      el.onclick = ev => {
        ev.stopPropagation();
        show(i);
      };
      new maplibregl.Marker({ element: el, anchor: "left", offset: [-13, 0] }).setLngLat(h.ll).addTo(map);
      return { sp: el.lastChild, ll: h.ll };
    });
    /* Nazwy: pokazuj, dopóki nie nachodzą na siebie ani na inne punkty; po przybliżeniu pojawiają się kolejne. */
    const lay = () => {
      const used = labs.map(l => {
          const p = map.project(l.ll);
          return { x: p.x - 13, y: p.y - 13, w: 26, h: 26 };
        }),
        hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      labs.forEach((l, i) => {
        l.sp.style.display = "";
        const p = map.project(l.ll),
          rc = { x: p.x + 15, y: p.y - 10, w: l.sp.offsetWidth + 4, h: 20 },
          bad = used.some((u, j) => (j !== i && hit(rc, u)) || (j < i && u.lab && hit(rc, u.lab)));
        if (bad) l.sp.style.display = "none";
        else used[i].lab = rc;
      });
    };
    map.on("load", lay);
    map.on("zoomend", lay);
    map.on("moveend", lay);
    document.querySelectorAll("#hml [data-i]").forEach(b => (b.onclick = () => show(+b.dataset.i)));
    document.querySelectorAll("#hmv .fc2").forEach(
      b =>
        (b.onclick = () => {
          document.querySelectorAll("#hmv .fc2").forEach(x => x.classList.toggle("on", x === b));
          map.setStyle(STY[b.dataset.s]);
        })
    );
    m.textContent =
      "Cele szlaków (położenie przybliżone). Kliknij punkt albo pozycję z listy. Mapa: © OpenStreetMap, OpenFreeMap" + (inCH ? ", swisstopo." : ".");
  } catch (e) {
    m.textContent = "Nie udało się wczytać mapy (" + String((e && e.message) || e).slice(0, 60) + ").";
  }
}

/* „Więcej informacji” huba (lato): wybór — wyszukiwarka oraz popularne aplikacje z trasami i nawigacją (wyszukiwanie po nazwie huba). */
function openHubLinks(r, h) {
  const ov = ovBox(),
    nm = r.n.replace(/\s*\([^)]*\)/g, "").trim() || r.n /* bez dopisków w nawiasach, np. „Zakopane (Tatry)” → „Zakopane” */,
    qs = h ? h.n + " " + nm : nm,
    q = encodeURIComponent(qs),
    L = [
      ["Więcej informacji", "https://www.google.com/search?q=" + encodeURIComponent(qs + (h ? " szlak" : " szlaki piesze"))],
      ["Komoot", "https://www.komoot.com/search?q=" + q],
      ["AllTrails", "https://www.alltrails.com/search?q=" + q],
      ["Outdooractive", "https://www.outdooractive.com/en/search/?q=" + q],
      ["Mapy.cz", "https://mapy.cz/turisticka?q=" + q],
      ["Wikiloc", "https://www.wikiloc.com/wikiloc/find.do?q=" + q]
    ];
  ov.innerHTML = `<div class="card" style="max-width:420px"><h3>${esc(r.n)}</h3><div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">${L.map(l => `<a class="offl" style="margin:0" target="_blank" rel="noopener" href="${l[1]}">${l[0]} <span>↗</span></a>`).join("")}</div><div class="small" style="margin-bottom:10px">Szlaki i nawigacja w aplikacjach: wyszukiwanie po nazwie miejsca.</div><button class="btn" id="lclose" style="width:100%">Zamknij</button></div>`;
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
}
