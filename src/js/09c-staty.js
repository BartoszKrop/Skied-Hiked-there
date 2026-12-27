/* ===== Staty: „Moje” – góry sezonów (dane składa renderStats w 10g), „Rankingi” – podium i ranking społeczności ===== */
const STSEL = { w: null, s: null }; /* wybrany sezon (zima) / rok (lato); null = najnowszy */
let STM = null; /* dane gór i przycisków z ostatniego renderStats */
const STX = {}; /* przewinięcie gór w bok, osobno zima i lato */
let RKWHO = "all"; /* czyje rankingi: all = wszystkich, me = moje */
const RKMY = { w: null, s: null }; /* wybrany mój ranking; null = pierwszy, w którym coś jest */
const RKSEL = { w: "cr", s: "ch" }; /* wybrany ranking społeczności */
let comKind = { cv: "h", cp: "h" }; /* lato, „Popularne” i „Planowane”: h = szlaki (domyślnie), p = miejsca */

const rkNm = r => `<span class="rkl" data-id="${esc(r.id)}">${esc(sname(r))}</span>${mrest(r) ? `<div class="small mrest">${esc(mrest(r))}</div>` : ""}`;
const rkStars = n => (n ? `<span style="color:var(--warn)">${"★".repeat(n)}</span>` : `<span class="small">bez oceny</span>`);
const rkMoreBtn = (key, tot) =>
  tot > 10
    ? `<button class="btn" data-rkmore="${key}" style="width:100%;margin-top:8px">${RKOPEN[key] ? "Pokaż tylko top 10" : "Pokaż wszystkie (" + tot + ")"}</button>`
    : "";
/* klik w miejsce lub szlak (rankingi i góry): karta miejsca, a latem przy szlaku od razu jego strona */
function rkOpen(k) {
  if (!k || !k.dataset.id || !byId[k.dataset.id]) return;
  openSheet(k.dataset.id);
  if (MODE === "s" && k.dataset.hi != null) trvOpen(k.dataset.id, +k.dataset.hi);
}

/* ---------- góry sezonów ---------- */
/* ---------- krajobraz Statów (wariant A): niebo, słońce, pasma za mgłą, szczyty i lasy; wybrany szczyt bliżej, z chorągiewką ---------- */
const SC_K = {
  sd: {
    nie: ["#141b33", "#33345a", "#85586a", "#d99a6c"],
    sl: "#ffd9a8",
    p1: ["#5d5470", "#8a6f72"],
    p2: ["#47495e", "#6b635f"],
    dj: ["#76807a", "#4a6656", "#647868"],
    dc: ["#5b6a62", "#3f5a4c", "#526858"],
    bj: ["#ffe3bd", "#d9b48c", "#548664", "#326f53"],
    bc: ["#8d7564", "#6a6d58", "#2a5a4c", "#1e4b3f"],
    h1: ["#1f5040", "#163f33"],
    h2: ["#0f2f27", "#0a231d"],
    fl: "#ff7a50",
    cy: "#fff"
  },
  w: {
    nie: ["#12244f", "#3a5597", "#a88fb9", "#f6bfa8"],
    sl: "#ffe2cf",
    p1: ["#7f86b8", "#c3a5bb"],
    p2: ["#6478b4", "#a89dc2"],
    dj: ["#b9b6d6", "#8fa0d0", "#a9a6cd"],
    dc: ["#7d8cc2", "#6a80bb", "#908fc0"],
    bj: ["#fff3ee", "#f4e3ea", "#c9d8f5", "#8fb0e6"],
    bc: ["#a9b3e0", "#8ba2da", "#5f86cc", "#4270bb"],
    h1: ["#2c5aa6", "#1f4688"],
    h2: ["#17366f", "#0f2856"],
    fl: "#ffb45e",
    cy: "#fff"
  }
};
/* lato, jasny motyw: niebo według pory dnia tam, gdzie jest telefon; w nocy świt */
Object.assign(SC_K, {
  swit: {
    sl: "#fff1d6",
    fl: "#e4532f",
    cy: "#1d2f35",
    nie: ["#8a83b5", "#c9a4ba", "#f3c3b0", "#fde2c2"],
    p1: ["#b7a3bf", "#ecc9bb"],
    p2: ["#9c8fb0", "#dcb9b3"],
    dj: ["#d5b9b9", "#b0a5a8", "#d8c1b8"],
    dc: ["#a08fa8", "#8d8a9a", "#bfa8ac"],
    bj: ["#fff1e6", "#ecc0a8", "#92a886", "#5f8a72"],
    bc: ["#a37f8c", "#7f6f86", "#4b7266", "#365d58"],
    h1: ["#3d6a5e", "#2d544c"],
    h2: ["#22433f", "#173331"]
  },
  dzien: {
    sl: "#fffbe6",
    fl: "#e4532f",
    cy: "#1d2f35",
    nie: ["#5ea9d8", "#93c9e6", "#c9e5ef", "#eef6ee"],
    p1: ["#a9cbd8", "#d7e8e4"],
    p2: ["#83b1bd", "#c3dbd2"],
    dj: ["#c6d6cf", "#9cc4ae", "#c9ddcc"],
    dc: ["#8fb0b0", "#7faa9b", "#b2cfbf"],
    bj: ["#ffffff", "#d9d2c4", "#86bd6f", "#4f9a5c"],
    bc: ["#a8a59e", "#85877f", "#3f8054", "#2c6b48"],
    h1: ["#2f7a4c", "#226540"],
    h2: ["#1b5238", "#123f2b"]
  },
  zachod: {
    sl: "#fff1c9",
    fl: "#e4532f",
    cy: "#1d2f35",
    nie: ["#e2693a", "#f08a4b", "#f7b267", "#ffdc9c"],
    p1: ["#e59a63", "#f6c78a"],
    p2: ["#cf7c52", "#eeb079"],
    dj: ["#e0a578", "#c08a63", "#dfae80"],
    dc: ["#b56f52", "#a06a50", "#c98f69"],
    bj: ["#fff0d2", "#f2b57e", "#5fae6c", "#33935c"],
    bc: ["#a8684f", "#86604a", "#2c7a50", "#1f6a43"],
    h1: ["#247347", "#1b5f3b"],
    h2: ["#165032", "#0f3e27"]
  }
});
/* wschód i zachód z długości dnia w połowie Europy (47°N), środek dnia ok. 12:15, latem 13:15: do koloru nieba wystarczy */
function scPora(d = new Date()) {
  const n = (d - new Date(d.getFullYear(), 0, 1)) / 864e5,
    pol = (12.2 - 3.7 * Math.cos((2 * Math.PI * (n + 10)) / 365)) / 2,
    st = Math.max(new Date(d.getFullYear(), 0, 1).getTimezoneOffset(), new Date(d.getFullYear(), 6, 1).getTimezoneOffset()),
    mid = 12.25 + (d.getTimezoneOffset() < st ? 1 : 0),
    h = d.getHours() + d.getMinutes() / 60;
  if (h < mid - pol + 2 || h > mid + pol + 1) return "swit";
  return h > mid + pol - 1.5 ? "zachod" : "dzien";
}
const scKol = () => SC_K[MODE === "w" ? "w" : document.body.classList.contains("light") ? scPora() : "sd"];
let scN = 0;
/* o: {W, H, vals, k: wybrany (-1 = wszystkie w pełnym kolorze), lab: [podpisy nad szczytami], top: ile px zajmuje nagłówek i to, co na niebie} */
function scSvg(o) {
  const W = o.W,
    H = o.H,
    K = scKol(),
    v = o.vals,
    n = v.length,
    k = o.k,
    mx = Math.max(...v) || 1,
    id = "sc" + ++scN,
    B = H - 32,
    top = o.top + 62,
    f = x => Math.round(x * 10) / 10,
    pt = a => a.map(p => f(p[0]) + " " + f(p[1])).join("L");
  let z = 1;
  const los = () => (z = (z * 16807) % 2147483647) / 2147483647,
    sie = s => (z = s * 7919 + 13);
  const pasmo = (y, a, kr, s) => {
    sie(s);
    const fa = [
      [kr, 1],
      [kr * 0.46, 0.45],
      [kr * 0.2, 0.2],
      [kr * 0.09, 0.08]
    ].map(([q, w]) => ({ q, w, t: Array.from({ length: Math.ceil(W / q) + 4 }, los) }));
    const p = [];
    for (let x = -4; x <= W + 8; x += 4) {
      let sum = 0;
      fa.forEach(({ q, w, t }) => {
        const u = (x + 8) / q,
          i = Math.floor(u),
          r = u - i;
        sum += w * (t[i] + (t[i + 1] - t[i]) * r);
      });
      p.push([x, y - (sum / 1.73 - 0.5) * 2 * a]);
    }
    return p;
  };
  const pole = p => `M-4 ${H}L${pt(p)}L${W + 4} ${H}z`;
  const lam = (a, b, lv, s) => {
    if (!lv) return [b];
    const t = 0.38 + los() * 0.24,
      d = Math.hypot(b[0] - a[0], b[1] - a[1]),
      c = [a[0] + (b[0] - a[0]) * t + (los() - 0.5) * d * s, a[1] + (b[1] - a[1]) * t + (los() - 0.5) * d * s];
    return [...lam(a, c, lv - 1, s), ...lam(c, b, lv - 1, s)];
  };
  const drz = (x, y, h) => {
    const w = h * 0.23;
    return `M${f(x)} ${f(y - h)}q${f(w * 0.25)} ${f(h * 0.2)} ${f(w * 0.62)} ${f(h * 0.32)}l${f(-w * 0.26)} ${f(-h * 0.03)}q${f(w * 0.25)} ${f(h * 0.18)} ${f(w * 0.56)} ${f(h * 0.29)}l${f(-w * 0.32)} ${f(-h * 0.03)}q${f(w * 0.2)} ${f(h * 0.18)} ${f(w * 0.5)} ${f(h * 0.33)}l${f(-w * 2.2)} 0q${f(w * 0.3)} ${f(-h * 0.15)} ${f(w * 0.5)} ${f(-h * 0.33)}l${f(-w * 0.32)} ${f(h * 0.03)}q${f(w * 0.31)} ${f(-h * 0.11)} ${f(w * 0.56)} ${f(-h * 0.29)}l${f(-w * 0.26)} ${f(h * 0.03)}q${f(w * 0.37)} ${f(-h * 0.12)} ${f(w * 0.62)} ${f(-h * 0.32)}z`;
  };
  const yna = (p, x) => p[Math.max(0, Math.min(p.length - 2, Math.floor((x + 4) / 4)))][1];
  const las = (p, gest, h0, h1, s) => {
    sie(s);
    let d = "";
    for (let x = -6; x < W + 8; x += gest * (0.5 + los())) d += drz(x, yna(p, x) + 3, h0 + los() * los() * (h1 - h0));
    return d;
  };
  const szczyt = (x, y, w, s, c, moc) => {
    sie(s);
    const L = [x - w, B],
      R = [x + w * 1.05, B],
      A = [x, y],
      l = lam(L, A, 4, 0.13),
      r = lam(A, R, 4, 0.13),
      h = B - y,
      g = [A];
    for (let j = 1; j <= 6; j++) g.push([x + w * (0.02 + 0.035 * j) + (j % 2 ? 1 : -1) * w * 0.05 * (0.5 + los()), y + (h * j) / 6]);
    let zl = "",
      ja = "";
    if (moc) {
      [0.2, 0.42, 0.63].forEach(t => {
        const q = l[Math.round((1 - t) * (l.length - 1))],
          u = h * (0.2 + los() * 0.12);
        zl += `M${pt([
          [q[0] + w * 0.05, q[1] + h * 0.03],
          [q[0] + w * 0.13, q[1] + u * 0.62],
          [q[0] + w * 0.1, q[1] + u * 1.25],
          [q[0] + w * 0.03, q[1] + u * 0.7]
        ])}z`;
      });
      [0.24, 0.5].forEach(t => {
        const q = r[Math.round(t * (r.length - 1))],
          u = h * 0.24;
        ja += `M${pt([
          [q[0] - w * 0.04, q[1] + h * 0.04],
          [q[0] - w * 0.02, q[1] + u * 0.7],
          [q[0] - w * 0.11, q[1] + u * 1.3],
          [q[0] - w * 0.1, q[1] + u * 0.6]
        ])}z`;
      });
    }
    return `<path d="M${pt([L, ...l, ...r])}z" fill="url(#${id}${c}j)"/><path d="M${pt([A, ...r])}L${pt(g.slice(1).reverse())}z" fill="url(#${id}${c}c)"/>${moc ? `<path d="${zl}" fill="url(#${id}${c}c)" opacity=".5"/><path d="${ja}" fill="url(#${id}${c}j)" opacity=".3"/>` : ""}`;
  };
  const gra = (s, c, y1, y2) =>
    `<linearGradient id="${id}${s}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f(y1)}" y2="${f(y2)}">${c.map((x, i) => `<stop offset="${f((i / (c.length - 1)) * 100)}%" stop-color="${x}"/>`).join("")}</linearGradient>`;
  const sel = k < 0 ? 0 : k,
    X = i => (W * (i + 0.5)) / n,
    Y = i => B - (B - top) * (i === k || k < 0 ? 0.62 + (0.38 * v[i]) / mx : 0.34 + (0.56 * v[i]) / mx),
    yk = Y(sel);
  const p1 = pasmo(H - 182, 26, 96, MODE === "w" ? 9 : 5),
    p2 = pasmo(H - 150, 24, 74, 21),
    h1 = pasmo(H - 68, 9, 130, 31),
    h2 = pasmo(H - 38, 7, 170, 12),
    sx = sel > (n - 1) / 2 ? W * 0.21 : W * 0.77,
    sy = H - 214;
  let gwiazdy = "";
  if (MODE === "w") {
    sie(3);
    gwiazdy = Array.from(
      { length: Math.round(W / 11) },
      () => `<circle cx="${f(los() * W)}" cy="${f(los() * (H - 300))}" r="${f(0.5 + los() * 0.8)}" fill="#fff" opacity="${f(0.35 + los() * 0.5)}"/>`
    ).join("");
  }
  const w2 = Math.min(122, Math.max(60, (W / n) * 1.55)),
    wd = Math.min(76, Math.max(40, W / n));
  const szczyty =
    k < 0
      ? [0, ...v.map((_, i) => i).slice(1)]
          .sort((a, b) => v[a] - v[b])
          .map(i => szczyt(X(i), Y(i), w2 * 0.9, i * 5 + 40, "b", 1))
          .join("")
      : v.map((_, i) => (i === k ? "" : szczyt(X(i), Y(i), wd, i * 5 + 3, "d", 0))).join("") + szczyt(X(k), yk, w2, k * 5 + 40, "b", 1);
  const flaga =
    k < 0
      ? ""
      : `<path d="M${f(X(sel))} ${f(Y(sel) + 3)}v-27" stroke="${K.cy}" stroke-width="2" stroke-linecap="round"/><path d="M${f(X(sel) + 1)} ${f(Y(sel) - 24)}l17 5.5-17 6z" fill="${K.fl}"/>`;
  const txt = (o.lab || [])
    .map((t, i) => {
      if (!t) return "";
      const big = i === k,
        px = big ? Math.max(70, Math.min(W - 70, X(i))) : X(i);
      return `<text x="${f(px)}" y="${f(big ? Math.max(o.top + 36, Math.min(Y(i) - 32, ...[i - 1, i + 1].filter(j => j >= 0 && j < n).map(j => Y(j) - 34))) : Y(i) - 8)}" text-anchor="middle" fill="${K.cy}" style="font:800 ${big ? 38 : 19}px var(--fd)" opacity="${big ? 1 : 0.78}">${esc(t)}</text>`;
    })
    .join("");
  const g2 = h2.map(p => [p[0], p[1] + (Math.abs(p[0] - W / 2) < W * 0.38 ? 4 : -10)]);
  return `<svg class="sc-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs>${gra("n", K.nie, 0, H - 120)}${gra("p", K.p1, H - 214, H - 100)}${gra("q", K.p2, H - 180, H - 80)}${gra("dj", K.dj, top, H - 60)}${gra("dc", K.dc, top, H - 60)}${gra("bj", K.bj, yk, B - 6)}${gra("bc", K.bc, yk, B - 6)}${gra("h", K.h1, H - 80, H - 22)}${gra("g", K.h2, H - 52, H)}<radialGradient id="${id}s"><stop offset="0" stop-color="${K.sl}" stop-opacity=".95"/><stop offset=".3" stop-color="${K.sl}" stop-opacity=".4"/><stop offset="1" stop-color="${K.sl}" stop-opacity="0"/></radialGradient></defs><path fill="url(#${id}n)" d="M0 0h${W}v${H}H0z"/>${gwiazdy}<circle cx="${f(sx)}" cy="${sy}" r="120" fill="url(#${id}s)"/><circle cx="${f(sx)}" cy="${sy}" r="25" fill="${K.sl}"/><path d="${pole(p1)}" fill="url(#${id}p)"/><path d="${pole(p2)}" fill="url(#${id}q)"/>${szczyty}<path d="${las(h1, 7, 8, 19, 8)}${pole(h1)}" fill="url(#${id}h)"/><path d="${las(g2, 11, 12, 20, 5)}${drz(8, H - 28, 74)}${drz(27, H - 24, 50)}${drz(W - 11, H - 28, 66)}${drz(W - 29, H - 24, 42)}${pole(h2)}" fill="url(#${id}g)"/>${flaga}${txt}</svg>`;
}
/* wysokość sceny: pod nagłówkiem (na telefonie nagłówek leży na niebie) */
const scHead = () => (matchMedia("(max-width:699px)").matches ? document.querySelector("header").offsetHeight : 0);
const SC_H = 340,
  SMT_COL = 58; /* najmniej tyle na szczyt; przy większej liczbie sezonów góry przewija się w bok */
const ST_V = [7.4, 10, 5.6];
/* bez dwóch sezonów z datami: na szczytach Twoje trzy największe miejsca (środek = pierwsze) */
const stTop = (T, H, hd) =>
  T.length
    ? `<div class="rks-pk">${[1, 0, 2]
        .map((i, k) => {
          const x = T[i];
          if (!x) return "<span></span>";
          const y = H - 32 - (H - 32 - hd) * (0.62 + (0.38 * ST_V[k]) / 10);
          return `<button type="button" data-id="${esc(x.id)}"><span class="rks-lab" style="bottom:${Math.round(H - y + 6)}px"><b>${esc(x.n)}</b><span>${x.val}</span></span></button>`;
        })
        .join("")}</div>`
    : "";
function stMountain() {
  const host = $("stsc").querySelector(".smt-scroll");
  if (!host || !STM) return;
  const cw = host.clientWidth,
    L = STM.list,
    hd = scHead(),
    n = L.length || 3,
    W = Math.round(Math.max(cw || 390, n * SMT_COL)),
    H = SC_H + hd;
  STM.cw = cw;
  STM.hd = hd;
  $("stsc").style.setProperty("--sc-h", H + "px");
  host.innerHTML = `<div class="smt-in" style="width:${W}px">${scSvg({
    W,
    H,
    top: hd,
    vals: L.length ? L.map(x => x.val) : ST_V,
    k: L.length ? L.findIndex(x => x.k === STM.sel) : -1,
    lab: L.map(x => (x.k === STM.sel ? tr(x.head) : x.peak))
  })}${L.length ? "" : stTop(STM.top || [], H, hd)}<div class="smt-cols">${L.map(x => `<button type="button" data-sk="${x.k}" aria-pressed="${x.k === STM.sel}" aria-label="${x.aria}"><span>${x.lab}</span></button>`).join("")}</div></div>`;
  if (cw) {
    host.scrollLeft = STX[MODE] ?? host.scrollWidth;
    host.onscroll = () => (STX[MODE] = host.scrollLeft);
  }
}

/* ---------- Rankingi ---------- */
const rkKinds = () =>
  MODE === "w"
    ? [
        [
          ["cr", "Najlepsze"],
          ["cv", "Popularne"],
          ["cp", "Planowane"],
          ["cf", "Trasy"]
        ],
        [
          ["cn", "Najwięcej ocen"],
          ["ck", "Najwięcej km jednego dnia"],
          ["cpl", "Polskie ośrodki"]
        ]
      ]
    : [
        [
          ["ch", "Najlepsze"],
          ["cv", "Popularne"],
          ["cp", "Planowane"]
        ],
        [
          ...(HUBRATE
            ? [
                ["cr", "Najwyżej oceniane miejsca"],
                ["cn", "Najwięcej ocen miejsc"]
              ]
            : []),
          ["chn", "Najwięcej ocen szlaków"],
          ["cs", "Szarlotki (ranking ogólny)"],
          ["cpl", "Polskie szlaki"]
        ]
      ];

/* pozycje rankingu: {n: nazwa, sub, val, id, hi, vis}; kolejność i liczby jak dotąd (ranking społeczności) */
function rkData(pick) {
  const W = MODE === "w",
    cm = COM[MODE],
    wait = { wait: 1 },
    msg = t => ({ msg: t }),
    out = (L, empty, all) => (L.length ? { L: all ? L : L.slice(0, 50) } : { msg: empty }),
    pl = x => x + " " + plur(x, "osoba", "osoby", "osób"),
    star = a => "★ " + fmtAvg(a),
    cc = r => r.c.split(",")[0],
    seen = id => !RO && isVis(id),
    place = (r, val, sub) => ({
      n: sname(r),
      sub: sub ?? [mrest(r), cname(cc(r))].filter(Boolean).map(esc).join(" · "),
      at: mrest(r),
      val,
      id: r.id,
      vis: seen(r.id)
    }),
    hike = (x, val) => ({
      n: x.h.n,
      sub: esc(sname(x.r)),
      val,
      id: x.r.id,
      hi: x.i,
      vis: !RO && !!(visits[x.r.id] && visits[x.r.id].done && visits[x.r.id].done[x.i])
    }),
    hikes = (src, ok) => {
      const L = [];
      R.forEach(r => {
        const m = src[r.id] || {};
        Object.keys(m).forEach(i => {
          if (r.hikes[i] && !r.hikes[i].del && ok(m[i], r)) L.push({ h: r.hikes[i], i, r, ...m[i] });
        });
      });
      return L;
    },
    rr = RATE[MODE] || {},
    rated = () => R.filter(r => rr[r.id] && rr[r.id].n > 0);
  if (pick === "cf") {
    if (!PSF.done) return wait;
    const L = Object.entries(PSF.n)
      .map(([k, n]) => {
        const r = psResort(k),
          p = k.split("|");
        if (!r || !(n > 0)) return null;
        const nr = p.length === 3 ? PS_NAMES[k] || p[1] : "",
          name = !nr ? "Trasa bez numeru i nazwy" : psIsNum(nr) ? "Trasa " + nr : nr;
        return {
          n: name,
          at: sname(r) /* numer trasy bez ośrodka nic nie mówi: na podium dopisujemy ośrodek */,
          sub: (p.length === 3 ? `<i class="rkps ps${p[2]}"></i>` : "") + esc(sname(r)),
          val: `${n} ${IC.heart}`,
          id: r.id,
          vis: seen(r.id),
          c: n
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, "pl"));
    return out(L, "Jeszcze nikt nie dodał ulubionych tras.");
  }
  if (!cm) return wait;
  if (pick === "ck") {
    if (!COMK) return wait;
    if (COMK.err) return msg("Ten ranking wymaga uruchomienia pliku social13.sql w Supabase.");
    return out(
      COMK.filter(x => byId[x.pid])
        .sort((a, b) => b.km - a.km)
        .map(x => place(byId[x.pid], Math.round(x.km * 10) / 10 + " km")),
      "Jeszcze nikt nie ma zapisanych km z jednego dnia."
    );
  }
  if (cm.err) return msg("Ranking społeczności nie jest jeszcze włączony. Właściciel apki musi uruchomić plik SQL w Supabase.");
  if (pick === "cpl") {
    const PL = R.filter(r => cc(r) === "PL");
    if (W) {
      const q = r => (rr[r.id] && rr[r.id].n ? rr[r.id].a : 0),
        p = r => (cm[r.id] && cm[r.id].v) || 0;
      return out(
        PL.filter(r => q(r) || p(r))
          .sort((a, b) => q(b) - q(a) || p(b) - p(a))
          .map(r => place(r, q(r) ? star(q(r)) : "–", pl(p(r)))),
        "Jeszcze nikt nie zaznaczył polskich ośrodków.",
        true
      );
    }
    return out(
      hikes(RATEH, (m, r) => cc(r) === "PL" && m.n > 0)
        .sort((a, b) => b.a - a.a || b.n - a.n)
        .map(x => hike(x, `${star(x.a)} <small>(${x.n})</small>`)),
      "Jeszcze nikt nie ocenił polskich szlaków.",
      true
    );
  }
  if ((pick === "cv" || pick === "cp") && !W && comKind[pick] === "h") {
    const k = pick === "cv" ? "v" : "p",
      o = k === "v" ? "p" : "v";
    if (!COMH) return wait;
    if (COMH.err) return msg("Ranking szlaków wymaga uruchomienia pliku social10.sql w Supabase.");
    return out(
      hikes(COMH, m => m[k] > 0)
        .sort((a, b) => b[k] - a[k] || b[o] - a[o] || a.h.n.localeCompare(b.h.n, "pl"))
        .map(x => hike(x, pl(x[k]))),
      k === "v" ? "Jeszcze nikt nie odhaczył tu szlaków." : "Jeszcze nikt nie zaplanował tu szlaków."
    );
  }
  if (pick === "cv" || pick === "cp") {
    const k = pick === "cv" ? "v" : "p",
      o = k === "v" ? "p" : "v";
    return out(
      R.filter(r => cm[r.id] && cm[r.id][k] > 0)
        .sort((a, b) => cm[b.id][k] - cm[a.id][k] || cm[b.id][o] - cm[a.id][o] || a.n.localeCompare(b.n, "pl"))
        .map(r => place(r, pl(cm[r.id][k]))),
      k === "v" ? "Jeszcze nikt nie zaznaczył tu odwiedzin." : "Jeszcze nikt nie dodał tu planów."
    );
  }
  if (pick === "cr")
    return out(
      rated()
        .sort((a, b) => rr[b.id].a - rr[a.id].a || rr[b.id].n - rr[a.id].n)
        .map(r => place(r, `${star(rr[r.id].a)} <small>(${rr[r.id].n})</small>`)),
      "Jeszcze nikt nie ocenił miejsc."
    );
  if (pick === "cn")
    return out(
      rated()
        .sort((a, b) => rr[b.id].n - rr[a.id].n || rr[b.id].a - rr[a.id].a)
        .map(r => place(r, `${rr[r.id].n} <small>(${star(rr[r.id].a)})</small>`)),
      "Jeszcze nikt nie ocenił miejsc."
    );
  if (pick === "cs") {
    if (!COMP) return wait;
    if (COMP.err) return msg("Ranking szarlotek wymaga uruchomienia pliku SQL w Supabase.");
    return out(
      COMP.slice()
        .sort((a, b) => (a.a == null) - (b.a == null) || (b.a || 0) - (a.a || 0) || b.nr - a.nr || b.ate - a.ate || a.n.localeCompare(b.n, "pl"))
        .map(x => ({
          n: x.n,
          sub: `${byId[x.pid] ? esc(sname(byId[x.pid])) + " · " : ""}<span>jadło: ${x.ate}</span>`,
          val: x.a == null ? "<small>bez ocen</small>" : `${star(x.a)} <small>(${x.nr})</small>`,
          vis: !RO && !!(visits[x.pid] && visits[x.pid].sz && visits[x.pid].sz[x.n])
        })),
      "Jeszcze nikt nie zaznaczył szarlotki.",
      true
    );
  }
  const L = hikes(RATEH, m => m.n > 0);
  return pick === "chn"
    ? out(
        L.sort((a, b) => b.n - a.n || b.a - a.a).map(x => hike(x, `${x.n} <small>(${star(x.a)})</small>`)),
        "Jeszcze nikt nie ocenił szlaków."
      )
    : out(
        L.sort((a, b) => b.a - a.a || b.n - a.n).map(x => hike(x, `${star(x.a)} <small>(${x.n})</small>`)),
        "Jeszcze nikt nie ocenił szlaków."
      );
}

/* podium: trzy szczyty (2., 1., 3.) w tym samym krajobrazie, wysokość = miejsce, podpis nad szczytem */
function rkPodium() {
  const host = $("rksc").querySelector(".rks-art");
  if (!host) return;
  const cw = host.clientWidth,
    W = Math.round(cw || 390),
    T = host._top || [],
    ord = [1, 0, 2].filter(i => T[i]),
    vals = ord.length ? ord.map(i => [10, 7.4, 5.6][i]) : [7.4, 10, 5.6],
    hd = scHead(),
    top = hd + 20,
    H = SC_H + hd + 20,
    mx = Math.max(...vals),
    B = H - 32;
  host._cw = cw;
  host._hd = hd;
  const box = $("rksc").firstElementChild;
  box.style.setProperty("--sc-h", H + "px");
  host.innerHTML =
    scSvg({ W, H, top, vals, k: -1 }) +
    `<div class="rks-pk">${ord
      .map((i, k) => {
        const x = T[i],
          y = B - (B - top - 62) * (0.62 + (0.38 * vals[k]) / mx); /* jak Y w scSvg */
        return `<button type="button"${x.id ? ` data-id="${esc(x.id)}"` : ""}${x.hi != null ? ` data-hi="${x.hi}"` : ""}><span class="rks-lab" style="bottom:${Math.round(H - y + 6)}px"><b>${esc(x.n)}</b>${x.at ? `<em>${esc(x.at)}</em>` : ""}<span>${x.val}${x.vis ? ` <span class="rkok" role="img" aria-label="Byłeś tu">${IC.check}</span>` : ""}</span></span><i>${i + 1}</i></button>`;
      })
      .join("")}</div>`;
}

/* moje rankingi z podium: te same pozycje co w rkData; reszta z listy OPTS w renderStats */
const myKinds = () =>
  MODE === "w"
    ? [
        ["mkm", "Km"],
        ["mfast", "Prędkość"],
        ["mdays", "Dni"],
        ["mrate", "Moje oceny"]
      ]
    : [
        ["mrate", "Moje oceny"],
        ["mhigh", "Najwyżej"],
        ["mlong", "Najdłużej"]
      ];
const MY_IN = ["kmvis", "fast", "days", "hikerate"]; /* z OPTS: mają już swój przycisk */
function myData(pick) {
  const W = MODE === "w",
    V = R.filter(r => isVis(r.id)),
    L = [],
    when = x => [+x.m ? MONTHS[+x.m - 1] : "", x.y].filter(Boolean).join(" "),
    day = t => (/^\d{4}-\d{2}-\d{2}$/.test(t || "") ? t.split("-").reverse().join(".") : ""),
    add = (r, c, val, sub, i) =>
      L.push({ n: i == null ? sname(r) : r.hikes[i].n.replace(/\s*\(\d{3,4}\s?m\)/, ""), sub: esc(sub || ""), val, id: r.id, hi: i, c }),
    num = (n, u) => (Math.round(n * 10) / 10).toLocaleString("pl-PL") + u;
  if (W)
    V.forEach(r => {
      const v = visits[r.id];
      if (pick === "mrate") v.r && add(r, v.r, "★ " + v.r, cname(r.c.split(",")[0]));
      else if (pick === "mdays") {
        const d = v.stays.reduce((q, x) => q + (+x.d || 0), 0);
        d && add(r, d, d + " " + plur(d, "dzień", "dni", "dni"), cname(r.c.split(",")[0]));
      } else
        v.stays.forEach(x => {
          if (pick === "mkm") +x.km > 0 && add(r, +x.km, num(+x.km, " km"), when(x));
          else {
            const D = (x.dl || []).filter(q => +q.vm > 0);
            D.length ? D.forEach(q => add(r, +q.vm, num(+q.vm, " km/h"), day(q.t) || when(x))) : +x.vm > 0 && add(r, +x.vm, num(+x.vm, " km/h"), when(x));
          }
        });
    });
  else
    R.forEach(r => {
      const v = visits[r.id];
      if (!v) return;
      doneIx(r, v).forEach(i => {
        const h = r.hikes[i],
          s = (v.hr && v.hr[i]) || 0,
          hg = +hikeNameHgt(h) || 0,
          t = Math.max(
            0,
            ...(
              String(h.t || "")
                .replace(/,/g, ".")
                .match(/[\d.]+(?=[^\d]*h)/g) || []
            ).map(Number)
          );
        if (pick === "mrate") s && add(r, s, "★ " + s, sname(r), i);
        else if (pick === "mhigh") hg && add(r, hg, hg + " m", sname(r), i);
        else t && add(r, t, esc(h.t), sname(r), i);
      });
    });
  return L.length
    ? { L: L.sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, "pl")) }
    : {
        msg: {
          mkm: "Brak km. Pojawią się po imporcie z Apple Health albo po wpisaniu km przy wizytach.",
          mfast: "Brak prędkości. Pojawią się po imporcie z Apple Health albo po wpisaniu przy wizytach.",
          mdays: "Brak dni. Dodaj dni narciarskie przy wizytach.",
          mrate: "Oceń miejsca, w których byłeś, a powstanie Twój ranking.",
          mhigh: "Odhacz szczyty, na których byłeś, a powstanie Twój ranking.",
          mlong: "Odhacz szlaki, które masz za sobą, a powstanie Twój ranking."
        }[pick]
      };
}

function renderRank() {
  const el = $("comrank");
  if (!el || !$("v-ranking").classList.contains("on")) return;
  const W = MODE === "w",
    md = MODE,
    me = RKWHO === "me",
    ok = me || !!(SBC && store && store.sb);
  let main, extra, pick, card;
  if (me) {
    main = myKinds();
    const O = renderStats("rank").OPTS;
    extra = O.filter(o => !MY_IN.includes(o[0]) && !(W && o[0] === "rating"));
    pick = RKMY[md];
    if (!main.concat(extra).some(k => k[0] === pick)) pick = (main.find(k => myData(k[0]).L) || main[main.length - 1])[0];
    if (extra.some(k => k[0] === pick)) {
      statRank[md] = pick;
      card = renderStats("rank").rankCard;
    }
  } else {
    [main, extra] = rkKinds();
    if (!main.concat(extra).some(k => k[0] === RKSEL[md])) RKSEL[md] = main[0][0];
    pick = RKSEL[md];
    if (ok) {
      loadCommunity();
      loadRatings();
      if (pick === "cf") {
        const first = !PSF.done;
        psCounts().then(() => first && PSF.done && renderRank());
      }
    }
  }
  const other = extra.find(k => k[0] === pick),
    d = card != null ? {} : !ok ? { msg: "Brak połączenia" } : me ? myData(pick) : rkData(pick),
    L = d.L || [],
    key = "c" + md + pick,
    rows = (RKOPEN[key] ? L : L.slice(0, 10)).slice(3);
  const row = (x, k) => {
    const tag = x.id ? "button" : "div";
    return `<${tag}${x.id ? ` type="button" data-id="${esc(x.id)}"` : ""}${x.hi != null ? ` data-hi="${x.hi}"` : ""} class="rkrow"><span class="rkn">${k + 4}</span><span class="rkt"><b>${esc(x.n)}</b><small>${x.sub}</small></span>${x.vis ? `<span class="rkok" role="img" aria-label="Byłeś tu">${IC.check}</span>` : ""}<span class="rkv">${x.val}</span></${tag}>`;
  };
  const v = $("v-ranking"),
    y = v.scrollTop,
    was = el.querySelector(".rks-kinds"),
    x0 = was ? was.scrollLeft : 0;
  $("rkwho")
    .querySelectorAll("button")
    .forEach(b => {
      b.classList.toggle("on", (b.dataset.w === "me") === me);
      b.setAttribute("aria-pressed", (b.dataset.w === "me") === me);
    });
  $("rksc").innerHTML = `<div class="rks rks-${md}"><div class="rks-art"></div></div>`;
  el.innerHTML = `${
    ok
      ? `<div class="rks-kinds">${main
          .map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="${k === pick}">${l}</button>`)
          .join(
            ""
          )}<label class="rks-more${other ? " on" : ""}"><span>${other ? other[1] : "Więcej"}${IC.chev}</span><select id="rkx" aria-label="Więcej rankingów"><option value="" disabled${other ? "" : " selected"}>Więcej rankingów</option>${extra
          .map(([k, l]) => `<option value="${k}"${k === pick ? " selected" : ""}>${l}</option>`)
          .join("")}</select></label></div>`
      : ""
  }<div class="rks-body">${
    ok && !me && !W && (pick === "cv" || pick === "cp")
      ? `<div class="seg" id="rkkind"><button data-k="h" class="${comKind[pick] === "h" ? "on" : ""}">Szlaki</button><button data-k="p" class="${comKind[pick] === "h" ? "" : "on"}">Miejsca</button></div>`
      : ""
  }${
    card != null
      ? `<div class="rks-my">${card}</div>`
      : d.wait
        ? `<div class="rks-msg">${skel(6)}</div>`
        : d.msg
          ? `<div class="rks-msg">${d.msg}</div>`
          : rows.map(row).join("") +
            rkMoreBtn(key, L.length) +
            (me && pick === "mrate" && L.length < 6 ? `<div class="rks-msg">Oceń kolejne miejsca, a ranking się wydłuży.</div>` : "")
  }</div>`;
  if (x0) el.querySelector(".rks-kinds").scrollLeft = x0;
  $("rksc").querySelector(".rks-art")._top = L.slice(0, 3);
  rkPodium();
  v.scrollTop = y;
}

$("v-ranking").addEventListener("click", e => {
  const k = e.target.closest("[data-kind]");
  if (k) {
    rkPick(k.dataset.kind);
    return;
  }
  const w = e.target.closest("[data-w]");
  if (w) {
    RKWHO = w.dataset.w;
    renderRank();
    return;
  }
  if (e.target.closest("#pgmore")) {
    RKOPEN["pgc" + MODE] = !RKOPEN["pgc" + MODE];
    renderRank();
    return;
  }
  const s = e.target.closest("#rkkind button");
  if (s) {
    comKind[RKSEL[MODE]] = s.dataset.k;
    renderRank();
    return;
  }
  const m = e.target.closest("[data-rkmore]");
  if (m) {
    RKOPEN[m.dataset.rkmore] = !RKOPEN[m.dataset.rkmore];
    renderRank();
    return;
  }
  rkOpen(e.target.closest("[data-id]"));
});
$("v-ranking").addEventListener("change", e => {
  if (e.target.id !== "rkx" || !e.target.value) return;
  rkPick(e.target.value);
});
function rkPick(k) {
  (RKWHO === "me" ? RKMY : RKSEL)[MODE] = k;
  renderRank();
}
/* rysunki mają szerokość ekranu i wysokość nagłówka: po pokazaniu zakładki, zmianie rozmiaru albo nagłówka rysujemy je na nowo */
function scRedraw() {
  const h = $("stsc").querySelector(".smt-scroll");
  if (h && h.clientWidth && STM && (h.clientWidth !== STM.cw || scHead() !== STM.hd)) stMountain();
  const r = $("rksc").querySelector(".rks-art");
  if (r && r.clientWidth && (r.clientWidth !== r._cw || scHead() !== r._hd)) rkPodium();
}
if (window.ResizeObserver) {
  const ro = new ResizeObserver(scRedraw);
  [$("stats"), $("comrank"), document.querySelector("header")].forEach(e => ro.observe(e));
}
/* góry stoją, treść na nie wjeżdża; nagłówek dostaje tło, gdy treść do niego dojdzie */
["v-statystyki", "v-ranking"].forEach(id => $(id).addEventListener("scroll", () => scHeader($(id)), { passive: true }));
function scHeader(v) {
  document.body.classList.toggle(
    "scx",
    v.scrollTop > (matchMedia("(max-width:699px)").matches ? Math.max(24, v.firstElementChild.offsetHeight - 26 - scHead()) : 24)
  );
}
