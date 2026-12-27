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
/* kolory grani; pora (tylko okładki wyjazdów, 05c) zmienia niebo i światło */
function granKol(m, pora) {
  const C = GR_C[m];
  if (!pora) return C;
  const P = NIEBO[m][pora],
    K = poraKol(P);
  return {
    sky: P.sky,
    far: [
      [K("#8fb0b4", 0.75), 0.8],
      [K("#86ab8c", 0.45), 0.85]
    ],
    land: C.land.map(c => K(c)),
    shade: C.shade.map(c => K(c)),
    rock: K("#d9d0c4"),
    rockSh: K("#968d8a"),
    gully: K(C.gully),
    glint: K(C.glint),
    front: K(C.front),
    tree: K(C.tree)
  };
}
/* Grań: jeden szczyt na wartość, wysokość szczytu = wartość. Ten sam zestaw danych rysuje się zawsze tak samo.
   vals: liczby albo {v: wartość, t: podpis nad szczytem, j: jezioro przed szczytem (szczyt niższy: 0,6)}
   o: {m: "w"|"s", W, H, top: y najwyższego szczytu, seed, las: wartość górnej granicy lasu (lato; wyżej skała)} */
function granSvg(vals, o = {}) {
  const m = o.m || MODE,
    C = granKol(m === "w" ? "w" : "s", o.pora),
    W = o.W || 390,
    H = o.H || 236,
    top = o.top || H * 0.42,
    D = (vals.length ? vals : [6, 10, 7]).map(v => (typeof v === "object" ? v : { v })),
    hs = D.map(d => Math.max(0, d.v || 0) * (d.j ? 0.6 : 1)),
    n = hs.length,
    mx = Math.max(...hs) || 1,
    pw = o.pw || W /* szczyty tylko w tej części szerokości, dalej sam stok (obrazy 9:16) */,
    w = pw / n,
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
  /* słońce z dala od najwyższych szczytów, żeby nie wchodziło pod podpis (szczyty liczone niżej) */
  const slonce = () => {
    const cz = X.map((x, i) => [Y[i], x])
        .sort((a, b) => a[0] - b[0])
        .slice(0, 2),
      sx = [0.6, 0.7, 0.8, 0.9].map(v => v * W).sort((a, b) => Math.min(...cz.map(c => Math.abs(b - c[1]))) - Math.min(...cz.map(c => Math.abs(a - c[1]))))[0],
      sy = H * 0.3,
      cl = (x, y, k) =>
        `<path transform="translate(${f(x)} ${f(y)}) scale(${k})" d="M0 0a5 5 0 0 1 4-10a8 8 0 0 1 15-3a7 7 0 0 1 11 4a5 5 0 0 1 6 9z" fill="#fff" opacity=".55"/>`;
    let z = o.seed || 7;
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647;
    return o.pora
      ? poraNiebo(o.pora, "s", W, H, los, sx, sy) + (o.pora === "n" ? "" : cl(sx > W * 0.7 ? W * 0.5 : W * 0.86, H * 0.36, 1))
      : `<circle cx="${f(sx)}" cy="${f(sy)}" r="32" fill="#fff3d6" opacity=".28"/><circle cx="${f(sx)}" cy="${f(sy)}" r="18" fill="#fff6e0"/>` +
          cl(W * 0.12, H * 0.3, 1.1) +
          cl(W * 0.55, H * 0.24, 0.9);
  };
  const far = C.far.map(([c, op], i) => `<path d="${ridge(H * (i ? 0.63 : 0.51), H * (i ? 0.1 : 0.1), i ? 15 : 18)}" fill="${c}" opacity="${op}"/>`).join("");
  /* główna grań */
  const X = hs.map((_, i) => (pw * (i + 0.5 + (rnd() - 0.5) * 0.14)) / n),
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
  /* jezioro: woda w niecce za pierwszym wzgórzem, u stóp góry; brzeg z przodu ją przycina */
  const LK = X.map((x, i) => [x, Math.max(26, Math.min(70, w * 0.6))]).filter((_, i) => D[i].j);
  let trees = "";
  for (let i = 0; i < W / 14; i++) {
    const x = rnd() * W,
      u = 0.45 + rnd() * 0.65;
    if (Math.abs(x - hx) < 15 || LK.some(l => Math.abs(x - l[0]) < l[1] + 4)) continue;
    trees += `M${f(x)} ${f(hill(x) + 3 - 16 * u)}l${P([[3.4 * u, 5.8 * u]])}h${f(-1.4 * u)}l${P([[2.8 * u, 4.8 * u]])}h${f(-1.4 * u)}l${P([[2.7 * u, 5.5 * u]])}h${f(-12.2 * u)}l${P([[2.7 * u, -5.5 * u]])}h${f(-1.4 * u)}l${P([[2.8 * u, -4.8 * u]])}h${f(-1.4 * u)}z`;
  }
  const hy = hill(hx) + 4,
    hut = `<path d="M${f(hx - 9)} ${f(hy)}v-8l9-7 9 7v8z" fill="${C.tree}"/><path d="M${f(hx - 5)} ${f(hy - 7)}h3.5v3.5h-3.5zM${f(hx + 1)} ${f(hy - 7)}h3.5v3.5h-3.5z" fill="#ffd27a"/>`,
    lakes = LK.map(([x, l]) => {
      const y = Math.min(hill(x - l * 0.7), hill(x), hill(x + l * 0.7));
      return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(l)}" ry="8" fill="${o.pora ? poraKol(NIEBO.s[o.pora])("#3f97ad") : "#5fb4c4"}"/><path d="M${f(x - l * 0.6)} ${f(y - 3)}h${f(l * 0.5)}M${f(x + l * 0.05)} ${f(y - 1)}h${f(l * 0.5)}" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".5"/>`;
    }).join("");
  /* podpisy zawsze na wierzchu */
  const txt = D.map((d, i) =>
    d.t ? `<text x="${f(o.pw ? X[i] : Math.max(26, Math.min(W - 26, X[i])))}" y="${f(Y[i] - 7)}">${esc(String(d.t))}</text>` : ""
  ).join("");
  return `<svg class="gran" aria-hidden="true" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><defs>${grad("k", C.sky, 0, H * 0.82)}${grad("l", C.land, top, H)}${grad("d", C.shade, top, H)}${clip}</defs><rect width="${W}" height="${H}" fill="url(#${id}k)"/>${sky}${m === "w" ? "" : slonce()}${far}<path d="${land}" fill="url(#${id}l)"/><path d="${shade}" fill="url(#${id}d)"/>${rock}<path d="${gully}" fill="${C.gully}" opacity=".45"/><path d="${glint}" fill="${C.glint}" opacity=".45"/>${lakes}<path d="M-4 ${H}L${P(hp)}V${H}z" fill="${C.front}"/><path d="${trees}" fill="${C.tree}"/>${hut}${txt && `<g class="grt">${txt}</g>`}</svg>`;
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
/* Letni wyjazd: dni = lista tablic [{r, h}] (punkty dnia); szczyt dnia = najwyższy punkt. Bez wysokości: niska górka 700 bez liczby.
   Najwyżej 5 szczytów, żeby były duże: przy dłuższym wyjeździe dni łączą się w kolejne grupy, każda pokazuje swój najwyższy punkt. */
const granDni = (dni, o) => {
  const A = dni.map(L => {
      const b = L.map(x => ({ v: hikeHgt(x.r, x.h), n: hikeNameHgt(x.h), j: x.h.ct === "j" })).sort((a, b) => b.v - a.v)[0];
      return !b || !b.v ? { v: 700, j: !!(b && b.j), e: !b } : { v: b.v, j: b.j, t: b.n ? b.n + " m" : "" };
    }),
    pelne = A.filter(d => !d.e),
    B = A.length > 5 && pelne.length ? pelne : A, // dni bez planu nie rysują pustych górek, gdy wyjazd jest długi
    n = Math.min(5, B.length),
    L = Array.from({ length: n }, (_, i) =>
      B.slice(Math.round((i * B.length) / n), Math.round(((i + 1) * B.length) / n)).reduce((a, b) => (b.v > a.v ? b : a))
    ),
    mx = Math.max(...L.map(d => (d.t ? d.v : 0)));
  if (((o && o.W) || 390) / L.length < 90) L.forEach(d => d.v < mx && delete d.t); // ciasno: podpis tylko przy najwyższym
  return granSvg(L, Object.assign({ m: "s", las: 1700 }, o));
};

/* Rysunki okladki/<klucz>.svg: publiczne strony miejsc i obrazy linków (seo.mjs, podglady.py). Okładki wyjazdów w aplikacji rysuje 05c-okladki.js */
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
/* klucz okładki z miejsca wyjazdu; v = który to wyjazd w to samo miejsce (według daty) */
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
function odcLazy(el, more) {
  /* more = dołożone wiersze tej samej listy (el: tablica nowych elementów) */
  if (more) return el.forEach(x => odcSee(x));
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
  el.querySelectorAll(".oi").forEach(odcSee);
}
function odcSee(x) {
  if (ODC.has(x.firstElementChild.dataset.odc.slice(0, 8))) odcFill(x);
  else odcIO.observe(x);
}

/* Obrazki punktów 72×72 (pierwsze wejście). Ręcznie narysowane te sześć oraz Zakopane i Włochy z 05e-obrazki.js; reszta rysuje się sama: jezioro albo góra. */
const PKT_R = {
  "h-zakopane|Morskie Oko": [
    ["#3f94ab", "#8cc9d2", "#e3f1e6"],
    '<path d="M-1 48.0L-1 26.0L8 20.0L16 28.0L25 12.0L32 22.0L40 8.0L47 20.0L54 14.0L64 28.0L73 22.0L73 48.0z" fill="#8fa3a0"/><path d="M40 8.0L47 20.0L54 14.0L64 28.0L73 22.0L73 48.0L44 48.0L46 32.0z" fill="#647c7c"/><path d="M-1 50.0L-1 40.0L14 37.0L30 44.0L48 40.0L73 38.0L73 50.0z" fill="#2f6f4d"/><rect y="48" width="72" height="24" fill="#2e8a9c"/><path d="M12 55.0h18.0M38 60.0h22.0M20 66.0h12" stroke="#a9dde4" stroke-width="1.4" stroke-linecap="round"/>'
  ],
  "h-zakopane|Wielki Giewont (1895 m)": [
    ["#5fa9d6", "#a9d6ea", "#eaf4ee"],
    '<path d="M41.1 16.0a2.9 2.9 0 0 1 2.1 -5.5a4.6 4.6 0 0 1 8.4 -1.7a3.8 3.8 0 0 1 6.3 2.1a2.7 2.7 0 0 1 3.4 5.0z" fill="#ffffff" opacity="0.9"/><path d="M-1 72.0L-1 46.0L9 40.0L15 31.0L20 33.0L27 22.0L33 19.0L38 24.0L44 22.0L50 30.0L57 35.0L62 43.0L73 49.0L73 72.0z" fill="#b9b3a4"/><path d="M33 19.0L38 24.0L44 22.0L50 30.0L57 35.0L62 43.0L73 49.0L73 72.0L40 72.0L37 50.0L40 38.0z" fill="#87857c"/><path d="M33 19.0v-8.0M30.4 14.0h5.2" stroke="#3a3f45" stroke-width="1.3"/><path d="M-1 72.0L-1 54.0L14 47.0L30 55.0L46 50.0L60 57.0L73 53.0L73 72.0z" fill="#4f9a55"/><path d="M-1 72.0L-1 64.0L24 60.0L50 66.0L73 61.0L73 72.0z" fill="#2c6a42"/>'
  ],
  "h-zakopane|Rysy": [
    ["#4a4a86", "#a3708f", "#f2ad8c"],
    '<path d="M-1 72.0L-1 44.0L8 34.0L13 37.0L22 20.0L26 24.0L35 10.0L41 19.0L45 17.0L55 31.0L60 29.0L73 46.0L73 72.0z" fill="#c9a5a4"/><path d="M35 10.0L41 19.0L45 17.0L55 31.0L60 29.0L73 46.0L73 72.0L38 72.0L41 48.0L35 34.0z" fill="#76597f"/><path d="M22 20.0L26 24.0L24 38.0L30 52.0L18 44.0z" fill="#8f6d8c"/><path d="M-1 72.0L-1 58.0L18 52.0L40 60.0L58 54.0L73 60.0L73 72.0z" fill="#3d3a63"/>'
  ],
  "h-karpacz|Śnieżka": [
    ["#7d86bd", "#c3b3d2", "#f6dcd2"],
    '<path d="M-1 72.0L-1 54.0L16 48.0L36 22.0L39 22.0L58 47.0L73 52.0L73 72.0z" fill="#8f86a8"/><path d="M39 22.0L58 47.0L73 52.0L73 72.0L42 72.0L45 50.0L38 38.0z" fill="#665f85"/><ellipse cx="36" cy="20.5" rx="4.6" ry="2" fill="#ffffff"/><ellipse cx="41" cy="18.4" rx="3.4" ry="1.7" fill="#ffffff"/><path d="M-1 72.0L-1 62.0L20 57.0L46 63.0L73 58.0L73 72.0z" fill="#3f5a4a"/>'
  ],
  "h-zakopane|Kasprowy Wierch (1987 m)": [
    ["#f39a57", "#fbcf97", "#ffeccb"],
    '<path d="M-1 72.0L-1 50.0L14 40.0L26 30.0L40 24.0L50 31.0L62 38.0L73 48.0L73 72.0z" fill="#6fae5c"/><path d="M40 24.0L50 31.0L62 38.0L73 48.0L73 72.0L44 72.0L47 50.0L41 40.0z" fill="#3d7a4d"/><path d="M36 26.0L36 20.0L45 20.0L45 27.0z" fill="#6b4a33"/><path d="M-1 62.0L38 21" stroke="#4a3524" stroke-width="1"/><rect x="13" y="47" width="8" height="6" rx="1.6" fill="#c4452f"/><path d="M-1 72.0L-1 66.0L30 60.0L73 64.0L73 72.0z" fill="#235a3c"/>'
  ],
  "h-zawoja|Babia Góra": [
    ["#e8743f", "#f7ab56", "#ffe1a0"],
    '<circle cx="24" cy="33" r="9" fill="#fff3cf"/><path d="M-1 72V46.0Q20 40 40 29.0T73 44.0V72z" fill="#8a4a3a"/><path d="M-1 72V58.0Q24 48 44 56.0T73 54.0V72z" fill="#5a2f33"/>'
  ]
};
const JEZ_RE =
  /jezior|jezero|(^|\s)staw(\s|$)|morskie oko|pleso|see($|[ (])|^(lago|laghi|lac|lacs|lej|lai|lacul|laguna|lagoa|lagos|loch|lake|estany|llyn)\s|\s(lake|lakes|tarn)($|[ (])|vatn$|[- ]k[oö]l($|[ (])/i;
const jezioroNazwa = n => JEZ_RE.test(n);
const pktSeed = s => [...String(s)].reduce((q, c) => (q * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;
const PKT_SKY = [
  ["#5fa9d6", "#a9d6ea", "#eaf4ee"],
  ["#7d86bd", "#c3b3d2", "#f6dcd2"],
  ["#f39a57", "#fbcf97", "#ffeccb"],
  ["#3f94ab", "#8cc9d2", "#e3f1e6"]
];
function pktRama(sky, body) {
  const id = "pk" + ++grN;
  return `<svg class="pkt" viewBox="0 0 72 72" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2=".75">${sky.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join("")}</linearGradient></defs><rect width="72" height="72" fill="url(#${id})"/>${body}</svg>`;
}
/* góra: wysokość (m) tylko dla kształtu, wyższa = strzelistsza i skalista */
function goraSvg(hgt, seed, m = "s") {
  let q = pktSeed(seed);
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647,
    f = v => Math.round(v * 10) / 10,
    P = p => p.map(c => f(c[0]) + " " + f(c[1])).join("L");
  for (let i = 0; i < 4; i++) rnd();
  const w = m === "w",
    k = Math.max(0, Math.min(1, ((hgt || 1300) - 600) / 2600)),
    sky = w ? ["#33508a", "#a493b6", "#f2bfa4"] : PKT_SKY[Math.floor(rnd() * 4)],
    [lit, dark] = w ? ["#e4eefc", "#a9c3ea"] : k > 0.55 ? ["#c4b8a6", "#857f78"] : ["#7db565", "#478253"],
    y = 32 - 21 * k,
    x = 26 + rnd() * 20,
    n = [];
  /* boki łamane w trzech miejscach, u wyższych gór ostrzej */
  const side = (d, e) => {
    for (const t of [0.22, 0.48, 0.74])
      n.push([x + (e - x) * (t + (rnd() - 0.5) * 0.1), y + (56 - y) * (Math.pow(t, k > 0.4 ? 0.85 : 1.25) + (rnd() - 0.5) * 0.12)]);
    n.push([e, 54 + rnd() * 5]);
    const r = n.splice(0);
    return d < 0 ? r.reverse() : r;
  };
  const l = side(-1, -2),
    r = side(1, 74),
    far = [
      [-1, 44 - rnd() * 8],
      [12, 36 - rnd() * 8],
      [24, 44 - rnd() * 5],
      [46, 43 - rnd() * 5],
      [60, 33 - rnd() * 8],
      [73, 42 - rnd() * 8]
    ],
    rib = [
      [x + 3, 72],
      [x + 5 - rnd() * 3, y + (72 - y) * 0.62],
      [x - 2 + rnd() * 3, y + (72 - y) * 0.34]
    ],
    hill = [
      [-1, 60 + rnd() * 4],
      [18, 57 + rnd() * 3],
      [44, 62 + rnd() * 3],
      [73, 57 + rnd() * 4]
    ];
  return pktRama(
    sky,
    `<path d="M-1 72L${P(far)}V72z" fill="${w ? "#7389b8" : dark}" opacity=".4"/><path d="M${P([...l, [x, y], ...r])}V72H-1z" fill="${lit}"/><path d="M${P([[x, y], ...r])}V72L${P(rib)}z" fill="${dark}"/><path d="M-1 72L${P(hill)}V72z" fill="${w ? "#2f5f9f" : "#2c6a42"}"/>`
  );
}
function jezioroSvg(seed) {
  let q = pktSeed(seed);
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647,
    f = v => Math.round(v * 10) / 10,
    P = p => p.map(c => f(c[0]) + " " + f(c[1])).join("L");
  for (let i = 0; i < 4; i++) rnd();
  const sky = PKT_SKY[Math.floor(rnd() * 4)],
    x = 22 + rnd() * 26,
    y = 11 + rnd() * 8,
    l = [
      [-1, 26 + rnd() * 10],
      [x * 0.45, 24 + rnd() * 8],
      [x * 0.7, 28 + rnd() * 5]
    ],
    r = [
      [x + (73 - x) * 0.3, y + 13 + rnd() * 5],
      [x + (73 - x) * 0.6, y + 9 + rnd() * 9],
      [73, 28 + rnd() * 8]
    ],
    s = 44 + rnd() * 4;
  return pktRama(
    sky,
    `<path d="M${P([...l, [x, y], ...r])}V52H-1z" fill="#9fb0ab"/><path d="M${P([[x, y], ...r])}V52H${f(x + 4)}L${f(x + 1)} ${f(y + 18)}z" fill="#6d8583"/><path d="M-1 52V${f(s - 5 - rnd() * 4)}L${P(
      [
        [16, s - 8 + rnd() * 5],
        [34, s],
        [54, s - 2 - rnd() * 4],
        [73, s - 7]
      ]
    )}V52z" fill="#2f6f4d"/><rect y="${f(s + 3)}" width="72" height="30" fill="#2e8a9c"/><path d="M${f(8 + rnd() * 8)} 56h18M${f(34 + rnd() * 8)} 61h20M${f(16 + rnd() * 8)} 66h12" stroke="#a9dde4" stroke-width="1.4" stroke-linecap="round"/>`
  );
}
/* punkt letni (h) albo całe miejsce (bez h) */
function punktSvg(r, h) {
  const n = h ? h.n : r.n,
    k = h && PKT_R[r.id + "|" + n],
    p = typeof k === "function" ? k() : k;
  if (p) return pktRama(p[0], p[1]);
  if (jezioroNazwa(n)) return jezioroSvg(r.id + n);
  return goraSvg(h ? hikeHgt(r, h) : Math.max(0, ...(r.hikes || []).filter(x => !x.del).map(x => hikeHgt(r, x))), r.id + n);
}
