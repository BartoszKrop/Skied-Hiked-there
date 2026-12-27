/* ===== obrazy 9:16 do wrzucenia na TikToka: zimą sezon jako góry i odcisk tras ośrodka, latem góry roku, kolekcja i jasna mapa (opis: docs/ui.md, „Obrazy 9:16”) =====
   Treść mieści się w polu x 64–940, y 170–1510: niżej i po prawej TikTok kładzie opis i przyciski. */
const OBR = {
  W: 1080,
  H: 1920,
  L: 64,
  R: 940,
  FD: "Barlow Condensed, Arial Narrow, sans-serif",
  F: "Barlow, system-ui, -apple-system, 'Segoe UI', sans-serif"
};
function obrNew(seed) {
  const cv = document.createElement("canvas");
  cv.width = OBR.W;
  cv.height = OBR.H;
  let q = seed % 2147483646 || 7;
  return { cv, c: cv.getContext("2d"), rnd: () => (q = (q * 16807) % 2147483647) / 2147483647 };
}
/* tekst zmniejszany, aż zmieści się w szerokości; zwraca szerokość */
function obrTxt(c, t, x, y, size, max, o = {}) {
  let s = size;
  do c.font = `${o.w || 800} ${s}px ${o.f || OBR.FD}`;
  while (c.measureText(t).width > max && (s -= 2) > 20);
  c.fillStyle = o.c || "#fff";
  c.textAlign = o.a || "left";
  c.fillText(t, x, y);
  c.textAlign = "left";
  return c.measureText(t).width;
}
/* nazwa w najwyżej trzech wierszach, możliwie duża */
function obrName(c, t, max) {
  /* łącznik zostaje na końcu wiersza, „St.” przy swoim słowie */
  const words = t
    .replace(/\s*\/\s*/g, "\u00a0/ ")
    .replace(/\s+([-–])\s+/g, "\u00a0$1 ")
    .replace(/\bST\. /g, "ST.\u00a0")
    .split(/ +/);
  for (let s = 150; ; s -= 4) {
    c.font = `800 ${s}px ${OBR.FD}`;
    const L = [""];
    words.forEach(w => {
      const n = L[L.length - 1] ? L[L.length - 1] + " " + w : w;
      if (L[L.length - 1] && c.measureText(n).width > max) L.push(w);
      else L[L.length - 1] = n;
    });
    if (s <= 44 || (L.length <= (s > 110 ? 2 : 3) && L.every(l => c.measureText(l).width <= max))) return { s, L };
  }
}
/* rząd liczb: [[liczba, podpis], …] */
function obrRow(c, cells, y, col = "#dbe7fb") {
  const w = (OBR.R - OBR.L) / Math.max(3, cells.length);
  cells.forEach(([v, l], i) => {
    obrTxt(c, v, OBR.L + i * w, y, 104, w - 24);
    obrTxt(c, l, OBR.L + i * w, y + 46, 36, w - 24, { w: 600, f: OBR.F, c: col });
  });
}
/* las na pierwszym planie i adres aplikacji nad nim */
function obrFront(c, rnd, y, k = [GR_C.w.front, "#234d86", GR_C.w.tree]) {
  const wood = (y0, col, k, n) => {
    const p = rnd() * 6,
      hill = x => y0 + 16 * Math.sin(x / 150 + p) + 8 * Math.sin(x / 60 + p);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, OBR.H);
    for (let x = 0; x <= OBR.W; x += 20) c.lineTo(x, hill(x));
    c.lineTo(OBR.W, OBR.H);
    c.fill();
    for (let i = 0; i < n; i++) {
      const x = ((i + rnd()) / n) * OBR.W,
        h = k * (0.7 + rnd() * 0.6),
        b = hill(x) + 12;
      c.beginPath();
      [0, 0.28, 0.56].forEach((t, j) => {
        const r = h * (0.15 + j * 0.06);
        c.moveTo(x, b - h + h * t);
        c.lineTo(x + r, b - h + h * (t + 0.4));
        c.lineTo(x - r, b - h + h * (t + 0.4));
      });
      c.fill();
    }
  };
  if (y) wood(y, k[0], 60, 22);
  wood(1650, k[1], 110, 13);
  wood(1775, k[2], 170, 9);
}
function obrBrand(c, col = "#fff", col2 = "#dbe7fb") {
  const un = !RO && store && store.prof && store.prof.username,
    w = obrTxt(c, "mountained.pl", OBR.L, 1502, 78, 600, { c: col });
  if (un) obrTxt(c, "@" + un, OBR.L + w + 32, 1502, 40, OBR.R - OBR.L - w - 32, { w: 600, f: OBR.F, c: col2 });
}
const obrImg = svg =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });

/* sezon jako góry: dane z STM (Staty → Moje), szczyt = sezon; najwyżej 10 kolejnych sezonów razem z wybranym */
async function obrGory(per) {
  const { SE, sel } = STM,
    at = STM.list.findIndex(x => x.k === sel),
    from = Math.max(0, Math.min(at, STM.list.length - 10)),
    L = STM.list.slice(from, from + 10),
    o = SE[sel],
    n = Object.keys(o.p).length,
    PD = periodData(per),
    { cv, c, rnd } = obrNew(sel),
    k = OBR.W / 390,
    H = 568;
  let svg = granSvg(
    L.map(x => ({ v: x.val, t: x.peak })),
    { m: "w", W: 390, H, top: 338, seed: 4, pw: OBR.R / k }
  );
  const pk = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.-]+)"/g)].map(m => [m[1] * k, (+m[2] + 7) * k]);
  svg = svg.replace(/<text[\s\S]*?<\/text>/g, "").replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${OBR.W}" height="${Math.round(H * k)}" `);
  c.drawImage(await obrImg(svg), 0, 0, OBR.W, H * k);
  c.fillStyle = GR_C.w.front;
  c.fillRect(0, Math.floor(H * k) - 2, OBR.W, OBR.H);
  /* gładki pas pod podpisami sezonów, żeby śnieg nie wchodził pod litery */
  c.beginPath();
  c.moveTo(0, 1500);
  for (let x = 0; x <= OBR.W; x += 20) c.lineTo(x, 1342 + 10 * Math.sin(x / 130));
  c.lineTo(OBR.W, 1500);
  c.fill();
  obrFront(c, rnd, 0);
  /* podpisy: liczba nad szczytem, sezon pod górą, wybrany na biało i z chorągiewką */
  const step = OBR.R / L.length;
  L.forEach((x, i) => {
    const on = x.k === sel,
      [X, Y] = pk[i],
      t = tr(x.peak),
      fs = Math.min(on ? 76 : 54, step * 0.6);
    if (on) {
      c.fillStyle = "#fff";
      c.fillRect(X - 3, Y - 62, 6, 66);
      c.fillStyle = "#ff6b4a";
      c.beginPath();
      c.moveTo(X + 3, Y - 62);
      c.lineTo(X + 48, Y - 46);
      c.lineTo(X + 3, Y - 30);
      c.fill();
    }
    obrTxt(c, t, X, Y - (on ? 78 : 16), fs, step - 6, { a: "center" });
    const ls = Math.min(46, step * 0.37);
    c.font = `800 ${ls}px ${OBR.FD}`;
    const pw = c.measureText(x.lab).width + ls * 0.5,
      cx = Math.max(pw / 2 + 8, step * (i + 0.5));
    if (on) {
      c.fillStyle = "#fff";
      c.beginPath();
      c.roundRect(cx - pw / 2, 1392 - ls * 0.85, pw, ls * 1.7, ls);
      c.fill();
    }
    obrTxt(c, x.lab, cx, 1392 + ls * 0.34, ls, step - 8, { a: "center", c: on ? "#14305f" : "#fff" });
  });
  /* liczby sezonu: tylko wpisane */
  const kmN = Math.round(o.km),
    vm = Math.round(PD.vm);
  obrTxt(c, tr("sezon").toUpperCase() + " " + sel + "/" + String(sel + 1).slice(2), OBR.L, 236, 72, 876);
  const big = o.d || n,
    w = obrTxt(c, big.toLocaleString("pl-PL"), OBR.L - 6, 500, 330, 520);
  obrTxt(c, tr(o.d ? (o.d === 1 ? "dzień na nartach" : "dni na nartach") : plur(n, "ośrodek", "ośrodki", "ośrodków")), OBR.L + w + 24, 500, 76, 852 - w);
  obrRow(
    c,
    [
      o.d ? [String(n), tr(plur(n, "ośrodek", "ośrodki", "ośrodków"))] : null,
      kmN ? [kmN.toLocaleString("pl-PL"), "km"] : null,
      vm ? [String(vm), tr("km/h max")] : null,
      !kmN || !vm ? [String(o.n), tr(plur(o.n, "wyjazd", "wyjazdy", "wyjazdów"))] : null
    ]
      .filter(Boolean)
      .slice(0, 3),
    642
  );
  obrBrand(c);
  return cv;
}

/* ----- lato: trzy obrazy z roku wybranego w Staty → Moje (dane z STM.YE) ----- */
function rokDane(y) {
  const o = STM.YE[y] || { p: {}, c: [], km: 0 },
    P = R.filter(r => r.id in o.p),
    C = (o.c || []).map(({ r, i }) => {
      const h = r.hikes[i],
        v = visits[r.id] || {};
      return { r, h, v: hikeNameHgt(h), s: (v.hr || {})[i] || 0, d: (v.hd || {})[i] || "" };
    });
  return { P, C, cs: new Set(P.flatMap(r => r.c.split(",").filter(Boolean))), km: Math.round(o.km) };
}
/* nazwa celu bez wysokości w nawiasie albo na końcu */
const celNazwa = h =>
  tr(h.n)
    .replace(/\s*\(\d{3,4}\s?m\)/, "")
    .replace(/[\s,]+\d{3,4}\s?m$/, "")
    .trim();
/* nazwa w jednym albo dwóch wierszach, zależnie od szerokości */
function obrDwa(c, t, max, size) {
  c.font = `800 ${size}px ${OBR.FD}`;
  const w = t.split(/\s+/);
  if (w.length < 2 || c.measureText(t).width <= max) return [t];
  let best = null;
  for (let i = 1; i < w.length; i++) {
    const L = [w.slice(0, i).join(" "), w.slice(i).join(" ")],
      m = Math.max(...L.map(x => c.measureText(x).width));
    if (!best || m < best.m) best = { L, m };
  }
  return best.L;
}
const obrCien = (c, on) => {
  c.shadowColor = on ? "rgba(70,30,6,.5)" : "transparent";
  c.shadowBlur = on ? 14 : 0;
};
const obrLiczby = (D, n) => ({
  cele: tr(plur(n, "cel", "cele", "celów")),
  miejsca: tr(plur(D.P.length, "miejsce", "miejsca", "miejsc")),
  kraje: tr(plur(D.cs.size, "kraj", "kraje", "krajów"))
});
/* letnie góry: do pięciu najwyższych zdobytych celów w prawdziwej wysokości; liczby tylko z nazw (hikeNameHgt) */
async function obrRok(y) {
  await hgtLoad();
  const D = rokDane(y),
    { cv, c, rnd } = obrNew(y),
    k = OBR.W / 390,
    H = 568,
    named = D.C.filter(x => x.v).sort((a, b) => b.v - a.v),
    top5 = (named.length ? named : D.C.map(x => ({ ...x, h0: hikeHgt(x.r, x.h) })).sort((a, b) => b.h0 - a.h0)).slice(0, 5),
    L = top5.length > 2 ? [3, 1, 0, 2, 4].map(i => top5[i]).filter(Boolean) : top5;
  let svg = granSvg(
    L.map(x => ({ v: x.v || x.h0 || 900, t: "·" })),
    { m: "s", W: 390, H, top: 338, seed: 4, pw: OBR.R / k, las: 1500 }
  );
  const pk = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.-]+)"/g)].map(m => [m[1] * k, (+m[2] + 7) * k]);
  svg = svg.replace(/<text[\s\S]*?<\/text>/g, "").replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${OBR.W}" height="${Math.round(H * k)}" `);
  c.drawImage(await obrImg(svg), 0, 0, OBR.W, H * k);
  c.fillStyle = GR_C.s.front;
  c.fillRect(0, Math.floor(H * k) - 2, OBR.W, OBR.H);
  obrFront(c, rnd, 0, [GR_C.s.front, "#185737", GR_C.s.tree]);
  const step = OBR.R / Math.max(1, L.length);
  obrCien(c, true);
  L.forEach((x, i) => {
    if (!x.v || !pk[i]) return;
    const max = step - 8,
      X = Math.max(pk[i][0], max / 2 + 14) /* skrajny podpis nie wychodzi poza obraz */,
      Y = pk[i][1],
      fs = Math.min(52, step * 0.4),
      lines = obrDwa(c, celNazwa(x.h), max, fs);
    obrTxt(c, x.v + " m", X, Y - 22, 38, max, { a: "center", w: 700, c: "#fff6e0" });
    lines.forEach((l, j) => obrTxt(c, l, X, Y - 74 - (lines.length - 1 - j) * fs, fs, max, { a: "center" }));
  });
  const n = D.C.length,
    T = obrLiczby(D, n);
  obrTxt(c, (tr("lato") + " " + y).toUpperCase(), OBR.L, 236, 72, 876);
  const w = obrTxt(c, String(n || D.P.length), OBR.L - 6, 500, 330, 520);
  obrTxt(c, n ? T.cele : T.miejsca, OBR.L + w + 24, 500, 76, 852 - w);
  obrRow(
    c,
    [
      n ? [String(D.P.length), T.miejsca] : null,
      [String(D.cs.size), T.kraje],
      D.km ? [String(D.km), "km"] : named.length ? [named[0].v + " m", tr("najwyżej")] : null
    ].filter(Boolean),
    642,
    "#fff"
  );
  obrCien(c, false);
  obrBrand(c, "#fff", "#e6f4ea");
  return cv;
}
/* kolekcja: każdy zdobyty cel to znaczek z własnym rysunkiem, puste pola czekają na następne; powyżej 12 zostają najwyżej ocenione */
async function obrKolekcja(y) {
  await hgtLoad();
  const D = rokDane(y),
    { cv, c } = obrNew(y),
    n = D.C.length,
    L =
      n > 12
        ? D.C.slice()
            .sort((a, b) => b.s - a.s || b.v - a.v)
            .slice(0, 11)
        : D.C.slice().sort((a, b) => a.d.localeCompare(b.d)),
    g = c.createLinearGradient(0, 0, 0, OBR.H),
    S = 204,
    col = (OBR.R - OBR.L) / 3,
    box = i => [OBR.L + (i % 3) * col + (col - S) / 2, 392 + Math.floor(i / 3) * 264],
    rama = (x, y) => {
      c.beginPath();
      c.roundRect(x, y, S, S, 30);
    };
  g.addColorStop(0, "#1f6a43");
  g.addColorStop(1, "#0d3320");
  c.fillStyle = g;
  c.fillRect(0, 0, OBR.W, OBR.H);
  obrTxt(c, (tr("Kolekcja") + " " + y).toUpperCase(), OBR.L, 250, 110, 876);
  obrTxt(c, n + " " + obrLiczby(D, n).cele, OBR.L, 326, 56, 876, { c: "#ffd27a" });
  for (let i = 0; i < 12; i++) {
    const [x, yy] = box(i),
      it = L[i];
    if (it) {
      const img = await obrImg(punktSvg(it.r, it.h).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" `));
      c.save();
      rama(x, yy);
      c.clip();
      c.drawImage(img, x, yy, S, S);
      c.restore();
      c.strokeStyle = "rgba(255,255,255,.85)";
      c.lineWidth = 5;
      rama(x, yy);
      c.stroke();
      obrTxt(c, celNazwa(it.h), x + S / 2, yy + S + 40, 34, col - 16, { a: "center", w: 700 });
    } else if (n > 12 && i === 11) {
      c.fillStyle = "rgba(255,255,255,.14)";
      rama(x, yy);
      c.fill();
      obrTxt(c, "+" + (n - 11), x + S / 2, yy + S / 2 + 32, 92, S - 20, { a: "center" });
    } else {
      c.save();
      rama(x, yy);
      c.clip();
      c.strokeStyle = "rgba(255,255,255,.12)";
      c.lineWidth = 3;
      for (let d = -S; d < S; d += 26) {
        c.beginPath();
        c.moveTo(x + d, yy + S);
        c.lineTo(x + d + S, yy);
        c.stroke();
      }
      c.restore();
      c.setLineDash([14, 12]);
      c.strokeStyle = "rgba(255,255,255,.4)";
      c.lineWidth = 3;
      rama(x, yy);
      c.stroke();
      c.setLineDash([]);
    }
  }
  obrBrand(c, "#fff", "#e6f4ea");
  return cv;
}
/* kontury krajów z kodami (countries.json) */
let ctryP = null;
const ctryGet = () =>
  (ctryP ||= fetch(window.CTRY_URL)
    .then(r => r.json())
    .catch(() => ((ctryP = null), {})));
/* jasna mapa: kraje w tle (odwiedzone ciemniejsze), przybliżenie do odwiedzonych miejsc, duże nazwy */
async function obrMapa(y) {
  const D = rokDane(y),
    G = await ctryGet(),
    { cv, c } = obrNew(y),
    ink = "#3b2a1c",
    PY = 420,
    PH = 1010;
  if (!D.P.length) return null;
  c.fillStyle = "#f6e8cf";
  c.fillRect(0, 0, OBR.W, OBR.H);
  const land =
      (await Promise.race([loadGeo(), new Promise(r => setTimeout(r, 3000))])) ||
      [] /* cały ląd w tle (bez sieci zostają kraje z countries.json, czyli z bazy) */,
    lat = D.P.map(r => r.y),
    cos = Math.cos((((Math.min(...lat) + Math.max(...lat)) / 2) * Math.PI) / 180),
    xs = D.P.map(r => r.x * cos),
    ys = lat.map(v => -v),
    wx = Math.max(Math.max(...xs) - Math.min(...xs), 1.2),
    wy = Math.max(Math.max(...ys) - Math.min(...ys), 1.2),
    sc = Math.min((OBR.R - OBR.L - 200) / wx, (PH - 200) / wy),
    mx = (Math.min(...xs) + Math.max(...xs)) / 2,
    my = (Math.min(...ys) + Math.max(...ys)) / 2,
    TX = x => (OBR.L + OBR.R) / 2 + (x * cos - mx) * sc,
    TY = v => PY + PH / 2 + (-v - my) * sc;
  c.save();
  c.beginPath();
  c.rect(0, PY, OBR.W, PH);
  c.clip();
  c.lineJoin = "round";
  c.lineWidth = 3;
  c.strokeStyle = "#f6e8cf";
  const obrys = (ring, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    ring.forEach(([x, v], i) => (i ? c.lineTo(TX(x), TY(v)) : c.moveTo(TX(x), TY(v))));
    c.closePath();
    c.fill();
    c.stroke();
  };
  land.forEach(ring => obrys(ring, "#eacf9f"));
  Object.entries(G).forEach(([code, polys]) => polys.forEach(pg => obrys(pg[0], D.cs.has(code) ? "#d9a96c" : "#eacf9f")));
  const dots = D.P.map(r => ({ r, x: TX(r.x), y: TY(r.y), n: D.C.filter(q => q.r === r).length }));
  dots.forEach(d => {
    c.fillStyle = "#b4532a";
    c.strokeStyle = "#fff";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(d.x, d.y, 13, 0, 7);
    c.fill();
    c.stroke();
  });
  /* nazwy: najpierw miejsca z największą liczbą celów; nazwa, która by na coś weszła, odpada */
  const zajete = [],
    wchodzi = b =>
      b[0] < 24 ||
      b[0] + b[2] > OBR.W - 24 ||
      zajete.some(z => b[0] < z[0] + z[2] && b[0] + b[2] > z[0] && b[1] < z[1] + z[3] && b[1] + b[3] > z[1]) ||
      dots.some(d => d.x > b[0] - 10 && d.x < b[0] + b[2] + 10 && d.y > b[1] - 10 && d.y < b[1] + b[3] + 10);
  c.font = `800 38px ${OBR.FD}`;
  dots
    .slice()
    .sort((a, b) => b.n - a.n)
    .forEach(d => {
      const t = sname(d.r)
          .split(/\s[-–]\s|\s?\(|\s?\/|,/)[0]
          .trim(),
        w = c.measureText(t).width,
        b = [
          [d.x + 20, d.y - 20],
          [d.x - 20 - w, d.y - 20],
          [d.x - w / 2, d.y - 56],
          [d.x - w / 2, d.y + 18]
        ]
          .map(([x, v]) => [x, v, w, 40])
          .find(q => !wchodzi(q));
      if (!b) return;
      zajete.push(b);
      c.lineWidth = 8;
      c.strokeStyle = "#f6e8cf";
      c.strokeText(t, b[0], b[1] + 32);
      c.fillStyle = ink;
      c.fillText(t, b[0], b[1] + 32);
    });
  c.restore();
  const T = obrLiczby(D, D.C.length);
  obrTxt(c, (tr("lato") + " " + y).toUpperCase(), OBR.L, 236, 110, 876, { c: ink });
  obrTxt(c, `${D.P.length} ${T.miejsca} · ${D.cs.size} ${T.kraje}`, OBR.L, 326, 64, 876, { c: "#b4532a" });
  obrBrand(c, ink, "#6d5238");
  return cv;
}

/* prostokąt zajęty przez trasy odcisku (ścieżki „M x y l dx dy dx dy…”) */
function obrBox(P) {
  let a = 1e9,
    b = 1e9,
    p = -1e9,
    q = -1e9;
  P.forEach(([, d]) =>
    d.split("M").forEach(t => {
      const n = (t.match(/-?[\d.]+/g) || []).map(Number);
      let x = 0,
        y = 0;
      for (let i = 0; i + 1 < n.length; i += 2) {
        x += n[i];
        y += n[i + 1];
        a = Math.min(a, x);
        p = Math.max(p, x);
        b = Math.min(b, y);
        q = Math.max(q, y);
      }
    })
  );
  return [a, b, Math.max(1, p - a), Math.max(1, q - b)];
}

/* odcisk ośrodka na śnieżnym stoku; liczby tylko z wizyt użytkownika */
async function obrOdcisk(r) {
  const P = await odcGet(r),
    v = visits[r.id],
    { cv, c, rnd } = obrNew(parseInt(String(r.id).slice(0, 7), 16) || 7),
    { W } = OBR,
    grad = (y1, y2, L) => {
      const g = c.createLinearGradient(0, y1, 0, y2);
      L.forEach((x, i) => g.addColorStop(i / (L.length - 1), x));
      return g;
    };
  if (!P || !v) return null;
  const cc = String(r.c || "")
      .split(",")
      .map(k => tr(cname(k)))
      .join(", "),
    N = obrName(c, sname(r).toUpperCase(), OBR.R - OBR.L),
    ny = 246 + N.s * 0.86,
    yb = ny + (N.L.length - 1) * N.s * 0.96, // ostatni wiersz nazwy
    top = Math.max(560, yb + 120); // górna krawędź stoku
  c.fillStyle = grad(0, top + 160, GR_C.w.sky);
  c.fillRect(0, 0, W, OBR.H);
  c.fillStyle = "#fff";
  for (let i = 0; i < 42; i++) {
    c.globalAlpha = 0.35 + rnd() * 0.4;
    c.beginPath();
    c.arc(rnd() * W, rnd() * 520, 1.6 + rnd() * 2, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  /* łamana grań od lewej do prawej przez podane punkty */
  const ridge = (pts, jag, fill) => {
    c.beginPath();
    c.moveTo(-10, OBR.H);
    pts.forEach(([x, y], i) => {
      if (i) {
        const [a, b] = pts[i - 1];
        for (let t = 1; t < 6; t++) c.lineTo(a + ((x - a) * (t + rnd() * 0.5 - 0.25)) / 6, b + ((y - b) * t) / 6 + (rnd() - 0.5) * jag);
      }
      c.lineTo(x, y);
    });
    c.lineTo(W + 10, OBR.H);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  const far = (y, a, n) => Array.from({ length: n + 1 }, (_, i) => [-10 + ((W + 20) * i) / n, y + (i % 2 ? -a : a) * (0.4 + rnd() * 0.6)]);
  GR_C.w.far.forEach(([col, op], i) => {
    c.globalAlpha = op;
    ridge(far(top + 10 + i * 45, 55, 9 + i * 2), 22, col);
  });
  c.globalAlpha = 1;
  ridge(
    [
      [-10, top + 190],
      [170, top + 95],
      [300, top + 120],
      [500, top],
      [650, top + 75],
      [800, top + 40],
      [W + 10, top + 180]
    ],
    20,
    grad(top, 1400, ["#ffe6d8", "#eaf3ff", "#dbe9fb"])
  );
  const sum = f => v.stays.reduce((a, x) => a + (+x[f] || 0), 0),
    d = sum("d"),
    km = Math.round(sum("km")),
    vm = Math.round(Math.max(0, ...v.stays.map(x => +x.vm || 0))),
    ns = v.stays.length,
    cells = [
      d ? [String(d), tr(d === 1 ? "dzień na nartach" : "dni na nartach")] : ns ? [String(ns), tr(plur(ns, "wizyta", "wizyty", "wizyt"))] : null,
      km ? [km.toLocaleString("pl-PL"), "km"] : null,
      vm ? [String(vm), tr("km/h max")] : null
    ].filter(Boolean),
    wood = cells.length ? 1226 : 1360;
  /* trasy możliwie duże na stoku: biała otoczka i kolory trudności, czarne jako granat */
  const [bx, by, bw, bh] = obrBox(P),
    y0 = top + 125,
    yh = wood - 60 - y0,
    S = Math.min(800 / bw, yh / bh, 6);
  c.save();
  c.translate(502 - (bx + bw / 2) * S, y0 + yh / 2 - (by + bh / 2) * S);
  c.scale(S, S);
  c.lineCap = c.lineJoin = "round";
  const paths = P.map(([k, d]) => [k, new Path2D(d)]);
  c.lineWidth = 15 / S;
  c.strokeStyle = "#fff";
  paths.forEach(p => c.stroke(p[1]));
  c.lineWidth = 8 / S;
  paths.forEach(([k, p]) => {
    c.strokeStyle = ["#1f9a55", "#1f6fd6", "#dc3a34", "#14233f", "#8396b0"][k] || "#8396b0";
    c.stroke(p);
  });
  c.restore();
  obrTxt(c, cc, OBR.L, 214, 46, 876, { w: 600, f: OBR.F, c: "#dbe7fb" });
  c.font = `800 ${N.s}px ${OBR.FD}`;
  c.fillStyle = "#fff";
  N.L.forEach((l, i) => c.fillText(l, OBR.L - 3, ny + i * N.s * 0.96));
  obrFront(c, rnd, wood);
  obrRow(c, cells, 1348);
  obrTxt(c, "© OpenStreetMap", OBR.R, 1444, 28, 400, { a: "right", w: 600, f: OBR.F, c: "#dbe7fb" }); /* trasy z danych OSM (ODbL) */
  obrBrand(c);
  return cv;
}
/* karta ośrodka: „Udostępnij” przy wizytach, tylko gdy ośrodek ma odcisk */
async function obrBtn(r, v) {
  const add = $("saddstay");
  if (!add || MODE !== "w" || RO || !v || v.s !== "v") return;
  const od = await odcGet(r);
  if ((!od && !o3ok()) || !add.isConnected || $("sobr")) return;
  const b = document.createElement("button");
  b.id = "sobr";
  b.className = "btn sm";
  b.type = "button";
  b.innerHTML = `${IC.ext}<span>${tr("Udostępnij")}</span>`;
  b.onclick = () => (o3ok() ? openShare("m3", { r }) : openShare("odcisk", r));
  add.before(b);
}
