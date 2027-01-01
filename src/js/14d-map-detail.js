/* ---------- duża mapa po mocnym przybliżeniu: szczegółowy podkład (jak na mapce huba) i małe punkty szlaków ---------- */
/* Próg przełączenia zależy od miejsca: hub z punktami daleko od siebie (np. Interlaken) przełącza się z dalszego widoku. */
const HK_DEF = 9,
  HK_HYS = 0.5,
  HK_SPREAD = new Map();
function hkZoom() {
  const c = ML.getContainer(),
    w = c.clientWidth || 390,
    mid = [w / 2, (c.clientHeight || 600) / 2];
  const ctr = ML.getCenter(),
    far = (w * 1.8 * 360) / (512 * 2 ** ML.getZoom()); /* stopnie: huby na pewno za daleko odpadają bez rzutowania na ekran */
  let best = null;
  dots.forEach(d => {
    if (!d._show || !d.r.hikes || Math.abs(d.r.x - ctr.lng) > far || Math.abs(d.r.y - ctr.lat) > far) return;
    const p = ML.project([d.r.x, d.r.y]),
      dist = Math.hypot(p.x - mid[0], p.y - mid[1]);
    if (dist < w * 0.8 && (!best || dist < best.dist) && hkList(d.r).length > 1) best = { r: d.r, dist };
  });
  if (!best) return HK_DEF;
  const r = best.r;
  let km = HK_SPREAD.get(r.id);
  if (km == null) {
    trasyLoad();
    const k = Math.cos((r.y * Math.PI) / 180),
      all = hkList(r)
        .map(([h]) => Math.hypot((h.ll[0] - r.x) * k, h.ll[1] - r.y) * 111)
        .sort((a, b) => a - b);
    HK_SPREAD.set(r.id, (km = all[Math.floor((all.length - 1) * 0.8)] || 5));
  }
  /* zoom, przy którym 80% punktów huba mieści się na szerokość ekranu, z zapasem */
  const z = Math.log2((40075 * Math.cos((r.y * Math.PI) / 180) * w) / (512 * 2 * Math.max(km, 1))) - 1.3;
  /* gęstość: im dalej do najbliższego innego huba z szlakami (duże kraje: Kanada, USA, Norwegia, Nowa Zelandia, Kirgistan), tym wcześniej kropki rozchodzą się w szlaki; w gęstych Alpach dolny próg zostaje 8 */
  let nn = 1e9;
  const kx = Math.cos((r.y * Math.PI) / 180);
  dots.forEach(d => {
    if (d.r === r || !d.r.hikes || !d.r.hikes.length) return;
    nn = Math.min(nn, Math.hypot((d.r.x - r.x) * kx, d.r.y - r.y) * 111);
  });
  const floor = nn >= 250 ? 6.5 : nn >= 120 ? 7.2 : nn >= 60 ? 7.7 : 8;
  return Math.min(9.4, Math.max(floor, z));
}
/* Od progu szczegółowy podkład w kolorach sezonu; latem do tego pinezki szlaków, zimą na wierzchu własne trasy (14e-pistes.js) */
/* włączony widok nie wyłącza się od samego przesunięcia nad hub z wyższym progiem: liczy się niższy z progów (z włączenia i bieżący) */
const mlDetWant = () => {
  if (mlDet.go && mlDet.go.det) return true; /* mapa właśnie leci z bliska (14x-dolot) */
  const z = ML.getZoom();
  if (z < (mlDet.on ? 6.5 - HK_HYS : 6.5)) return false; /* najniższy możliwy próg: bez liczenia hubów */
  return z >= (mlDet.on ? Math.min(mlDet.z || HK_DEF, hkZoom()) - HK_HYS : hkZoom());
};
function mlDet() {
  if (ML && ML.getZoom() > 7) {
    hkStyleLoad().catch(() => {});
    if (MODE === "s") trasyLoad();
  }
  if (!ML || m3mHold() || mlDetWant() === !!mlDet.on) return;
  if (mlDet.on && (m3m.on || m3m.out)) return; /* najpierw 3D wraca na płasko (m3mOff woła potem mlDet) */
  if (mlDet.busy) return;
  if (!mlDet.on || MODE === "w") return mlTheme();
  /* oddalanie: punkty najpierw zbiegają się do huba, dopiero potem zmienia się styl */
  mlDet.busy = true;
  hkFly(-1, () => {
    mlDet.busy = false;
    mlTheme();
    /* ktoś zdążył znów przybliżyć: przywróć kropki */
    if (mlDet.on) {
      hkFlyEnd();
      hkShow(1);
    }
  });
}
/* ---------- płynne przejście hub ↔ punkty ---------- */
const hkStill = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
/* zdjęcie starej mapy przykrywa podmianę stylu i znika, gdy nowa jest gotowa (bez błysku); ruch palcem zdejmuje je od razu */
function mlVeil(swap) {
  if (mlVeil.drop) mlVeil.drop(0);
  let done = false;
  const go = (img, at) => {
    if (done) return;
    done = true;
    clearTimeout(late);
    let gone = false,
      timer = 0;
    const drop = ms => {
      if (gone) return;
      gone = true;
      mlVeil.drop = null;
      clearInterval(timer);
      ML.off("move", follow);
      if (img) {
        img.style.transition = `opacity ${ms}ms ease`;
        img.style.opacity = "0";
        setTimeout(() => img.remove(), ms);
      }
      hkReveal();
    };
    /* ktoś dalej przybliża: zdjęcie jedzie za mapą, zamiast zniknąć i odsłonić pustą (biały błysk) */
    const follow = () => {
      if (!img || !at || ML.getPitch() > 1 || Math.abs(ML.getBearing()) > 1) return drop(120);
      const a = ML.project(at.a),
        k = (ML.project(at.b).x - a.x) / at.w;
      if (!(k > 0.25 && k < 4)) return drop(200);
      img.style.transform = `translate(${a.x}px,${a.y}px) scale(${k})`;
    };
    if (img) ML.getCanvas().after(img);
    mlVeil.drop = drop;
    swap();
    const t0 = Date.now();
    ML.on("move", follow);
    timer = setInterval(() => {
      const age = Date.now() - t0,
        ready = age > 200 && ML.getLayer("pm-p") && ML.areTilesLoaded();
      if (ready || age > 3500) drop(380);
    }, 90);
  };
  /* obraz płótna da się skopiować tylko w trakcie rysowania; kopia zostaje na karcie graficznej (bez kodowania JPEG), podmiana stylu już po klatce */
  const late = setTimeout(() => go(null), 600);
  ML.once("render", () => {
    let img = null,
      at = null;
    try {
      const src = ML.getCanvas();
      img = document.createElement("canvas");
      img.width = src.width;
      img.height = src.height;
      img.getContext("2d").drawImage(src, 0, 0);
      img.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transform-origin:0 0";
      const c = ML.getContainer(),
        w = c.clientWidth;
      at = { w, a: ML.unproject([0, 0]), b: ML.unproject([w, 0]) };
    } catch (e) {
      img = null;
    }
    setTimeout(go, 0, img, at);
  });
  ML.triggerRepaint();
}
/* które warstwy należą do podkładu (reszta to nasze nakładki) i dla jakiego motywu i języka */
function mlBase(st) {
  mlTheme._base = st.layers.map(l => l.id);
  mlTheme._sig2 = mlSig().replace("P", "");
}
/* przejście z daleka ↔ z bliska bez przeładowania mapy: nowe warstwy podkładu dochodzą (z bliska nad starymi, z daleka pod nimi),
   stare znikają dopiero, gdy nowe są narysowane. Kafelki zostają, więc nie ma pustej mapy ani zdjęcia na wierzchu. */
function mlSoft(st) {
  if (mlSoft.end) mlSoft.end();
  const near = !!mlDet.on,
    base = new Set(mlTheme._base),
    order = ML.getLayersOrder(),
    before = near ? order.find(id => !base.has(id)) : order.find(id => base.has(id) && ML.getLayer(id).type !== "background"),
    bg = order.find(id => ML.getLayer(id).type === "background");
  if (st.sprite && !ML._spr) {
    ML.setSprite(st.sprite);
    ML._spr = 1;
  }
  Object.entries(st.sources).forEach(([id, src]) => ML.getSource(id) || ML.addSource(id, src));
  const added = [];
  st.layers.forEach(l => {
    if (l.type === "background") return;
    if (ML.getLayer(l.id)) ML.removeLayer(l.id); /* cieniowanie i kraje: ta sama nazwa, dane już są */
    ML.addLayer(l, before && ML.getLayer(before) ? before : undefined);
    added.push(l.id);
  });
  const keep = new Set(added),
    old = [...base].filter(id => !keep.has(id) && id !== bg),
    t0 = Date.now();
  mlTheme._base = [bg, ...added].filter(Boolean);
  if (near) hkLayers();
  else {
    ["hk-p", "hk-s", "hk-l", "hk-c"].forEach(id => ML.getLayer(id) && ML.removeLayer(id));
    ["hk", "hk-tr"].forEach(id => ML.getSource(id) && ML.removeSource(id));
  }
  /* zimą nazwy miejscowości zostają nad trasami (jak w psLayers) */
  if (near && ML.getLayer("ps-r")) {
    const top = ["pm-l", "pu-l", "pm-p", "pu-p"].find(id => ML.getLayer(id));
    ["label_village", "label_town", "label_city", "label_city_capital"].forEach(id => ML.getLayer(id) && ML.moveLayer(id, top));
  }
  mlData();
  mlCountries();
  mlRaise();
  /* z daleka: kropki, które zbiegły się do huba, schodzą, gdy stoją już zwykłe (bez podmiany stylu nikt inny ich nie zdejmie) */
  if (!near && ML.getSource("hka")) {
    clearTimeout(hkFly.off);
    hkFly.off = setTimeout(hkFlyEnd, 160);
  }
  const end = () => {
    clearInterval(timer);
    mlSoft.end = null;
    if (!ML) return;
    old.forEach(id => ML.getLayer(id) && ML.removeLayer(id));
    /* z daleka miejsce na kropki w kolizjach leży pod nazwami wód, przed miastami (jak w mlLayers) */
    if (!near && ML.getLayer("wname")) ["pu-b", "pm-b"].forEach(id => ML.getLayer(id) && ML.moveLayer(id, "wname"));
    const c = st.layers.find(l => l.type === "background");
    if (c && bg && ML.getLayer(bg)) ML.setPaintProperty(bg, "background-color", c.paint["background-color"]);
    liteApply();
    tnLoad(0);
    if (!mlDet.go) hkReveal();
    mlDet.sw = false;
    m3Chip(); // 3D dopiero na gotowej mapie z bliska
  };
  const timer = setInterval(() => {
    const age = Date.now() - t0;
    if ((age > 250 && ML && ML.areTilesLoaded()) || age > 3000) end(); /* dłużej nie: na to czeka 3D */
  }, 90);
  mlSoft.end = end;
}
const hkShow = v => {
  if (!ML.getLayer("hk-p")) return;
  ML.setPaintProperty("hk-p", "icon-opacity", v);
  ML.setPaintProperty("hk-p", "text-opacity", v);
};
function hkReveal() {
  if (!mlDet.fly) return;
  mlDet.fly = false;
  hkFly(1);
}
function hkFlyEnd() {
  cancelAnimationFrame(hkFly.raf);
  hkFly.on = false;
  clearTimeout(hkFly.off);
  ["hk-ah", "hk-a"].forEach(l => ML.getLayer(l) && ML.removeLayer(l));
  if (ML.getSource("hka")) ML.removeSource("hka");
}
/* dir 1: punkty wylatują z huba na swoje miejsca, -1: wracają; kropka huba w tym czasie gaśnie / pojawia się */
function hkFly(dir, done) {
  const end = () => {
    hkFly.on = false;
    hkShow(1);
    if (done) done();
  };
  try {
    hkFlyEnd();
    if (hkStill() || MODE !== "s") return end();
    const b = ML.getBounds(),
      col = { v: "#38e0a0", p: "#ffc65c", "": "#7aa8ff", ...FRC },
      hubs = [],
      pts = [];
    dots.forEach(d => {
      if (!hkDot(d)) return;
      const list = hkList(d.r).filter(([, k]) => hkCat(d.r.id, k) !== null);
      if (!list.some(([h]) => b.contains(h.ll))) return;
      const from = [d.r.x, d.r.y];
      hubs.push({ from, col: d._col || col[""] });
      list.forEach(([h, k]) => pts.push({ from, to: h.ll, col: col[hkCat(d.r.id, k)] }));
    });
    /* dużo punktów = ciężka animacja (każda klatka przebudowuje źródło): wtedy bez lotu, od razu na miejscu */
    if (!pts.length || pts.length > 300) return end();
    const dur = dir > 0 ? 650 : 380,
      stag = dir > 0 ? 0.3 : 0,
      frame = t => {
        const F = hubs.map(h => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: h.from },
          properties: { col: h.col, hub: 1 }
        }));
        pts.forEach((p, i) => {
          const u = Math.min(1, Math.max(0, (t - (stag * i) / pts.length) / (1 - stag))),
            e = 1 - Math.pow(1 - u, 3),
            m = dir > 0 ? e : 1 - e;
          F.push({
            type: "Feature",
            geometry: { type: "Point", coordinates: [p.from[0] + (p.to[0] - p.from[0]) * m, p.from[1] + (p.to[1] - p.from[1]) * m] },
            properties: { col: p.col, hub: 0 }
          });
        });
        return { type: "FeatureCollection", features: F };
      };
    ML.addSource("hka", { type: "geojson", data: frame(0) });
    /* lecące punkty mają od razu rozmiar docelowej kropki */
    const dot = (id, hub) =>
      ML.addLayer({
        id,
        type: "circle",
        source: "hka",
        filter: ["==", ["get", "hub"], hub],
        paint: {
          "circle-color": ["get", "col"],
          "circle-radius": hub ? 7 : hkZ(k => 7 * k),
          "circle-stroke-color": "#fff",
          "circle-stroke-width": hub ? 1.75 : hkZ(k => 1.75 * k)
        }
      });
    dot("hk-ah", 1);
    dot("hk-a", 0);
    hkShow(0);
    hkFly.on = true;
    const t0 = performance.now();
    const step = now => {
      try {
        const t = Math.min(1, (now - t0) / dur),
          hubOp = Math.min(1, dir > 0 ? Math.max(0, 1 - t * 2) : Math.max(0, t * 2 - 1));
        ML.getSource("hka").setData(frame(t));
        ML.setPaintProperty("hk-ah", "circle-opacity", hubOp);
        ML.setPaintProperty("hk-ah", "circle-stroke-opacity", hubOp);
        if (t < 1) hkFly.raf = requestAnimationFrame(step);
        else {
          if (dir > 0) {
            hkShow(1);
            /* kropki bez miejsca na nazwę nie znikają nagle, tylko gasną razem z animacją */
            ["circle-opacity", "circle-stroke-opacity"].forEach(n => ML.setPaintProperty("hk-a", n, 0));
            hkFly.off = setTimeout(hkFlyEnd, 320);
          } else {
            /* koniec lotu: 3D (m3mReady) już nie czeka, a zbiegnięte kropki nie leżą na kropce huba */
            hkFly.on = false;
            ["circle-opacity", "circle-stroke-opacity"].forEach(n => ML.setPaintProperty("hk-a", n, 0));
            if (done) done();
          }
        }
      } catch (e) {
        end();
      }
    };
    hkFly.raf = requestAnimationFrame(step);
  } catch (e) {
    end();
  }
}
/* dokładna mapa w kolorach aplikacji (letni piasek / ciemny brąz) zamiast jaskrawego „liberty” */
/* zimowa paleta szczegółowego podkładu: te same chłodne barwy co zwykła zimowa mapa */
const DET_W = light =>
  light
    ? {
        bg: "#e8eef5",
        wood: "#c3d5d9",
        grass: "#e0e9ee",
        sand: "#e3e8ee",
        ice: "#ffffff",
        town: "#dde5ef",
        house: "#c8d3e2",
        water: "#9fc3e4",
        road: "#ffffff",
        main: "#bfd2ea",
        edge: "#a7b4c7",
        path: "#6f86a8",
        rail: "#9aa8bd",
        bnd: "rgba(50,70,105,.6)",
        txt: "#1f2c42",
        dim: "#55657f",
        wlab: "#2d5f93",
        halo: "#eef3f9",
        sh: "rgba(66,94,138,.42)", // łagodnie: na pierwszym planie są trasy
        hi: "rgba(255,255,255,.75)"
      }
    : {
        bg: "#152238",
        wood: "#1b3242",
        grass: "#172940",
        sand: "#1c2a40",
        ice: "#3a5175",
        town: "#1a2942",
        house: "#2a3d5f",
        water: "#164a6e",
        road: "#3b4d6b",
        main: "#55709a",
        edge: "#0d1726",
        path: "#7590b5",
        rail: "#3a4a66",
        bnd: "rgba(190,208,235,.45)",
        txt: "#dbe6f7",
        dim: "#8193b0",
        wlab: "#8cc0ea",
        halo: "#152238",
        sh: "rgba(0,0,0,.45)",
        hi: "rgba(160,195,240,.24)"
      };
function detColors(st, light) {
  const C = !document.body.classList.contains("summer")
    ? DET_W(light)
    : light
      ? {
          bg: "#f1e7d2",
          wood: "#d6d3ae",
          grass: "#e7ddb8",
          sand: "#eeddb0",
          ice: "#ffffff",
          town: "#ebdfc6",
          house: "#ddcbaa",
          water: "#a9cbd6",
          road: "#fffaf0",
          main: "#f3d9a4",
          edge: "#cdb791",
          path: "#9c7c52",
          rail: "#b6a382",
          bnd: "rgba(120,80,40,.6)",
          txt: "#3b2a1c",
          dim: "#7a6446",
          wlab: "#2f6f8e",
          halo: "#f6eedc",
          sh: "rgba(92,58,24,.42)",
          hi: "rgba(255,244,214,.5)"
        }
      : {
          bg: "#18130d",
          wood: "#232414",
          grass: "#221d11",
          sand: "#2b2316",
          ice: "#4a443a",
          town: "#1f1810",
          house: "#2d2418",
          water: "#1a3c48",
          road: "#4a3d2b",
          main: "#6b5332",
          edge: "#100c08",
          path: "#8d7450",
          rail: "#4f4434",
          bnd: "rgba(240,190,130,.45)",
          txt: "#f6efe4",
          dim: "#b39b78",
          wlab: "#7fb9cf",
          halo: "#18130d",
          sh: "rgba(0,0,0,.6)",
          hi: "rgba(255,196,120,.16)"
        };
  st.layers = st.layers.filter(l => l.type !== "raster" && l.id !== "road_area_pattern");
  st.layers.forEach(l => {
    const id = l.id,
      sl = l["source-layer"] || "",
      p = (l.paint = { ...l.paint });
    if (l.type === "background") p["background-color"] = C.bg;
    else if (l.type === "hillshade") Object.assign(p, { "hillshade-shadow-color": C.sh, "hillshade-highlight-color": C.hi });
    else if (l.type === "fill" && sl) {
      delete p["fill-pattern"];
      delete p["fill-outline-color"];
      p["fill-color"] =
        sl === "water"
          ? C.water
          : /wood|park|cemetery/.test(id)
            ? C.wood
            : /grass|wetland|pitch|track/.test(id)
              ? C.grass
              : /ice/.test(id)
                ? C.ice
                : /sand/.test(id)
                  ? C.sand
                  : sl === "building"
                    ? C.house
                    : C.town;
      if (sl === "park") p["fill-opacity"] = 0.45;
    } else if (l.type === "fill-extrusion") p["fill-extrusion-color"] = C.house;
    else if (l.type === "line") {
      delete p["line-pattern"];
      p["line-color"] =
        sl === "waterway"
          ? C.water
          : sl === "park"
            ? C.wood
            : sl === "boundary"
              ? C.bnd
              : /casing/.test(id)
                ? C.edge
                : /path/.test(id)
                  ? C.path
                  : /rail/.test(id)
                    ? C.rail
                    : /motorway|trunk|primary|secondary/.test(id)
                      ? C.main
                      : C.road;
    } else if (l.type === "symbol") {
      p["text-color"] = /water/.test(sl) ? C.wlab : /transportation|^poi/.test(sl) || (/^place/.test(sl) && MODE !== "w") ? C.dim : C.txt;
      p["text-halo-color"] = C.halo;
      p["text-halo-width"] = 1.4;
    }
  });
  return C;
}
/* styl pobierany raz; latem już przy zbliżaniu do progu, żeby przejście nie czekało na sieć */
/* Ścieżki z podkładu o jeden poziom wcześniej: kafelki mają je dopiero od z12–14, więc „pth://” bierze cztery kafelki o poziom głębiej
   i skleja je w jeden (warstwy p0–p3, przesunięty tylko pierwszy punkt każdej geometrii). */
function pbNum(u, i) {
  let v = 0,
    m = 1,
    b;
  do {
    b = u[i++];
    v += (b & 127) * m;
    m *= 128;
  } while (b > 127);
  return [v, i];
}
function pbPut(out, v) {
  while (v > 127) {
    out.push((v % 128) | 128);
    v = Math.floor(v / 128);
  }
  out.push(v);
}
/* pola wiadomości protobuf: [numer, typ, wartość (liczba albo wycinek bajtów), całe pole] */
function pbFields(u) {
  const F = [];
  for (let i = 0; i < u.length;) {
    const from = i;
    let tag, v, n;
    [tag, i] = pbNum(u, i);
    const w = tag & 7;
    if (w === 0) [v, i] = pbNum(u, i);
    else if (w === 2) {
      [n, i] = pbNum(u, i);
      v = u.subarray(i, (i += n));
    } else i += w === 1 ? 8 : 4;
    F.push([Math.floor(tag / 8), w, v, u.subarray(from, i)]);
  }
  return F;
}
/* geometria zaczyna się od MoveTo z parametrami zig-zag; kolejne punkty są względne. Zwraca [nowy początek, reszta bez kopiowania] */
function pbShift(geom, ox, oy) {
  let [cmd, i] = pbNum(geom, 0),
    x,
    y;
  [x, i] = pbNum(geom, i);
  [y, i] = pbNum(geom, i);
  const un = v => (v % 2 ? -(v + 1) / 2 : v / 2),
    zz = v => (v < 0 ? -v * 2 - 1 : v * 2),
    head = [];
  pbPut(head, cmd);
  pbPut(head, zz(un(x) + ox));
  pbPut(head, zz(un(y) + oy));
  return [Uint8Array.from(head), geom.subarray(i)];
}
const pbLen = parts => parts.reduce((n, p) => n + p.length, 0);
/* wiadomość jako lista kawałków: nagłówek (numer i długość) + zawartość */
const pbMsg = (f, parts) => {
  const h = [];
  pbPut(h, f * 8 + 2);
  pbPut(h, pbLen(parts));
  return [Uint8Array.from(h), ...parts];
};
/* numery w tablicach warstwy, pod którymi są klucz „class” i wartości „path”/„track” */
function pbPaths(F) {
  const txt = new TextDecoder(),
    key = F.filter(x => x[0] === 3).findIndex(x => txt.decode(x[2]) === "class"),
    vals = new Set();
  F.filter(x => x[0] === 4).forEach((x, i) => {
    const s = pbFields(x[2])[0];
    if (s && s[0] === 1 && /^(path|track)$/.test(txt.decode(s[2]))) vals.add(i);
  });
  return tags => {
    for (let i = 0, k, v; i < tags.length;) {
      [k, i] = pbNum(tags, i);
      [v, i] = pbNum(tags, i);
      if (k === key) return vals.has(v);
    }
    return false;
  };
}
function pathsMerge(tiles) {
  const out = [];
  tiles.forEach((tile, n) => {
    if (!tile) return;
    pbFields(tile).forEach(([f, , layer]) => {
      if (f !== 3) return;
      const F = pbFields(layer),
        name = F.find(x => x[0] === 1);
      if (!name || new TextDecoder().decode(name[2]) !== "transportation") return;
      const ext = (F.find(x => x[0] === 5) || [0, 0, 4096])[2],
        isPath = pbPaths(F),
        L = [...pbMsg(1, [Uint8Array.of(112, 48 + n)])];
      F.forEach(([g, , v, raw]) => {
        if (g === 1 || g === 5) return;
        if (g !== 2) return L.push(raw);
        const P = pbFields(v),
          tags = P.find(x => x[0] === 2);
        if (!tags || !isPath(tags[2])) return;
        const feat = [];
        P.forEach(([h, , val, r]) => (h === 4 && val.length ? feat.push(...pbMsg(4, pbShift(val, (n % 2) * ext, (n >> 1) * ext))) : feat.push(r)));
        L.push(...pbMsg(2, feat));
      });
      const end = [];
      pbPut(end, 5 * 8);
      pbPut(end, ext * 2);
      L.push(Uint8Array.from(end));
      out.push(...pbMsg(3, L));
    });
  });
  const all = new Uint8Array(pbLen(out));
  let at = 0;
  out.forEach(p => {
    all.set(p, at);
    at += p.length;
  });
  return all.buffer;
}
async function pathsTile(params, ac) {
  const [z, x, y] = params.url.slice(6).split("/").map(Number);
  pathsTile.t ||= fetch(pathsTile.src)
    .then(r => r.json())
    .then(j => j.tiles[0])
    .catch(e => {
      pathsTile.t = null;
      throw e;
    });
  const t = await pathsTile.t,
    tiles = await Promise.all(
      [0, 1, 2, 3].map(n =>
        fetch(
          t
            .replace("{z}", z + 1)
            .replace("{x}", 2 * x + (n % 2))
            .replace("{y}", 2 * y + (n >> 1)),
          { signal: ac && ac.signal }
        ).then(r => (r.ok && r.status !== 204 ? r.arrayBuffer().then(b => new Uint8Array(b)) : null))
      )
    );
  return { data: pathsMerge(tiles) };
}
function pathsEarly(st) {
  const nat = st.layers.filter(l => l.type === "line" && /^road_path_pedestrian/.test(l.id));
  if (!nat.length || !st.sources.omt || !st.sources.omt.url || !window.maplibregl || !maplibregl.addProtocol) return;
  pathsTile.src = st.sources.omt.url;
  if (!pathsTile.on) {
    maplibregl.addProtocol("pth", pathsTile);
    pathsTile.on = true;
  }
  st.sources.pth = { type: "vector", tiles: ["pth://{z}/{x}/{y}"], minzoom: 11, maxzoom: 12 };
  const at = st.layers.indexOf(nat[0]),
    add = [];
  nat.forEach(l =>
    [0, 1, 2, 3].forEach(n =>
      add.push({
        ...l,
        id: l.id + "-early" + n,
        source: "pth",
        "source-layer": "p" + n,
        minzoom: 11,
        maxzoom: 13,
        filter: ["match", ["get", "class"], ["path", "track"], true, false],
        paint: { ...l.paint }
      })
    )
  );
  st.layers.splice(at, 0, ...add);
}
function hkStyleLoad() {
  return (hkStyleLoad.p ||= fetch(window.__MLDETAIL || "https://tiles.openfreemap.org/styles/liberty")
    .then(r => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .catch(e => {
      hkStyleLoad.p = null;
      throw e;
    }));
}
async function mlDetailStyle() {
  mlDet._s ||= await hkStyleLoad();
  const st = JSON.parse(JSON.stringify(mlDet._s)),
    src = st.sources || (st.sources = {});
  /* to samo źródło wektorowe co na małym przybliżeniu nazywa się "omt" (kafelki nie ładują się od nowa) */
  if (src.openmaptiles) {
    src.omt = src.openmaptiles;
    delete src.openmaptiles;
  }
  st.layers.forEach(l => {
    if (l.source === "openmaptiles") l.source = "omt";
  });
  src.vis = { type: "geojson", data: mlEmpty() };
  src.dem = {
    type: "raster-dem",
    tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
    encoding: "terrarium",
    tileSize: 512,
    maxzoom: 13,
    attribution: "Teren: Mapzen / AWS"
  };
  const at = st.layers.findIndex(l => l.type === "line" || l.type === "symbol");
  st.layers.splice(at < 0 ? st.layers.length : at, 0, {
    id: "hs",
    type: "hillshade",
    source: "dem",
    paint: {
      "hillshade-exaggeration": MODE === "w" && document.body.classList.contains("light") ? 0.55 : 0.47,
      "hillshade-shadow-color": "rgba(60,50,35,.5)",
      "hillshade-accent-color": "rgba(0,0,0,0)"
    }
  });
  trasyLoad();
  hkClean(st);
  if (document.body.classList.contains("summer")) pathsEarly(st);
  /* kraje, w których byłeś (jak na zwykłej mapie, tylko z daleka) */
  st.layers.splice(1, 0, {
    id: "vis",
    type: "fill",
    source: "vis",
    maxzoom: 6.5,
    paint: { "fill-color": MODE === "w" ? "#5b7394" : "#a58a66", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 3.5, 0.17, 6.5, 0] }
  });
  const C = detColors(st, document.body.classList.contains("light"));
  mlStyle.C = { txt: C.txt, halo: C.halo };
  return st;
}
/* widok całych gór: mniejsze kropki, nazwy bez wysokości i odstęp między napisami. Samo zmniejszenie kropek nic nie daje, bo w wolne miejsce wchodzą kolejne nazwy (pomiar 28.12: docs/mapa.md) */
const hkZ = f => ["interpolate", ["linear"], ["zoom"], 9, f(0.55), 11, f(0.68), 12.5, f(0.85), 14, f(1)];
const hkList = r => (r.hikes || []).map((h, k) => [h, k]).filter(x => onMap(x[0]));
/* kropki jak u hubów: kolor mówi tylko o statusie (legenda) */
function hkImages() {
  [["hk-n", "#7aa8ff"], ["hk-v", "#38e0a0"], ["hk-p", "#ffc65c"], ...Object.entries(FRC).map(([c, col]) => ["hk-" + c, col])].forEach(([id, col]) => {
    mapIco(id, 40, 2, x => {
      x.shadowColor = "rgba(0,0,0,.35)";
      x.shadowBlur = 4;
      x.shadowOffsetY = 1;
      x.fillStyle = col;
      x.beginPath();
      x.arc(20, 20, 14, 0, 7);
      x.fill();
      x.shadowColor = "transparent";
      x.lineWidth = 3.5;
      x.strokeStyle = "#fff";
      x.stroke();
    });
  });
}
/* kwadraty ok. 5 km wokół miejsc ze szlakami: tylko tam pokazują się nazwy wsi */
function hkAround() {
  return (hkAround.g ||= {
    type: "MultiPolygon",
    coordinates: R.filter(r => hkList(r).length).map(r => {
      const dy = 0.045,
        dx = dy / Math.cos((r.y * Math.PI) / 180),
        [w, e, s, n] = [r.x - dx, r.x + dx, r.y - dy, r.y + dy];
      return [
        [
          [w, s],
          [e, s],
          [e, n],
          [w, n],
          [w, s]
        ]
      ];
    })
  });
}
/* podkład bez tłumu: bez ikonek sklepów itp.; nazwa miejsca, które ma własną pinezkę, znika z podkładu */
function hkClean(st) {
  /* bryły budynków 3D tylko z bardzo bliska: z dalej to kosztowne rysowanie */
  st.layers.forEach(l => {
    if (l.type === "fill-extrusion") l.minzoom = 15.5;
  });
  /* bez nazw państw i regionów, bez nazw i numerów dróg i bez białych plam lodowców; miejscowości z bliska i przygaszone, żeby nie udawały szlaków: miasta i miasteczka od 10.5, wsie od 10.5 i latem tylko przy którymś z miejsc, przysiółki wcale */
  st.layers = st.layers.filter(
    l => !/^(poi_r|label_other|label_country|label_state|road_shield|highway-shield|highway-name-(major|minor))|(^|_)(ice|glacier)($|_)/.test(l.id)
  );
  st.layers.forEach(l => {
    if (l.type !== "symbol" || !/^label_(city|town|village)/.test(l.id)) return;
    const village = l.id === "label_village";
    l.minzoom = village ? 10.5 : 10; /* latem wsie tylko przy punktach (filtr niżej), przygaszone */
    if (village && MODE === "s") l.filter = ["all", ["==", ["get", "class"], "village"], ["within", hkAround()]];
    else if (village) l.minzoom = 10; /* zimą miejscowości przy ośrodku od razu: wiadomo, po której stronie jest która */
    if (MODE === "w" && !village) l.minzoom = 9;
    l.paint = { ...l.paint, "text-color": "#8a8578", "text-opacity": 0.85 };
    l.layout = { ...l.layout, "text-size": 11 };
    delete l.layout["icon-image"];
  });
  /* ścieżki w terenie o ok. dwa stopnie wcześniej niż w gotowym stylu (tam od 14) */
  st.layers.forEach(l => {
    if (l.type !== "line" || !/_path_pedestrian/.test(l.id)) return;
    l.minzoom = 12;
    const k = /casing/.test(l.id) ? 1.8 : 1;
    l.paint = { ...l.paint, "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.8 * k, 14, 1.4 * k, 20, 10 * k] };
  });
  /* z daleka bez zbędnych rzeczy: lasów nie ma wcale, drogi i kolej dopiero od 10, parki też */
  st.layers = st.layers.filter(l => !/(^|_)wood($|_)/.test(l.id));
  st.layers.forEach(l => {
    if (/^(transportation|park)$/.test(l["source-layer"] || "") && !/path/.test(l.id)) l.minzoom = Math.max(l.minzoom || 0, 10);
  });
  hkLean(st);
  if (!mlDet.on) return;
  const names = hkNames();
  if (!names.length) return;
  st.layers.forEach(l => {
    const t = l.type === "symbol" && l.layout && l.layout["text-field"];
    if (Array.isArray(t)) l.layout["text-field"] = hkNoName(t, names);
  });
}
/* mniej warstw bez zmiany wyglądu: mosty i tunele mają u nas te same kolory co drogi, więc do z13 rysuje je warstwa drogi,
   a warstwy o zerowej szerokości lub kryciu zaczynają się dopiero tam, gdzie coś widać */
function hkLean(st) {
  const cond = JSON.stringify(["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true]);
  st.layers.forEach(l => {
    if (l["source-layer"] !== "transportation" || l.type !== "line" || /path/.test(l.id)) return;
    let z = l.minzoom || 0;
    if (/^(tunnel|bridge)_/.test(l.id)) z = Math.max(z, 13);
    else if (Array.isArray(l.filter)) l.filter = l.filter.map(f => (JSON.stringify(f) === cond ? ["any", ["<", ["zoom"], 13], f] : f));
    ["line-width", "line-opacity"].forEach(k => {
      const e = (l.paint || {})[k];
      if (Array.isArray(e) && e[0] === "interpolate" && typeof e[3] === "number" && e[4] === 0) z = Math.max(z, Math.floor(e[3]));
    });
    l.minzoom = z;
  });
}
/* tylko huby w okolicy widoku: lista tysięcy nazw przy każdym napisie przycinała telefon */
function hkNames() {
  const c = ML.getCenter(),
    near = R.filter(r => Math.abs(r.x - c.lng) < 1.5 && Math.abs(r.y - c.lat) < 1),
    names = [...new Set(near.flatMap(r => hkList(r).map(x => x[0].n)))];
  return names;
}
const hkNoName = (t, names) => ["case", ["in", ["coalesce", ["get", "name:latin"], ["get", "name"], ""], ["literal", names]], "", t];
/* z bliska kropka huba znika, gdy ma choć jeden własny punkt na mapie (hub to tylko zgrupowanie) */
const hkHides = r => !!mlDet.on && !(mlDet.go && !mlDet.go.show) && MODE === "s" && hkList(r).some(([, k]) => hkCat(r.id, k) !== null);
const hkState = (rid, k) => {
  const v = visits[rid] || {};
  return v.done && v.done[k] ? "v" : v.hp && v.hp[k] ? "p" : "";
};
/* status punktu do pokazania; w trybie znajomych kategoria z `FRC`, null = punkt ukryty */
const hkCat = (rid, k) => {
  if (hkFon() && byId[rid] && !hkFok(byId[rid].hikes[k])) return null; // filtr czasu i trudności
  if (!frMode) return hkState(rid, k);
  const c = frPt(rid, k);
  return c && !frOff.has(c) ? c : null;
};
/* czy hub bierze udział w punktach: w trybie znajomych decydują punkty, nie sama kropka huba */
const hkDot = d => (frMode ? !filtN() || passF(d.r) : d._show);
function hkLayers() {
  if (!mlDet.on) return;
  ML.addSource("hk", { type: "geojson", data: mlEmpty() });
  hkImages();
  /* przebiegi szlaków (z danych tras, gdy są): biała obwódka i kolor trudności, pod kropkami */
  ML.addSource("hk-tr", { type: "geojson", data: mlEmpty() });
  const zw = (a, b) => ["interpolate", ["linear"], ["zoom"], 11, a, 15, b];
  [
    ["hk-c", "#fff", zw(3.5, 8)],
    ["hk-l", ["match", ["get", "d"], 0, "#2fbf87", 1, "#e8a93a", "#e0566a"], zw(2, 4.5)]
  ].forEach(([id, col, w]) =>
    ML.addLayer({
      id,
      type: "line",
      source: "hk-tr",
      minzoom: 11,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": col, "line-width": w, "line-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0, 11.6, 0.9] }
    })
  );
  /* poświata wybranego punktu (niska karta, hkSel) */
  ML.addLayer({
    id: "hk-s",
    type: "circle",
    source: "hk",
    filter: ["==", ["get", "k"], -1],
    paint: { "circle-color": ["match", ["get", "s"], "v", "#38e0a0", "p", "#ffc65c", "#7aa8ff"], "circle-opacity": 0.45, "circle-radius": hkZ(k => 20 * k) }
  });
  /* kropka i nazwa zawsze razem: gdy brak miejsca, punkt pojawia się dopiero po przybliżeniu (nie ma kropek bez nazwy) */
  ML.addLayer({
    id: "hk-p",
    type: "symbol",
    source: "hk",
    layout: {
      "icon-image": ["match", ["get", "s"], "v", "hk-v", "p", "hk-p", "A", "hk-A", "B", "hk-B", "C", "hk-C", "D", "hk-D", "E", "hk-E", "hk-n"],
      "icon-size": hkZ(k => k),
      "icon-padding": 1,
      /* byłem, planuję, reszta; w każdej grupie najpierw początek listy miejsca (najbardziej znane) i krótsze nazwy („Rysy” przed „Rysy ze strony słowackiej”) */
      "symbol-sort-key": ["+", ["match", ["get", "s"], "", 2, "p", 1, 0], ["get", "o"]],
      "text-field": ["step", ["zoom"], ["get", "n0"], 12.5, ["get", "n"]],
      "text-font": ["Noto Sans Regular"],
      "text-size": 11,
      "text-variable-anchor": ["top", "bottom", "left", "right"],
      "text-radial-offset": trOff().hk,
      "text-padding": ["interpolate", ["linear"], ["zoom"], 9.5, 5, 11, 4, 12.5, 1],
      "text-max-width": 9
    },
    paint: {
      "text-color": "#1f2c42",
      "text-halo-color": "#ffffff",
      "text-halo-width": 1.7,
      /* przy przełączaniu właściwe kropki czekają, aż dolecą te animowane */
      "icon-opacity": mlDet.fly ? 0 : 1,
      "text-opacity": mlDet.fly ? 0 : 1,
      "icon-opacity-transition": { duration: 260 },
      "text-opacity-transition": { duration: 260 }
    }
  });
  hkData._sig = null;
  hkSel();
}
function hkData() {
  if (!ML || !ML.getSource("hk")) return;
  const F = [],
    L = [];
  if (MODE === "s") {
    trasyLoad();
    dots.forEach(d => {
      if (!hkDot(d)) return;
      hkList(d.r).forEach(([h, k]) => {
        const s = hkCat(d.r.id, k);
        if (s === null) return;
        const t = trasa(d.r, h);
        if (t && t.line && t.line.length > 1)
          L.push({
            type: "Feature",
            geometry: { type: "LineString", coordinates: t.line },
            properties: { r: d.r.id, k, d: Math.max(0, DIFF.indexOf(h.d)) }
          });
        const n0 = h.n.replace(/\s*\(\d+ m\)$/, "");
        F.push({
          type: "Feature",
          geometry: { type: "Point", coordinates: h.ll },
          properties: { r: d.r.id, k, n: h.n, n0, o: Math.min(0.99, k * 0.005 + n0.length * 0.006), d: Math.max(0, DIFF.indexOf(h.d)), s }
        });
      });
    });
  }
  const sig = F.map(f => f.properties.r + ":" + f.properties.k + f.properties.s).join("|") + "~" + L.length;
  if (sig === hkData._sig) return;
  hkData._sig = sig;
  tnLoad(); /* zmiana „byłem/planuję” odświeża też linie szlaków */
  ML.getSource("hk").setData({ type: "FeatureCollection", features: F });
  if (ML.getSource("hk-tr")) ML.getSource("hk-tr").setData({ type: "FeatureCollection", features: L });
}
function hkTap(p) {
  if (!ML.getLayer("hk-p")) return false;
  const f = ML.queryRenderedFeatures(
    [
      [p.x - 12, p.y - 12],
      [p.x + 12, p.y + 12]
    ],
    { layers: ["hk-p"] }
  ).filter(m3mSeen);
  if (!f.length) {
    /* stuknięcie w linię szlaku otwiera tę samą podstronę */
    const l = ML.queryRenderedFeatures(
      [
        [p.x - 8, p.y - 8],
        [p.x + 8, p.y + 8]
      ],
      { layers: ML.getLayer("hk-l") ? ["hk-l"] : [] }
    );
    if (!ML.getLayer("hk-l") || !l.length) return false;
    flyPlace(l[0].properties.r, +l[0].properties.k);
    return true;
  }
  const dist = x => {
      const q = ML.project(x.geometry.coordinates);
      return Math.hypot(q.x - p.x, q.y - p.y);
    },
    { r: rid, k } = f.sort((a, b) => dist(a) - dist(b))[0].properties;
  flyPlace(rid, +k);
  return true;
}
/* dymek punktu (mapka huba): nazwa otwiera szczegóły, po prawej ikonki „byłem” i „planuję” */
function hkPopHtml(rid, k, title) {
  const h = byId[rid].hikes[k],
    s = hkState(rid, k),
    d = Math.max(0, DIFF.indexOf(h.d)),
    btn = (cls, on, label, path) =>
      `<button type="button" class="${cls}${on ? " on" : ""}" aria-label="${tr(label)}" title="${tr(label)}" aria-pressed="${on}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${path}</svg></button>`;
  return `<div class="hmpc"><div class="hmhd"><button type="button" class="hmgo">${esc(title)} ›</button>${
    RO ? "" : btn("hmv", s === "v", "Byłem", '<path d="M4 12.5l5 5L20 6.5"/>') + btn("hmw", s === "p", "Planuję", '<path d="M6 3h12v18l-6-4.5L6 21z"/>')
  }</div><span class="hkm"><span class="d${d} hdf">${esc(h.d || "")}</span>${h.t ? `<span class="hkti">${IC.clock}${esc(h.t)}</span>` : ""}</span>${h.o ? `<p>${esc(descTr(h.o) || h.o)}</p>` : ""}${h.sk ? `<p class="hmsk">${esc(h.sk)}</p>` : ""}</div>`;
}
function hkPopBind(pop, rid, k, onGo, onChange) {
  const el = pop.getElement();
  el.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    if (b.classList.contains("hmgo")) return onGo();
    const fn = b.classList.contains("hmv") ? toggleHike : b.classList.contains("hmw") ? togglePlanHike : null;
    if (!fn) return;
    const old = curId;
    curId = rid;
    try {
      fn(k);
    } finally {
      curId = old;
    }
    if (old != null) renderSheet();
    onChange();
  };
}
