/* === eksport (GPX/KML), obrazki do udostępniania, karta konta === */
async function saveBlob(name, blob, msg) {
  try {
    const dl = await useCap("downloads");
    if (dl) {
      await dl.save({ filename: name, data: blob });
      if (msg) msg.textContent = "Zapisano ✓";
      return true;
    }
  } catch (e) {}
  try {
    const u = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = u;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    if (msg) msg.textContent = "Pobrano ✓";
    return true;
  } catch (e) {}
  if (msg) msg.textContent = "Nie udało się pobrać pliku.";
  return false;
}
const xmlEsc = t => String(t).replace(/[<>&"']/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]);
function markedList() {
  return R.filter(r => visits[r.id]).map(r => ({ r, v: visits[r.id] }));
}
function noteFor(r, v) {
  const parts = [v.s === "v" ? "Byłem" : "Planuję" + (v.pr ? " (priorytet " + v.pr + ")" : "")];
  if (v.s === "v") {
    if (v.t) parts.push("tier " + v.t);
    if (v.r) parts.push(v.r + "/5");
    if (v.stays.length) parts.push("wizyty: " + v.stays.map(x => fmtYM(x.y, x.m)).join(", "));
  }
  if (v.n) parts.push(v.n);
  return parts.join(" · ");
}
function exportGPX() {
  const w = markedList()
    .map(
      ({ r, v }) =>
        `<wpt lat="${r.y}" lon="${r.x}"><name>${xmlEsc(r.n)}</name><desc>${xmlEsc(noteFor(r, v))}</desc><type>${v.s === "v" ? "visited" : "planned"}</type></wpt>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Mountained" xmlns="http://www.topografix.com/GPX/1/1">\n${w}\n</gpx>`;
}
function exportKML() {
  const pm = markedList()
    .map(
      ({ r, v }) =>
        `<Placemark><name>${xmlEsc(r.n)}</name><description>${xmlEsc(noteFor(r, v))}</description><styleUrl>#${v.s}</styleUrl><Point><coordinates>${r.x},${r.y},0</coordinates></Point></Placemark>`
    )
    .join("\n");
  const st = (id, col) => `<Style id="${id}"><IconStyle><color>${col}</color><scale>1.1</scale></IconStyle></Style>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Mountained</name>${st("v", "ff8ae038")}${st("p", "ff5cc6ff")}\n${pm}\n</Document></kml>`;
}
function periodOptions() {
  const ys = new Set();
  R.forEach(r => {
    if (isVis(r.id))
      visits[r.id].stays.forEach(x => {
        if (+x.y) ys.add(+x.y);
      });
  });
  const out = [],
    all = [...ys].sort((a, b) => b - a);
  if (MODE === "w") {
    const seas = new Set();
    R.forEach(r => {
      if (isVis(r.id))
        visits[r.id].stays.forEach(x => {
          const y = +x.y,
            m = +x.m;
          if (!y) return;
          seas.add(m && m >= 7 ? y : m ? y - 1 : y - 1);
        });
    });
    [...seas]
      .sort((a, b) => b - a)
      .forEach(y =>
        out.push({
          v: "s" + y,
          label: "Sezon " + y + "/" + String(y + 1).slice(2),
          test: x => {
            const yy = +x.y,
              m = +x.m;
            return m ? (yy === y && m >= 7) || (yy === y + 1 && m < 7) : yy === y + 1;
          }
        })
      );
  }
  all.forEach(y => out.push({ v: "y" + y, label: "Rok " + y, test: x => +x.y === y }));
  return out;
}
function periodData(per) {
  const places = R.filter(r => isVis(r.id) && visits[r.id].stays.some(per.test));
  const cs = new Set();
  places.forEach(r => r.c.split(",").forEach(c => cs.add(c)));
  const stays = places.reduce((a, r) => a + visits[r.id].stays.filter(per.test).length, 0);
  const days = places.reduce((a, r) => a + visits[r.id].stays.filter(per.test).reduce((q, x) => q + (+x.d || 0), 0), 0);
  const skied = places.reduce((a, r) => a + visits[r.id].stays.filter(per.test).reduce((q, x) => q + (+x.km || 0), 0), 0);
  return {
    places,
    countries: cs,
    stays,
    days,
    kmSki: skied > 0,
    km: skied > 0 ? skied : places.reduce((a, r) => a + r.k, 0),
    vm: Math.max(0, ...places.map(r => Math.max(0, ...visits[r.id].stays.filter(per.test).map(x => +x.vm || 0)))),
    route: MODE === "w" ? routeOrder(places.map(r => ({ r, stays: visits[r.id].stays.filter(per.test) }))) : null
  };
}
let GEO = null,
  GEOP = null,
  LANDR = null,
  mapFitted = false;
function decodeTopo(t) {
  const k = t.transform || { scale: [1, 1], translate: [0, 0] };
  const arcs = t.arcs.map(a => {
    let x = 0,
      y = 0;
    return a.map(p => {
      x += p[0];
      y += p[1];
      return [x * k.scale[0] + k.translate[0], y * k.scale[1] + k.translate[1]];
    });
  });
  const ring = idx => {
    const out = [];
    idx.forEach(i => {
      const a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse();
      out.push(...(out.length ? a.slice(1) : a));
    });
    return out;
  };
  const rings = [];
  const obj = t.objects.countries || t.objects[Object.keys(t.objects)[0]];
  (obj.geometries || []).forEach((g, gi) => {
    const mk = r => {
      const q = ring(r);
      q.f = gi;
      return q;
    };
    if (g.type === "Polygon") g.arcs.forEach(r => rings.push(mk(r)));
    else if (g.type === "MultiPolygon") g.arcs.forEach(p => p.forEach(r => rings.push(mk(r))));
  });
  return rings;
}
function loadGeo() {
  if (GEO) return Promise.resolve(GEO);
  if (LANDR) return Promise.resolve(LANDR);
  if (GEOP) return GEOP;
  /* najpierw obrysy mapy SVG (te same co na niej), zapasowo z world-atlas */
  GEOP = Promise.race([landNeed(), new Promise(r => setTimeout(r, 6000))])
    .then(l => l || loadTopo())
    .then(g => {
      if (!g) GEOP = null;
      return g;
    });
  return GEOP;
}
function loadTopo() {
  return new Promise(res => {
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null,
      to = setTimeout(() => {
        try {
          ac && ac.abort();
        } catch (e) {}
        res(null);
      }, 12000);
    const us = [
      "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json",
      "https://unpkg.com/world-atlas@2/countries-50m.json",
      "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
    ];
    let i = 0;
    const go = () => {
      if (i >= us.length) {
        clearTimeout(to);
        res(null);
        return;
      }
      fetch(us[i++], ac ? { signal: ac.signal } : {})
        .then(r => r.json())
        .then(j => {
          clearTimeout(to);
          GEO = decodeTopo(j);
          res(GEO);
        })
        .catch(() => {
          if (ac && ac.signal.aborted) return;
          go();
        });
    };
    go();
  });
}
const inRing = (rg, x, y) => {
  let ins = false;
  for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) {
    const a = rg[i],
      b = rg[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) ins = !ins;
  }
  return ins;
};
function drawMapPanel(c, pts, PX, PY, PW, PH, rad, opt) {
  opt = opt || {};
  const pal = opt.pal || {
    land: "rgba(255,255,255,.085)",
    line: "rgba(255,255,255,.32)",
    hit: "rgba(56,224,160,.2)",
    hitl: "rgba(56,224,160,.75)",
    glow: "rgba(56,224,160,.3)",
    dot: "#38e0a0"
  };
  c.fillStyle = "rgba(255,255,255,.05)";
  c.beginPath();
  c.roundRect(PX, PY, PW, PH, 26);
  c.fill();
  if (!pts.length) return;
  const xs = pts.map(r => px(r.x)),
    ys = pts.map(r => py(r.y));
  let x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  const pad = Math.max(opt.pad || 0.9, (x1 - x0) * 0.12, (y1 - y0) * 0.12);
  x0 -= pad;
  x1 += pad;
  y0 -= pad * 0.9;
  y1 += pad * 0.9;
  const sc = Math.min((PW - 40) / (x1 - x0), (PH - 40) / (y1 - y0)),
    ox = PX + (PW - (x1 - x0) * sc) / 2,
    oy = PY + (PH - (y1 - y0) * sc) / 2;
  const TX = x => ox + (x - x0) * sc,
    TY = y => oy + (y - y0) * sc;
  c.save();
  c.beginPath();
  c.roundRect(PX, PY, PW, PH, 26);
  c.clip();
  const lx0 = (PX - ox) / sc / COS + x0 / COS,
    lx1 = (PX + PW - ox) / sc / COS + x0 / COS,
    la0 = -((PY + PH - oy) / sc + y0),
    la1 = -((PY - oy) / sc + y0);
  const GG = GEO || opt.land || LANDR;
  if (GG) {
    c.lineWidth = 1.6;
    c.lineJoin = "round";
    const hit = new Set(),
      bb = new Map();
    GG.forEach(rg => {
      let a = 1e9,
        b = -1e9,
        d = 1e9,
        e = -1e9;
      for (const p of rg) {
        if (p[0] < a) a = p[0];
        if (p[0] > b) b = p[0];
        if (p[1] < d) d = p[1];
        if (p[1] > e) e = p[1];
      }
      bb.set(rg, [a, b, d, e]);
    });
    if (GEO || opt.land)
      pts.forEach(r => {
        for (const rg of GG) {
          const q = bb.get(rg);
          if (rg.f !== undefined && !hit.has(rg.f) && r.x >= q[0] && r.x <= q[1] && r.y >= q[2] && r.y <= q[3] && inRing(rg, r.x, r.y)) {
            hit.add(rg.f);
            break;
          }
        }
      });
    GG.forEach(rg => {
      const q = bb.get(rg),
        h = rg.f !== undefined && hit.has(rg.f);
      if (q[1] < lx0 || q[0] > lx1 || q[3] < la0 || q[2] > la1) return;
      c.fillStyle = h ? pal.hit : pal.land;
      c.strokeStyle = h ? pal.hitl : pal.line;
      c.beginPath();
      rg.forEach((p, i) => {
        const X = TX(px(p[0])),
          Y = TY(py(p[1]));
        if (i) c.lineTo(X, Y);
        else c.moveTo(X, Y);
      });
      c.closePath();
      c.fill();
      c.stroke();
    });
  } else {
    const span = Math.max(lx1 - lx0, la1 - la0),
      st = span > 60 ? 10 : span > 25 ? 5 : span > 10 ? 2 : 1;
    c.strokeStyle = "rgba(255,255,255,.09)";
    c.lineWidth = 1.5;
    c.font = `500 18px Barlow, system-ui, sans-serif`;
    c.fillStyle = "rgba(255,255,255,.35)";
    for (let lo = Math.ceil(lx0 / st) * st; lo <= lx1; lo += st) {
      const X = TX(px(lo));
      c.beginPath();
      c.moveTo(X, PY);
      c.lineTo(X, PY + PH);
      c.stroke();
      c.fillText(lo + "°", X + 4, PY + PH - 12);
    }
    for (let la = Math.ceil(la0 / st) * st; la <= la1; la += st) {
      const Y = TY(py(la));
      c.beginPath();
      c.moveTo(PX, Y);
      c.lineTo(PX + PW, Y);
      c.stroke();
      c.fillText(la + "°", PX + 8, Y - 4);
    }
  }
  if (opt.route && opt.route.length > 1) {
    /* strzałki w kolejności wizyt */
    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";
    for (let i = 1; i < opt.route.length; i++) {
      const a = opt.route[i - 1].r,
        b = opt.route[i].r,
        ax = TX(px(a.x)),
        ay = TY(py(a.y)),
        bx = TX(px(b.x)),
        by = TY(py(b.y)),
        d = Math.hypot(bx - ax, by - ay);
      if (d < rad * 3 + 14) continue;
      const ux = (bx - ax) / d,
        uy = (by - ay) / d,
        sx = ax + ux * (rad + 8),
        sy = ay + uy * (rad + 8),
        ex = bx - ux * (rad + 10),
        ey = by - uy * (rad + 10);
      c.strokeStyle = "rgba(90,209,255,.9)";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(ex, ey);
      c.stroke();
      c.fillStyle = "#5ad1ff";
      c.beginPath();
      c.moveTo(ex + ux * 6, ey + uy * 6);
      c.lineTo(ex - ux * 16 - uy * 10, ey - uy * 16 + ux * 10);
      c.lineTo(ex - ux * 16 + uy * 10, ey - uy * 16 - ux * 10);
      c.closePath();
      c.fill();
    }
    c.restore();
  }
  pts.forEach(r => {
    const X = TX(px(r.x)),
      Y = TY(py(r.y));
    c.fillStyle = pal.glow;
    c.beginPath();
    c.arc(X, Y, rad * 2, 0, 7);
    c.fill();
    c.fillStyle = pal.dot;
    c.strokeStyle = "#fff";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(X, Y, rad, 0, 7);
    c.fill();
    c.stroke();
  });
  if (opt.labels) {
    const F2 = "Barlow, system-ui, -apple-system, 'Segoe UI', sans-serif",
      fs = pts.length > 40 ? 19 : pts.length > 22 ? 22 : 26,
      dots = pts.map(r => ({ x: TX(px(r.x)), y: TY(py(r.y)) })),
      boxes = [];
    c.font = `700 ${fs}px ${F2}`;
    c.textAlign = "left";
    c.lineJoin = "round";
    const hit = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
    pts
      .map((r, i) => ({ r, i }))
      .sort((a, b) => b.r.k - a.r.k)
      .slice(0, 70)
      .forEach(({ r, i }) => {
        let n = sname(r)
          .split(/\s[-–]\s|\s?\(|\s?\/|,/)[0]
          .trim();
        if (n.length > 20) n = n.slice(0, 19) + "…";
        if (!n) return;
        const w = c.measureText(n).width,
          X = dots[i].x,
          Y = dots[i].y,
          g = rad + 7;
        const cand = [
          [X + g, Y - fs * 0.5],
          [X - g - w, Y - fs * 0.5],
          [X - w / 2, Y - g - fs - 2],
          [X - w / 2, Y + g],
          [X + g, Y - fs * 1.4],
          [X + g, Y + 2]
        ];
        for (const [bx, by] of cand) {
          const bx0 = [bx - 2, by - 1, w + 4, fs + 4];
          if (bx0[0] < PX + 8 || bx0[0] + bx0[2] > PX + PW - 8 || bx0[1] < PY + 8 || bx0[1] + bx0[3] > PY + PH - 8) continue;
          if (
            boxes.some(b => hit(b, bx0)) ||
            dots.some((d, k) => k !== i && d.x > bx0[0] - rad && d.x < bx0[0] + bx0[2] + rad && d.y > bx0[1] - rad && d.y < bx0[1] + bx0[3] + rad)
          )
            continue;
          boxes.push(bx0);
          c.strokeStyle = "rgba(6,12,24,.9)";
          c.lineWidth = 6;
          c.strokeText(n, bx, by + fs * 0.85);
          c.fillStyle = "#fff";
          c.fillText(n, bx, by + fs * 0.85);
          break;
        }
      });
  }
  c.restore();
}
function shareCanvasBase(kind, per) {
  const W = MODE === "w",
    S = stats(),
    cv = document.createElement("canvas");
  cv.width = 1080;
  cv.height = 1350;
  const c = cv.getContext("2d"),
    F = "Barlow, system-ui, -apple-system, 'Segoe UI', sans-serif";
  const g = c.createLinearGradient(0, 0, 0, 1350);
  if (W) {
    g.addColorStop(0, "#14305a");
    g.addColorStop(1, "#070d19");
  } else {
    g.addColorStop(0, "#3b2a1c");
    g.addColorStop(1, "#15110c");
  }
  c.fillStyle = g;
  c.fillRect(0, 0, 1080, 1350);
  const acc = W ? "#5ac4ff" : "#d2a679",
    FD = "Barlow Condensed, Arial Narrow, sans-serif";
  c.textAlign = "left";
  c.fillStyle = "#fff";
  {
    const ttl = (per ? tr(per.label) : tr(W ? "Moje ośrodki narciarskie" : "Moje górskie szlaki")).toUpperCase();
    let fs = 72;
    do {
      c.font = `800 ${fs}px ${FD}`;
      fs -= 2;
    } while (c.measureText(ttl).width > 960 && fs > 30);
    c.fillText(ttl, 60, 108);
  }
  c.fillStyle = acc;
  c.font = `700 32px ${FD}`;
  c.fillText(W ? "SKIED THERE  ·  ❄️" : "HIKED THERE  ·  ☀️", 60, 152);
  const PD = per ? periodData(per) : null;
  const st = PD
    ? W
      ? [
          [PD.places.length, "ośrodków"],
          PD.days > 0 ? [PD.days, "dni na nartach"] : [PD.stays, "wizyt"],
          ...(PD.kmSki ? [[Math.round(PD.km), "km przejechane"]] : []),
          ...(PD.vm > 0 ? [[Math.round(PD.vm), "km/h max"]] : []),
          [PD.countries.size, "krajów"]
        ].slice(0, 4)
      : [
          [PD.places.length, "miejsc"],
          [PD.countries.size, "krajów"]
        ]
    : W
      ? [
          [S.n, "ośrodków"],
          [S.countries.size, "krajów"],
          [Math.round(S.km), S.kmSki ? "km przejechane" : "km tras"],
          S.days > 0 ? [S.days, "dni na nartach"] : [S.stays, "wizyt"]
        ]
      : [
          [S.n, "miejsc"],
          [S.countries.size, "krajów"],
          [S.hikes, "szlaków"]
        ];
  st.forEach((x, i) => {
    const tw = (960 - (st.length - 1) * 15) / st.length,
      px0 = 60 + i * (tw + 15);
    c.fillStyle = "rgba(255,255,255,.07)";
    c.beginPath();
    c.roundRect(px0, 190, tw, 130, 22);
    c.fill();
    c.fillStyle = acc;
    c.font = `800 66px ${FD}`;
    c.fillText(String(x[0]), px0 + 22, 262);
    c.fillStyle = "#9db0d0";
    c.font = `500 24px ${F}`;
    const f = {
      ośrodków: ["ośrodek", "ośrodki"],
      krajów: ["kraj", "kraje"],
      miejsc: ["miejsce", "miejsca"],
      szlaków: ["szlak", "szlaki"],
      wizyt: ["wizyta", "wizyty"],
      "dni na nartach": ["dzień na nartach", "dni na nartach"]
    }[x[1]];
    c.fillText(tr(f ? plur(x[0], ...f, x[1]) : x[1]), px0 + 22, 295); // „1 kraj”, „2 kraje”
  });
  const vis = R.filter(r => isVis(r.id));
  if (kind === "ranking") {
    const rows = TIERS.map(([t, gr]) => ({
      t,
      col: (gr.match(/#[0-9a-f]{6}/i) || ["#ccc"])[0],
      a: vis.filter(r => visits[r.id].t === t).sort((x, y) => (visits[y.id].r || 0) - (visits[x.id].r || 0) || y.k - x.k)
    }));
    const any = rows.some(r => r.a.length);
    if (!any) {
      c.fillStyle = "#cdd8ee";
      c.font = `500 30px ${F}`;
      c.fillText(tr("Ułóż miejsca w zakładce Tier lista, a pojawią się tutaj."), 60, 420);
    } else
      rows.forEach((row, i) => {
        const y0 = 350 + i * 190;
        c.fillStyle = row.col;
        c.beginPath();
        c.roundRect(60, y0, 120, 170, 22);
        c.fill();
        c.fillStyle = "#0b1626";
        c.font = `800 72px ${F}`;
        c.textAlign = "center";
        c.fillText(row.t, 120, y0 + 108);
        c.textAlign = "left";
        c.fillStyle = "rgba(255,255,255,.06)";
        c.beginPath();
        c.roundRect(196, y0, 824, 170, 22);
        c.fill();
        c.fillStyle = "#e8f0ff";
        c.font = `600 27px ${F}`;
        let line = "",
          ly = y0 + 44,
          lines = 0,
          shown = 0;
        for (const r of row.a) {
          const s = sname(r),
            nm = s.length > 26 ? s.slice(0, 25) + "…" : s;
          const t = line ? line + "  ·  " + nm : nm;
          if (c.measureText(t).width > 780) {
            if (lines >= 3) break;
            c.fillText(line, 216, ly);
            ly += 38;
            lines++;
            line = nm;
          } else line = t;
          shown++;
        }
        if (lines < 4 && line) c.fillText(line, 216, ly);
        if (shown < row.a.length) {
          c.fillStyle = acc;
          c.fillText("+" + (row.a.length - shown), 960, y0 + 150);
        }
      });
  } else {
    const pts = kind === "period" ? PD.places : vis;
    if (!pts.length) {
      c.fillStyle = "rgba(255,255,255,.05)";
      c.beginPath();
      c.roundRect(60, 350, 960, 880, 26);
      c.fill();
      c.fillStyle = "#cdd8ee";
      c.font = `500 30px ${F}`;
      c.fillText(
        kind === "period" ? tr(W ? "Brak wizyt w tym okresie." : "Brak miejsc w tym okresie.") : tr("Oznacz miejsca, a pojawią się tutaj na mapie."),
        100,
        420
      );
    } else {
      const RT = kind === "period" && PD.route && PD.route.length > 1 ? PD.route : null;
      drawMapPanel(c, pts, 60, 350, 960, 770, 11, { labels: true, route: RT });
      if (RT) {
        const show = RT.length > 8 ? RT.slice(0, 7) : RT;
        c.textBaseline = "alphabetic";
        show.forEach((it, i) => {
          const X = 60 + Math.floor(i / 4) * 490,
            Y = 1152 + (i % 4) * 34;
          c.fillStyle = acc;
          c.font = `700 21px ${F}`;
          c.fillText(it.lab, X, Y);
          let nm = sname(it.r)
            .split(/\s[-–]\s|\s?\(|\s?\/|,/)[0]
            .trim();
          c.font = `600 23px ${F}`;
          while (nm.length > 3 && c.measureText(nm).width > 330) nm = nm.slice(0, -2) + "…";
          c.fillStyle = "#e8f0ff";
          c.fillText(nm, X + 118, Y);
        });
        if (RT.length > 8) {
          c.fillStyle = "#8ea3c6";
          c.font = `600 22px ${F}`;
          c.fillText("+" + (RT.length - 7) + " " + tr("ośrodków"), 60 + 490 + 118, 1152 + 3 * 34);
        }
      }
      const cc = {};
      pts.forEach(r => {
        const k = r.c.split(",")[0];
        cc[k] = (cc[k] || 0) + 1;
      });
      const ks = Object.keys(cc).sort((a, b) => cc[b] - cc[a] || a.localeCompare(b)),
        top = ks.length > 8 ? ks.slice(0, 7) : ks,
        EM = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
      if (!RT)
        top.forEach((k, i) => {
          const X = 60 + (i % 4) * 242,
            Y = 1134 + Math.floor(i / 4) * 62;
          c.fillStyle = "rgba(255,255,255,.07)";
          c.beginPath();
          c.roundRect(X, Y, 228, 52, 16);
          c.fill();
          c.font = `34px ${EM}`;
          c.fillStyle = "#fff";
          c.fillText(flag(k), X + 12, Y + 39);
          let nm = cname(k);
          if (nm.length > 11) nm = nm.slice(0, 10) + "…";
          c.font = `600 23px ${F}`;
          c.fillStyle = "#e8f0ff";
          c.fillText(nm, X + 62, Y + 35);
          c.textAlign = "right";
          c.font = `800 28px ${FD}`;
          c.fillStyle = acc;
          c.fillText(String(cc[k]), X + 214, Y + 36);
          c.textAlign = "left";
        });
      if (!RT && ks.length > 8) {
        const i = 7,
          X = 60 + (i % 4) * 242,
          Y = 1134 + 62;
        c.fillStyle = "rgba(255,255,255,.04)";
        c.beginPath();
        c.roundRect(X, Y, 228, 52, 16);
        c.fill();
        c.font = `700 24px ${F}`;
        c.fillStyle = acc;
        c.fillText("+" + (ks.length - 7) + " " + tr("krajów"), X + 20, Y + 35);
      }
    }
    if (!(kind === "period" && PD.route && PD.route.length > 1)) {
      c.fillStyle = "#38e0a0";
      c.beginPath();
      c.arc(80, 1264, 9, 0, 7);
      c.fill();
      c.fillStyle = "#cdd8ee";
      c.font = `500 24px ${F}`;
      c.fillText(tr("byłem") + " · " + pts.length, 100, 1272);
    }
  }
  {
    const un = store && store.prof && store.prof.username,
      url = location.protocol.indexOf("http") === 0 ? location.host + location.pathname.replace(/\/$/, "") : "bartoszkrop.github.io/Skied-Hiked-there";
    c.fillStyle = "rgba(255,255,255,.12)";
    c.fillRect(60, 1284, 960, 2);
    c.textAlign = "left";
    c.fillStyle = acc;
    c.font = `800 34px ${FD}`;
    c.fillText("MOUNTAINED" + (un ? "  ·  @" + un : ""), 60, 1324);
    c.textAlign = "right";
    c.fillStyle = "#8ea3c6";
    c.font = `500 22px ${F}`;
    c.fillText(url, 1020, 1322);
    c.textAlign = "left";
  }
  return cv;
}
function shareCanvas(kind, per, tall) {
  const base = shareCanvasBase(kind, per);
  if (!tall) return base;
  const W = MODE === "w",
    FD = "Barlow Condensed, Arial Narrow, sans-serif",
    cv = document.createElement("canvas");
  cv.width = 1080;
  cv.height = 1920;
  const c = cv.getContext("2d"),
    F = "Barlow, system-ui, -apple-system, 'Segoe UI', sans-serif";
  const g = c.createLinearGradient(0, 0, 0, 1920);
  const c0 = W ? "#14305a" : "#3b2a1c",
    c1 = W ? "#070d19" : "#15110c";
  g.addColorStop(0, c0);
  g.addColorStop(285 / 1920, c0);
  g.addColorStop(1635 / 1920, c1);
  g.addColorStop(1, c1);
  c.fillStyle = g;
  c.fillRect(0, 0, 1080, 1920);
  c.drawImage(base, 0, 285);
  const url = location.protocol.indexOf("http") === 0 ? location.host + location.pathname.replace(/\/$/, "") : "bartoszkrop.github.io/Skied-Hiked-there",
    un = store && store.prof && store.prof.username;
  c.textAlign = "center";
  c.fillStyle = "#fff";
  c.font = `800 56px ${FD}`;
  c.fillText(tr("Zrób swoją mapę").toUpperCase(), 540, 1700);
  c.fillStyle = W ? "#5ac4ff" : "#d2a679";
  c.font = `700 38px ${F}`;
  c.fillText(url, 540, 1760);
  if (un) {
    c.fillStyle = "#9db3d8";
    c.font = `600 30px ${F}`;
    c.fillText("@" + un, 540, 1810);
  }
  c.textAlign = "left";
  return cv;
}
/* zakładki nad obrazem: te same dane, inny rysunek */
const SHTAB = [
  [
    ["gory", "Góry"],
    ["rok3", "3D"],
    ["period", "Mapa"]
  ],
  [
    ["m3", "3D"],
    ["odcisk", "Trasy"]
  ],
  [
    ["trip3", "3D"],
    ["trip", "Okładka"]
  ],
  [
    ["rok", "Góry"],
    ["kolekcja", "Kolekcja"],
    ["mapa", "Mapa"]
  ]
];
/* kind: "gory" i "period" (Staty, ten sam sezon jako góry albo mapa), "odcisk" (per = ośrodek) */
async function openShare(kind, per) {
  const no = (openShare.no = (openShare.no || 0) + 1);
  try {
    await Promise.all([
      document.fonts.load('800 40px "Barlow Condensed"', "aąłśż0"),
      document.fonts.load('700 30px "Barlow Condensed"', "aąłśż0"),
      document.fonts.load("700 26px Barlow", "aąłśż0"),
      document.fonts.load("600 26px Barlow", "aąłśż0"),
      document.fonts.load("500 22px Barlow", "aąłśż0")
    ]);
  } catch (e) {}
  let ov = $("shareov");
  if (!ov) {
    ov = document.createElement("div");
    ov.id = "shareov";
    document.body.append(ov);
  }
  const shut = () => {
      ov.style.display = "none";
      openShare.no++;
      document.removeEventListener("keydown", esc2);
    },
    esc2 = e => {
      if (e.key === "Escape") shut();
    };
  ov._x = shut;
  if ((kind === "map" || kind === "period") && !GEO && !LANDR) {
    ov.innerHTML = `<div style="width:min(420px,86vw);padding:30px">${skel(5)}</div>`;
    ov.style.display = "flex";
    await loadGeo();
  }
  const own = {
    gory: obrGory,
    odcisk: obrOdcisk,
    trip: obrTrip,
    m3: obrM3,
    trip3: obrTrip3,
    rok3: () => obrRok3(),
    rok: obrRok,
    kolekcja: obrKolekcja,
    mapa: obrMapa
  }[kind];
  let cv = null;
  if (kind === "m3" || kind === "rok3" || kind === "trip3") {
    ov.innerHTML = `<div class="shwait" role="status"><span class="shsp"></span>${tr("Rysuję góry…")}</div>`;
    ov.style.display = "flex";
    ov.onclick = shut;
    try {
      cv = await own(per);
    } catch (e) {}
    if (no !== openShare.no) return;
    if (!cv) {
      toast(tr("Nie udało się wczytać gór w 3D"));
      /* zamiast pustego okna zwykły obraz, jeśli jest */
      if (kind === "rok3") return openShare("gory", per);
      if (kind === "trip3") return openShare("trip", per);
      return per.i == null && (await odcGet(per.r)) ? openShare("odcisk", per.r) : shut();
    }
  } else cv = own ? await own(per) : shareCanvas(kind, per, true);
  if (!cv || no !== openShare.no) return;
  ov.innerHTML = "";
  const gr = SHTAB.find(g => g.some(x => x[0] === kind)),
    tabs = gr && o3ok() && !(kind === "m3" && per.i != null) ? gr : gr && gr !== SHTAB[1] ? gr.filter(x => x[0] !== "rok3") : null;
  if (tabs && !RO && (gr !== SHTAB[2] || trip3dOne(per))) {
    const sg = document.createElement("div");
    sg.className = "seg big";
    sg.innerHTML = tabs.map(([k, l]) => `<button type="button" class="${k === kind ? "on" : ""}" aria-pressed="${k === kind}">${tr(l)}</button>`).join("");
    const rr = kind === "m3" ? per.r : per;
    [...sg.children].forEach((b, i) => (b.onclick = () => tabs[i][0] !== kind && openShare(tabs[i][0], tabs[i][0] === "m3" ? { r: rr } : rr)));
    ov.append(sg);
  }
  ov.append(cv);
  const row = document.createElement("div");
  row.className = "shrow";
  const sv = Object.assign(document.createElement("button"), { className: "btn pri", textContent: "Pobierz 9:16 (TikTok)" }),
    sq = Object.assign(document.createElement("button"), { className: "btn", textContent: "Pobierz 4:5" }),
    cl = Object.assign(document.createElement("button"), { className: "btn", textContent: "Zamknij" });
  const msg = document.createElement("div");
  msg.className = "small";
  sv.onclick = () =>
    cv.toBlob(
      b =>
        saveBlob(
          "mountained-" +
            (kind === "trip" || kind === "trip3"
              ? "wyjazd"
              : kind === "odcisk"
                ? "osrodek"
                : kind === "m3"
                  ? "gory-3d"
                  : kind === "rok3"
                    ? "rok-3d"
                    : kind === "gory"
                      ? "sezon"
                      : kind === "rok" || kind === "kolekcja" || kind === "mapa"
                        ? "lato-" + kind
                        : kind) +
            "-9x16.png",
          b,
          msg
        ),
      "image/png"
    );
  sq.onclick = () => shareCanvas(kind, per, false).toBlob(b => saveBlob("mountained-" + kind + "-4x5.png", b, msg), "image/png");
  cl.onclick = shut;
  ov.onclick = e => {
    if (e.target === ov) shut();
  };
  document.removeEventListener("keydown", ov._esc);
  document.addEventListener("keydown", (ov._esc = esc2));
  const x = Object.assign(document.createElement("button"), { className: "btn", id: "shx", textContent: "✕", title: "Zamknij" });
  x.setAttribute("aria-label", "Zamknij");
  x.onclick = shut;
  row.append(sv, ...(own ? [] : [sq]), cl);
  ov.append(row, msg, x);
  ov.style.display = "flex";
}
