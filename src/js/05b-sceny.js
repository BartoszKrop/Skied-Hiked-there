/* === sceny górskie: grań z liczb, okładki wyjazdów, odciski ośrodków, wysokości szlaków (opis: docs/ui.md, „Klocki przebudowy”) === */
const GR_C = {
  w: {
    sky: ["#0f2548", "#33508a", "#a493b6", "#f2bfa4"],
    far: [
      ["#8f9fc6", 0.5],
      ["#7389b8", 0.6]
    ],
    land: ["#ffe6d8", "#dcecff", "#cfe2f8"],
    shade: ["#a5afd8", "#a9c9ee", "#86abdc"],
    gully: "#8fb2e0",
    glint: "#b9d3f2",
    front: "#2f5f9f",
    tree: "#1b3f75"
  },
  s: {
    sky: ["#f08a4b", "#f8b56f", "#fcd9a4", "#ffeccb"],
    far: [
      ["#c9a98c", 0.5],
      ["#9fae86", 0.6]
    ],
    land: ["#63bd7a", "#3fae6a", "#379f60"],
    shade: ["#35955a", "#2c8a52", "#257a48"],
    rock: "#e8d3bb",
    rockSh: "#a08a80",
    gully: "#2c8a52",
    glint: "#6cc488",
    front: "#1f6a43",
    tree: "#124a2e"
  }
};
let grN = 0;
/* Grań: jeden szczyt na wartość, wysokość szczytu = wartość. Ten sam zestaw danych rysuje się zawsze tak samo.
   vals: liczby albo {v: wartość, t: podpis nad szczytem, j: jezioro przed szczytem (szczyt niższy: 0,6)}
   o: {m: "w"|"s", W, H, top: y najwyższego szczytu, seed, las: wartość górnej granicy lasu (lato; wyżej skała)} */
function granSvg(vals, o = {}) {
  const m = o.m || MODE,
    C = GR_C[m === "w" ? "w" : "s"],
    W = o.W || 390,
    H = o.H || 236,
    top = o.top || H * 0.42,
    D = (vals.length ? vals : [6, 10, 7]).map(v => (typeof v === "object" ? v : { v })),
    hs = D.map(d => Math.max(0, d.v || 0) * (d.j ? 0.6 : 1)),
    n = hs.length,
    mx = Math.max(...hs) || 1,
    w = W / n,
    id = "gr" + ++grN,
    f = v => Math.round(v * 10) / 10,
    P = p => p.map(c => f(c[0]) + " " + f(c[1])).join("L"),
    yOf = h => H - (H - top) * (0.34 + (0.66 * h) / mx);
  let q = (o.seed || 7) % 2147483646 || 7;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  /* tło: niebo, słońce albo gwiazdy, dwa zamglone pasma */
  const grad = (k, c, y1, y2) =>
    `<linearGradient id="${id + k}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(y1)}" x2="0" y2="${f(y2)}">${c.map((x, i) => `<stop offset="${f((100 * i) / (c.length - 1))}%" stop-color="${x}"/>`).join("")}</linearGradient>`;
  const ridge = (y, a, step) => {
    const p = [[-6, y]];
    for (let x = -6; x < W + 6;) p.push([(x += step * (0.6 + rnd() * 0.8)), y + (rnd() - 0.5) * a]);
    return "M-6 " + H + "L" + P(p) + "V" + H + "z";
  };
  let sky = "";
  if (m === "w")
    for (let i = 0; i < W / 26; i++)
      sky += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H * 0.36)}" r="${f(0.6 + rnd() * 0.8)}" fill="#fff" opacity="${f(0.4 + rnd() * 0.4)}"/>`;
  else {
    const sx = f(W * 0.8),
      sy = f(H * 0.3),
      cl = (x, y, s) =>
        `<path transform="translate(${f(x)} ${f(y)}) scale(${s})" d="M0 0a5 5 0 0 1 4-10a8 8 0 0 1 15-3a7 7 0 0 1 11 4a5 5 0 0 1 6 9z" fill="#fff" opacity=".55"/>`;
    sky =
      `<circle cx="${sx}" cy="${sy}" r="32" fill="#fff3d6" opacity=".28"/><circle cx="${sx}" cy="${sy}" r="18" fill="#fff6e0"/>` +
      cl(W * 0.12, H * 0.3, 1.1) +
      cl(W * 0.55, H * 0.24, 0.9);
  }
  const far = C.far.map(([c, op], i) => `<path d="${ridge(H * (i ? 0.63 : 0.51), H * (i ? 0.1 : 0.1), i ? 15 : 18)}" fill="${c}" opacity="${op}"/>`).join("");
  /* główna grań */
  const X = hs.map((_, i) => (W * (i + 0.5 + (rnd() - 0.5) * 0.14)) / n),
    Y = hs.map(yOf),
    V = [[-4, H - (H - Y[0]) * (n > 1 ? 0.55 : 0.42)]];
  for (let i = 0; i < n - 1; i++) V.push([(X[i] + X[i + 1]) / 2 + (rnd() - 0.5) * w * 0.16, H - Math.min(H - Y[i], H - Y[i + 1]) * (0.5 + rnd() * 0.12)]);
  V.push([W + 4, H - (H - Y[n - 1]) * 0.45]);
  const jag = (a, b, k) => {
    if (!k) return [b];
    const t = 0.36 + rnd() * 0.28,
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      c = [a[0] + dx * t, Math.max(a[1] + dy * t + (rnd() - 0.42) * Math.hypot(dx, dy) * 0.2, Math.min(a[1], b[1]) + 1.5)];
    return [...jag(a, c, k - 1), ...jag(c, b, k - 1)];
  };
  const g = Math.min(w, 110); /* rozmiar żlebów: przy jednym szczycie bez wielkich plam */
  let land = "M-4 " + H + "L" + P([V[0]]),
    shade = "",
    gully = "",
    glint = "";
  X.forEach((x, i) => {
    const p = [x, Y[i]],
      h = H - Y[i],
      up = jag(V[i], p, 3),
      dn = jag(p, V[i + 1], 3),
      sp = [];
    land += "L" + P(up) + "L" + P(dn);
    for (let k = 0, sx = x, sy = Y[i]; k < 7; k++) sp.push([(sx += (k % 2 ? 0.075 : -0.05) * w * (0.6 + rnd() * 0.8) + 0.012 * w), (sy += h / 7)]);
    shade += "M" + P([p, ...dn, ...jag(V[i + 1], [V[i + 1][0] + w * 0.16, H], 2)]) + "L" + P(sp.slice().reverse()) + "z";
    [0.16, 0.36, 0.6].forEach(t => {
      const a = [x + (V[i][0] - x) * t * 0.9, p[1] + (V[i][1] - p[1]) * t + h * 0.05],
        l = h * (0.2 + rnd() * 0.16);
      gully += "M" + P([a, [a[0] + g * 0.03, a[1] + l * 0.5], [a[0] - g * 0.015, a[1] + l], [a[0] - g * 0.035, a[1] + l * 0.55]]) + "z";
    });
    [0.3, 0.58].forEach(t => {
      const a = [x + (V[i + 1][0] - x) * t, p[1] + (V[i + 1][1] - p[1]) * t + h * 0.06],
        l = h * (0.18 + rnd() * 0.14);
      glint += "M" + P([a, [a[0] + g * 0.012, a[1] + l * 0.45], [a[0] - g * 0.05, a[1] + l], [a[0] - g * 0.035, a[1] + l * 0.4]]) + "z";
    });
  });
  land += "L" + (W + 4) + " " + H + "z";
  /* lato: skała powyżej granicy lasu (nierówna krawędź) */
  let rock = "",
    clip = "";
  if (C.rock) {
    const y = o.las ? yOf(o.las) : H * 0.62,
      z = [];
    if (y > top) {
      for (let x = -6, k = 0; x < W + 12; x += 11, k++) z.push([x, y + (k % 2 ? 1 : -1) * (2 + rnd() * 5)]);
      clip = `<clipPath id="${id}c"><path d="M-6 0L${P(z)}V0z"/></clipPath>`;
      rock = `<g clip-path="url(#${id}c)"><path d="${land}" fill="${C.rock}"/><path d="${shade}" fill="${C.rockSh}"/></g>`;
    }
  }
  /* pierwszy plan: wzgórze, świerki, schronisko w siodle między najwyższymi sąsiadami (z dala od podpisów), jeziora */
  const p1 = rnd() * 6,
    p2 = rnd() * 6,
    hill = x => H * (0.845 + 0.022 * Math.sin(x / 47 + p1) + 0.012 * Math.sin(x / 23 + p2)),
    hp = [];
  for (let x = -4; x <= W + 8; x += 8) hp.push([x, hill(x)]);
  let hx = W * 0.83;
  if (n > 1) {
    const s = V.slice(1, n).map((v, i) => [Math.max(Y[i], Y[i + 1]) + (D[i].j || D[i + 1].j ? 30 : 0), v[0]]);
    hx = s.sort((a, b) => a[0] - b[0])[0][1];
  }
  const lw = Math.min(34, w * 0.42),
    LK = X.filter((_, i) => D[i].j),
    ly = H * 0.907;
  let trees = "";
  for (let i = 0; i < W / 14; i++) {
    const x = rnd() * W,
      u = 0.45 + rnd() * 0.65;
    if (Math.abs(x - hx) < 15 || LK.some(l => Math.abs(x - l) < lw + 4)) continue;
    trees += `M${f(x)} ${f(hill(x) + 3 - 16 * u)}l${P([[3.4 * u, 5.8 * u]])}h${f(-1.4 * u)}l${P([[2.8 * u, 4.8 * u]])}h${f(-1.4 * u)}l${P([[2.7 * u, 5.5 * u]])}h${f(-12.2 * u)}l${P([[2.7 * u, -5.5 * u]])}h${f(-1.4 * u)}l${P([[2.8 * u, -4.8 * u]])}h${f(-1.4 * u)}z`;
  }
  const hy = hill(hx) + 4,
    hut = `<path d="M${f(hx - 9)} ${f(hy)}v-8l9-7 9 7v8z" fill="${C.tree}"/><path d="M${f(hx - 5)} ${f(hy - 7)}h3.5v3.5h-3.5zM${f(hx + 1)} ${f(hy - 7)}h3.5v3.5h-3.5z" fill="#ffd27a"/>`,
    lakes = LK.map(
      x =>
        `<path d="M${f(x - lw)} ${f(ly)}q${f(lw)}-13 ${f(2 * lw)} 0q${f(-lw)} 13 ${f(-2 * lw)} 0z" fill="#8fd0ea"/><path d="M${f(x - lw * 0.45)} ${f(ly - 1)}h${f(lw * 0.6)}M${f(x - lw * 0.1)} ${f(ly + 3)}h${f(lw * 0.5)}" stroke="#e6f7fd" stroke-width="1.8" stroke-linecap="round"/>`
    ).join("");
  /* podpisy zawsze na wierzchu */
  const txt = D.map((d, i) => (d.t ? `<text x="${f(Math.max(26, Math.min(W - 26, X[i])))}" y="${f(Y[i] - 8)}">${esc(String(d.t))}</text>` : "")).join("");
  return `<svg class="gran" aria-hidden="true" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><defs>${grad("k", C.sky, 0, H * 0.82)}${grad("l", C.land, top, H)}${grad("d", C.shade, top, H)}${clip}</defs><rect width="${W}" height="${H}" fill="url(#${id}k)"/>${sky}${far}<path d="${land}" fill="url(#${id}l)"/><path d="${shade}" fill="url(#${id}d)"/>${rock}<path d="${gully}" fill="${C.gully}" opacity=".45"/><path d="${glint}" fill="${C.glint}" opacity=".45"/><path d="M-4 ${H}L${P(hp)}V${H}z" fill="${C.front}"/><path d="${trees}" fill="${C.tree}"/>${hut}${lakes}${txt && `<g class="grt">${txt}</g>`}</svg>`;
}

/* Wysokości szlaków: najpierw liczba z nazwy, potem plik z tools/wysokosci.ipynb (HGT_URL, pobierany przy pierwszym użyciu). Brak = 0, niczego nie szacujemy. */
let HGT = null,
  hgtP = null;
const hgtLoad = () =>
  (hgtP ||= window.HGT_URL
    ? fetch(window.HGT_URL)
        .then(r => (r.ok ? r.json() : {}))
        .catch(() => ((hgtP = null), {}))
        .then(j => (HGT = j))
    : Promise.resolve((HGT = {})));
/* wysokość z nazwy miejsca: jedyna, którą wolno pokazać jako liczbę */
function hikeNameHgt(h) {
  const m = String(h.n).match(/\((\d{3,4})\s?m\)/) || String(h.n).match(/(?:^|\s)(\d{3,4})\s?m(?![a-zń²])/);
  return m ? +m[1] : 0;
}
/* do kształtu rysunku także wysokości z pliku; bywają błędne (niedokładne pinezki), więc nigdy ich nie wypisuj */
const hikeHgt = (r, h) => hikeNameHgt(h) || (HGT && HGT[r.id] && HGT[r.id][h.on || h.n]) || 0;
/* Letni wyjazd: dni = lista tablic [{r, h}] (punkty dnia); szczyt dnia = najwyższy punkt. Bez wysokości: niska górka 700 bez liczby. */
const granDni = (dni, o) => {
  const L = dni.map(L => {
      const b = L.map(x => ({ v: hikeHgt(x.r, x.h), n: hikeNameHgt(x.h), j: x.h.ct === "j" })).sort((a, b) => b.v - a.v)[0];
      return !b || !b.v ? { v: 700, j: !!(b && b.j) } : { v: b.v, j: b.j, t: b.n ? b.n + " m" : "" };
    }),
    mx = Math.max(...L.map(d => (d.t ? d.v : 0)));
  if (((o && o.W) || 390) / L.length < 50) L.forEach(d => d.v < mx && delete d.t); // dużo dni: podpis tylko przy najwyższym
  return granSvg(L, Object.assign({ m: "s", las: 1700 }, o));
};

/* Okładki wyjazdów: pliki okladki/<klucz>.svg */
const OKL = {
  dolomity: "Dolomity",
  alpy: "Wysokie Alpy",
  zermatt: "Zermatt",
  beskidy: "Beskidy",
  tatry: "Tatry",
  bieszczady: "Bieszczady",
  laki: "Alpejskie łąki",
  jezioro: "Nad jeziorem"
};
/* okładka z kraju i położenia miejsca */
function okladka(r, m = MODE) {
  if (!r) return m === "w" ? "alpy" : "laki";
  const c = String(r.c || "").split(","),
    { x, y } = r,
    box = (a, b, d, e) => x >= a && x <= b && y >= d && y <= e,
    is = s => s.split(" ").some(k => c.includes(k));
  if (box(7.55, 7.85, 45.88, 46.08)) return "zermatt";
  if (is("PL SK") && box(19.7, 20.45, 49.08, 49.42)) return "tatry";
  if (is("PL SK UA") && x > 21.9 && y < 49.7) return "bieszczady";
  if (m !== "w") {
    const H = (r.hikes || []).filter(h => !h.del && !h.rt);
    if (/jezior|\blago\b|\blake|see\b|\blac\b|fjord|fiord/i.test(r.n) || (H.length > 2 && H.filter(h => h.ct === "j").length * 2 >= H.length)) return "jezioro";
  }
  if (is("IT") && box(11.3, 12.6, 46.05, 46.95)) return "dolomity";
  if (is("PL CZ GB IE PT RS BA HR HU BE LU") || (is("SK") && y > 49.25) || (is("DE") && y > 47.95) || (is("FR") && x < 5 && y > 44) || (is("IT") && y < 44.4))
    return "beskidy";
  if (m !== "w" && is("AT CH DE LI SI FR IT")) return is("FR IT") || (r.e || 0) > 3000 ? "alpy" : "laki";
  return "alpy";
}
/* pora dnia i pogoda: 0 jak narysowana, 1 zachód, 2 mgła, 3 noc */
const okladkaHtml = (k, v = 0) => `<span class="okl okv${v % 4}"><img src="okladki/${OKL[k] ? k : "alpy"}.svg" alt="" loading="lazy" decoding="async"></span>`;
/* główne miejsce wyjazdu: zimą wybrany ośrodek, potem najczęstsze w planie (przy remisie pierwsze) */
function tripMain(t) {
  if (t.mode === "w" && t.base && byIdW[t.base]) return byIdW[t.base];
  const N = new Map();
  (t.items || []).forEach(i => {
    const r = i.p && (i.m === "w" ? byIdW : i.m ? byIdS : t.mode === "w" ? byIdW : byIdS)[i.p];
    if (r) N.set(r, (N.get(r) || 0) + 1);
  });
  const L = [...N].sort((a, b) => b[1] - a[1])[0];
  return L ? L[0] : null;
}
/* okładka wyjazdu: kolejny wyjazd w to samo miejsce dostaje inną porę dnia (kolejność według daty) */
function okladkaTrip(t, all = allTrips()) {
  const r = tripMain(t),
    key = x => (x.from || "9999") + "|" + x.id,
    v = r ? all.filter(x => x.id !== t.id && key(x) < key(t) && tripMain(x) === r).length : 0;
  return { k: okladka(r, t.mode === "w" ? "w" : "s"), v: v % 4 };
}

/* Odciski ośrodków: prawdziwe trasy z odciski/<skrót id>.json (tools/odciski.py), pobierane dopiero przy pokazaniu; brak pliku (kraje bez tras) = flaga */
const ODC = new Map();
let odcIdx = null;
function odcGet(r) {
  const k = String(r.id).slice(0, 8);
  if (!ODC.has(k)) {
    odcIdx ||= fetch("odciski/index.json")
      .then(x => (x.ok ? x.json() : Promise.reject(x.status)))
      .then(a => new Set(a))
      .catch(() => ((odcIdx = null), ODC.clear(), new Set()));
    ODC.set(
      k,
      odcIdx.then(S => (S.has(k) ? fetch(`odciski/${k}.json`).then(x => (x.ok ? x.json() : null)) : null)).catch(() => (ODC.delete(k), null))
    );
  }
  return ODC.get(k);
}
const odcSvg = L => `<svg viewBox="0 0 200 200" aria-hidden="true">${L.map(([c, d]) => `<path class="od${c}" d="${d}"/>`).join("")}</svg>`;
/* miejsce na odcisk: od razu flaga, rysunek wchodzi po odcFill(kontener) */
const odcHtml = r =>
  `<span class="odc" data-odc="${esc(r.id)}"><i>${String(r.c || "")
    .split(",")
    .map(flag)
    .join("")}</i></span>`;
function odcFill(el) {
  el.querySelectorAll("[data-odc]").forEach(async e => {
    const id = e.dataset.odc;
    e.removeAttribute("data-odc");
    const L = await odcGet({ id });
    if (L) e.innerHTML = odcSvg(L);
  });
}
/* długa lista: rysunek dopiero, gdy wiersz (.oi) zbliża się do ekranu; już pobrane od razu, żeby przy przerysowaniu nie mrugały flagą */
let odcIO = null;
function odcLazy(el) {
  odcIO?.disconnect();
  odcIO = new IntersectionObserver(
    (es, o) =>
      es.forEach(e => {
        if (!e.isIntersecting) return;
        o.unobserve(e.target);
        odcFill(e.target);
      }),
    { rootMargin: "200px" }
  );
  el.querySelectorAll(".oi").forEach(x => {
    if (ODC.has(x.firstElementChild.dataset.odc.slice(0, 8))) odcFill(x);
    else odcIO.observe(x);
  });
}
