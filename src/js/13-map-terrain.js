/* === mapa SVG: rysowanie krajów, punktów i gestów === */
let showAll = false;
/* cztery warstwy mapy jako obrazki w wierszu filtrów */
function layerThumbs(snow) {
  const bg = c => `<rect width="56" height="40" rx="6" fill="${c}"/><path d="M0 30 14 18l10 8 12-14 20 18v10H0z" fill="#fff" opacity=".55"/>`,
    dot = (x, y, c) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${c}" stroke="#fff" stroke-width="1.5"/>`,
    pill = (x, y, c) => `<rect x="${x}" y="${y}" width="18" height="9" rx="4.5" fill="${c}" stroke="#fff"/>`,
    L = [
      ["n", "Zwykła", bg("#cfdcef") + dot(16, 16, "#2fbf87") + dot(34, 24, "#e8a93a") + dot(42, 12, "#94a3bb")],
      ["f", "Znajomi", bg("#d9e6d6") + dot(18, 18, "#e5484d") + dot(26, 18, "#8b5cf6") + dot(40, 24, "#1a73cf")],
      ["m", "Filmy", bg("#2a2f45") + `<path d="M22 13v14l13-7z" fill="#fff"/>`],
      ...(snow ? [["z", "Śnieg", bg("#b9d3ee") + pill(8, 9, "#4f9be0") + pill(30, 20, "#51309f")]] : [])
    ];
  return `<div class="fchips mfly" data-s="fview">${L.map(([v, n, g]) => `<button type="button" data-v="${v}"><svg viewBox="0 0 56 40" aria-hidden="true">${g}</svg><span>${tr(n)}</span></button>`).join("")}</div>`;
}
function mapInit() {
  gGrat = mk("g", {});
  gLand = mk("g", {});
  gDots = mk("g", {});
  gLbl = mk("g", { "pointer-events": "none" });
  gGrat.id = "gGrat";
  gLand.id = "gLand";
  const gGh = mk("g", { "pointer-events": "none" });
  [-1, 0, 1].forEach(k =>
    [-1, 0, 1].forEach(m => {
      if (!k && !m) return;
      ["gGrat", "gLand"].forEach(id => {
        const u = mk("use", { href: "#" + id });
        u.setAttribute("transform", `translate(${k * WW} ${m * WH})`);
        gGh.append(u);
      });
    })
  );
  svg.append(gGrat, gLand, gGh, gDots, gLbl);
  for (let lon = -180; lon <= 180; lon += 10)
    gGrat.append(
      mk("line", { x1: px(lon), y1: py(-90), x2: px(lon), y2: py(90), style: "stroke:var(--grat)", "stroke-width": 1, "vector-effect": "non-scaling-stroke" })
    );
  for (let lat = -90; lat <= 90; lat += 10)
    gGrat.append(
      mk("line", { x1: px(-180), y1: py(lat), x2: px(180), y2: py(lat), style: "stroke:var(--grat)", "stroke-width": 1, "vector-effect": "non-scaling-stroke" })
    );
  for (let lon = -25; lon <= 30; lon += 5)
    gGrat.append(
      mk("line", { x1: px(lon), y1: py(30), x2: px(lon), y2: py(68), style: "stroke:var(--grat)", "stroke-width": 1, "vector-effect": "non-scaling-stroke" })
    );
  for (let lat = 32; lat <= 68; lat += 4)
    gGrat.append(
      mk("line", { x1: px(-26), y1: py(lat), x2: px(30), y2: py(lat), style: "stroke:var(--grat)", "stroke-width": 1, "vector-effect": "non-scaling-stroke" })
    );
  buildDots();
  fit();
  /* mapa SVG rysuje się dopiero, gdy ją widać: ekran startowy zniknął, a MapLibre jeszcze nie ma */
  if (svgOff())
    new MutationObserver((_, mo) => {
      if (document.documentElement.classList.contains("spl")) return;
      mo.disconnect();
      if (!ML) applyVB();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  new ResizeObserver(() => {
    const rc = svg.getBoundingClientRect();
    if (rc.width) {
      vb.h = (vb.w * rc.height) / rc.width;
      applyVB();
    }
  }).observe(svg);

  mapInit.all = () => {
    OUTF = null;
    fCountry = "";
    fGroup = "";
    fMinKm = 0;
    fMinEl = 0;
    fMinR = 0;
    fMinN = 0;
    fMinC = 0;
    fPrice = 0;
    fCat = "";
    fHd = fHt = "";
    fFilm = "";
    fWx = "";
    fWd = 0;
    fWs = 0;
    fWc = 0;
    fStat = "all";
    [
      ["fcountry", ""],
      ["fgroup", ""],
      ["fminkm", "0"],
      ["fminel", "0"],
      ["fminr", "0"],
      ["fminn", "0"],
      ["fminc", "0"],
      ["fcat", ""],
      ["fwx", ""],
      ["fwd", "0"],
      ["fws", "0"],
      ["fwc", "0"],
      ["fstat", "all"]
    ].forEach(([i, v]) => {
      const e = $(i);
      if (e) {
        e.value = v;
        e.dispatchEvent(new Event("change"));
      }
    });
    lgOff.clear();
    try {
      localStorage.setItem("sht-lgoff", "");
    } catch (e) {}
    showAll = true;
    legSync();
    renderList();
    mapRefresh();
    stPaint();
  };
  const goAdd = () => {
    show("lista");
    setTimeout(() => $("q").focus(), 60);
  };
  $("mfs").onclick = () => {
    if (!document.body.classList.contains("wide")) {
      document.body.classList.toggle("mfull");
      setTimeout(() => {
        try {
          window.dispatchEvent(new Event("resize"));
        } catch (e) {}
      }, 60);
      return;
    }
    const w = document.documentElement;
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (w.requestFullscreen) w.requestFullscreen();
    } catch (e) {}
  };
  document.addEventListener("fullscreenchange", () => {
    document.body.classList.toggle("mfs", !!document.fullscreenElement);
    setTimeout(() => {
      try {
        window.dispatchEvent(new Event("resize"));
      } catch (e) {}
    }, 60);
  });
  $("zin").onclick = () => zoomAt(0.6, null);
  $("zout").onclick = () => zoomAt(1 / 0.6, null);
  {
    const nb = $("znames");
    const sync = () => {
      nb.classList.remove("on");
      nb.style.textDecoration = showNames ? "" : "line-through";
      nb.style.opacity = showNames ? "" : ".6";
    };
    sync();
    nb.onclick = () => {
      showNames = !showNames;
      try {
        localStorage.setItem("skibeen.names", showNames ? "1" : "0");
      } catch (e) {}
      sync();
      applyVB();
    };
  }
  $("mfilt").onclick = openMapFilters;
  $("mlist").onclick = () => show("lista");
  $("qvadd").onclick = () => {
    if (!RO && SBC) openSuggest($("q").value || "");
    else openQuickVisit();
  };
  bindMapGestures();
}
let showNames = true;
try {
  showNames = localStorage.getItem("skibeen.names") !== "0";
} catch (e) {}
["gesturestart", "gesturechange", "gestureend"].forEach(ev =>
  document.addEventListener(
    ev,
    e => {
      if (!e.target.closest || !e.target.closest("#mapwrap")) e.preventDefault();
    },
    { passive: false }
  )
);
document.addEventListener(
  "wheel",
  e => {
    if (e.ctrlKey && !(e.target.closest && e.target.closest("#mapwrap"))) e.preventDefault();
  },
  { passive: false }
);
document.addEventListener(
  "touchmove",
  e => {
    if (e.touches && e.touches.length > 1 && !(e.target.closest && e.target.closest("#mapwrap"))) e.preventDefault();
  },
  { passive: false }
);
/* mapa SVG niewidoczna (jest MapLibre albo zasłania ją ekran startowy): bez kropek, etykiet i obrysów państw w dokumencie */
const svgOff = () => !!ML || (mlOn && document.documentElement.classList.contains("spl"));
/* elementy SVG kropek; true = właśnie powstały */
function dotsDom() {
  if (!dots.length || dots[0].c) return false;
  dots.forEach(d => {
    const r = d.r;
    const h = mk("circle", { cx: px(r.x), cy: py(r.y), "pointer-events": "none" });
    const c = mk("circle", { cx: px(r.x), cy: py(r.y), "vector-effect": "non-scaling-stroke" });
    const t = mk("text", {
      x: px(r.x),
      y: py(r.y),
      style: "fill:var(--lblf);stroke:var(--lbls)",
      "text-anchor": "middle",
      "paint-order": "stroke",
      "stroke-linejoin": "round",
      "font-family": "Barlow, 'Segoe UI', Roboto, Arial, sans-serif",
      "font-weight": "600",
      "letter-spacing": "0.01em"
    });
    {
      const dn = mname(r),
        L = filmMode ? 30 : 22;
      t.textContent = dn.length > L ? dn.slice(0, L - 1) + "…" : dn;
    }
    gDots.append(h, c);
    gLbl.append(t);
    Object.assign(d, { h, c, t });
  });
  return true;
}
function buildDots() {
  gDots.replaceChildren();
  gLbl.replaceChildren();
  dots = R.map(r => ({ r, rad: MODE === "w" ? 2.6 + Math.sqrt(r.k) / 5 : 5.5 }));
  const xs = R.map(r => px(r.x)),
    ys = R.map(r => py(r.y)),
    pad = 1.0;
  base = { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad };
}
const marked = id => isVis(id) || isPlan(id);
function shownBounds() {
  if (!filtN() && !filmMode) return { x0: px(5.5), x1: px(24.5), y0: py(54.8), y1: py(document.body.classList.contains("wide") ? 43.8 : 45.2) };
  let pts = dots.filter(d => passF(d.r));
  if (!pts.length) pts = dots;
  const xs = pts.map(d => px(d.r.x)),
    ys = pts.map(d => py(d.r.y)),
    pad = 1.2;
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad };
}
let vbRestore = (() => {
    try {
      const a = JSON.parse(localStorage.getItem("skibeen.vb") || "null");
      if (Array.isArray(a) && a.length === 4 && a.every(Number.isFinite) && a[2] > 0.05 && a[2] < 1e4 && a[3] > 0.05) return a;
    } catch (e) {}
    return null;
  })(),
  _vbSave = 0;
function fit() {
  mapFitted = true;
  if (ML) {
    vbRestore = null;
    const b = shownBounds();
    ML.fitBounds(
      [
        [b.x0 / COS, -b.y1],
        [b.x1 / COS, -b.y0]
      ],
      { padding: 24, duration: 500 }
    );
    return;
  }
  if (vbRestore) {
    const a = vbRestore;
    vbRestore = null;
    const rc0 = svg.getBoundingClientRect();
    if (rc0.width > 50 && rc0.height > 50) {
      const cx = a[0] + a[2] / 2,
        cy = a[1] + a[3] / 2;
      vb.w = a[2];
      vb.h = (a[2] * rc0.height) / rc0.width;
      vb.x = cx - vb.w / 2;
      vb.y = cy - vb.h / 2;
      applyVB();
      return;
    }
  }
  const rc = svg.getBoundingClientRect();
  const W = rc.width || 360,
    H = rc.height || 500,
    b = shownBounds();
  const bw = b.x1 - b.x0,
    bh = b.y1 - b.y0,
    s = Math.min(W / bw, H / bh);
  vb.w = W / s;
  vb.h = H / s;
  vb.x = b.x0 - (vb.w - bw) / 2;
  vb.y = b.y0 - (vb.h - bh) / 2;
  applyVB();
}
function scale() {
  const rc = svg.getBoundingClientRect();
  return (rc.width || 360) / vb.w;
}
let _vbq = 0,
  _vbFull = false;
function applyVB(light) {
  {
    const cc = vb.x + vb.w / 2;
    if (cc < px(-180)) vb.x += WW;
    else if (cc > px(180)) vb.x -= WW;
    const cy0 = vb.y + vb.h / 2;
    if (cy0 < py(90)) vb.y += WH;
    else if (cy0 > py(-90)) vb.y -= WH;
  }
  svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  listMoved();
  if (mapFitted) {
    clearTimeout(_vbSave);
    _vbSave = setTimeout(() => {
      try {
        localStorage.setItem("skibeen.vb", JSON.stringify([vb.x, vb.y, vb.w, vb.h].map(n => +n.toFixed(3))));
      } catch (e) {}
    }, 500);
  }
  if (light !== true) _vbFull = true;
  else if (!ML) (fxHold(true), fxHold(false));
  if (_vbq) return;
  _vbq = requestAnimationFrame(() => {
    _vbq = 0;
    const f = _vbFull;
    _vbFull = false;
    vbHeavy(f);
    if (f && typeof ML !== "undefined" && ML) {
      try {
        mlData(true);
      } catch (e) {}
    }
  });
}
function vbHeavy(full) {
  try {
    rtSvg();
  } catch (e) {}
  try {
    rtBar();
  } catch (e) {}
  if (!base) return;
  const MLON = svgOff(); /* SVG ukryte: liczymy tylko stan kropek (_show/_on/_sel/_col), bez zapisów do DOM i układania etykiet */
  if (!MLON) {
    if (dotsDom()) full = true;
    if (!landP) landNeed();
  }
  if (MLON && !full) return;
  const rc = MLON ? { width: 360 } : svg.getBoundingClientRect(),
    s = (rc.width || 360) / vb.w,
    z = s / ((rc.width || 360) / (base.x1 - base.x0));
  const fn = full ? filtN() : 0,
    mx = vb.w * 0.04,
    my = vb.h * 0.04,
    X0 = vb.x - mx,
    X1 = vb.x + vb.w + mx,
    Y0 = vb.y - my,
    Y1 = vb.y + vb.h + my;
  const cand = [];
  const vcx = vb.x + vb.w / 2,
    vcy = vb.y + vb.h / 2;
  dots.forEach(d => {
    const id = d.r.id;
    if (!MLON) {
      const kk = Math.round((vcx - px(d.r.x)) / WW),
        ky = Math.round((vcy - py(d.r.y)) / WH);
      if (kk !== (d._k || 0) || ky !== (d._ky || 0)) {
        d._k = kk;
        d._ky = ky;
        const xx = px(d.r.x) + kk * WW,
          yy = py(d.r.y) + ky * WH;
        d.h.setAttribute("cx", xx);
        d.c.setAttribute("cx", xx);
        d.t.setAttribute("x", xx);
        d.h.setAttribute("cy", yy);
        d.c.setAttribute("cy", yy);
        d.t.setAttribute("y", yy);
      }
    }
    if (full) {
      const ap = asPlan(id),
        v = isVis(id) && !ap,
        pl = isPlan(id) || ap,
        sel = id === curId,
        fc = frMode ? frCat(id) : null,
        on = frMode ? !!fc : v || pl;
      let show = frMode
        ? (!!fc && !frOff.has(fc) && (!fn || passF(d.r))) || sel
        : filmMode || snowMode
          ? (snowMode ? passL(d.r) : passF(d.r)) || sel
          : fn
            ? passF(d.r) || sel
            : showAll || on || sel;
      if (d.r.fo && !filmMode && !on && !sel) show = false;
      if (show && !sel && lgOff.size && !frMode && !snowMode) {
        const cat = v ? "v" : pl ? "p" : "u";
        if (lgOff.has(cat)) show = false;
      }
      d._show = show;
      d._on = on;
      d._sel = sel;
      d._pulse = fc === "D";
      d._col = frMode ? (fc ? FRC[fc] : "#7aa8ff") : v ? "#38e0a0" : pl ? "#ffc65c" : "#7aa8ff";
      d._snow = snowMode ? snowCm(id) : null;
      if (snowMode) d._col = d._snow == null ? SNOW_NO : SNOW_BG[snowTier(d._snow)]; // kolor mówi o śniegu, nie o statusie
      d._s = 0;
      if (MLON) return;
      d.c.style.display = show ? "" : "none";
      d.h.style.display = show ? "" : "none";
      d._cl = false;
      if (show) {
        d.c.setAttribute("fill", on || snowMode ? d._col : "rgba(122,168,255,.6)");
        d.c.setAttribute("stroke", sel || on ? "#ffffff" : "rgba(255,255,255,.3)");
        d.c.setAttribute("stroke-width", sel ? 2.5 : on ? 1.5 : 1);
        d.h.setAttribute("fill", d._col);
        d.h.setAttribute("opacity", sel ? 0.35 : on ? 0.26 : 0);
        d.h.classList.toggle("selp", !!sel);
        d.h.classList.toggle("pulse", !!d._pulse && !sel);
      }
    }
    if (!d._show) {
      if (d._lab !== false) {
        d.t.style.display = "none";
        d._lab = false;
      }
      return;
    }
    if (d._s !== s) {
      d._s = s;
      d.c.setAttribute("r", (d._sel ? d.rad + 4 : d._on ? d.rad + 1.5 : d.rad) / s);
      d.h.setAttribute("r", (d.rad + (d._sel ? 15 : 7)) / s);
      d.t.setAttribute("font-size", 11 / s);
      d.t.setAttribute("stroke-width", 3 / s);
      d.t.setAttribute("dy", -(d.rad + 6) / s);
    }
    const X = px(d.r.x) + (d._k || 0) * WW,
      Y = py(d.r.y) + (d._ky || 0) * WH;
    if (X < X0 || X > X1 || Y < Y0 || Y > Y1) {
      if (d._lab !== false) {
        d.t.style.display = "none";
        d._lab = false;
      }
      return;
    }
    const lab =
      showNames && (d._on || d._sel ? z >= 7 : z >= 13 || (MODE === "w" && ((z >= 8 && d.r.k > 80) || (z >= 10 && d.r.k > 30))) || (MODE === "s" && z >= 8));
    if (lab) cand.push(d);
    else if (d._lab !== false) {
      d.t.style.display = "none";
      d._lab = false;
    }
  });
  snowSvg(s, X0, X1, Y0, Y1);
  /* etykiety: bez nakładania się, ważniejsze pierwsze */
  const boxes = [];
  cand.sort((a, b) => (b.r.id === curId) - (a.r.id === curId) || marked(b.r.id) - marked(a.r.id) || (b.r.k || 0) - (a.r.k || 0));
  cand.forEach(d => {
    const cx = (px(d.r.x) + (d._k || 0) * WW - vb.x) * s,
      cy = (py(d.r.y) + (d._ky || 0) * WH - vb.y) * s - d.rad - 10,
      w = Math.min(mname(d.r).length, filmMode ? 30 : 22) * 6.2 + 6,
      bx = [cx - w / 2, cy - 7, cx + w / 2, cy + 7];
    if (boxes.some(q => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1])) {
      if (d._lab !== false) {
        d.t.style.display = "none";
        d._lab = false;
      }
      return;
    }
    boxes.push(bx);
    if (!d._lab) {
      d.t.style.display = "";
      d._lab = true;
    }
  });
}
/* pigułki śniegu na starej mapie SVG: przy tłoku wygrywa większa liczba (wybrane miejsce zawsze) */
let gSnow = null;
function snowSvg(s, X0, X1, Y0, Y1) {
  if (!gSnow) {
    if (!snowMode) return;
    gSnow = mk("g", { "pointer-events": "none" });
    svg.append(gSnow);
  }
  gSnow.replaceChildren();
  if (!snowMode) return;
  const boxes = [];
  dots
    .filter(d => d._show && d._snow)
    .sort((a, b) => b._sel - a._sel || b._snow - a._snow)
    .forEach(d => {
      const X = px(d.r.x) + (d._k || 0) * WW,
        Y = py(d.r.y) + (d._ky || 0) * WH;
      if (X < X0 || X > X1 || Y < Y0 || Y > Y1) return;
      const txt = snowTxt(d._snow),
        w = (txt.length * 7.5 + 12) / s,
        h = 18 / s,
        bx = [X - w / 2, Y - h / 2, X + w / 2, Y + h / 2];
      if (boxes.some(q => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1])) return;
      boxes.push(bx);
      const t = snowTier(d._snow),
        txtEl = mk("text", { x: X, y: Y + 4 / s, "text-anchor": "middle", "font-size": 12 / s, "font-weight": 700, fill: SNOW_FG[t] });
      txtEl.textContent = txt;
      gSnow.append(mk("rect", { x: bx[0], y: bx[1], width: w, height: h, rx: h / 2, fill: SNOW_BG[t], stroke: "#fff", "stroke-width": 1.5 / s }), txtEl);
    });
}
let LISTIDS = [];
function fChips() {
  const bx = $("mapfc");
  if (!bx) return;
  const L = [
    ["fstat", fStat, "all"],
    ["fcountry", fCountry, ""],
    ["fgroup", fGroup, ""],
    ["fcat", fCat, ""],
    ["fminr", fMinR, 0],
    ["fminn", fMinN, 0],
    ["fminc", fMinC, 0],
    ["fminkm", fMinKm, 0],
    ["fminel", fMinEl, 0],
    ["fprice", fPrice, 0],
    ["fwx", fWx, ""],
    ["fws", fWs, 0],
    ["fwc", fWc, 0]
  ];
  const out = [];
  if (hkFon()) {
    const T = { 3: "do 3 h", 6: "3–6 h", d: "cały dzień", łatwa: "Łatwe", średnia: "Średnie", trudna: "Trudne" };
    if (fHt) out.push(`<button type="button" class="fc2" data-id="ht">${tr(T[fHt])}<i>×</i></button>`);
    if (fHd)
      out.push(
        `<button type="button" class="fc2" data-id="hd">${fHd
          .split(",")
          .map(x => tr(T[x]))
          .join(", ")}<i>×</i></button>`
      );
  }
  if (!filmMode && !frMode)
    L.forEach(([id, v, d]) => {
      if (v === d || v === "" || v == null || (id === "fstat" && v === "mine")) return;
      const el = $(id);
      if (!el) return;
      const o = [...el.options].find(x => x.value === String(v));
      if (!o) return;
      out.push(`<button type="button" class="fc2" data-id="${id}" data-d="${d}">${esc(o.textContent.trim())}<i>×</i></button>`);
    });
  [bx, $("listfc")].forEach(x => {
    if (!x) return;
    x.innerHTML = out.join("");
    x.style.display = out.length ? "flex" : "none";
    x.querySelectorAll(".fc2").forEach(
      b =>
        (b.onclick = () => {
          if (b.dataset.id === "ht" || b.dataset.id === "hd") {
            if (b.dataset.id === "ht") fHt = "";
            else fHd = "";
            renderList();
            return mapRefresh();
          }
          const el = $(b.dataset.id);
          el.value = b.dataset.d;
          el.dispatchEvent(new Event("change"));
        })
    );
  });
}
/* kropki na „Filtry”: które kolory miejsc są teraz na mapie (zastępują dawną legendę) */
function mapDots() {
  if (snowMode || frMode) return "";
  const own = fStat === "mine" || (fStat === "all" && !showAll),
    on = {
      v: fStat !== "plan" && fStat !== "no" && !lgOff.has("v"),
      p: fStat !== "yes" && fStat !== "no" && !lgOff.has("p"),
      u: !own && fStat !== "yes" && fStat !== "plan" && !lgOff.has("u")
    };
  return `<i id="mdots">${["v", "p", "u"].map(c => (on[c] ? `<i class="${c}"></i>` : "")).join("")}</i>`;
}
function updateMapUI() {
  try {
    fChips();
  } catch (e) {}
  $("mfilt").innerHTML = IC.filt + " " + tr("Filtry") + (filtN() ? " · " + filtN() : "") + mapDots();
  $("mfilt").classList.toggle("on", !!filtN());
  $("mall").textContent = tr(filtN() || (fStat !== "all" && fStat !== "mine") ? "Usuń filtry" : "Pokaż wszystkie");
  $("mall").style.display = filtN() || (snowMode ? fStat !== "all" && fStat !== "mine" : !showAll || lgOff.size || fStat !== "all") ? "" : "none";
}
let MFO = ""; // rozwinięty wiersz filtrów
/* jedno okno dla mapy i listy: przyciski ustawiają ukryte pola `<select>` listy (06-list), więc oba miejsca zawsze pokazują to samo */
function openMapFilters() {
  MFO = "";
  const W = MODE === "w",
    lst = show._t === "lista",
    mineM = () => !lst && !frMode && (fStat === "mine" || (fStat === "all" && !showAll)) /* mapa domyślnie pokazuje tylko swoje, więc świecą Byłem i Planuję */,
    cnt = () =>
      !W && lst && fView === "h"
        ? R.filter(passL).reduce((n, r) => n + r.hikes.filter(h => !h.del && !isLink(h) && hkFok(h)).length, 0)
        : R.filter(lst ? passL : mineM() ? r => passF(r) && marked(r.id) : passF).length,
    opt = id => [...$(id).options].filter(o => !o.hidden && !o.disabled && o.style.display !== "none"),
    chips = (id, L) =>
      `<div class="fchips" data-s="${id}">${(L || opt(id).map(o => [o.value, o.textContent.trim()])).map(([v, t]) => `<button type="button" class="fc2" data-v="${v}">${esc(tr(t))}</button>`).join("")}</div>`,
    grp = (t, x) => `<div class="mfgp"><span>${tr(t)}</span>${x}</div>`,
    row = (k, t, x) =>
      `<div class="mfr" data-k="${k}"><button type="button" class="mfh" aria-expanded="false"><span>${tr(t)}</span><b></b><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="mfb" hidden>${x}</div></div>`,
    any = (id, L) => [[$(id).options[0].value, "każda"], ...L],
    kinds = [
      ["", "Wszystkie"],
      ["g", "Szczyty i szlaki"],
      ["j", "Jeziora"],
      ["w", "Wodospady"],
      ["k", "Kaniony"]
    ];
  ovBox().innerHTML = `<div class="card mfm ok-form" style="width:min(460px,94vw)"><div class="mft"><h3>${tr("Pokaż mi")}</h3><button type="button" id="mfclr">${tr("Wyczyść")}</button></div>
    ${RO ? "" : grp("Gdzie", `<div class="fchips" data-s="st"><button type="button" class="fc2" data-v="">${tr("Wszystkie")}</button>${STK.map(([v, l]) => `<button type="button" class="fc2" data-v="${v}">${tr(l)}</button>`).join("")}</div>`)}
    ${
      W
        ? grp(
            "Wielkość",
            chips(
              "fminkm",
              any("fminkm", [
                ["50", "50+ km"],
                ["100", "100+ km"],
                ["200", "200+ km"]
              ])
            )
          )
        : grp(
            "Czas",
            chips("ht", [
              ["", "każdy"],
              ["3", "do 3 h"],
              ["6", "3–6 h"],
              ["d", "cały dzień"]
            ])
          ) +
          grp(
            "Trudność",
            chips("hd", [
              ["łatwa", "Łatwe"],
              ["średnia", "Średnie"],
              ["trudna", "Trudne"]
            ])
          )
    }
    ${
      rateOn()
        ? grp(
            "Ocena",
            chips(
              "fminr",
              any("fminr", [
                ["3.5", "★ 3,5+"],
                ["4", "★ 4+"],
                ["4.5", "★ 4,5+"]
              ])
            )
          )
        : ""
    }
    <div class="mfl">${row("ctry", "Kraj", chips("fcountry"))}${row(
      "wx",
      W ? "Pogoda i śnieg" : "Pogoda",
      ["fwd", "fwx", "fwc"]
        .concat(W ? "fws" : [])
        .map(id => chips(id))
        .join("")
    )}${
      lst
        ? row(
            "sort",
            "Kolejność",
            chips(
              "fsort",
              opt("fsort")
                .filter(o => o.value !== "_w")
                .map(o => [o.value, o.textContent.trim()])
            ) + chips("fwsort")
          )
        : ""
    }${row("more", "Więcej", (W ? chips("fminel") + chips("fgroup") : chips("fcat", kinds)) + chips("fminn") + chips("fminc"))}${
      lst
        ? ""
        : row(
            "view",
            "Warstwy mapy",
            layerThumbs(W && !m3m.on && !m3m.out) + `<button type="button" class="fc2 mfnm" id="mfnm">${tr("Pokazuj nazwy")}</button>`
          )
    }</div>
    <div class="mfgo"><button class="btn pri" id="mfok"></button></div></div>`;
  const box = document.querySelector("#acctov .mfm"),
    val = id => (id === "ht" ? fHt : id === "fview" ? viewVal() : $(id).value),
    paint = () => {
      const st = mineM() ? new Set(["yes", "plan"]) : stSet();
      box.querySelectorAll(".fchips").forEach(f => {
        const id = f.dataset.s;
        f.querySelectorAll("button").forEach(b => {
          const v = b.dataset.v,
            on = id === "st" ? (v ? st.has(v) : !st.size) : id === "hd" ? fHd.split(",").includes(v) : val(id) === v;
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", String(on));
        });
      });
      box.querySelectorAll(".mfr").forEach(r => {
        const L = [...r.querySelectorAll(".fchips")]
          .filter(f => {
            const id = f.dataset.s;
            return id !== "fwd" && id !== "fview" && f.querySelector(".on") && f.firstElementChild !== f.querySelector(".on");
          })
          .map(f => f.querySelector(".on").textContent);
        if (r.dataset.k === "view") L.push(r.querySelector(".fchips .on").textContent);
        r.querySelector(".mfh b").textContent = L.join(", ");
        r.classList.toggle("set", !!L.length && !(r.dataset.k === "view" && viewVal() === "n"));
      });
      $("mfok").textContent = tr("Pokaż") + " (" + cnt() + ")";
      $("mfclr").hidden = !(filtN() || (fStat !== "all" && fStat !== "mine") || fSort !== "c" || viewVal() !== "n");
      if ($("mfnm")) $("mfnm").classList.toggle("on", showNames);
    },
    redo = () => {
      renderList();
      mapRefresh();
      paint();
    };
  box.addEventListener("click", e => {
    const b = e.target.closest(".fchips button");
    if (!b) return;
    const id = b.parentElement.dataset.s,
      v = b.dataset.v;
    if (id === "st") {
      if (v && mineM()) setFStat("yes,plan");
      v ? stToggle(v) : stClear();
    } else if (id === "ht") fHt = v;
    else if (id === "hd") {
      const s = new Set(fHd.split(",").filter(Boolean));
      s.has(v) ? s.delete(v) : s.add(v);
      fHd = s.size === 3 ? "" : [...s].join(",");
    } else if (id === "fview") {
      setView(v);
      if (v === "m") return closeAccount();
    } else {
      $(id).value = v;
      $(id).dispatchEvent(new Event("change"));
    }
    redo();
  });
  box.querySelectorAll(".mfh").forEach(
    h =>
      (h.onclick = () => {
        const k = h.parentElement.dataset.k;
        MFO = MFO === k ? "" : k;
        box.querySelectorAll(".mfr").forEach(r => {
          const on = r.dataset.k === MFO;
          r.lastElementChild.hidden = !on;
          r.firstElementChild.setAttribute("aria-expanded", on);
        });
      })
  );
  $("mfclr").onclick = () => {
    if (viewVal() !== "n") setView("n");
    fSort = "c";
    $("fsort").value = "c";
    $("fwsort").value = "";
    mapInit.all();
    stPaint();
    redo();
  };
  $("mfok").onclick = closeAccount;
  if ($("mfnm"))
    $("mfnm").onclick = () => {
      $("znames").click();
      paint();
    };
  paint();
}

/* tryb znajomych: gdy mapa jest pusta, powiedz dlaczego */
function frHint() {
  if (!frMode || !dots.length || dots.some(d => d._show && !d._sel)) return;
  let hid = 0,
    flt = 0,
    mine = 0;
  dots.forEach(d => {
    const id = d.r.id,
      fc = frCat(id);
    if (fc) {
      if (frOff.has(fc)) hid++;
      else flt++;
    } else if (isVis(id) && friendsAt(id).length) mine++;
  });
  toast(
    flt
      ? "Filtry ukrywają miejsca znajomych (kliknij „Usuń filtry”)"
      : hid
        ? "Brak miejsc w włączonych kategoriach: włącz inne w legendzie"
        : mine
          ? "Znajomi byli tylko tam, gdzie Ty już byłeś"
          : "Znajomi nie mają tu jeszcze zaznaczonych miejsc"
  );
}
