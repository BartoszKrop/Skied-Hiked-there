/* ===== obrazy 9:16 do wrzucenia na TikToka (zima): sezon jako góry i odcisk tras ośrodka (opis: docs/ui.md, „Obrazy 9:16”) =====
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
function obrRow(c, cells, y) {
  const w = (OBR.R - OBR.L) / Math.max(3, cells.length);
  cells.forEach(([v, l], i) => {
    obrTxt(c, v, OBR.L + i * w, y, 104, w - 24);
    obrTxt(c, l, OBR.L + i * w, y + 46, 36, w - 24, { w: 600, f: OBR.F, c: "#dbe7fb" });
  });
}
/* las na pierwszym planie i adres aplikacji nad nim */
function obrFront(c, rnd, y) {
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
  if (y) wood(y, GR_C.w.front, 60, 22);
  wood(1650, "#234d86", 110, 13);
  wood(1775, GR_C.w.tree, 170, 9);
}
function obrBrand(c) {
  const un = !RO && store && store.prof && store.prof.username,
    w = obrTxt(c, "mountained.pl", OBR.L, 1502, 78, 600);
  if (un) obrTxt(c, "@" + un, OBR.L + w + 32, 1502, 40, OBR.R - OBR.L - w - 32, { w: 600, f: OBR.F, c: "#dbe7fb" });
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
    N = obrName(c, String(r.n).toUpperCase(), OBR.R - OBR.L),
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
