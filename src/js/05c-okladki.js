/* === okładki wyjazdów: osobne sceny na zimę i lato, każda w czterech porach dnia (opis: docs/ui.md, „Okładki wyjazdów”) ===
   Scena = funkcja z OKW / OKS; rysuje w układzie W × 220. Górne ~95 px po lewej zostaje na nazwę, dolne 40 px to ziemia pod znaczkami. */
const PORY = { s: "Świt", d: "Dzień", z: "Zachód", n: "Noc" };
/* niebo od góry, mgła (kolor dali), barwa światła i jej siła, siła mgły; dk = ciemny napis */
const NIEBO = {
  w: {
    s: { sky: ["#c3cdec", "#e6cfe0", "#fde3cd"], haze: "#e3cfdf", mul: "#f1dbe8", k: 0.55, hz: 0.75, dk: 1 },
    d: { sky: ["#1b5ba8", "#3f86d0", "#b4dbf5"], haze: "#a9cff0", mul: "#ffffff", k: 0, hz: 0.7 },
    z: { sky: ["#43326f", "#b0608f", "#fbb083"], haze: "#c98aa5", mul: "#f7c3b4", k: 0.62, hz: 0.62 },
    n: { sky: ["#0b1836", "#1a3160", "#456299"], haze: "#2f4a80", mul: "#4f6fae", k: 0.86, hz: 0.72 }
  },
  s: {
    s: { sky: ["#d3d2ee", "#f3cfd4", "#fdeacb"], haze: "#ecd3d6", mul: "#ffe0d4", k: 0.45, hz: 0.78, dk: 1 },
    d: { sky: ["#8ecbf0", "#c0e4f5", "#eef7ee"], haze: "#cfe6ea", mul: "#ffffff", k: 0, hz: 0.72, dk: 1 },
    z: { sky: ["#ef8650", "#f9b36c", "#ffe0a8"], haze: "#f2bd8c", mul: "#ffc08a", k: 0.55, hz: 0.66, dk: 1 },
    n: { sky: ["#0d1b36", "#1c3a5e", "#4a7390"], haze: "#2b4d6b", mul: "#3f6388", k: 0.84, hz: 0.7 }
  }
};
const hexN = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)),
  hexS = a =>
    "#" +
    a
      .map(v =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, "0")
      )
      .join(""),
  hexMix = (a, b, t) => ((x, y) => hexS(x.map((v, i) => v + (y[i] - v) * t)))(hexN(a), hexN(b));
/* kolor w świetle danej pory; d: 0 pierwszy plan … 1 dal */
const poraKol =
  P =>
  (c, d = 0) => {
    const m = hexN(P.mul),
      x = hexN(c);
    return hexMix(hexMix(c, hexS(x.map((v, i) => (v * m[i]) / 255)), P.k), P.haze, d * P.hz);
  };
/* słońce, księżyc i gwiazdy; x, y = środek tarczy */
function poraNiebo(p, m, W, H, rnd, x, y) {
  const f = v => Math.round(v * 10) / 10;
  if (p === "n") {
    let s = "";
    for (let i = 0; i < W / 11; i++)
      s += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H * 0.5)}" r="${f(0.5 + rnd() * 0.9)}" fill="#fff" opacity="${f(0.35 + rnd() * 0.55)}"/>`;
    return s + `<path d="M${f(x + 5)} ${f(y - 15)}a16 16 0 1 0 11 22a13 13 0 0 1-11-22z" fill="#fff3cf"/>`;
  }
  const c = p === "z" ? "#fff0c4" : "#fffbe8",
    r = p === "d" ? 15 : 18;
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${r * 1.75}" fill="${c}" opacity=".28"/><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}"/>`;
}
function okTlo(o) {
  const { W, H = 220, m, p } = o,
    P = NIEBO[m][p],
    C = poraKol(P),
    id = "ok" + ++grN,
    noc = p === "n",
    f = v => Math.round(v * 10) / 10,
    pt = L => L.map(c => f(c[0]) + " " + f(c[1])).join("L");
  let q = (o.seed || 7) % 2147483646 || 7;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 3; i++) rnd();
  let out = "",
    defs = "";
  const add = s => (out += s),
    poly = (L, c, x = "") => add(`<path d="M${pt(L)}z" fill="${c}"${x}/>`),
    grad = (a, y1, y2) => {
      const g = id + "g" + defs.length;
      defs += `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}">${a.map((c, i) => `<stop offset="${f((100 * i) / (a.length - 1))}%" stop-color="${c}"/>`).join("")}</linearGradient>`;
      return `url(#${g})`;
    },
    jag = (a, b, k, z = 0.2) => {
      if (!k) return [b];
      const t = 0.36 + rnd() * 0.28,
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        c = [a[0] + dx * t, Math.max(a[1] + dy * t + (rnd() - 0.45) * Math.hypot(dx, dy) * z, Math.min(a[1], b[1]) + 1.5)];
      return [...jag(a, c, k - 1, z), ...jag(c, b, k - 1, z)];
    },
    fala = (y, a, l, ph) => x => y + a * Math.sin(x / l + ph) + a * 0.45 * Math.sin(x / (l * 0.43) + ph * 2.1),
    /* wzgórze: pełna barwa od linii do dołu */
    stok = (fn, c) => {
      const L = [];
      for (let x = -4; x <= W + 8; x += 8) L.push([x, fn(x)]);
      poly([[-4, H], ...L, [W + 8, H]], c);
    },
    /* góra z jasnym i ciemnym bokiem; cz: jaka część od wierzchołka jest biała (0 = nic) */
    gora = (x, y, l, r, base, lit, dark, o2 = {}) => {
      const A = [x, y],
        L = [x - l, base],
        R2 = [x + r, base],
        up = jag(L, A, 4, o2.z || 0.16),
        dn = jag(A, R2, 4, o2.z || 0.16),
        h = base - y,
        sp = [];
      for (let k = 0, sx = x, sy = y; k < 7; k++) sp.push([(sx += (k % 2 ? 0.1 : -0.055) * r * (0.6 + rnd() * 0.8) + 0.02 * r), (sy += h / 7)]);
      poly([L, ...up, ...dn], lit);
      poly([A, ...dn, ...sp.slice().reverse()], dark);
      if (o2.cz) {
        const yc = y + h * o2.cz,
          cut = S => S.filter(z => z[1] < yc),
          a = cut(up),
          b = cut(dn),
          xl = a.length ? a[0][0] : x,
          xr = b.length ? b[b.length - 1][0] : x,
          zz = (x1, x2, n) =>
            Array.from({ length: n }, (_, i) => [x1 + ((x2 - x1) * (i + 0.5)) / n, yc + (i % 2 ? -1 : 1) * h * o2.cz * (0.16 + rnd() * 0.16)]);
        const xs = (sp.find(z => z[1] > yc) || sp[6])[0];
        poly([...a, A, ...zz(xs, xl, 4)], o2.sn);
        poly([A, ...b, ...zz(xr, xs, 4), ...sp.filter(z => z[1] < yc).reverse()], o2.sd);
      }
    },
    swierk = (x, y, s) =>
      `M${f(x)} ${f(y - 23 * s)}l${pt([[4.6 * s, 8 * s]])}h${f(-1.9 * s)}l${pt([[3.7 * s, 6.6 * s]])}h${f(-1.9 * s)}l${pt([[3.6 * s, 7.4 * s]])}h${f(-16.2 * s)}l${pt([[3.6 * s, -7.4 * s]])}h${f(-1.9 * s)}l${pt([[3.7 * s, -6.6 * s]])}h${f(-1.9 * s)}z`,
    /* las: gęstość = co ile px drzewo; omija przedziały wolne [[x1, x2]] */
    las = (fn, co, s1, s2, c, wolne = []) => {
      let d = "";
      for (let x = -6 + rnd() * co; x < W + 6; x += co * (0.35 + rnd() * 1.3)) {
        const s = s1 + rnd() * (s2 - s1);
        if (!wolne.some(z => x > z[0] - 8 * s && x < z[1] + 8 * s)) d += swierk(x, fn(x) + 2, s);
      }
      add(`<path d="${d}" fill="${c}"/>`);
    },
    swiatlo = noc ? "#ffd27a" : p === "z" ? "#ffe1a0" : "#fff1c4",
    /* domek: x, y = środek podstawy */
    dom = (x, y, s, sciana, dach, o2 = {}) => {
      const w = 11 * s,
        h = 9 * s,
        r = 8 * s;
      add(
        `<path d="M${f(x - w)} ${f(y)}v${f(-h)}h${f(2 * w)}v${f(h)}z" fill="${sciana}"/><path d="M${f(x - w - 3 * s)} ${f(y - h + 0.6)}L${f(x)} ${f(y - h - r)}L${f(x + w + 3 * s)} ${f(y - h + 0.6)}z" fill="${dach}"/>` +
          (o2.bez
            ? ""
            : `<path d="M${f(x - 6.4 * s)} ${f(y - h * 0.72)}h${f(4.4 * s)}v${f(4 * s)}h${f(-4.4 * s)}zM${f(x + 2 * s)} ${f(y - h * 0.72)}h${f(4.4 * s)}v${f(4 * s)}h${f(-4.4 * s)}z" fill="${noc || o2.on ? "#ffd27a" : swiatlo}"/>`)
      );
    },
    kosciol = (x, y, s, sciana, dach) => {
      dom(x - 10 * s, y, s, sciana, dach, { bez: 1 });
      add(
        `<path d="M${f(x - 1 * s)} ${f(y)}v${f(-25 * s)}h${f(9 * s)}v${f(25 * s)}z" fill="${sciana}"/><path d="M${f(x - 2.4 * s)} ${f(y - 25 * s)}L${f(x + 3.5 * s)} ${f(y - 49 * s)}L${f(x + 9.4 * s)} ${f(y - 25 * s)}z" fill="${dach}"/><path d="M${f(x + 1.8 * s)} ${f(y - 20 * s)}h${f(3.4 * s)}v${f(5.4 * s)}h${f(-3.4 * s)}z" fill="${noc ? "#ffd27a" : C("#6d7f92")}"/>`
      );
    },
    chmura = (x, y, s, op = 0.8) =>
      noc ||
      add(
        `<path transform="translate(${f(x)} ${f(y)}) scale(${s})" d="M0 0a5 5 0 0 1 4-10a8 8 0 0 1 15-3a7 7 0 0 1 11 4a5 5 0 0 1 6 9z" fill="${p === "z" ? "#ffe9d2" : "#fff"}" opacity="${op}"/>`
      ),
    dal = (y, a, d, c) => {
      const L = [[-6, y]];
      for (let x = -6; x < W + 6;) L.push([(x += 20 * (0.6 + rnd() * 0.9)), y + (rnd() - 0.5) * a]);
      poly([[-6, H], ...L, [W + 12, H]], C(c, d));
    };
  const tlo = (sx = 0.8, sy = 62) => add(`<rect width="${W}" height="${H}" fill="${grad(P.sky, 0, H * 0.78)}"/>` + poraNiebo(p, m, W, H, rnd, W * sx, sy));
  const svg = () => `<svg class="gran" aria-hidden="true" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><defs>${defs}</defs>${out}</svg>`;
  return { W, H, m, p, noc, P, C, f, pt, rnd, add, poly, grad, jag, fala, stok, gora, swierk, las, dom, kosciol, chmura, dal, tlo, svg, swiatlo };
}
/* skalna turnia o płaskim, poszarpanym szczycie (Dolomity) */
function okTurnia(g, x, w, top, base, lit, dark, snieg) {
  const { rnd, poly, add, f } = g,
    n = 2 + Math.round(w / 22),
    T = Array.from({ length: n + 1 }, (_, i) => [
      x - w / 2 + (w * (i + (i && i < n ? (rnd() - 0.5) * 0.4 : 0))) / n,
      top + rnd() * w * 0.32 + Math.abs(i - n * 0.42) * w * 0.07
    ]),
    c = T[Math.round(n * 0.6)];
  const zab = [];
  T.forEach((t, i) => {
    zab.push(t);
    if (i < n) zab.push([(t[0] + T[i + 1][0]) / 2, Math.max(t[1], T[i + 1][1]) + 1 + rnd() * 4]);
  });
  poly([[x - w * 0.6, base], ...zab, [x + w * 0.6, base]], lit);
  poly([c, ...zab.filter(z => z[0] > c[0]), [x + w * 0.6, base], [c[0] + w * 0.08, base], [c[0] - w * 0.05, (c[1] + base) / 2]], dark);
  if (snieg)
    for (let i = 0; i < 4; i++) {
      const y = top + (base - top) * (0.28 + i * 0.17),
        a = x - w * (0.36 - rnd() * 0.12);
      add(`<path d="M${f(a)} ${f(y)}l${f(w * 0.3)} ${f(2.5)}l${f(-w * 0.22)} 1.5z" fill="${snieg}"/>`);
    }
}
/* tafla wody od y1 do y2, z odblaskami */
function okWoda(g, y1, y2, c1, c2, linie = 9) {
  const { add, f, W, rnd, grad } = g;
  add(`<rect x="0" y="${f(y1)}" width="${W}" height="${f(y2 - y1)}" fill="${grad([c1, c2], y1, y2)}"/>`);
  let d = "";
  for (let i = 0; i < (linie * W) / 390; i++) d += `M${f(rnd() * W)} ${f(y1 + 5 + rnd() * (y2 - y1 - 8))}h${f(14 + rnd() * 34)}`;
  add(`<path d="${d}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="${g.noc ? 0.22 : 0.5}"/>`);
}
const SN = { l: "#f8fbff", d: "#a9c6ea", r: "#8fb3de" }; /* śnieg: jasny, cień, głęboki cień */
const OKW = {
  alpy: [
    "Kolejka",
    g => {
      const { W, C, gora, stok, fala, las, add, f, tlo, chmura, dal } = g;
      tlo(0.86, 40);
      chmura(W * 0.56, 62, 1.2);
      dal(140, 26, 0.8, "#8fb3de");
      gora(W * 0.12, 122, 78, 70, 200, C(SN.l, 0.1), C(SN.d, 0.1));
      gora(W * 0.88, 100, 90, 80, 205, C(SN.l, 0.08), C(SN.d, 0.08));
      gora(W * 0.52, 78, 112, 104, 210, C(SN.l), C(SN.d));
      stok(fala(172, 6, 90, 1), C("#e9f3fd"));
      const y = x => 158 - (x / W) * 78;
      add(`<path d="M0 ${f(y(0))}L${W} ${f(y(W))}" stroke="${C("#31537f")}" stroke-width="1.6"/>`);
      [0.3, 0.55, 0.8].forEach(t => {
        const x = W * t;
        add(
          `<path d="M${f(x)} ${f(y(x))}v10" stroke="${C("#31537f")}" stroke-width="1.6"/><rect x="${f(x - 9)}" y="${f(y(x) + 9)}" width="18" height="14" rx="3.5" fill="${C("#e2483d")}"/><rect x="${f(x - 6)}" y="${f(y(x) + 12)}" width="12" height="5" rx="1" fill="${g.noc ? "#ffd27a" : C("#fbe3df")}"/>`
        );
      });
      const s = fala(193, 5, 60, 3);
      las(x => s(x), 22, 0.8, 1.25, C("#1d4a80"));
      stok(s, C("#3f7fc0"));
    }
  ],
  zermatt: [
    "Piramida",
    g => {
      const { W, C, gora, stok, fala, las, add, f, tlo, dal, poly, rnd, noc } = g,
        x = W * 0.66;
      tlo(0.9, 34);
      dal(150, 30, 0.75, "#7f9fce");
      gora(x, 30, 152, 128, 214, C(SN.l), C("#7f9fce"), { z: 0.12 });
      poly(
        [
          [x - 6, 48],
          [x - 34, 96],
          [x - 22, 116],
          [x - 44, 150],
          [x - 14, 122],
          [x - 20, 92]
        ],
        C(SN.d),
        ' opacity=".8"'
      );
      poly(
        [
          [x + 6, 70],
          [x - 4, 104],
          [x + 8, 140],
          [x + 14, 100]
        ],
        C(SN.d),
        ' opacity=".7"'
      );
      const s = fala(182, 6, 70, 2);
      las(s, 15, 0.7, 1.2, C("#17335f"));
      stok(s, C("#27508c"));
      for (let i = 0; i < (g.bezSwiatel ? 0 : 9); i++)
        add(`<circle cx="${f(W * (0.3 + rnd() * 0.42))}" cy="${f(194 + rnd() * 12)}" r="1.9" fill="${noc || g.p === "z" ? "#ffd27a" : C("#dfeafa")}"/>`);
    }
  ],
  dolomity: [
    "Dolomity",
    g => {
      const { W, C, stok, fala, las, tlo, dal, dom, poly, rnd } = g,
        a = C("#e8a184"),
        b = C("#8d5f7c");
      tlo(0.12, 118);
      dal(140, 22, 0.7, "#b08ba6");
      [
        [0.09, 58, 116],
        [0.4, 62, 92],
        [0.55, 50, 72],
        [0.68, 44, 98],
        [0.92, 74, 88]
      ].forEach(t => okTurnia(g, W * t[0], t[1], t[2], 190, a, b, C(SN.l)));
      for (let x = -20; x < W + 30; x += 54) {
        const y = 150 + rnd() * 14;
        poly(
          [
            [x - 42, 200],
            [x, y],
            [x + 46, 200]
          ],
          C(SN.l)
        );
        poly(
          [
            [x, y],
            [x + 46, 200],
            [x + 6, 200]
          ],
          C(SN.d)
        );
      }
      const s = fala(184, 4, 70, 1);
      las(s, 26, 0.7, 1.1, C("#38406f"), [[W * 0.42 - 24, W * 0.42 + 24]]);
      stok(s, C("#5d68a8"));
      dom(W * 0.42, 190, 1.2, C("#3d3357"), C(SN.l), { on: 1 });
    }
  ],
  beskidy: [
    "Zimowy las",
    g => {
      const { W, H, C, stok, fala, las, tlo, dom, add, f, rnd } = g;
      tlo(0.84, 44);
      [
        [112, 0.92, 0.45, 9],
        [134, 0.66, 0.65, 11],
        [156, 0.36, 0.95, 15]
      ].forEach(([y, d, s, co], i) => {
        const h = fala(y, 9, 74 + i * 9, i * 2 + 1);
        las(h, co, s * 0.7, s * 1.2, C("#24507a", d));
        stok(h, C("#e6eff9", d * 0.8));
      });
      const h = fala(188, 5, 60, 4),
        x = W * 0.44;
      las(h, 34, 1.5, 2.4, C("#143a5c"), [
        [x - 28, x + 28],
        [0, 60]
      ]);
      stok(h, C("#cfe0f2"));
      dom(x, 194, 1.5, C("#3b2f3a"), C(SN.l), { on: 1 });
      for (let i = 0; i < W / 9; i++)
        add(`<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(0.8 + rnd() * 1.8)}" fill="#fff" opacity="${f(0.45 + rnd() * 0.5)}"/>`);
    }
  ],
  wioska: [
    "Wioska",
    g => {
      const { W, C, gora, stok, fala, las, tlo, dom, kosciol, poly, rnd } = g;
      tlo(0.5, 58);
      gora(W * 0.62, 96, 110, 120, 200, C(SN.l, 0.45), C(SN.d, 0.45));
      const l = x => 84 + Math.pow(Math.max(0, x) / (W * 0.62), 0.8) * 108,
        r = x => 58 + Math.pow(Math.max(0, W - x) / (W * 0.5), 0.8) * 134;
      const p = fn => Array.from({ length: 26 }, (_, i) => [-4 + ((W + 8) * i) / 25, Math.min(214, fn(-4 + ((W + 8) * i) / 25))]);
      poly([[-4, 220], ...p(l), [W + 4, 220]], C("#dbe8f6", 0.15));
      las(x => (x < W * 0.4 ? l(x) + 10 + rnd() * 34 : 400), 8, 0.6, 1, C("#2b5a7d", 0.2));
      poly([[-4, 220], ...p(r), [W + 4, 220]], C("#edf4fc", 0.05));
      las(x => (x > W * 0.72 ? r(x) + 10 + rnd() * 40 : 400), 7, 0.7, 1.15, C("#1f4a6c", 0.08));
      const s = fala(188, 3, 80, 2),
        K = ["#c98b5a", "#e9d7bd", "#a8694a", "#d9b48a", "#8d5a44"];
      const cx = W * 0.5;
      [-104, -76, -20, 34, 64, 92].forEach((d, i) => dom(cx + d, 186 - (i % 2) * 5, 1 + (i % 3) * 0.16, C(K[i % 5]), C(SN.l), { on: g.p !== "d" }));
      kosciol(cx + 2, 187, 1.15, C("#f3ead9"), C("#5a6f8c"));
      [-122, 46, 114].forEach((d, i) => dom(cx + d, 199, 1.35, C(K[(i + 2) % 5]), C(SN.l), { on: 1 }));
      stok(x => s(x) + 10, C("#f1f7fe"));
    }
  ],
  lod: [
    "Zamarznięte jezioro",
    g => {
      const { W, C, gora, tlo, add, f, las, poly, rnd, grad, dal, swierk } = g,
        y = 148;
      tlo(0.72, 50);
      let gr = "";
      dal(124, 22, 0.7, "#8fa9d4");
      const S = [
        [0.3, 96, 84],
        [0.92, 84, 100],
        [0.62, 74, 96]
      ].map(t => [W * t[0], t[1], t[2]]);
      S.forEach(([x, t, w]) => {
        gora(x, t, w, w, y + 1, C(SN.l, 0.12), C(SN.d, 0.12));
        gr += `<path d="M${f(x - w)} ${y}L${f(x)} ${f(y + (y - t) * 0.7)}L${f(x + w)} ${y}z" fill="${C(SN.l)}" opacity=".5"/><path d="M${f(x)} ${f(y + (y - t) * 0.7)}L${f(x + w)} ${y}H${f(x + w * 0.2)}z" fill="${C("#7ba0d2")}" opacity=".5"/>`;
      });
      add(`<rect y="${y}" width="${W}" height="80" fill="${grad([C("#9cc4e6"), C("#5f97c9")], y, 220)}"/>` + gr);
      let d = "";
      for (let i = 0; i < W / 40; i++) {
        const x = rnd() * W,
          yy = y + 8 + rnd() * 44;
        d += `M${f(x)} ${f(yy)}l${f(20 + rnd() * 24)} ${f(rnd() * 5 - 2)}l${f(12 + rnd() * 16)} ${f(3 + rnd() * 5)}`;
      }
      add(`<path d="${d}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" opacity="${g.noc ? 0.3 : 0.65}"/>`);
      poly(
        [
          [-4, y - 2],
          [W * 0.3, y + 1],
          [W * 0.5, y - 1],
          [W * 0.75, y + 1],
          [W + 4, y - 3],
          [W + 4, y + 3],
          [-4, y + 3]
        ],
        C(SN.l)
      );
      las(() => y, 10, 0.35, 0.7, C("#2c5479", 0.25), [[W * 0.42, W * 0.7]]);
      poly(
        [
          [-4, 220],
          [-4, 176],
          [W * 0.1, 180],
          [W * 0.24, 192],
          [W * 0.4, 204],
          [W * 0.52, 220]
        ],
        C("#eef5fd")
      );
      poly(
        [
          [W + 4, 220],
          [W + 4, 190],
          [W * 0.86, 198],
          [W * 0.7, 209],
          [W * 0.6, 220]
        ],
        C("#e0ecf9")
      );
      add(`<path d="${swierk(W * 0.05, 200, 2.7)}${swierk(W * 0.13, 206, 1.9)}${swierk(W * 0.93, 210, 2.1)}" fill="${C("#16395c")}"/>`);
      /* łyżwiarz */
      add(
        `<g fill="none" stroke="${C("#c33c3a")}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M${f(W * 0.6)} 172l-3 10l5 7"/></g><path d="M${f(W * 0.6 - 3)} 182l-7 6" stroke="${C("#24344f")}" stroke-width="2.6" stroke-linecap="round"/><path d="M${f(W * 0.6 + 2)} 189v5" stroke="${C("#24344f")}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${f(W * 0.6 + 1)}" cy="168" r="3.4" fill="${C("#f1c7a5")}"/>`
      );
    }
  ],
  stok: [
    "Na stoku",
    g => {
      const { W, C, gora, tlo, add, f, poly, swierk, chmura, dal } = g;
      tlo(0.2, 128);
      dal(132, 30, 0.75, "#8fb3de");
      gora(W * 0.3, 108, 100, 96, 210, C(SN.l, 0.35), C(SN.d, 0.35));
      chmura(W * 0.44, 92, 1.1, 0.7);
      const y = t => 206 - 150 * Math.pow(t, 1.35); // stok od lewego dołu do prawej góry
      poly([[-4, 224], ...Array.from({ length: 24 }, (_, i) => [(W * i) / 23, y(i / 23)]), [W + 4, y(1)], [W + 4, 224]], C(SN.l));
      poly(
        [
          ...Array.from({ length: 14 }, (_, i) => [W * (0.44 + (0.56 * i) / 13), y(0.44 + (0.56 * i) / 13)]),
          [W + 4, 224],
          [W * 0.86, 224],
          [W * 0.74, 170],
          [W * 0.62, 156]
        ],
        C("#d5e5f7")
      );
      /* sztruks i ślady nart */
      let s = "";
      for (let i = 0; i < 7; i++)
        s += `M${f(W * (0.98 - i * 0.012))} ${f(64 + i * 7)}C${f(W * 0.8)} ${f(120 + i * 6)} ${f(W * 0.62)} ${f(150 + i * 7)} ${f(W * (0.42 + i * 0.05))} 224`;
      add(`<path d="${s}" fill="none" stroke="${C("#b9d2ee")}" stroke-width="1.1"/>`);
      add(
        `<path d="M${f(W * 0.9)} 82c-22 14 12 24-14 36s10 26-22 36 4 28-34 34 2 24-30 34" fill="none" stroke="${C("#86abdc")}" stroke-width="2.2" stroke-linecap="round"/>`
      );
      /* narciarz */
      const x = W * 0.655,
        yy = 176;
      add(
        `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${f(x - 15)} ${yy + 9}l26-9" stroke="${C("#25304a")}" stroke-width="2.2"/><path d="M${f(x)} ${yy + 2}l-5-7l5-6" stroke="${C("#25304a")}" stroke-width="3.4"/><path d="M${f(x)} ${yy - 11}l4-8" stroke="${C("#e2483d")}" stroke-width="5"/><path d="M${f(x + 3)} ${yy - 16}l-9 2l-5 11" stroke="${C("#e2483d")}" stroke-width="2.2"/></g><circle cx="${f(x + 6)}" cy="${yy - 23}" r="3.8" fill="${C("#f2b43c")}"/>`
      );
      /* wyciąg krzesełkowy */
      const c = t => [W * (0.5 + 0.54 * t), 128 - 84 * t];
      add(`<path d="M${c(0)[0]} ${c(0)[1]}L${f(c(1)[0])} ${f(c(1)[1])}" stroke="${C("#31537f")}" stroke-width="1.4"/>`);
      [0.02, 0.5, 0.94].forEach(t => {
        const [a, b] = c(t),
          k = y(Math.min(1, a / W));
        add(`<path d="M${f(a)} ${f(k + 3)}V${f(b - 3)}M${f(a - 7)} ${f(b)}h14" stroke="${C("#31537f")}" stroke-width="2.4" stroke-linecap="round"/>`);
      });
      [0.24, 0.72].forEach(t => {
        const [a, b] = c(t);
        add(`<path d="M${f(a)} ${f(b)}v9h-6v5h12" fill="none" stroke="${C("#e2483d")}" stroke-width="2.4" stroke-linejoin="round"/>`);
      });
      let d = "";
      [
        [0.03, 1.7],
        [0.09, 1.2],
        [0.17, 1.5],
        [0.26, 1],
        [0.33, 1.25],
        [0.41, 0.85],
        [0.95, 1.7],
        [0.88, 1.2]
      ].forEach(t => (d += swierk(W * t[0], t[0] > 0.5 ? 224 - (1 - t[0]) * 60 : y(t[0]) + 6, t[1])));
      add(`<path d="${d}" fill="${C("#1b4672")}"/>`);
    }
  ],
  chmury: [
    "Nad chmurami",
    g => {
      const { W, C, gora, tlo, add, f, poly, rnd, dom, jag } = g;
      tlo(0.34, 112);
      gora(W * 0.12, 126, 60, 56, 200, C(SN.l, 0.5), C(SN.d, 0.5));
      gora(W * 0.5, 104, 78, 70, 205, C(SN.l, 0.35), C(SN.d, 0.35));
      gora(W * 0.3, 134, 46, 50, 205, C(SN.l, 0.2), C(SN.d, 0.2));
      const morze = (y, c, r) => {
        let d = `M-10 220V${y}`;
        for (let x = -10; x < W + 10;) {
          const w = r * (1.1 + rnd());
          d += `a${f(w / 2)} ${f(r * (0.35 + rnd() * 0.3))} 0 0 1 ${f(w)} 0`;
          x += w;
        }
        add(`<path d="${d}V220z" fill="${c}"/>`);
      };
      morze(154, C("#d9e4f4", 0.45), 46);
      morze(170, C("#e6eefa", 0.25), 58);
      const G = [W * 0.8, 92];
      poly([[W * 0.42, 224], ...jag([W * 0.42, 224], G, 3, 0.1), [W * 0.88, 90], ...jag([W * 0.88, 90], [W + 6, 118], 2, 0.1), [W + 6, 224]], C("#f1f7fe"));
      poly([[W * 0.88, 90], ...jag([W * 0.88, 90], [W + 6, 118], 2, 0.1), [W + 6, 224], [W * 0.8, 224], [W * 0.86, 170], [W * 0.82, 130]], C(SN.r));
      dom(W * 0.835, 94, 1.5, C("#7d4a35"), C("#e2483d"), { on: 1 });
      add(`<path d="M${f(W * 0.9)} 92V62" stroke="${C("#4a5b78")}" stroke-width="1.8"/><path d="M${f(W * 0.9)} 62l15 4l-15 5z" fill="${C("#e2483d")}"/>`);
      morze(194, C("#f5f9ff"), 40);
    }
  ]
};
const OKS = {
  tatry: [
    "Tatry i staw",
    g => {
      const { W, C, gora, stok, fala, las, tlo, dal, poly, add, f } = g,
        a = C("#c9bda9"),
        b = C("#8b8580");
      tlo(0.9, 40);
      dal(128, 34, 0.75, "#8fa6a8");
      [
        [0.08, 112, 66],
        [0.94, 92, 74],
        [0.36, 104, 56],
        [0.72, 84, 66],
        [0.54, 70, 72]
      ].forEach(t => gora(W * t[0], t[1], t[2], t[2], 204, a, b, { z: 0.3, cz: 0.2, sn: C("#f3f6f6"), sd: C("#c3cfd8") }));
      const z = fala(156, 9, 52, 1);
      stok(z, C("#5fa05c", 0.12));
      las(z, 9, 0.35, 0.6, C("#2c6a46", 0.1), [[W * 0.36, W * 0.8]]);
      /* staw w niecce: brzeg z tyłu, woda, brzeg z przodu */
      const cx = W * 0.58,
        rx = Math.min(130, W * 0.3);
      poly(
        Array.from({ length: 40 }, (_, i) => [cx + rx * Math.cos((i / 20) * Math.PI), 176 + (i > 20 ? 11 : 15) * Math.sin((i / 20) * Math.PI)]),
        C("#2f8aa3")
      );
      add(
        `<path d="M${f(cx - rx * 0.7)} 173h${f(rx * 0.5)}M${f(cx + rx * 0.05)} 178h${f(rx * 0.6)}M${f(cx - rx * 0.4)} 183h${f(rx * 0.35)}" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity="${g.noc ? 0.25 : 0.55}"/>`
      );
      const s = x => 190 + 5 * Math.sin(x / 50 + 2);
      las(s, 24, 0.9, 1.6, C("#1b4f36"), [[cx - rx * 0.8, cx + rx * 0.7]]);
      stok(s, C("#2f7447"));
    }
  ],
  bieszczady: [
    "Połoniny",
    g => {
      const { W, C, stok, fala, tlo, add, f, rnd } = g;
      tlo(0.78, 70);
      [
        [106, 14, 92, "#b6a67e", 0.8],
        [128, 13, 74, "#c98f45", 0.45],
        [150, 12, 86, "#b9702f", 0.18]
      ].forEach(([y, a, l, c, d], i) => stok(fala(y, a, l, i * 2.4 + 1), C(c, d)));
      const s = fala(176, 7, 66, 3),
        K = ["#d79a26", "#9c3f1e", "#7c7a2e", "#c2581f"];
      for (let i = 0; i < W / 17; i++) {
        const x = rnd() * W,
          r = 5 + rnd() * 6,
          y = s(x) - r * 0.7;
        add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r * 0.8)}" ry="${f(r * 1.25)}" fill="${C(K[(rnd() * 4) | 0])}"/>`);
      }
      stok(s, C("#7d4a1f"));
      stok(fala(200, 4, 60, 1), C("#5e3517"));
      add(
        `<path d="M${f(W * 0.5)} 66q6-6 11 0q5-6 11 0M${f(W * 0.6)} 84q4-4 8 0q4-4 8 0" fill="none" stroke="${C("#4a3320")}" stroke-width="1.8" stroke-linecap="round"/>`
      );
    }
  ],
  laki: [
    "Alpejskie łąki",
    g => {
      const { W, C, stok, fala, tlo, poly, dom, add, f, rnd, chmura, dal, grad } = g;
      tlo(0.12, 124);
      chmura(W * 0.55, 60, 1.5, 0.9);
      dal(138, 26, 0.7, "#9fb9bc");
      const n = Math.max(3, Math.round(W / 110)),
        c = grad([C("#a9cf62"), C("#5f9d49")], 80, 200);
      for (let i = 0; i <= n; i++) {
        const x = (W * (i + 0.55)) / n,
          y = 84 + rnd() * 30,
          w = W / n + 26;
        poly(
          [
            [x - w * 1.15, 206],
            [x - w * 0.6, y + 34],
            [x, y],
            [x + 5, y + 40],
            [x + 12, 206]
          ],
          c
        );
        poly(
          [
            [x, y],
            [x + 5, y + 40],
            [x + 12, 206],
            [x - 14, 206],
            [x - 20, y + 74],
            [x - 9, y + 38]
          ],
          C("#c5b7a0")
        );
      }
      stok(fala(172, 7, 80, 2), C("#4f9446"));
      dom(W * 0.42, 176, 1.35, C("#7a4a2c"), C("#5a3420"));
      stok(fala(190, 4, 60, 1), C("#2f7138"));
      const K = ["#ffffff", "#ffd64a", "#f29ab8", "#ffffff"];
      for (let i = 0; i < W / 11; i++) add(`<circle cx="${f(rnd() * W)}" cy="${f(194 + rnd() * 22)}" r="${f(1.4 + rnd() * 1.4)}" fill="${C(K[i % 4])}"/>`);
    }
  ],
  jezioro: [
    "Nad jeziorem",
    g => {
      const { W, C, poly, tlo, dal, dom, kosciol, las, add, f, gora } = g,
        y = 152;
      tlo(0.5, 84);
      gora(W * 0.48, 112, 90, 100, y + 2, C("#9db6b4", 0.35), C("#7f9ca0", 0.35));
      dal(140, 12, 0.5, "#7fa39c");
      const L = [
          [-4, 70],
          [W * 0.08, 74],
          [W * 0.17, 104],
          [W * 0.27, 124],
          [W * 0.38, y]
        ],
        P2 = [
          [W + 4, 46],
          [W * 0.92, 58],
          [W * 0.84, 88],
          [W * 0.74, 116],
          [W * 0.64, y]
        ];
      poly([[-4, y], ...L], C("#4c9a62"));
      poly([[W * 0.08, 74], ...L.slice(2), [W * 0.2, y], [W * 0.14, 122]], C("#357a50"));
      poly([[W + 4, y], ...P2], C("#2f7d54"));
      poly(
        [
          [W * 0.92, 58],
          [W * 0.84, 88],
          [W * 0.74, 116],
          [W * 0.64, y],
          [W * 0.84, y],
          [W * 0.88, 110]
        ],
        C("#4c9a62")
      );
      okWoda(g, y, 224, C("#8accd6"), C("#1f6f8e"), 8);
      const odb = (Q, c) =>
        poly(
          Q.map(z => [z[0], y + (y - z[1]) * 0.55]),
          c,
          ' opacity=".28"'
        );
      odb([[-4, y], ...L], C("#1d5b41"));
      odb([[W + 4, y], ...P2], C("#1d5b41"));
      const K = ["#f6e3c4", "#f0b678", "#f7efe0", "#e58f6c"];
      [0, 16, 48, 66, 84].forEach((d, i) => dom(W * 0.13 + d, y + 1, 0.85, C(K[i % 4]), C("#a34a32")));
      kosciol(W * 0.13 + 36, y + 1, 0.9, C("#fbf3e2"), C("#5f6f7c"));
      las(() => y + 1, 11, 0.5, 0.95, C("#1f5a3c"), [[W * 0.08, W * 0.72]]);
      const x = W * 0.6;
      add(
        `<path d="M${f(x)} 178V150l15 25z" fill="${C("#fffaf0")}"/><path d="M${f(x - 2)} 178V156l-10 20z" fill="${C("#f0b678")}"/><path d="M${f(x - 16)} 180h33l-5 8h-23z" fill="${C("#8b3b26")}"/>`
      );
    }
  ],
  dolomity: [
    "Dolomity",
    g => {
      const { W, C, stok, fala, tlo, poly, rnd, dom, add, f, las, dal } = g,
        a = C("#eec3a2"),
        b = C("#a87a72");
      tlo(0.14, 116);
      dal(132, 20, 0.7, "#b4a5a8");
      [
        [0.4, 46, 96],
        [0.94, 52, 104],
        [0.55, 60, 62],
        [0.72, 56, 78]
      ].forEach(t => okTurnia(g, W * t[0], t[1], t[2], 178, a, b));
      for (let x = W * 0.2; x < W + 30; x += 46)
        poly(
          [
            [x - 40, 190],
            [x, 146 + rnd() * 12],
            [x + 42, 190]
          ],
          C("#d8c3a8", 0.1)
        );
      const s = fala(164, 6, 90, 1);
      las(s, 13, 0.4, 0.75, C("#2d6a48"), [[W * 0.3, W * 0.9]]);
      stok(s, C("#86bb57"));
      dom(W * 0.3, 176, 1.2, C("#8b5a36"), C("#6b3f28"));
      stok(fala(184, 5, 70, 3), C("#559a48"));
      const K = ["#ffd64a", "#ffffff", "#b58be0"];
      for (let i = 0; i < W / 10; i++) add(`<circle cx="${f(rnd() * W)}" cy="${f(190 + rnd() * 26)}" r="${f(1.3 + rnd() * 1.5)}" fill="${C(K[i % 3])}"/>`);
    }
  ],
  alpy: [
    "Pod lodowcem",
    g => {
      const { W, C, gora, poly, tlo, las, stok, fala, add, f, chmura } = g;
      tlo(0.16, 122);
      chmura(W * 0.38, 104, 1, 0.8);
      const o = { cz: 0.46, sn: C("#ffffff"), sd: C("#bcd2e8"), z: 0.14 };
      gora(W * 0.9, 90, 96, 90, 206, C("#8d9aa6", 0.15), C("#6b7986", 0.15), o);
      gora(W * 0.62, 50, 118, 104, 208, C("#93a0ab"), C("#6d7b88"), o);
      gora(W * 0.2, 128, 84, 90, 206, C("#8d9aa6", 0.25), C("#6b7986", 0.25), { ...o, cz: 0.3 });
      const l = x => 128 + (x / W) * 74,
        r = x => 132 + ((W - x) / W) * 72;
      poly([[-4, 224], ...Array.from({ length: 12 }, (_, i) => [(W * 0.7 * i) / 11, l((W * 0.7 * i) / 11)]), [W * 0.74, 224]], C("#4f9a5a"));
      las(x => (x < W * 0.6 ? l(x) + 8 : 400), 9, 0.5, 0.95, C("#23593d", 0.05));
      poly([[W + 4, 224], ...Array.from({ length: 12 }, (_, i) => [W - (W * 0.62 * i) / 11, r(W - (W * 0.62 * i) / 11)]), [W * 0.34, 224]], C("#3f8a50"));
      las(x => (x > W * 0.5 ? r(x) + 7 : 400), 8, 0.6, 1.1, C("#1c4c34"));
      stok(fala(198, 3, 70, 1), C("#6bb35d"));
      add(
        `<path d="M${f(W * 0.52)} 188C${f(W * 0.56)} 196 ${f(W * 0.4)} 200 ${f(W * 0.44)} 208S${f(W * 0.6)} 214 ${f(W * 0.5)} 226" fill="none" stroke="${C("#8fd3e6")}" stroke-width="9" stroke-linecap="round"/>`
      );
    }
  ],
  wodospad: [
    "Wodospad",
    g => {
      const { W, C, poly, tlo, add, f, jag, rnd, swierk, stok, fala, gora } = g,
        x = W * 0.66;
      tlo(0.32, 104);
      gora(W * 0.4, 112, 90, 90, 200, C("#8fb39a", 0.55), C("#729a86", 0.55));
      const sk = (a, b, c1, c2) => {
        poly(a, c1);
        poly(b, c2);
      };
      const lw = jag([-4, 126], [x - 16, 82], 3, 0.1),
        rw = jag([x + 16, 78], [W + 4, 40], 3, 0.1);
      sk(
        [[-4, 224], [-4, 126], ...lw, [x - 10, 224]],
        [
          [x - 60, 224],
          [x - 48, 150],
          [x - 54, 100],
          [x - 16, 82],
          [x - 10, 224]
        ],
        C("#5c8a62", 0.1),
        C("#476b55")
      );
      sk(
        [[x + 10, 224], [x + 16, 78], ...rw, [W + 4, 224]],
        [
          [x + 16, 78],
          [x + 42, 76],
          [x + 36, 130],
          [x + 50, 224],
          [x + 10, 224]
        ],
        C("#3f7450"),
        C("#335c47")
      );
      poly(
        [
          [x - 17, 84],
          [x + 17, 80],
          [x + 12, 224],
          [x - 12, 224]
        ],
        C("#39604d")
      );
      add(`<path d="M${f(x - 10)} 84Q${f(x)} 78 ${f(x + 10)} 82L${f(x + 14)} 192H${f(x - 15)}z" fill="${C("#e6f5fb")}"/>`);
      let d = "";
      for (let i = 0; i < 9; i++) {
        const y = 92 + rnd() * 62;
        d += `M${f(x - 8 + rnd() * 16)} ${f(y)}v${f(14 + rnd() * 26)}`;
      }
      add(`<path d="${d}" stroke="${C("#a9d5e8")}" stroke-width="1.8" stroke-linecap="round"/>`);
      add(`<ellipse cx="${f(x)}" cy="197" rx="${f(Math.min(110, W * 0.3))}" ry="11" fill="${C("#3b9db4")}"/>`);
      [
        [-20, 190, 11],
        [-6, 187, 13],
        [10, 188, 12],
        [24, 192, 9]
      ].forEach(t => add(`<circle cx="${f(x + t[0])}" cy="${t[1]}" r="${t[2]}" fill="#fff" opacity="${g.noc ? 0.25 : 0.6}"/>`));
      stok(fala(204, 3, 40, 2), C("#23553a"));
      let t = "";
      [
        [0.04, 1.9],
        [0.12, 1.3],
        [0.2, 1.7],
        [0.3, 1.1],
        [0.88, 1.5],
        [0.96, 2.1]
      ].forEach(z => (t += swierk(W * z[0], 208, z[1])));
      add(`<path d="${t}" fill="${C("#143d2a")}"/>`);
    }
  ],
  wybrzeze: [
    "Nad morzem",
    g => {
      const { W, C, poly, tlo, add, f, jag, dom, chmura, rnd, noc } = g,
        y = 124;
      tlo(0.3, 106);
      chmura(W * 0.46, 74, 1.1, 0.8);
      okWoda(g, y, 224, C("#6cc3d6"), C("#14698f"), 14);
      if (!noc) add(`<path d="M${f(W * 0.3 - 16)} ${y}h32l-6 12h9l-14 14h-10l-10-14h9z" fill="#fff7dc" opacity=".45"/>`);
      const t = jag([W * 0.5, 224], [W * 0.68, 116], 3, 0.12),
        u = jag([W * 0.68, 116], [W + 6, 62], 3, 0.12);
      poly([[W * 0.5, 224], ...t, ...u, [W + 6, 224]], C("#8a9c5a"));
      poly([[W * 0.5, 224], ...t, [W * 0.74, 158], [W * 0.7, 190], [W * 0.78, 224]], C("#b79b7c"));
      const K = ["#f4c06a", "#e9785a", "#f7e2bd", "#e8a0a0", "#f2a24e", "#cfe0d2"];
      let k = 0;
      [
        [146, 0.73, 5],
        [164, 0.74, 5],
        [183, 0.76, 4]
      ].forEach(([yy, x0, n], r) => {
        for (let i = 0; i < n; i++) dom(W * x0 + i * 25 + r * 3, yy - i * 4, 1.05 + rnd() * 0.15, C(K[k++ % 6]), C("#a9492f"));
      });
      /* latarnia na skale */
      const x = W * 0.66;
      add(
        `<path d="M${f(x - 5)} 118l2-30h7l2 30z" fill="${C("#fdf6ea")}"/><path d="M${f(x - 4.2)} 106h9.600l.5 7h-10.600z" fill="${C("#e2483d")}"/><path d="M${f(x - 4)} 88h9l-4.500-8z" fill="${C("#e2483d")}"/><circle cx="${f(x + 0.5)}" cy="91" r="2.400" fill="#ffd27a"/>${noc ? `<path d="M${f(x)} 91L${f(x - 130)} 72V104z" fill="#ffe9a8" opacity=".25"/>` : ""}`
      );
      const b = W * 0.2;
      add(`<path d="M${f(b)} 164V140l13 21z" fill="${C("#fffaf0")}"/><path d="M${f(b - 13)} 166h27l-4 6h-19z" fill="${C("#7a3a28")}"/>`);
    }
  ],
  beskidy: [
    "Leśne grzbiety",
    g => {
      const { W, C, stok, fala, las, tlo, add, f } = g;
      tlo(0.72, 66);
      [
        [104, 0.95, 0.35],
        [122, 0.76, 0.5],
        [142, 0.52, 0.72],
        [164, 0.25, 1.05]
      ].forEach(([y, d, s], i) => {
        const h = fala(y, 11, 70 + i * 14, i * 1.7 + 2);
        las(h, 5 + i * 2.4, s * 0.7, s * 1.25, C("#1f5a45", d));
        stok(h, C("#1f5a45", d));
        add(`<rect y="${f(y + 10)}" width="${W}" height="16" fill="${C("#ffffff", 0.75)}" opacity="${g.noc ? 0.06 : 0.14}"/>`);
      });
      const h = fala(196, 5, 50, 3);
      las(h, 22, 1.5, 2.6, C("#0f3426"));
      stok(h, C("#0f3426"));
    }
  ],
  droga: [
    "Przełęcz",
    g => {
      const { W, C, gora, poly, tlo, add, f, stok, fala, chmura, dal, rnd } = g;
      tlo(0.86, 38);
      chmura(W * 0.5, 66, 1.1, 0.85);
      dal(124, 28, 0.75, "#94aaa6");
      gora(W * 0.26, 104, 110, 100, 206, C("#8bbf6c", 0.2), C("#5d9553", 0.2), { z: 0.2 });
      gora(W * 0.8, 72, 124, 100, 208, C("#7fb562"), C("#4f8a4c"), { z: 0.2 });
      stok(fala(176, 6, 90, 2), C("#5aa04f"));
      /* serpentyna: im bliżej, tym szersza */
      const x0 = W * 0.8,
        Z = [
          [-3, 94],
          [14, 101],
          [-24, 109],
          [30, 118],
          [-44, 129],
          [48, 141],
          [-72, 156],
          [36, 172],
          [-128, 190],
          [-20, 206],
          [-170, 228]
        ].map(z => [x0 + z[0], z[1]]);
      for (let i = 1; i < Z.length; i++) {
        const w = 1.6 + i * 1.35;
        add(
          `<path d="M${f(Z[i - 1][0])} ${Z[i - 1][1]}Q${f((Z[i - 1][0] + Z[i][0]) / 2)} ${f(Z[i][1] - 2)} ${f(Z[i][0])} ${Z[i][1]}" fill="none" stroke="${C("#e9dcc3")}" stroke-width="${f(w)}" stroke-linecap="round"/>`
        );
      }
      add(
        `<path d="M${f(x0 - 66)} 192l12-3.500l1.500 5.500l-12.500 3.500z" fill="${C("#e2483d")}"/><path d="M${f(x0 - 66 + 2.5)} 192l3-4.500l6-1.500l2 3z" fill="${C("#24344f")}"/>`
      );
      for (let i = 0; i < W / 26; i++) {
        const x = rnd() * W * 0.4,
          y = 186 + rnd() * 30;
        add(`<path d="M${f(x)} ${f(y)}l4-6l6-1l4 7z" fill="${C("#b9b3a5")}"/>`);
      }
    }
  ]
};
/* dawne wybory (v887–v907) rysują się w porze roku wyjazdu */
const OKA = { w: { tatry: "chmury", bieszczady: "beskidy", laki: "wioska", jezioro: "lod" }, s: { zermatt: "alpy" } };
const okZbior = m => (m === "w" ? OKW : OKS);
const okKlucz = (k, m) => (okZbior(m)[k] ? k : OKA[m][k] || "");
function okSvg(k, o) {
  const g = okTlo(o);
  g.bezSwiatel = o.bezSwiatel; // światła wioski wychodziły zza przycisku na pustym ekranie
  okZbior(o.m)[k][1](g);
  return g.svg();
}
const okHash = s => [...String(s)].reduce((q, c) => (q * 31 + c.charCodeAt(0)) % 100003, 7);
/* okładka wyjazdu: {k: scena albo "" = grań z dni (lato), p: pora}. Bez wyboru: zimą scena pasująca do miejsca, pora inna dla każdego wyjazdu */
function okWybor(t) {
  const c = TCOV[t.id] || {},
    m = t.mode === "w" ? "w" : "s",
    n = okHash(t.id);
  let k = t._auto ? "" : okKlucz(c.o, m),
    v = n;
  if (!k && m === "w") {
    const a = okladkaTrip(t),
      r = tripMain(t),
      b = okKlucz(a.k, m) || "alpy",
      L = { alpy: ["alpy", "wioska", "chmury", "stok", "lod"], beskidy: ["beskidy", "stok", "wioska"] }[b] || [b];
    k = L[(r ? okHash(r.id) : n) % L.length];
    v = (r ? okHash(r.id) >> 3 : n) + a.v; // kolejny wyjazd w to samo miejsce = następna pora
  }
  const P = m === "w" ? "dznsz" : "zds";
  return { k, p: PORY[c.p] ? c.p : P[v % P.length], m };
}
